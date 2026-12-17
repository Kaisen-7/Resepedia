'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarRange, Check, Compass, Trophy } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { getWeeklyChallenge, type WeeklyChallengeSelection } from '@/lib/utils/weekly-challenge';
import { playClickSound } from '@/lib/utils/sound-effects';

const DONE_KEY = 'resepedia_weekly_challenge_done';

/**
 * Kartu Tantangan Mingguan di Beranda (Paket 4).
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
    <section
      aria-label={en ? 'Weekly cooking challenge' : 'Tantangan memasak mingguan'}
      className="bg-[#FCF9F2] dark:bg-[#241912] rounded-2xl p-4 sm:p-6 border-[3px] border-[#D99B26] shadow-[4px_4px_0px_#2C1E16] flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6"
    >
      <div className="flex items-start gap-3.5 flex-1 min-w-0">
        <div className="w-11 h-11 shrink-0 rounded-xl bg-[#D99B26] text-[#2C1E16] flex items-center justify-center border-2 border-[#2C1E16] shadow-[2px_2px_0px_#2C1E16]">
          <Trophy className="w-5 h-5" />
        </div>
        <div className="min-w-0 space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#9E6E12] dark:text-[#E9B858]">
            <CalendarRange className="w-3.5 h-3.5" />
            {en ? `Weekly Challenge · Week ${isoWeek}` : `Tantangan Mingguan · Minggu ke-${isoWeek}`}
          </p>
          <h3 className="font-display font-black text-base sm:text-xl text-[#2C1E16] dark:text-[#F6EFE2] break-words">
            {en ? challenge.titleEn : challenge.titleId}
          </h3>
          <p className="text-xs sm:text-sm text-[#5C3A21] dark:text-[#D9C8AA] leading-relaxed">
            {en ? challenge.descriptionEn : challenge.descriptionId}
          </p>
          {done && (
            <p className="inline-flex items-center gap-1 text-xs font-black text-[#4A7C59] dark:text-[#88C59A]">
              <Check className="w-3.5 h-3.5 stroke-3" />
              {en ? 'Done this week — nice work, Chef!' : 'Selesai minggu ini — mantap, Chef!'}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col min-[420px]:flex-row sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
        {challenge.regionSlug && (
          <Link
            href={`/daerah/${challenge.regionSlug}`}
            onClick={() => playClickSound()}
            className="flex-1 sm:flex-initial min-h-11 px-4 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#A64422] text-white font-black text-xs border-2 border-[#2C1E16] shadow-[2px_2px_0px_#2C1E16] active:translate-y-0.5 inline-flex items-center justify-center gap-1.5"
          >
            <Compass className="w-4 h-4" />
            {en
              ? `Explore ${challenge.regionLabelEn} recipes`
              : `Jelajahi resep ${challenge.regionLabelId}`}
          </Link>
        )}
        <button
          type="button"
          onClick={toggleDone}
          aria-pressed={done}
          className={`flex-1 sm:flex-initial min-h-11 px-4 py-2.5 rounded-xl font-black text-xs border-2 active:translate-y-0.5 inline-flex items-center justify-center gap-1.5 ${
            done
              ? 'bg-[#4A7C59] text-white border-[#2C1E16] shadow-[2px_2px_0px_#2C1E16]'
              : 'bg-[#EFE4CE] dark:bg-[#2C1E16] text-[#2C1E16] dark:text-[#F6EFE2] border-[#5C3A21]/50'
          }`}
        >
          <Check className="w-4 h-4" />
          {done
            ? en
              ? 'Tried it!'
              : 'Sudah kucoba!'
            : en
              ? 'Mark as tried'
              : 'Tandai sudah kucoba'}
        </button>
      </div>
    </section>
  );
}
