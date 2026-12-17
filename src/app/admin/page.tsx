'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Users, MessageSquare, Star, ArrowRight, Sparkles, Clock } from 'lucide-react';
import { getAdminStatsAction, type AdminStats } from '@/actions/admin.actions';
import { getFreshIdToken, formatAdminDate } from '@/lib/admin-client';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const idToken = await getFreshIdToken();
    if (!idToken) {
      setError('Sesi login tidak ditemukan. Silakan login kembali di /admin/login.');
      setLoading(false);
      return;
    }
    const res = await getAdminStatsAction(idToken);
    if (!res.success || !res.stats) {
      setError(res.error || 'Gagal memuat statistik.');
    } else {
      setStats(res.stats);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="rounded-2xl border-2 border-[#5C3A21]/40 bg-[#FCF9F2] dark:bg-[#241912] p-8 text-center shadow-[4px_4px_0px_#2C1E16]">
        <p className="font-display font-black text-xl">Memuat statistik…</p>
        <p className="text-sm font-bold text-[#8C6239] mt-1">Mohon tunggu sebentar.</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="rounded-2xl border-2 border-[#B83B2B] bg-[#feece8] dark:bg-[#3d1409] p-6 shadow-[4px_4px_0px_#2C1E16]">
        <p className="font-display font-black text-xl text-[#B83B2B] dark:text-[#ffd3c7]">Tidak bisa memuat dasbor</p>
        <p className="text-sm font-bold text-[#5C3A21] dark:text-[#D9C8AA] mt-2">{error}</p>
        <button
          type="button"
          onClick={load}
          className="mt-4 min-h-11 px-4 py-2 rounded-xl bg-[#C85A32] text-white text-sm font-black border-2 border-[#2C1E16] shadow-[2px_2px_0px_#2C1E16]"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const cards = [
    { label: 'Total Resep', value: stats.totalRecipes, icon: BookOpen, href: '/admin/resep' },
    { label: 'Total Pengguna', value: stats.totalUsers, icon: Users, href: '/admin/pengguna' },
    { label: 'Total Komentar', value: stats.totalComments, icon: MessageSquare, href: '/admin/komentar' },
    { label: 'Rating Rata-rata', value: stats.avgRating.toFixed(1), icon: Star, href: '/admin/resep' },
  ];

  // null berarti counter Chef Rasa belum ada datanya atau gagal dibaca;
  // tampilkan apa adanya, jangan mengarang angka nol.
  const chatCards = [
    { label: 'Chat Chef Rasa Hari Ini (WIB)', value: stats.chatRequestsToday, icon: Sparkles },
    { label: 'Chat Chef Rasa Jam Ini (WIB)', value: stats.chatRequestsThisHour, icon: Clock },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-black text-3xl sm:text-4xl">Dashboard</h1>
        <p className="text-sm font-bold text-[#5C3A21] dark:text-[#D9C8AA] mt-1">
          Ringkasan isi Resepedia — resep, komentar, dan pengguna.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="min-w-0 rounded-2xl border-2 border-[#5C3A21]/50 bg-[#FCF9F2] dark:bg-[#241912] p-3 min-[420px]:p-4 sm:p-5 shadow-[4px_4px_0px_#2C1E16] hover:-translate-y-0.5 transition-transform"
            >
              <div className="w-10 h-10 rounded-xl bg-[#C85A32] text-white border-2 border-[#2C1E16] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <p className="font-display font-black text-2xl sm:text-3xl mt-3">{card.value}</p>
              <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wide sm:tracking-wider text-[#8C6239] mt-1 break-words">{card.label}</p>
            </Link>
          );
        })}
      </div>

      <section aria-label="Statistik Chef Rasa">
        <h2 className="font-display font-black text-xl">Chef Rasa</h2>
        <p className="text-sm font-bold text-[#5C3A21] dark:text-[#D9C8AA] mt-1">
          Permintaan chat yang tercatat counter rate limit (maks. 20/jam dan 100/hari per IP).
        </p>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 mt-3">
          {chatCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="min-w-0 rounded-2xl border-2 border-[#5C3A21]/50 bg-[#FCF9F2] dark:bg-[#241912] p-3 min-[420px]:p-4 sm:p-5 shadow-[4px_4px_0px_#2C1E16]"
              >
                <div className="w-10 h-10 rounded-xl bg-[#C85A32] text-white border-2 border-[#2C1E16] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                {card.value === null ? (
                  <p className="font-display font-black text-lg sm:text-xl mt-3 text-[#8C6239]">Belum ada data</p>
                ) : (
                  <p className="font-display font-black text-2xl sm:text-3xl mt-3">{card.value}</p>
                )}
                <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wide sm:tracking-wider text-[#8C6239] mt-1 break-words">{card.label}</p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid md:grid-cols-2 gap-3 sm:gap-4">
        <section className="rounded-2xl border-2 border-[#5C3A21]/50 bg-[#FCF9F2] dark:bg-[#241912] p-4 sm:p-5 shadow-[4px_4px_0px_#2C1E16] min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-black text-xl">Resep Terbaru</h2>
            <Link href="/admin/resep" className="min-h-11 px-2 -mr-2 text-sm font-bold text-[#C85A32] hover:underline inline-flex items-center gap-1 shrink-0">
              Semua resep <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {stats.latestRecipes.length === 0 ? (
            <p className="text-sm font-bold text-[#8C6239] mt-4">Belum ada resep.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {stats.latestRecipes.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-3 border-b border-[#5C3A21]/15 pb-3 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <Link href={`/resep/${r.slug}`} className="font-bold text-sm hover:text-[#C85A32] line-clamp-1">
                      {r.title}
                    </Link>
                    <p className="text-xs font-bold text-[#8C6239] mt-0.5">
                      {r.category} • {r.region} • {formatAdminDate(r.createdAt)}
                    </p>
                  </div>
                  <span className="text-xs font-black bg-[#EFE4CE] dark:bg-[#422B1D] rounded-lg border-2 border-[#5C3A21]/30 px-2 py-1 shrink-0">
                    ★ {r.rating.toFixed(1)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border-2 border-[#5C3A21]/50 bg-[#FCF9F2] dark:bg-[#241912] p-4 sm:p-5 shadow-[4px_4px_0px_#2C1E16] min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-black text-xl">Komentar Terbaru</h2>
            <Link href="/admin/komentar" className="min-h-11 px-2 -mr-2 text-sm font-bold text-[#C85A32] hover:underline inline-flex items-center gap-1 shrink-0">
              Semua komentar <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {stats.latestComments.length === 0 ? (
            <p className="text-sm font-bold text-[#8C6239] mt-4">Belum ada komentar.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {stats.latestComments.map((c) => (
                <li key={c.id} className="border-b border-[#5C3A21]/15 pb-3 last:border-0 last:pb-0">
                  <p className="text-sm font-bold line-clamp-2">“{c.text}”</p>
                  <p className="text-xs font-bold text-[#8C6239] mt-1">
                    {c.authorName} • di {c.recipeTitle} • {formatAdminDate(c.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
