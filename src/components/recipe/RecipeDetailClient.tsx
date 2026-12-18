'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Clock,
  Flame,
  Users,
  Star,
  Bookmark,
  Share2,
  Printer,
  ChevronLeft,
  Volume2,
  Play,
  ShoppingBag,
  Bell,
  Heart,
  Send,
  ChefHat,
  Edit3,
  BookOpen,
  Search,
  Check,
  Zap,
  Flag,
} from 'lucide-react';
import { Recipe, Comment } from '@/types';
import PortionScaler from './PortionScaler';
import HandsFreeCookModal from './HandsFreeCookModal';
import SpiceAlmanacDrawer from './SpiceAlmanacDrawer';
import ReportDialog, { type ReportTarget } from '@/components/report/ReportDialog';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useTimer } from '@/contexts/TimerContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAI } from '@/contexts/AIContext';
import { addShoppingItem } from '@/lib/utils/shopping-storage';
import {
  createCommentAction,
  incrementCommentHelpfulAction,
} from '@/actions/comment.actions';
import { findSpiceByIngredientName } from '@/lib/data/spice-almanac';
import { playClickSound, playChimeSound } from '@/lib/utils/sound-effects';
import { getYouTubeEmbedInfo } from '@/lib/utils/youtube';
import { motion, useReducedMotion } from 'motion/react';
import Reveal from '@/components/motion/Reveal';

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

interface RecipeDetailClientProps {
  recipe: Recipe;
  initialComments: Comment[];
  isSavedInitial?: boolean;
}

export default function RecipeDetailClient({
  recipe,
  initialComments,
  isSavedInitial = false,
}: RecipeDetailClientProps) {
  const { user, isRecipeSaved, toggleBookmark } = useAuth();
  const toast = useToast();
  const { startTimer } = useTimer();
  const { t, language } = useLanguage();
  const { openAI } = useAI();

  const [multiplier, setMultiplier] = useState(1);
  const [isZenModeOpen, setIsZenModeOpen] = useState(false);
  const [isAlmanacOpen, setIsAlmanacOpen] = useState(false);
  const [selectedSpiceId, setSelectedSpiceId] = useState<string | null>(null);
  const [almanacInitialQuery, setAlmanacInitialQuery] = useState('');

  const [isSaved, setIsSaved] = useState(isRecipeSaved(recipe.id) || isSavedInitial);
  const [isSaving, setIsSaving] = useState(false);

  // Interactive RPG Crafting Grid & Quest Progress
  const [preparedIngredients, setPreparedIngredients] = useState<Set<number>>(new Set());
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  useEffect(() => {
    setIsSaved(isRecipeSaved(recipe.id));
  }, [isRecipeSaved, recipe.id]);

  // Comments & Rating State
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [commentText, setCommentText] = useState('');
  const [selectedRating, setSelectedRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [recipeState, setRecipeState] = useState(recipe);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const reduceMotion = useReducedMotion();
  // Konfirmasi visual sesaat tombol belanja (ikon/teks berubah sebentar);
  // alur tambah ke daftar belanja tidak berubah.
  const [justAddedIdx, setJustAddedIdx] = useState<number | null>(null);
  const [justAddedAll, setJustAddedAll] = useState(false);

  const isOwner = Boolean(user && user.uid === recipe.authorId);
  const hasReviews =
    typeof recipeState.ratingCount === 'number' && recipeState.ratingCount > 0;

  // Scale quantity strings (e.g., "500 gram" * 2 = "1000 gram")
  const scaleQuantity = (detail: string, mult: number): string => {
    if (!detail) return '';
    return detail.replace(/(\d+(?:[.,]\d+)?)/g, (match) => {
      const num = parseFloat(match.replace(',', '.'));
      if (isNaN(num)) return match;
      const scaled = num * mult;
      return Number.isInteger(scaled) ? scaled.toString() : scaled.toFixed(1);
    });
  };

  const handleToggleSave = async () => {
    if (isSaving) return;
    playClickSound();
    setIsSaving(true);
    try {
      const isNowSaved = await toggleBookmark(recipe.id);
      setIsSaved(isNowSaved);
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

  const handleToggleIngredientPrepared = (idx: number) => {
    playChimeSound();
    setPreparedIngredients((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  const handleToggleStepCompleted = (idx: number) => {
    playClickSound();
    setCompletedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  const handleOpenAlmanacForIngredient = (ingName: string, spiceId?: string) => {
    playClickSound();
    if (spiceId) {
      setSelectedSpiceId(spiceId);
      setAlmanacInitialQuery('');
    } else {
      setSelectedSpiceId(null);
      setAlmanacInitialQuery(ingName);
    }
    setIsAlmanacOpen(true);
  };

  const handleAddAllIngredientsToShopping = async () => {
    playClickSound();
    try {
      for (const ing of recipe.ingredients) {
        const scaledDetail = scaleQuantity(ing.detail, multiplier);
        await addShoppingItem(ing.name, scaledDetail, recipe.title, user?.uid);
      }
      setJustAddedAll(true);
      window.setTimeout(() => setJustAddedAll(false), 1600);
      toast.success(
        language === 'en'
          ? `Added ${recipe.ingredients.length} items to shopping list!`
          : `${recipe.ingredients.length} bahan dimasukkan ke daftar belanja!`
      );
    } catch {
      toast.error(
        language === 'en'
          ? 'Failed to add items to shopping list'
          : 'Gagal memasukkan bahan ke daftar belanja'
      );
    }
  };

  const handleAddSingleIngredient = async (name: string, detail: string, idx?: number) => {
    playClickSound();
    try {
      const scaledDetail = scaleQuantity(detail, multiplier);
      await addShoppingItem(name, scaledDetail, recipe.title, user?.uid);
      if (idx !== undefined) {
        setJustAddedIdx(idx);
        window.setTimeout(
          () => setJustAddedIdx((prev) => (prev === idx ? null : prev)),
          1600
        );
      }
      toast.success(
        language === 'en'
          ? `Added ${name} to shopping list`
          : `${name} dimasukkan ke daftar belanja`
      );
    } catch {
      toast.error(
        language === 'en' ? 'Failed to add item' : 'Gagal memasukkan bahan'
      );
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    playClickSound();
    setIsSubmittingComment(true);
    const authorName =
      user?.displayName ||
      (language === 'en' ? 'Culinary Explorer' : 'Penjelajah Rasa');
    const authorAvatar = user?.photoURL || null;

    const author = {
      id: user?.uid || 'anonymous',
      name: authorName,
      avatarUrl: authorAvatar,
    };

    try {
      const commentRes = await createCommentAction(
        recipe.id,
        commentText.trim(),
        author,
        selectedRating
      );

      if (commentRes.success && commentRes.comment) {
        setComments((prev) => [commentRes.comment!, ...prev]);
        if (
          commentRes.newRating !== undefined &&
          commentRes.newCount !== undefined
        ) {
          setRecipeState((prev) => ({
            ...prev,
            rating: commentRes.newRating!,
            ratingCount: commentRes.newCount!,
          }));
        }
        setCommentText('');
        toast.success(
          language === 'en'
            ? 'Review and rating submitted! Thank you.'
            : 'Ulasan dan penilaian berhasil dikirim!'
        );
      } else {
        toast.error(
          commentRes.error ||
            (language === 'en' ? 'Failed to submit review' : 'Gagal mengirim ulasan')
        );
      }
    } catch {
      toast.error(
        language === 'en' ? 'Failed to submit review' : 'Gagal mengirim ulasan'
      );
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleHelpful = async (commentId: string, currentHelpful: number = 0) => {
    playClickSound();
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId ? { ...c, helpfulCount: (c.helpfulCount || 0) + 1 } : c
      )
    );
    try {
      await incrementCommentHelpfulAction(commentId, currentHelpful, recipe.id);
    } catch {}
  };

  const handleShare = () => {
    playClickSound();
    if (navigator.share) {
      navigator
        .share({
          title: recipe.title,
          text: recipe.description,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.info(
        language === 'en'
          ? 'Recipe link copied to clipboard!'
          : 'Tautan resep disalin ke clipboard!'
      );
    }
  };

  const editUrl = `/resep/${recipe.slug || recipe.id}/edit`;
  const questProgress =
    recipe.instructions.length > 0
      ? Math.round((completedSteps.size / recipe.instructions.length) * 100)
      : 0;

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
  const imageSrc =
    recipe.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c';
  const metaItemClass = 'inline-flex items-center gap-1.5';
  const iconButtonClass =
    'pressable grid h-11 w-11 shrink-0 place-items-center rounded-full border border-outline-variant bg-surface-container-low text-on-surface-variant transition-[color,border-color,transform] duration-150 ease-out hover:border-outline hover:text-primary';

  return (
    <div className="container-archive space-y-8 pb-28 pt-4 sm:space-y-10 sm:pt-8 md:pb-16">
      {/* Bar atas: kembali + aksi pendukung */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/eksplorasi"
          onClick={() => playClickSound()}
          className="pressable -ml-2 inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-bold text-on-surface-variant transition-[color,transform] duration-150 ease-out hover:text-primary"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden /> {t('Kembali ke Katalog')}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {isOwner && (
            <Link
              href={editUrl}
              onClick={() => playClickSound()}
              className="btn-secondary px-4 text-sm"
              title={t('Edit Resep Ini')}
            >
              <Edit3 className="h-4 w-4" aria-hidden />
              <span>{t('Edit Resep')}</span>
            </Link>
          )}

          <button
            onClick={() => {
              playClickSound();
              openAI(recipe);
            }}
            className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-outline-variant bg-surface-container py-1.5 pl-1.5 pr-4 text-sm font-bold text-on-surface transition-colors hover:border-outline"
            title={language === 'en' ? 'Ask Chef Rasa about this recipe' : 'Tanya Chef Rasa tentang resep ini'}
          >
            <span className="chef-rasa-wiggle-hover relative block h-8 w-8 shrink-0 overflow-hidden rounded-full bg-surface-container-low">
              <Image src="/chef-rasa.png" alt="" width={512} height={512} className="h-full w-full object-cover" />
            </span>
            <span>{language === 'en' ? 'Ask Chef Rasa' : 'Tanya Chef Rasa'}</span>
          </button>

          <button
            onClick={() => window.print()}
            className={`${iconButtonClass} hidden sm:grid`}
            title={t('Cetak Resep')}
            aria-label={t('Cetak Resep')}
          >
            <Printer className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      {/* Header editorial resep */}
      <header>
        <div className="archive-rule" aria-hidden />
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <p className="archive-kicker">
            {recipe.region || 'Nusantara'}
            {recipe.category ? ` · ${recipe.category}` : ''}
          </p>
          {recipe.spicy && (
            <span className="stamp-label inline-flex items-center gap-1 text-cabai-600">
              <Flame className="h-3 w-3 fill-current" aria-hidden /> {t('Pedas')}
            </span>
          )}
        </div>

        <h1 className="mt-3 max-w-4xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-on-surface sm:text-5xl lg:text-6xl">
          {recipe.title}
        </h1>

        <p className="type-lede mt-4 max-w-3xl text-on-surface-variant">
          {recipe.description}
        </p>

        {recipe.authorName && (
          <p className="mt-3 text-sm text-on-surface-variant">
            {t('Oleh:')} <strong className="text-on-surface">{recipe.authorName}</strong>
          </p>
        )}

        {/* Meta bar mono: waktu • porsi • tingkat • rating */}
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-outline-variant py-3.5 font-mono text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
          <span className={metaItemClass}>
            <Clock className="h-4 w-4 text-primary" aria-hidden />
            {t('Persiapan:')} <strong className="text-on-surface">{recipe.prepTime || '15 Mnt'}</strong>
          </span>
          <span className={metaItemClass}>
            <Flame className="h-4 w-4 text-primary" aria-hidden />
            {t('Memasak:')} <strong className="text-on-surface">{recipe.cookTime || '30 Mnt'}</strong>
          </span>
          <span className={metaItemClass}>
            <Users className="h-4 w-4 text-secondary" aria-hidden />
            {t('Porsi:')} <strong className="text-on-surface">{recipe.servings || '4 Porsi'}</strong>
          </span>
          <span className={metaItemClass}>
            <ChefHat className="h-4 w-4 text-secondary" aria-hidden />
            <strong className="text-on-surface">{difficultyLabel}</strong>
          </span>
          <span className={metaItemClass}>
            <Zap className="h-4 w-4 text-secondary" aria-hidden />
            {recipe.calories ? parseInt(recipe.calories) || 350 : 350}{' '}
            {language === 'en' ? 'kcal' : 'kkal'}
          </span>
          <span className={metaItemClass}>
            <Star
              className={`h-4 w-4 ${hasReviews ? 'fill-accent text-accent' : 'text-outline'}`}
              aria-hidden
            />
            {hasReviews ? (
              <>
                <strong className="text-on-surface">{recipeState.rating.toFixed(1)}</strong>
                <span className="normal-case">
                  ({recipeState.ratingCount} {t('ulasan')})
                </span>
              </>
            ) : (
              <span className="normal-case">
                {language === 'en' ? 'Unrated' : 'Belum diulas'}
              </span>
            )}
          </span>
        </div>

        {/* Hierarki aksi: primer Racik Sekarang, sekunder lainnya */}
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              playClickSound();
              setIsZenModeOpen(true);
            }}
            className="btn-primary w-full text-sm sm:w-auto"
          >
            <Volume2 className="h-4 w-4" aria-hidden />
            {language === 'en' ? 'Cook Now — Hearth Mode' : 'Racik Sekarang — Mode Perapian'}
          </button>
          <button
            onClick={handleToggleSave}
            disabled={isSaving}
            aria-pressed={isSaved}
            className={`btn-secondary flex-1 px-4 text-sm disabled:opacity-60 sm:flex-none ${
              isSaved ? 'border-primary bg-primary-fixed text-primary' : ''
            }`}
          >
            <motion.span
              key={isSaved ? 'saved' : 'unsaved'}
              className="grid place-items-center"
              initial={reduceMotion ? false : { scale: 0.7 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden />
            </motion.span>
            {isSaved
              ? language === 'en'
                ? 'Saved'
                : 'Tersimpan'
              : language === 'en'
              ? 'Save'
              : 'Simpan'}
          </button>
          <button onClick={handleShare} className="btn-secondary flex-1 px-4 text-sm sm:flex-none">
            <Share2 className="h-4 w-4" aria-hidden />
            {language === 'en' ? 'Share' : 'Bagikan'}
          </button>
          <button
            onClick={() => {
              playClickSound();
              setSelectedSpiceId(null);
              setAlmanacInitialQuery('');
              setIsAlmanacOpen(true);
            }}
            className="btn-secondary flex-1 px-4 text-sm sm:flex-none"
            title={language === 'en' ? 'Open Spice Almanac' : 'Buka Kitab Rempah Nusantara'}
          >
            <BookOpen className="h-4 w-4" aria-hidden />
            {language === 'en' ? 'Spice Almanac' : 'Kitab Rempah'}
          </button>
          <button
            onClick={() => {
              playClickSound();
              setReportTarget({
                type: 'recipe',
                targetId: recipe.id,
                recipeSlug: recipe.slug || recipe.id,
                recipeTitle: recipe.title,
              });
            }}
            className="pressable inline-flex min-h-11 items-center gap-1.5 px-3 text-sm font-semibold text-on-surface-variant transition-[color,transform] duration-150 ease-out hover:text-error"
            title={language === 'en' ? 'Report this recipe' : 'Laporkan resep ini'}
          >
            <Flag className="h-4 w-4" aria-hidden />
            {language === 'en' ? 'Report' : 'Laporkan'}
          </button>
        </div>
      </header>

      {/* Gambar utama */}
      <figure>
        <div className="relative aspect-4/3 max-h-110 overflow-hidden rounded-2xl border border-outline-variant bg-surface-container shadow-soft sm:aspect-video sm:max-h-none lg:aspect-21/9">
          {canOptimizeImage(imageSrc) ? (
            <Image
              src={imageSrc}
              alt={recipe.title}
              fill
              priority
              sizes="(min-width: 1280px) 1216px, 100vw"
              className="object-cover"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageSrc}
              alt={recipe.title}
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <span className="stamp-label absolute bottom-4 left-4 bg-parchment-50/95 text-wood-900">
            {recipe.region || 'Nusantara'}
          </span>
        </div>
        <figcaption className="mt-3 text-sm italic leading-relaxed text-on-surface-variant">
          {language === 'en'
            ? 'Enter Hearth Mode for voice-assisted steps, or open the Spice Almanac for instant substitutes.'
            : 'Masuk Mode Perapian dengan suara otomatis, atau buka Kitab Rempah untuk cek substitusi bumbu.'}
        </figcaption>
      </figure>

      {/* Bahan (kiri, sticky) + langkah & ulasan (kanan) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10">
        <aside className="card-archive space-y-5 p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="archive-kicker">
                  {language === 'en' ? 'Archive · Ingredients' : 'Arsip · Bahan'}
                </p>
                <h2 className="type-h3 mt-1.5 text-on-surface">
                  {language === 'en' ? 'Ingredients' : 'Bahan-Bahan'}
                </h2>
              </div>
              <span className="shrink-0 rounded-full bg-surface-container px-3 py-1.5 font-mono text-xs font-bold text-primary">
                {preparedIngredients.size}/{recipe.ingredients.length}{' '}
                {language === 'en' ? 'Ready' : 'Siap'}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
              {language === 'en'
                ? 'Tap an item to mark it ready on your kitchen table, or check spice substitutes.'
                : 'Ketuk bahan untuk menandai sudah siap di meja, atau cek kitab substitusi rempah.'}
            </p>
          </div>

          <PortionScaler
            multiplier={multiplier}
            onMultiplierChange={setMultiplier}
            baseServings={recipe.servings}
          />

          {/* Daftar bahan arsip */}
          <ul className="max-h-125 divide-y divide-outline-variant/70 overflow-y-auto pr-1">
            {recipe.ingredients.map((ing, idx) => {
              const scaledDetail = scaleQuantity(ing.detail, multiplier);
              const isPrepared = preparedIngredients.has(idx);
              const matchedSpice = findSpiceByIngredientName(ing.name);

              return (
                <li key={idx} className="flex items-start gap-1 py-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleIngredientPrepared(idx)}
                    aria-pressed={isPrepared}
                    aria-label={
                      language === 'en'
                        ? `Mark ${ing.name} as ${isPrepared ? 'not ready' : 'ready'}`
                        : `Tandai ${ing.name} ${isPrepared ? 'belum siap' : 'sudah siap'}`
                    }
                    className="-ml-2 grid h-11 w-11 shrink-0 place-items-center"
                  >
                    <motion.span
                      className={`grid h-6 w-6 place-items-center rounded-md border-2 transition-[color,background-color,border-color] duration-150 ease-out ${
                        isPrepared
                          ? 'border-secondary bg-secondary text-on-secondary'
                          : 'border-outline bg-surface-container-lowest text-transparent'
                      }`}
                      initial={false}
                      animate={
                        reduceMotion
                          ? { scale: 1 }
                          : { scale: isPrepared ? [1, 1.28, 1] : 1 }
                      }
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                    >
                      <Check className="h-4 w-4 stroke-3" aria-hidden />
                    </motion.span>
                  </button>

                  <div className="min-w-0 flex-1 py-2">
                    <button
                      type="button"
                      onClick={() => handleToggleIngredientPrepared(idx)}
                      className={`inline-flex min-h-11 items-center text-left text-sm font-semibold leading-snug text-on-surface transition-opacity duration-200 ease-out sm:text-[15px] ${
                        isPrepared ? 'line-through opacity-60' : ''
                      }`}
                    >
                      {ing.name}
                    </button>
                    {ing.role && (
                      <span className="block text-xs italic leading-snug text-on-surface-variant">
                        {ing.role}
                      </span>
                    )}
                    {matchedSpice && (
                      <button
                        type="button"
                        onClick={() => handleOpenAlmanacForIngredient(ing.name, matchedSpice.id)}
                        className="pressable mt-1 inline-flex min-h-11 items-center gap-1 rounded-full border border-outline-variant px-3 text-xs font-bold text-accent transition-[color,border-color,transform] duration-150 ease-out hover:border-accent"
                        title={language === 'en' ? 'Inspect Spice Substitute' : 'Cek Pengganti Rempah'}
                      >
                        <Search className="h-3 w-3" aria-hidden />
                        {language === 'en' ? 'Substitute' : 'Pengganti'}
                      </button>
                    )}
                  </div>

                  <span className="whitespace-nowrap py-3 font-mono text-sm font-bold text-primary">
                    {scaledDetail}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAddSingleIngredient(ing.name, ing.detail, idx)}
                    className={`pressable grid h-11 w-11 shrink-0 place-items-center rounded-full transition-[color,transform] duration-150 ease-out ${
                      justAddedIdx === idx ? 'text-secondary' : 'text-outline hover:text-primary'
                    }`}
                    title={language === 'en' ? 'Add to shopping basket' : 'Tambah ke bakul belanja'}
                    aria-label={
                      language === 'en'
                        ? `Add ${ing.name} to shopping list`
                        : `Tambah ${ing.name} ke daftar belanja`
                    }
                  >
                    <motion.span
                      key={justAddedIdx === idx ? 'added' : 'add'}
                      className="grid place-items-center"
                      initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                    >
                      {justAddedIdx === idx ? (
                        <Check className="h-4 w-4 stroke-3" aria-hidden />
                      ) : (
                        <ShoppingBag className="h-4 w-4" aria-hidden />
                      )}
                    </motion.span>
                  </button>
                </li>
              );
            })}
          </ul>

          <button
            onClick={handleAddAllIngredientsToShopping}
            className={`btn-secondary w-full text-sm ${
              justAddedAll ? 'border-secondary bg-secondary-fixed text-secondary' : ''
            }`}
          >
            <motion.span
              key={justAddedAll ? 'added-all' : 'add-all'}
              className="grid place-items-center"
              initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              {justAddedAll ? (
                <Check className="h-4 w-4 stroke-3" aria-hidden />
              ) : (
                <ShoppingBag className="h-4 w-4 text-primary" aria-hidden />
              )}
            </motion.span>
            {justAddedAll
              ? language === 'en'
                ? 'Added to shopping list'
                : 'Ditambahkan ke daftar belanja'
              : t('Masukkan Semua ke Daftar Belanja')}
          </button>
        </aside>

        <div className="space-y-10 sm:space-y-12 lg:col-span-7">
          {/* Langkah memasak bernomor editorial */}
          <section className="card-archive p-5 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="archive-kicker">
                  {language === 'en' ? 'Archive · Method' : 'Arsip · Cara Memasak'}
                </p>
                <h2 className="type-h3 mt-1.5 text-on-surface">
                  {language === 'en' ? 'Cooking Steps' : 'Tahapan Memasak'}
                </h2>
                <p className="mt-1 font-mono text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                  {recipe.instructions.length}{' '}
                  {language === 'en' ? 'Sequential Stages' : 'Tahapan Memasak'}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold text-primary">
                  {questProgress}% {language === 'en' ? 'Done' : 'Selesai'}
                </span>
                <div
                  className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-container"
                  role="progressbar"
                  aria-valuenow={questProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-secondary transition-[width] duration-300 ease-out"
                    style={{ width: `${questProgress}%` }}
                  />
                </div>
              </div>
            </div>

            <ol className="mt-2 divide-y divide-outline-variant/70">
              {recipe.instructions.map((step, idx) => {
                const timeMatch = step.text.match(/(\d+)\s*(menit|mins|min|jam)/i);
                const stepMinutes = timeMatch ? parseInt(timeMatch[1]) : null;
                const isStepDone = completedSteps.has(idx);

                return (
                  <li key={idx} className="grid grid-cols-[2.75rem_1fr] gap-3 py-6 sm:gap-5">
                    <span
                      aria-hidden
                      className={`font-display text-4xl font-extrabold leading-none transition-colors duration-200 ${
                        isStepDone ? 'text-secondary' : 'text-primary-bright'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <Reveal
                      variant="rise"
                      delay={Math.min(idx, 5) * 40}
                      className="min-w-0 max-w-[65ch]"
                    >
                      {step.title && (
                        <h3 className="font-display text-lg font-bold leading-snug text-on-surface">
                          {step.title}
                        </h3>
                      )}
                      <p
                        className={`mt-1.5 text-[15px] leading-8 text-on-surface-variant transition-opacity duration-200 ease-out sm:text-base ${
                          isStepDone ? 'opacity-70' : ''
                        }`}
                      >
                        {step.text}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {stepMinutes && (
                          <button
                            onClick={() => {
                              playClickSound();
                              startTimer(
                                stepMinutes,
                                `${recipe.title} (${language === 'en' ? 'Step' : 'Tahap'} ${idx + 1})`
                              );
                            }}
                            className="pressable inline-flex min-h-11 items-center gap-1.5 rounded-full border border-outline-variant px-3.5 text-xs font-bold text-primary transition-[color,border-color,transform] duration-150 ease-out hover:border-primary"
                            title={language === 'en' ? 'Start timer for this step' : 'Nyalakan timer untuk langkah ini'}
                          >
                            <Bell className="h-3.5 w-3.5" aria-hidden /> {stepMinutes}{' '}
                            {language === 'en' ? 'Min' : 'Mnt'}
                          </button>
                        )}
                        <button
                          onClick={() => handleToggleStepCompleted(idx)}
                          aria-pressed={isStepDone}
                          className={`pressable inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-[color,background-color,border-color,transform] duration-150 ease-out ${
                            isStepDone
                              ? 'border-secondary bg-secondary text-on-secondary'
                              : 'border-outline-variant text-on-surface-variant hover:border-secondary hover:text-secondary'
                          }`}
                          title={language === 'en' ? 'Mark step completed' : 'Tandai tahap selesai'}
                        >
                          <Check className="h-3.5 w-3.5 stroke-3" aria-hidden />
                          {isStepDone
                            ? language === 'en'
                              ? 'Completed'
                              : 'Selesai'
                            : language === 'en'
                            ? 'Mark done'
                            : 'Tandai selesai'}
                        </button>
                      </div>
                    </Reveal>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Video tutorial */}
          {recipe.youtubeUrl && (() => {
            const embedInfo = getYouTubeEmbedInfo(recipe.youtubeUrl);
            return (
              <section className="card-archive space-y-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="archive-kicker">
                      {language === 'en' ? 'Archive · Video' : 'Arsip · Video'}
                    </p>
                    <h2 className="type-h3 mt-1.5 flex items-center gap-2 text-on-surface">
                      <Play className="h-5 w-5 text-cabai-600" aria-hidden />{' '}
                      {t('Video Tutorial Memasak')}
                    </h2>
                  </div>
                  {embedInfo && (
                    <a
                      href={embedInfo.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 px-2 text-sm font-bold text-primary hover:underline"
                    >
                      {language === 'en' ? 'Open in YouTube' : 'Buka di YouTube'}
                      <ChevronLeft className="h-4 w-4 rotate-180" aria-hidden />
                    </a>
                  )}
                </div>
                <div className="aspect-video w-full overflow-hidden rounded-xl border border-outline-variant bg-black">
                  {embedInfo ? (
                    <iframe
                      src={embedInfo.embedUrl}
                      title={`Video Tutorial ${recipe.title}`}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center space-y-3 p-4 text-center text-white/80">
                      <Play className="h-10 w-10 text-primary-bright" aria-hidden />
                      <p className="break-all text-xs">{recipe.youtubeUrl}</p>
                      <a
                        href={recipe.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary text-sm"
                      >
                        {language === 'en' ? 'Watch on YouTube' : 'Tonton di YouTube'}
                      </a>
                    </div>
                  )}
                </div>
              </section>
            );
          })()}

          {/* Variasi & petuah dapur */}
          {recipe.variations && recipe.variations.length > 0 && (
            <section className="card-archive space-y-4 p-5 sm:p-6">
              <div>
                <p className="archive-kicker">
                  {language === 'en' ? 'Archive · Notes' : 'Arsip · Catatan'}
                </p>
                <h2 className="type-h3 mt-1.5 text-on-surface">
                  {language === 'en' ? 'Variations & Kitchen Tips' : 'Variasi & Petuah Dapur'}
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {recipe.variations.map((v, i) => (
                  <div
                    key={i}
                    className="space-y-1.5 rounded-xl border border-outline-variant/70 bg-surface-container/50 p-4"
                  >
                    <h3 className="text-sm font-bold text-on-surface">{v.title}</h3>
                    <p className="text-sm leading-relaxed text-on-surface-variant">
                      {v.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Ulasan & komentar komunitas */}
          <section className="space-y-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="archive-kicker">
                  {language === 'en' ? 'Archive · Reviews' : 'Arsip · Ulasan'}
                </p>
                <h2 className="type-h3 mt-1.5 text-on-surface">
                  {t('Ulasan & Komentar Komunitas')}
                </h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-on-surface-variant">
                  {hasReviews
                    ? language === 'en'
                      ? `Average ${recipeState.rating.toFixed(1)} from ${recipeState.ratingCount} reviews`
                      : `Rata-rata ${recipeState.rating.toFixed(1)} dari ${recipeState.ratingCount} ulasan`
                    : language === 'en'
                    ? 'No reviews yet for this recipe. Be the first to leave a rating!'
                    : 'Belum ada ulasan untuk resep ini. Jadilah yang pertama memberikan penilaian!'}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-outline-variant bg-surface-container-low px-3.5 py-2 font-mono text-xs font-bold text-on-surface sm:self-auto">
                <Star
                  className={`h-4 w-4 ${hasReviews ? 'fill-accent text-accent' : 'text-outline'}`}
                  aria-hidden
                />
                {hasReviews
                  ? `${recipeState.rating.toFixed(1)} / 5.0`
                  : language === 'en'
                  ? '0 / 5.0 (New)'
                  : '0 / 5.0 (Baru)'}
              </span>
            </div>

            {/* Form ulasan & rating */}
            <form onSubmit={handleCommentSubmit} className="card-archive space-y-4 p-5 sm:p-6">
              <h3 className="font-display text-lg font-bold text-on-surface">
                {t('Beri Nilai Resep Ini')}
              </h3>

              <div className="flex flex-col justify-between gap-3 rounded-xl bg-surface-container/60 p-4 sm:flex-row sm:items-center">
                <div className="text-sm">
                  <span className="block font-bold text-on-surface">
                    {language === 'en' ? 'Rate this recipe:' : 'Nilai resep ini:'}
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    {(hoverRating || selectedRating) === 5 &&
                      (language === 'en' ? '5/5 — Perfect & Authentic' : '5/5 — Sempurna & Istimewa')}
                    {(hoverRating || selectedRating) === 4 &&
                      (language === 'en' ? '4/5 — Very Delicious' : '4/5 — Sangat Enak')}
                    {(hoverRating || selectedRating) === 3 &&
                      (language === 'en' ? '3/5 — Pretty Good' : '3/5 — Cukup Lezat')}
                    {(hoverRating || selectedRating) === 2 &&
                      (language === 'en' ? '2/5 — Needs Improvement' : '2/5 — Kurang Pas')}
                    {(hoverRating || selectedRating) === 1 &&
                      (language === 'en' ? '1/5 — Not Recommended' : '1/5 — Perlu Disesuaikan')}
                  </span>
                </div>

                <div className="flex items-center gap-1" role="radiogroup" aria-label={language === 'en' ? 'Star rating' : 'Penilaian bintang'}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={selectedRating === star}
                      onClick={() => {
                        playClickSound();
                        setSelectedRating(star);
                      }}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="grid h-11 w-11 place-items-center transition-transform duration-100 ease-out hover:scale-110 active:scale-95"
                      title={`${language === 'en' ? 'Rate' : 'Beri Bintang'} ${star}`}
                      aria-label={`${language === 'en' ? 'Rate' : 'Beri Bintang'} ${star}`}
                    >
                      <Star
                        className={`h-6 w-6 transition-colors ${
                          star <= (hoverRating || selectedRating)
                            ? 'fill-accent text-accent'
                            : 'text-outline/50'
                        }`}
                        aria-hidden
                      />
                    </button>
                  ))}
                </div>
              </div>

              <label htmlFor="recipe-comment" className="sr-only">
                {language === 'en' ? 'Your review' : 'Ulasanmu'}
              </label>
              <textarea
                id="recipe-comment"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  language === 'en'
                    ? 'Share your experience cooking this recipe, ingredient tweaks, or taste notes...'
                    : 'Bagikan pengalamanmu memasak resep ini, tips modifikasi bahan, atau kesan rasa...'
                }
                rows={3}
                maxLength={500}
                className="input-archive resize-y text-sm leading-relaxed"
              />

              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs text-outline">{commentText.length}/500</span>
                <button
                  type="submit"
                  disabled={!commentText.trim() || isSubmittingComment}
                  className="btn-primary text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send className="h-4 w-4" aria-hidden /> {t('Kirim Ulasan')}
                </button>
              </div>
            </form>

            {/* Daftar komentar */}
            {comments.length > 0 ? (
              <div className="space-y-4">
                {comments.map((comment) => (
                  <article key={comment.id} className="card-archive space-y-3 p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          aria-hidden
                          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-on-primary"
                        >
                          {comment.initial || 'U'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-on-surface">
                              {comment.name}
                            </span>
                            {comment.rating && comment.rating > 0 && (
                              <span
                                className="flex items-center gap-0.5"
                                aria-label={`${comment.rating}/5`}
                              >
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    aria-hidden
                                    className={`h-3 w-3 ${
                                      s <= comment.rating!
                                        ? 'fill-accent text-accent'
                                        : 'text-outline/40'
                                    }`}
                                  />
                                ))}
                              </span>
                            )}
                          </div>
                          <span className="block font-mono text-[11px] uppercase tracking-wide text-outline">
                            {comment.time}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center">
                        <button
                          onClick={() => handleHelpful(comment.id, comment.helpfulCount)}
                          className="inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-on-surface-variant transition-colors hover:text-primary"
                          title={language === 'en' ? 'Helpful' : 'Bermanfaat'}
                          aria-label={language === 'en' ? 'Mark as helpful' : 'Tandai bermanfaat'}
                        >
                          <Heart className="h-4 w-4 text-primary" aria-hidden />
                          <span className="font-mono font-bold">{comment.helpfulCount || 0}</span>
                        </button>
                        <button
                          onClick={() => {
                            playClickSound();
                            setReportTarget({
                              type: 'comment',
                              targetId: comment.id,
                              recipeSlug: recipe.slug || recipe.id,
                              recipeTitle: recipe.title,
                              commentText: comment.text.slice(0, 200),
                            });
                          }}
                          className="inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-outline transition-colors hover:text-error"
                          title={language === 'en' ? 'Report this comment' : 'Laporkan komentar ini'}
                        >
                          <Flag className="h-4 w-4" aria-hidden />
                          <span>{language === 'en' ? 'Report' : 'Laporkan'}</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-sm leading-7 text-on-surface-variant sm:pl-13">
                      {comment.text}
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              <div className="card-archive border-dashed px-6 py-12 text-center">
                <Star className="mx-auto h-8 w-8 text-accent" aria-hidden />
                <h3 className="type-h3 mt-3 text-on-surface">
                  {language === 'en' ? 'No reviews yet for this recipe' : 'Belum ada ulasan untuk resep ini'}
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-on-surface-variant">
                  {language === 'en'
                    ? 'Be the first to try this recipe and share your taste review above!'
                    : 'Jadilah yang pertama mencoba resep ini dan bagikan ulasan serta bintang penilaian Anda di atas!'}
                </p>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Mode Perapian (hands-free) */}
      {isZenModeOpen && (
        <HandsFreeCookModal recipe={recipe} onClose={() => setIsZenModeOpen(false)} />
      )}

      {/* Kitab Rempah & substitusi */}
      <SpiceAlmanacDrawer
        isOpen={isAlmanacOpen}
        onClose={() => setIsAlmanacOpen(false)}
        selectedSpiceId={selectedSpiceId}
        initialQuery={almanacInitialQuery}
      />

      {/* Dialog laporan resep/komentar */}
      <ReportDialog target={reportTarget} onClose={() => setReportTarget(null)} />
    </div>
  );
}
