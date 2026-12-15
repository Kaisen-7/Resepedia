import { GoogleGenAI } from '@google/genai';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

const MAX_MESSAGES = 10;
const MAX_TEXT_LENGTH = 4000;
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

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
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
  const messages = parseMessages(payload);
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
      'Agent AI Chef belum dikonfigurasi di server. Silakan coba lagi setelah pengelola Resepedia memasang GEMINI_API_KEY.',
      500
    );
  }

  const contextPrompt = buildContextPrompt(payload.currentRecipeContext);
  const systemInstruction = `Kamu adalah Agent AI Chef, juga disebut Chef Resepedia AI — koki ahli dan ensiklopedis masakan Nusantara serta dunia di aplikasi Resepedia.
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

  const contents = messages.map((message) => ({
    role: message.role,
    parts: [{ text: message.text }],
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
        },
      });

      // Peek at the first chunk before answering, so a quota error can
      // still fail over to the next key instead of breaking mid-reply.
      const iterator = responseStream[Symbol.asyncIterator]();
      const first = await iterator.next();

      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          try {
            if (!first.done && first.value?.text) {
              controller.enqueue(encoder.encode(first.value.text));
            }
            if (!first.done) {
              for (;;) {
                const next = await iterator.next();
                if (next.done) break;
                if (next.value?.text) {
                  controller.enqueue(encoder.encode(next.value.text));
                }
              }
            }
          } catch {
            controller.enqueue(
              encoder.encode(
                '\n\nMaaf, koneksi ke Agent AI Chef terputus saat menerima jawaban. Silakan coba kembali sesaat lagi.'
              )
            );
          } finally {
            controller.close();
          }
        },
      });

      return new Response(stream, {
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
        'Maaf, Agent AI Chef sedang tidak bisa dihubungi. Silakan coba kembali sesaat lagi.',
        500
      );
    }
  }

  return jsonError(
    'Maaf, Agent AI Chef sedang tidak bisa dihubungi. Silakan coba kembali sesaat lagi.',
    500
  );
}
