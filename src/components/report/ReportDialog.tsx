'use client';

import React, { useEffect, useState } from 'react';
import { Flag, X } from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import { playClickSound } from '@/lib/utils/sound-effects';
import { motion, useReducedMotion } from 'motion/react';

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
  const reduceMotion = useReducedMotion();
  // Animasi keluar lebih cepat (150ms) sebelum onClose benar-benar dipanggil.
  const [closing, setClosing] = useState(false);
  const requestClose = () => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(onClose, reduceMotion ? 0 : 160);
  };

  // Reset isian setiap dialog dibuka untuk target baru.
  useEffect(() => {
    if (target) {
      setClosing(false);
      setReasonChoice(REASONS[0].id);
      setReasonText('');
      setIsSubmitting(false);
    }
  }, [target]);

  // Tutup dengan Escape (selaras pola dialog existing).
  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose, closing, reduceMotion]);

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
      requestClose();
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
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: closing ? 0 : 1 }}
      transition={{ duration: closing ? 0.15 : 0.28, ease: 'easeOut' }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
      onClick={requestClose}
      role="dialog"
      aria-modal="true"
      aria-label={en ? 'Report content' : 'Laporkan konten'}
    >
      <motion.div
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.99 }}
        animate={
          closing
            ? { opacity: 0, y: reduceMotion ? 0 : 12 }
            : { opacity: 1, y: 0, scale: 1 }
        }
        transition={{ duration: closing ? 0.15 : 0.28, ease: 'easeOut' }}
        className="card-archive w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-t-[1.25rem] sm:rounded-2xl shadow-lift pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 p-4 sm:p-5 bg-surface-container-low border-b border-outline-variant">
          <h2 className="type-h3 text-lg flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 shrink-0 rounded-full bg-primary text-on-primary flex items-center justify-center">
              <Flag className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="archive-kicker block">{en ? 'Content Report' : 'Laporan Konten'}</span>
              <span className="block truncate">
              {target.type === 'comment'
                ? en
                  ? 'Report this comment'
                  : 'Laporkan komentar ini'
                : en
                  ? 'Report this recipe'
                  : 'Laporkan resep ini'}
              </span>
            </span>
          </h2>
          <button
            type="button"
            autoFocus
            onClick={requestClose}
            aria-label={en ? 'Close' : 'Tutup'}
            className="pressable w-11 h-11 shrink-0 grid place-items-center rounded-full bg-surface-container text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary transition-[color,border-color,transform] duration-150 ease-out"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {target.recipeTitle && (
            <p className="text-sm text-on-surface-variant break-words">
              {en ? 'Recipe: ' : 'Resep: '}
              <span className="font-bold text-on-surface">{target.recipeTitle}</span>
            </p>
          )}
          {target.type === 'comment' && target.commentText && (
            <blockquote className="text-sm italic text-on-surface-variant bg-surface-container border-l-4 border-primary rounded-r-xl px-3.5 py-2.5 break-words line-clamp-3">
              “{target.commentText.slice(0, 200)}”
            </blockquote>
          )}

          {authLoading ? (
            <p className="text-sm font-semibold text-on-surface-variant text-center py-4" role="status">
              {en ? 'Checking your sign-in…' : 'Memeriksa status masuk…'}
            </p>
          ) : !user ? (
            /* Tamu: ajakan login ramah mengikuti pola login Google existing,
               tanpa redirect paksa. */
            <div className="space-y-3 text-center py-1">
              <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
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
                className="btn-primary w-full min-h-12 text-sm"
              >
                {en ? 'Sign in with Google' : 'Masuk dengan Google'}
              </button>
              <button
                type="button"
                onClick={requestClose}
                className="btn-secondary w-full text-sm"
              >
                {en ? 'Maybe later' : 'Nanti saja'}
              </button>
            </div>
          ) : (
            <>
              <fieldset className="space-y-2">
                <legend className="archive-kicker mb-2">
                  {en ? 'Reason' : 'Alasan laporan'}
                </legend>
                {REASONS.map((r) => {
                  const selected = reasonChoice === r.id;
                  return (
                    <label
                      key={r.id}
                      className={`flex min-h-12 items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer transition-[color,background-color,border-color,box-shadow] duration-150 ease-out focus-within:ring-2 focus-within:ring-primary/40 ${
                        selected
                          ? 'bg-primary-fixed border-primary text-on-surface'
                          : 'bg-surface-container-low border-outline-variant text-on-surface-variant hover:border-outline'
                      }`}
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        value={r.id}
                        checked={selected}
                        onChange={() => setReasonChoice(r.id)}
                        className="w-5 h-5 shrink-0 accent-[#A64422]"
                      />
                      {en ? r.en : r.id}
                    </label>
                  );
                })}
              </fieldset>

              <div className="space-y-1.5">
                <label
                  htmlFor="report-detail"
                  className="archive-kicker block"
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
                  className="input-archive text-sm"
                />
                <p className="text-xs font-mono text-on-surface-variant text-right">
                  {reasonText.length}/500
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={requestClose}
                  disabled={isSubmitting}
                  className="btn-secondary flex-1 min-h-12 text-sm disabled:opacity-50"
                >
                  {en ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="btn-primary flex-1 min-h-12 text-sm disabled:opacity-50"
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
      </motion.div>
    </motion.div>
  );
}
