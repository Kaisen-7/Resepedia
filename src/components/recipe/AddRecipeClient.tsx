'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChefHat,
  Flame,
  Plus,
  Trash2,
  Upload,
  ChevronLeft,
  Youtube,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { Recipe } from '@/types';
import { createRecipeAction } from '@/actions/recipe.actions';
import { saveMyLocalRecipe } from '@/lib/utils/recipe-storage';
import { extractYouTubeVideoId } from '@/lib/utils/youtube';
import { uploadRecipeImage } from '@/lib/firebase/service';
import {
  CHEF_RASA_DRAFT_KEY,
  splitIngredientLine,
} from '@/lib/chef-rasa-recipe';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { playClickSound, playStampSound, playErrorSound } from '@/lib/utils/sound-effects';
import { motion, useReducedMotion } from 'motion/react';

export default function AddRecipeClient() {
  const router = useRouter();
  const { user, loading: authLoading, signInWithGoogle } = useAuth();
  const toast = useToast();
  const { t, language } = useLanguage();
  const reduceMotion = useReducedMotion();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [prepTime, setPrepTime] = useState('15 Mnt');
  const [cookTime, setCookTime] = useState('30 Mnt');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [category, setCategory] = useState<'Appetizer' | 'Main Course' | 'Dessert' | 'Drink'>('Main Course');
  const [region, setRegion] = useState('Jawa');
  const [servings, setServings] = useState('4 Porsi');
  const [calories, setCalories] = useState('350 kcal');
  const [spicy, setSpicy] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Pesan error/sukses inline di dekat tombol simpan (selain toast),
  // agar jelas terlihat terutama di layar kecil.
  const [formMessage, setFormMessage] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  const [ingredients, setIngredients] = useState([
    { name: '', detail: '', role: '' },
    { name: '', detail: '', role: '' },
    { name: '', detail: '', role: '' },
  ]);

  const [instructions, setInstructions] = useState([
    { title: 'Persiapan Bahan', text: '' },
    { title: 'Menumis Bumbu', text: '' },
    { title: 'Memasak hingga Matang', text: '' },
  ]);

  // Draf dari Chef Rasa (tombol "Jadikan draf resep" di drawer chat):
  // dibaca sekali untuk mengisi awal form, lalu dihapus dari
  // sessionStorage agar tidak mengisi ulang. Ditunda sampai pengguna
  // terkonfirmasi masuk, supaya draf tidak hilang di layar masuk dan
  // tetap terisi setelah login. Tanpa draf, form seperti semula.
  const draftConsumedRef = useRef(false);
  useEffect(() => {
    if (authLoading || !user || draftConsumedRef.current) return;
    draftConsumedRef.current = true;
    let raw: string | null = null;
    try {
      raw = window.sessionStorage.getItem(CHEF_RASA_DRAFT_KEY);
      if (raw) window.sessionStorage.removeItem(CHEF_RASA_DRAFT_KEY);
    } catch {
      return;
    }
    if (!raw) return;
    try {
      const draft = JSON.parse(raw) as {
        title?: unknown;
        description?: unknown;
        ingredients?: unknown;
        instructions?: unknown;
      };
      if (typeof draft.title === 'string' && draft.title.trim()) {
        setTitle(draft.title.trim());
      }
      if (typeof draft.description === 'string' && draft.description.trim()) {
        setDescription(draft.description.trim());
      }
      if (Array.isArray(draft.ingredients)) {
        const draftIngredients = draft.ingredients
          .filter(
            (line): line is string =>
              typeof line === 'string' && line.trim().length > 0
          )
          .map((line) => ({ ...splitIngredientLine(line), role: '' }));
        if (draftIngredients.length > 0) setIngredients(draftIngredients);
      }
      if (Array.isArray(draft.instructions)) {
        const draftInstructions = draft.instructions
          .filter(
            (line): line is string =>
              typeof line === 'string' && line.trim().length > 0
          )
          .map((text, index) => ({
            title: `Langkah ${index + 1}`,
            text: text.trim(),
          }));
        if (draftInstructions.length > 0) setInstructions(draftInstructions);
      }
      toast.success(
        language === 'en'
          ? 'Recipe draft from Chef Rasa loaded. Review it before publishing.'
          : 'Draf resep dari Chef Rasa terisi. Periksa dulu sebelum diterbitkan.'
      );
    } catch {
      // Draf rusak: abaikan, form tetap seperti semula.
    }
    // Hanya sekali saat pengguna terkonfirmasi masuk.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  const handleAddIngredient = () => {
    playClickSound();
    setIngredients((prev) => [...prev, { name: '', detail: '', role: '' }]);
  };

  const handleRemoveIngredient = (idx: number) => {
    playClickSound();
    if (ingredients.length > 1) {
      setIngredients((prev) => prev.filter((_, i) => i !== idx));
    }
  };

  const handleAddInstruction = () => {
    playClickSound();
    setInstructions((prev) => [
      ...prev,
      { title: `Langkah ${prev.length + 1}`, text: '' },
    ]);
  };

  const handleRemoveInstruction = (idx: number) => {
    playClickSound();
    if (instructions.length > 1) {
      setInstructions((prev) => prev.filter((_, i) => i !== idx));
    }
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const publicUrl = await uploadRecipeImage(file, user?.uid);
      if (publicUrl) {
        setImageUrl(publicUrl);
        toast.success('Foto resep berhasil diunggah!');
      } else {
        toast.error('Gagal mengunggah foto. Gunakan link URL langsung.');
      }
    } catch {
      toast.error('Terjadi kesalahan saat unggah foto');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setFormMessage({ type: 'error', text: 'Harap isi judul dan deskripsi resep' });
      toast.error('Harap isi judul dan deskripsi resep');
      return;
    }

    const validIngredients = ingredients.filter((i) => i.name.trim().length > 0);
    if (validIngredients.length === 0) {
      setFormMessage({ type: 'error', text: 'Harap isi minimal 1 bahan masakan' });
      toast.error('Harap isi minimal 1 bahan masakan');
      return;
    }

    const validInstructions = instructions.filter((i) => i.text.trim().length > 0);
    if (validInstructions.length === 0) {
      setFormMessage({ type: 'error', text: 'Harap isi minimal 1 langkah instruksi memasak' });
      toast.error('Harap isi minimal 1 langkah instruksi memasak');
      return;
    }

    setFormMessage(null);
    setIsSubmitting(true);
    const newRecipeData: any = {
      title: title.trim(),
      description: description.trim(),
      image:
        imageUrl ||
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=800&auto=format&fit=crop',
      prepTime,
      cookTime,
      difficulty,
      category,
      region,
      servings,
      calories,
      spicy,
      youtubeUrl: (() => { const id = extractYouTubeVideoId(youtubeUrl); return id ? ('https://www.youtube-nocookie.com/embed/' + id) : (youtubeUrl.trim() || undefined); })(),
      ingredients: validIngredients,
      instructions: validInstructions,
      authorName: user?.displayName || 'Chef Resepedia',
    };

    const res = await createRecipeAction(newRecipeData, user?.uid);
    if (res.success && res.recipe) {
      saveMyLocalRecipe(res.recipe, user?.uid);
      playStampSound();
      setFormMessage({ type: 'success', text: 'Resep berhasil dipublikasikan!' });
      toast.success('Resep berhasil dipublikasikan!');
      router.push(`/resep/${res.recipe.slug || res.recipe.id}`);
    } else {
      playErrorSound();
      setFormMessage({ type: 'error', text: res.error || 'Gagal membuat resep' });
      toast.error(res.error || 'Gagal membuat resep');
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 sm:py-24 text-center space-y-4">
        <div className="card-archive p-6 sm:p-10 space-y-4">
          <div className="w-16 h-16 rounded-full bg-primary text-on-primary flex items-center justify-center mx-auto">
            <ChefHat className="w-8 h-8" aria-hidden="true" />
          </div>
          <p className="archive-kicker">{language === 'en' ? 'Write a Recipe' : 'Tulis Resep'}</p>
          <h2 className="type-h3">
            {language === 'en' ? 'Sign In to Publish Recipes' : 'Masuk untuk Menulis Resep'}
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
            {language === 'en'
              ? 'You need to sign in first to publish and manage your recipes on Resepedia.'
              : 'Anda perlu masuk terlebih dahulu untuk mempublikasikan resep masakan Anda di Resepedia.'}
          </p>
          <button
            onClick={() => {
              playClickSound();
              signInWithGoogle();
            }}
            className="btn-primary min-h-12 text-sm"
          >
            {t('Masuk dengan Google')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto w-full min-w-0 px-4 sm:px-6 lg:px-8 pt-8 sm:pt-14 pb-28 md:pb-16 space-y-6 sm:space-y-8">
      {/* Header */}
      <div>
        <Link
          href="/eksplorasi"
          onClick={() => playClickSound()}
          className="inline-flex min-h-11 items-center gap-1.5 px-2 -ml-2 text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors mb-3"
        >
          <ChevronLeft className="w-4 h-4" /> {t('Batal & Kembali')}
        </Link>
        <p className="archive-kicker">{language === 'en' ? 'New Recipe' : 'Resep Baru'}</p>
        <h1 className="type-h2 mt-2">
          {language === 'en' ? 'Write New Archipelago Recipe' : 'Tulis Resep Nusantara Baru'}
        </h1>
        <p className="type-lede text-on-surface-variant mt-2 max-w-2xl">
          {language === 'en'
            ? 'Share your authentic heritage recipes with thousands of food lovers.'
            : 'Bagikan warisan rasa tradisional masakan Anda agar dapat dinikmati ribuan pecinta kuliner lainnya.'}
        </p>
        <div className="archive-rule mt-6" aria-hidden="true" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
        {/* Informasi Utama */}
        <div className="card-archive p-4 sm:p-7 space-y-5">
          <div className="pb-4 border-b border-outline-variant">
            <p className="archive-kicker">{language === 'en' ? 'Section' : 'Bagian'} 01</p>
            <h3 className="type-h3 mt-1.5">Informasi Resep</h3>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="add-recipe-title" className="block text-sm font-bold">
              Judul Resep <span className="text-primary" aria-hidden="true">*</span>
            </label>
            <input
              type="text"
              id="add-recipe-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Rendang Daging Sapi Khas Minang Autentik"
              required
              className="input-archive min-h-12 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="add-recipe-description" className="block text-sm font-bold">
              Deskripsi Singkat <span className="text-primary" aria-hidden="true">*</span>
            </label>
            <textarea
              id="add-recipe-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ceritakan keistimewaan rasa, aroma, atau sejarah singkat hidangan ini..."
              rows={3}
              required
              className="input-archive min-h-12 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
            />
          </div>

          {/* Region, Category, Difficulty Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <label htmlFor="add-recipe-region" className="block text-sm font-bold">Wilayah Asal</label>
              <select
                id="add-recipe-region"
              value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="input-archive min-h-12 text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              >
                <option value="Sumatra">Sumatra</option>
                <option value="Jawa">Jawa</option>
                <option value="Bali">Bali & NTB</option>
                <option value="Sulawesi">Sulawesi</option>
                <option value="Kalimantan">Kalimantan</option>
                <option value="Papua">Papua & Maluku</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="add-recipe-category" className="block text-sm font-bold">Kategori Hidangan</label>
              <select
                id="add-recipe-category"
              value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="input-archive min-h-12 text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              >
                <option value="Main Course">Hidangan Utama (Main Course)</option>
                <option value="Appetizer">Hidangan Pembuka / Camilan</option>
                <option value="Dessert">Hidangan Penutup (Dessert)</option>
                <option value="Drink">Minuman Tradisional</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="add-recipe-difficulty" className="block text-sm font-bold">Tingkat Kesulitan</label>
              <select
                id="add-recipe-difficulty"
              value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="input-archive min-h-12 text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              >
                <option value="Easy">★ Rank C (Pemula / Easy)</option>
                <option value="Medium">★★ Rank B (Terampil / Medium)</option>
                <option value="Hard">★★★ Rank A (Mahakarya / Hard)</option>
              </select>
            </div>
          </div>

          {/* Time, Servings, Spicy row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <label htmlFor="add-recipe-prepTime" className="block text-sm font-bold">Waktu Persiapan</label>
              <input
                type="text"
                id="add-recipe-prepTime"
              value={prepTime}
                onChange={(e) => setPrepTime(e.target.value)}
                placeholder="15 Mnt"
                className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="add-recipe-cookTime" className="block text-sm font-bold">Waktu Memasak</label>
              <input
                type="text"
                id="add-recipe-cookTime"
              value={cookTime}
                onChange={(e) => setCookTime(e.target.value)}
                placeholder="45 Mnt"
                className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="add-recipe-servings" className="block text-sm font-bold">Porsi Saji</label>
              <input
                type="text"
                id="add-recipe-servings"
              value={servings}
                onChange={(e) => setServings(e.target.value)}
                placeholder="4 Porsi"
                className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              />
            </div>
            <div className="space-y-1.5 flex flex-col justify-end">
              <label className="flex min-h-12 items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={spicy}
                  onChange={(e) => setSpicy(e.target.checked)}
                  className="w-5 h-5 shrink-0 accent-[#A64422]"
                />
                <span className="text-sm font-bold flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-cabai-600" /> Pedas
                </span>
              </label>
            </div>
          </div>

          {/* Media: Image & YouTube */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-2">
            <div className="space-y-1.5">
              <label htmlFor="add-recipe-imageUrl" className="block text-sm font-bold">
                Foto Resep (Upload atau URL Gambar)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  id="add-recipe-imageUrl"
              value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="input-archive flex-1 min-w-0 min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                />
                <label className="btn-secondary cursor-pointer text-sm px-4 shrink-0">
                  <Upload className="w-4 h-4" />
                  <span>{isUploading ? '...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                </label>
              </div>
              {imageUrl && (
                <div className="relative mt-2 aspect-video max-h-36 rounded-xl overflow-hidden border border-outline-variant bg-black">
                  <img
                    src={imageUrl}
                    alt="Preview Resep"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="absolute top-2 right-2 min-h-11 px-4 py-2 text-xs font-bold bg-[#B83B2B] text-white rounded-full"
                  >
                    Hapus Foto
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="add-recipe-youtubeUrl" className="block text-sm font-bold">
                Tautan Video YouTube (Opsional)
              </label>
              <div className="relative">
                <Youtube className="w-4 h-4 text-cabai-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  id="add-recipe-youtubeUrl"
              value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="input-archive pl-10 min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Daftar Bahan Masakan */}
        <div className="card-archive p-4 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-outline-variant">
            <div>
              <p className="archive-kicker">{language === 'en' ? 'Section' : 'Bagian'} 02</p>
              <h3 className="type-h3 mt-1.5">Komposisi Bahan</h3>
              <p className="text-sm text-on-surface-variant mt-1">
                Tuliskan takaran yang jelas agar mudah disesuaikan porsinya
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddIngredient}
              className="pressable min-h-11 px-4 py-2.5 rounded-full bg-secondary text-on-secondary text-sm font-bold inline-flex items-center gap-1.5 shrink-0 hover:opacity-90 transition-[opacity,transform] duration-150 ease-out"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Bahan
            </button>
          </div>

          <div className="space-y-3">
            {ingredients.map((ing, idx) => (
              <div
                key={idx}
                className="bg-surface-container/50 p-3 sm:p-2 rounded-xl border border-outline-variant space-y-2 sm:space-y-0 sm:flex sm:items-center sm:gap-2"
              >
                <div className="flex items-center gap-2 sm:flex-1">
                  <input
                    type="text"
                    value={ing.name}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[idx].name = e.target.value;
                      setIngredients(next);
                    }}
                    aria-label={`Nama bahan ${idx + 1}`}
                    placeholder="Nama Bahan (misal: Daging Sapi)"
                    className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveIngredient(idx)}
                    disabled={ingredients.length <= 1}
                    className="w-11 h-11 grid sm:hidden place-items-center shrink-0 text-on-surface-variant hover:text-[#B83B2B] dark:hover:text-[#F0937F] disabled:opacity-30 rounded-lg shrink-0"
                    title="Hapus baris"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:contents">
                  <input
                    type="text"
                    value={ing.detail}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[idx].detail = e.target.value;
                      setIngredients(next);
                    }}
                    aria-label={`Takaran bahan ${idx + 1}`}
                    placeholder="Takaran (500 gr)"
                    className="input-archive sm:w-36 min-h-11 text-sm font-mono transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                  />
                  <input
                    type="text"
                    value={ing.role}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[idx].role = e.target.value;
                      setIngredients(next);
                    }}
                    aria-label={`Peran atau tips bahan ${idx + 1} (opsional)`}
                    placeholder="Peran/Tips (opsional)"
                    className="input-archive sm:flex-1 min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveIngredient(idx)}
                  disabled={ingredients.length <= 1}
                  className="w-11 h-11 hidden sm:grid place-items-center shrink-0 text-on-surface-variant hover:text-[#B83B2B] dark:hover:text-[#F0937F] disabled:opacity-30 rounded-xl shrink-0"
                  title="Hapus baris"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Langkah Instruksi Memasak */}
        <div className="card-archive p-4 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-outline-variant">
            <div>
              <p className="archive-kicker">{language === 'en' ? 'Section' : 'Bagian'} 03</p>
              <h3 className="type-h3 mt-1.5">Langkah Memasak (Instruksi)</h3>
              <p className="text-sm text-on-surface-variant mt-1">
                Langkah ini akan dibacakan oleh suara pada mode perapian dapur
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddInstruction}
              className="pressable min-h-11 px-4 py-2.5 rounded-full bg-secondary text-on-secondary text-sm font-bold inline-flex items-center gap-1.5 shrink-0 hover:opacity-90 transition-[opacity,transform] duration-150 ease-out"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Langkah
            </button>
          </div>

          <div className="space-y-4">
            {instructions.map((inst, idx) => (
              <div
                key={idx}
                className="p-3.5 sm:p-4 rounded-xl bg-surface-container/50 border border-outline-variant space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="archive-kicker flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-primary text-on-primary text-xs flex items-center justify-center font-display font-bold" aria-hidden="true">
                      {idx + 1}
                    </span>
                    Tahapan Resep
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveInstruction(idx)}
                    className="w-11 h-11 grid place-items-center shrink-0 text-on-surface-variant hover:text-[#B83B2B] dark:hover:text-[#F0937F] rounded-lg"
                    title="Hapus langkah"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={inst.title}
                  onChange={(e) => {
                    const next = [...instructions];
                    next[idx].title = e.target.value;
                    setInstructions(next);
                  }}
                  aria-label={`Judul langkah ${idx + 1}`}
                  placeholder="Judul langkah (misal: Menumis Bumbu Halus)"
                  className="input-archive min-h-11 text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                />
                <textarea
                  value={inst.text}
                  onChange={(e) => {
                    const next = [...instructions];
                    next[idx].text = e.target.value;
                    setInstructions(next);
                  }}
                  aria-label={`Detail langkah ${idx + 1}`}
                  placeholder="Jelaskan detail tindakan secara berurutan. Cantumkan menit bila memerlukan waktu tertentu (misal: tumis selama 5 menit)..."
                  rows={2}
                  className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Submit Button */}
        {formMessage && (
          <motion.div
            key={`${formMessage.type}-${formMessage.text}`}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            role={formMessage.type === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold ${
              formMessage.type === 'error'
                ? 'border-error bg-primary-fixed text-on-primary-fixed'
                : 'border-secondary bg-secondary-fixed text-on-surface'
            }`}
          >
            {formMessage.type === 'error' ? (
              <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-5 h-5 shrink-0 text-secondary" aria-hidden="true" />
            )}
            <span>{formMessage.text}</span>
          </motion.div>
        )}

        <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-4 z-20 card-archive bg-surface-container-low/95 backdrop-blur-md p-3 flex items-center justify-between sm:justify-end gap-3">
          <Link
            href="/eksplorasi"
            onClick={() => playClickSound()}
            className="btn-secondary flex-1 sm:flex-initial min-h-12 text-sm"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            onClick={() => playClickSound()}
            className="btn-primary flex-1 sm:flex-initial min-h-12 px-4 sm:px-8 text-sm transition-opacity duration-150 disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : formMessage?.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChefHat className="w-4 h-4" />
            )}
            <span>{isSubmitting ? 'Menerbitkan...' : 'Terbitkan Resep'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
