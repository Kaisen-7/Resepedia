'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  User,
  Bookmark,
  ShoppingBag,
  ChefHat,
  Moon,
  Sun,
  LogOut,
  Settings,
  Plus,
  Edit3,
  Award,
  Volume2,
  VolumeX,
  Flame,
  CheckCircle2,
  Lock,
  Star,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage, Language } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import { getShoppingCount, saveLocalShoppingItems } from '@/lib/utils/shopping-storage';
import { getMyLocalRecipesCount } from '@/lib/utils/recipe-storage';
import { subscribeShoppingItems } from '@/lib/firebase/service';
import { db } from '@/lib/firebase/client';
import {
  collection,
  collectionGroup,
  query,
  where,
  limit,
  getDocs,
  doc,
  updateDoc,
} from 'firebase/firestore';
import { getLocalMastery, UserMastery } from '@/lib/utils/mastery-storage';
import {
  isSoundEnabled,
  setSoundEnabled,
  getSoundVolume,
  setSoundVolume,
  playClickSound,
  playStampSound,
} from '@/lib/utils/sound-effects';

interface ProfilClientProps {
  savedCount: number;
  shoppingCount: number;
  myRecipesCount: number;
}

export default function ProfilClient({
  savedCount,
  shoppingCount,
  myRecipesCount,
}: ProfilClientProps) {
  const { user, signInWithGoogle, logout, savedRecipeIds, userData } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const toast = useToast();

  const [darkMode, setDarkMode] = useState(false);
  // Suara mati secara bawaan; nilai awal mengikuti itu agar pengunjung
  // baru tidak melihat toggle menyala sesaat sebelum sinkronisasi.
  const [soundActive, setSoundActive] = useState(false);
  const [soundVolume, setSoundVolumeState] = useState(0.7);
  const [selectedDiet, setSelectedDiet] = useState('None');
  const [localShoppingCount, setLocalShoppingCount] = useState(shoppingCount);
  const [localMyRecipesCount, setLocalMyRecipesCount] = useState(myRecipesCount);
  const [mastery, setMastery] = useState<UserMastery | null>(null);
  // Jumlah rating yang pernah diberikan pengguna (dari komentar ber-rating
  // miliknya). null = belum diketahui/gagal dimuat -> lencana Penilai
  // tidak ditampilkan, bukan dikarang.
  const [myRatingCount, setMyRatingCount] = useState<number | null>(null);

  useEffect(() => {
    if (!user?.uid) {
      setMyRatingCount(null);
      return;
    }
    let cancelled = false;
    const ratingsQuery = query(
      collectionGroup(db, 'comments'),
      where('authorId', '==', user.uid),
      limit(100)
    );
    getDocs(ratingsQuery)
      .then((snapshot) => {
        if (cancelled) return;
        const count = snapshot.docs.filter((d) => {
          const rating = d.data().rating;
          return typeof rating === 'number' && rating > 0;
        }).length;
        setMyRatingCount(count);
      })
      .catch(() => {
        // Mis. index collection-group authorId belum ter-deploy:
        // sembunyikan lencana Penilai saja, lencana lain tetap tampil.
        if (!cancelled) setMyRatingCount(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  // Sync counters, mastery, and user preferences
  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setDarkMode(isDark);
    setSoundActive(isSoundEnabled());
    setSoundVolumeState(getSoundVolume());
    setMastery(getLocalMastery(user?.uid, language));

    const saved = localStorage.getItem('culinary_prefs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.selectedDiet) setSelectedDiet(parsed.selectedDiet);
      } catch {}
    } else if (userData?.preferences?.dietary) {
      setSelectedDiet(userData.preferences.dietary);
    }

    const initialShopping = getShoppingCount(user?.uid);
    setLocalShoppingCount(initialShopping > 0 ? initialShopping : shoppingCount);

    const localMy = getMyLocalRecipesCount(user?.uid);
    setLocalMyRecipesCount(Math.max(localMy, myRecipesCount));

    const handleShoppingUpdated = () => {
      setLocalShoppingCount(getShoppingCount(user?.uid));
    };

    const handleMyRecipesUpdated = () => {
      setLocalMyRecipesCount(Math.max(getMyLocalRecipesCount(user?.uid), myRecipesCount));
    };

    const handleMasteryUpdated = () => {
      setMastery(getLocalMastery(user?.uid, language));
    };

    window.addEventListener('shopping-list-updated', handleShoppingUpdated);
    window.addEventListener('my-recipes-updated', handleMyRecipesUpdated);
    window.addEventListener('mastery-updated', handleMasteryUpdated);

    let unsubscribeShopping: (() => void) | null = null;
    if (user?.uid) {
      unsubscribeShopping = subscribeShoppingItems(user.uid, (cloudItems) => {
        setLocalShoppingCount(cloudItems.length);
        saveLocalShoppingItems(cloudItems, user.uid);
      });

      const recipesQuery = query(
        collection(db, 'recipes'),
        where('authorId', '==', user.uid)
      );
      getDocs(recipesQuery)
        .then((snapshot) => {
          const cloudCount = snapshot.docs.length;
          const currentLocal = getMyLocalRecipesCount(user.uid);
          setLocalMyRecipesCount(Math.max(cloudCount, currentLocal));
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('shopping-list-updated', handleShoppingUpdated);
      window.removeEventListener('my-recipes-updated', handleMyRecipesUpdated);
      window.removeEventListener('mastery-updated', handleMasteryUpdated);
      if (unsubscribeShopping) unsubscribeShopping();
    };
  }, [user, userData, shoppingCount, myRecipesCount, language]);

  // Sinkron bila suara diubah dari navbar/footer.
  useEffect(() => {
    const handleSoundPrefChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ enabled?: unknown; volume?: unknown }>).detail;
      setSoundActive(
        typeof detail?.enabled === 'boolean' ? detail.enabled : isSoundEnabled()
      );
      setSoundVolumeState(
        typeof detail?.volume === 'number' ? detail.volume : getSoundVolume()
      );
    };
    window.addEventListener('sound-pref-changed', handleSoundPrefChanged);
    return () =>
      window.removeEventListener('sound-pref-changed', handleSoundPrefChanged);
  }, []);

  const handleToggleDark = () => {
    playClickSound();
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    const saved = localStorage.getItem('culinary_prefs');
    const parsed = saved ? JSON.parse(saved) : {};
    parsed.darkMode = next;
    localStorage.setItem('culinary_prefs', JSON.stringify(parsed));

    if (user?.uid) {
      try {
        updateDoc(doc(db, 'users', user.uid), { 'preferences.darkMode': next }).catch(() => {});
      } catch {}
    }

    toast.info(
      next
        ? language === 'en'
          ? 'Dark Mode Enabled'
          : 'Mode Gelap Aktif'
        : language === 'en'
        ? 'Light Mode Enabled'
        : 'Mode Terang Aktif'
    );
  };

  const handleToggleSound = () => {
    const next = !soundActive;
    setSoundActive(next);
    setSoundEnabled(next);
    if (next) playClickSound();
    toast.info(
      next
        ? language === 'en'
          ? 'Procedural Sound Effects Enabled'
          : 'Efek Suara Taktil Aktif'
        : language === 'en'
        ? 'Procedural Sound Effects Muted'
        : 'Efek Suara Taktil Dibisukan'
    );
  };

  const handleSoundVolumeChange = (percent: number) => {
    const next = Math.min(1, Math.max(0, percent / 100));
    setSoundVolumeState(next);
    setSoundVolume(next);
  };

  const handleLanguageChange = (newLang: Language) => {
    if (newLang === language) return;
    playClickSound();
    setLanguage(newLang);
    toast.success(
      newLang === 'en'
        ? 'Language switched to English'
        : 'Bahasa antarmuka diubah ke Bahasa Indonesia'
    );
  };

  const handleDietChange = (diet: string) => {
    playClickSound();
    setSelectedDiet(diet);
    const saved = localStorage.getItem('culinary_prefs');
    const parsed = saved ? JSON.parse(saved) : {};
    parsed.selectedDiet = diet;
    localStorage.setItem('culinary_prefs', JSON.stringify(parsed));

    if (user?.uid) {
      try {
        updateDoc(doc(db, 'users', user.uid), { 'preferences.dietary': diet }).catch(() => {});
      } catch {}
    }

    toast.success(
      language === 'en'
        ? `Dietary preference set to: ${diet}`
        : `Preferensi diet diatur ke: ${diet}`
    );
  };

  const dietOptions = ['None', 'Halal', 'Vegetarian', 'Vegan', 'Gluten Free'];
  const displayedSavedCount = savedRecipeIds ? savedRecipeIds.length : savedCount;

  // Lencana profil (Paket 4) — hanya dari data nyata yang memang tersedia:
  // resep tersimpan, resep dibuat, resep dikuasai (mastery), isi daftar
  // belanja, XP, dan (bila berhasil dimuat) rating yang pernah diberikan.
  const en = language === 'en';
  const badges = [
    {
      id: 'kolektor',
      icon: Bookmark,
      color: '#A64422',
      name: en ? 'Collector' : 'Kolektor',
      requirement: en ? 'Save 5 recipes to your collection' : 'Simpan 5 resep ke koleksi',
      current: displayedSavedCount,
      target: 5,
    },
    {
      id: 'koki-komunitas',
      icon: ChefHat,
      color: '#D99B26',
      name: en ? 'Community Chef' : 'Koki Komunitas',
      requirement: en ? 'Publish 1 recipe of your own' : 'Terbitkan 1 resep buatanmu',
      current: localMyRecipesCount,
      target: 1,
    },
    {
      id: 'penjelajah-perapian',
      icon: Flame,
      color: '#B83B2B',
      name: en ? 'Hearth Explorer' : 'Penjelajah Perapian',
      requirement: en ? 'Master 3 recipes in Hearth Mode' : 'Kuasai 3 resep di Mode Perapian',
      current: mastery?.cookedRecipeIds.length || 0,
      target: 3,
    },
    {
      id: 'pemburu-bahan',
      icon: ShoppingBag,
      color: '#4A7C59',
      name: en ? 'Ingredient Hunter' : 'Pemburu Bahan',
      requirement: en ? 'Have 10 items on your shopping list' : 'Punya 10 bahan di daftar belanja',
      current: localShoppingCount,
      target: 10,
    },
    {
      id: 'veteran-dapur',
      icon: Award,
      color: '#9E6E12',
      name: en ? 'Kitchen Veteran' : 'Veteran Dapur',
      requirement: en ? 'Earn 200 cooking XP' : 'Kumpulkan 200 XP memasak',
      current: mastery?.xp || 0,
      target: 200,
    },
    ...(myRatingCount !== null
      ? [
          {
            id: 'penilai',
            icon: Star,
            color: '#A64422',
            name: en ? 'Taste Judge' : 'Penilai',
            requirement: en ? 'Rate 5 recipes with stars' : 'Beri rating bintang ke 5 resep',
            current: myRatingCount,
            target: 5,
          },
        ]
      : []),
  ];

  return (
    <div className="max-w-4xl mx-auto w-full min-w-0 px-4 sm:px-6 lg:px-8 pt-8 sm:pt-14 pb-28 md:pb-16 space-y-6 sm:space-y-8">
      {/* Header editorial */}
      <header>
        <p className="archive-kicker">{en ? 'Chef Profile' : 'Profil Koki'}</p>
        <h1 className="type-h2 mt-2">{en ? 'My Profile' : 'Profil Saya'}</h1>
        <p className="type-lede text-on-surface-variant mt-2 max-w-2xl">
          {en
            ? 'Your collection, badges, and kitchen preferences in one archive page.'
            : 'Koleksi, lencana, dan preferensi dapur Anda dalam satu halaman arsip.'}
        </p>
        <div className="archive-rule mt-6" aria-hidden="true" />
      </header>

      {/* Profile Header & Guild License Card */}
      <div className="card-archive p-5 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5 sm:gap-6 text-center sm:text-left">
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt="Avatar"
              width={80}
              height={80}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-outline-variant shadow-soft"
            />
          ) : (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-surface-container text-primary flex items-center justify-center shadow-soft">
              <User className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <h2 className="type-h3">
                {user?.displayName || t('Pengguna Tamu')}
              </h2>
              {user && (
                <span className="stamp-label text-secondary">
                  {language === 'en' ? 'Verified Chef' : 'Terverifikasi'}
                </span>
              )}
            </div>
            <p className="text-sm text-on-surface-variant break-all">
              {user?.email || (language === 'en' ? 'Guest Adventurer Account' : 'Akun Tamu Petualang')}
            </p>

            {/* Chef Guild Rank Badge */}
            {mastery && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container border border-accent/60 text-xs font-bold text-accent">
                <Award className="w-3.5 h-3.5" />
                <span>
                  Lv. {mastery.level} — {mastery.title}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="w-full sm:w-auto">
          {user ? (
            <button
              onClick={() => {
                playClickSound();
                logout();
              }}
              className="btn-secondary w-full sm:w-auto text-sm text-[#B83B2B] dark:text-[#F0937F]"
            >
              <LogOut className="w-4 h-4" /> {t('Keluar')}
            </button>
          ) : (
            <button
              onClick={() => {
                playClickSound();
                signInWithGoogle();
              }}
              className="btn-primary w-full sm:w-auto min-h-12 text-sm"
            >
              {t('Masuk dengan Google')}
            </button>
          )}
        </div>
      </div>

      {/* Chef Mastery & Experience Card */}
      {mastery && (
        <div className="card-archive p-4 sm:p-6 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-accent-light dark:bg-surface-container text-accent flex items-center justify-center font-black shrink-0" aria-hidden="true">
                ★
              </div>
              <div>
                <h3 className="font-display font-bold text-base sm:text-lg">
                  {language === 'en' ? 'Culinary Grimoire & Mastery' : 'Buku Kemahiran Koki Nusantara'}
                </h3>
                <p className="text-sm text-on-surface-variant">
                  {language === 'en'
                    ? 'Earn XP by finishing recipes in Hearth Mode'
                    : 'Kumpulkan XP dengan menyelesaikan masakan di Mode Perapian'}
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="font-display font-bold text-xl text-primary">
                {mastery.xp} XP
              </span>
              <span className="text-xs text-on-surface-variant block">
                {language === 'en'
                  ? `Next Level at ${mastery.nextLevelXp} XP`
                  : `Level Berikutnya: ${mastery.nextLevelXp} XP`}
              </span>
            </div>
          </div>

          {/* XP Progress Bar */}
          <div
            className="w-full h-3 rounded-full bg-surface-container overflow-hidden"
            role="progressbar"
            aria-valuenow={mastery.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={language === 'en' ? 'Cooking XP progress' : 'Progres XP memasak'}
          >
            <div
              className="h-full rounded-full bg-linear-to-r from-accent to-primary transition-[width] duration-300"
              style={{ width: `${mastery.progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Stats Summary Counters (4 RPG Counters) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
        <Link
          href="/koleksi"
          onClick={() => playClickSound()}
          className="card-archive-interactive p-4 sm:p-5 text-center min-h-11"
        >
          <div className="w-10 h-10 rounded-full bg-primary-fixed text-primary flex items-center justify-center mx-auto mb-2">
            <Bookmark className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-2xl sm:text-3xl block leading-none">
            {displayedSavedCount}
          </span>
          <span className="archive-kicker text-on-surface-variant block mt-1.5">
            {t('Resep Disimpan')}
          </span>
        </Link>

        <Link
          href="/belanja"
          onClick={() => playClickSound()}
          className="card-archive-interactive p-4 sm:p-5 text-center min-h-11"
        >
          <div className="w-10 h-10 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center mx-auto mb-2">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-2xl sm:text-3xl block leading-none">
            {localShoppingCount}
          </span>
          <span className="archive-kicker text-on-surface-variant block mt-1.5">
            {t('Bahan Belanja')}
          </span>
        </Link>

        <Link
          href="/koleksi"
          onClick={() => playClickSound()}
          className="card-archive-interactive p-4 sm:p-5 text-center min-h-11"
        >
          <div className="w-10 h-10 rounded-full bg-accent-light dark:bg-surface-container text-accent flex items-center justify-center mx-auto mb-2">
            <ChefHat className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-2xl sm:text-3xl block leading-none">
            {localMyRecipesCount}
          </span>
          <span className="archive-kicker text-on-surface-variant block mt-1.5">
            {t('Resep Saya')}
          </span>
        </Link>

        <div className="card-archive p-4 sm:p-5 text-center">
          <div className="w-10 h-10 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-2xl sm:text-3xl block leading-none">
            {mastery?.cookedRecipeIds.length || 0}
          </span>
          <span className="archive-kicker text-on-surface-variant block mt-1.5">
            {language === 'en' ? 'Quests Mastered' : 'Dikuasai'}
          </span>
        </div>
      </div>

      {/* Lencana Profil (Paket 4) */}
      <section
        aria-label={en ? 'Profile badges' : 'Lencana profil'}
        className="card-archive p-4 sm:p-7 space-y-5"
      >
        <div>
          <p className="archive-kicker">{en ? 'Achievements' : 'Pencapaian'}</p>
          <h3 className="type-h3 mt-1.5 flex items-center gap-2">
            <Award className="w-5 h-5 text-accent" aria-hidden="true" />
            {en ? 'Chef Badges' : 'Lencana Koki'}
          </h3>
          <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
            {en
              ? 'Earned from your real activity: saved recipes, your own recipes, mastered quests, shopping list, and XP.'
              : 'Didapat dari aktivitas nyatamu: resep tersimpan, resep buatanmu, quest yang dikuasai, daftar belanja, dan XP.'}
          </p>
        </div>

        {!user && (
          <div className="flex flex-col min-[420px]:flex-row min-[420px]:items-center gap-3 rounded-xl bg-surface-container border border-accent/50 px-4 py-3">
            <p className="text-sm font-semibold flex-1">
              {en
                ? 'Sign in so your badges and progress are saved to your account.'
                : 'Masuk agar lencana dan progresmu tersimpan di akunmu.'}
            </p>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                signInWithGoogle();
              }}
              className="btn-primary text-sm shrink-0"
            >
              {t('Masuk dengan Google')}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {badges.map((badge) => {
            const achieved = badge.current >= badge.target;
            const Icon = badge.icon;
            const progressPercent = Math.min(
              100,
              Math.round((badge.current / badge.target) * 100)
            );
            return (
              <div
                key={badge.id}
                className={`rounded-2xl border p-4 space-y-3 ${
                  achieved
                    ? 'bg-surface-container-low shadow-soft'
                    : 'bg-surface-container/50'
                }`}
                style={{ borderColor: achieved ? badge.color : undefined }}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-white"
                    style={{
                      backgroundColor: achieved ? badge.color : '#8C6239',
                      filter: achieved ? undefined : 'grayscale(0.85)',
                      opacity: achieved ? undefined : 0.65,
                    }}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="min-w-0">
                    <span className={`flex items-center gap-1.5 font-bold text-sm ${achieved ? '' : 'text-on-surface-variant'}`}>
                      <span className="truncate">{badge.name}</span>
                      {!achieved && <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                      {achieved && (
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-secondary" aria-hidden="true" />
                      )}
                    </span>
                    <span className="block text-xs text-on-surface-variant leading-relaxed">
                      {badge.requirement}
                    </span>
                    <span
                      className={`archive-kicker block mt-1 ${achieved ? '' : 'text-on-surface-variant'}`}
                      style={{ color: achieved ? badge.color : undefined }}
                    >
                      {achieved
                        ? en
                          ? 'Earned'
                          : 'Tercapai'
                        : en
                          ? 'Locked'
                          : 'Terkunci'}
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="flex-1 h-2.5 rounded-full bg-surface-container overflow-hidden"
                    role="progressbar"
                    aria-valuenow={Math.min(badge.current, badge.target)}
                    aria-valuemin={0}
                    aria-valuemax={badge.target}
                    aria-label={badge.name}
                  >
                    <div
                      className="h-full rounded-full transition-[width] duration-300"
                      style={{
                        width: `${progressPercent}%`,
                        backgroundColor: achieved ? badge.color : '#8C6239',
                      }}
                    />
                  </div>
                  <span className="font-mono font-bold text-xs text-on-surface-variant shrink-0">
                    {Math.min(badge.current, badge.target)}/{badge.target}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Action: Recipe Management */}
      <div className="card-archive p-4 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="type-h3 flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-primary" aria-hidden="true" /> {t('Kelola Resep Masakan Anda')}
            </h3>
            <p className="text-sm text-on-surface-variant mt-1">
              {t('Tulis resep baru atau perbarui resep masakan yang telah Anda publikasikan.')}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <Link
              href="/resep/tambah"
              onClick={() => playClickSound()}
              className="btn-primary text-sm"
            >
              <Plus className="w-4 h-4" /> {t('Tulis Resep')}
            </Link>
            <Link
              href="/koleksi"
              onClick={() => playClickSound()}
              className="btn-secondary text-sm"
            >
              <Edit3 className="w-4 h-4" /> {t('Buka Koleksi Saya')}
            </Link>
          </div>
        </div>
      </div>

      {/* Preferences Section */}
      <div className="card-archive p-4 sm:p-7 space-y-6">
        <div className="pb-4 border-b border-outline-variant">
          <p className="archive-kicker">{en ? 'Preferences' : 'Preferensi'}</p>
          <h3 className="type-h3 mt-1.5 flex items-center gap-2">
            <Settings className="w-5 h-5 text-primary" aria-hidden="true" /> {t('Pengaturan & Preferensi')}
          </h3>
        </div>

        {/* Dark Mode Switch */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="font-bold text-sm sm:text-base block">
              {t('Tampilan Gelap (Dark Mode)')}
            </span>
            <span className="text-sm text-on-surface-variant leading-relaxed">
              {t('Menyesuaikan pencahayaan layar agar nyaman saat memasak di dapur')}
            </span>
          </div>
          <button
            onClick={handleToggleDark}
            className={`w-16 h-11 rounded-full p-1.5 flex items-center transition-colors shrink-0 border border-outline-variant ${
              darkMode ? 'bg-primary' : 'bg-surface-container'
            }`}
            aria-pressed={darkMode}
            aria-label="Toggle Dark Mode"
          >
            <div
              className={`w-6 h-6 rounded-full bg-white shadow-md transform transition-transform ${
                darkMode ? 'translate-x-7' : 'translate-x-0'
              } flex items-center justify-center`}
            >
              {darkMode ? (
                <Moon className="w-3.5 h-3.5 text-primary" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-accent" />
              )}
            </div>
          </button>
        </div>

        {/* Pengaturan Suara — terjangkau di HP, mati secara bawaan */}
        <div className="space-y-4 pt-5 border-t border-outline-variant">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="archive-kicker block">
                {language === 'en' ? 'Sound Settings' : 'Pengaturan Suara'}
              </span>
              <span className="font-bold text-sm sm:text-base block mt-1">
                {language === 'en' ? 'Procedural Sound Effects' : 'Efek Suara Taktil (Web Audio SFX)'}
              </span>
              <span className="text-sm text-on-surface-variant leading-relaxed">
                {language === 'en'
                  ? 'Off by default. Woodblock taps, page turns, and soft chimes without external audio downloads.'
                  : 'Mati secara bawaan. Ketukan kayu lembut, gesekan perkamen, dan lonceng pelan tanpa unduhan audio.'}
              </span>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] block mt-1.5 text-on-surface-variant">
                {soundActive
                  ? language === 'en'
                    ? 'Sound: On'
                    : 'Suara: Aktif'
                  : language === 'en'
                    ? 'Sound: Off'
                    : 'Suara: Mati'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleToggleSound}
              className={`w-16 h-11 rounded-full p-1.5 flex items-center shrink-0 border border-outline-variant transition active:scale-95 motion-reduce:active:scale-100 ${
                soundActive ? 'bg-secondary' : 'bg-surface-container'
              }`}
              aria-pressed={soundActive}
              aria-label={
                language === 'en'
                  ? soundActive
                    ? 'Turn sound effects off'
                    : 'Turn sound effects on'
                  : soundActive
                    ? 'Matikan efek suara'
                    : 'Nyalakan efek suara'
              }
            >
              <div
                className={`w-6 h-6 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                  soundActive ? 'translate-x-7' : 'translate-x-0'
                } flex items-center justify-center`}
              >
                {soundActive ? (
                  <Volume2 className="w-3.5 h-3.5 text-secondary" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-on-surface-variant" />
                )}
              </div>
            </button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-5">
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-3">
                <label
                  htmlFor="sound-volume"
                  className="font-bold text-sm"
                >
                  {language === 'en' ? 'Sound volume' : 'Volume suara'}
                </label>
                <span className="font-mono text-xs font-bold text-on-surface-variant">
                  {Math.round(soundVolume * 100)}%
                </span>
              </div>
              <input
                id="sound-volume"
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(soundVolume * 100)}
                disabled={!soundActive}
                onChange={(event) =>
                  handleSoundVolumeChange(Number(event.target.value))
                }
                aria-label={language === 'en' ? 'Sound volume' : 'Volume suara'}
                className="w-full min-h-11 accent-secondary disabled:opacity-40 disabled:cursor-not-allowed"
              />
            </div>
            <button
              type="button"
              disabled={!soundActive}
              onClick={() => playStampSound()}
              className="btn-secondary min-h-11 shrink-0 text-sm transition active:scale-95 motion-reduce:active:scale-100 disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label={
                language === 'en'
                  ? 'Try the stamp sound'
                  : 'Coba suara stempel'
              }
            >
              {soundActive ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
              {language === 'en' ? 'Try sound' : 'Coba suara'}
            </button>
          </div>
          {!soundActive && (
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {language === 'en'
                ? 'Turn sound on first, then use “Try sound” to hear the stamp.'
                : 'Nyalakan suara dulu, lalu gunakan “Coba suara” untuk mendengar stempelnya.'}
            </p>
          )}
        </div>

        {/* Language Selection */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-5 border-t border-outline-variant">
          <div>
            <span className="font-bold text-sm sm:text-base block">
              {t('Bahasa Antarmuka')}
            </span>
            <span className="text-sm text-on-surface-variant leading-relaxed">
              {t('Pilih bahasa yang digunakan di aplikasi')}
            </span>
          </div>
          <div className="flex items-center justify-center gap-1.5 bg-surface-container p-1.5 rounded-full w-full sm:w-auto">
            <button
              onClick={() => handleLanguageChange('id')}
              aria-pressed={language === 'id'}
              className={`flex-1 min-h-11 sm:flex-initial px-4 py-2 rounded-full text-sm font-bold transition text-center active:scale-95 motion-reduce:active:scale-100 ${
                language === 'id'
                  ? 'bg-primary text-on-primary shadow-soft'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              ID (Indonesia)
            </button>
            <button
              onClick={() => handleLanguageChange('en')}
              aria-pressed={language === 'en'}
              className={`flex-1 min-h-11 sm:flex-initial px-4 py-2 rounded-full text-sm font-bold transition text-center active:scale-95 motion-reduce:active:scale-100 ${
                language === 'en'
                  ? 'bg-primary text-on-primary shadow-soft'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              EN (English)
            </button>
          </div>
        </div>

        {/* Dietary Preferences Chips */}
        <div className="space-y-3 pt-5 border-t border-outline-variant">
          <div>
            <span className="font-bold text-sm sm:text-base block">
              {t('Preferensi Diet & Pantangan')}
            </span>
            <span className="text-sm text-on-surface-variant leading-relaxed">
              {t('Resepedia akan memprioritaskan resep yang sesuai dengan gaya makan Anda')}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {dietOptions.map((opt) => (
              <button
                key={opt}
                onClick={() => handleDietChange(opt)}
                aria-pressed={selectedDiet === opt}
                className={`min-h-11 px-4 py-2 rounded-full text-sm font-bold transition border active:scale-95 motion-reduce:active:scale-100 ${
                  selectedDiet === opt
                    ? 'bg-secondary text-on-secondary border-secondary shadow-soft'
                    : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:border-outline hover:text-on-surface'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
