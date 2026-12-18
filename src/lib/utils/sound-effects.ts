/**
 * Resepedia — Efek suara prosedural (Web Audio API), tanpa berkas audio.
 *
 * Kebijakan suara:
 * - MATI secara bawaan untuk pengunjung baru. Suara hanya berbunyi setelah
 *   pengguna mengaktifkannya secara eksplisit (opt-in); preferensi lama
 *   true/false yang sudah tersimpan tetap dihormati.
 * - AudioContext dibuat lazily, hanya saat suara benar-benar akan
 *   dimainkan setelah opt-in — tidak ada autoplay, tidak ada suara
 *   hover/scroll.
 * - Semua suara melewati satu Master GainNode dengan volume keseluruhan
 *   rendah, envelope anti-klik (attack/release pendek), debounce klik,
 *   dan batas suara bersamaan.
 */

const PREFS_KEY = 'culinary_prefs';
const DEFAULT_VOLUME = 0.7;
/** Plafon master gain: volume pengguna 1.0 pun tetap terdengar pelan. */
const MASTER_CEILING = 0.6;
const MAX_VOICES = 4;
const CLICK_MIN_INTERVAL_MS = 45;

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let activeVoices = 0;
const activeOscillators = new Set<OscillatorNode>();
let lastClickAt = 0;

interface SoundPrefs {
  enabled: boolean;
  volume: number;
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_VOLUME;
  return Math.min(1, Math.max(0, value));
}

function readPrefs(): Record<string, unknown> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function writePrefs(patch: Partial<SoundPrefs & Record<string, unknown>>): void {
  if (typeof window === 'undefined') return;
  try {
    const parsed = readPrefs();
    if (typeof patch.enabled === 'boolean') {
      parsed.soundEffectsEnabled = patch.enabled;
    }
    if (typeof patch.volume === 'number') {
      parsed.soundVolume = clampVolume(patch.volume);
    }
    localStorage.setItem(PREFS_KEY, JSON.stringify(parsed));
  } catch {}
}

function dispatchPrefChanged(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('sound-pref-changed', {
      detail: { enabled: isSoundEnabled(), volume: getSoundVolume() },
    })
  );
}

/**
 * Aktif hanya bila pengguna pernah mengaktifkannya secara eksplisit.
 * Tanpa preferensi tersimpan = mati.
 */
export function isSoundEnabled(): boolean {
  return readPrefs().soundEffectsEnabled === true;
}

export function getSoundVolume(): number {
  const stored = readPrefs().soundVolume;
  return typeof stored === 'number' ? clampVolume(stored) : DEFAULT_VOLUME;
}

function applyMasterGain(): void {
  if (!audioCtx || !masterGain) return;
  const target = isSoundEnabled() ? getSoundVolume() * MASTER_CEILING : 0;
  const now = audioCtx.currentTime;
  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.setTargetAtTime(target, now, 0.015);
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  writePrefs({ enabled });
  if (!enabled && audioCtx) {
    // Bisukan seketika: hentikan osilator aktif, nolkan master gain,
    // lalu tangguhkan context agar tidak ada suara tersisa/baru.
    activeOscillators.forEach((osc) => {
      osc.onended = null;
      try {
        osc.stop();
      } catch {}
    });
    activeOscillators.clear();
    activeVoices = 0;
    applyMasterGain();
    audioCtx.suspend().catch(() => {});
  }
  dispatchPrefChanged();
}

export function setSoundVolume(volume: number): void {
  if (typeof window === 'undefined') return;
  writePrefs({ volume: clampVolume(volume) });
  // Hanya menyentuh gain bila context sudah ada; mengubah volume tidak
  // boleh menciptakan AudioContext atau membunyikan apa pun.
  applyMasterGain();
  dispatchPrefChanged();
}

/**
 * Buat/resume AudioContext + master gain. Hanya dipanggil dari fungsi
 * play* setelah opt-in terkonfirmasi, jadi tidak pernah autoplay.
 */
function ensureAudioGraph(): { ctx: AudioContext; master: GainNode } | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return null;
    try {
      audioCtx = new AudioContextClass();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(
        getSoundVolume() * MASTER_CEILING,
        audioCtx.currentTime
      );
      masterGain.connect(audioCtx.destination);
    } catch {
      audioCtx = null;
      masterGain = null;
      return null;
    }
  }
  if (!masterGain) return null;
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  // Pulihkan gain setelah mute (gain dinolkan saat dimatikan).
  applyMasterGain();
  return { ctx: audioCtx, master: masterGain };
}

interface ToneSpec {
  type: OscillatorType;
  freqStart: number;
  freqEnd?: number;
  /** Detik dari sekarang. */
  offset?: number;
  duration: number;
  /** Amplitudo puncak sebelum master gain (tetap rendah). */
  peak: number;
  attack?: number;
}

/**
 * Mainkan sekumpulan nada sebagai satu suara. Seluruh nada dicadangkan
 * sekaligus terhadap batas voice; bila tidak muat, suara diabaikan
 * utuh (melodi tidak terpotong di tengah).
 */
function playTones(tones: ToneSpec[]): void {
  if (!isSoundEnabled()) return;
  if (getSoundVolume() <= 0) return;
  if (activeVoices + tones.length > MAX_VOICES) return;

  const graph = ensureAudioGraph();
  if (!graph) return;
  const { ctx, master } = graph;

  try {
    const now = ctx.currentTime;
    tones.forEach((tone) => {
      const start = now + (tone.offset ?? 0);
      const end = start + tone.duration;
      const attack = Math.min(tone.attack ?? 0.008, tone.duration / 3);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.type;
      osc.frequency.setValueAtTime(tone.freqStart, start);
      if (tone.freqEnd && tone.freqEnd !== tone.freqStart) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(1, tone.freqEnd),
          end
        );
      }

      // Envelope anti-klik: mulai dari ~nol, attack pendek, release
      // eksponensial kembali ke ~nol sebelum osilator berhenti.
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(tone.peak, start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gain);
      gain.connect(master);

      activeVoices += 1;
      activeOscillators.add(osc);
      osc.onended = () => {
        if (activeOscillators.delete(osc)) {
          activeVoices = Math.max(0, activeVoices - 1);
        }
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {}
      };

      osc.start(start);
      osc.stop(end + 0.02);
    });
  } catch {}
}

/** Ketukan kayu taktil saat menekan tombol / memilih tab. */
export function playClickSound(): void {
  if (!isSoundEnabled()) return;
  const nowMs =
    typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowMs - lastClickAt < CLICK_MIN_INTERVAL_MS) return;
  lastClickAt = nowMs;
  playTones([
    { type: 'triangle', freqStart: 320, freqEnd: 80, duration: 0.045, peak: 0.14, attack: 0.004 },
  ]);
}

/** Gesekan perkamen lembut saat membuka tab / detail resep. */
export function playPageTurnSound(): void {
  playTones([
    { type: 'sine', freqStart: 260, freqEnd: 180, duration: 0.09, peak: 0.07, attack: 0.02 },
  ]);
}

/**
 * Tangga nada pentatonik hangat saat hidangan selesai (+XP).
 * Dibuat pendek dan lembut — penanda selesai, bukan fanfare norak.
 */
export function playLevelUpFanfare(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  playTones(
    notes.map((freq, index) => ({
      type: 'sine' as OscillatorType,
      freqStart: freq,
      offset: index * 0.085,
      duration: 0.26,
      peak: 0.07,
      attack: 0.012,
    }))
  );
}

/** Lonceng perak pelan saat bahan dicentang. */
export function playChimeSound(): void {
  playTones([
    { type: 'sine', freqStart: 880, freqEnd: 1320, duration: 0.15, peak: 0.08, attack: 0.006 },
  ]);
}

/** Stempel sukses: ketuk rendah mantap, lalu nada naik lembut. */
export function playStampSound(): void {
  playTones([
    { type: 'triangle', freqStart: 180, freqEnd: 70, duration: 0.09, peak: 0.16, attack: 0.004 },
    { type: 'sine', freqStart: 523.25, freqEnd: 659.25, offset: 0.07, duration: 0.18, peak: 0.06, attack: 0.012 },
  ]);
}

/** Nada turun teredam untuk kegagalan — jelas, tanpa menghukum telinga. */
export function playErrorSound(): void {
  playTones([
    { type: 'triangle', freqStart: 220, freqEnd: 147, duration: 0.18, peak: 0.06, attack: 0.01 },
  ]);
}

/** Dua nada lembut penanda timer selesai. */
export function playTimerDoneSound(): void {
  playTones([
    { type: 'sine', freqStart: 880, duration: 0.2, peak: 0.07, attack: 0.012 },
    { type: 'sine', freqStart: 1174.66, offset: 0.16, duration: 0.24, peak: 0.07, attack: 0.012 },
  ]);
}
