import { createHash } from 'node:crypto';
import { AggregateField } from 'firebase-admin/firestore';
import { adminDb, hasAdminCredentials } from '@/lib/firebase/admin';

/**
 * Rate limit Chef Rasa (`POST /api/chat`) — SERVER ONLY.
 *
 * Batas per IP: 20 permintaan/jam dan 100 permintaan/hari. Jendela waktu
 * memakai WIB (UTC+7) agar "hari ini" selaras dengan pengguna Indonesia:
 * - jendela jam:  `YYYY-MM-DDTHH` (WIB)
 * - jendela hari: `YYYY-MM-DD`    (WIB)
 *
 * Counter utama disimpan di Firestore collection `chat_rate_limits` lewat
 * Admin SDK (melewati Firestore Rules; client tidak punya akses sama
 * sekali — lihat firestore.rules). ID dokumen adalah hash SHA-256 dari
 * `IP|scope|jendela`, jadi IP mentah tidak pernah disimpan. Dokumen hanya
 * berisi `count`, `window`, dan `updatedAt`.
 *
 * Bila Admin SDK/Firestore tidak tersedia, error, atau terlalu lambat,
 * dipakai fallback in-memory per instance server (fail-open terbatas:
 * permintaan tetap dibatasi, bukan ditolak semua dan bukan crash).
 * Fallback ini tidak dibagi antar-instance serverless, jadi di produksi
 * Firestore adalah jalur utama.
 */

export const CHAT_RATE_LIMIT_PER_HOUR = 20;
export const CHAT_RATE_LIMIT_PER_DAY = 100;
export const CHAT_RATE_LIMIT_COLLECTION = 'chat_rate_limits';

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
/** Batas tunggu transaksi Firestore sebelum beralih ke fallback memori. */
const FIRESTORE_TIMEOUT_MS = 4000;

export interface ChatRateWindows {
  hourWindow: string;
  dayWindow: string;
  retryAfterHourSeconds: number;
  retryAfterDaySeconds: number;
}

export interface ChatRateLimitResult {
  allowed: boolean;
  /** Jendela yang terlampaui bila `allowed` false. */
  scope: 'hour' | 'day' | null;
  retryAfterSeconds: number;
  source: 'firestore' | 'memory';
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Jendela jam/hari saat ini dalam WIB beserta detik sampai jendela berikut. */
export function getChatRateWindows(now: Date = new Date()): ChatRateWindows {
  // Geser ke WIB lalu baca komponen UTC-nya: cara paling sederhana dan
  // konsisten tanpa bergantung pada timezone mesin server.
  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  const dayWindow = `${wib.getUTCFullYear()}-${pad2(wib.getUTCMonth() + 1)}-${pad2(wib.getUTCDate())}`;
  const hourWindow = `${dayWindow}T${pad2(wib.getUTCHours())}`;

  const msIntoHour =
    wib.getUTCMinutes() * 60_000 + wib.getUTCSeconds() * 1000 + wib.getUTCMilliseconds();
  const msIntoDay = wib.getUTCHours() * HOUR_MS + msIntoHour;

  return {
    hourWindow,
    dayWindow,
    retryAfterHourSeconds: Math.max(1, Math.ceil((HOUR_MS - msIntoHour) / 1000)),
    retryAfterDaySeconds: Math.max(1, Math.ceil((DAY_MS - msIntoDay) / 1000)),
  };
}

/**
 * IP klien dari header proxy. Di Vercel, `x-forwarded-for` entri pertama
 * adalah IP asli pengunjung. Tanpa header apa pun dipakai 'unknown' agar
 * permintaan anonim tetap kena limit bersama, bukan bebas tanpa batas.
 */
export function getClientIp(headers: Headers): string {
  const forwardedFor = headers.get('x-forwarded-for');
  const firstForwarded = forwardedFor?.split(',')[0]?.trim();
  if (firstForwarded) return firstForwarded;
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

/**
 * True bila header Origin (atau Referer bila Origin kosong) jelas berasal
 * dari host lain dibanding host permintaan (`x-forwarded-host`/`host`).
 * Tanpa Origin/Referer hasilnya false: permintaan tetap diproses, tetapi
 * tetap kena rate limit. Perbandingan host persis (termasuk port), jadi
 * origin localhost saat dev lolos selama host-nya juga localhost.
 */
export function isForeignOrigin(headers: Headers): boolean {
  const originOrReferer = headers.get('origin') || headers.get('referer');
  if (!originOrReferer) return false;

  const requestHost = (headers.get('x-forwarded-host') || headers.get('host') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (!requestHost) return false;

  let originHost: string;
  try {
    originHost = new URL(originOrReferer).host.toLowerCase();
  } catch {
    // Origin tidak bisa diurai (mis. "null" dari konteks sandboxed):
    // perlakukan sebagai asing, bukan lolos diam-diam.
    return true;
  }
  if (!originHost) return true;
  return originHost !== requestHost;
}

function counterDocId(ip: string, scope: 'hour' | 'day', window: string): string {
  const hash = createHash('sha256').update(`${ip}|${scope}|${window}`).digest('hex');
  return `${scope === 'hour' ? 'h' : 'd'}_${hash}`;
}

function blockedResult(
  scope: 'hour' | 'day',
  windows: ChatRateWindows,
  source: 'firestore' | 'memory'
): ChatRateLimitResult {
  return {
    allowed: false,
    scope,
    retryAfterSeconds:
      scope === 'day' ? windows.retryAfterDaySeconds : windows.retryAfterHourSeconds,
    source,
  };
}

// --- Fallback in-memory (per instance server) -------------------------------

const memoryCounters = new Map<string, { count: number; window: string }>();

function pruneMemoryCounters(windows: ChatRateWindows): void {
  if (memoryCounters.size <= 5000) return;
  for (const [id, entry] of memoryCounters) {
    if (entry.window !== windows.hourWindow && entry.window !== windows.dayWindow) {
      memoryCounters.delete(id);
    }
  }
}

function checkMemoryRateLimit(ip: string, windows: ChatRateWindows): ChatRateLimitResult {
  pruneMemoryCounters(windows);
  const hourId = counterDocId(ip, 'hour', windows.hourWindow);
  const dayId = counterDocId(ip, 'day', windows.dayWindow);
  const hourCount = memoryCounters.get(hourId)?.count ?? 0;
  const dayCount = memoryCounters.get(dayId)?.count ?? 0;

  // Hari diperiksa dulu: bila keduanya terlampaui, batas hari yang
  // menentukan kapan pengguna bisa bertanya lagi.
  if (dayCount >= CHAT_RATE_LIMIT_PER_DAY) return blockedResult('day', windows, 'memory');
  if (hourCount >= CHAT_RATE_LIMIT_PER_HOUR) return blockedResult('hour', windows, 'memory');

  memoryCounters.set(hourId, { count: hourCount + 1, window: windows.hourWindow });
  memoryCounters.set(dayId, { count: dayCount + 1, window: windows.dayWindow });
  return { allowed: true, scope: null, retryAfterSeconds: 0, source: 'memory' };
}

// --- Counter Firestore via Admin SDK ----------------------------------------

async function checkFirestoreRateLimit(
  ip: string,
  windows: ChatRateWindows
): Promise<ChatRateLimitResult> {
  const collection = adminDb.collection(CHAT_RATE_LIMIT_COLLECTION);
  const hourRef = collection.doc(counterDocId(ip, 'hour', windows.hourWindow));
  const dayRef = collection.doc(counterDocId(ip, 'day', windows.dayWindow));

  const transaction = adminDb.runTransaction(async (tx) => {
    const [hourSnap, daySnap] = await Promise.all([tx.get(hourRef), tx.get(dayRef)]);
    const hourCount = Number(hourSnap.data()?.count) || 0;
    const dayCount = Number(daySnap.data()?.count) || 0;

    if (dayCount >= CHAT_RATE_LIMIT_PER_DAY) return blockedResult('day', windows, 'firestore');
    if (hourCount >= CHAT_RATE_LIMIT_PER_HOUR) return blockedResult('hour', windows, 'firestore');

    const updatedAt = Date.now();
    tx.set(hourRef, { count: hourCount + 1, window: windows.hourWindow, updatedAt });
    tx.set(dayRef, { count: dayCount + 1, window: windows.dayWindow, updatedAt });
    return { allowed: true, scope: null, retryAfterSeconds: 0, source: 'firestore' } as ChatRateLimitResult;
  });

  // Jangan biarkan Firestore yang lambat menggantungkan chat: lewat batas
  // ini, permintaan dibatasi lewat memori. Transaksi yang telanjur jalan
  // mungkin tetap tercatat di Firestore — itu konservatif, bukan celah.
  transaction.catch(() => undefined);
  return Promise.race([
    transaction,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('chat rate limit firestore timeout')), FIRESTORE_TIMEOUT_MS)
    ),
  ]);
}

/**
 * Hitung satu permintaan chat untuk IP ini dan putuskan boleh/tidak.
 * Dipanggil route setelah validasi body dan pemeriksaan kunci, tepat
 * sebelum Gemini dipanggil — jadi body invalid dan keadaan "belum
 * dikonfigurasi" tidak menghabiskan jatah pengguna.
 */
export async function checkChatRateLimit(ip: string): Promise<ChatRateLimitResult> {
  const windows = getChatRateWindows();
  if (!hasAdminCredentials || !adminDb) {
    return checkMemoryRateLimit(ip, windows);
  }
  try {
    return await checkFirestoreRateLimit(ip, windows);
  } catch {
    // Tanpa IP/hash/isi chat di log. Fail-open terbatas lewat memori.
    console.error('[ai-chef] rate limit firestore unavailable, using in-memory fallback');
    return checkMemoryRateLimit(ip, windows);
  }
}

// --- Statistik untuk dashboard admin -----------------------------------------

export interface ChatUsageStats {
  /** Total permintaan chat hari ini (WIB); null bila belum ada data/gagal. */
  today: number | null;
  /** Total permintaan chat jam ini (WIB); null bila belum ada data/gagal. */
  thisHour: number | null;
}

async function sumWindow(window: string): Promise<number | null> {
  const snap = await adminDb
    .collection(CHAT_RATE_LIMIT_COLLECTION)
    .where('window', '==', window)
    .aggregate({ total: AggregateField.sum('count'), docs: AggregateField.count() })
    .get();
  const data = snap.data();
  if (!data.docs) return null;
  return Number(data.total) || 0;
}

/**
 * Jumlah permintaan chat hari ini + jam ini dari counter Firestore.
 * Mengembalikan null (bukan angka karangan) bila Admin SDK tidak tersedia,
 * belum ada dokumen counter, atau query gagal. Pemanggil (admin action)
 * wajib sudah melewati gate admin sebelum memanggil ini.
 */
export async function getChatUsageStats(): Promise<ChatUsageStats> {
  if (!hasAdminCredentials || !adminDb) return { today: null, thisHour: null };
  const windows = getChatRateWindows();
  try {
    const [today, thisHour] = await Promise.all([
      sumWindow(windows.dayWindow),
      sumWindow(windows.hourWindow),
    ]);
    return { today, thisHour };
  } catch {
    console.error('[ai-chef] chat usage stats unavailable');
    return { today: null, thisHour: null };
  }
}
