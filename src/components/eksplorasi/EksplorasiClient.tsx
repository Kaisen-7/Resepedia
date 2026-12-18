'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, Flame, FilterX, MapPin } from 'lucide-react';
import { Recipe } from '@/types';
import RecipeCard from '@/components/recipe/RecipeCard';
import ContributorLeaderboard from '@/components/eksplorasi/ContributorLeaderboard';
import { useLanguage } from '@/contexts/LanguageContext';
import { playClickSound } from '@/lib/utils/sound-effects';
import { motion, useReducedMotion } from 'motion/react';
import Reveal from '@/components/motion/Reveal';
import {
  listRegions,
  matchesCookingTimeFilter,
  type CookingTimeFilter,
} from '@/lib/utils/recipe-discovery';

interface EksplorasiClientProps {
  initialRecipes: Recipe[];
  savedRecipeIds: string[];
}

export default function EksplorasiClient({
  initialRecipes,
  savedRecipeIds,
}: EksplorasiClientProps) {
  const { t, language } = useLanguage();
  const reduceMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialRegion = searchParams.get('region') || 'All';

  const [query, setQuery] = useState(initialQuery);
  const [selectedRegion, setSelectedRegion] = useState(initialRegion);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [spicyOnly, setSpicyOnly] = useState(false);
  const [selectedTime, setSelectedTime] = useState<CookingTimeFilter>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'rating' | 'prepTime'>('newest');

  const regions = ['All', 'Sumatra', 'Jawa', 'Bali', 'Sulawesi', 'Kalimantan', 'Papua'];
  const categories = ['All', 'Appetizer', 'Main Course', 'Dessert', 'Drink'];
  const difficulties = ['All', 'Easy', 'Medium', 'Hard'];
  const timeFilters: CookingTimeFilter[] = ['all', 'le30', 'le60', 'gt60'];

  // Tautan halaman daerah diturunkan dari wilayah yang benar-benar ada di
  // data resep saat ini, bukan daftar tetap.
  const regionPages = useMemo(() => listRegions(initialRecipes), [initialRecipes]);

  const getRegionLabel = (reg: string) => {
    if (reg === 'All') return language === 'en' ? 'All Archipelago' : 'Seluruh Wilayah';
    if (reg === 'Jawa') return language === 'en' ? 'Java' : 'Jawa';
    return reg;
  };

  const getCategoryLabel = (cat: string) => {
    if (cat === 'All') return language === 'en' ? 'All Categories' : 'Semua Kategori';
    if (cat === 'Main Course') return t('Makanan Utama');
    if (cat === 'Appetizer') return t('Camilan & Pembuka');
    if (cat === 'Dessert') return t('Hidangan Penutup');
    if (cat === 'Drink') return t('Minuman Tradisional');
    return cat;
  };

  const getDifficultyLabel = (diff: string) => {
    if (diff === 'All') return language === 'en' ? 'All Ranks' : 'Semua Tingkat';
    if (diff === 'Easy') return language === 'en' ? '★ Rank C (Beginner)' : '★ Rank C (Pemula)';
    if (diff === 'Medium') return language === 'en' ? '★★ Rank B (Skilled)' : '★★ Rank B (Terampil)';
    if (diff === 'Hard') return language === 'en' ? '★★★ Rank A (Mastery)' : '★★★ Rank A (Mahakarya)';
    return diff;
  };

  // Waktu total = persiapan + memasak (prepTime + cookTime).
  const getTimeLabel = (filter: CookingTimeFilter) => {
    if (filter === 'all') return language === 'en' ? 'All Times' : 'Semua Waktu';
    if (filter === 'le30') return language === 'en' ? '≤ 30 min' : '≤ 30 mnt';
    if (filter === 'le60') return language === 'en' ? '≤ 60 min' : '≤ 60 mnt';
    return language === 'en' ? '> 60 min' : '> 60 mnt';
  };

  const filteredRecipes = useMemo(() => {
    let result = initialRecipes.filter((recipe) => {
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const titleMatch = recipe.title?.toLowerCase().includes(q);
        const descMatch = recipe.description?.toLowerCase().includes(q);
        const regionMatch = recipe.region?.toLowerCase().includes(q);
        const ingMatch =
          recipe.ingredients?.some((i) => i.name?.toLowerCase().includes(q)) ||
          recipe.ingredientNames?.some((name) => name?.toLowerCase().includes(q));
        if (!titleMatch && !descMatch && !regionMatch && !ingMatch) return false;
      }

      if (selectedRegion !== 'All' && recipe.region !== selectedRegion) return false;
      if (selectedCategory !== 'All' && recipe.category !== selectedCategory) return false;
      if (selectedDifficulty !== 'All' && recipe.difficulty !== selectedDifficulty) return false;
      if (spicyOnly && !recipe.spicy) return false;
      if (!matchesCookingTimeFilter(recipe, selectedTime)) return false;

      return true;
    });

    if (sortBy === 'rating') {
      result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }

    return result;
  }, [
    initialRecipes,
    query,
    selectedRegion,
    selectedCategory,
    selectedDifficulty,
    spicyOnly,
    selectedTime,
    sortBy,
  ]);

  const handleResetFilters = () => {
    playClickSound();
    setQuery('');
    setSelectedRegion('All');
    setSelectedCategory('All');
    setSelectedDifficulty('All');
    setSpicyOnly(false);
    setSelectedTime('all');
    setSortBy('newest');
  };

  const chipClass = (active: boolean) =>
    `pressable inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 py-2 text-sm font-semibold transition-[color,background-color,border-color,transform] duration-150 ease-out ${
      active
        ? 'border-primary bg-primary text-on-primary'
        : 'border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-outline hover:text-on-surface'
    }`;
  const selectLabelClass =
    'font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant';
  const regionLinkClass =
    'pressable inline-flex min-h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low px-4 py-2 text-sm font-semibold text-on-surface-variant transition-[color,background-color,border-color,transform] duration-150 ease-out hover:border-primary hover:text-primary';

  return (
    <div className="container-archive space-y-8 pb-28 pt-8 sm:space-y-10 sm:py-14 md:pb-16">
      {/* Header halaman editorial */}
      <header>
        <div className="archive-rule" aria-hidden />
        <p className="archive-kicker mt-5">
          {language === 'en' ? 'Archive · Explore' : 'Arsip · Eksplorasi'}
        </p>
        <h1 className="type-h2 mt-3 text-on-surface">
          {t('Eksplorasi Kuliner Nusantara')}
        </h1>
        <p className="type-lede mt-3 max-w-2xl text-on-surface-variant">
          {t(
            'Telusuri ratusan resep masakan autentik Indonesia dengan filter komprehensif berdasarkan wilayah, bahan, tingkat kesulitan, dan kategori hidangan.'
          )}
        </p>
      </header>

      {/* Panel filter */}
      <div className="card-archive space-y-5 p-4 sm:p-6">
        {/* Pencarian */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-outline"
            aria-hidden
          />
          <label htmlFor="eksplorasi-search" className="sr-only">
            {language === 'en' ? 'Search recipes or ingredients' : 'Cari resep atau bahan'}
          </label>
          <input
            id="eksplorasi-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              language === 'en'
                ? 'Search recipes or ingredients...'
                : 'Cari resep atau bahan (ayam, rendang...)'
            }
            className="input-archive min-h-12 pl-12 text-sm"
          />
        </div>

        {/* Chip wilayah (wrap, tetap) + Pedas/Reset */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <span className={`${selectLabelClass} mr-1 shrink-0`}>
              {language === 'en' ? 'Region:' : 'Pulau:'}
            </span>
            {regions.map((reg) => (
              <button
                key={reg}
                onClick={() => {
                  playClickSound();
                  setSelectedRegion(reg);
                }}
                aria-pressed={selectedRegion === reg}
                className={chipClass(selectedRegion === reg)}
              >
                {getRegionLabel(reg)}
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
            <button
              onClick={() => {
                playClickSound();
                setSpicyOnly(!spicyOnly);
              }}
              aria-pressed={spicyOnly}
              className={`pressable inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-[color,background-color,border-color,transform] duration-150 ease-out ${
                spicyOnly
                  ? 'border-cabai-600 bg-cabai-600 text-white'
                  : 'border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-cabai-600 hover:text-cabai-600'
              }`}
            >
              <Flame className="h-4 w-4" aria-hidden />{' '}
              {language === 'en' ? 'Spicy Only' : 'Pedas Saja'}
            </button>

            <button onClick={handleResetFilters} className="btn-secondary px-4 text-sm">
              <FilterX className="h-4 w-4" aria-hidden />
              {language === 'en' ? 'Reset Filters' : 'Reset Filter'}
            </button>
          </div>
        </div>

        {/* Dropdown: label di atas, selebar penuh (tetap) */}
        <div className="flex flex-col justify-between gap-3 border-t border-outline-variant pt-5 text-sm sm:flex-row sm:items-center">
          <div className="grid w-full grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:w-auto lg:flex lg:flex-wrap lg:items-end">
            <div className="flex min-w-0 flex-col items-stretch gap-1.5 lg:min-w-[170px] lg:flex-1">
              <label htmlFor="eksplorasi-category" className={selectLabelClass}>
                {t('Kategori')}:
              </label>
              <select
                id="eksplorasi-category"
                value={selectedCategory}
                onChange={(e) => {
                  playClickSound();
                  setSelectedCategory(e.target.value);
                }}
                className="input-archive min-h-11 w-full min-w-0 max-w-full text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {getCategoryLabel(c)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex min-w-0 flex-col items-stretch gap-1.5 lg:min-w-[170px] lg:flex-1">
              <label htmlFor="eksplorasi-difficulty" className={selectLabelClass}>
                {t('Tingkat Kesulitan')}:
              </label>
              <select
                id="eksplorasi-difficulty"
                value={selectedDifficulty}
                onChange={(e) => {
                  playClickSound();
                  setSelectedDifficulty(e.target.value);
                }}
                className="input-archive min-h-11 w-full min-w-0 max-w-full text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              >
                {difficulties.map((d) => (
                  <option key={d} value={d}>
                    {getDifficultyLabel(d)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex min-w-0 flex-col items-stretch gap-1.5 lg:min-w-[170px] lg:flex-1">
              <label htmlFor="eksplorasi-time" className={selectLabelClass}>
                {language === 'en' ? 'Total Time:' : 'Waktu Total:'}
              </label>
              <select
                id="eksplorasi-time"
                value={selectedTime}
                onChange={(e) => {
                  playClickSound();
                  setSelectedTime(e.target.value as CookingTimeFilter);
                }}
                aria-label={language === 'en' ? 'Filter by total cooking time' : 'Filter berdasarkan waktu total memasak'}
                className="input-archive min-h-11 w-full min-w-0 max-w-full text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              >
                {timeFilters.map((filter) => (
                  <option key={filter} value={filter}>
                    {getTimeLabel(filter)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex w-full min-w-0 flex-col items-stretch gap-1.5 lg:w-auto lg:min-w-[170px]">
            <label htmlFor="eksplorasi-sort" className={selectLabelClass}>
              {t('Urutkan:')}
            </label>
            <select
              id="eksplorasi-sort"
              value={sortBy}
              onChange={(e) => {
                playClickSound();
                setSortBy(e.target.value as any);
              }}
              className="input-archive min-h-11 w-full min-w-0 max-w-full text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
            >
              <option value="newest">{t('Terbaru')}</option>
              <option value="rating">{t('Rating Tertinggi')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tautan halaman daerah (dari wilayah yang ada di data) */}
      {regionPages.length > 0 && (
        <nav
          aria-label={language === 'en' ? 'Browse recipes by region' : 'Jelajahi resep per daerah'}
          className="flex flex-wrap items-center gap-2"
        >
          <span className={`${selectLabelClass} inline-flex shrink-0 items-center gap-1.5`}>
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {language === 'en' ? 'Browse by region:' : 'Jelajahi per daerah:'}
          </span>
          {regionPages.map((region) => (
            <Link
              key={region.slug}
              href={`/daerah/${region.slug}`}
              onClick={() => playClickSound()}
              className={regionLinkClass}
            >
              {language === 'en' && region.name === 'Jawa' ? 'Java' : region.name}
              <span className="font-mono text-[11px] text-outline">({region.count})</span>
            </Link>
          ))}
        </nav>
      )}

      {/* Papan peringkat kontributor (Paket 4) — hanya tampil bila ada
          kontributor komunitas di data resep; seed sistem dikecualikan. */}
      <ContributorLeaderboard recipes={initialRecipes} />

      {/* Jumlah hasil + grid kartu */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p
            className="font-mono text-xs font-semibold uppercase tracking-wide text-on-surface-variant"
            aria-live="polite"
          >
            {language === 'en' ? (
              <>
                Displaying <strong className="text-on-surface">{filteredRecipes.length}</strong> of{' '}
                <strong className="text-on-surface">{initialRecipes.length}</strong> recipes
              </>
            ) : (
              <>
                Menampilkan <strong className="text-on-surface">{filteredRecipes.length}</strong> dari{' '}
                <strong className="text-on-surface">{initialRecipes.length}</strong> resep
              </>
            )}
          </p>
          <button
            onClick={handleResetFilters}
            className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-on-surface-variant transition-colors hover:text-primary"
          >
            <FilterX className="h-4 w-4" aria-hidden />
            {language === 'en' ? 'Reset Filters' : 'Reset Filter'}
          </button>
        </div>

        {filteredRecipes.length > 0 ? (
          <div
            key={`${query}|${selectedRegion}|${selectedCategory}|${selectedDifficulty}|${spicyOnly}|${selectedTime}|${sortBy}`}
            className="grid grid-cols-1 gap-5 min-[520px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4"
          >
            {filteredRecipes.map((recipe, idx) => (
              <motion.div
                key={recipe.id}
                className="h-full"
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.22,
                  ease: 'easeOut',
                  delay: reduceMotion ? 0 : Math.min(idx, 5) * 0.04,
                }}
              >
                <RecipeCard
                  recipe={recipe}
                  isSaved={savedRecipeIds.includes(recipe.id)}
                />
              </motion.div>
            ))}
          </div>
        ) : (
          <Reveal variant="rise" className="card-archive border-dashed px-6 py-16 text-center sm:py-20">
            <p className="archive-kicker">
              {language === 'en' ? 'Archive · No matches' : 'Arsip · Tidak ditemukan'}
            </p>
            <h2 className="type-h3 mt-3 text-on-surface">
              {language === 'en'
                ? 'No recipes match your criteria'
                : 'Tidak ada resep yang memenuhi kriteria'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-on-surface-variant">
              {language === 'en'
                ? 'Try removing one filter at a time, or search for a common ingredient such as chicken, coconut milk, or chili.'
                : 'Coba lepas satu filter pada satu waktu, atau cari bahan umum seperti ayam, santan, atau cabai.'}
            </p>
            <button onClick={handleResetFilters} className="btn-primary mt-6 text-sm">
              <FilterX className="h-4 w-4" aria-hidden />
              {language === 'en' ? 'Reset Filters' : 'Reset Filter'}
            </button>
          </Reveal>
        )}
      </div>
    </div>
  );
}
