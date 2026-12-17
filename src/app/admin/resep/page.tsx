'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Eye, Pencil, Trash2 } from 'lucide-react';
import {
  listRecipesAdminAction,
  deleteRecipeAdminAction,
  type AdminRecipeRow,
} from '@/actions/admin.actions';
import { getFreshIdToken, formatAdminDate } from '@/lib/admin-client';

export default function AdminRecipesPage() {
  const [recipes, setRecipes] = useState<AdminRecipeRow[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const load = useCallback(async (q?: string) => {
    setLoading(true);
    setError('');
    const idToken = await getFreshIdToken();
    if (!idToken) {
      setError('Sesi login tidak ditemukan. Silakan login kembali di /admin/login.');
      setLoading(false);
      return;
    }
    const res = await listRecipesAdminAction(idToken, q);
    if (!res.success || !res.recipes) {
      setError(res.error || 'Gagal memuat daftar resep.');
    } else {
      setRecipes(res.recipes);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load(query);
  };

  const handleDelete = async (recipe: AdminRecipeRow) => {
    const ok = window.confirm(
      `Hapus resep "${recipe.title}"? Tindakan ini tidak bisa dibatalkan, dan komentar di resep ini ikut terhapus.`
    );
    if (!ok) return;
    setDeletingId(recipe.id);
    setNotice('');
    setError('');
    const idToken = await getFreshIdToken();
    if (!idToken) {
      setError('Sesi login tidak ditemukan. Silakan login kembali.');
      setDeletingId(null);
      return;
    }
    const res = await deleteRecipeAdminAction(idToken, recipe.id);
    if (!res.success) {
      setError(res.error || 'Gagal menghapus resep.');
    } else {
      setNotice(`Resep "${recipe.title}" berhasil dihapus.`);
      setRecipes((prev) => prev.filter((r) => r.id !== recipe.id));
    }
    setDeletingId(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-black text-3xl sm:text-4xl break-words">Kelola Resep</h1>
        <p className="text-sm font-bold text-[#5C3A21] dark:text-[#D9C8AA] mt-1">
          Lihat, cari, edit, dan hapus resep apa pun — termasuk resep default sistem.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex items-center gap-2 rounded-2xl border border-[#5C3A21]/35 bg-[#FCF9F2] dark:bg-[#241912] px-3 shadow-[0_6px_18px_-10px_rgba(44,30,22,0.35)]"
      >
        <Search className="w-4 h-4 text-[#8C6239] shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari judul, penulis, daerah, atau kategori…"
          className="w-full min-w-0 min-h-12 py-3 text-base font-bold bg-transparent outline-none placeholder:text-[#8C6239]/70"
        />
        <button
          type="submit"
          className="shrink-0 min-h-11 px-4 py-2 rounded-lg bg-[#C85A32] text-white text-xs font-black border-2 border-[#2C1E16]"
        >
          Cari
        </button>
      </form>

      {notice && (
        <div className="rounded-xl border-2 border-[#4A7C59] bg-[#e4f4ec] dark:bg-[#163625] px-4 py-3 text-sm font-bold text-[#365C41] dark:text-[#e4f4ec]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border-2 border-[#B83B2B] bg-[#feece8] dark:bg-[#3d1409] px-4 py-3 text-sm font-bold text-[#B83B2B] dark:text-[#ffd3c7]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#5C3A21]/30 bg-[#FCF9F2] dark:bg-[#241912] p-8 text-center shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)]">
          <p className="font-display font-black text-xl">Memuat resep…</p>
        </div>
      ) : recipes.length === 0 ? (
        <div className="rounded-2xl border border-[#5C3A21]/30 bg-[#FCF9F2] dark:bg-[#241912] p-8 text-center shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)]">
          <p className="font-display font-black text-xl">Tidak ada resep yang cocok</p>
          <p className="text-sm font-bold text-[#8C6239] mt-1">
            Coba kata kunci lain, atau tambah resep baru dari situs utama.
          </p>
        </div>
      ) : (
        <>
        {/* Kartu bertumpuk di mobile (<md) */}
        <div className="md:hidden space-y-3">
          {recipes.map((r) => (
            <article key={r.id} className="rounded-2xl border border-[#5C3A21]/35 bg-[#FCF9F2] dark:bg-[#241912] p-4 shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)] space-y-3">
              <div className="min-w-0">
                <h2 className="font-bold break-words">{r.title}</h2>
                {r.isDefault && (
                  <span className="inline-block mt-1 text-[10px] font-black uppercase tracking-wider bg-[#D99B26]/20 text-[#8C6239] border border-[#D99B26]/50 rounded px-1.5 py-0.5">Resep Default</span>
                )}
                <p className="text-xs font-bold text-[#5C3A21] dark:text-[#D9C8AA] mt-1.5 break-words">{r.category} • {r.region} • ★ {r.rating.toFixed(1)} ({r.ratingCount})</p>
                <p className="text-xs font-bold text-[#8C6239] mt-1 break-words">{r.authorName} • {formatAdminDate(r.createdAt)}</p>
              </div>
              <div className="flex gap-2">
                <Link href={`/resep/${r.slug}`} className="flex-1 min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#5C3A21]/30 text-xs font-black"><Eye className="w-4 h-4" /> Lihat</Link>
                <Link href={`/resep/${r.slug}/edit`} className="flex-1 min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#5C3A21]/30 text-xs font-black"><Pencil className="w-4 h-4" /> Edit</Link>
                <button type="button" disabled={deletingId === r.id} onClick={() => handleDelete(r)} className="flex-1 min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#B83B2B]/60 text-[#B83B2B] text-xs font-black disabled:opacity-50"><Trash2 className="w-4 h-4" /> Hapus</button>
              </div>
            </article>
          ))}
          <p className="text-xs font-bold text-[#8C6239]">Menampilkan {recipes.length} resep (maksimal 100 terbaru).</p>
        </div>
        <div className="hidden md:block rounded-2xl border border-[#5C3A21]/35 bg-[#FCF9F2] dark:bg-[#241912] shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[720px]">
              <thead>
                <tr className="bg-[#EFE4CE] dark:bg-[#422B1D] text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 font-black">Resep</th>
                  <th className="px-4 py-3 font-black">Kategori / Daerah</th>
                  <th className="px-4 py-3 font-black">Rating</th>
                  <th className="px-4 py-3 font-black">Penulis</th>
                  <th className="px-4 py-3 font-black">Tanggal</th>
                  <th className="px-4 py-3 font-black text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {recipes.map((r) => (
                  <tr key={r.id} className="border-t border-[#5C3A21]/15 align-top">
                    <td className="px-4 py-3">
                      <p className="font-bold">{r.title}</p>
                      {r.isDefault && (
                        <span className="inline-block mt-1 text-[10px] font-black uppercase tracking-wider bg-[#D99B26]/20 text-[#8C6239] border border-[#D99B26]/50 rounded px-1.5 py-0.5">
                          Resep Default
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#5C3A21] dark:text-[#D9C8AA]">
                      {r.category}
                      <br />
                      <span className="text-xs text-[#8C6239]">{r.region}</span>
                    </td>
                    <td className="px-4 py-3 font-bold whitespace-nowrap">
                      ★ {r.rating.toFixed(1)} ({r.ratingCount})
                    </td>
                    <td className="px-4 py-3 font-bold text-[#5C3A21] dark:text-[#D9C8AA]">{r.authorName}</td>
                    <td className="px-4 py-3 font-bold whitespace-nowrap">{formatAdminDate(r.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/resep/${r.slug}`}
                          title="Lihat resep"
                          className="w-11 h-11 rounded-lg border border-[#5C3A21]/30 flex items-center justify-center hover:bg-[#EFE4CE] dark:hover:bg-[#422B1D]"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/resep/${r.slug}/edit`}
                          title="Edit resep"
                          className="w-11 h-11 rounded-lg border border-[#5C3A21]/30 flex items-center justify-center hover:bg-[#EFE4CE] dark:hover:bg-[#422B1D]"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          title="Hapus resep"
                          disabled={deletingId === r.id}
                          onClick={() => handleDelete(r)}
                          className="w-11 h-11 rounded-lg border-2 border-[#B83B2B]/60 text-[#B83B2B] flex items-center justify-center hover:bg-[#feece8] dark:hover:bg-[#3d1409] disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-3 text-xs font-bold text-[#8C6239] border-t border-[#5C3A21]/15">
            Menampilkan {recipes.length} resep (maksimal 100 terbaru).
          </p>
        </div>
        </>
      )}
    </div>
  );
}
