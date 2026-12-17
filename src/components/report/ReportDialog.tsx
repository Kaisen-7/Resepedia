'use client';

import React, { useEffect, useState } from 'react';
import { Flag, X } from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import { playClickSound } from '@/lib/utils/sound-effects';

/**
 * Dialog Laporan (Paket 4) — melaporkan resep atau komentar.
 *
 * Laporan ditulis client SDK ke collection `reports`. Firestore Rules
 * hanya mengizinkan create oleh pengguna login untuk dirinya sendiri
 * (reporterId == auth.uid, status 'open', reason ≤ 500); baca/ubah/hapus
 * dari client ditolak — admin menanganinya via Admin SDK di /admin/laporan.
 */

export interface ReportTarget {
  type: 'recipe' | 'comment';
  /** ID dokumen target: recipeId untuk resep, commentId untuk komentar. */
  targetId: string;
  recipeSlug: string;
  recipeTitle?: string;
  /** Cuplikan teks komentar yang dilaporkan (dipotong maks. 200 karakter). */
  commentText?: string;
}

// Label kanonis yang disimpan ke Firestore selalu Bahasa Indonesia agar
// panel admin konsisten; label tampilan mengikuti bahasa antarmuka.
const REASONS = [
  { id: 'Spam', en: 'Spam' },
  { id: 'Konten tidak pantas', en: 'Inappropriate content' },
  { id: 'Informasi salah', en: 'Incorrect information' },
  { id: 'Lainnya', en: 'Other' },
] as const;

interface ReportDialogProps {
  target: ReportTarget | null;
  onClose: () => void;
}

export default function ReportDialog({ target, onClose }: ReportDialogProps) {
  const { user, loading: authLoading, signInWithGoogle } = useAuth();
  const { language } = useLanguage();
  const toast = useToast();
  const [reasonChoice, setReasonChoice] = useState<string>(REASONS[0].id);
  const [reasonText, setReasonText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset isian setiap dialog dibuka untuk target baru.
  useEffect(() => {
    if (target) {
      setReasonChoice(REASONS[0].id);
      setReasonText('');
      setIsSubmitting(false);
    }
  }, [target]);

  // Tutup dengan Escape (selaras pola dialog existing).
  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const en = language === 'en';

  const handleSubmit = async () => {
    if (!user || isSubmitting) return;
    playClickSound();
    setIsSubmitting(true);
    try {
      const detail = reasonText.trim();
      const reason = (detail ? `${reasonChoice}: ${detail}` : reasonChoice).slice(0, 500);
      const data: Record<string, unknown> = {
        type: target.type,
        targetId: target.targetId,
        recipeSlug: target.recipeSlug,
        reporterId: user.uid,
        reason,
        status: 'open',
        createdAt: serverTimestamp(),
      };
      if (target.recipeTitle) data.recipeTitle = target.recipeTitle.slice(0, 200);
      if (target.type === 'comment' && target.commentText) {
        data.commentText = target.commentText.slice(0, 200);
      }
      if (user.displayName) data.reporterName = user.displayName.slice(0, 100);

      await addDoc(collection(db, 'reports'), data);
      toast.success(
        en
          ? 'Report sent. Thank you for keeping Resepedia friendly!'
          : 'Laporan terkirim. Terima kasih sudah menjaga Resepedia tetap ramah!'
      );
      onClose();
    } catch {
      toast.error(
        en
          ? 'Could not send the report. Please try again in a moment.'
          : 'Laporan belum bisa terkirim. Coba lagi sebentar lagi ya.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={en ? 'Report content' : 'Laporkan konten'}
    >
      <div
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#FCF9F2] dark:bg-[#241912] border-[3px] border-[#5C3A21] dark:border-[#8C6239] shadow-[6px_6px_0px_#2C1E16] pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 p-4 sm:p-5 bg-[#EFE4CE] dark:bg-[#2C1E16] border-b-2 border-[#5C3A21]/30">
          <h2 className="font-display font-black text-base sm:text-lg text-[#2C1E16] dark:text-[#F6EFE2] flex items-center gap-2 min-w-0">
            <span className="w-9 h-9 shrink-0 rounded-xl bg-[#C85A32] text-white flex items-center justify-center border-2 border-[#2C1E16]">
              <Flag className="w-4 h-4" />
            </span>
            <span className="truncate">
              {target.type === 'comment'
                ? en
                  ? 'Report this comment'
                  : 'Laporkan komentar ini'
                : en
                  ? 'Report this recipe'
                  : 'Laporkan resep ini'}
            </span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={en ? 'Close' : 'Tutup'}
            className="w-11 h-11 shrink-0 grid place-items-center rounded-xl bg-[#F6EFE2] dark:bg-[#422B1D] text-[#2C1E16] dark:text-[#F6EFE2] border-2 border-[#5C3A21]/50 active:translate-y-0.5"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {target.recipeTitle && (
            <p className="text-xs font-bold text-[#5C3A21] dark:text-[#D9C8AA] break-words">
              {en ? 'Recipe: ' : 'Resep: '}
              <span className="text-[#2C1E16] dark:text-[#F6EFE2]">{target.recipeTitle}</span>
            </p>
          )}
          {target.type === 'comment' && target.commentText && (
            <blockquote className="text-xs italic text-[#5C3A21] dark:text-[#D9C8AA] bg-[#EFE4CE] dark:bg-[#2C1E16] border-l-4 border-[#C85A32] rounded-r-xl px-3 py-2.5 break-words line-clamp-3">
              “{target.commentText.slice(0, 200)}”
            </blockquote>
          )}

          {authLoading ? (
            <p className="text-sm font-bold text-[#8C6239] text-center py-4">
              {en ? 'Checking your sign-in…' : 'Memeriksa status masuk…'}
            </p>
          ) : !user ? (
            /* Tamu: ajakan login ramah mengikuti pola login Google existing,
               tanpa redirect paksa. */
            <div className="space-y-3 text-center py-1">
              <p className="text-sm text-[#5C3A21] dark:text-[#D9C8AA] leading-relaxed">
                {en
                  ? 'Please sign in first so we know who sent the report and can follow up. It only takes a moment.'
                  : 'Masuk dulu ya, agar kami tahu siapa pengirim laporan dan bisa menindaklanjutinya. Sebentar saja kok.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  signInWithGoogle();
                }}
                className="w-full min-h-12 px-5 py-3 rounded-xl bg-[#C85A32] hover:bg-[#A64422] text-white font-black text-sm border-2 border-[#2C1E16] shadow-[3px_3px_0px_#2C1E16] active:translate-y-0.5"
              >
                {en ? 'Sign in with Google' : 'Masuk dengan Google'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-11 px-5 py-2.5 rounded-xl bg-[#EFE4CE] dark:bg-[#2C1E16] text-[#2C1E16] dark:text-[#F6EFE2] font-black text-xs border-2 border-[#5C3A21]/50 active:translate-y-0.5"
              >
                {en ? 'Maybe later' : 'Nanti saja'}
              </button>
            </div>
          ) : (
            <>
              <fieldset className="space-y-2">
                <legend className="text-xs font-black uppercase tracking-wide text-[#8C6239] mb-1">
                  {en ? 'Reason' : 'Alasan laporan'}
                </legend>
                {REASONS.map((r) => {
                  const selected = reasonChoice === r.id;
                  return (
                    <label
                      key={r.id}
                      className={`flex min-h-11 items-center gap-2.5 px-3.5 py-2.5 rounded-xl border-2 text-sm font-bold cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#C85A32]/10 border-[#C85A32] text-[#2C1E16] dark:text-[#F6EFE2]'
                          : 'bg-[#EFE4CE] dark:bg-[#2C1E16] border-[#5C3A21]/30 text-[#5C3A21] dark:text-[#D9C8AA]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        value={r.id}
                        checked={selected}
                        onChange={() => setReasonChoice(r.id)}
                        className="w-4 h-4 shrink-0 accent-[#C85A32]"
                      />
                      {en ? r.en : r.id}
                    </label>
                  );
                })}
              </fieldset>

              <div className="space-y-1.5">
                <label
                  htmlFor="report-detail"
                  className="text-xs font-black uppercase tracking-wide text-[#8C6239] block"
                >
                  {en ? 'Extra details (optional)' : 'Detail tambahan (opsional)'}
                </label>
                <textarea
                  id="report-detail"
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder={
                    en
                      ? 'Tell us briefly what is wrong…'
                      : 'Ceritakan singkat apa yang bermasalah…'
                  }
                  className="w-full p-3.5 rounded-xl bg-white dark:bg-[#1C1410] border-2 border-[#5C3A21]/40 text-sm text-[#2C1E16] dark:text-[#F6EFE2] placeholder-[#8C6239]/60 focus:outline-none focus:border-[#C85A32]"
                />
                <p className="text-[11px] font-bold text-[#8C6239] text-right">
                  {reasonText.length}/500
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="flex-1 min-h-11 px-4 py-2.5 rounded-xl bg-[#EFE4CE] dark:bg-[#2C1E16] text-[#2C1E16] dark:text-[#F6EFE2] font-black text-sm border-2 border-[#5C3A21]/50 disabled:opacity-50 active:translate-y-0.5"
                >
                  {en ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-1 min-h-11 px-4 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#A64422] text-white font-black text-sm border-2 border-[#2C1E16] shadow-[2px_2px_0px_#2C1E16] disabled:opacity-50 active:translate-y-0.5 inline-flex items-center justify-center gap-2"
                >
                  <Flag className="w-4 h-4" />
                  {isSubmitting
                    ? en
                      ? 'Sending…'
                      : 'Mengirim…'
                    : en
                      ? 'Send report'
                      : 'Kirim laporan'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
