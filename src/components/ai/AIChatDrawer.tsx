'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Send, Sparkles, X } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAI } from '@/contexts/AIContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { playClickSound } from '@/lib/utils/sound-effects';

interface Message {
  role: 'user' | 'model';
  text: string;
}

const MAX_INPUT_LENGTH = 4000;

function greetingFor(language: 'id' | 'en') {
  return language === 'en'
    ? 'Hello! I am **Chef Rasa**, your Resepedia AI Kitchen Assistant. Ask me about Nusantara spices, ingredient substitutes, or a delicious menu from what is in your fridge!'
    : 'Halo! Saya **Chef Rasa**, Asisten Dapur AI Resepedia Anda. Tanyakan tips mengolah rempah, ide bahan pengganti, atau saran menu lezat dari bahan yang ada di kulkas Anda!';
}

export default function AIChatDrawer() {
  const pathname = usePathname();
  const { isOpen, openAI, closeAI, currentRecipeContext } = useAI();
  const { language } = useLanguage();
  const isAdminRoute = pathname?.startsWith('/admin') ?? false;

  const [messages, setMessages] = useState<Message[]>(() => [
    { role: 'model', text: greetingFor(language) },
  ]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousLanguageRef = useRef(language);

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
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 250);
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
      const textToSend = (overrideText ?? input).trim().slice(0, MAX_INPUT_LENGTH);
      if (!textToSend || isStreaming) return;

      setInput('');
      const newMessages: Message[] = [...messages, { role: 'user', text: textToSend }];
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
            messages: newMessages.slice(-10),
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
          const errorData = (await response.json().catch(() => ({}))) as { error?: string };
          const serverMessage =
            typeof errorData.error === 'string' && errorData.error.trim()
              ? errorData.error.trim()
              : '';
          throw new Error(
            language === 'en'
              ? serverMessage.includes('GEMINI_API_KEY')
                ? 'Chef Rasa is not configured on the server yet. Please try again after the Resepedia manager installs GEMINI_API_KEY.'
                : 'Chef Rasa is having trouble right now. Please try again shortly.'
              : serverMessage ||
                  'Terjadi kendala pada Chef Rasa. Silakan coba kembali sesaat lagi.'
          );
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
    [currentRecipeContext, input, isStreaming, language, messages]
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
          className="group chef-rasa-float fixed right-3 sm:right-6 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] md:bottom-6 z-40 min-w-11 min-h-11 inline-flex items-center justify-center gap-2.5 pl-1.5 pr-1.5 sm:pr-4 py-1.5 rounded-full bg-gradient-to-r from-[#C85A32] to-[#D99B26] text-white text-xs sm:text-sm font-black border-2 border-[#2C1E16] shadow-[3px_3px_0px_#2C1E16] overflow-hidden transition-transform duration-200 hover:scale-105 active:scale-95"
          title={language === 'en' ? 'Ask Chef Rasa' : 'Tanya Chef Rasa'}
          aria-label={language === 'en' ? 'Ask Chef Rasa' : 'Tanya Chef Rasa'}
        >
          <span aria-hidden="true" className="chef-rasa-shine pointer-events-none absolute inset-y-0 w-1/3 bg-white/25" />
          <span className="relative shrink-0">
            <span aria-hidden="true" className="chef-rasa-pulse-ring absolute inset-0 rounded-full bg-[#D99B26]" />
            <span className="chef-rasa-wiggle-hover relative block w-11 h-11 rounded-full overflow-hidden border-2 border-[#2C1E16] bg-[#F6EFE2]">
              <Image src="/chef-rasa.png" alt="" width={512} height={512} className="w-full h-full object-cover" />
            </span>
            <span aria-hidden="true" className="chef-rasa-online absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#4A7C59] border-2 border-white" />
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
              onClick={closeAI}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            />

            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="relative w-full max-w-full sm:max-w-md h-dvh max-h-dvh bg-[#F6EFE2] dark:bg-[#1C1410] shadow-2xl flex flex-col z-10 border-l-[3px] border-[#5C3A21] dark:border-[#8C6239] pt-[env(safe-area-inset-top)]"
            >
              {/* Header */}
              <div className="relative overflow-hidden p-3 sm:p-4 border-b-2 border-[#5C3A21]/30 dark:border-[#8C6239]/40 flex items-center justify-between gap-3 bg-gradient-to-r from-[#F3D9B8] via-[#FCF9F2] to-[#F6EFE2] dark:from-[#422B1D] dark:via-[#241912] dark:to-[#1C1410]">
                <Sparkles aria-hidden="true" className="chef-rasa-twinkle absolute top-2 left-[42%] w-4 h-4 text-[#D99B26] pointer-events-none" />
                <Sparkles aria-hidden="true" className="chef-rasa-twinkle absolute bottom-2 right-16 w-3.5 h-3.5 text-[#C85A32] pointer-events-none [animation-delay:0.7s]" />
                <div className="relative flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <div className="chef-rasa-wiggle-slow w-14 h-14 rounded-full overflow-hidden border-2 border-[#2C1E16] shadow-[2px_2px_0px_#2C1E16] bg-[#F6EFE2]">
                      <Image
                        src="/chef-rasa.png"
                        alt="Chef Rasa"
                        width={512}
                        height={512}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span aria-hidden="true" className="chef-rasa-online absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#4A7C59] border-2 border-white" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-black text-lg sm:text-xl leading-tight text-[#2C1E16] dark:text-[#F6EFE2] truncate">
                      Chef Rasa
                    </h3>
                    <p className="text-[11px] sm:text-xs font-bold text-[#5C3A21] dark:text-[#D9C8AA] truncate">
                      {language === 'en' ? 'Resepedia AI Kitchen Assistant' : 'Asisten Dapur AI Resepedia'}
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] sm:text-xs font-black text-[#4A7C59] dark:text-[#8FC7A0] truncate">
                      <span aria-hidden="true" className="chef-rasa-online w-2 h-2 rounded-full bg-[#4A7C59] shrink-0" />
                      {currentRecipeContext
                        ? `${language === 'en' ? 'Discussing' : 'Membahas'}: ${currentRecipeContext.title}`
                        : language === 'en'
                          ? 'Ready to help'
                          : 'Siap membantu'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeAI}
                  className="relative min-w-11 min-h-11 grid place-items-center rounded-xl bg-[#EFE4CE] dark:bg-[#2C1E16] text-[#5C3A21] dark:text-[#D9C8AA] border-2 border-[#5C3A21]/40 hover:border-[#C85A32] hover:rotate-90 transition-all duration-300 shrink-0"
                  title={language === 'en' ? 'Close' : 'Tutup'}
                  aria-label={language === 'en' ? 'Close Chef Rasa' : 'Tutup Chef Rasa'}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {currentRecipeContext && (
                <div className="px-4 py-2.5 bg-[#EFE4CE] dark:bg-[#2C1E16] border-b-2 border-[#5C3A21]/20 dark:border-[#8C6239]/30 text-xs font-bold text-[#5C3A21] dark:text-[#D9C8AA] truncate">
                  <Image src="/chef-rasa.png" alt="" width={512} height={512} className="w-5 h-5 rounded-full object-cover inline-block mr-1.5 -mt-1 border border-[#2C1E16]" />
                  {language === 'en' ? 'Discussing recipe:' : 'Membahas resep:'}{' '}
                  <strong className="text-[#2C1E16] dark:text-[#F6EFE2]">
                    {currentRecipeContext.title}
                  </strong>
                </div>
              )}

              {/* Messages */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-4 no-scrollbar">
                {messages.map((msg, index) => (
                  <div
                    key={index}
                    className={`chef-rasa-pop-in flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'model' && (
                      <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-[#2C1E16] shrink-0 mt-0.5 bg-[#F6EFE2] shadow-[1px_1px_0px_#2C1E16]">
                        <Image
                          src="/chef-rasa.png"
                          alt=""
                          width={512}
                          height={512}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div
                      className={`max-w-[86%] sm:max-w-[82%] min-w-0 rounded-2xl px-3.5 py-3 text-sm leading-relaxed break-words ${
                        msg.role === 'user'
                          ? 'bg-[#C85A32] text-white rounded-tr-none border-2 border-[#2C1E16] shadow-[2px_2px_0px_#2C1E16]'
                          : 'bg-[#FCF9F2] dark:bg-[#241912] text-[#2C1E16] dark:text-[#F6EFE2] rounded-tl-none border-2 border-[#5C3A21]/40 dark:border-[#8C6239]/50 shadow-[2px_2px_0px_rgba(44,30,22,0.25)]'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      ) : msg.text ? (
                        <div className="ai-chef-markdown">
                          <Markdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              h1: ({ children }) => (
                                <h2 className="font-display font-black text-lg leading-snug mt-1 mb-2">{children}</h2>
                              ),
                              h2: ({ children }) => (
                                <h2 className="font-display font-black text-lg leading-snug mt-1 mb-2">{children}</h2>
                              ),
                              h3: ({ children }) => (
                                <h3 className="font-display font-black text-base leading-snug mt-4 mb-1.5 text-[#C85A32] dark:text-[#E26E45]">{children}</h3>
                              ),
                              p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                              ul: ({ children }) => <ul className="list-disc pl-5 mb-2 space-y-1">{children}</ul>,
                              ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 space-y-1">{children}</ol>,
                              li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                              strong: ({ children }) => <strong className="font-black">{children}</strong>,
                              a: ({ children, href }) => (
                                <a href={href} target="_blank" rel="noreferrer" className="font-bold text-[#C85A32] underline underline-offset-2 break-all">
                                  {children}
                                </a>
                              ),
                              code: ({ children }) => (
                                <code className="px-1 py-0.5 rounded bg-[#EFE4CE] dark:bg-[#2C1E16] text-[0.85em] break-all">{children}</code>
                              ),
                              table: ({ children }) => (
                                <div className="overflow-x-auto my-2">
                                  <table className="w-full text-left text-xs border-collapse">{children}</table>
                                </div>
                              ),
                              th: ({ children }) => (
                                <th className="border border-[#5C3A21]/40 px-2 py-1 font-black">{children}</th>
                              ),
                              td: ({ children }) => (
                                <td className="border border-[#5C3A21]/40 px-2 py-1">{children}</td>
                              ),
                            }}
                          >
                            {msg.text}
                          </Markdown>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-2 font-bold text-[#8C6239]" role="status">
                          <span aria-hidden="true" className="inline-flex items-end gap-1 pb-0.5">
                            <span className="chef-rasa-typing-dot w-2 h-2 rounded-full bg-[#C85A32]" />
                            <span className="chef-rasa-typing-dot w-2 h-2 rounded-full bg-[#D99B26] [animation-delay:0.18s]" />
                            <span className="chef-rasa-typing-dot w-2 h-2 rounded-full bg-[#4A7C59] [animation-delay:0.36s]" />
                          </span>
                          {language === 'en' ? 'Chef Rasa is cooking up an answer…' : 'Chef Rasa sedang meracik jawaban…'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}

                {isStreaming && messages[messages.length - 1]?.text && (
                  <div className="flex items-center gap-2 text-xs font-bold text-[#C85A32] pl-12" role="status">
                    <span aria-hidden="true" className="inline-flex items-end gap-1">
                      <span className="chef-rasa-typing-dot w-1.5 h-1.5 rounded-full bg-[#C85A32]" />
                      <span className="chef-rasa-typing-dot w-1.5 h-1.5 rounded-full bg-[#D99B26] [animation-delay:0.18s]" />
                      <span className="chef-rasa-typing-dot w-1.5 h-1.5 rounded-full bg-[#4A7C59] [animation-delay:0.36s]" />
                    </span>
                    {language === 'en'
                      ? 'Chef Rasa is cooking up an answer…'
                      : 'Chef Rasa sedang meracik jawaban…'}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Suggestion chips */}
              <div className="px-3 sm:px-4 py-2 border-t-2 border-[#5C3A21]/20 dark:border-[#8C6239]/30 bg-[#F6EFE2] dark:bg-[#1C1410] flex gap-2 overflow-x-auto no-scrollbar">
                {contextualPrompts.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void handleSend(chip)}
                    disabled={isStreaming}
                    className="min-h-11 whitespace-nowrap px-3.5 py-2 rounded-xl bg-[#EFE4CE] dark:bg-[#2C1E16] hover:bg-[#E2D1B0] dark:hover:bg-[#422B1D] hover:-translate-y-0.5 hover:border-[#C85A32] hover:shadow-[2px_3px_0px_#2C1E16] active:scale-95 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none text-xs font-bold text-[#5C3A21] dark:text-[#D9C8AA] border-2 border-[#5C3A21]/30 transition-all duration-200 shrink-0"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Input */}
              <div className="px-3 sm:px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] border-t-2 border-[#5C3A21]/30 dark:border-[#8C6239]/40 bg-[#FCF9F2] dark:bg-[#241912]">
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void handleSend();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    maxLength={MAX_INPUT_LENGTH}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder={
                      currentRecipeContext
                        ? language === 'en'
                          ? `Ask about ${currentRecipeContext.title}...`
                          : `Tanya bumbu ${currentRecipeContext.title}...`
                        : language === 'en'
                          ? 'Ask for cooking advice, spices, or recipes...'
                          : 'Tanya tips bumbu, cara masak, atau menu...'
                    }
                    disabled={isStreaming}
                    className="flex-1 min-w-0 min-h-12 px-4 py-3 rounded-xl bg-white dark:bg-[#1C1410] border-2 border-[#5C3A21]/40 dark:border-[#8C6239]/50 text-base text-[#2C1E16] dark:text-[#F6EFE2] placeholder:text-[#8C6239]/70 focus:outline-none focus:border-[#C85A32] focus:ring-4 focus:ring-[#C85A32]/25 transition-shadow disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || isStreaming}
                    className="group min-w-12 min-h-12 grid place-items-center bg-gradient-to-br from-[#C85A32] to-[#D99B26] hover:-translate-y-0.5 hover:shadow-[3px_4px_0px_#2C1E16] disabled:opacity-40 disabled:hover:translate-y-0 text-white rounded-xl border-2 border-[#2C1E16] shadow-[2px_2px_0px_#2C1E16] transition-all duration-200 active:scale-95 shrink-0"
                    title={language === 'en' ? 'Send message' : 'Kirim pesan'}
                    aria-label={language === 'en' ? 'Send message' : 'Kirim pesan'}
                  >
                    <Send className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </form>
                <p className="mt-2 text-center text-[11px] font-semibold text-[#8C6239]">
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
