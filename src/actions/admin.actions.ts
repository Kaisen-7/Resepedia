'use server';

import { revalidatePath } from 'next/cache';
import { adminAuth, adminDb, hasAdminCredentials, isAdminEmail } from '@/lib/firebase/admin';
import { getChatUsageStats } from '@/lib/chat-rate-limit';

/**
 * Admin Actions — Resepedia
 *
 * SEMUA action di file ini WAJIB memverifikasi ID token Firebase lewat
 * Admin Auth (verifyIdToken) lalu memeriksa email hasil verifikasi ada di
 * ADMIN_EMAILS. Jangan pernah percaya uid/email yang dikirim client tanpa
 * token — token adalah satu-satunya bukti login yang diperiksa server.
 *
 * Admin bekerja via Admin SDK, yang melewati (bypass) Firestore Rules.
 * Karena itu Firestore Rules untuk client TIDAK diubah: pengguna biasa
 * tetap hanya bisa mengedit/menghapus resep miliknya sendiri.
 * Lihat komentar di firestore.rules dan docs/ADMIN.md.
 */

export interface AdminIdentity {
  isAdmin: boolean;
  email: string | null;
  uid: string | null;
  error?: string;
}

export interface AdminRecipeRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  region: string;
  difficulty: string;
  rating: number;
  ratingCount: number;
  authorName: string;
  authorId: string | null;
  isDefault: boolean;
  createdAt: number;
}

export interface AdminCommentRow {
  id: string;
  recipeId: string;
  recipeTitle: string;
  authorId: string;
  authorName: string;
  authorAvatar: string | null;
  text: string;
  rating: number | null;
  helpfulCount: number;
  createdAt: number;
}

export interface AdminUserRow {
  id: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  role: 'admin' | 'user' | null;
  savedCount: number;
  cookedCount: number;
  xp: number;
  createdAt: number;
}

export interface AdminStats {
  totalRecipes: number;
  totalUsers: number;
  totalComments: number;
  avgRating: number;
  /** Permintaan chat Chef Rasa hari ini (WIB); null = belum ada data/gagal. */
  chatRequestsToday: number | null;
  /** Permintaan chat Chef Rasa jam ini (WIB); null = belum ada data/gagal. */
  chatRequestsThisHour: number | null;
  latestRecipes: AdminRecipeRow[];
  latestComments: AdminCommentRow[];
}

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toMillis(value: unknown): number {
  if (typeof value === 'number') return value;
  if (value && typeof value === 'object') {
    const v = value as { _seconds?: number; seconds?: number };
    if (typeof v._seconds === 'number') return v._seconds * 1000;
    if (typeof v.seconds === 'number') return v.seconds * 1000;
  }
  return 0;
}

export async function verifyAdminAction(idToken: string): Promise<AdminIdentity> {
  if (!idToken) {
    return { isAdmin: false, email: null, uid: null, error: 'Sesi login tidak ditemukan. Silakan login kembali.' };
  }
  if (!hasAdminCredentials || !adminDb || !adminAuth) {
    return {
      isAdmin: false,
      email: null,
      uid: null,
      error: 'Kredensial admin server belum dikonfigurasi. Periksa FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY di server.',
    };
  }
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const email = (decoded.email || '').toLowerCase();
    if (!email || !isAdminEmail(email)) {
      return { isAdmin: false, email: email || null, uid: decoded.uid, error: 'Akun ini bukan admin.' };
    }
    return { isAdmin: true, email, uid: decoded.uid };
  } catch {
    return { isAdmin: false, email: null, uid: null, error: 'Sesi login tidak valid atau sudah kedaluwarsa. Silakan login kembali.' };
  }
}

/** Helper internal: kembalikan identity bila admin, null bila bukan (beserta error). */
async function requireAdmin(idToken: string): Promise<AdminIdentity> {
  return verifyAdminAction(idToken);
}

function mapRecipeDoc(doc: FirebaseFirestore.QueryDocumentSnapshot): AdminRecipeRow {
  const d = doc.data();
  return {
    id: doc.id,
    slug: String(d.slug || doc.id),
    title: String(d.title || '(Tanpa judul)'),
    description: String(d.description || ''),
    category: String(d.category || '-'),
    region: String(d.region || '-'),
    difficulty: String(d.difficulty || '-'),
    rating: toNumber(d.rating, 0),
    ratingCount: toNumber(d.ratingCount, 0),
    authorName: String(d.authorName || 'Chef Resepedia'),
    authorId: (d.authorId as string | null) ?? null,
    isDefault: Boolean(d.isDefault),
    createdAt: toMillis(d.createdAt),
  };
}

async function recipeTitleMap(recipeIds: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const unique = Array.from(new Set(recipeIds.filter(Boolean)));
  // Lookup satu per satu (jumlah komentar per halaman kecil); hindari
  // query `in` yang dibatasi 30 dokumen per panggilan.
  for (const recipeId of unique) {
    try {
      const snap = await adminDb.collection('recipes').doc(recipeId).get();
      if (snap.exists) {
        const data = snap.data();
        map.set(recipeId, String(data?.title || recipeId));
      } else {
        map.set(recipeId, recipeId);
      }
    } catch {
      map.set(recipeId, recipeId);
    }
  }
  return map;
}

function mapCommentDoc(
  data: Record<string, unknown>,
  id: string,
  recipeId: string,
  titles: Map<string, string>
): AdminCommentRow {
  return {
    id,
    recipeId,
    recipeTitle: titles.get(recipeId) || recipeId,
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || 'Chef Tamu'),
    authorAvatar: (data.authorAvatar as string | null) ?? null,
    text: String(data.text || ''),
    rating: typeof data.rating === 'number' ? data.rating : null,
    helpfulCount: toNumber(data.helpfulCount, 0),
    createdAt: toMillis(data.createdAt),
  };
}

function commentRecipeId(doc: FirebaseFirestore.QueryDocumentSnapshot): string {
  const d = doc.data();
  return String(d.recipeId || doc.ref.parent.parent?.id || '');
}

export async function getAdminStatsAction(
  idToken: string
): Promise<{ success: boolean; stats?: AdminStats; error?: string }> {
  const admin = await requireAdmin(idToken);
  if (!admin.isAdmin) return { success: false, error: admin.error || 'Akun ini bukan admin.' };
  try {
    const [recipesSnap, recipesCount, usersCount, commentsCount, commentsSnap] = await Promise.all([
      adminDb.collection('recipes').orderBy('createdAt', 'desc').limit(100).get(),
      adminDb.collection('recipes').count().get(),
      adminDb.collection('users').count().get(),
      adminDb.collectionGroup('comments').count().get(),
      adminDb.collectionGroup('comments').limit(500).get(),
    ]);

    const recipes = recipesSnap.docs.map(mapRecipeDoc);
    const totalRecipes = recipesCount.data().count;
    const totalUsers = usersCount.data().count;
    const totalComments = commentsCount.data().count;

    let weightedSum = 0;
    let weightedCount = 0;
    for (const r of recipes) {
      weightedSum += r.rating * r.ratingCount;
      weightedCount += r.ratingCount;
    }
    const avgRating = weightedCount > 0 ? Number((weightedSum / weightedCount).toFixed(1)) : 0;

    const latestRecipes = recipes.slice(0, 5);

    const commentDocs = commentsSnap.docs
      .map((d) => ({
        data: d.data() as Record<string, unknown>,
        id: d.id,
        recipeId: commentRecipeId(d),
      }))
      .sort((a, b) => toMillis(b.data.createdAt) - toMillis(a.data.createdAt))
      .slice(0, 5);
    const titles = await recipeTitleMap(commentDocs.map((c) => c.recipeId));
    const latestComments = commentDocs.map((c) =>
      mapCommentDoc(c.data, c.id, c.recipeId, titles)
    );

    // Statistik Chef Rasa dari counter rate limit (collection
    // chat_rate_limits, hanya Admin SDK). Kegagalan/kosong menghasilkan
    // null agar dashboard menampilkan "belum ada data", bukan angka
    // karangan, dan tidak menggagalkan statistik lain.
    const chatUsage = await getChatUsageStats();

    return {
      success: true,
      stats: {
        totalRecipes,
        totalUsers,
        totalComments,
        avgRating,
        chatRequestsToday: chatUsage.today,
        chatRequestsThisHour: chatUsage.thisHour,
        latestRecipes,
        latestComments,
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memuat statistik admin.';
    return { success: false, error: message };
  }
}

export async function listRecipesAdminAction(
  idToken: string,
  searchQuery?: string
): Promise<{ success: boolean; recipes?: AdminRecipeRow[]; error?: string }> {
  const admin = await requireAdmin(idToken);
  if (!admin.isAdmin) return { success: false, error: admin.error || 'Akun ini bukan admin.' };
  try {
    const snap = await adminDb.collection('recipes').orderBy('createdAt', 'desc').limit(100).get();
    let recipes = snap.docs.map(mapRecipeDoc);
    const q = (searchQuery || '').trim().toLowerCase();
    if (q) {
      recipes = recipes.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.authorName.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q)
      );
    }
    return { success: true, recipes };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memuat daftar resep.';
    return { success: false, error: message };
  }
}

export async function deleteRecipeAdminAction(
  idToken: string,
  recipeId: string
): Promise<{ success: boolean; error?: string }> {
  const admin = await requireAdmin(idToken);
  if (!admin.isAdmin) return { success: false, error: admin.error || 'Akun ini bukan admin.' };
  if (!recipeId) return { success: false, error: 'ID resep tidak ditemukan.' };
  try {
    // Hapus juga subkoleksi komentar resep ini agar tidak jadi data yatim.
    const commentsSnap = await adminDb
      .collection('recipes')
      .doc(recipeId)
      .collection('comments')
      .limit(100)
      .get();
    const batch = adminDb.batch();
    commentsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(adminDb.collection('recipes').doc(recipeId));
    await batch.commit();

    revalidatePath('/admin');
    revalidatePath('/admin/resep');
    revalidatePath('/');
    revalidatePath('/eksplorasi');
    revalidatePath('/koleksi');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus resep.';
    return { success: false, error: message };
  }
}

export async function listCommentsAdminAction(
  idToken: string
): Promise<{ success: boolean; comments?: AdminCommentRow[]; error?: string }> {
  const admin = await requireAdmin(idToken);
  if (!admin.isAdmin) return { success: false, error: admin.error || 'Akun ini bukan admin.' };
  try {
    // Tanpa orderBy di collectionGroup: mengurutkan di memori agar tidak
    // butuh composite index baru di Firestore.
    const snap = await adminDb.collectionGroup('comments').limit(200).get();
    const titles = await recipeTitleMap(snap.docs.map((d) => commentRecipeId(d)));
    const comments = snap.docs
      .map((d) => mapCommentDoc(d.data() as Record<string, unknown>, d.id, commentRecipeId(d), titles))
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 100);
    return { success: true, comments };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memuat daftar komentar.';
    return { success: false, error: message };
  }
}

export async function deleteCommentAdminAction(
  idToken: string,
  recipeId: string,
  commentId: string
): Promise<{ success: boolean; error?: string }> {
  const admin = await requireAdmin(idToken);
  if (!admin.isAdmin) return { success: false, error: admin.error || 'Akun ini bukan admin.' };
  if (!recipeId || !commentId) return { success: false, error: 'ID resep atau komentar tidak ditemukan.' };
  try {
    await adminDb
      .collection('recipes')
      .doc(recipeId)
      .collection('comments')
      .doc(commentId)
      .delete();
    revalidatePath('/admin');
    revalidatePath('/admin/komentar');
    revalidatePath(`/resep/${recipeId}`);
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus komentar.';
    return { success: false, error: message };
  }
}

export async function listUsersAdminAction(
  idToken: string,
  searchQuery?: string
): Promise<{ success: boolean; users?: AdminUserRow[]; error?: string }> {
  const admin = await requireAdmin(idToken);
  if (!admin.isAdmin) return { success: false, error: admin.error || 'Akun ini bukan admin.' };
  try {
    const snap = await adminDb.collection('users').orderBy('createdAt', 'desc').limit(100).get();
    let users: AdminUserRow[] = snap.docs.map((doc) => {
      const d = doc.data();
      const saved = Array.isArray(d.savedRecipeIds) ? d.savedRecipeIds : [];
      const cooked = Array.isArray(d.cookedRecipeIds) ? d.cookedRecipeIds : [];
      return {
        id: doc.id,
        displayName: String(d.displayName || 'Chef Resepedia'),
        email: String(d.email || '-'),
        avatarUrl: (d.avatarUrl as string | null) ?? null,
        role: d.role === 'admin' ? 'admin' : d.role === 'user' ? 'user' : null,
        savedCount: saved.length,
        cookedCount: cooked.length,
        xp: toNumber(d.xp, 0),
        createdAt: toMillis(d.createdAt),
      };
    });
    const q = (searchQuery || '').trim().toLowerCase();
    if (q) {
      users = users.filter(
        (u) => u.displayName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    }
    return { success: true, users };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memuat daftar pengguna.';
    return { success: false, error: message };
  }
}

/* ------------------------------------------------------------------ */
/* Laporan pengguna (Paket 4) — collection `reports`.                  */
/* Client hanya boleh create (lihat firestore.rules); baca/ubah/hapus  */
/* laporan hanya lewat action admin di bawah ini (Admin SDK).          */
/* ------------------------------------------------------------------ */

export interface AdminReportRow {
  id: string;
  type: 'recipe' | 'comment';
  targetId: string;
  recipeSlug: string;
  recipeTitle: string;
  commentText: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  status: 'open' | 'resolved';
  createdAt: number;
  resolvedAt: number;
}

function isValidReportId(reportId: string): boolean {
  return (
    typeof reportId === 'string' &&
    reportId.trim().length > 0 &&
    reportId.trim().length <= 128 &&
    !reportId.includes('/')
  );
}

function mapReportDoc(doc: FirebaseFirestore.QueryDocumentSnapshot): AdminReportRow {
  const d = doc.data();
  return {
    id: doc.id,
    type: d.type === 'comment' ? 'comment' : 'recipe',
    targetId: String(d.targetId || ''),
    recipeSlug: String(d.recipeSlug || ''),
    recipeTitle: String(d.recipeTitle || ''),
    commentText: String(d.commentText || ''),
    reporterId: String(d.reporterId || ''),
    reporterName: String(d.reporterName || ''),
    reason: String(d.reason || ''),
    status: d.status === 'resolved' ? 'resolved' : 'open',
    createdAt: toMillis(d.createdAt),
    resolvedAt: toMillis(d.resolvedAt),
  };
}

export async function listReportsAdminAction(
  idToken: string
): Promise<{ success: boolean; reports?: AdminReportRow[]; error?: string }> {
  const admin = await requireAdmin(idToken);
  if (!admin.isAdmin) return { success: false, error: admin.error || 'Akun ini bukan admin.' };
  try {
    // Urutkan di memori (pola listCommentsAdminAction) agar tidak butuh
    // index tambahan dan laporan tanpa createdAt tidak hilang dari daftar.
    const snap = await adminDb.collection('reports').limit(200).get();
    const reports = snap.docs
      .map(mapReportDoc)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 100);
    return { success: true, reports };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memuat daftar laporan.';
    return { success: false, error: message };
  }
}

export async function resolveReportAdminAction(
  idToken: string,
  reportId: string
): Promise<{ success: boolean; error?: string }> {
  const admin = await requireAdmin(idToken);
  if (!admin.isAdmin) return { success: false, error: admin.error || 'Akun ini bukan admin.' };
  if (!isValidReportId(reportId)) return { success: false, error: 'ID laporan tidak valid.' };
  try {
    await adminDb.collection('reports').doc(reportId.trim()).update({
      status: 'resolved',
      resolvedAt: Date.now(),
    });
    revalidatePath('/admin/laporan');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menandai laporan selesai.';
    return { success: false, error: message };
  }
}

export async function deleteReportAdminAction(
  idToken: string,
  reportId: string
): Promise<{ success: boolean; error?: string }> {
  const admin = await requireAdmin(idToken);
  if (!admin.isAdmin) return { success: false, error: admin.error || 'Akun ini bukan admin.' };
  if (!isValidReportId(reportId)) return { success: false, error: 'ID laporan tidak valid.' };
  try {
    await adminDb.collection('reports').doc(reportId.trim()).delete();
    revalidatePath('/admin/laporan');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus laporan.';
    return { success: false, error: message };
  }
}
