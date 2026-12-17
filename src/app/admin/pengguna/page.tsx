'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { listUsersAdminAction, type AdminUserRow } from '@/actions/admin.actions';
import { getFreshIdToken, formatAdminDate } from '@/lib/admin-client';

/**
 * Kelola Pengguna (v1) — hanya lihat dan cari.
 * Sengaja TIDAK ada tombol hapus user: menghapus akun Firebase Auth
 * butuh Admin Auth deleteUser dan keputusan terpisah dari Master.
 */
export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (q?: string) => {
    setLoading(true);
    setError('');
    const idToken = await getFreshIdToken();
    if (!idToken) {
      setError('Sesi login tidak ditemukan. Silakan login kembali di /admin/login.');
      setLoading(false);
      return;
    }
    const res = await listUsersAdminAction(idToken, q);
    if (!res.success || !res.users) {
      setError(res.error || 'Gagal memuat daftar pengguna.');
    } else {
      setUsers(res.users);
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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-black text-3xl sm:text-4xl break-words">Kelola Pengguna</h1>
        <p className="text-sm font-bold text-[#5C3A21] dark:text-[#D9C8AA] mt-1">
          Daftar akun yang pernah login ke Resepedia. v1 ini hanya untuk melihat — tidak ada hapus pengguna.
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
          placeholder="Cari nama atau email pengguna…"
          className="w-full min-w-0 min-h-12 py-3 text-base font-bold bg-transparent outline-none placeholder:text-[#8C6239]/70"
        />
        <button
          type="submit"
          className="shrink-0 min-h-11 px-4 py-2 rounded-lg bg-[#C85A32] text-white text-xs font-black border-2 border-[#2C1E16]"
        >
          Cari
        </button>
      </form>

      {error && (
        <div className="rounded-xl border-2 border-[#B83B2B] bg-[#feece8] dark:bg-[#3d1409] px-4 py-3 text-sm font-bold text-[#B83B2B] dark:text-[#ffd3c7]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#5C3A21]/30 bg-[#FCF9F2] dark:bg-[#241912] p-8 text-center shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)]">
          <p className="font-display font-black text-xl">Memuat pengguna…</p>
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-2xl border border-[#5C3A21]/30 bg-[#FCF9F2] dark:bg-[#241912] p-8 text-center shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)]">
          <p className="font-display font-black text-xl">Tidak ada pengguna yang cocok</p>
          <p className="text-sm font-bold text-[#8C6239] mt-1">Coba kata kunci lain.</p>
        </div>
      ) : (
        <>
        <div className="md:hidden space-y-3">
          {users.map((u) => (
            <article key={u.id} className="rounded-2xl border border-[#5C3A21]/35 bg-[#FCF9F2] dark:bg-[#241912] p-4 shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)] space-y-3">
              <div className="min-w-0">
                <h2 className="font-bold break-words">{u.displayName}</h2>
                {u.role === 'admin' && <span className="inline-block mt-1 text-[10px] font-black uppercase tracking-wider bg-[#C85A32]/15 text-[#C85A32] border border-[#C85A32]/50 rounded px-1.5 py-0.5">Admin</span>}
                <p className="text-xs font-bold text-[#5C3A21] dark:text-[#D9C8AA] break-all mt-1">{u.email}</p>
                <p className="text-xs font-bold text-[#8C6239] mt-1">Bergabung {formatAdminDate(u.createdAt)}</p>
              </div>
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-[#EFE4CE] dark:bg-[#422B1D] border border-[#5C3A21]/30 p-2.5"><dt className="text-[10px] font-black uppercase tracking-wide text-[#8C6239]">Tersimpan</dt><dd className="font-black mt-0.5">{u.savedCount}</dd></div>
                <div className="rounded-xl bg-[#EFE4CE] dark:bg-[#422B1D] border border-[#5C3A21]/30 p-2.5"><dt className="text-[10px] font-black uppercase tracking-wide text-[#8C6239]">Selesai</dt><dd className="font-black mt-0.5">{u.cookedCount}</dd></div>
                <div className="rounded-xl bg-[#EFE4CE] dark:bg-[#422B1D] border border-[#5C3A21]/30 p-2.5"><dt className="text-[10px] font-black uppercase tracking-wide text-[#8C6239]">XP</dt><dd className="font-black mt-0.5">{u.xp}</dd></div>
              </dl>
            </article>
          ))}
          <p className="text-xs font-bold text-[#8C6239]">Menampilkan {users.length} pengguna (maksimal 100 terbaru).</p>
        </div>
        <div className="hidden md:block rounded-2xl border border-[#5C3A21]/35 bg-[#FCF9F2] dark:bg-[#241912] shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[720px]">
              <thead>
                <tr className="bg-[#EFE4CE] dark:bg-[#422B1D] text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 font-black">Pengguna</th>
                  <th className="px-4 py-3 font-black">Email</th>
                  <th className="px-4 py-3 font-black">Bergabung</th>
                  <th className="px-4 py-3 font-black">Resep Tersimpan</th>
                  <th className="px-4 py-3 font-black">Selesai Masak</th>
                  <th className="px-4 py-3 font-black">XP</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t border-[#5C3A21]/15 align-top">
                    <td className="px-4 py-3">
                      <p className="font-bold">{u.displayName}</p>
                      {u.role === 'admin' && (
                        <span className="inline-block mt-1 text-[10px] font-black uppercase tracking-wider bg-[#C85A32]/15 text-[#C85A32] border border-[#C85A32]/50 rounded px-1.5 py-0.5">
                          Admin
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#5C3A21] dark:text-[#D9C8AA] break-all">{u.email}</td>
                    <td className="px-4 py-3 font-bold whitespace-nowrap">{formatAdminDate(u.createdAt)}</td>
                    <td className="px-4 py-3 font-bold">{u.savedCount}</td>
                    <td className="px-4 py-3 font-bold">{u.cookedCount}</td>
                    <td className="px-4 py-3 font-bold">{u.xp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-3 text-xs font-bold text-[#8C6239] border-t border-[#5C3A21]/15">
            Menampilkan {users.length} pengguna (maksimal 100 terbaru).
          </p>
        </div>
        </>
      )}
    </div>
  );
}
