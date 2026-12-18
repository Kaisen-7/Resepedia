'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, MapPin } from 'lucide-react';
import { Recipe } from '@/types';
import RecipeCard from '@/components/recipe/RecipeCard';
import { useLanguage } from '@/contexts/LanguageContext';
import { playClickSound } from '@/lib/utils/sound-effects';
import type { RegionSummary } from '@/lib/utils/recipe-discovery';
import Reveal from '@/components/motion/Reveal';

interface DaerahClientProps {
  regionName: string;
  recipes: Recipe[];
  savedRecipeIds: string[];
  otherRegions: RegionSummary[];
}

export default function DaerahClient({
  regionName,
  recipes,
  savedRecipeIds,
  otherRegions,
}: DaerahClientProps) {
  const { language } = useLanguage();
  const displayName =
    language === 'en' && regionName === 'Jawa' ? 'Java' : regionName;

  return (
    <div className="container-archive space-y-8 pb-28 pt-8 sm:space-y-10 sm:py-14 md:pb-16">
      {/* Header daerah editorial */}
      <header>
        <Link
          href="/eksplorasi"
          onClick={() => playClickSound()}
          className="btn-secondary px-4 text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {language === 'en' ? 'Back to Explore' : 'Kembali ke Eksplorasi'}
        </Link>

        <Reveal variant="line" aria-hidden="true" className="archive-rule mt-8" />
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <p className="archive-kicker">
            {language === 'en' ? 'Regional Archive' : 'Arsip Daerah'}
          </p>
          <span className="stamp-label stamp-settle text-primary">{displayName}</span>
        </div>
        <Reveal>
        <h1 className="type-h2 mt-3 text-on-surface">
          {language === 'en'
            ? `Recipes from ${displayName}`
            : `Resep Khas ${displayName}`}
        </h1>
        <p className="type-lede mt-3 max-w-2xl text-on-surface-variant">
          {language === 'en' ? (
            <>
              <strong className="font-mono text-base text-on-surface">{recipes.length}</strong>{' '}
              {recipes.length === 1 ? 'recipe' : 'recipes'} from {displayName} in
              the Resepedia archipelago catalog.
            </>
          ) : (
            <>
              <strong className="font-mono text-base text-on-surface">{recipes.length}</strong>{' '}
              resep khas {displayName} dalam katalog kuliner Nusantara Resepedia.
            </>
          )}
        </p>
        </Reveal>
      </header>

      {/* Grid resep daerah — ritme sama dengan Eksplorasi */}
      {recipes.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 min-[520px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
          {recipes.map((recipe, i) => (
            <Reveal key={recipe.id} delay={i < 6 ? i * 60 : 0} className="h-full">
              <RecipeCard
                recipe={recipe}
                isSaved={savedRecipeIds.includes(recipe.id)}
              />
            </Reveal>
          ))}
        </div>
      ) : (
        <Reveal className="card-archive border-dashed px-6 py-16 text-center sm:py-20">
          <p className="archive-kicker">
            {language === 'en' ? 'Archive · Empty shelf' : 'Arsip · Rak kosong'}
          </p>
          <h2 className="type-h3 mt-3 text-on-surface">
            {language === 'en'
              ? `No recipes from ${displayName} yet`
              : `Belum ada resep khas ${displayName}`}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-on-surface-variant">
            {language === 'en'
              ? 'Browse the full archipelago catalog while this region is being filled.'
              : 'Jelajahi katalog Nusantara lengkap selagi daerah ini dilengkapi.'}
          </p>
          <Link
            href="/eksplorasi"
            onClick={() => playClickSound()}
            className="btn-primary mt-6 text-sm"
          >
            {language === 'en' ? 'Explore All Recipes' : 'Eksplorasi Semua Resep'}
          </Link>
        </Reveal>
      )}

      {/* Daerah lain */}
      {otherRegions.length > 0 && (
        <nav
          aria-label={language === 'en' ? 'Other regions' : 'Daerah lainnya'}
          className="flex flex-wrap items-center gap-2"
        >
          <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {language === 'en' ? 'Other regions:' : 'Daerah lainnya:'}
          </span>
          {otherRegions.map((region) => (
            <Link
              key={region.slug}
              href={`/daerah/${region.slug}`}
              onClick={() => playClickSound()}
              className="pressable inline-flex min-h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low px-4 py-2 text-sm font-semibold text-on-surface-variant hover:border-primary hover:text-primary"
            >
              {language === 'en' && region.name === 'Jawa' ? 'Java' : region.name}
              <span className="font-mono text-[11px] text-outline">({region.count})</span>
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
