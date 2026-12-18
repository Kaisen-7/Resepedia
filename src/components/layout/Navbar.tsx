'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Plus,
  Search,
  User,
  Moon,
  Sun,
  X,
  BookOpen,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAI } from '@/contexts/AIContext';
import SpiceAlmanacDrawer from '@/components/recipe/SpiceAlmanacDrawer';
import { isSoundEnabled, setSoundEnabled, playClickSound } from '@/lib/utils/sound-effects';
import { getLocalMastery, UserMastery } from '@/lib/utils/mastery-storage';

/* Tombol ikon chrome: satu ukuran (44px), satu bahasa visual di semua aksi. */
const iconButtonClass =
  'h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low px-2 text-sm font-semibold text-on-surface-variant transition hover:border-primary hover:text-primary active:scale-95 motion-reduce:active:scale-100';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const { openAI } = useAI();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isAlmanacOpen, setIsAlmanacOpen] = useState(false);
  const [almanacInitialQuery, setAlmanacInitialQuery] = useState('');
  // Mati secara bawaan untuk pengunjung baru; disinkronkan setelah mount.
  const [soundActive, setSoundActive] = useState(false);
  const [mastery, setMastery] = useState<UserMastery | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setIsDarkMode(isDark);
    setSoundActive(isSoundEnabled());
    setMastery(getLocalMastery(user?.uid, language));

    const handleMasteryUpdate = () => {
      setMastery(getLocalMastery(user?.uid, language));
    };

    const handleOpenAlmanac = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail?.query) {
        setAlmanacInitialQuery(customEvent.detail.query);
      }
      setIsAlmanacOpen(true);
    };

    const handleSoundPrefChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ enabled?: unknown }>).detail;
      setSoundActive(
        typeof detail?.enabled === 'boolean' ? detail.enabled : isSoundEnabled()
      );
    };

    window.addEventListener('mastery-updated', handleMasteryUpdate);
    window.addEventListener('open-spice-almanac', handleOpenAlmanac);
    window.addEventListener('sound-pref-changed', handleSoundPrefChanged);

    return () => {
      window.removeEventListener('mastery-updated', handleMasteryUpdate);
      window.removeEventListener('open-spice-almanac', handleOpenAlmanac);
      window.removeEventListener('sound-pref-changed', handleSoundPrefChanged);
    };
  }, [user, language]);

  const toggleDarkMode = () => {
    playClickSound();
    const nextDark = !isDarkMode;
    setIsDarkMode(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    const saved = localStorage.getItem('culinary_prefs');
    const parsed = saved ? JSON.parse(saved) : {};
    parsed.darkMode = nextDark;
    localStorage.setItem('culinary_prefs', JSON.stringify(parsed));
  };

  const toggleSound = () => {
    const next = !soundActive;
    setSoundActive(next);
    setSoundEnabled(next);
    if (next) playClickSound();
  };

  const navLinks = [
    { name: t('Beranda'), href: '/' },
    { name: t('Eksplorasi'), href: '/eksplorasi' },
    { name: t('Koleksi'), href: '/koleksi' },
    { name: t('Daftar Belanja'), href: '/belanja' },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      playClickSound();
      router.push(`/eksplorasi?q=${encodeURIComponent(searchQuery.trim())}`);
      setIsSearchOpen(false);
      setSearchQuery('');
    }
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b border-outline-variant bg-surface/90 backdrop-blur-md transition-shadow duration-300 ${
          isScrolled ? 'shadow-soft' : ''
        }`}
      >
        <div className="container-archive">
          <div className="flex min-h-16 items-center justify-between gap-2 py-1.5 sm:h-[4.5rem] sm:py-0">
            {/* Kop arsip: logo + wordmark Fraunces */}
            <Link
              href="/"
              onClick={() => playClickSound()}
              className="group flex min-h-11 shrink-0 items-center gap-2.5"
            >
              <span className="block h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-outline-variant sm:h-11 sm:w-11">
                <Image
                  src="/logo.png"
                  alt="Logo Resepedia"
                  width={512}
                  height={512}
                  sizes="44px"
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="min-w-0">
                <span className="font-display block whitespace-nowrap text-base font-extrabold leading-none tracking-tight text-on-surface min-[400px]:text-lg sm:text-2xl">
                  Resepedia
                </span>
                <span className="mt-1 hidden whitespace-nowrap font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-primary min-[1440px]:block">
                  {language === 'en' ? 'Archipelago Kitchen Archive' : 'Arsip Dapur Nusantara'}
                </span>
              </span>
            </Link>

            {/* Menu teks editorial, indikator aktif garis bawah terracotta */}
            <nav aria-label={language === 'en' ? 'Main' : 'Utama'} className="hidden items-center gap-1 md:flex">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => playClickSound()}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group relative inline-flex min-h-11 items-center whitespace-nowrap px-2.5 text-sm transition-colors duration-200 xl:px-3.5 ${
                      isActive
                        ? 'font-bold text-primary'
                        : 'font-semibold text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {link.name}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-3 bottom-1.5 h-0.5 origin-left rounded-full bg-primary transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none lg:inset-x-3.5 ${
                        isActive
                          ? 'scale-x-100 opacity-100'
                          : 'scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100'
                      }`}
                    />
                  </Link>
                );
              })}
            </nav>

            {/* Aksi kanan — semua 44px */}
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <button
                onClick={() => {
                  playClickSound();
                  setIsSearchOpen(true);
                }}
                className={`${iconButtonClass} inline-flex min-[1440px]:px-4`}
                title={language === 'en' ? 'Search recipes' : 'Cari Resep'}
                aria-label={language === 'en' ? 'Search recipes' : 'Cari Resep'}
              >
                <Search className="h-[18px] w-[18px]" />
                <span className="hidden whitespace-nowrap min-[1440px]:inline">
                  {language === 'en' ? 'Search recipes…' : 'Cari resep…'}
                </span>
                <kbd className="hidden rounded border border-outline-variant bg-surface-container px-1.5 py-0.5 font-mono text-[10px] text-on-surface-variant min-[1440px]:inline">
                  ⌘K
                </kbd>
              </button>

              {/* Kitab Rempah & Almanak Substitusi */}
              <button
                onClick={() => {
                  playClickSound();
                  setIsAlmanacOpen(true);
                }}
                className={`${iconButtonClass} hidden hover:border-secondary hover:text-secondary xl:inline-flex min-[1440px]:px-4`}
                title={language === 'en' ? 'Open Spice Almanac' : 'Buka Kitab Rempah & Substitusi'}
                aria-label={language === 'en' ? 'Spice Almanac' : 'Kitab Rempah'}
              >
                <BookOpen className="h-[18px] w-[18px]" />
                <span className="hidden whitespace-nowrap min-[1440px]:inline">
                  {language === 'en' ? 'Spice Almanac' : 'Kitab Rempah'}
                </span>
              </button>

              {/* Chef Rasa (desktop trigger; mobile uses the floating button) */}
              <button
                onClick={() => {
                  playClickSound();
                  openAI();
                }}
                className="group hidden h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full border border-outline-variant bg-surface-container-low p-1 text-sm font-bold text-on-surface transition-colors hover:border-accent sm:inline-flex min-[1440px]:pr-4"
                title={language === 'en' ? 'Ask Chef Rasa' : 'Tanya Chef Rasa'}
                aria-label={language === 'en' ? 'Ask Chef Rasa' : 'Tanya Chef Rasa'}
              >
                <span className="chef-rasa-wiggle-hover relative block h-8 w-8 shrink-0 overflow-hidden rounded-full border border-outline-variant bg-surface">
                  <Image
                    src="/chef-rasa.png"
                    alt=""
                    width={512}
                    height={512}
                    sizes="32px"
                    className="h-full w-full object-cover"
                  />
                </span>
                <span className="hidden whitespace-nowrap min-[1440px]:inline">Chef Rasa</span>
              </button>

              {/* Tulis Resep — satu-satunya tombol primer di chrome */}
              <Link
                href="/resep/tambah"
                onClick={() => playClickSound()}
                className="btn-primary hidden whitespace-nowrap px-3 text-sm sm:inline-flex min-[1440px]:px-5"
                title={t('Tulis Resep')}
                aria-label={t('Tulis Resep')}
              >
                <Plus className="h-[18px] w-[18px] stroke-[2.5]" />
                <span className="hidden whitespace-nowrap min-[1440px]:inline">{t('Tulis Resep')}</span>
              </Link>

              <button
                type="button"
                onClick={toggleSound}
                className={`${iconButtonClass} hidden xl:inline-flex`}
                title={
                  language === 'en'
                    ? soundActive
                      ? 'Mute sound effects'
                      : 'Turn on sound effects'
                    : soundActive
                      ? 'Matikan Suara SFX'
                      : 'Nyalakan Suara SFX'
                }
                aria-label={
                  language === 'en'
                    ? soundActive
                      ? 'Turn sound effects off'
                      : 'Turn sound effects on'
                    : soundActive
                      ? 'Matikan efek suara'
                      : 'Nyalakan efek suara'
                }
                aria-pressed={soundActive}
              >
                {soundActive ? (
                  <Volume2 className="h-[18px] w-[18px] text-secondary transition-opacity duration-200" />
                ) : (
                  <VolumeX className="h-[18px] w-[18px] opacity-70 transition-opacity duration-200" />
                )}
              </button>

              <button
                onClick={toggleDarkMode}
                className={`${iconButtonClass} inline-flex`}
                title="Ganti Suasana (Siang / Malam)"
                aria-label="Toggle Dark Mode"
                aria-pressed={isDarkMode}
              >
                {isDarkMode ? (
                  <Sun className="h-[18px] w-[18px] text-accent" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" />
                )}
              </button>

              {/* Profil / lencana penguasaan */}
              <Link
                href="/profil"
                onClick={() => playClickSound()}
                className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full border border-outline-variant bg-surface-container-low p-1 transition-colors hover:border-primary min-[1440px]:pr-3"
                title={mastery ? `${mastery.title} (Level ${mastery.level})` : 'Profil Pengguna'}
                aria-label="Profil Pengguna"
              >
                {user?.photoURL ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Profile'}
                    className="h-8 w-8 rounded-full border border-outline-variant object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container text-on-surface-variant">
                    <User className="h-4 w-4" />
                  </span>
                )}
                {mastery && (
                  <span className="hidden flex-col whitespace-nowrap text-left min-[1440px]:flex">
                    <span className="font-mono text-[10px] font-bold leading-tight text-primary">
                      Lv. {mastery.level}
                    </span>
                    <span className="line-clamp-1 text-[10px] font-semibold leading-none text-on-surface-variant">
                      {mastery.title}
                    </span>
                  </span>
                )}
              </Link>
            </div>
          </div>
        </div>

        {/* Panel pencarian */}
        {isSearchOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-wood-950/60 px-3 pb-4 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-sm sm:px-4 sm:pt-20">
            <div className="card-archive w-full max-w-[min(36rem,calc(100vw-1.5rem))] overflow-y-auto p-5 sm:p-6">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <p className="archive-kicker">
                    {language === 'en' ? 'Catalog — Search' : 'Katalog — Pencarian'}
                  </p>
                  <p className="font-display mt-1.5 text-xl font-bold text-on-surface">
                    {language === 'en' ? 'Find a recipe' : 'Cari resep'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
                  aria-label={language === 'en' ? 'Close search' : 'Tutup pencarian'}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSearchSubmit}>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-primary" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      language === 'en'
                        ? 'Recipes, spices, or regions…'
                        : 'Masakan, bahan, atau daerah…'
                    }
                    autoFocus
                    className="input-archive pl-11 text-base"
                  />
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">
                    {language === 'en' ? 'Press Enter to explore' : 'Tekan Enter untuk mencari'}
                  </p>
                  <button type="submit" className="btn-primary text-sm">
                    {language === 'en' ? 'Search' : 'Cari'}
                    <Search className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </header>

      {/* Global Spice Almanac Modal Drawer */}
      <SpiceAlmanacDrawer
        isOpen={isAlmanacOpen}
        onClose={() => setIsAlmanacOpen(false)}
        initialQuery={almanacInitialQuery}
      />
    </>
  );
}
