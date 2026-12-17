'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Clock, Star, Bookmark, Edit3, CheckCircle2 } from 'lucide-react';
import { Recipe } from '@/types';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { playClickSound } from '@/lib/utils/sound-effects';
import { getLocalCookedRecipeIds } from '@/lib/utils/mastery-storage';

// next/image hanya untuk host yang terdaftar di next.config remotePatterns;
// URL gambar bebas dari pengguna tetap memakai <img> agar tidak error.
const OPTIMIZABLE_HOSTS = new Set([
  'images.unsplash.com',
  'firebasestorage.googleapis.com',
  'lh3.googleusercontent.com',
  'assets.mixkit.co',
  'placehold.co',
]);
function canOptimizeImage(src: string): boolean {
  if (src.startsWith('/')) return true;
  try {
    const url = new URL(src);
    return (
      url.protocol === 'https:' &&
      (OPTIMIZABLE_HOSTS.has(url.hostname) || url.hostname.endsWith('.supabase.co'))
    );
  } catch {
    return false;
  }
}

interface RecipeCardProps {
  recipe: Recipe;
  isSaved?: boolean;
  canEdit?: boolean;
}

export default function RecipeCard({
  recipe,
  isSaved = false,
  canEdit = false,
}: RecipeCardProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [isMastered, setIsMastered] = useState(false);
  const toast = useToast();
  const { user, isRecipeSaved, toggleBookmark } = useAuth();
  const { t, language } = useLanguage();

  const isSavedInAuth = isRecipeSaved(recipe.id);
  const [localSaved, setLocalSaved] = useState(isSavedInAuth || isSaved);

  useEffect(() => {
    setLocalSaved(isRecipeSaved(recipe.id));
    const cookedIds = getLocalCookedRecipeIds(user?.uid);
    setIsMastered(cookedIds.includes(recipe.id));
  }, [isRecipeSaved, recipe.id, user]);

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSaving) return;

    playClickSound();
    setIsSaving(true);
    try {
      const isNowSaved = await toggleBookmark(recipe.id);
      setLocalSaved(isNowSaved);
      toast.success(
        isNowSaved
          ? language === 'en'
            ? 'Recipe saved to collection!'
            : 'Resep disimpan ke koleksi!'
          : language === 'en'
          ? 'Recipe removed from collection'
          : 'Resep dihapus dari koleksi'
      );
    } catch {
      toast.error(language === 'en' ? 'Failed to save recipe' : 'Gagal menyimpan resep');
    } finally {
      setIsSaving(false);
    }
  };

  const difficultyLabel =
    recipe.difficulty === 'Easy'
      ? language === 'en'
        ? 'Beginner'
        : 'Pemula'
      : recipe.difficulty === 'Medium'
      ? language === 'en'
        ? 'Skilled'
        : 'Terampil'
      : language === 'en'
      ? 'Mastery'
      : 'Mahakarya';

  const recipeUrl = `/resep/${recipe.slug || recipe.id}`;
  const editUrl = `/resep/${recipe.slug || recipe.id}/edit`;
  const isOwner = canEdit || (user && user.uid === recipe.authorId);
  const hasReviews = typeof recipe.ratingCount === 'number' && recipe.ratingCount > 0;
  const imageSrc =
    recipe.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c';
  const saveLabel = localSaved
    ? language === 'en'
      ? 'Remove from saved'
      : 'Hapus dari simpanan'
    : language === 'en'
    ? 'Save recipe'
    : 'Simpan resep';

  return (
    <article className="card-archive-interactive group relative flex h-full flex-col overflow-hidden">
      {/* Gambar resep rasio 4:3 konsisten */}
      <div className="relative aspect-4/3 w-full overflow-hidden bg-surface-container">
        <Link
          href={recipeUrl}
          onClick={() => playClickSound()}
          className="relative block h-full w-full"
          title={`${t('Lihat')} ${recipe.title}`}
        >
          {canOptimizeImage(imageSrc) ? (
            <Image
              src={imageSrc}
              alt={recipe.title}
              fill
              sizes="(min-width: 1280px) 300px, (min-width: 1024px) 33vw, (min-width: 520px) 50vw, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageSrc}
              alt={recipe.title}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          )}
        </Link>

        {/* Satu badge saja: stempel daerah */}
        <span className="stamp-label pointer-events-none absolute bottom-3 left-3 z-10 bg-parchment-50/95 text-wood-900">
          {recipe.region || 'Nusantara'}
        </span>

        {/* Aksi kanan atas: edit (pemilik) + simpan, target 44px */}
        <div className="absolute right-2.5 top-2.5 z-20 flex items-center gap-1.5">
          {isOwner && (
            <Link
              href={editUrl}
              onClick={(e) => {
                e.stopPropagation();
                playClickSound();
              }}
              className="grid h-11 w-11 place-items-center rounded-full bg-parchment-50/95 text-wood-900 shadow-soft transition-colors hover:bg-parchment-100"
              title={t('Edit Resep Ini')}
              aria-label={t('Edit Resep Ini')}
            >
              <Edit3 className="h-4 w-4" />
            </Link>
          )}

          <button
            onClick={handleBookmark}
            disabled={isSaving}
            aria-pressed={localSaved}
            aria-label={saveLabel}
            className={`grid h-11 w-11 place-items-center rounded-full shadow-soft transition-colors disabled:opacity-60 ${
              localSaved
                ? 'bg-primary text-on-primary'
                : 'bg-parchment-50/95 text-wood-900 hover:bg-parchment-100'
            }`}
            title={saveLabel}
          >
            <Bookmark className={`h-4 w-4 ${localSaved ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Isi kartu editorial */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <Link
          href={recipeUrl}
          onClick={() => playClickSound()}
          className="block transition-colors hover:text-primary"
        >
          <h3 className="font-display text-lg font-bold leading-snug text-on-surface line-clamp-2">
            {recipe.title}
          </h3>
        </Link>
        <p className="mb-4 mt-1.5 text-sm leading-relaxed text-on-surface-variant line-clamp-2">
          {recipe.description}
        </p>

        {/* Meta ringkas mono: waktu • tingkat • rating */}
        <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-outline-variant/70 pt-3 font-mono text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-primary" aria-hidden />
            {recipe.cookTime || recipe.prepTime || '20 Mnt'}
          </span>
          <span aria-hidden className="text-outline">•</span>
          <span>{difficultyLabel}</span>
          <span aria-hidden className="text-outline">•</span>
          {hasReviews ? (
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-accent text-accent" aria-hidden />
              {recipe.rating.toFixed(1)}
              <span className="normal-case text-outline">({recipe.ratingCount})</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 normal-case">
              <Star className="h-3.5 w-3.5 text-outline" aria-hidden />
              {language === 'en' ? 'Unrated' : 'Belum diulas'}
            </span>
          )}
          {isMastered && (
            <>
              <span aria-hidden className="text-outline">•</span>
              <span className="inline-flex items-center gap-1 text-secondary">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                {language === 'en' ? 'Mastered' : 'Dikuasai'}
              </span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
