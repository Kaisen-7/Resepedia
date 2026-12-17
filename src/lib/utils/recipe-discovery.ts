import type { Recipe } from '@/types';

/**
 * Utilitas penemuan resep (Paket 3): slug daerah, daftar wilayah dari data
 * yang benar-benar ada, dan parsing waktu memasak yang aman.
 *
 * Field waktu resep bertipe string bebas (mis. "30 Mins", "4 Hours",
 * "15 Mnt", "1 jam 30 menit"), jadi parsing di sini defensif: nilai yang
 * tidak bisa dipahami menghasilkan `null`, bukan tebakan.
 */

export interface RegionSummary {
  /** Slug aman untuk URL: lowercase, hanya [a-z0-9-]. */
  slug: string;
  /** Nama wilayah apa adanya dari data resep pertama yang cocok. */
  name: string;
  count: number;
}

/** "Nusa Tenggara Barat" -> "nusa-tenggara-barat"; karakter lain dibuang. */
export function slugifyRegion(region: string): string {
  return (region || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Daftar wilayah unik dari resep yang ada, urut jumlah resep terbanyak lalu
 * nama. Dua nama wilayah yang slug-nya sama (mis. "Jawa Barat" dan
 * "Jawa-Barat") digabung ke satu slug agar URL-nya tidak bentrok.
 */
export function listRegions(recipes: Pick<Recipe, 'region'>[]): RegionSummary[] {
  const bySlug = new Map<string, RegionSummary>();
  for (const recipe of recipes) {
    const name = (recipe.region || '').trim();
    if (!name) continue;
    const slug = slugifyRegion(name);
    if (!slug) continue;
    const existing = bySlug.get(slug);
    if (existing) {
      existing.count += 1;
    } else {
      bySlug.set(slug, { slug, name, count: 1 });
    }
  }
  return Array.from(bySlug.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  );
}

/** Resep yang wilayahnya cocok dengan slug daerah (perbandingan via slug). */
export function recipesForRegionSlug<T extends Pick<Recipe, 'region'>>(
  recipes: T[],
  slug: string
): T[] {
  const target = slugifyRegion(slug);
  if (!target) return [];
  return recipes.filter((recipe) => slugifyRegion(recipe.region || '') === target);
}

const HOUR_UNITS = new Set(['jam', 'hour', 'hours', 'hr', 'hrs', 'h']);
const MINUTE_UNITS = new Set(['menit', 'min', 'mins', 'mnt', 'm']);

/**
 * Ubah string durasi bebas menjadi menit, atau `null` bila tidak terbaca.
 * Mendukung "30 Mins", "15 Mnt", "4 Hours", "1 jam 30 menit", "1,5 jam",
 * rentang "30-45 menit" (diambil batas atas), angka polos "45" (menit),
 * dan ISO-8601 "PT1H30M".
 */
export function parseDurationMinutes(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  if (typeof value !== 'string') return null;

  const raw = value.trim().toLowerCase();
  if (!raw) return null;

  const iso = raw.match(/^pt(?:(\d+(?:[.,]\d+)?)h)?(?:(\d+(?:[.,]\d+)?)m)?$/);
  if (iso && (iso[1] || iso[2])) {
    const hours = iso[1] ? parseFloat(iso[1].replace(',', '.')) : 0;
    const minutes = iso[2] ? parseFloat(iso[2].replace(',', '.')) : 0;
    return hours * 60 + minutes;
  }

  // Rentang "30-45 menit" / "1 - 2 jam": pakai batas atasnya saja.
  const normalized = raw.replace(
    /(\d+(?:[.,]\d+)?)\s*[-–—]\s*(\d+(?:[.,]\d+)?)/g,
    '$2'
  );

  const parts = Array.from(
    normalized.matchAll(/(\d+(?:[.,]\d+)?)\s*([a-z]+)?/g)
  ).filter((match) => match[1]);
  if (parts.length === 0) return null;

  let total = 0;
  let sawUnit = false;
  for (const [, amountText, unit] of parts) {
    const amount = parseFloat(amountText.replace(',', '.'));
    if (!Number.isFinite(amount)) return null;
    if (!unit) {
      // Angka tanpa satuan hanya masuk akal sebagai menit bila berdiri
      // sendiri ("45") atau mengikuti bagian bersatuan yang jelas.
      total += amount;
      continue;
    }
    if (HOUR_UNITS.has(unit)) {
      total += amount * 60;
      sawUnit = true;
    } else if (MINUTE_UNITS.has(unit)) {
      total += amount;
      sawUnit = true;
    } else {
      // Satuan tidak dikenal (mis. "2 porsi") -> jangan menebak.
      return null;
    }
  }

  if (!sawUnit && parts.length > 1) return null;
  return total;
}

/**
 * Total waktu resep (persiapan + memasak) dalam menit.
 * Mengembalikan `null` bila tidak ada data waktu sama sekali, atau bila ada
 * field waktu terisi tetapi tidak bisa di-parse — resep seperti itu hanya
 * tampil pada filter waktu "Semua".
 */
export function getRecipeTotalMinutes(
  recipe: Pick<Recipe, 'prepTime' | 'cookTime'>
): number | null {
  const fields = [recipe.prepTime, recipe.cookTime].filter(
    (field) => typeof field === 'string' && field.trim() !== ''
  );
  if (fields.length === 0) return null;

  let total = 0;
  for (const field of fields) {
    const minutes = parseDurationMinutes(field);
    if (minutes === null) return null;
    total += minutes;
  }
  return total;
}

export type CookingTimeFilter = 'all' | 'le30' | 'le60' | 'gt60';

export function matchesCookingTimeFilter(
  recipe: Pick<Recipe, 'prepTime' | 'cookTime'>,
  filter: CookingTimeFilter
): boolean {
  if (filter === 'all') return true;
  const total = getRecipeTotalMinutes(recipe);
  if (total === null) return false;
  if (filter === 'le30') return total <= 30;
  if (filter === 'le60') return total <= 60;
  return total > 60;
}
