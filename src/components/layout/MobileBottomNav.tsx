'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import { Home, Compass, Feather, ShoppingBag, BookOpen } from 'lucide-react';
import { playClickSound } from '@/lib/utils/sound-effects';
import { motion, useReducedMotion } from 'motion/react';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { language } = useLanguage();
  const reduceMotion = useReducedMotion();

  const tabs = [
    {
      label: language === 'en' ? 'Tavern' : 'Kedai',
      href: '/',
      icon: Home,
    },
    {
      label: language === 'en' ? 'Map' : 'Peta',
      href: '/eksplorasi',
      icon: Compass,
    },
    {
      label: language === 'en' ? 'Craft' : 'Tulis',
      href: '/resep/tambah',
      icon: Feather,
      isAction: true,
    },
    {
      label: language === 'en' ? 'Basket' : 'Bakul',
      href: '/belanja',
      icon: ShoppingBag,
    },
    {
      label: language === 'en' ? 'Grimoire' : 'Buku',
      href: '/profil',
      icon: BookOpen,
    },
  ];

  return (
    <nav
      aria-label="Navigasi Utama Bawah"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant bg-surface px-1 pt-1 shadow-[0_-8px_24px_-16px_rgba(44,30,22,0.45)] pb-[max(env(safe-area-inset-bottom),0.45rem)] sm:px-2 md:hidden"
    >
      <div className="mx-auto flex w-full max-w-md items-stretch justify-around">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href;

          if (tab.isAction) {
            return (
              <Link
                key={tab.href}
                href={tab.href}
                onClick={() => playClickSound()}
                aria-current={isActive ? 'page' : undefined}
                className="pressable group -mt-5 flex min-h-14 min-w-0 flex-1 flex-col items-center justify-start rounded-xl"
                title="Tulis Resep Masakan Baru"
                aria-label={tab.label}
              >
                {/* Tombol primer: satu-satunya hard shadow di nav bawah */}
                <span className="flex h-12 w-12 items-center justify-center rounded-full border-[1.5px] border-wood-900 bg-primary text-on-primary shadow-[3px_3px_0_0_var(--color-wood-900)] ring-4 ring-surface transition-transform duration-100 ease-out group-active:translate-y-0.5">
                  <Feather className="h-5 w-5 stroke-[2.5]" />
                </span>
                <span className="mt-1 text-[11px] font-bold leading-tight tracking-tight text-primary">
                  {tab.label}
                </span>
              </Link>
            );
          }

          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              onClick={() => playClickSound()}
              aria-label={tab.label}
              aria-current={isActive ? 'page' : undefined}
              className={`pressable relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-1 py-1.5 transition-[color,transform] duration-150 ease-out ${
                isActive
                  ? 'font-bold text-primary'
                  : 'font-semibold text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {/* Indikator aktif: garis terracotta yang bergeser antar tab */}
              {isActive && (
                <motion.span
                  layoutId="mobile-nav-indicator"
                  aria-hidden="true"
                  className="absolute -top-1 h-0.5 w-8 rounded-full bg-primary"
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { duration: 0.25, ease: 'easeOut' }
                  }
                />
              )}
              <Icon
                className={`h-5 w-5 transition-transform duration-150 ease-out ${
                  isActive ? 'scale-110 stroke-[2.5]' : 'stroke-2'
                }`}
              />
              <span className="mt-0.5 max-w-full truncate text-[11px] leading-tight tracking-tight">
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
