'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import {
  listCommentsAdminAction,
  deleteCommentAdminAction,
  type AdminCommentRow,
} from '@/actions/admin.actions';
import { getFreshIdToken, formatAdminDateTime } from '@/lib/admin-client';

export default function AdminCommentsPage() {
  const [comments, setComments] = useState<AdminCommentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const idToken = await getFreshIdToken();
    if (!idToken) {
      setError('Sesi login tidak ditemukan. Silakan login kembali di /admin/login.');
      setLoading(false);
      return;
    }
    const res = await listCommentsAdminAction(idToken);
    if (!res.success || !res.comments) {
      setError(res.error || 'Gagal memuat daftar komentar.');
    } else {
      setComments(res.comments);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (comment: AdminCommentRow) => {
    const ok = window.confirm(
      `Hapus komentar dari ${comment.authorName} di resep "${comment.recipeTitle}"? Tindakan ini tidak bisa dibatalkan.`
    );
    if (!ok) return;
    setDeletingId(comment.id);
    setNotice('');
    setError('');
    const idToken = await getFreshIdToken();
    if (!idToken) {
      setError('Sesi login tidak ditemukan. Silakan login kembali.');
      setDeletingId(null);
      return;
    }
    const res = await deleteCommentAdminAction(idToken, comment.recipeId, comment.id);
    if (!res.success) {
      setError(res.error || 'Gagal menghapus komentar.');
    } else {
      setNotice('Komentar berhasil dihapus.');
      setComments((prev) => prev.filter((c) => c.id !== comment.id));
    }
    setDeletingId(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-black text-3xl sm:text-4xl break-words">Kelola Komentar</h1>
        <p className="text-sm font-bold text-[#5C3A21] dark:text-[#D9C8AA] mt-1">
          Semua komentar di semua resep — hapus komentar yang tidak pantas atau spam.
        </p>
      </div>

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
          <p className="font-display font-black text-xl">Memuat komentar…</p>
        </div>
      ) : comments.length === 0 ? (
        <div className="rounded-2xl border border-[#5C3A21]/30 bg-[#FCF9F2] dark:bg-[#241912] p-8 text-center shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)]">
          <p className="font-display font-black text-xl">Belum ada komentar</p>
          <p className="text-sm font-bold text-[#8C6239] mt-1">Komentar baru dari pengunjung akan muncul di sini.</p>
        </div>
      ) : (
        <>
        <div className="md:hidden space-y-3">
          {comments.map((c) => (
            <article key={c.id} className="rounded-2xl border border-[#5C3A21]/35 bg-[#FCF9F2] dark:bg-[#241912] p-4 shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)] space-y-3">
              <p className="font-bold break-words">{c.text}</p>
              {c.helpfulCount > 0 && <p className="text-xs font-bold text-[#8C6239]">♥ {c.helpfulCount} membantu</p>}
              <div className="text-xs font-bold text-[#5C3A21] dark:text-[#D9C8AA] space-y-1 break-words">
                <p>{c.authorName} • {c.rating ? `★ ${c.rating}` : 'Tanpa rating'} • {formatAdminDateTime(c.createdAt)}</p>
                <p>di <Link href={`/resep/${c.recipeId}`} className="inline-flex min-h-11 items-center text-[#C85A32] hover:underline">{c.recipeTitle}</Link></p>
              </div>
              <button type="button" disabled={deletingId === c.id} onClick={() => handleDelete(c)} className="w-full min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#B83B2B]/60 text-[#B83B2B] text-xs font-black disabled:opacity-50"><Trash2 className="w-4 h-4" /> Hapus komentar</button>
            </article>
          ))}
          <p className="text-xs font-bold text-[#8C6239]">Menampilkan {comments.length} komentar terbaru (maksimal 100).</p>
        </div>
        <div className="hidden md:block rounded-2xl border border-[#5C3A21]/35 bg-[#FCF9F2] dark:bg-[#241912] shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[720px]">
              <thead>
                <tr className="bg-[#EFE4CE] dark:bg-[#422B1D] text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 font-black">Komentar</th>
                  <th className="px-4 py-3 font-black">Penulis</th>
                  <th className="px-4 py-3 font-black">Resep</th>
                  <th className="px-4 py-3 font-black">Rating</th>
                  <th className="px-4 py-3 font-black">Tanggal</th>
                  <th className="px-4 py-3 font-black text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {comments.map((c) => (
                  <tr key={c.id} className="border-t border-[#5C3A21]/15 align-top">
                    <td className="px-4 py-3 max-w-xs">
                      <p className="font-bold line-clamp-3">{c.text}</p>
                      {c.helpfulCount > 0 && (
                        <p className="text-xs font-bold text-[#8C6239] mt-1">♥ {c.helpfulCount} membantu</p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#5C3A21] dark:text-[#D9C8AA]">{c.authorName}</td>
                    <td className="px-4 py-3">
                      <Link href={`/resep/${c.recipeId}`} className="font-bold hover:text-[#C85A32]">
                        {c.recipeTitle}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-bold whitespace-nowrap">
                      {c.rating ? `★ ${c.rating}` : '-'}
                    </td>
                    <td className="px-4 py-3 font-bold whitespace-nowrap">{formatAdminDateTime(c.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        title="Hapus komentar"
                        disabled={deletingId === c.id}
                        onClick={() => handleDelete(c)}
                        className="w-11 h-11 rounded-lg border-2 border-[#B83B2B]/60 text-[#B83B2B] inline-flex items-center justify-center hover:bg-[#feece8] dark:hover:bg-[#3d1409] disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-3 text-xs font-bold text-[#8C6239] border-t border-[#5C3A21]/15">
            Menampilkan {comments.length} komentar terbaru (maksimal 100).
          </p>
        </div>
        </>
      )}
    </div>
  );
}
