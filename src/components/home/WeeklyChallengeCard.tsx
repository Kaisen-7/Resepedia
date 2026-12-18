'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Trophy } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { getWeeklyChallenge, type WeeklyChallengeSelection } from '@/lib/utils/weekly-challenge';
import { playClickSound } from '@/lib/utils/sound-effects';
import Reveal from '@/components/motion/Reveal';

const DONE_KEY = 'resepedia_weekly_challenge_done';

/**
 * Panel Tantangan Mingguan di Beranda (Paket 4).
 * Tantangan dipilih deterministik dari minggu ISO tanggal sekarang;
 * tanda "sudah kucoba" hanya disimpan lokal (localStorage per minggu).
 * Dirender setelah mount agar tidak ada beda hasil server/client.
 */
export default function WeeklyChallengeCard() {
  const { language } = useLanguage();
  const [selection, setSelection] = useState<WeeklyChallengeSelection | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const sel = getWeeklyChallenge();
    setSelection(sel);
    try {
      setDone(localStorage.getItem(DONE_KEY) === sel.weekKey);
    } catch {
      setDone(false);
    }
  }, []);

  if (!selection) return null;

  const en = language === 'en';
  const { challenge, isoWeek } = selection;

  const toggleDone = () => {
    playClickSound();
    const next = !done;
    setDone(next);
    try {
      if (next) localStorage.setItem(DONE_KEY, selection.weekKey);
      else localStorage.removeItem(DONE_KEY);
    } catch {}
  };

  return (
    <Reveal>
    <section
      aria-label={en ? 'Weekly cooking challenge' : 'Tantangan memasak mingguan'}
      className="card-archive card-lift p-5 sm:p-8"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-2xl">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-outline-variant bg-accent-light text-accent">
              <Trophy className="h-5 w-5" />
            </span>
            <p className="archive-kicker">
              {en
                ? `02 — Weekly Challenge · Week ${isoWeek}`
                : `02 — Tantangan Mingguan · Minggu ke-${isoWeek}`}
            </p>
          </div>
          <h3 className="type-h3 mt-4 break-words text-on-surface">
            {en ? challenge.titleEn : challenge.titleId}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-on-surface-variant sm:text-base">
            {en ? challenge.descriptionEn : challenge.descriptionId}
          </p>
          {done && (
            <p className="stamp-label stamp-settle mt-4 inline-flex items-center gap-1.5 text-secondary">
              <Check className="h-3.5 w-3.5 stroke-3" />
              {en ? 'Done this week' : 'Selesai minggu ini'}
            </p>
          )}
        </div>

        <div className="flex w-full shrink-0 flex-col gap-2.5 min-[420px]:flex-row lg:w-auto lg:flex-col lg:items-stretch">
          {challenge.regionSlug && (
            <Link
              href={`/daerah/${challenge.regionSlug}`}
              onClick={() => playClickSound()}
              className="btn-primary flex-1 text-sm lg:flex-initial"
            >
              {en
                ? `Explore ${challenge.regionLabelEn} recipes`
                : `Jelajahi resep ${challenge.regionLabelId}`}
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
          <button
            type="button"
            onClick={toggleDone}
            aria-pressed={done}
            className={`btn-secondary flex-1 text-sm lg:flex-initial ${
              done ? 'border-secondary text-secondary' : ''
            }`}
          >
            <Check className="h-4 w-4" />
            {done
              ? en
                ? 'Tried it!'
                : 'Sudah kucoba!'
              : en
                ? 'Mark as tried'
                : 'Tandai sudah kucoba'}
          </button>
        </div>
      </div>
    </section>
    </Reveal>
  );
}
