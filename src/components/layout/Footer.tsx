'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, ChefHat } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  isSoundEnabled,
  setSoundEnabled,
  playClickSound,
} from '@/lib/utils/sound-effects';

export default function Footer() {
  const { t, language } = useLanguage();
  const en = language === 'en';
  // Mati secara bawaan untuk pengunjung baru; disinkronkan setelah mount.
  const [soundActive, setSoundActive] = useState(false);

  useEffect(() => {
    setSoundActive(isSoundEnabled());
    const handleSoundPrefChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ enabled?: unknown }>).detail;
      setSoundActive(
        typeof detail?.enabled === 'boolean' ? detail.enabled : isSoundEnabled()
      );
    };
    window.addEventListener('sound-pref-changed', handleSoundPrefChanged);
    return () =>
      window.removeEventListener('sound-pref-changed', handleSoundPrefChanged);
  }, []);

  const toggleSound = () => {
    const next = !soundActive;
    setSoundActive(next);
    setSoundEnabled(next);
    if (next) playClickSound();
  };

  const regionLinks = [
    { href: '/daerah/sumatra', label: 'Sumatra', note: 'Rendang, Gulai' },
    { href: '/daerah/jawa', label: en ? 'Java' : 'Jawa', note: 'Gudeg, Rawon, Soto' },
    { href: '/daerah/bali', label: 'Bali', note: 'Sate Lilit, Ayam Betutu' },
    { href: '/daerah/sulawesi', label: 'Sulawesi', note: 'Coto, Woku, Konro' },
    { href: '/daerah/kalimantan', label: 'Kalimantan', note: 'Soto Banjar' },
    { href: '/daerah/papua', label: 'Papua', note: 'Papeda' },
  ];

  const featureLinks = [
    { href: '/eksplorasi', label: en ? 'Archipelago Catalog' : 'Eksplorasi Semua Resep' },
    { href: '/resep/tambah', label: t('Tulis Resep') },
    { href: '/belanja', label: t('Daftar Belanja') },
    { href: '/koleksi', label: t('Koleksi') },
    { href: '/profil', label: t('Pengaturan & Preferensi') },
  ];

  return (
    <footer className="mt-20 bg-surface-container-low pb-[calc(8rem+env(safe-area-inset-bottom))] pt-12 text-on-surface-variant md:pb-14 sm:pt-16">
      <div className="container-archive">
        <div className="archive-rule pt-10 sm:pt-12">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-12 md:gap-8">
            {/* Kop besar arsip */}
            <div className="space-y-5 sm:col-span-2 md:col-span-6 lg:col-span-5">
              <p className="archive-kicker">
                {en ? 'Archipelago Kitchen Archive' : 'Arsip Dapur Nusantara'}
              </p>
              <Link href="/" className="inline-flex min-h-11 max-w-full items-center gap-3">
                <span className="block h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-outline-variant">
                  <Image
                    src="/logo.png"
                    alt="Logo Resepedia"
                    width={512}
                    height={512}
                    sizes="44px"
                    className="h-full w-full object-cover"
                  />
                </span>
                <span className="type-h2 text-on-surface">Resepedia</span>
              </Link>
              <p className="max-w-md text-sm leading-relaxed">
                {en
                  ? 'An archive of Indonesian recipes, with a spice almanac, hands-free cooking mode, and measured portion scaling.'
                  : 'Arsip resep masakan Nusantara, dilengkapi Kitab Rempah & Substitusi, mode memasak bebas genggam, dan takaran porsi terukur.'}
              </p>
              <p className="flex items-center gap-2 text-sm font-semibold text-secondary">
                <ChefHat className="h-4 w-4 shrink-0" />
                <span>
                  {en
                    ? 'Curated with home cooks across the archipelago'
                    : 'Dikelola bersama koki rumahan penjaga warisan Nusantara'}
                </span>
              </p>
            </div>

            {/* Indeks daerah */}
            <nav aria-label={en ? 'Archipelago Regions' : 'Kepulauan Citarasa'} className="md:col-span-3 lg:col-span-4">
              <h4 className="archive-kicker">{en ? 'Archipelago Regions' : 'Kepulauan Citarasa'}</h4>
              <ul className="mt-3">
                {regionLinks.map((link, i) => (
                  <li key={link.href} className="border-b border-outline-variant/60 last:border-b-0">
                    <Link
                      href={link.href}
                      className="group flex min-h-11 items-baseline gap-3 py-1 text-sm transition-colors hover:text-primary"
                    >
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="font-semibold text-on-surface group-hover:text-primary">
                        {link.label}
                      </span>
                      <span className="truncate text-xs">({link.note})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Pintasan */}
            <nav aria-label={en ? 'Features' : 'Fitur & Pintasan'} className="md:col-span-3">
              <h4 className="archive-kicker">{en ? 'Features' : 'Fitur & Pintasan'}</h4>
              <ul className="mt-3">
                {featureLinks.map((link) => (
                  <li key={link.href} className="border-b border-outline-variant/60 last:border-b-0">
                    <Link
                      href={link.href}
                      className="group flex min-h-11 items-center justify-between gap-2 py-1 text-sm font-semibold text-on-surface transition-colors hover:text-primary"
                    >
                      <span>{link.label}</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-on-surface-variant transition-colors group-hover:text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Meta arsip */}
          <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-outline-variant pt-6 font-mono text-[11px] uppercase tracking-[0.14em] sm:flex-row sm:items-center">
            <p>
              © {new Date().getFullYear()} Resepedia —{' '}
              {en ? 'For Indonesian culinary heritage' : 'Untuk pusaka kuliner Nusantara'}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <button
                type="button"
                onClick={toggleSound}
                aria-pressed={soundActive}
                aria-label={
                  en
                    ? soundActive
                      ? 'Turn sound effects off'
                      : 'Turn sound effects on'
                    : soundActive
                      ? 'Matikan efek suara'
                      : 'Nyalakan efek suara'
                }
                className="-mx-2 inline-flex min-h-11 items-center px-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-on-surface-variant transition hover:text-primary active:scale-95 motion-reduce:active:scale-100"
              >
                {en
                  ? `Sound: ${soundActive ? 'On' : 'Off'}`
                  : `Suara: ${soundActive ? 'Aktif' : 'Mati'}`}
              </button>
              <p>{en ? 'Offline-first · Kitchen-friendly' : 'Offline-first · Ramah dapur'}</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
