'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  ChefHat,
  LayoutDashboard,
  BookOpen,
  MessageSquare,
  Flag,
  Users,
  Eye,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { auth } from '@/lib/firebase/client';
import { verifyAdminAction } from '@/actions/admin.actions';

/**
 * Layout Admin — guard client-side.
 * - /admin/login dilewati tanpa guard (agar halaman login bisa dibuka).
 * - Halaman lain: belum login -> /admin/login; sudah login tapi bukan
 *   admin (verifyIdToken + ADMIN_EMAILS di server) -> signOut + /admin/login.
 * Guard ini UX saja; keamanan sesungguhnya ada di setiap Server Action
 * admin yang memverifikasi token ulang sebelum membaca/menghapus data.
 */
const NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/resep', label: 'Resep', icon: BookOpen },
  { href: '/admin/komentar', label: 'Komentar', icon: MessageSquare },
  { href: '/admin/laporan', label: 'Laporan', icon: Flag },
  { href: '/admin/pengguna', label: 'Pengguna', icon: Users },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const isLoginPage = pathname === '/admin/login';

  useEffect(() => {
    if (isLoginPage) {
      setChecking(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace('/admin/login');
        return;
      }
      try {
        const idToken = await user.getIdToken(true);
        const check = await verifyAdminAction(idToken);
        if (!check.isAdmin) {
          await signOut(auth);
          router.replace('/admin/login');
          return;
        }
        setAdminEmail(check.email);
        setChecking(false);
      } catch {
        await signOut(auth).catch(() => {});
        router.replace('/admin/login');
      }
    });
    return () => unsubscribe();
  }, [isLoginPage, router]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/admin/login');
    router.refresh();
  };

  if (checking) {
    return (
      <div className="min-h-dvh bg-surface text-on-surface flex items-center justify-center px-4">
        <div className="card-archive text-center px-8 py-10">
          <div className="w-12 h-12 mx-auto rounded-full bg-primary text-on-primary flex items-center justify-center animate-pulse">
            <ChefHat className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="archive-kicker mt-4">Panel Admin</p>
          <p className="type-h3 mt-1.5">Memeriksa akses admin…</p>
          <p className="text-sm text-on-surface-variant mt-1">Mohon tunggu sebentar.</p>
        </div>
      </div>
    );
  }

  const sidebar = (
    <div className="flex flex-col h-full">
      <Link href="/admin" className="flex min-h-11 items-center gap-2.5 px-4 py-4 border-b border-white/10">
        <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-on-primary shrink-0 overflow-hidden">
          <Image
            src="/logo.png"
            alt="Logo Resepedia"
            width={512}
            height={512}
            sizes="36px"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0">
          <p className="font-display font-bold text-lg leading-none text-[#F6EFE2]">Resepedia</p>
          <p className="archive-kicker text-[#D9C8AA] mt-1.5">Panel Admin</p>
        </div>
      </Link>

      <nav className="flex-1 px-3 py-4 space-y-1.5">
        {NAV.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-2.5 px-3.5 py-2.5 rounded-full text-sm font-semibold transition-colors ${
                active
                  ? 'bg-primary text-on-primary shadow-soft'
                  : 'text-[#D9C8AA] hover:bg-wood-800 hover:text-[#F6EFE2]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 pb-4 space-y-1.5">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2.5 px-3.5 py-2.5 rounded-full text-sm font-semibold text-[#D9C8AA] hover:bg-wood-800 hover:text-[#F6EFE2] transition-colors"
        >
          <Eye className="w-4 h-4 shrink-0" />
          Lihat Situs
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex min-h-11 items-center gap-2.5 px-3.5 py-2.5 rounded-full text-sm font-semibold text-[#ffd3c7] bg-[#B83B2B]/20 border border-[#B83B2B]/40 hover:bg-[#B83B2B]/40 transition-colors text-left"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          Keluar
        </button>
        {adminEmail && (
          <p className="px-3.5 pt-2 text-xs text-[#B08A5E] break-all">Masuk sebagai {adminEmail}</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh min-w-0 bg-surface text-on-surface">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-64 bg-wood-900 flex-col z-40">
        {sidebar}
      </aside>

      {/* Header mobile */}
      <header className="md:hidden sticky top-0 z-40 bg-wood-900 text-[#F6EFE2] border-b border-white/10 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 min-h-16 py-2">
          <Link href="/admin" className="flex min-h-11 min-w-0 items-center gap-2">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-primary flex items-center justify-center text-on-primary overflow-hidden">
              <Image
                src="/logo.png"
                alt="Logo Resepedia"
                width={512}
                height={512}
                sizes="40px"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="min-w-0">
              <span className="font-display font-bold block leading-tight truncate">Admin Resepedia</span>
              <span className="archive-kicker text-[#D9C8AA] block">Panel Admin</span>
            </span>
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            className="w-11 h-11 shrink-0 rounded-full border border-white/25 flex items-center justify-center"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
        {menuOpen && (
          <div className="px-3 pb-4">
            <div className="bg-wood-900 rounded-2xl border border-white/10 p-2">{sidebar}</div>
          </div>
        )}
      </header>

      <main className="md:pl-64 min-w-0">
        <div className="max-w-6xl mx-auto w-full min-w-0 px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-[calc(2rem+env(safe-area-inset-bottom))]">{children}</div>
      </main>
    </div>
  );
}
