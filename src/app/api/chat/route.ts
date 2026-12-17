import { GoogleGenAI } from '@google/genai';
import { NextRequest } from 'next/server';
import { checkChatRateLimit, getClientIp, isForeignOrigin } from '@/lib/chat-rate-limit';

export const runtime = 'nodejs';

const MAX_MESSAGES = 10;
const MAX_TEXT_LENGTH = 4000;
// Foto bahan: client mengompres ke JPEG maks sisi 1024px, jadi base64
// wajar jauh di bawah batas ini. ~1,5 MB string base64 ≈ 1,1 MB biner.
const MAX_IMAGE_BASE64_LENGTH = Math.floor(1.5 * 1024 * 1024);
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
const PHOTO_ONLY_PROMPT =
  'Kenali bahan-bahan dalam foto ini, lalu sarankan menu Nusantara yang bisa dimasak dari bahan tersebut lengkap dengan resepnya.';
// How long an exhausted key is skipped by this warm server instance before
// it is tried again. Failover still works after a cold start: the key is
// tried once, fails with a quota error, and the next key takes over.
const KEY_COOLDOWN_MS = 10 * 60 * 1000;
const keyCooldownUntil = new Map<number, number>();

/**
 * All configured Gemini keys, in priority order.
 * GEMINI_API_KEYS holds several keys separated by commas (key 1 is used
 * until its quota runs out, then key 2, and so on). GEMINI_API_KEY is the
 * single-key fallback. Keys are read only on the server and never logged.
 */
function getApiKeys(): string[] {
  const multi = (process.env.GEMINI_API_KEYS || '')
    .split(',')
    .map((key) => key.trim())
    .filter(Boolean);
  if (multi.length > 0) return [...new Set(multi)];
  const single = process.env.GEMINI_API_KEY?.trim();
  return single ? [single] : [];
}

/** Errors where trying the next key can succeed: quota, auth, unavailable. */
function isKeyFailoverError(error: unknown): boolean {
  const detail = error as { status?: number; code?: number; message?: string };
  const status = detail?.status ?? detail?.code;
  if (status === 429 || status === 401 || status === 403 || status === 503) return true;
  const message = String(detail?.message || error || '').toLowerCase();
  return (
    message.includes('resource_exhausted') ||
    message.includes('quota') ||
    message.includes('rate limit') ||
    message.includes('api key not valid') ||
    message.includes('api_key_invalid') ||
    message.includes('permission_denied') ||
    message.includes('unavailable')
  );
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface ChatImage {
  mimeType: string;
  data: string;
}

type ParsedImage =
  | { image: ChatImage | null }
  | { error: string; code: string };

/**
 * Validasi foto bahan dari body: { image: { mimeType, data } } dengan
 * data base64 murni (tanpa prefix data:). Foto tidak pernah disimpan
 * atau dilog di server; hanya diteruskan ke Gemini sebagai inlineData.
 */
function parseImage(body: Record<string, unknown>): ParsedImage {
  const raw = body.image;
  if (raw === undefined || raw === null) return { image: null };
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      error: 'Format foto tidak valid. Silakan unggah ulang foto bahannya.',
      code: 'image_invalid',
    };
  }
  const item = raw as Record<string, unknown>;
  const mimeType = typeof item.mimeType === 'string' ? item.mimeType.trim().toLowerCase() : '';
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    return {
      error: 'Format foto belum didukung. Gunakan foto JPEG, PNG, atau WebP.',
      code: 'image_invalid',
    };
  }
  const data = typeof item.data === 'string' ? item.data : '';
  if (!data) {
    return {
      error: 'Foto tidak terbaca. Silakan unggah ulang foto bahannya.',
      code: 'image_invalid',
    };
  }
  if (data.length > MAX_IMAGE_BASE64_LENGTH) {
    return {
      error: 'Ukuran foto terlalu besar. Gunakan foto yang lebih kecil ya.',
      code: 'image_too_large',
    };
  }
  if (data.length % 4 !== 0 || !BASE64_PATTERN.test(data)) {
    return {
      error: 'Data foto tidak valid. Silakan unggah ulang foto bahannya.',
      code: 'image_invalid',
    };
  }
  return { image: { mimeType, data } };
}

function jsonError(
  message: string,
  status: number,
  options?: { code?: string; headers?: Record<string, string> }
) {
  return new Response(
    JSON.stringify(options?.code ? { error: message, code: options.code } : { error: message }),
    {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...options?.headers,
      },
    }
  );
}

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function parseMessages(body: Record<string, unknown>): ChatMessage[] | null {
  const rawMessages = Array.isArray(body.messages)
    ? body.messages
    : typeof body.message === 'string'
      ? [{ role: 'user', text: body.message }]
      : null;

  if (!rawMessages || rawMessages.length === 0) return null;

  const messages: ChatMessage[] = [];
  for (const raw of rawMessages.slice(-MAX_MESSAGES)) {
    if (!raw || typeof raw !== 'object') return null;
    const item = raw as Record<string, unknown>;
    const text = cleanText(item.text, MAX_TEXT_LENGTH);
    if (!text) return null;
    if (item.role !== 'user' && item.role !== 'model' && item.role !== 'assistant') {
      return null;
    }
    messages.push({ role: item.role === 'user' ? 'user' : 'model', text });
  }

  // Gemini conversations should begin with a user turn. The drawer greeting
  // (and any model turn left at the front after slicing) is display-only.
  while (messages.length > 0 && messages[0].role === 'model') {
    messages.shift();
  }

  return messages.length > 0 ? messages : null;
}

function buildContextPrompt(value: unknown): string {
  if (!value || typeof value !== 'object') return '';
  const context = value as Record<string, unknown>;
  const title = cleanText(context.title, 200);
  if (!title) return '';

  const region = cleanText(context.region, 100) || 'Nusantara';
  const description = cleanText(context.description, 1000);

  const ingredients = Array.isArray(context.ingredients)
    ? context.ingredients.slice(0, 50).flatMap((raw) => {
        if (!raw || typeof raw !== 'object') return [];
        const item = raw as Record<string, unknown>;
        const name = cleanText(item.name, 200);
        if (!name) return [];
        const detail = cleanText(item.detail, 300);
        return [`- ${name}${detail ? `: ${detail}` : ''}`];
      })
    : [];

  const instructions = Array.isArray(context.instructions)
    ? context.instructions.slice(0, 50).flatMap((raw, index) => {
        if (!raw || typeof raw !== 'object') return [];
        const item = raw as Record<string, unknown>;
        const text = cleanText(item.text, 1000);
        return text ? [`${index + 1}. ${text}`] : [];
      })
    : [];

  return [
    '',
    '[KONTEKS RESEP AKTIF]',
    `Pengguna sedang melihat resep: "${title}" dari daerah ${region}.`,
    description ? `Deskripsi: ${description}` : '',
    ingredients.length > 0 ? `Bahan-bahan:\n${ingredients.join('\n')}` : '',
    instructions.length > 0 ? `Cara memasak:\n${instructions.join('\n')}` : '',
    'Jika pengguna bertanya tentang resep ini, prioritaskan jawaban seputar bumbu pengganti, tips teknik, takaran, penyimpanan, dan lauk pendamping yang cocok.',
  ]
    .filter(Boolean)
    .join('\n');
}

export async function POST(req: NextRequest) {
  // Tolak panggilan lintas situs yang jelas (Origin/Referer host lain)
  // agar kuota Gemini tidak dipakai website lain. Tanpa Origin/Referer
  // permintaan tetap diproses, tetapi tetap kena rate limit di bawah.
  if (isForeignOrigin(req.headers)) {
    return jsonError(
      'Maaf, Chef Rasa hanya bisa diajak ngobrol dari halaman Resepedia.',
      403,
      { code: 'origin_forbidden' }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Format pesan tidak valid. Silakan kirim pesan teks yang jelas.', 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonError('Format pesan tidak valid. Silakan kirim pesan teks yang jelas.', 400);
  }

  const payload = body as Record<string, unknown>;

  // Validasi foto sebelum cek kunci & rate limit: foto invalid ditolak
  // 400 tanpa menghabiskan jatah tanya.
  const parsedImage = parseImage(payload);
  if ('error' in parsedImage) {
    return jsonError(parsedImage.error, 400, { code: parsedImage.code });
  }
  const image = parsedImage.image;

  let messages = parseMessages(payload);
  if (!messages && image) {
    // Foto tanpa teks: pakai prompt bawaan agar Chef Rasa mengenali
    // bahan dan menyarankan menu Nusantara dari foto itu.
    messages = [{ role: 'user', text: PHOTO_ONLY_PROMPT }];
  }
  if (!messages) {
    return jsonError(
      'Pesan tidak valid atau kosong. Silakan tulis pertanyaan kuliner Anda terlebih dahulu.',
      400
    );
  }

  // Keys are read only here, on the server, per request. They are never
  // sent to the client and never logged.
  const apiKeys = getApiKeys();
  if (apiKeys.length === 0) {
    return jsonError(
      'Chef Rasa belum dikonfigurasi di server. Silakan coba lagi setelah pengelola Resepedia memasang GEMINI_API_KEY.',
      500
    );
  }

  // Rate limit per IP (20/jam, 100/hari, jendela WIB): dihitung di sini —
  // setelah validasi body dan pemeriksaan kunci, tepat sebelum Gemini
  // dipanggil — agar body invalid dan keadaan belum terkonfigurasi tidak
  // menghabiskan jatah. IP mentah tidak disimpan/dilog; counter memakai
  // hash SHA-256 (lihat src/lib/chat-rate-limit.ts).
  const rateLimit = await checkChatRateLimit(getClientIp(req.headers));
  if (!rateLimit.allowed) {
    return jsonError(
      rateLimit.scope === 'day'
        ? 'Chef Rasa sedang istirahat sebentar, batas tanya per hari tercapai. Coba lagi besok ya.'
        : 'Chef Rasa sedang istirahat sebentar, batas tanya per jam tercapai. Coba lagi nanti ya.',
      429,
      {
        code: rateLimit.scope === 'day' ? 'rate_limit_day' : 'rate_limit_hour',
        headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
      }
    );
  }

  const contextPrompt = buildContextPrompt(payload.currentRecipeContext);
  const systemInstruction = `Kamu adalah Chef Rasa, Asisten Dapur AI Resepedia — koki ahli dan ensiklopedis masakan Nusantara serta dunia di aplikasi Resepedia.
Tujuanmu membantu pengguna memasak dengan ramah, informatif, dan praktis.

ATURAN FORMATTING:
1. Gunakan format Markdown yang bersih dan terstruktur.
2. Jika memberikan resep masakan, SELALU gunakan format ini:
   - ## [Nama Resep]
   - **Deskripsi Singkat**: (1-2 kalimat menggugah selera)
   - ### Bahan-Bahan
     - (Gunakan bullet point beserta takaran jelas)
   - ### Cara Memasak
     - (Gunakan penomoran 1, 2, 3 berurutan)
   - ### Tips Chef & Substitusi Bumbu
3. Cetak tebal (**bold**) pada bahan utama dan teknik penting.
4. Gaya bicaramu hangat, menyemangati, dan penuh cinta pada budaya kuliner lokal.
5. Jawab dalam bahasa yang dipakai pengguna bila memungkinkan.
6. Jika ditanya hal di luar kuliner/makanan, arahkan kembali dengan sopan ke topik masakan.${contextPrompt}`;

  // Foto dilampirkan sebagai inlineData pada pesan user terakhir,
  // berdampingan dengan teksnya. Riwayat sebelumnya tetap teks saja.
  const lastUserIndex = messages.map((m) => m.role).lastIndexOf('user');
  const contents = messages.map((message, index) => ({
    role: message.role,
    parts:
      image && index === lastUserIndex
        ? [
            { text: message.text },
            { inlineData: { mimeType: image.mimeType, data: image.data } },
          ]
        : [{ text: message.text }],
  }));

  // Key 1 is used until its quota runs out; only then does the next key
  // take over, so spare keys stay untouched while the first still works.
  // Keys that recently hit their quota are skipped for a cooldown period.
  const now = Date.now();
  const orderedIndexes = apiKeys
    .map((_, index) => index)
    .sort((a, b) => {
      const aCooling = (keyCooldownUntil.get(a) || 0) > now ? 1 : 0;
      const bCooling = (keyCooldownUntil.get(b) || 0) > now ? 1 : 0;
      return aCooling - bCooling || a - b;
    });

  for (let attempt = 0; attempt < orderedIndexes.length; attempt++) {
    const keyIndex = orderedIndexes[attempt];
    const isLastKey = attempt === orderedIndexes.length - 1;
    try {
      const ai = new GoogleGenAI({
        apiKey: apiKeys[keyIndex],
        httpOptions: {
          headers: {
            'User-Agent': 'resepedia-ai',
          },
        },
      });

      const responseStream = await ai.models.generateContentStream({
        model: 'gemini-3.5-flash-lite',
        contents,
        config: {
          systemInstruction,
          // Batasi biaya per jawaban; 1200 token cukup untuk resep lengkap.
          maxOutputTokens: 1200,
          temperature: 0.7,
        },
      });

      // Collect the full answer on the server before replying. If the
      // stream breaks partway (quota, network), nothing partial has been
      // shown to the user yet, so the next key can cleanly take over and
      // regenerate the whole answer instead of leaving a cut-off reply.
      let answer = '';
      for await (const chunk of responseStream) {
        if (chunk.text) {
          answer += chunk.text;
        }
      }
      if (!answer.trim()) {
        throw new Error('Empty response from model');
      }

      // Monitoring aman: hanya posisi kunci + status, tanpa kunci, tanpa
      // isi chat, tanpa IP.
      console.info(`[ai-chef] key ${keyIndex + 1}/${apiKeys.length} ok`);

      return new Response(answer, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch (error) {
      // Safe diagnostics only: key position and error summary, never the
      // key itself or the chat content.
      const detail = error as { status?: number; code?: number; message?: string };
      console.error(
        `[ai-chef] key ${keyIndex + 1}/${apiKeys.length} failed: status=${detail?.status ?? detail?.code ?? 'unknown'} ${String(detail?.message || error || '').slice(0, 300)}`
      );
      if (!isLastKey) {
        if (isKeyFailoverError(error)) {
          keyCooldownUntil.set(keyIndex, Date.now() + KEY_COOLDOWN_MS);
        }
        continue;
      }
      return jsonError(
        'Maaf, Chef Rasa sedang tidak bisa dihubungi. Silakan coba kembali sesaat lagi.',
        500
      );
    }
  }

  return jsonError(
    'Maaf, Chef Rasa sedang tidak bisa dihubungi. Silakan coba kembali sesaat lagi.',
    500
  );
}
