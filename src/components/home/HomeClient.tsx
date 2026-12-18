'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Search,
  ArrowRight,
  Check,
  BookOpen,
  Award,
  Sparkles,
  Clock,
} from 'lucide-react';
import { Recipe } from '@/types';
import RecipeCard from '@/components/recipe/RecipeCard';
import WeeklyChallengeCard from '@/components/home/WeeklyChallengeCard';
import Reveal from '@/components/motion/Reveal';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useAI } from '@/contexts/AIContext';
import { getMyLocalRecipes } from '@/lib/utils/recipe-storage';
import { playClickSound } from '@/lib/utils/sound-effects';
import { getLocalMastery, UserMastery } from '@/lib/utils/mastery-storage';

interface HomeClientProps {
  initialRecipes: Recipe[];
  savedRecipeIds: string[];
}

/* Pola kepala section arsip: kicker bernomor + judul Fraunces + garis ganda. */
function SectionHeading({
  index,
  kicker,
  title,
  description,
  action,
}: {
  index: string;
  kicker: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div>
      <Reveal variant="line" aria-hidden="true" className="archive-rule" />
      <Reveal className="pt-6 sm:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <p className="archive-kicker">
            {index} — {kicker}
          </p>
          <h2 className="type-h2 mt-2 text-on-surface">{title}</h2>
          {description && (
            <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{description}</p>
          )}
        </div>
        {action}
      </div>
      </Reveal>
    </div>
  );
}

/* Headline hero dipecah dua baris agar naik bertahap (momen signature
   tunggal beranda); teks tetap terbaca sejak paint pertama. */
function splitHeroTitle(title: string): [string, string] {
  const words = title.split(' ');
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

export default function HomeClient({ initialRecipes, savedRecipeIds }: HomeClientProps) {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { openAI } = useAI();
  const en = language === 'en';
  const [localMyRecipes, setLocalMyRecipes] = useState<Recipe[]>([]);
  const [mastery, setMastery] = useState<UserMastery | null>(null);

  useEffect(() => {
    setLocalMyRecipes(getMyLocalRecipes(user?.uid));
    setMastery(getLocalMastery(user?.uid, language));

    const handleUpdated = () => setLocalMyRecipes(getMyLocalRecipes(user?.uid));
    const handleMasteryUpdated = () => setMastery(getLocalMastery(user?.uid, language));

    window.addEventListener('my-recipes-updated', handleUpdated);
    window.addEventListener('mastery-updated', handleMasteryUpdated);

    return () => {
      window.removeEventListener('my-recipes-updated', handleUpdated);
      window.removeEventListener('mastery-updated', handleMasteryUpdated);
    };
  }, [user, language]);

  const allCombinedRecipes = useMemo(() => {
    const map = new Map<string, Recipe>();
    initialRecipes.forEach((r) => map.set(r.id, r));
    localMyRecipes.forEach((r) => map.set(r.id, r));
    return Array.from(map.values());
  }, [initialRecipes, localMyRecipes]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);

  // Time of day greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (language === 'en') {
      if (hour < 11) return { title: 'What Are You Cooking for Breakfast Today?', time: 'morning' };
      if (hour < 15) return { title: 'Delicious Lunch Inspiration Today', time: 'afternoon' };
      if (hour < 18) return { title: 'Snacks & Afternoon Bites', time: 'afternoon' };
      return { title: 'Comforting Recipes for Dinner', time: 'evening' };
    }
    if (hour < 11) return { title: 'Mau Masak Sarapan Apa Pagi Ini?', time: 'pagi' };
    if (hour < 15) return { title: 'Inspirasi Masakan Lezat Siang Ini', time: 'siang' };
    if (hour < 18) return { title: 'Ide Camilan & Santapan Sore Hari', time: 'sore' };
    return { title: 'Resep Hangat untuk Makan Malam', time: 'malam' };
  };

  const greeting = getGreeting();

  const regions = [
    { name: 'All', label: t('Semua Daerah'), badge: en ? 'Archipelago Tavern' : 'Kedai Nusantara' },
    { name: 'Sumatra', label: 'Sumatra', badge: en ? 'Rendang & Curry' : 'Rendang & Gulai' },
    { name: 'Jawa', label: en ? 'Java' : 'Jawa', badge: en ? 'Rawon & Soto' : 'Rawon & Soto' },
    { name: 'Bali', label: 'Bali & NTB', badge: en ? 'Betutu & Matah' : 'Betutu & Matah' },
    { name: 'Sulawesi', label: 'Sulawesi', badge: en ? 'Coto & Woku' : 'Coto & Woku' },
    { name: 'Kalimantan', label: 'Kalimantan', badge: en ? 'Soto Banjar' : 'Soto Banjar' },
    { name: 'Papua', label: 'Papua & Maluku', badge: en ? 'Yellow Broth' : 'Kuah Kuning' },
  ];

  const categories = [
    { id: 'All', label: t('Semua Hidangan') },
    { id: 'Main Course', label: t('Makanan Utama') },
    { id: 'Appetizer', label: t('Camilan & Pembuka') },
    { id: 'Dessert', label: t('Hidangan Penutup') },
    { id: 'Drink', label: t('Minuman Tradisional') },
  ];

  const popularIngredients = [
    'Ayam',
    'Daging Sapi',
    'Telur',
    'Tahu',
    'Tempe',
    'Santan',
    'Ikan',
    'Cabai',
    'Udang',
    'Bawang Merah',
    'Kunyit',
    'Kecap Manis',
  ];

  const toggleIngredient = (ing: string) => {
    playClickSound();
    setSelectedIngredients((prev) =>
      prev.includes(ing) ? prev.filter((i) => i !== ing) : [...prev, ing]
    );
  };

  const openAlmanac = (query: string = '') => {
    playClickSound();
    window.dispatchEvent(new CustomEvent('open-spice-almanac', { detail: { query } }));
  };

  // Filter recipes based on search, region, category, and selected ingredients
  const filteredRecipes = useMemo(() => {
    return allCombinedRecipes.filter((recipe) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const titleMatch = recipe.title.toLowerCase().includes(q);
        const descMatch = recipe.description?.toLowerCase().includes(q);
        const ingMatch = recipe.ingredients.some((i) => i.name.toLowerCase().includes(q));
        const regionMatch = recipe.region?.toLowerCase().includes(q);
        if (!titleMatch && !descMatch && !ingMatch && !regionMatch) return false;
      }

      if (selectedRegion !== 'All' && recipe.region !== selectedRegion) return false;
      if (selectedCategory !== 'All' && recipe.category !== selectedCategory) return false;

      if (selectedIngredients.length > 0) {
        const recipeIngNames = recipe.ingredients.map((i) => i.name.toLowerCase());
        const hasSelected = selectedIngredients.some((ing) =>
          recipeIngNames.some((rIng) => rIng.includes(ing.toLowerCase()))
        );
        if (!hasSelected) return false;
      }

      return true;
    });
  }, [allCombinedRecipes, searchQuery, selectedRegion, selectedCategory, selectedIngredients]);

  /* Kartu arsip hero: resep pertama dari data existing yang punya gambar.
     next/image hanya untuk host di remotePatterns next.config; host lain
     memakai <img> eager agar tidak error runtime. */
  const featuredRecipe = initialRecipes.find((r) => r.image);
  const featuredOptimizable = (() => {
    if (!featuredRecipe) return false;
    if (featuredRecipe.image.startsWith('/')) return true;
    try {
      const host = new URL(featuredRecipe.image).hostname;
      return (
        [
          'images.unsplash.com',
          'firebasestorage.googleapis.com',
          'lh3.googleusercontent.com',
          'assets.mixkit.co',
          'placehold.co',
        ].includes(host) || host.endsWith('.supabase.co')
      );
    } catch {
      return false;
    }
  })();

  const almanacRows = en
    ? [
        { title: 'Spice profiles', text: 'Flavor notes and the culinary role of candlenut, kluwek, galangal, and other traditional spices.' },
        { title: 'Ingredient substitutes', text: 'Emergency blends when an ingredient runs out mid-recipe.' },
        { title: 'Ratios & measures', text: 'Accurate proportions for tamarind, spices, and seasonings.' },
      ]
    : [
        { title: 'Profil rasa rempah', text: 'Catatan rasa dan peran kuliner kemiri, kluwek, laja, dan bumbu tradisional lainnya.' },
        { title: 'Substitusi bahan', text: 'Racikan darurat saat bahan habis di tengah memasak.' },
        { title: 'Takaran & rasio', text: 'Proporsi terukur untuk asam kandis, rempah, dan bumbu.' },
      ];

  return (
    <div className="pb-28 md:pb-16">
      {/* Hero asimetris: teks kiri, kartu arsip kanan */}
      <section className="border-b border-outline-variant">
        <div className="container-archive grid items-center gap-10 pb-12 pt-10 sm:pt-14 lg:grid-cols-12 lg:gap-12 lg:pb-16 lg:pt-20">
          <div className="lg:col-span-7">
            <p className="archive-kicker">
              {en ? 'Archipelago Kitchen Archive' : 'Arsip Dapur Nusantara'} — {greeting.time}
            </p>
            <div aria-hidden="true" className="archive-rule hero-rule-draw mt-5 w-28" />
            <h1 className="type-hero mt-5 max-w-[16ch] break-words text-on-surface">
              {splitHeroTitle(greeting.title).map((line, i) =>
                line ? (
                  <span
                    key={i}
                    className="hero-line"
                    style={i > 0 ? { animationDelay: '80ms' } : undefined}
                  >
                    {line}
                  </span>
                ) : null
              )}
            </h1>
            <p className="type-lede mt-5 max-w-xl text-on-surface-variant">
              {t(
                'Jelajahi warisan resep autentik dari 6 kepulauan besar Indonesia. Dilengkapi takaran porsi terukur dan panduan langkah demi langkah.'
              )}
            </p>

            {/* Satu CTA primer + sekunder teks bergaris */}
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href="/eksplorasi"
                onClick={() => playClickSound()}
                className="btn-primary text-sm sm:text-base"
              >
                {en ? 'Start Cooking' : 'Mulai Meracik'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/resep/tambah"
                onClick={() => playClickSound()}
                className="pressable inline-flex min-h-11 items-center border-b-2 border-primary text-sm font-bold text-on-surface hover:text-primary"
              >
                {t('Tulis Resep')}
              </Link>
            </div>

            {/* Pencarian katalog */}
            <div className="mt-9 max-w-xl">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-primary" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    en
                      ? 'Search recipes, spices, or regions…'
                      : 'Cari masakan atau bahan (Ayam, Rendang, Santan)…'
                  }
                  aria-label={en ? 'Search recipes' : 'Cari resep'}
                  className="input-archive pl-11 pr-20 text-base shadow-soft"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="pressable absolute right-1.5 top-1/2 min-h-11 -translate-y-1/2 px-3 text-sm font-bold text-on-surface-variant hover:text-primary"
                  >
                    {en ? 'Clear' : 'Hapus'}
                  </button>
                )}
              </div>

              {/* Pintasan sekunder: Kitab Rempah + Chef Rasa */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => openAlmanac(searchQuery)}
                  className="btn-secondary px-4 text-sm"
                  title={en ? 'Open Spice Almanac' : 'Buka Kitab Rempah Nusantara'}
                >
                  <BookOpen className="h-4 w-4 text-secondary" />
                  {en ? 'Spice Almanac' : 'Kitab Rempah'}
                </button>
                <button
                  onClick={() => {
                    playClickSound();
                    openAI();
                  }}
                  className="pressable group inline-flex min-h-11 items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low py-1 pl-1 pr-4 text-sm font-bold text-on-surface hover:border-accent"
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
                  {en ? 'Ask Chef Rasa' : 'Tanya Chef Rasa'}
                  <Sparkles aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
                </button>
              </div>

              {/* Status penguasaan, bila sudah pernah memasak */}
              {mastery && mastery.cookedRecipeIds.length > 0 && (
                <div className="card-archive mt-4 flex items-center justify-between gap-3 px-4 py-3 text-sm font-bold">
                  <span className="flex min-w-0 items-center gap-2">
                    <Award className="h-4 w-4 shrink-0 text-accent" />
                    <span className="truncate text-on-surface">
                      {mastery.title} (Level {mastery.level})
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-secondary">
                    {mastery.cookedRecipeIds.length} {en ? 'Mastered' : 'Dikuasai'} (+{mastery.xp} XP)
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Komposisi kartu arsip kanan */}
          <div className="lg:col-span-5">
            {featuredRecipe ? (
              <Link
                href={`/resep/${featuredRecipe.slug || featuredRecipe.id}`}
                onClick={() => playClickSound()}
                className="card-archive card-lift pressable group block overflow-hidden"
              >
                <span className="relative block aspect-[4/3] lg:aspect-[4/5]">
                  {featuredOptimizable ? (
                    <Image
                      src={featuredRecipe.image}
                      alt={featuredRecipe.title}
                      fill
                      priority
                      sizes="(min-width: 1024px) 40vw, 100vw"
                      className="card-lift-media object-cover"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={featuredRecipe.image}
                      alt={featuredRecipe.title}
                      loading="eager"
                      fetchPriority="high"
                      className="card-lift-media absolute inset-0 h-full w-full object-cover"
                    />
                  )}
                  {featuredRecipe.region && (
                    <span
                      className="stamp-label stamp-settle absolute left-4 top-4 bg-surface/90 text-primary"
                      style={{ animationDelay: '180ms' }}
                    >
                      {featuredRecipe.region}
                    </span>
                  )}
                </span>
                <span className="block p-5 sm:p-6">
                  <span className="archive-kicker">{en ? 'From the Archive' : 'Dari Arsip'}</span>
                  <span className="font-display mt-2 block text-2xl font-bold leading-tight text-on-surface transition-colors group-hover:text-primary">
                    {featuredRecipe.title}
                  </span>
                  {(featuredRecipe.prepTime || featuredRecipe.cookTime) && (
                    <span className="mt-3 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">
                      <Clock className="h-3.5 w-3.5" />
                      {[featuredRecipe.prepTime, featuredRecipe.cookTime]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  )}
                </span>
              </Link>
            ) : (
              <div className="card-archive p-6 sm:p-8">
                <p className="archive-kicker">{en ? 'From the Archive' : 'Dari Arsip'}</p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {regions.slice(1).map((reg, i) => (
                    <span
                      key={reg.name}
                      className="stamp-label stamp-settle text-primary"
                      style={{ animationDelay: `${i * 60}ms` }}
                    >
                      {reg.label}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="container-archive space-y-14 pt-12 sm:space-y-20 sm:pt-16">
        {/* 01 — Bahan di rumah */}
        <section className="space-y-6">
          <SectionHeading
            index="01"
            kicker={en ? 'Pantry' : 'Bahan di Rumah'}
            title={en ? 'Pantry Ingredients at Home' : 'Punya Bahan Apa di Rumah?'}
            description={
              en
                ? 'Select available kitchen ingredients to reveal matching recipes.'
                : 'Pilih bahan yang ada di kulkas atau dapur Anda.'
            }
            action={
              selectedIngredients.length > 0 ? (
                <button
                  onClick={() => {
                    playClickSound();
                    setSelectedIngredients([]);
                  }}
                  className="pressable inline-flex min-h-11 items-center border-b-2 border-primary text-sm font-bold text-on-surface hover:text-primary"
                >
                  {en ? 'Reset Ingredients' : 'Atur Ulang Bahan'}
                </button>
              ) : undefined
            }
          />
          <div className="flex flex-wrap gap-2">
            {popularIngredients.map((ing) => {
              const isSelected = selectedIngredients.includes(ing);
              return (
                <button
                  key={ing}
                  onClick={() => toggleIngredient(ing)}
                  aria-pressed={isSelected}
                  className={`pressable inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold ${
                    isSelected
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-primary hover:text-primary'
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5 stroke-3" />}
                  {ing}
                </button>
              );
            })}
          </div>
        </section>

        {/* 02 — Tantangan mingguan, panel editorial lebar */}
        <WeeklyChallengeCard />

        {/* 03 — Kepulauan citarasa */}
        <section className="space-y-6">
          <SectionHeading
            index="03"
            kicker={en ? 'Regions' : 'Daerah'}
            title={en ? 'Archipelago Regions' : 'Kepulauan Citarasa Nusantara'}
            description={
              en
                ? 'Discover traditional culinary signatures from across the islands.'
                : 'Jelajahi resep khas daerah dari Sabang sampai Merauke.'
            }
            action={
              <Link
                href="/eksplorasi"
                onClick={() => playClickSound()}
                className="pressable inline-flex min-h-11 items-center gap-1.5 border-b-2 border-primary text-sm font-bold text-on-surface hover:text-primary"
              >
                {en ? 'View All Recipes' : 'Lihat Semua Resep'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="grid grid-cols-2 gap-2.5 min-[420px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-7">
            {regions.map((reg, i) => {
              const isSelected = selectedRegion === reg.name;
              return (
                <button
                  key={reg.name}
                  onClick={() => {
                    playClickSound();
                    setSelectedRegion(reg.name);
                  }}
                  aria-pressed={isSelected}
                  className={`pressable min-h-11 rounded-lg border p-3 text-left last:col-span-2 sm:last:col-span-1 ${
                    isSelected
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-outline-variant bg-surface-container-low text-on-surface hover:border-primary'
                  }`}
                >
                  <span
                    className={`font-mono text-[10px] font-semibold tracking-[0.14em] ${
                      isSelected ? 'text-on-primary/80' : 'text-primary'
                    }`}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="font-display mt-1 block text-sm font-bold leading-tight">
                    {reg.label}
                  </span>
                  <span
                    className={`mt-0.5 block truncate text-[11px] ${
                      isSelected ? 'text-on-primary/85' : 'text-on-surface-variant'
                    }`}
                  >
                    {reg.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 04 — Katalog resep */}
        <section className="space-y-6">
          <SectionHeading
            index="04"
            kicker={en ? 'Catalog' : 'Katalog'}
            title={en ? 'Recipes from the Archive' : 'Resep dari Arsip'}
            action={
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">
                {filteredRecipes.length} {en ? 'recipes found' : 'resep ditemukan'}
              </p>
            }
          />
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    playClickSound();
                    setSelectedCategory(cat.id);
                  }}
                  aria-pressed={isSelected}
                  className={`pressable inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold ${
                    isSelected
                      ? 'border-secondary bg-secondary text-on-secondary'
                      : 'border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-secondary hover:text-secondary'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {filteredRecipes.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 min-[520px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
              {filteredRecipes.map((recipe, i) => (
                <Reveal
                  key={recipe.id}
                  delay={i < 6 ? i * 60 : 0}
                  className="h-full"
                >
                  <RecipeCard
                    recipe={recipe}
                    isSaved={savedRecipeIds.includes(recipe.id)}
                  />
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal className="card-archive border-dashed px-4 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-primary">
                <Search className="h-6 w-6" />
              </div>
              <h3 className="type-h3 mt-4 text-on-surface">
                {en ? 'No recipes found' : 'Tidak ada resep yang sesuai'}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-on-surface-variant">
                {en
                  ? 'Try fewer search keywords or adjust pantry ingredients to discover more archipelago recipes.'
                  : 'Coba kurangi kata kunci pencarian atau sesuaikan pilihan bahan kulkas untuk melihat resep Nusantara lainnya.'}
              </p>
              <button
                onClick={() => {
                  playClickSound();
                  setSearchQuery('');
                  setSelectedRegion('All');
                  setSelectedCategory('All');
                  setSelectedIngredients([]);
                }}
                className="btn-primary mt-5 text-sm"
              >
                {en ? 'Reset All Filters' : 'Reset Semua Filter'}
              </button>
            </Reveal>
          )}
        </section>

        {/* 05 — Kitab Rempah sebagai daftar editorial bernomor */}
        <section className="space-y-6">
          <SectionHeading
            index="05"
            kicker={en ? 'Spice Almanac' : 'Kitab Rempah'}
            title={
              en
                ? 'Missing an Ingredient or Need Accurate Substitutes?'
                : 'Bingung Takaran Bumbu atau Kehabisan Bahan?'
            }
            description={
              en
                ? 'Open the Nusantara Spice Almanac for instant ratios and substitutes — curated, with no wait.'
                : 'Buka Kitab Rempah Nusantara untuk profil rasa, peran kuliner, dan racikan darurat bumbu tradisional secara instan.'
            }
          />
          <ol>
            {almanacRows.map((row, i) => (
              <Reveal
                as="li"
                key={row.title}
                delay={i * 60}
                className="grid gap-1 border-b border-outline-variant py-5 sm:grid-cols-12 sm:gap-6"
              >
                <span className="font-mono text-sm font-semibold text-primary sm:col-span-1">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="font-display text-lg font-bold text-on-surface sm:col-span-4">
                  {row.title}
                </h3>
                <p className="text-sm leading-relaxed text-on-surface-variant sm:col-span-7">
                  {row.text}
                </p>
              </Reveal>
            ))}
          </ol>
          <button onClick={() => openAlmanac()} className="btn-secondary text-sm">
            <BookOpen className="h-4 w-4 text-secondary" />
            {en ? 'Open Spice Almanac' : 'Buka Kitab Rempah'}
          </button>
        </section>

        {/* CTA penutup */}
        <section className="text-left">
          <Reveal variant="line" aria-hidden="true" className="archive-rule" />
          <Reveal className="pt-10 sm:pt-14">
          <p className="archive-kicker">{en ? 'Contribute' : 'Ikut Mengarsipkan'}</p>
          <h2 className="type-h2 mt-3 max-w-[22ch] text-on-surface">
            {en ? 'Have a family recipe worth keeping?' : 'Punya resep keluarga yang layak disimpan?'}
          </h2>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/resep/tambah"
              onClick={() => playClickSound()}
              className="btn-primary text-sm sm:text-base"
            >
              {t('Tulis Resep')}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/eksplorasi"
              onClick={() => playClickSound()}
              className="pressable inline-flex min-h-11 items-center border-b-2 border-primary text-sm font-bold text-on-surface hover:text-primary"
            >
              {en ? 'Explore the catalog' : 'Jelajahi katalog'}
            </Link>
          </div>
          </Reveal>
        </section>
      </div>
    </div>
  );
}
