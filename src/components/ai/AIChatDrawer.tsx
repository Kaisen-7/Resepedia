'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookPlus,
  ImagePlus,
  MessageSquarePlus,
  Mic,
  Send,
  ShoppingBasket,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAI } from '@/contexts/AIContext';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import {
  CHEF_RASA_DRAFT_KEY,
  parseChefRasaRecipe,
  splitIngredientLine,
} from '@/lib/chef-rasa-recipe';
import {
  addShoppingItem,
  getLocalShoppingItems,
} from '@/lib/utils/shopping-storage';
import { playClickSound } from '@/lib/utils/sound-effects';

interface Message {
  role: 'user' | 'model';
  text: string;
  /** Thumbnail foto bahan (object URL sesi ini saja, tidak disimpan). */
  imageUrl?: string;
}

interface PendingImage {
  mimeType: 'image/jpeg';
  /** Base64 murni tanpa prefix data:, siap kirim ke /api/chat. */
  data: string;
  previewUrl: string;
}

const MAX_INPUT_LENGTH = 4000;
const HISTORY_KEY = 'resepedia-chef-rasa-history';
const MAX_HISTORY_MESSAGES = 30;
const MAX_PHOTO_SIDE = 1024;
const MAX_PHOTO_SOURCE_BYTES = 15 * 1024 * 1024;

/** Baca riwayat chat dari localStorage; JSON rusak diabaikan diam-diam. */
function loadChatHistory(): Message[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .flatMap((item): Message[] => {
        if (!item || typeof item !== 'object') return [];
        const entry = item as Record<string, unknown>;
        if (entry.role !== 'user' && entry.role !== 'model') return [];
        if (typeof entry.text !== 'string' || !entry.text.trim()) return [];
        return [{ role: entry.role, text: entry.text }];
      })
      .slice(-MAX_HISTORY_MESSAGES);
  } catch {
    return [];
  }
}

/** Simpan teks chat saja (tanpa foto/konteks resep); quota penuh diabaikan. */
function saveChatHistory(messages: Message[]) {
  try {
    const textOnly = messages
      .filter((message) => message.text.trim())
      .slice(-MAX_HISTORY_MESSAGES)
      .map((message) => ({
        role: message.role,
        text: message.text.slice(0, 12000),
      }));
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(textOnly));
  } catch {
    // localStorage penuh/diblokir: chat tetap jalan tanpa riwayat.
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return blob.arrayBuffer().then((buffer) => {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return window.btoa(binary);
  });
}

/**
 * Kompres foto bahan di client: resize maks sisi 1024px via canvas,
 * output JPEG kualitas 0.8. Melempar Error bila foto tidak terbaca.
 */
async function compressPhoto(file: File): Promise<PendingImage> {
  const sourceUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('image-decode-failed'));
      element.src = sourceUrl;
    });
    const scale = Math.min(
      1,
      MAX_PHOTO_SIDE / Math.max(img.naturalWidth, img.naturalHeight)
    );
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas-unavailable');
    // JPEG tanpa alpha: latar putih agar foto transparan tidak hitam.
    context.fillStyle = '#FFFFFF';
    context.fillRect(0, 0, width, height);
    context.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.8)
    );
    if (!blob) throw new Error('image-encode-failed');
    return {
      mimeType: 'image/jpeg',
      data: await blobToBase64(blob),
      previewUrl: URL.createObjectURL(blob),
    };
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

// --- Web Speech API: tipe minimal lokal (belum ada di lib.dom TS) ---
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const candidate = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition ?? null;
}

function greetingFor(language: 'id' | 'en') {
  return language === 'en'
    ? 'Hello! I am **Chef Rasa**, your Resepedia AI Kitchen Assistant. Ask me about Nusantara spices, ingredient substitutes, or a delicious menu from what is in your fridge!'
    : 'Halo! Saya **Chef Rasa**, Asisten Dapur AI Resepedia Anda. Tanyakan tips mengolah rempah, ide bahan pengganti, atau saran menu lezat dari bahan yang ada di kulkas Anda!';
}

export default function AIChatDrawer() {
  const pathname = usePathname();
  const router = useRouter();
  const { isOpen, openAI, closeAI, currentRecipeContext } = useAI();
  const { user } = useAuth();
  const toast = useToast();
  const { language } = useLanguage();
  const isAdminRoute = pathname?.startsWith('/admin') ?? false;

  const [messages, setMessages] = useState<Message[]>(() => [
    { role: 'model', text: greetingFor(language) },
  ]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [isAddingShopping, setIsAddingShopping] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  // Riwayat hanya dimuat sekali, saat drawer pertama dibuka; sebelum itu
  // state sapaan awal tidak boleh menimpa riwayat tersimpan.
  const [historyReady, setHistoryReady] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const previousLanguageRef = useRef(language);

  // Muat riwayat saat drawer pertama dibuka; sapaan tetap bila kosong.
  useEffect(() => {
    if (!isOpen || historyReady) return;
    const stored = loadChatHistory();
    if (stored.length > 0) {
      setMessages(stored);
    }
    setHistoryReady(true);
  }, [isOpen, historyReady]);

  // Simpan riwayat (teks saja, maks 30 pesan) setiap percakapan berubah.
  // Sapaan awal saja tidak disimpan, agar "Chat baru" benar-benar
  // mengosongkan riwayat.
  useEffect(() => {
    if (!historyReady) return;
    const onlyGreeting =
      messages.length === 1 &&
      messages[0].role === 'model' &&
      (messages[0].text === greetingFor('id') ||
        messages[0].text === greetingFor('en'));
    if (onlyGreeting) {
      try {
        window.localStorage.removeItem(HISTORY_KEY);
      } catch {
        // Abaikan.
      }
      return;
    }
    saveChatHistory(messages);
  }, [messages, historyReady]);

  // Deteksi dukungan input suara setelah mount (hindari mismatch SSR);
  // tombol mikrofon disembunyikan bila tidak didukung.
  useEffect(() => {
    setSpeechSupported(getSpeechRecognitionConstructor() !== null);
  }, []);

  // Jeda animasi loop tombol melayang saat tab tersembunyi. Saat drawer
  // terbuka tombol itu sendiri sudah unmount ({!isOpen && ...} di bawah),
  // jadi tidak ada animasi loop yang berjalan di belakang drawer.
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };
    handleVisibilityChange();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Hentikan perekaman saat drawer ditutup / komponen dilepas.
  useEffect(() => {
    if (!isOpen && recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
      setIsRecording(false);
    }
  }, [isOpen]);

  useEffect(
    () => () => {
      recognitionRef.current?.abort();
    },
    []
  );

  // Refresh only the untouched greeting when the interface language changes;
  // never wipe a conversation the user has already started.
  useEffect(() => {
    if (previousLanguageRef.current === language) return;
    previousLanguageRef.current = language;
    setMessages((prev) =>
      prev.length === 1 && prev[0].role === 'model'
        ? [{ role: 'model', text: greetingFor(language) }]
        : prev
    );
  }, [language]);

  useEffect(() => {
    if (isOpen && !isAdminRoute) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isAdminRoute]);

  useEffect(() => {
    if (!isOpen || isAdminRoute) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 280);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAI();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, isAdminRoute, closeAI]);

  const handleSend = useCallback(
    async (overrideText?: string) => {
      // Foto hanya terlampir pada kiriman manual dari kolom input,
      // bukan pada chip saran (overrideText).
      const attachedImage = overrideText === undefined ? pendingImage : null;
      const typedText = (overrideText ?? input).trim().slice(0, MAX_INPUT_LENGTH);
      const textToSend =
        typedText ||
        (attachedImage
          ? language === 'en'
            ? 'Identify the ingredients in this photo and suggest a Nusantara menu I can cook from them.'
            : 'Kenali bahan dalam foto ini dan sarankan menu Nusantara dari bahan itu.'
          : '');
      if (!textToSend || isStreaming) return;

      setInput('');
      if (attachedImage) {
        // Thumbnail berpindah ke gelembung pesan (object URL sesi ini);
        // foto tidak disimpan ke localStorage.
        setPendingImage(null);
      }
      const newMessages: Message[] = [
        ...messages,
        {
          role: 'user',
          text: textToSend,
          ...(attachedImage ? { imageUrl: attachedImage.previewUrl } : {}),
        },
      ];
      setMessages([...newMessages, { role: 'model', text: '' }]);
      setIsStreaming(true);

      const replaceLastModelMessage = (text: string) => {
        setMessages((prev) => {
          const updated = [...prev];
          const lastIndex = updated.length - 1;
          if (updated[lastIndex]?.role === 'model') {
            updated[lastIndex] = { role: 'model', text };
          }
          return updated;
        });
      };

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            // Riwayat dikirim teks saja; foto hanya pada kiriman ini.
            messages: newMessages
              .slice(-10)
              .map((message) => ({ role: message.role, text: message.text })),
            ...(attachedImage
              ? {
                  image: {
                    mimeType: attachedImage.mimeType,
                    data: attachedImage.data,
                  },
                }
              : {}),
            currentRecipeContext: currentRecipeContext
              ? {
                  title: currentRecipeContext.title,
                  region: currentRecipeContext.region,
                  ingredients: currentRecipeContext.ingredients,
                  instructions: currentRecipeContext.instructions,
                  description: currentRecipeContext.description,
                }
              : null,
          }),
        });

        if (!response.ok) {
          const errorData = (await response.json().catch(() => ({}))) as {
            error?: string;
            code?: string;
          };
          const serverMessage =
            typeof errorData.error === 'string' && errorData.error.trim()
              ? errorData.error.trim()
              : '';
          // Pesan ramah dari server (mis. batas tanya 429) ditampilkan apa
          // adanya dalam Bahasa Indonesia, dan diterjemahkan untuk EN,
          // bukan diganti pesan generik.
          const friendlyMessage =
            response.status === 429
              ? language === 'en'
                ? errorData.code === 'rate_limit_day'
                  ? 'Chef Rasa is taking a short break — the daily question limit has been reached. Please try again tomorrow.'
                  : 'Chef Rasa is taking a short break — the hourly question limit has been reached. Please try again later.'
                : serverMessage ||
                  'Chef Rasa sedang istirahat sebentar, batas tanya tercapai. Coba lagi nanti ya.'
              : response.status === 403
                ? language === 'en'
                  ? 'Sorry, Chef Rasa can only chat from the Resepedia page.'
                  : serverMessage ||
                    'Maaf, Chef Rasa hanya bisa diajak ngobrol dari halaman Resepedia.'
                : response.status === 400 &&
                    (errorData.code === 'image_invalid' ||
                      errorData.code === 'image_too_large')
                  ? language === 'en'
                    ? errorData.code === 'image_too_large'
                      ? 'That photo is too large. Please use a smaller photo.'
                      : 'That photo format is not supported. Please use a JPEG, PNG, or WebP photo.'
                    : serverMessage ||
                      'Foto tidak bisa diproses. Silakan unggah ulang foto bahannya.'
                  : language === 'en'
                  ? serverMessage.includes('GEMINI_API_KEY')
                    ? 'Chef Rasa is not configured on the server yet. Please try again after the Resepedia manager installs GEMINI_API_KEY.'
                    : 'Chef Rasa is having trouble right now. Please try again shortly.'
                  : serverMessage ||
                    'Terjadi kendala pada Chef Rasa. Silakan coba kembali sesaat lagi.';
          throw new Error(friendlyMessage);
        }

        if (!response.body) {
          throw new Error(
            language === 'en'
              ? 'The answer stream is not supported in this browser.'
              : 'Aliran jawaban tidak didukung di peramban ini.'
          );
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let accumulated = '';

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });
          replaceLastModelMessage(accumulated);
        }
        accumulated += decoder.decode();
        replaceLastModelMessage(
          accumulated.trim()
            ? accumulated
            : language === 'en'
              ? 'Sorry, Chef Rasa did not return an answer. Please try again.'
              : 'Maaf, Chef Rasa belum mengembalikan jawaban. Silakan coba kembali.'
        );
      } catch (error) {
        replaceLastModelMessage(
          error instanceof Error && error.message
            ? error.message
            : language === 'en'
              ? 'Sorry, a connection problem occurred. Please try again shortly.'
              : 'Maaf, terjadi kendala koneksi. Silakan coba kembali sesaat lagi.'
        );
      } finally {
        setIsStreaming(false);
      }
    },
    [currentRecipeContext, input, isStreaming, language, messages, pendingImage]
  );

  const stopRecording = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  /** Chat baru: hapus riwayat tersimpan dan kembali ke sapaan awal. */
  const handleNewChat = useCallback(() => {
    if (isStreaming) return;
    playClickSound();
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setIsRecording(false);
    try {
      window.localStorage.removeItem(HISTORY_KEY);
    } catch {
      // Abaikan: reset tampilan tetap berjalan.
    }
    setPendingImage((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    setInput('');
    setMessages([{ role: 'model', text: greetingFor(language) }]);
    inputRef.current?.focus();
  }, [isStreaming, language]);

  const handlePhotoChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        toast.error(
          language === 'en'
            ? 'Please choose an image file of your ingredients.'
            : 'Pilih berkas gambar bahan masakan ya.'
        );
        return;
      }
      if (file.size > MAX_PHOTO_SOURCE_BYTES) {
        toast.error(
          language === 'en'
            ? 'That photo is too large. Please use a smaller photo.'
            : 'Ukuran foto terlalu besar. Gunakan foto yang lebih kecil ya.'
        );
        return;
      }
      setIsProcessingPhoto(true);
      try {
        const compressed = await compressPhoto(file);
        setPendingImage((prev) => {
          if (prev) URL.revokeObjectURL(prev.previewUrl);
          return compressed;
        });
        inputRef.current?.focus();
      } catch {
        toast.error(
          language === 'en'
            ? 'That photo could not be read. Please try another photo.'
            : 'Foto tidak terbaca. Silakan coba foto lain ya.'
        );
      } finally {
        setIsProcessingPhoto(false);
      }
    },
    [language, toast]
  );

  const handleRemovePhoto = useCallback(() => {
    setPendingImage((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    inputRef.current?.focus();
  }, []);

  /** Input suara: transkrip masuk ke kolom input, tidak langsung terkirim. */
  const handleToggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecording();
      return;
    }
    const Recognition = getSpeechRecognitionConstructor();
    if (!Recognition) return;
    playClickSound();
    const recognition = new Recognition();
    recognition.lang = language === 'en' ? 'en-US' : 'id-ID';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) transcript += result[0].transcript;
      }
      const spoken = transcript.trim();
      if (!spoken) return;
      setInput((prev) =>
        (prev.trim() ? `${prev.trim()} ${spoken}` : spoken).slice(
          0,
          MAX_INPUT_LENGTH
        )
      );
    };
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        toast.error(
          language === 'en'
            ? 'Microphone access was denied. Please allow it in your browser settings.'
            : 'Izin mikrofon ditolak. Izinkan akses mikrofon di pengaturan peramban ya.'
        );
      } else if (event.error === 'no-speech') {
        toast.info(
          language === 'en'
            ? 'No voice was heard. Please try again.'
            : 'Suara tidak terdengar. Silakan coba lagi ya.'
        );
      } else if (event.error !== 'aborted') {
        toast.error(
          language === 'en'
            ? 'Voice input ran into a problem. Please try again.'
            : 'Input suara bermasalah. Silakan coba lagi ya.'
        );
      }
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setIsRecording(false);
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsRecording(true);
    } catch {
      recognitionRef.current = null;
      setIsRecording(false);
      toast.error(
        language === 'en'
          ? 'Voice input could not start. Please try again.'
          : 'Input suara tidak bisa dimulai. Silakan coba lagi ya.'
      );
    }
  }, [isRecording, language, stopRecording, toast]);

  // Gelembung AI terakhir yang berisi daftar bahan: tombol aksi hanya
  // tampil di bawahnya, dan tidak saat jawaban masih mengalir.
  const lastRecipeIndex = useMemo(() => {
    if (isStreaming) return -1;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (
        messages[i].role === 'model' &&
        parseChefRasaRecipe(messages[i].text).ingredients.length > 0
      ) {
        return i;
      }
    }
    return -1;
  }, [messages, isStreaming]);

  const handleAddIngredientsToShopping = useCallback(
    async (answerText: string) => {
      if (isAddingShopping) return;
      playClickSound();
      const parsed = parseChefRasaRecipe(answerText);
      if (parsed.ingredients.length === 0) {
        toast.info(
          language === 'en'
            ? 'No ingredient list was found in that answer yet.'
            : 'Daftar bahan belum ditemukan di jawaban itu.'
        );
        return;
      }
      const recipeTitle =
        parsed.title ||
        (language === 'en' ? 'From Chef Rasa' : 'Dari Chef Rasa');
      // Cegah duplikat persis (nama + takaran sama) terhadap daftar
      // belanja existing dan di dalam daftar bahan itu sendiri.
      const existingKeys = new Set(
        getLocalShoppingItems(user?.uid).map(
          (item) =>
            `${item.name.trim().toLowerCase()}|${(item.detail || '').trim().toLowerCase()}`
        )
      );
      let added = 0;
      let skipped = 0;
      setIsAddingShopping(true);
      try {
        for (const line of parsed.ingredients) {
          const { name, detail } = splitIngredientLine(line);
          const key = `${name.trim().toLowerCase()}|${detail.trim().toLowerCase()}`;
          if (!name || existingKeys.has(key)) {
            skipped += 1;
            continue;
          }
          existingKeys.add(key);
          // Pola existing: login tersimpan lokal + Firestore
          // users/{uid}/shopping_items, tamu tersimpan lokal.
          await addShoppingItem(name, detail, recipeTitle, user?.uid);
          added += 1;
        }
        if (added > 0) {
          toast.success(
            language === 'en'
              ? `${added} ingredient${added === 1 ? '' : 's'} added to your shopping list${skipped > 0 ? ` (${skipped} already there)` : ''}.`
              : `${added} bahan ditambahkan ke daftar belanja${skipped > 0 ? ` (${skipped} sudah ada)` : ''}.`
          );
        } else {
          toast.info(
            language === 'en'
              ? 'Those ingredients are already on your shopping list.'
              : 'Bahan-bahan itu sudah ada di daftar belanja Anda.'
          );
        }
      } catch {
        toast.error(
          language === 'en'
            ? 'Failed to add ingredients to your shopping list.'
            : 'Gagal menambahkan bahan ke daftar belanja.'
        );
      } finally {
        setIsAddingShopping(false);
      }
    },
    [isAddingShopping, language, toast, user]
  );

  const handleMakeRecipeDraft = useCallback(
    (answerText: string) => {
      playClickSound();
      const parsed = parseChefRasaRecipe(answerText);
      const draft = {
        title:
          parsed.title ||
          (language === 'en' ? 'Recipe from Chef Rasa' : 'Resep dari Chef Rasa'),
        description: parsed.description,
        ingredients: parsed.ingredients,
        instructions: parsed.instructions,
      };
      try {
        window.sessionStorage.setItem(CHEF_RASA_DRAFT_KEY, JSON.stringify(draft));
      } catch {
        toast.error(
          language === 'en'
            ? 'The recipe draft could not be saved in this browser.'
            : 'Draf resep tidak bisa disimpan di peramban ini.'
        );
        return;
      }
      closeAI();
      router.push('/resep/tambah');
    },
    [closeAI, language, router, toast]
  );

  const contextualPrompts = currentRecipeContext
    ? language === 'en'
      ? [
          `Substitute spices for ${currentRecipeContext.title}?`,
          'Tips to keep this dish fresh longer?',
          'Matching side dish recommendations?',
        ]
      : [
          `Apa alternatif bumbu untuk ${currentRecipeContext.title}?`,
          'Bagaimana tips agar masakan ini tidak cepat basi?',
          'Rekomendasi hidangan pendamping yang cocok?',
        ]
    : language === 'en'
      ? [
          'Have chicken, coconut milk, and chili — what should I cook?',
          'How do I prevent coconut milk from splitting?',
          'Flavorful authentic savory soup ideas from East Java',
        ]
      : [
          'Punya ayam, santan, dan cabai, masak apa ya?',
          'Tips agar santan tidak pecah saat dimasak?',
          'Ide masakan berkuah gurih khas Jawa Timur',
        ];

  if (isAdminRoute) return null;

  return (
    <>
      {/* Floating trigger — above MobileBottomNav on mobile, lower on desktop. */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            playClickSound();
            openAI();
          }}
          className={`group chef-rasa-float fixed right-3 sm:right-6 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] md:bottom-6 z-40 min-w-11 min-h-11 inline-flex items-center justify-center gap-2.5 pl-1.5 pr-1.5 sm:pr-4 py-1.5 rounded-full bg-primary text-on-primary text-sm font-bold border-[1.5px] border-wood-900 shadow-[3px_3px_0_0_var(--color-wood-900)] overflow-hidden transition-transform duration-200 hover:scale-105 active:scale-95 ${
            isTabHidden
              ? 'chef-rasa-paused [animation-play-state:paused] [&_*]:[animation-play-state:paused]'
              : ''
          }`}
          title={language === 'en' ? 'Ask Chef Rasa' : 'Tanya Chef Rasa'}
          aria-label={language === 'en' ? 'Ask Chef Rasa' : 'Tanya Chef Rasa'}
        >
          <span aria-hidden="true" className="chef-rasa-shine pointer-events-none absolute inset-y-0 w-1/3 bg-white/25" />
          <span className="relative shrink-0">
            <span aria-hidden="true" className="chef-rasa-pulse-ring absolute inset-0 rounded-full bg-[#D99B26]" />
            <span className="chef-rasa-wiggle-hover relative block w-11 h-11 rounded-full overflow-hidden border-2 border-[#2C1E16] bg-[#F6EFE2]">
              <Image src="/chef-rasa.png" alt="" width={512} height={512} sizes="44px" className="w-full h-full object-cover" />
            </span>
            <span aria-hidden="true" className="chef-rasa-online absolute bottom-0 right-0 w-3 h-3 rounded-full bg-secondary border-2 border-white" />
          </span>
          <span className="relative hidden sm:inline">
            {language === 'en' ? 'Ask Chef Rasa' : 'Tanya Chef Rasa'}
          </span>
          <Sparkles aria-hidden="true" className="chef-rasa-twinkle relative hidden sm:block w-4 h-4 shrink-0" />
        </button>
      )}

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-label="Chef Rasa">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.2,
                ease: 'easeOut',
              }}
              onClick={closeAI}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            />

            <motion.div
              initial={{ x: prefersReducedMotion ? 0 : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: prefersReducedMotion ? 0 : '100%' }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.28,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative w-full max-w-full sm:max-w-md h-dvh max-h-dvh bg-surface text-on-surface shadow-lift flex flex-col z-10 border-l border-outline-variant pt-[env(safe-area-inset-top)]"
            >
              {/* Header */}
              <div className="relative overflow-hidden p-3 sm:p-4 border-b border-outline-variant flex items-center justify-between gap-2 sm:gap-3 bg-surface-container-low">
                <Sparkles aria-hidden="true" className="chef-rasa-twinkle absolute top-2 left-[42%] w-4 h-4 text-accent pointer-events-none" />
                <Sparkles aria-hidden="true" className="chef-rasa-twinkle absolute bottom-2 right-16 w-3.5 h-3.5 text-primary pointer-events-none [animation-delay:0.7s]" />
                <div className="relative flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <div className="chef-rasa-wiggle-slow w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden border border-outline-variant shadow-soft bg-surface">
                      <Image
                        src="/chef-rasa.png"
                        alt="Chef Rasa"
                        width={512}
                        height={512}
                        sizes="(min-width: 640px) 56px, 48px"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span aria-hidden="true" className="chef-rasa-online absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-secondary border-2 border-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="archive-kicker hidden min-[420px]:block">
                      {language === 'en' ? 'Resepedia AI Kitchen Assistant' : 'Asisten Dapur AI Resepedia'}
                    </p>
                    <h3 className="font-display font-bold text-xl leading-tight truncate">
                      Chef Rasa
                    </h3>
                    <p className="flex items-center gap-1.5 text-xs font-bold text-secondary truncate">
                      <span aria-hidden="true" className="chef-rasa-online w-2 h-2 rounded-full bg-secondary shrink-0" />
                      {currentRecipeContext
                        ? `${language === 'en' ? 'Discussing' : 'Membahas'}: ${currentRecipeContext.title}`
                        : language === 'en'
                          ? 'Ready to help'
                          : 'Siap membantu'}
                    </p>
                  </div>
                </div>
                <div className="relative flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleNewChat}
                    disabled={isStreaming}
                    className="min-w-11 min-h-11 inline-flex items-center justify-center gap-1.5 px-2.5 min-[420px]:px-3.5 rounded-full bg-surface-container-low text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary disabled:opacity-50 transition-colors text-xs font-bold"
                    title={
                      language === 'en'
                        ? 'Start a new chat (clears history)'
                        : 'Mulai chat baru (menghapus riwayat)'
                    }
                    aria-label={
                      language === 'en'
                        ? 'Start a new chat and clear history'
                        : 'Mulai chat baru dan hapus riwayat'
                    }
                  >
                    <MessageSquarePlus className="w-4.5 h-4.5 shrink-0" />
                    <span className="hidden min-[420px]:inline">{language === 'en' ? 'New chat' : 'Chat baru'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={closeAI}
                    className="min-w-11 min-h-11 grid place-items-center rounded-full bg-surface-container-low text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary hover:rotate-90 transition-[transform,color,border-color] duration-300 shrink-0"
                    title={language === 'en' ? 'Close' : 'Tutup'}
                    aria-label={language === 'en' ? 'Close Chef Rasa' : 'Tutup Chef Rasa'}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {currentRecipeContext && (
                <div className="px-4 py-2.5 bg-surface-container border-b border-outline-variant text-xs font-semibold text-on-surface-variant truncate">
                  <Image src="/chef-rasa.png" alt="" width={512} height={512} sizes="20px" className="w-5 h-5 rounded-full object-cover inline-block mr-1.5 -mt-1 border border-outline-variant" />
                  {language === 'en' ? 'Discussing recipe:' : 'Membahas resep:'}{' '}
                  <strong className="text-on-surface">
                    {currentRecipeContext.title}
                  </strong>
                </div>
              )}

              {/* Messages */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-4 no-scrollbar">
                {messages.map((msg, index) => (
                  <div key={index}>
                  <div
                    className={`chef-rasa-pop-in flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    style={{
                      animationDuration: '240ms',
                      animationTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    {msg.role === 'model' && (
                      <div className="w-9 h-9 rounded-full overflow-hidden border border-outline-variant shrink-0 mt-0.5 bg-surface shadow-soft">
                        <Image
                          src="/chef-rasa.png"
                          alt=""
                          width={512}
                          height={512}
                          sizes="36px"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div
                      className={`max-w-[86%] sm:max-w-[82%] min-w-0 rounded-2xl px-3.5 py-3 text-sm leading-relaxed break-words ${
                        msg.role === 'user'
                          ? 'bg-primary text-on-primary rounded-tr-md shadow-soft'
                          : 'bg-surface-container-low rounded-tl-md border border-outline-variant shadow-soft'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <>
                          {msg.imageUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={msg.imageUrl}
                              alt={
                                language === 'en'
                                  ? 'Ingredient photo you sent'
                                  : 'Foto bahan yang Anda kirim'
                              }
                              className="mb-2 w-44 max-w-full rounded-xl border border-outline-variant object-cover"
                            />
                          )}
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        </>
                      ) : msg.text ? (
                        <div className="ai-chef-markdown">
                          <Markdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              h1: ({ children }) => (
                                <h2 className="font-display font-bold text-lg leading-snug mt-1 mb-2">{children}</h2>
                              ),
                              h2: ({ children }) => (
                                <h2 className="font-display font-bold text-lg leading-snug mt-1 mb-2">{children}</h2>
                              ),
                              h3: ({ children }) => (
                                <h3 className="font-display font-bold text-base leading-snug mt-4 mb-1.5 text-primary">{children}</h3>
                              ),
                              p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                              ul: ({ children }) => <ul className="list-disc pl-5 mb-2 space-y-1">{children}</ul>,
                              ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 space-y-1">{children}</ol>,
                              li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                              strong: ({ children }) => <strong className="font-black">{children}</strong>,
                              a: ({ children, href }) => (
                                <a href={href} target="_blank" rel="noreferrer" className="font-bold text-primary underline underline-offset-2 break-all">
                                  {children}
                                </a>
                              ),
                              code: ({ children }) => (
                                <code className="px-1 py-0.5 rounded bg-surface-container text-[0.85em] break-all">{children}</code>
                              ),
                              table: ({ children }) => (
                                <div className="overflow-x-auto my-2">
                                  <table className="w-full text-left text-xs border-collapse">{children}</table>
                                </div>
                              ),
                              th: ({ children }) => (
                                <th className="border border-outline-variant px-2 py-1 font-bold">{children}</th>
                              ),
                              td: ({ children }) => (
                                <td className="border border-outline-variant px-2 py-1">{children}</td>
                              ),
                            }}
                          >
                            {msg.text}
                          </Markdown>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-2 font-semibold text-on-surface-variant" role="status">
                          <span aria-hidden="true" className="inline-flex items-end gap-1 pb-0.5">
                            <span className="chef-rasa-typing-dot w-2 h-2 rounded-full bg-primary" />
                            <span className="chef-rasa-typing-dot w-2 h-2 rounded-full bg-accent [animation-delay:0.18s]" />
                            <span className="chef-rasa-typing-dot w-2 h-2 rounded-full bg-secondary [animation-delay:0.36s]" />
                          </span>
                          {language === 'en' ? 'Chef Rasa is cooking up an answer…' : 'Chef Rasa sedang meracik jawaban…'}
                        </span>
                      )}
                    </div>
                  </div>
                  {index === lastRecipeIndex && (
                    <div className="mt-2.5 flex flex-wrap gap-2 pl-12">
                      <button
                        type="button"
                        onClick={() => void handleAddIngredientsToShopping(msg.text)}
                        disabled={isAddingShopping}
                        className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-secondary text-on-secondary text-xs font-bold shadow-soft hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 disabled:hover:translate-y-0 transition-[transform,opacity] duration-200"
                        aria-label={
                          language === 'en'
                            ? 'Add these ingredients to your shopping list'
                            : 'Tambahkan bahan-bahan ini ke daftar belanja'
                        }
                      >
                        <ShoppingBasket className="w-4 h-4 shrink-0" />
                        <span>
                          {isAddingShopping
                            ? language === 'en'
                              ? 'Adding…'
                              : 'Menambahkan…'
                            : language === 'en'
                              ? 'Add ingredients to Shopping'
                              : 'Tambahkan bahan ke Belanja'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMakeRecipeDraft(msg.text)}
                        className="btn-secondary min-h-11 px-4 py-2 text-xs hover:border-primary hover:text-primary hover:-translate-y-0.5 active:scale-95 transition-[transform,color,border-color] duration-200"
                        aria-label={
                          language === 'en'
                            ? 'Turn this answer into a recipe draft'
                            : 'Jadikan jawaban ini draf resep'
                        }
                      >
                        <BookPlus className="w-4 h-4 shrink-0" />
                        <span>
                          {language === 'en'
                            ? 'Make it a recipe draft'
                            : 'Jadikan draf resep'}
                        </span>
                      </button>
                    </div>
                  )}
                  </div>
                ))}

                {isStreaming && messages[messages.length - 1]?.text && (
                  <div className="flex items-center gap-2 text-xs font-bold text-primary pl-12" role="status">
                    <span aria-hidden="true" className="inline-flex items-end gap-1">
                      <span className="chef-rasa-typing-dot w-1.5 h-1.5 rounded-full bg-primary" />
                      <span className="chef-rasa-typing-dot w-1.5 h-1.5 rounded-full bg-accent [animation-delay:0.18s]" />
                      <span className="chef-rasa-typing-dot w-1.5 h-1.5 rounded-full bg-secondary [animation-delay:0.36s]" />
                    </span>
                    {language === 'en'
                      ? 'Chef Rasa is cooking up an answer…'
                      : 'Chef Rasa sedang meracik jawaban…'}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Suggestion chips */}
              <div className="px-3 sm:px-4 py-2.5 border-t border-outline-variant bg-surface flex gap-2 overflow-x-auto no-scrollbar">
                {contextualPrompts.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void handleSend(chip)}
                    disabled={isStreaming}
                    className="min-h-11 whitespace-nowrap px-4 py-2 rounded-full bg-surface-container-low hover:-translate-y-0.5 hover:border-primary hover:text-primary hover:shadow-soft active:scale-95 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none text-xs font-semibold text-on-surface-variant border border-outline-variant transition-[transform,color,border-color,box-shadow] duration-200 shrink-0"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Input */}
              <div className="px-3 sm:px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] border-t border-outline-variant bg-surface-container-low">
                {(pendingImage || isProcessingPhoto) && (
                  <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-container p-2">
                    {pendingImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pendingImage.previewUrl}
                        alt={
                          language === 'en'
                            ? 'Ingredient photo ready to send'
                            : 'Foto bahan siap dikirim'
                        }
                        className="w-14 h-14 rounded-lg border border-outline-variant object-cover shrink-0"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="w-14 h-14 rounded-lg border border-dashed border-outline grid place-items-center shrink-0"
                      >
                        <span className="chef-rasa-typing-dot w-2.5 h-2.5 rounded-full bg-primary" />
                      </span>
                    )}
                    <p className="flex-1 min-w-0 text-xs font-semibold text-on-surface-variant">
                      {isProcessingPhoto
                        ? language === 'en'
                          ? 'Preparing your photo…'
                          : 'Menyiapkan foto Anda…'
                        : language === 'en'
                          ? 'Ingredient photo attached. Add a note or just send it.'
                          : 'Foto bahan terlampir. Tambahkan catatan atau langsung kirim.'}
                    </p>
                    {pendingImage && !isProcessingPhoto && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="min-w-11 min-h-11 grid place-items-center rounded-full bg-surface-container-low text-[#B83B2B] dark:text-[#F0937F] border border-outline-variant hover:border-[#B83B2B] transition-colors shrink-0"
                        title={language === 'en' ? 'Remove photo' : 'Hapus foto'}
                        aria-label={
                          language === 'en'
                            ? 'Remove attached ingredient photo'
                            : 'Hapus foto bahan terlampir'
                        }
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                )}
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void handleSend();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(event) => void handlePhotoChange(event)}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isStreaming || isProcessingPhoto}
                    className="w-11 h-12 grid place-items-center rounded-full bg-surface-container text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary disabled:opacity-50 transition-colors shrink-0"
                    title={
                      language === 'en'
                        ? 'Upload an ingredient photo'
                        : 'Unggah foto bahan'
                    }
                    aria-label={
                      language === 'en'
                        ? 'Upload an ingredient photo'
                        : 'Unggah foto bahan masakan'
                    }
                  >
                    <ImagePlus className="w-5 h-5" />
                  </button>
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={handleToggleRecording}
                      disabled={isStreaming}
                      aria-pressed={isRecording}
                      className={`w-11 h-12 grid place-items-center rounded-full border transition-colors shrink-0 disabled:opacity-50 ${
                        isRecording
                          ? 'bg-[#B83B2B] text-white border-transparent motion-safe:animate-pulse'
                          : 'bg-surface-container text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary'
                      }`}
                      title={
                        isRecording
                          ? language === 'en'
                            ? 'Stop recording'
                            : 'Berhenti merekam'
                          : language === 'en'
                            ? 'Voice input'
                            : 'Input suara'
                      }
                      aria-label={
                        isRecording
                          ? language === 'en'
                            ? 'Stop voice recording'
                            : 'Berhenti merekam suara'
                          : language === 'en'
                            ? 'Start voice input'
                            : 'Mulai input suara'
                      }
                    >
                      {isRecording ? (
                        <Square className="w-5 h-5" />
                      ) : (
                        <Mic className="w-5 h-5" />
                      )}
                    </button>
                  )}
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    maxLength={MAX_INPUT_LENGTH}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder={
                      isRecording
                        ? language === 'en'
                          ? 'Listening… speak now'
                          : 'Mendengarkan… silakan bicara'
                        : pendingImage
                          ? language === 'en'
                            ? 'Add a note about this photo (optional)...'
                            : 'Catatan soal foto ini (opsional)...'
                          : currentRecipeContext
                            ? language === 'en'
                              ? `Ask about ${currentRecipeContext.title}...`
                              : `Tanya bumbu ${currentRecipeContext.title}...`
                            : language === 'en'
                              ? 'Ask for cooking advice, spices, or recipes...'
                              : 'Tanya tips bumbu, cara masak, atau menu...'
                    }
                    disabled={isStreaming}
                    aria-label={language === 'en' ? 'Message Chef Rasa' : 'Pesan untuk Chef Rasa'}
                    className="input-archive flex-1 min-w-0 min-h-12 rounded-full px-4 text-base disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={
                      (!input.trim() && !pendingImage) ||
                      isStreaming ||
                      isProcessingPhoto
                    }
                    className="group w-12 h-12 grid place-items-center bg-primary text-on-primary rounded-full border-[1.5px] border-wood-900 shadow-[2px_2px_0_0_var(--color-wood-900)] hover:-translate-y-0.5 disabled:opacity-40 disabled:hover:translate-y-0 transition-[transform,opacity] duration-200 active:scale-95 shrink-0"
                    title={language === 'en' ? 'Send message' : 'Kirim pesan'}
                    aria-label={language === 'en' ? 'Send message' : 'Kirim pesan'}
                  >
                    <Send className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </form>
                <p className="mt-2 text-center text-xs text-on-surface-variant">
                  {language === 'en'
                    ? 'AI can make mistakes. Verify important cooking and food-safety info.'
                    : 'AI dapat membuat kesalahan. Periksa info penting soal masakan dan keamanan pangan.'}
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
