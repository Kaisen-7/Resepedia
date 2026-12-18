'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  Save,
  Trash2,
  Plus,
  Upload,
  Flame,
  Youtube,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { Recipe } from '@/types';
import { updateRecipeAction, deleteRecipeAction } from '@/actions/recipe.actions';
import { saveMyLocalRecipe, deleteMyLocalRecipe } from '@/lib/utils/recipe-storage';
import { extractYouTubeVideoId } from '@/lib/utils/youtube';
import { uploadRecipeImage } from '@/lib/firebase/service';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { playClickSound } from '@/lib/utils/sound-effects';
import { motion, useReducedMotion } from 'motion/react';

interface EditRecipeClientProps {
  recipe: Recipe;
}

export default function EditRecipeClient({ recipe }: EditRecipeClientProps) {
  const router = useRouter();
  const { user } = useAuth();
  const toast = useToast();
  const { t, language } = useLanguage();
  const reduceMotion = useReducedMotion();

  const [title, setTitle] = useState(recipe.title || '');
  const [description, setDescription] = useState(recipe.description || '');
  const [prepTime, setPrepTime] = useState(recipe.prepTime || '15 Mnt');
  const [cookTime, setCookTime] = useState(recipe.cookTime || '30 Mnt');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>(
    recipe.difficulty || 'Medium'
  );
  const [category, setCategory] = useState<'Appetizer' | 'Main Course' | 'Dessert' | 'Drink'>(
    recipe.category as any || 'Main Course'
  );
  const [region, setRegion] = useState(recipe.region || 'Jawa');
  const [servings, setServings] = useState(recipe.servings || '4 Porsi');
  const [calories, setCalories] = useState(recipe.calories || '350 kcal');
  const [spicy, setSpicy] = useState(Boolean(recipe.spicy));
  const [imageUrl, setImageUrl] = useState(recipe.image || '');
  const [youtubeUrl, setYoutubeUrl] = useState(recipe.youtubeUrl || '');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  // Pesan error/sukses inline di dekat tombol simpan (selain toast).
  const [formMessage, setFormMessage] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  // Ingredients state
  const [ingredients, setIngredients] = useState(
    recipe.ingredients && recipe.ingredients.length > 0
      ? recipe.ingredients.map((i) => ({ ...i }))
      : [{ name: '', detail: '', role: '' }]
  );

  // Instructions state
  const [instructions, setInstructions] = useState(
    recipe.instructions && recipe.instructions.length > 0
      ? recipe.instructions.map((ins) => ({ ...ins }))
      : [{ title: 'Langkah 1', text: '' }]
  );

  // Variations state
  const [variations, setVariations] = useState(
    recipe.variations && recipe.variations.length > 0
      ? recipe.variations.map((v) => ({ ...v }))
      : []
  );

  // Nutrition state
  const [nutrition, setNutrition] = useState({
    protein: recipe.nutrition?.protein || '0g',
    fat: recipe.nutrition?.fat || '0g',
    carbs: recipe.nutrition?.carbs || '0g',
  });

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

  const handleAddVariation = () => {
    playClickSound();
    setVariations((prev) => [...prev, { title: '', description: '' }]);
  };

  const handleRemoveVariation = (idx: number) => {
    playClickSound();
    setVariations((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const publicUrl = await uploadRecipeImage(file, user?.uid);
      if (publicUrl) {
        setImageUrl(publicUrl);
        toast.success('Foto resep berhasil diperbarui!');
      } else {
        toast.error('Gagal mengunggah foto. Anda dapat memasukkan URL gambar langsung.');
      }
    } catch {
      toast.error('Terjadi kesalahan saat unggah foto');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setFormMessage({ type: 'error', text: 'Judul dan deskripsi resep wajib diisi' });
      toast.error('Judul dan deskripsi resep wajib diisi');
      return;
    }

    const validIngredients = ingredients.filter((i) => i.name.trim());
    if (validIngredients.length === 0) {
      setFormMessage({ type: 'error', text: 'Tambahkan minimal 1 bahan masakan' });
      toast.error('Tambahkan minimal 1 bahan masakan');
      return;
    }

    const validInstructions = instructions.filter((i) => i.text.trim());
    if (validInstructions.length === 0) {
      setFormMessage({ type: 'error', text: 'Tambahkan minimal 1 langkah cara memasak' });
      toast.error('Tambahkan minimal 1 langkah cara memasak');
      return;
    }

    setFormMessage(null);
    setIsSubmitting(true);

    const updates = {
      title: title.trim(),
      description: description.trim(),
      image: imageUrl.trim() || recipe.image,
      prepTime,
      cookTime,
      difficulty,
      calories,
      category,
      region,
      spicy,
      servings,
      youtubeUrl: (() => { const id = extractYouTubeVideoId(youtubeUrl); return id ? ('https://www.youtube-nocookie.com/embed/' + id) : (youtubeUrl.trim() || null); })(),
      nutrition,
      variations: variations.filter((v) => v.title.trim()),
      ingredients: validIngredients,
      instructions: validInstructions,
      slug: recipe.slug,
    };

    const res = await updateRecipeAction(recipe.id, updates);
    if (res.success) {
      setFormMessage({ type: 'success', text: 'Resep berhasil diperbarui!' });
      toast.success('Resep berhasil diperbarui!');
      router.push(`/resep/${recipe.slug || recipe.id}`);
      router.refresh();
    } else {
      setFormMessage({ type: 'error', text: res.error || 'Gagal menyimpan pembaruan resep' });
      toast.error(res.error || 'Gagal menyimpan pembaruan resep');
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    const res = await deleteRecipeAction(recipe.id);
    if (res.success) {
      toast.success('Resep berhasil dihapus.');
      router.push('/koleksi');
      router.refresh();
    } else {
      toast.error(res.error || 'Gagal menghapus resep');
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const backUrl = `/resep/${recipe.slug || recipe.id}`;

  return (
    <div className="max-w-4xl mx-auto w-full min-w-0 px-4 sm:px-6 lg:px-8 pt-8 sm:pt-14 pb-28 md:pb-16 space-y-6 sm:space-y-8">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Link
            href={backUrl}
            onClick={() => playClickSound()}
            className="inline-flex min-h-11 items-center gap-1.5 px-2 -ml-2 text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors mb-3"
          >
            <ChevronLeft className="w-4 h-4" /> {language === 'en' ? 'Cancel & Return to Recipe' : 'Batal & Kembali ke Resep'}
          </Link>
          <p className="archive-kicker">{language === 'en' ? 'Edit Recipe' : 'Sunting Resep'}</p>
          <h1 className="type-h2 mt-2">
            {language === 'en' ? 'Edit Recipe' : 'Edit Resep Masakan'}
          </h1>
          <p className="type-lede text-on-surface-variant mt-2 max-w-2xl">
            {language === 'en'
              ? 'Update ingredients, instructions, cooking time, or dish details.'
              : 'Perbarui bahan, panduan langkah, waktu masak, atau detail hidangan ini.'}
          </p>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setShowDeleteConfirm(true);
            }}
            className="btn-secondary min-h-12 text-sm text-[#B83B2B] dark:text-[#F0937F]"
            title="Hapus Resep"
          >
            <Trash2 className="w-4 h-4" />
            <span>Hapus Resep</span>
          </button>
        </div>
      </div>

      <div className="archive-rule -mt-2" aria-hidden="true" />

      {/* Main Form */}
      <form onSubmit={handleSave} className="space-y-6 sm:space-y-8">
        {/* Section 1: Basic Information */}
        <div className="card-archive p-4 sm:p-7 space-y-5">
          <div className="pb-4 border-b border-outline-variant">
            <p className="archive-kicker">{language === 'en' ? 'Section' : 'Bagian'} 01</p>
            <h2 className="type-h3 mt-1.5">Informasi Utama Hidangan</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="edit-recipe-title" className="block text-sm font-bold mb-1.5">
                Judul Resep <span className="text-primary" aria-hidden="true">*</span>
              </label>
              <input
                type="text"
                id="edit-recipe-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Rendang Sapi Asli Payakumbuh"
                className="input-archive min-h-12 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                required
              />
            </div>

            <div>
              <label htmlFor="edit-recipe-description" className="block text-sm font-bold mb-1.5">
                Deskripsi & Cerita Kuliner <span className="text-primary" aria-hidden="true">*</span>
              </label>
              <textarea
                id="edit-recipe-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ceritakan cita rasa khas, keunikan rempah, atau latar belakang masakan ini..."
                rows={3}
                className="input-archive min-h-12 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                required
              />
            </div>

            {/* Photo / Image */}
            <div>
              <label htmlFor="edit-recipe-imageUrl" className="block text-sm font-bold mb-1.5">
                Foto Hidangan
              </label>
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                {imageUrl && (
                  <div className="w-24 h-24 rounded-xl overflow-hidden bg-black border border-outline-variant shrink-0">
                    <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="flex-1 space-y-2 w-full">
                  <input
                    type="url"
                    id="edit-recipe-imageUrl"
                value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Masukkan URL foto (https://...)"
                    className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                  />
                  <div className="flex items-center gap-2">
                    <label className="btn-secondary cursor-pointer text-sm px-4">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploading ? 'Mengunggah...' : 'Unggah File Foto'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        disabled={isUploading}
                        className="hidden"
                      />
                    </label>
                    <span className="text-xs text-on-surface-variant">JPG, PNG, atau WebP</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Video Tutorial Link */}
            <div>
              <label htmlFor="edit-recipe-youtubeUrl" className="block text-sm font-bold mb-1.5">
                Link Video YouTube (Opsional)
              </label>
              <div className="relative">
                <Youtube className="w-4 h-4 text-cabai-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  id="edit-recipe-youtubeUrl"
                value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="input-archive pl-10 min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Metadata & Specifications */}
        <div className="card-archive p-4 sm:p-7 space-y-5">
          <div className="pb-4 border-b border-outline-variant">
            <p className="archive-kicker">{language === 'en' ? 'Section' : 'Bagian'} 02</p>
            <h2 className="type-h3 mt-1.5">Karakteristik & Takaran</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <div>
              <label htmlFor="edit-recipe-category" className="block text-sm font-bold mb-1.5">
                Kategori Hidangan
              </label>
              <select
                id="edit-recipe-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="input-archive min-h-12 text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              >
                <option value="Main Course">Makanan Utama (Main Course)</option>
                <option value="Appetizer">Hidangan Pembuka / Camilan</option>
                <option value="Dessert">Hidangan Penutup (Dessert)</option>
                <option value="Drink">Minuman Tradisional (Drink)</option>
              </select>
            </div>

            <div>
              <label htmlFor="edit-recipe-region" className="block text-sm font-bold mb-1.5">
                Asal Wilayah Nusantara
              </label>
              <select
                id="edit-recipe-region"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="input-archive min-h-12 text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              >
                <option value="Sumatra">Sumatra (Minang, Batak, Aceh, Palembang)</option>
                <option value="Jawa">Jawa (Sunda, Jawa Tengah, Jawa Timur, Betawi)</option>
                <option value="Bali">Bali & Nusa Tenggara</option>
                <option value="Sulawesi">Sulawesi (Makassar, Manado, Toraja)</option>
                <option value="Kalimantan">Kalimantan (Banjar, Dayak, Melayu)</option>
                <option value="Papua">Papua & Maluku</option>
                <option value="Nusantara">Nusantara Universal</option>
              </select>
            </div>

            <div>
              <label htmlFor="edit-recipe-difficulty" className="block text-sm font-bold mb-1.5">
                Tingkat Kesulitan
              </label>
              <select
                id="edit-recipe-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="input-archive min-h-12 text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              >
                <option value="Easy">★ Rank C (Mudah / Easy)</option>
                <option value="Medium">★★ Rank B (Menengah / Medium)</option>
                <option value="Hard">★★★ Rank A (Mahir / Hard)</option>
              </select>
            </div>

            <div>
              <label htmlFor="edit-recipe-prepTime" className="block text-sm font-bold mb-1.5">
                Waktu Persiapan
              </label>
              <input
                type="text"
                id="edit-recipe-prepTime"
                value={prepTime}
                onChange={(e) => setPrepTime(e.target.value)}
                placeholder="15 Mnt"
                className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              />
            </div>

            <div>
              <label htmlFor="edit-recipe-cookTime" className="block text-sm font-bold mb-1.5">
                Waktu Memasak
              </label>
              <input
                type="text"
                id="edit-recipe-cookTime"
                value={cookTime}
                onChange={(e) => setCookTime(e.target.value)}
                placeholder="30 Mnt"
                className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              />
            </div>

            <div>
              <label htmlFor="edit-recipe-servings" className="block text-sm font-bold mb-1.5">
                Porsi Standar
              </label>
              <input
                type="text"
                id="edit-recipe-servings"
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                placeholder="4 Porsi"
                className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
              />
            </div>
          </div>

          {/* Spicy Toggle */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setSpicy(!spicy);
              }}
              aria-pressed={spicy}
              className={`pressable px-4 min-h-11 py-2.5 rounded-full text-sm font-bold flex items-center gap-1.5 border transition-[color,background-color,border-color,transform] duration-150 ease-out ${spicy
                  ? 'bg-[#B83B2B] text-white border-transparent shadow-soft'
                  : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:border-outline'
                }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{spicy ? 'Cita Rasa Pedas Aktif' : 'Tidak Terlalu Pedas'}</span>
            </button>
            <span className="text-xs text-on-surface-variant">
              Menampilkan label pedas pada katalog resep
            </span>
          </div>
        </div>

        {/* Section 3: Ingredients */}
        <div className="card-archive p-4 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-outline-variant">
            <div>
              <p className="archive-kicker">{language === 'en' ? 'Section' : 'Bagian'} 03</p>
              <h2 className="type-h3 mt-1.5">Bahan-Bahan Masakan</h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Tulis nama bahan, takaran, dan fungsinya (misal: bumbu halus, aroma, topping)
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
                className="bg-surface-container/50 p-3 rounded-xl border border-outline-variant space-y-2 sm:space-y-0 sm:grid sm:grid-cols-12 sm:gap-3 sm:items-center"
              >
                <div className="flex items-center gap-2 sm:col-span-5">
                  <input
                    type="text"
                    value={ing.name}
                    onChange={(e) => {
                      const updated = [...ingredients];
                      updated[idx].name = e.target.value;
                      setIngredients(updated);
                    }}
                    aria-label={`Nama bahan ${idx + 1}`}
                    placeholder="Nama bahan (Daging Sapi, Santan...)"
                    className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveIngredient(idx)}
                    disabled={ingredients.length <= 1}
                    className="w-11 h-11 grid sm:hidden place-items-center shrink-0 text-on-surface-variant hover:text-[#B83B2B] dark:hover:text-[#F0937F] disabled:opacity-30 rounded-lg transition-colors shrink-0"
                    title="Hapus bahan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:contents">
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      value={ing.detail}
                      onChange={(e) => {
                        const updated = [...ingredients];
                        updated[idx].detail = e.target.value;
                        setIngredients(updated);
                      }}
                      aria-label={`Takaran bahan ${idx + 1}`}
                      placeholder="Takaran (500 gr...)"
                      className="input-archive min-h-11 text-sm font-mono transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      value={ing.role || ''}
                      onChange={(e) => {
                        const updated = [...ingredients];
                        updated[idx].role = e.target.value;
                        setIngredients(updated);
                      }}
                      aria-label={`Keterangan bahan ${idx + 1} (opsional)`}
                      placeholder="Keterangan (opsional)"
                      className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                    />
                  </div>
                </div>
                <div className="hidden sm:block sm:col-span-1 text-right">
                  <button
                    type="button"
                    onClick={() => handleRemoveIngredient(idx)}
                    disabled={ingredients.length <= 1}
                    className="w-11 h-11 hidden sm:grid place-items-center shrink-0 text-on-surface-variant hover:text-[#B83B2B] dark:hover:text-[#F0937F] disabled:opacity-30 rounded-lg transition-colors"
                    title="Hapus bahan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Instructions */}
        <div className="card-archive p-4 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-outline-variant">
            <div>
              <p className="archive-kicker">{language === 'en' ? 'Section' : 'Bagian'} 04</p>
              <h2 className="type-h3 mt-1.5">Langkah-Langkah Memasak</h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Jelaskan cara memasak secara bertahap dan mudah dipahami.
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
            {instructions.map((step, idx) => (
              <div
                key={idx}
                className="bg-surface-container/50 p-3.5 sm:p-4 rounded-xl border border-outline-variant space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1">
                    <span className="w-7 h-7 rounded-full bg-primary text-on-primary text-xs font-display font-bold flex items-center justify-center shrink-0" aria-hidden="true">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) => {
                        const updated = [...instructions];
                        updated[idx].title = e.target.value;
                        setInstructions(updated);
                      }}
                      aria-label={`Judul langkah ${idx + 1}`}
                      placeholder={`Judul langkah (misal: Menumis Bumbu)`}
                      className="input-archive min-h-11 text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveInstruction(idx)}
                    disabled={instructions.length <= 1}
                    className="w-11 h-11 grid place-items-center shrink-0 text-on-surface-variant hover:text-[#B83B2B] dark:hover:text-[#F0937F] disabled:opacity-30 rounded-lg transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <textarea
                  value={step.text}
                  onChange={(e) => {
                    const updated = [...instructions];
                    updated[idx].text = e.target.value;
                    setInstructions(updated);
                  }}
                  aria-label={`Detail langkah ${idx + 1}`}
                  placeholder="Jelaskan detail tindakan pada langkah ini (masukkan durasi misal: 'tumis selama 5 menit' untuk mengaktifkan timer otomatis)..."
                  rows={2}
                  className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Section 5: Variations & Tips */}
        <div className="card-archive p-4 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-outline-variant">
            <div>
              <p className="archive-kicker">{language === 'en' ? 'Section' : 'Bagian'} 05</p>
              <h2 className="type-h3 mt-1.5">Variasi & Tips Tambahan (Opsional)</h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Berikan opsi modifikasi bahan atau rahasia memasak agar hidangan lebih maksimal.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddVariation}
              className="pressable min-h-11 px-4 py-2.5 rounded-full bg-secondary text-on-secondary text-sm font-bold inline-flex items-center gap-1.5 shrink-0 hover:opacity-90 transition-[opacity,transform] duration-150 ease-out"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Tips
            </button>
          </div>

          {variations.length > 0 ? (
            <div className="space-y-3">
              {variations.map((v, idx) => (
                <div
                  key={idx}
                  className="bg-surface-container/50 p-4 rounded-xl border border-accent/60 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={v.title}
                      onChange={(e) => {
                        const updated = [...variations];
                        updated[idx].title = e.target.value;
                        setVariations(updated);
                      }}
                      aria-label={`Judul tips ${idx + 1}`}
                      placeholder="Judul Tips (misal: Versi Rendah Lemak)"
                      className="input-archive min-h-11 text-sm font-semibold transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveVariation(idx)}
                      className="w-11 h-11 grid place-items-center shrink-0 text-on-surface-variant hover:text-[#B83B2B] dark:hover:text-[#F0937F] rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    value={v.description}
                    onChange={(e) => {
                      const updated = [...variations];
                      updated[idx].description = e.target.value;
                      setVariations(updated);
                    }}
                    aria-label={`Penjelasan tips ${idx + 1}`}
                    placeholder="Penjelasan tips modifikasi..."
                    rows={2}
                    className="input-archive min-h-11 text-sm transition-[border-color,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/35"
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-on-surface-variant italic">Belum ada tips variasi tambahan.</p>
          )}
        </div>

        {/* Submit Bar */}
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

        <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-4 z-20 card-archive bg-surface-container-low/95 backdrop-blur-md p-3 flex items-center justify-between gap-3">
          <Link
            href={backUrl}
            onClick={() => playClickSound()}
            className="btn-secondary min-h-12 text-sm"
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
              <Save className="w-4 h-4" />
            )}
            <span>{isSubmitting ? 'Menyimpan Perubahan...' : 'Simpan Perubahan'}</span>
          </button>
        </div>
      </form>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="card-archive w-full max-w-[min(28rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-1.5rem)] overflow-y-auto p-5 sm:p-6 space-y-4"
            role="alertdialog"
            aria-modal="true"
            aria-label="Hapus resep ini"
          >
            <div className="w-12 h-12 rounded-full bg-primary-fixed text-[#B83B2B] dark:text-[#F0937F] flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="type-h3">
                Hapus Resep Ini?
              </h3>
              <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
                Tindakan ini permanen. Resep <strong>{recipe.title}</strong> beserta seluruh data bahan dan ulasannya akan dihapus dari Resepedia.
              </p>
            </div>
            <div className="flex flex-col-reverse min-[420px]:flex-row items-stretch min-[420px]:items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setShowDeleteConfirm(false);
                }}
                disabled={isDeleting}
                className="btn-secondary min-h-12 text-sm"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-5 min-h-12 py-2.5 rounded-full text-sm font-bold bg-[#B83B2B] hover:bg-[#9C2F21] text-white transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isDeleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>{isDeleting ? 'Menghapus...' : 'Ya, Hapus Resep'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
