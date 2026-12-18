'use client';

import React, { useMemo } from 'react';
import { ChefHat, Crown, Medal, Trophy } from 'lucide-react';
import type { Recipe } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import Reveal from '@/components/motion/Reveal';

/**
 * Papan Peringkat Kontributor (Paket 4) — maks. 5 penulis resep terbanyak
 * dari data resep yang sudah dimuat halaman Eksplorasi.
 *
 * Resep seed/sistem dikecualikan: `isDefault` true, tanpa authorId, atau
 * authorName sistem ("Resepedia Official" / "Chef Resepedia"). Bila tidak
 * ada kontributor komunitas sama sekali, bagian ini tidak ditampilkan
 * (tidak mengarang nama).
 */

const SYSTEM_AUTHOR_NAMES = new Set(['resepedia official', 'chef resepedia']);

export interface ContributorRow {
  key: string;
  name: string;
  count: number;
}

export function topContributors(recipes: Recipe[], limit = 5): ContributorRow[] {
  const byAuthor = new Map<string, ContributorRow>();
  for (const recipe of recipes) {
    if (recipe.isDefault) continue;
    const authorId = (recipe.authorId || '').trim();
    const authorName = (recipe.authorName || '').trim();
    if (!authorId || !authorName) continue;
    if (SYSTEM_AUTHOR_NAMES.has(authorName.toLowerCase())) continue;
    const existing = byAuthor.get(authorId);
    if (existing) {
      existing.count += 1;
    } else {
      byAuthor.set(authorId, { key: authorId, name: authorName, count: 1 });
    }
  }
  return Array.from(byAuthor.values())
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

const RANK_STYLES = [
  { icon: Crown, badge: 'bg-kunyit-500 text-wood-900' },
  { icon: Medal, badge: 'bg-[#C0C7CE] text-wood-900' },
  { icon: Medal, badge: 'bg-[#C08552] text-white' },
];

export default function ContributorLeaderboard({ recipes }: { recipes: Recipe[] }) {
  const { language } = useLanguage();
  const contributors = useMemo(() => topContributors(recipes), [recipes]);

  if (contributors.length === 0) return null;

  const en = language === 'en';

  return (
    <section
      aria-label={en ? 'Top recipe contributors' : 'Kontributor resep teratas'}
      className="card-archive space-y-5 p-5 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface-container text-accent">
          <Trophy className="h-5 w-5" aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="archive-kicker">
            {en ? 'Archive · Contributors' : 'Arsip · Kontributor'}
          </p>
          <h2 className="type-h3 mt-1 text-on-surface">
            {en ? 'Top Contributors' : 'Papan Peringkat Kontributor'}
          </h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            {en
              ? 'Community chefs with the most published recipes.'
              : 'Koki komunitas dengan resep terbit terbanyak.'}
          </p>
        </div>
      </div>

      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {contributors.map((contributor, idx) => {
          const rank = RANK_STYLES[idx];
          const RankIcon = rank?.icon || ChefHat;
          return (
            <Reveal as="li" key={contributor.key} delay={idx * 60} className="min-w-0">
            <div className="card-lift flex h-full min-w-0 items-center gap-3 rounded-xl border border-outline-variant/70 bg-surface-container/50 p-3">
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-mono text-sm font-bold ${
                  rank ? rank.badge : 'bg-surface-container-low text-on-surface-variant'
                }`}
                aria-label={en ? `Rank ${idx + 1}` : `Peringkat ${idx + 1}`}
              >
                {rank ? <RankIcon className="h-4 w-4" aria-hidden /> : idx + 1}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-on-surface">
                  {contributor.name}
                </span>
                <span className="block font-mono text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                  {contributor.count} {en ? (contributor.count === 1 ? 'recipe' : 'recipes') : 'resep'}
                </span>
              </span>
            </div>
            </Reveal>
          );
        })}
      </ol>
    </section>
  );
}
