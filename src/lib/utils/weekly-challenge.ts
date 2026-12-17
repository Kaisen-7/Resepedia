/**
 * Tantangan Mingguan (Paket 4) — deterministik dari tanggal, tanpa backend.
 *
 * Tantangan berganti tiap minggu ISO: indeks =
 * (tahunISO * 53 + nomorMingguISO) mod jumlah tantangan. Semua pengunjung
 * melihat tantangan yang sama pada minggu yang sama, dan tidak ada data
 * yang disimpan ke server (progres "sudah kucoba" hanya lokal di browser).
 */

export interface WeeklyChallenge {
  id: string;
  titleId: string;
  titleEn: string;
  descriptionId: string;
  descriptionEn: string;
  /** Slug daerah terkait untuk tautan /daerah/[slug], bila ada. */
  regionSlug?: string;
  regionLabelId?: string;
  regionLabelEn?: string;
}

export const WEEKLY_CHALLENGES: WeeklyChallenge[] = [
  {
    id: 'rendang-sabar',
    titleId: 'Misi Rendang Sabar',
    titleEn: 'The Patient Rendang Mission',
    descriptionId:
      'Masak satu hidangan bersantan yang dimasak perlahan sampai bumbunya meresap dan berminyak, khas dapur Sumatra.',
    descriptionEn:
      'Cook one slow-simmered coconut-milk dish until the spices soak in and the oil separates, Sumatra style.',
    regionSlug: 'sumatra',
    regionLabelId: 'Sumatra',
    regionLabelEn: 'Sumatra',
  },
  {
    id: 'sambal-matah',
    titleId: 'Sambal Matah Segar',
    titleEn: 'Fresh Sambal Matah',
    descriptionId:
      'Racik sambal mentah iris khas Bali dan sajikan dengan lauk panggang atau ayam suwir minggu ini.',
    descriptionEn:
      'Slice up Bali-style raw sambal matah and serve it with grilled protein or shredded chicken this week.',
    regionSlug: 'bali',
    regionLabelId: 'Bali',
    regionLabelEn: 'Bali',
  },
  {
    id: 'soto-rumahan',
    titleId: 'Soto Rumahan Hangat',
    titleEn: 'Cozy Homemade Soto',
    descriptionId:
      'Buat semangkuk soto kuah bening atau santan dengan pelengkap lengkap: telur, perkedel, dan sambal.',
    descriptionEn:
      'Make a bowl of clear or coconut soto with the full set of sides: egg, perkedel, and sambal.',
    regionSlug: 'jawa',
    regionLabelId: 'Jawa',
    regionLabelEn: 'Java',
  },
  {
    id: 'woku-pedas',
    titleId: 'Woku Pedas Sulawesi',
    titleEn: 'Spicy Sulawesi Woku',
    descriptionId:
      'Coba masakan bumbu woku yang harum kemangi dan pedas segar, misalnya ayam atau ikan woku.',
    descriptionEn:
      'Try a fragrant, fiery woku dish with basil, such as chicken or fish woku from Sulawesi.',
    regionSlug: 'sulawesi',
    regionLabelId: 'Sulawesi',
    regionLabelEn: 'Sulawesi',
  },
  {
    id: 'soto-banjar',
    titleId: 'Aroma Soto Banjar',
    titleEn: 'Soto Banjar Aroma',
    descriptionId:
      'Masak soto Banjar dengan rempah hangat seperti kayu manis dan cengkih, khas Kalimantan Selatan.',
    descriptionEn:
      'Cook Soto Banjar with warm spices like cinnamon and cloves, a South Kalimantan classic.',
    regionSlug: 'kalimantan',
    regionLabelId: 'Kalimantan',
    regionLabelEn: 'Kalimantan',
  },
  {
    id: 'kuah-kuning',
    titleId: 'Kuah Kuning Timur',
    titleEn: 'Eastern Yellow Broth',
    descriptionId:
      'Sajikan ikan kuah kuning segar ala Papua dan Maluku, dengan perasan jeruk nipis di akhir.',
    descriptionEn:
      'Serve fresh yellow-broth fish in Papua and Maluku style, finished with a squeeze of lime.',
    regionSlug: 'papua',
    regionLabelId: 'Papua',
    regionLabelEn: 'Papua',
  },
  {
    id: 'tempe-naik-kelas',
    titleId: 'Tempe Naik Kelas',
    titleEn: 'Tempeh, Leveled Up',
    descriptionId:
      'Olah tempe jadi hidangan utama yang istimewa minggu ini — misalnya tempe bacem, kering tempe, atau steak tempe.',
    descriptionEn:
      'Turn tempeh into a special main dish this week — bacem, kering tempe, or a tempeh steak.',
    regionSlug: 'jawa',
    regionLabelId: 'Jawa',
    regionLabelEn: 'Java',
  },
  {
    id: 'jajanan-pasar',
    titleId: 'Jajanan Pasar Sendiri',
    titleEn: 'Homemade Market Snacks',
    descriptionId:
      'Buat satu jajanan pasar tradisional dari nol, seperti klepon, onde-onde, atau kue lapis.',
    descriptionEn:
      'Make one traditional market snack from scratch, such as klepon, onde-onde, or kue lapis.',
  },
  {
    id: 'sambal-andalan',
    titleId: 'Sambal Andalan Baru',
    titleEn: 'A New Signature Sambal',
    descriptionId:
      'Racik satu sambal daerah yang belum pernah kamu buat — terasi, dabu-dabu, rica-rica, atau sambal bawang.',
    descriptionEn:
      'Pound one regional sambal you have never made — terasi, dabu-dabu, rica-rica, or sambal bawang.',
  },
  {
    id: 'sayur-asem-segar',
    titleId: 'Semangkuk yang Segar',
    titleEn: 'A Bowl of Freshness',
    descriptionId:
      'Masak sayur berkuah asam segar minggu ini, seperti sayur asem atau garang asem, dan nikmati selagi hangat.',
    descriptionEn:
      'Cook a fresh sour vegetable soup this week, like sayur asem or garang asem, and enjoy it warm.',
    regionSlug: 'jawa',
    regionLabelId: 'Jawa',
    regionLabelEn: 'Java',
  },
];

/** Nomor minggu ISO-8601 dan tahun ISO untuk sebuah tanggal (waktu lokal). */
export function getIsoWeek(date: Date): { isoYear: number; isoWeek: number } {
  // Salin ke tengah hari UTC agar tidak tergeser zona waktu/DST.
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  // Kamis pada minggu yang sama menentukan tahun ISO.
  const dayNum = d.getUTCDay() || 7; // Senin=1 ... Minggu=7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const isoYear = d.getUTCFullYear();
  const yearStart = Date.UTC(isoYear, 0, 1);
  const isoWeek = Math.ceil(((d.getTime() - yearStart) / 86400000 + 1) / 7);
  return { isoYear, isoWeek };
}

export interface WeeklyChallengeSelection {
  challenge: WeeklyChallenge;
  isoYear: number;
  isoWeek: number;
  /** Kunci unik minggu ini, mis. "2026-W51" (untuk progres lokal). */
  weekKey: string;
}

export function getWeeklyChallenge(date: Date = new Date()): WeeklyChallengeSelection {
  const { isoYear, isoWeek } = getIsoWeek(date);
  const index = (isoYear * 53 + isoWeek) % WEEKLY_CHALLENGES.length;
  return {
    challenge: WEEKLY_CHALLENGES[index],
    isoYear,
    isoWeek,
    weekKey: `${isoYear}-W${String(isoWeek).padStart(2, '0')}`,
  };
}
