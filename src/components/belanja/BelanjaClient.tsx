'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Plus,
  Trash2,
  CheckCircle2,
  ArrowRight,
  Store,
  Scroll,
} from 'lucide-react';
import { ShoppingItem } from '@/types';
import {
  getLocalShoppingItems,
  saveLocalShoppingItems,
  addShoppingItem,
  toggleCheckShoppingItem,
  deleteShoppingItem,
  clearCheckedShoppingItems,
} from '@/lib/utils/shopping-storage';
import { subscribeShoppingItems } from '@/lib/firebase/service';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { playClickSound, playChimeSound } from '@/lib/utils/sound-effects';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import Reveal from '@/components/motion/Reveal';

interface BelanjaClientProps {
  initialItems: ShoppingItem[];
}

export default function BelanjaClient({ initialItems }: BelanjaClientProps) {
  const { user } = useAuth();
  const toast = useToast();
  const { t, language } = useLanguage();
  const [items, setItems] = useState<ShoppingItem[]>(initialItems);
  const [customName, setCustomName] = useState('');
  const [customDetail, setCustomDetail] = useState('');
  const [viewMode, setViewMode] = useState<'recipe' | 'market'>('recipe');
  const reduceMotion = useReducedMotion();

  // Load from local storage and sync with Firestore
  useEffect(() => {
    const local = getLocalShoppingItems(user?.uid);
    if (local.length > 0) {
      setItems(local);
    }

    const handleShoppingUpdated = () => {
      setItems(getLocalShoppingItems(user?.uid));
    };

    window.addEventListener('shopping-list-updated', handleShoppingUpdated);

    let unsubscribeFirestore: (() => void) | null = null;
    if (user?.uid) {
      unsubscribeFirestore = subscribeShoppingItems(user.uid, (cloudItems) => {
        if (cloudItems && cloudItems.length > 0) {
          setItems(cloudItems);
          saveLocalShoppingItems(cloudItems, user.uid);
        }
      });
    }

    return () => {
      window.removeEventListener('shopping-list-updated', handleShoppingUpdated);
      if (unsubscribeFirestore) unsubscribeFirestore();
    };
  }, [user]);

  const handleToggleCheck = async (item: ShoppingItem) => {
    const nextChecked = !item.checked;
    if (nextChecked) playChimeSound();
    else playClickSound();

    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, checked: nextChecked } : i))
    );
    await toggleCheckShoppingItem(item.id, item.checked, user?.uid);
  };

  const handleDeleteItem = async (id: string) => {
    playClickSound();
    setItems((prev) => prev.filter((i) => i.id !== id));
    await deleteShoppingItem(id, user?.uid);
    toast.info(
      language === 'en'
        ? 'Item removed from shopping basket'
        : 'Bahan dihapus dari bakul belanja'
    );
  };

  const handleClearChecked = async () => {
    playClickSound();
    setItems((prev) => prev.filter((i) => !i.checked));
    await clearCheckedShoppingItems(user?.uid);
    toast.success(
      language === 'en'
        ? 'Purchased items cleared'
        : 'Bahan yang sudah dibeli berhasil dibersihkan'
    );
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    playClickSound();
    const newItem = await addShoppingItem(
      customName.trim(),
      customDetail.trim(),
      t('Catatan Pribadi'),
      user?.uid
    );

    setItems((prev) => [newItem, ...prev.filter((i) => i.id !== newItem.id)]);
    setCustomName('');
    setCustomDetail('');
    toast.success(
      language === 'en' ? `Added: ${newItem.name}` : `Ditambahkan: ${newItem.name}`
    );
  };

  // Group items by recipeTitle
  const recipeGroups = useMemo(() => {
    const map: Record<string, ShoppingItem[]> = {};
    items.forEach((item) => {
      const title = item.recipeTitle || t('Catatan Pribadi');
      if (!map[title]) map[title] = [];
      map[title].push(item);
    });
    return Object.entries(map).map(([title, list]) => {
      const total = list.length;
      const checked = list.filter((i) => i.checked).length;
      const isComplete = total > 0 && checked === total;
      return { title, list, total, checked, isComplete };
    });
  }, [items, t]);

  // Group items by Traditional Market Stalls (Lapak Pasar)
  const marketStallGroups = useMemo(() => {
    const stalls: Record<string, ShoppingItem[]> = {
      [language === 'en' ? '🌿 Herbs & Spices Stall' : '🌿 Lapak Rimpang & Bumbu']: [],
      [language === 'en' ? '🥬 Vegetables & Greens Stall' : '🥬 Lapak Sayur & Daun']: [],
      [language === 'en' ? '🥩 Meat & Seafood Stall' : '🥩 Lapak Daging & Hasil Laut']: [],
      [language === 'en' ? '🥥 Coconut & Pantry Essentials' : '🥥 Warung Sembako & Santan']: [],
    };

    const spiceKeywords = [
      'bawang', 'kunyit', 'jahe', 'lengkuas', 'laja', 'serai', 'daun salam',
      'daun jeruk', 'kemiri', 'ketumbar', 'merica', 'cabai', 'kluwek',
      'kencur', 'pala', 'cengkeh', 'terasi', 'asam', 'jinten', 'kapulaga',
    ];
    const vegKeywords = [
      'kangkung', 'bayam', 'kol', 'wortel', 'buncis', 'kacang', 'labu',
      'tauge', 'seledri', 'daun bawang', 'timun', 'tomat', 'nangka', 'petai',
      'terong', 'singkong', 'kentang',
    ];
    const meatKeywords = [
      'ayam', 'sapi', 'daging', 'ikan', 'udang', 'cumi', 'iga', 'buntut',
      'kambing', 'telur', 'bebek',
    ];

    items.forEach((item) => {
      const lower = item.name.toLowerCase();
      if (spiceKeywords.some((k) => lower.includes(k))) {
        stalls[language === 'en' ? '🌿 Herbs & Spices Stall' : '🌿 Lapak Rimpang & Bumbu'].push(item);
      } else if (vegKeywords.some((k) => lower.includes(k))) {
        stalls[language === 'en' ? '🥬 Vegetables & Greens Stall' : '🥬 Lapak Sayur & Daun'].push(item);
      } else if (meatKeywords.some((k) => lower.includes(k))) {
        stalls[language === 'en' ? '🥩 Meat & Seafood Stall' : '🥩 Lapak Daging & Hasil Laut'].push(item);
      } else {
        stalls[language === 'en' ? '🥥 Coconut & Pantry Essentials' : '🥥 Warung Sembako & Santan'].push(item);
      }
    });

    return Object.entries(stalls)
      .filter(([_, list]) => list.length > 0)
      .map(([title, list]) => {
        const total = list.length;
        const checked = list.filter((i) => i.checked).length;
        const isComplete = total > 0 && checked === total;
        return { title, list, total, checked, isComplete };
      });
  }, [items, language]);

  const activeGroups = viewMode === 'recipe' ? recipeGroups : marketStallGroups;
  const totalAllItems = items.length;
  const totalChecked = items.filter((i) => i.checked).length;
  const progressPercent =
    totalAllItems > 0 ? Math.round((totalChecked / totalAllItems) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto w-full min-w-0 px-4 sm:px-6 lg:px-8 pt-8 sm:pt-14 pb-28 md:pb-16 space-y-6 sm:space-y-8">
      {/* Header editorial */}
      <header>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="min-w-0">
            <p className="archive-kicker flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              {language === 'en' ? 'Shopping List' : 'Daftar Belanja'}
            </p>
            <h1 className="type-h2 mt-2">
              {language === 'en' ? 'Archipelago Market Basket' : 'Bakul Belanja Pasar'}
            </h1>
            <p className="type-lede text-on-surface-variant mt-2 max-w-2xl">
              {language === 'en'
                ? 'Organized checklist for your trip to traditional market stalls'
                : 'Daftar belanja taktis yang otomatis terkumpul dari gulungan resep Anda'}
            </p>
          </div>

          {totalChecked > 0 && (
            <button
              onClick={handleClearChecked}
              className="btn-secondary w-full sm:w-auto shrink-0 text-sm text-[#B83B2B] dark:text-[#F0937F]"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>
                {language === 'en'
                  ? `Clear (${totalChecked}) Bought`
                  : `Hapus (${totalChecked}) Terbeli`}
              </span>
            </button>
          )}
        </div>
        <div className="archive-rule mt-6" aria-hidden="true" />
      </header>

      {/* Progress & Stalls View Switch */}
      <div className="card-archive p-4 sm:p-6 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
          <span className="font-bold text-sm">
            {language === 'en' ? 'Basket Progress' : 'Kesiapan Belanja'}:{' '}
            <span className="font-mono text-primary">
              {totalChecked} / {totalAllItems} {language === 'en' ? 'Items' : 'Bahan'}
            </span>
          </span>
          <span className="font-display font-bold text-xl text-secondary">
            {progressPercent}%
          </span>
        </div>

        <div
          className="w-full h-3 rounded-full bg-surface-container overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={language === 'en' ? 'Basket progress' : 'Kesiapan belanja'}
        >
          <div
            className="h-full rounded-full bg-secondary transition-[width] duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* View Mode Toggle: Per Recipe vs Per Market Stall */}
        <div className="pt-3 flex items-center justify-between flex-wrap gap-2 border-t border-outline-variant">
          <span className="archive-kicker text-on-surface-variant">
            {language === 'en' ? 'Grouping Mode' : 'Mode Tampilan'}:
          </span>
          <div className="flex items-center gap-1.5 bg-surface-container p-1.5 rounded-full w-full sm:w-auto">
            <button
              onClick={() => {
                playClickSound();
                setViewMode('recipe');
              }}
              aria-pressed={viewMode === 'recipe'}
              className={`pressable flex-1 min-h-11 sm:flex-initial px-4 py-2 rounded-full text-sm font-bold transition-[color,background-color,transform] duration-150 ease-out flex items-center justify-center gap-1.5 ${
                viewMode === 'recipe'
                  ? 'bg-primary text-on-primary shadow-soft'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Scroll className="w-3.5 h-3.5" />
              <span>{language === 'en' ? 'By Recipe' : 'Per Gulungan'}</span>
            </button>
            <button
              onClick={() => {
                playClickSound();
                setViewMode('market');
              }}
              aria-pressed={viewMode === 'market'}
              className={`pressable flex-1 min-h-11 sm:flex-initial px-4 py-2 rounded-full text-sm font-bold transition-[color,background-color,transform] duration-150 ease-out flex items-center justify-center gap-1.5 ${
                viewMode === 'market'
                  ? 'bg-primary text-on-primary shadow-soft'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>{language === 'en' ? 'By Market Stall' : 'Lapak Pasar'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Add Custom Ingredient Form */}
      <form
        onSubmit={handleAddCustom}
        className="card-archive flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-3 sm:p-4"
      >
        <input
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder={
            language === 'en'
              ? 'Add extra item (e.g. eggs, frying oil)...'
              : 'Tambah bahan tambahan (misal: telur, minyak goreng)...'
          }
          aria-label={language === 'en' ? 'Item name' : 'Nama bahan'}
          className="input-archive flex-1 min-w-0 min-h-12 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
        />
        <input
          type="text"
          value={customDetail}
          onChange={(e) => setCustomDetail(e.target.value)}
          placeholder={
            language === 'en' ? 'Amount (e.g. 1 kg)' : 'Jumlah (misal: 1 kg)'
          }
          aria-label={language === 'en' ? 'Amount' : 'Jumlah'}
          className="input-archive sm:w-36 min-h-12 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
        />
        <button
          type="submit"
          disabled={!customName.trim()}
          className="btn-primary w-full sm:w-auto min-h-12 text-sm disabled:opacity-40 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t('Tambah')}</span>
        </button>
      </form>

      {/* Grouped Shopping Lists */}
      {totalAllItems > 0 ? (
        <div className="space-y-5 sm:space-y-6">
          {activeGroups.map((group, gIdx) => (
            <div
              key={gIdx}
              className="card-archive overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-3.5 bg-surface-container/60 border-b border-outline-variant flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className="font-display font-bold text-base sm:text-lg truncate">
                    {group.title}
                  </h3>
                  {group.isComplete && (
                    <span className="stamp-label text-secondary shrink-0">
                      ✓ {language === 'en' ? 'Complete' : 'Lengkap'}
                    </span>
                  )}
                </div>
                <span className="font-mono text-sm font-bold text-on-surface-variant shrink-0">
                  {group.checked}/{group.total}
                </span>
              </div>

              <div className="px-2 sm:px-3 py-1.5 divide-y divide-outline-variant/60">
                <AnimatePresence initial={false}>
                {group.list.map((item) => (
                  <motion.div
                    key={item.id}
                    layout={!reduceMotion}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.15, ease: 'easeOut' } }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    onClick={() => handleToggleCheck(item)}
                    className="min-h-14 py-1.5 px-1.5 flex items-center justify-between gap-1 hover:bg-surface-container/50 rounded-xl transition-colors duration-150 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        aria-pressed={item.checked}
                        aria-label={
                          item.checked
                            ? language === 'en'
                              ? `Mark ${item.name} as not bought`
                              : `Tandai ${item.name} belum dibeli`
                            : language === 'en'
                              ? `Mark ${item.name} as bought`
                              : `Tandai ${item.name} sudah dibeli`
                        }
                        className="w-11 h-11 grid place-items-center shrink-0 rounded-full"
                      >
                        <motion.span
                          aria-hidden="true"
                          className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-[color,background-color,border-color] duration-150 ease-out ${
                            item.checked
                              ? 'bg-secondary border-secondary text-on-secondary'
                              : 'bg-surface-container-lowest border-outline text-transparent'
                          }`}
                          initial={false}
                          animate={
                            reduceMotion
                              ? { scale: 1 }
                              : { scale: item.checked ? [1, 1.28, 1] : 1 }
                          }
                          transition={{ duration: 0.22, ease: 'easeOut' }}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </motion.span>
                      </button>

                      <div className="min-w-0 flex-1">
                        <span
                          className={`text-sm sm:text-base font-semibold block truncate transition-opacity duration-200 ease-out ${
                            item.checked
                              ? 'line-through decoration-2 decoration-secondary text-on-surface-variant opacity-70'
                              : ''
                          }`}
                        >
                          {item.name}
                        </span>
                        {item.detail && (
                          <span className={`text-xs font-mono block truncate transition-opacity duration-200 ease-out ${item.checked ? 'text-on-surface-variant line-through opacity-70' : 'text-primary'}`}>
                            {item.detail}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteItem(item.id);
                      }}
                      className="pressable w-11 h-11 grid place-items-center rounded-full text-on-surface-variant hover:text-[#B83B2B] dark:hover:text-[#F0937F] transition-[color,transform] duration-150 ease-out shrink-0"
                      title={language === 'en' ? 'Delete' : 'Hapus'}
                      aria-label={language === 'en' ? `Delete ${item.name}` : `Hapus ${item.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </motion.div>
                ))}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Reveal variant="rise" className="card-archive border-dashed text-center px-6 py-14 sm:py-20 space-y-4">
          <div className="w-16 h-16 rounded-full bg-surface-container text-primary flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" aria-hidden="true" />
          </div>
          <h3 className="type-h3">
            {language === 'en' ? 'Market basket is empty' : 'Bakul belanja Anda masih kosong'}
          </h3>
          <p className="text-sm sm:text-base text-on-surface-variant max-w-md mx-auto leading-relaxed">
            {language === 'en'
              ? 'Add ingredients from recipe scroll details to build your traditional market list.'
              : 'Buka lembar resep apa pun dan klik "Masukkan Semua ke Daftar Belanja" untuk mencatat bahan masakan.'}
          </p>
          <Link
            href="/eksplorasi"
            onClick={() => playClickSound()}
            className="btn-primary text-sm"
          >
            <span>{language === 'en' ? 'Explore Recipe Scrolls' : 'Jelajahi Gulungan Resep'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </Reveal>
      )}
    </div>
  );
}
