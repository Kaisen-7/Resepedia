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
      <div className="card-archive p-8 text-center" role="status">
        <p className="archive-kicker">Panel Admin</p>
        <p className="type-h3 mt-1.5">Memuat statistik…</p>
        <p className="text-sm text-on-surface-variant mt-1">Mohon tunggu sebentar.</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="card-archive border-error bg-primary-fixed p-6" role="alert">
        <p className="type-h3 text-[#B83B2B] dark:text-[#ffd3c7]">Tidak bisa memuat dasbor</p>
        <p className="text-sm text-on-surface-variant mt-2">{error}</p>
        <button type="button" onClick={load} className="btn-primary mt-4 text-sm">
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
    <div className="space-y-8">
      <header>
        <p className="archive-kicker">Arsip Admin · Ringkasan</p>
        <h1 className="type-h2 mt-2">Dashboard</h1>
        <p className="type-lede text-on-surface-variant mt-2 max-w-2xl">
          Ringkasan isi Resepedia — resep, komentar, dan pengguna.
        </p>
        <div className="archive-rule mt-6" aria-hidden="true" />
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="card-archive-interactive min-w-0 p-4 sm:p-5"
            >
              <div className="w-10 h-10 rounded-full bg-primary-fixed text-primary flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <p className="font-display font-bold text-3xl sm:text-4xl mt-3 leading-none">{card.value}</p>
              <p className="archive-kicker text-on-surface-variant mt-2 break-words">{card.label}</p>
            </Link>
          );
        })}
      </div>

      <section aria-label="Statistik Chef Rasa">
        <p className="archive-kicker">Asisten AI</p>
        <h2 className="type-h3 mt-1.5">Chef Rasa</h2>
        <p className="text-sm text-on-surface-variant mt-1">
          Permintaan chat yang tercatat counter rate limit (maks. 20/jam dan 100/hari per IP).
        </p>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 mt-3">
          {chatCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="card-archive min-w-0 p-4 sm:p-5"
              >
                <div className="w-10 h-10 rounded-full bg-primary-fixed text-primary flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                {card.value === null ? (
                  <p className="font-display font-bold text-lg sm:text-xl mt-3 text-on-surface-variant">Belum ada data</p>
                ) : (
                  <p className="font-display font-bold text-3xl sm:text-4xl mt-3 leading-none">{card.value}</p>
                )}
                <p className="archive-kicker text-on-surface-variant mt-2 break-words">{card.label}</p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid md:grid-cols-2 gap-3 sm:gap-4">
        <section className="card-archive p-4 sm:p-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="type-h3">Resep Terbaru</h2>
            <Link href="/admin/resep" className="min-h-11 px-2 -mr-2 text-sm font-bold text-primary hover:underline inline-flex items-center gap-1 shrink-0">
              Semua resep <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {stats.latestRecipes.length === 0 ? (
            <p className="text-sm text-on-surface-variant mt-4">Belum ada resep.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {stats.latestRecipes.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-3 border-b border-outline-variant/60 pb-3 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <Link href={`/resep/${r.slug}`} className="font-bold text-sm hover:text-primary line-clamp-1">
                      {r.title}
                    </Link>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {r.category} • {r.region} • {formatAdminDate(r.createdAt)}
                    </p>
                  </div>
                  <span className="stamp-label text-accent shrink-0">
                    ★ {r.rating.toFixed(1)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card-archive p-4 sm:p-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="type-h3">Komentar Terbaru</h2>
            <Link href="/admin/komentar" className="min-h-11 px-2 -mr-2 text-sm font-bold text-primary hover:underline inline-flex items-center gap-1 shrink-0">
              Semua komentar <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {stats.latestComments.length === 0 ? (
            <p className="text-sm font-bold text-[#8C6239] mt-4">Belum ada komentar.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {stats.latestComments.map((c) => (
                <li key={c.id} className="border-b border-outline-variant/60 pb-3 last:border-0 last:pb-0">
                  <p className="text-sm font-bold line-clamp-2">“{c.text}”</p>
                  <p className="text-xs text-on-surface-variant mt-1">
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
