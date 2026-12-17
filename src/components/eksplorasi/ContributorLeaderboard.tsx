'use client';

import React, { useMemo } from 'react';
import { ChefHat, Crown, Medal, Trophy } from 'lucide-react';
import type { Recipe } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';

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
  { icon: Crown, badge: 'bg-[#D99B26] text-[#2C1E16]' },
  { icon: Medal, badge: 'bg-[#C0C7CE] text-[#2C1E16]' },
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
      className="bg-[#FCF9F2] dark:bg-[#241912] rounded-2xl p-4 sm:p-6 border-[3px] border-[#5C3A21] dark:border-[#8C6239] shadow-[5px_5px_0px_#2C1E16] space-y-4"
    >
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 shrink-0 rounded-xl bg-[#D99B26] text-[#2C1E16] flex items-center justify-center border-2 border-[#2C1E16]">
          <Trophy className="w-4.5 h-4.5" />
        </div>
        <div className="min-w-0">
          <h2 className="font-display font-black text-base sm:text-lg text-[#2C1E16] dark:text-[#F6EFE2]">
            {en ? 'Top Contributors' : 'Papan Peringkat Kontributor'}
          </h2>
          <p className="text-xs text-[#5C3A21] dark:text-[#D9C8AA]">
            {en
              ? 'Community chefs with the most published recipes.'
              : 'Koki komunitas dengan resep terbit terbanyak.'}
          </p>
        </div>
      </div>

      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {contributors.map((contributor, idx) => {
          const rank = RANK_STYLES[idx];
          const RankIcon = rank?.icon || ChefHat;
          return (
            <li
              key={contributor.key}
              className="flex items-center gap-3 p-3 rounded-xl bg-[#EFE4CE] dark:bg-[#2C1E16] border-2 border-[#5C3A21]/30 min-w-0"
            >
              <span
                className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center border-2 border-[#2C1E16] font-black text-xs ${
                  rank ? rank.badge : 'bg-[#FCF9F2] dark:bg-[#422B1D] text-[#5C3A21] dark:text-[#D9C8AA]'
                }`}
                aria-label={en ? `Rank ${idx + 1}` : `Peringkat ${idx + 1}`}
              >
                {rank ? <RankIcon className="w-4 h-4" /> : idx + 1}
              </span>
              <span className="min-w-0">
                <span className="block font-black text-sm text-[#2C1E16] dark:text-[#F6EFE2] truncate">
                  {contributor.name}
                </span>
                <span className="block text-xs font-bold text-[#8C6239] dark:text-[#D1A67B]">
                  {contributor.count} {en ? (contributor.count === 1 ? 'recipe' : 'recipes') : 'resep'}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
