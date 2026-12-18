'use client';

import React from 'react';
import { Users, Minus, Plus, Shield } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { playClickSound } from '@/lib/utils/sound-effects';
import { motion, useReducedMotion } from 'motion/react';

interface PortionScalerProps {
  multiplier: number;
  onMultiplierChange: (newMult: number) => void;
  baseServings?: string;
}

export default function PortionScaler({
  multiplier,
  onMultiplierChange,
  baseServings = '4 Porsi',
}: PortionScalerProps) {
  const { t, language } = useLanguage();
  const reduceMotion = useReducedMotion();
  const baseNum = parseInt(baseServings.replace(/[^0-9]/g, '')) || 4;
  const currentServings = Math.round(baseNum * multiplier);

  const presets = [
    { label: language === 'en' ? 'Solo' : '1 Orang', mult: 1 / baseNum, desc: '🧍 ' + (language === 'en' ? 'Solo Traveler' : 'Pengelana Tunggal') },
    { label: language === 'en' ? 'Duo' : 'Berdua', mult: 2 / baseNum, desc: '👥 ' + (language === 'en' ? 'Duo Feast' : 'Jamuan Berdua') },
    { label: language === 'en' ? 'Party' : '4 Orang', mult: 4 / baseNum, desc: '⛺ ' + (language === 'en' ? 'Small Party' : 'Rombongan') },
    { label: language === 'en' ? 'Feast' : 'Kenduri', mult: 8 / baseNum, desc: '🏰 ' + (language === 'en' ? 'Grand Banquet' : 'Kenduri Agung') },
  ];

  const handleDecrease = () => {
    playClickSound();
    if (multiplier > 0.5) {
      onMultiplierChange(Number(Math.max(0.5, multiplier - 0.5).toFixed(1)));
    }
  };

  const handleIncrease = () => {
    playClickSound();
    if (multiplier < 5) {
      onMultiplierChange(Number((multiplier + 0.5).toFixed(1)));
    }
  };

  const handleSelectPreset = (mult: number) => {
    playClickSound();
    const cleanMult = Number(Math.max(0.25, Math.min(5, mult)).toFixed(2));
    onMultiplierChange(cleanMult);
  };

  return (
    <div className="p-3.5 bg-[#EFE4CE] dark:bg-[#2C1E16] rounded-2xl border border-[#5C3A21]/30 dark:border-[#8C6239]/50 shadow-[0_6px_18px_-10px_rgba(44,30,22,0.35)] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#C85A32] text-white flex items-center justify-center border border-[#2C1E16] shadow-[0_6px_18px_-10px_rgba(44,30,22,0.35)]">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-black text-[#2C1E16] dark:text-[#F6EFE2] block">
              {language === 'en' ? 'Party Size & Portions' : 'Ukuran Rombongan & Porsi'}
            </span>
            <span className="text-[11px] font-semibold text-[#5C3A21] dark:text-[#D9C8AA]">
              <motion.span
                key={currentServings}
                className="inline-block"
                initial={reduceMotion ? false : { opacity: 0.4, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                {currentServings}
              </motion.span>{' '}
              {language === 'en' ? 'Servings' : 'Porsi'} ({multiplier}x {t('takaran')})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleDecrease}
            disabled={multiplier <= 0.5}
            className="pressable w-11 h-11 rounded-xl bg-[#FCF9F2] dark:bg-[#422B1D] border border-[#5C3A21] flex items-center justify-center text-[#2C1E16] dark:text-[#F6EFE2] disabled:opacity-40 hover:bg-[#E2D1B0] transition-[background-color,opacity,transform] duration-100 ease-out"
            title={t('Kurangi porsi')}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <motion.span
            key={multiplier}
            className="inline-block font-mono font-black text-xs w-9 text-center text-[#C85A32] dark:text-[#E26E45]"
            initial={reduceMotion ? false : { scale: 1.18 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
          >
            {multiplier}x
          </motion.span>
          <button
            onClick={handleIncrease}
            disabled={multiplier >= 5}
            className="pressable w-11 h-11 rounded-xl bg-[#FCF9F2] dark:bg-[#422B1D] border border-[#5C3A21] flex items-center justify-center text-[#2C1E16] dark:text-[#F6EFE2] disabled:opacity-40 hover:bg-[#E2D1B0] transition-[background-color,opacity,transform] duration-100 ease-out"
            title={t('Tambah porsi')}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* RPG Party Size Presets */}
      <div className="grid grid-cols-2 min-[420px]:grid-cols-4 gap-1.5 pt-1 border-t border-[#5C3A21]/20 dark:border-[#8C6239]/30">
        {presets.map((p, idx) => {
          const isSelected = Math.abs(multiplier - p.mult) < 0.05;
          return (
            <button
              key={idx}
              onClick={() => handleSelectPreset(p.mult)}
              className={`pressable min-h-11 py-2 px-1 rounded-xl text-[11px] font-bold text-center border transition-[color,background-color,border-color,transform] duration-150 ease-out ${
                isSelected
                  ? 'bg-[#C85A32] text-white border-[#2C1E16] shadow-[0_6px_18px_-10px_rgba(44,30,22,0.35)]'
                  : 'bg-[#FCF9F2] dark:bg-[#241912] text-[#5C3A21] dark:text-[#D9C8AA] border-[#5C3A21]/30 hover:border-[#5C3A21]'
              }`}
              title={p.desc}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
