'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Bookmark, ChefHat, Plus, ArrowRight, BookOpen } from 'lucide-react';
import { Recipe } from '@/types';
import RecipeCard from '@/components/recipe/RecipeCard';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { getMyLocalRecipes } from '@/lib/utils/recipe-storage';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { playClickSound } from '@/lib/utils/sound-effects';
import { motion, useReducedMotion } from 'motion/react';
import Reveal from '@/components/motion/Reveal';

interface KoleksiClientProps {
  allRecipes: Recipe[];
  savedRecipeIds: string[];
  userId?: string | null;
}

export default function KoleksiClient({
  allRecipes,
  savedRecipeIds: initialSavedRecipeIds,
  userId,
}: KoleksiClientProps) {
  const { user, signInWithGoogle, savedRecipeIds: authSavedRecipeIds } = useAuth();
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<'saved' | 'my-recipes'>('saved');
  const reduceMotion = useReducedMotion();
  const [localMyRecipes, setLocalMyRecipes] = useState<Recipe[]>([]);
  const [cloudAuthoredRecipes, setCloudAuthoredRecipes] = useState<Recipe[]>([]);

  const currentUserId = user?.uid || userId;

  // Active saved IDs synced from AuthContext or initial props
  const activeSavedIds = useMemo(() => {
    return Array.from(new Set([...(authSavedRecipeIds || []), ...(initialSavedRecipeIds || [])]));
  }, [authSavedRecipeIds, initialSavedRecipeIds]);

  // Load and listen to local recipes created by user
  useEffect(() => {
    const loadMy = () => {
      setLocalMyRecipes(getMyLocalRecipes(currentUserId));
    };
    loadMy();

    window.addEventListener('my-recipes-updated', loadMy);
    return () => window.removeEventListener('my-recipes-updated', loadMy);
  }, [currentUserId]);

  // Fetch authored recipes from Cloud Firestore when user is logged in
  useEffect(() => {
    if (user?.uid) {
      const q = query(collection(db, 'recipes'), where('authorId', '==', user.uid));
      getDocs(q)
        .then((snapshot) => {
          const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Recipe));
          setCloudAuthoredRecipes(list);
        })
        .catch(() => {});
    }
  }, [user]);

  // Combined pool of all available recipes
  const allAvailableRecipes = useMemo(() => {
    const map = new Map<string, Recipe>();
    allRecipes.forEach((r) => map.set(r.id, r));
    cloudAuthoredRecipes.forEach((r) => map.set(r.id, r));
    localMyRecipes.forEach((r) => map.set(r.id, r));
    return Array.from(map.values());
  }, [allRecipes, cloudAuthoredRecipes, localMyRecipes]);

  // Filter saved recipes
  const savedRecipes = useMemo(() => {
    return allAvailableRecipes.filter((r) => activeSavedIds.includes(r.id));
  }, [allAvailableRecipes, activeSavedIds]);

  // Filter authored recipes
  const myRecipes = useMemo(() => {
    if (!currentUserId) return [];
    const serverAuthored = allRecipes.filter((r) => r.authorId === currentUserId);
    const map = new Map<string, Recipe>();
    serverAuthored.forEach((r) => map.set(r.id, r));
    cloudAuthoredRecipes.forEach((r) => map.set(r.id, r));
    localMyRecipes.forEach((r) => map.set(r.id, r));
    return Array.from(map.values());
  }, [allRecipes, cloudAuthoredRecipes, localMyRecipes, currentUserId]);

  return (
    <div className="container-archive pt-8 sm:pt-14 pb-28 md:pb-16 space-y-6 sm:space-y-8">
      {/* Header editorial */}
      <header>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="min-w-0">
            <p className="archive-kicker flex items-center gap-2">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              {language === 'en' ? 'Chef Grimoire' : 'Kitab Koleksi Pribadi'}
            </p>
            <h1 className="type-h2 mt-2">{t('Koleksi & Resep Saya')}</h1>
            <p className="type-lede text-on-surface-variant mt-2 max-w-2xl">
              {t('Akses cepat resep masakan favorit Anda dan kelola resep yang telah Anda bagikan.')}
            </p>
          </div>

          <Link
            href="/resep/tambah"
            onClick={() => playClickSound()}
            className="btn-primary w-full sm:w-auto shrink-0 text-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" /> {t('Tulis Resep Baru')}
          </Link>
        </div>
        <div className="archive-rule mt-6" aria-hidden="true" />
      </header>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full sm:w-fit rounded-full bg-surface-container p-1.5" role="group" aria-label={language === 'en' ? 'Collection tabs' : 'Tab koleksi'}>
        <button
          onClick={() => {
            playClickSound();
            setActiveTab('saved');
          }}
          aria-pressed={activeTab === 'saved'}
          className={`pressable flex-1 sm:flex-initial flex items-center justify-center gap-1.5 sm:gap-2 min-h-11 px-3 sm:px-5 py-2.5 rounded-full text-[13px] sm:text-sm font-bold transition-[color,background-color,transform] duration-150 ease-out whitespace-nowrap shrink-0 ${
            activeTab === 'saved'
              ? 'bg-primary text-on-primary shadow-soft'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <Bookmark className="w-4 h-4" />
          <span>
            {t('Resep Disimpan')} ({savedRecipes.length})
          </span>
        </button>

        <button
          onClick={() => {
            playClickSound();
            setActiveTab('my-recipes');
          }}
          aria-pressed={activeTab === 'my-recipes'}
          className={`pressable flex-1 sm:flex-initial flex items-center justify-center gap-1.5 sm:gap-2 min-h-11 px-3 sm:px-5 py-2.5 rounded-full text-[13px] sm:text-sm font-bold transition-[color,background-color,transform] duration-150 ease-out whitespace-nowrap shrink-0 ${
            activeTab === 'my-recipes'
              ? 'bg-primary text-on-primary shadow-soft'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <ChefHat className="w-4 h-4" />
          <span>
            {t('Kreasi Resep Saya')} ({myRecipes.length})
          </span>
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'saved' ? (
        <div>
          {savedRecipes.length > 0 ? (
            <div
              key="saved"
              className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6"
            >
              {savedRecipes.map((recipe, idx) => (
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
                  <RecipeCard recipe={recipe} isSaved={true} />
                </motion.div>
              ))}
            </div>
          ) : (
            <Reveal variant="rise" className="card-archive border-dashed text-center px-6 py-14 sm:py-20 space-y-4">
              <div className="w-16 h-16 rounded-full bg-surface-container text-primary flex items-center justify-center mx-auto">
                <Bookmark className="w-8 h-8" />
              </div>
              <h3 className="type-h3">
                {t('Belum ada resep yang disimpan')}
              </h3>
              <p className="text-sm sm:text-base text-on-surface-variant max-w-md mx-auto leading-relaxed">
                {t('Jelajahi resep Nusantara dan klik tombol bookmark untuk menyimpannya di sini.')}
              </p>
              <Link
                href="/eksplorasi"
                onClick={() => playClickSound()}
                className="btn-primary text-sm"
              >
                {t('Jelajahi Resep Sekarang')} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Reveal>
          )}
        </div>
      ) : (
        <div>
          {!currentUserId ? (
            <div className="card-archive text-center px-6 py-14 sm:py-20 space-y-4">
              <div className="w-16 h-16 rounded-full bg-surface-container text-primary flex items-center justify-center mx-auto">
                <ChefHat className="w-8 h-8" />
              </div>
              <h3 className="type-h3">
                {language === 'en' ? 'Sign In to View Your Recipes' : 'Masuk untuk Melihat Resep Anda'}
              </h3>
              <p className="text-sm sm:text-base text-on-surface-variant max-w-md mx-auto leading-relaxed">
                {language === 'en'
                  ? 'Sign in with your Google account to start publishing and editing your own recipes.'
                  : 'Masuk dengan akun Google Anda untuk mulai mempublikasikan dan mengedit resep masakan Anda sendiri.'}
              </p>
              <button
                onClick={() => {
                  playClickSound();
                  signInWithGoogle();
                }}
                className="btn-primary text-sm"
              >
                {t('Masuk dengan Google')}
              </button>
            </div>
          ) : myRecipes.length > 0 ? (
            <div
              key="my-recipes"
              className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6"
            >
              {myRecipes.map((recipe, idx) => (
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
                    isSaved={activeSavedIds.includes(recipe.id)}
                    canEdit={true}
                  />
                </motion.div>
              ))}
            </div>
          ) : (
            <Reveal variant="rise" className="card-archive border-dashed text-center px-6 py-14 sm:py-20 space-y-4">
              <div className="w-16 h-16 rounded-full bg-surface-container text-primary flex items-center justify-center mx-auto">
                <ChefHat className="w-8 h-8" />
              </div>
              <h3 className="type-h3">
                {t('Belum ada resep buatan Anda')}
              </h3>
              <p className="text-sm sm:text-base text-on-surface-variant max-w-md mx-auto leading-relaxed">
                {t('Bagikan resep keluarga atau kreasi kuliner Nusantara Anda kepada komunitas.')}
              </p>
              <Link
                href="/resep/tambah"
                onClick={() => playClickSound()}
                className="btn-primary text-sm"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" /> {t('Tulis Resep Baru')}
              </Link>
            </Reveal>
          )}
        </div>
      )}
    </div>
  );
}
