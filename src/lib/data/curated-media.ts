import { RecipeDocument } from '@/types/recipe.types';

/**
 * Kurasi media resep (2026-12-20).
 *
 * Foto lama berupa stok generik yang dipakai berulang dan sering tidak sesuai
 * hidangan; beberapa youtubeUrl menunjuk video hidangan lain, duplikat, atau
 * sudah tidak tersedia (404). Karena resep live berasal dari Firestore dan
 * tidak bisa ditulis dari sini, media yang sudah dikurasi diterapkan saat
 * dokumen dipetakan (lihat firestore-queries.ts). Hanya `image` dan
 * `youtubeUrl` yang diganti; field lain tidak disentuh.
 *
 * Foto: Wikimedia Commons (sumber + lisensi di docs/assets.md).
 * Video: judul diverifikasi via YouTube oEmbed agar sesuai hidangan.
 */

export interface CuratedMedia {
  /** customId seed / kemungkinan id dokumen Firestore */
  customId?: string;
  /** kata kunci judul ternormalisasi (huruf kecil, tanpa tanda baca) */
  titleKeywords: string[];
  image: string;
  youtubeId: string;
}

const thumb = (path: string) =>
  `https://thumb.wikimedia.org/wikipedia/commons/thumb/${path}`;
const embed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}`;

export const CURATED_MEDIA: CuratedMedia[] = [
  {
    customId: 'resep-rendang-sapi',
    titleKeywords: ['rendang'],
    image: thumb('7/70/Rendang_daging_sapi_asli_Padang.JPG/960px-Rendang_daging_sapi_asli_Padang.JPG'),
    youtubeId: 'fEpt5JX7nQc',
  },
  {
    customId: 'resep-gado-gado',
    titleKeywords: ['gado gado', 'gado-gado'],
    image: thumb('3/30/Gado-gado_in_Jakarta.JPG/960px-Gado-gado_in_Jakarta.JPG'),
    youtubeId: '5q0Fs62k3qw',
  },
  {
    customId: 'resep-sate-ayam-madura',
    titleKeywords: ['sate ayam'],
    image: thumb('8/8b/Sate_ayam-1.JPG/960px-Sate_ayam-1.JPG'),
    youtubeId: 'TejXE4oIeRg',
  },
  {
    customId: 'resep-sate-lilit-bali',
    titleKeywords: ['sate lilit'],
    image: thumb('d/df/Pork_Sate_Lilit_Bali_1.JPG/960px-Pork_Sate_Lilit_Bali_1.JPG'),
    youtubeId: 'TA5MJy8HVeU',
  },
  {
    customId: 'resep-papeda-ikan-kuah-kuning',
    titleKeywords: ['papeda'],
    image: thumb('6/68/Papeda%2C_Kuah_Kuning%2C_Ikan_Tude_Bakar_1.jpg/960px-Papeda%2C_Kuah_Kuning%2C_Ikan_Tude_Bakar_1.jpg'),
    youtubeId: '3Oh8-vJjw4c',
  },
  {
    customId: 'resep-sop-konro-makassar',
    titleKeywords: ['konro'],
    image: thumb('4/4a/Sop_Konro.JPG/960px-Sop_Konro.JPG'),
    youtubeId: 'CkBZYun1S_Y',
  },
  {
    customId: 'resep-soto-banjar',
    titleKeywords: ['soto banjar'],
    image: thumb('e/e4/Soto_Banjar_ketupat.jpg/960px-Soto_Banjar_ketupat.jpg'),
    youtubeId: 'A8O2UdrYtP8',
  },
  {
    customId: 'resep-mie-aceh-special',
    titleKeywords: ['mie aceh'],
    image: thumb('f/f4/Mie_Aceh_with_beef.jpg/960px-Mie_Aceh_with_beef.jpg'),
    youtubeId: 'OGtn3u23Yjw',
  },
  {
    customId: 'resep-es-cendol-dawet',
    titleKeywords: ['cendol', 'dawet'],
    image: thumb('f/f8/Jakarta_street-side_Es_Cendol_4.jpg/960px-Jakarta_street-side_Es_Cendol_4.jpg'),
    youtubeId: 'pR4W0nRrbCQ',
  },
  {
    customId: 'resep-es-teh-tarik',
    titleKeywords: ['teh tarik'],
    image: thumb('2/26/Teh_Tarik.jpg/960px-Teh_Tarik.jpg'),
    youtubeId: 'tc4YTmxQvE0',
  },
  {
    customId: 'resep-nasi-goreng-kampung',
    titleKeywords: ['nasi goreng'],
    image: thumb('c/c7/Nasi_Goreng_Kampung_%2811967588375%29.jpg/960px-Nasi_Goreng_Kampung_%2811967588375%29.jpg'),
    youtubeId: 'q9X1-i4h8kw',
  },
  {
    customId: 'resep-ayam-betutu-bali',
    titleKeywords: ['betutu'],
    image: thumb('f/f4/Ayam_Betutu.jpg/960px-Ayam_Betutu.jpg'),
    youtubeId: '8L2FdhuVbQM',
  },
  {
    customId: 'resep-soto-ayam-lamongan',
    titleKeywords: ['soto ayam lamongan', 'soto lamongan'],
    image: thumb('a/a3/Soto_Lamongan.jpg/960px-Soto_Lamongan.jpg'),
    youtubeId: 'ljKgmrjmqk4',
  },
  {
    customId: 'resep-pempek-palembang',
    titleKeywords: ['pempek'],
    image: thumb('c/ca/Pempek_Kuah_Cuko.jpg/960px-Pempek_Kuah_Cuko.jpg'),
    youtubeId: 'P1v2Tbza8_A',
  },
  {
    customId: 'resep-bakso-sapi-klasik',
    titleKeywords: ['bakso'],
    image: thumb('e/e6/Bakso_Daging_Sapi_2.jpg/960px-Bakso_Daging_Sapi_2.jpg'),
    youtubeId: 'gqcRtvIFArA',
  },
  {
    customId: 'resep-martabak-manis',
    titleKeywords: ['martabak manis', 'martabak'],
    image: thumb('9/9a/MartabakManis.JPG/960px-MartabakManis.JPG'),
    youtubeId: 'd7pvZvDfszE',
  },
  {
    customId: 'resep-ayam-goreng-lengkuas',
    titleKeywords: ['ayam goreng lengkuas', 'ayam goreng serundeng'],
    image: thumb('1/1b/Ayam_goreng_in_Jakarta.JPG/960px-Ayam_goreng_in_Jakarta.JPG'),
    youtubeId: 'QinXnt857XE',
  },
  {
    customId: 'resep-es-teler-klasik',
    titleKeywords: ['es teler', 'es teller'],
    image: thumb('4/48/Es_Teller_77.jpg/960px-Es_Teller_77.jpg'),
    youtubeId: 'TN3mXkp1Tl8',
  },
  {
    customId: 'resep-sambal-goreng-kentang-ati',
    titleKeywords: ['sambal goreng'],
    image: thumb('7/70/Sambal_Goreng_Kentang_Kering.jpg/960px-Sambal_Goreng_Kentang_Kering.jpg'),
    youtubeId: 'RNkzq46a-iY',
  },
  {
    customId: 'resep-ayam-taliwang-lombok',
    titleKeywords: ['taliwang'],
    image: thumb('4/4c/Ayam_bakar_khas_Taliwang_2.JPG/960px-Ayam_bakar_khas_Taliwang_2.JPG'),
    youtubeId: 'Iw_KY_HiQWo',
  },
  {
    // Resep live di luar seed: Rawon (foto lama data-URI unggahan, tanpa video).
    titleKeywords: ['rawon'],
    image: thumb('7/7e/Rawon_Setan.jpg/960px-Rawon_Setan.jpg'),
    youtubeId: 'XYev1tljzUE',
  },
];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function findCuratedMedia(recipe: {
  id?: string | null;
  slug?: string | null;
  title?: string | null;
}): CuratedMedia | null {
  const id = recipe.id || '';
  const slug = normalize(recipe.slug || '');
  const title = normalize(recipe.title || '');

  for (const media of CURATED_MEDIA) {
    if (media.customId && id === media.customId) return media;
  }
  for (const media of CURATED_MEDIA) {
    const keywords = media.titleKeywords.map(normalize);
    if (keywords.some((k) => title.includes(k) || slug.includes(k))) {
      return media;
    }
  }
  return null;
}

/** Ganti image + youtubeUrl dengan media kurasi bila resep dikenal. */
export function applyCuratedMedia<T extends Partial<RecipeDocument>>(recipe: T): T {
  const media = findCuratedMedia(recipe);
  if (!media) return recipe;
  return {
    ...recipe,
    image: media.image,
    youtubeUrl: embed(media.youtubeId),
  };
}
