'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, MapPin } from 'lucide-react';
import { Recipe } from '@/types';
import RecipeCard from '@/components/recipe/RecipeCard';
import { useLanguage } from '@/contexts/LanguageContext';
import { playClickSound } from '@/lib/utils/sound-effects';
import type { RegionSummary } from '@/lib/utils/recipe-discovery';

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-6 sm:space-y-8 pb-28 md:pb-12">
      {/* Header daerah */}
      <div className="space-y-3 border-b-2 border-[#5C3A21]/20 pb-5 sm:pb-6">
        <Link
          href="/eksplorasi"
          onClick={() => playClickSound()}
          className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#EFE4CE] dark:bg-[#2C1E16] text-[#5C3A21] dark:text-[#D9C8AA] border-2 border-[#5C3A21]/30 hover:border-[#C85A32] hover:text-[#C85A32] transition-colors active:translate-y-0.5"
        >
          <ArrowLeft className="w-4 h-4" />
          {language === 'en' ? 'Back to Explore' : 'Kembali ke Eksplorasi'}
        </Link>
        <h1 className="font-display font-black text-2xl sm:text-4xl text-[#2C1E16] dark:text-[#F6EFE2] flex items-center gap-2">
          <MapPin className="w-6 h-6 sm:w-8 sm:h-8 text-[#C85A32] shrink-0" />
          <span>
            {language === 'en'
              ? `Recipes from ${displayName}`
              : `Resep Khas ${displayName}`}
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-[#5C3A21] dark:text-[#D9C8AA] max-w-2xl leading-relaxed">
          {language === 'en' ? (
            <>
              <strong>{recipes.length}</strong>{' '}
              {recipes.length === 1 ? 'recipe' : 'recipes'} from {displayName} in
              the Resepedia archipelago catalog.
            </>
          ) : (
            <>
              <strong>{recipes.length}</strong> resep khas {displayName} dalam
              katalog kuliner Nusantara Resepedia.
            </>
          )}
        </p>
      </div>

      {/* Grid resep daerah */}
      {recipes.length > 0 ? (
        <div className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {recipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              isSaved={savedRecipeIds.includes(recipe.id)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 sm:py-20 bg-[#FCF9F2] dark:bg-[#241912] rounded-2xl border-[3px] border-dashed border-[#5C3A21]/40 p-6 sm:p-8 space-y-3">
          <h2 className="font-display font-bold text-lg text-[#2C1E16] dark:text-[#F6EFE2]">
            {language === 'en'
              ? `No recipes from ${displayName} yet`
              : `Belum ada resep khas ${displayName}`}
          </h2>
          <p className="text-xs text-[#5C3A21] dark:text-[#D9C8AA]">
            {language === 'en'
              ? 'Browse the full archipelago catalog while this region is being filled.'
              : 'Jelajahi katalog Nusantara lengkap selagi daerah ini dilengkapi.'}
          </p>
          <Link
            href="/eksplorasi"
            onClick={() => playClickSound()}
            className="min-h-11 inline-flex items-center px-4 py-2 rounded-xl bg-[#C85A32] text-white text-xs font-black border-2 border-[#2C1E16] shadow-[2px_2px_0px_#2C1E16] active:translate-y-0.5"
          >
            {language === 'en' ? 'Explore All Recipes' : 'Eksplorasi Semua Resep'}
          </Link>
        </div>
      )}

      {/* Daerah lain */}
      {otherRegions.length > 0 && (
        <nav
          aria-label={language === 'en' ? 'Other regions' : 'Daerah lainnya'}
          className="flex flex-wrap items-center gap-2 pt-2"
        >
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#8C6239] shrink-0">
            <MapPin className="w-3.5 h-3.5" />
            {language === 'en' ? 'Other regions:' : 'Daerah lainnya:'}
          </span>
          {otherRegions.map((region) => (
            <Link
              key={region.slug}
              href={`/daerah/${region.slug}`}
              onClick={() => playClickSound()}
              className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#FCF9F2] dark:bg-[#241912] text-[#5C3A21] dark:text-[#D9C8AA] border-2 border-[#5C3A21]/40 hover:border-[#C85A32] hover:text-[#C85A32] transition-colors active:translate-y-0.5"
            >
              {language === 'en' && region.name === 'Jawa' ? 'Java' : region.name}
              <span className="font-mono text-[10px] text-[#8C6239]">({region.count})</span>
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
