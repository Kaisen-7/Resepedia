'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Flag, Trash2 } from 'lucide-react';
import {
  listReportsAdminAction,
  resolveReportAdminAction,
  deleteReportAdminAction,
  type AdminReportRow,
} from '@/actions/admin.actions';
import { getFreshIdToken, formatAdminDateTime } from '@/lib/admin-client';

type StatusFilter = 'all' | 'open' | 'resolved';

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'open', label: 'Terbuka' },
  { id: 'resolved', label: 'Selesai' },
];

export default function AdminReportsPage() {
  const [reports, setReports] = useState<AdminReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const idToken = await getFreshIdToken();
    if (!idToken) {
      setError('Sesi login tidak ditemukan. Silakan login kembali di /admin/login.');
      setLoading(false);
      return;
    }
    const res = await listReportsAdminAction(idToken);
    if (!res.success || !res.reports) {
      setError(res.error || 'Gagal memuat daftar laporan.');
    } else {
      setReports(res.reports);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visibleReports = useMemo(
    () => (filter === 'all' ? reports : reports.filter((r) => r.status === filter)),
    [reports, filter]
  );
  const openCount = reports.filter((r) => r.status === 'open').length;

  const handleResolve = async (report: AdminReportRow) => {
    const ok = window.confirm(
      `Tandai laporan ${report.type === 'comment' ? 'komentar' : 'resep'} "${report.recipeTitle || report.recipeSlug}" sebagai selesai?`
    );
    if (!ok) return;
    setBusyId(report.id);
    setNotice('');
    setError('');
    const idToken = await getFreshIdToken();
    if (!idToken) {
      setError('Sesi login tidak ditemukan. Silakan login kembali.');
      setBusyId(null);
      return;
    }
    const res = await resolveReportAdminAction(idToken, report.id);
    if (!res.success) {
      setError(res.error || 'Gagal menandai laporan selesai.');
    } else {
      setNotice('Laporan ditandai selesai.');
      setReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, status: 'resolved' as const } : r))
      );
    }
    setBusyId(null);
  };

  const handleDelete = async (report: AdminReportRow) => {
    const ok = window.confirm(
      `Hapus laporan ini secara permanen? Tindakan ini tidak bisa dibatalkan.`
    );
    if (!ok) return;
    setBusyId(report.id);
    setNotice('');
    setError('');
    const idToken = await getFreshIdToken();
    if (!idToken) {
      setError('Sesi login tidak ditemukan. Silakan login kembali.');
      setBusyId(null);
      return;
    }
    const res = await deleteReportAdminAction(idToken, report.id);
    if (!res.success) {
      setError(res.error || 'Gagal menghapus laporan.');
    } else {
      setNotice('Laporan berhasil dihapus.');
      setReports((prev) => prev.filter((r) => r.id !== report.id));
    }
    setBusyId(null);
  };

  const typeBadge = (report: AdminReportRow) => (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-black border border-[#2C1E16] ${
        report.type === 'comment'
          ? 'bg-[#D99B26] text-[#2C1E16]'
          : 'bg-[#C85A32] text-white'
      }`}
    >
      <Flag className="w-3 h-3" />
      {report.type === 'comment' ? 'Komentar' : 'Resep'}
    </span>
  );

  const statusBadge = (report: AdminReportRow) => (
    <span
      className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-black border border-[#2C1E16] ${
        report.status === 'resolved'
          ? 'bg-[#4A7C59] text-white'
          : 'bg-[#feece8] text-[#B83B2B]'
      }`}
    >
      {report.status === 'resolved' ? 'Selesai' : 'Terbuka'}
    </span>
  );

  const actionButtons = (report: AdminReportRow, stacked: boolean) => (
    <div className={stacked ? 'flex flex-col min-[420px]:flex-row gap-2' : 'flex justify-end gap-2'}>
      {report.status === 'open' && (
        <button
          type="button"
          disabled={busyId === report.id}
          onClick={() => handleResolve(report)}
          className={`min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#4A7C59] text-[#365C41] dark:text-[#88C59A] text-xs font-black px-3 disabled:opacity-50 hover:bg-[#e4f4ec] dark:hover:bg-[#163625] ${
            stacked ? 'flex-1' : ''
          }`}
        >
          <CheckCircle2 className="w-4 h-4" /> Tandai selesai
        </button>
      )}
      <button
        type="button"
        title="Hapus laporan"
        disabled={busyId === report.id}
        onClick={() => handleDelete(report)}
        className={`min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#B83B2B]/60 text-[#B83B2B] text-xs font-black px-3 disabled:opacity-50 hover:bg-[#feece8] dark:hover:bg-[#3d1409] ${
          stacked ? 'flex-1' : 'w-11 px-0'
        }`}
      >
        <Trash2 className="w-4 h-4" />
        {stacked ? 'Hapus' : <span className="sr-only">Hapus laporan</span>}
      </button>
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-black text-3xl sm:text-4xl break-words">Laporan Pengguna</h1>
        <p className="text-sm font-bold text-[#5C3A21] dark:text-[#D9C8AA] mt-1">
          Laporan resep dan komentar dari pengguna
          {openCount > 0 ? ` — ${openCount} masih terbuka.` : '.'}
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

      {/* Filter status */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter status laporan">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={`min-h-11 px-4 py-2 rounded-xl text-xs font-black border-2 active:translate-y-0.5 ${
              filter === f.id
                ? 'bg-[#C85A32] text-white border-[#2C1E16] shadow-[0_6px_18px_-10px_rgba(44,30,22,0.35)]'
                : 'bg-[#EFE4CE] dark:bg-[#2C1E16] text-[#5C3A21] dark:text-[#D9C8AA] border-[#5C3A21]/30'
            }`}
          >
            {f.label}
            {f.id === 'open' && openCount > 0 ? ` (${openCount})` : ''}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#5C3A21]/30 bg-[#FCF9F2] dark:bg-[#241912] p-8 text-center shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)]">
          <p className="font-display font-black text-xl">Memuat laporan…</p>
        </div>
      ) : visibleReports.length === 0 ? (
        <div className="rounded-2xl border border-[#5C3A21]/30 bg-[#FCF9F2] dark:bg-[#241912] p-8 text-center shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)]">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#EFE4CE] dark:bg-[#2C1E16] text-[#4A7C59] flex items-center justify-center border border-[#5C3A21]/30 mb-3">
            <Flag className="w-6 h-6" />
          </div>
          <p className="font-display font-black text-xl">
            {filter === 'all' ? 'Belum ada laporan' : 'Tidak ada laporan pada filter ini'}
          </p>
          <p className="text-sm font-bold text-[#8C6239] mt-1">
            {filter === 'all'
              ? 'Kabar baik — belum ada resep atau komentar yang dilaporkan pengguna.'
              : 'Coba pilih filter status yang lain.'}
          </p>
        </div>
      ) : (
        <>
          {/* Kartu bertumpuk (mobile) */}
          <div className="md:hidden space-y-3">
            {visibleReports.map((r) => (
              <article
                key={r.id}
                className="rounded-2xl border border-[#5C3A21]/35 bg-[#FCF9F2] dark:bg-[#241912] p-4 shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)] space-y-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {typeBadge(r)}
                  {statusBadge(r)}
                </div>
                <p className="font-bold break-words">{r.reason}</p>
                {r.commentText && (
                  <blockquote className="text-xs italic text-[#5C3A21] dark:text-[#D9C8AA] bg-[#EFE4CE] dark:bg-[#2C1E16] border-l-4 border-[#D99B26] rounded-r-xl px-3 py-2 break-words">
                    “{r.commentText}”
                  </blockquote>
                )}
                <div className="text-xs font-bold text-[#5C3A21] dark:text-[#D9C8AA] space-y-1 break-words">
                  <p>
                    Target:{' '}
                    {r.recipeSlug ? (
                      <Link
                        href={`/resep/${r.recipeSlug}`}
                        className="inline-flex min-h-11 items-center text-[#C85A32] hover:underline"
                      >
                        {r.recipeTitle || r.recipeSlug}
                      </Link>
                    ) : (
                      r.recipeTitle || r.targetId
                    )}
                  </p>
                  <p>
                    Pelapor: {r.reporterName || r.reporterId || '-'} • {formatAdminDateTime(r.createdAt)}
                  </p>
                </div>
                {actionButtons(r, true)}
              </article>
            ))}
            <p className="text-xs font-bold text-[#8C6239]">
              Menampilkan {visibleReports.length} laporan (maksimal 100 terbaru).
            </p>
          </div>

          {/* Tabel (desktop) */}
          <div className="hidden md:block rounded-2xl border border-[#5C3A21]/35 bg-[#FCF9F2] dark:bg-[#241912] shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[820px]">
                <thead>
                  <tr className="bg-[#EFE4CE] dark:bg-[#422B1D] text-xs uppercase tracking-wider">
                    <th className="px-4 py-3 font-black">Jenis</th>
                    <th className="px-4 py-3 font-black">Target</th>
                    <th className="px-4 py-3 font-black">Alasan</th>
                    <th className="px-4 py-3 font-black">Pelapor</th>
                    <th className="px-4 py-3 font-black">Waktu</th>
                    <th className="px-4 py-3 font-black">Status</th>
                    <th className="px-4 py-3 font-black text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleReports.map((r) => (
                    <tr key={r.id} className="border-t border-[#5C3A21]/15 align-top">
                      <td className="px-4 py-3">{typeBadge(r)}</td>
                      <td className="px-4 py-3 max-w-[180px]">
                        {r.recipeSlug ? (
                          <Link href={`/resep/${r.recipeSlug}`} className="font-bold hover:text-[#C85A32] break-words">
                            {r.recipeTitle || r.recipeSlug}
                          </Link>
                        ) : (
                          <span className="font-bold break-words">{r.recipeTitle || r.targetId}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="font-bold break-words">{r.reason}</p>
                        {r.commentText && (
                          <p className="text-xs italic text-[#8C6239] mt-1 line-clamp-2">“{r.commentText}”</p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#5C3A21] dark:text-[#D9C8AA] break-words">
                        {r.reporterName || r.reporterId || '-'}
                      </td>
                      <td className="px-4 py-3 font-bold whitespace-nowrap">{formatAdminDateTime(r.createdAt)}</td>
                      <td className="px-4 py-3">{statusBadge(r)}</td>
                      <td className="px-4 py-3 text-right">{actionButtons(r, false)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="px-4 py-3 text-xs font-bold text-[#8C6239] border-t border-[#5C3A21]/15">
              Menampilkan {visibleReports.length} laporan (maksimal 100 terbaru).
            </p>
          </div>
        </>
      )}
    </div>
  );
}
