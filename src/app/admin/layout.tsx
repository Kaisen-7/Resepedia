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
      <div className="min-h-dvh bg-[#F6EFE2] dark:bg-[#1C1410] flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#C85A32] flex items-center justify-center text-white border-2 border-[#2C1E16] shadow-[3px_3px_0px_#2C1E16] animate-pulse">
            <ChefHat className="w-6 h-6" />
          </div>
          <p className="font-display font-black text-lg text-[#2C1E16] dark:text-[#F6EFE2] mt-4">
            Memeriksa akses admin…
          </p>
          <p className="text-sm font-bold text-[#8C6239] mt-1">Mohon tunggu sebentar.</p>
        </div>
      </div>
    );
  }

  const sidebar = (
    <div className="flex flex-col h-full">
      <Link href="/admin" className="flex min-h-11 items-center gap-2 px-4 py-3 border-b-2 border-[#5C3A21]/30">
        <div className="w-9 h-9 rounded-xl bg-[#C85A32] flex items-center justify-center text-white border-2 border-[#F6EFE2]/80 shrink-0 overflow-hidden">
          <Image
            src="/logo.png"
            alt="Logo Resepedia"
            width={512}
            height={512}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0">
          <p className="font-display font-black text-lg leading-none text-[#F6EFE2]">Resepedia</p>
          <p className="text-[10px] uppercase font-bold tracking-widest text-[#D9C8AA] mt-1">Panel Admin</p>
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
              className={`flex min-h-11 items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold border-2 transition-colors ${
                active
                  ? 'bg-[#C85A32] text-white border-[#F6EFE2]/60'
                  : 'text-[#D9C8AA] border-transparent hover:bg-[#422B1D] hover:text-[#F6EFE2]'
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
          className="flex min-h-11 items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-[#D9C8AA] hover:bg-[#422B1D] hover:text-[#F6EFE2] transition-colors"
        >
          <Eye className="w-4 h-4 shrink-0" />
          Lihat Situs
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex min-h-11 items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-[#ffd3c7] bg-[#B83B2B]/20 border-2 border-[#B83B2B]/40 hover:bg-[#B83B2B]/40 transition-colors text-left"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          Keluar
        </button>
        {adminEmail && (
          <p className="px-3 pt-2 text-[11px] font-bold text-[#8C6239] break-all">Masuk sebagai {adminEmail}</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh min-w-0 bg-[#F6EFE2] dark:bg-[#1C1410] text-[#2C1E16] dark:text-[#F6EFE2]">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-64 bg-[#2C1E16] flex-col z-40">
        {sidebar}
      </aside>

      {/* Header mobile */}
      <header className="md:hidden sticky top-0 z-40 bg-[#2C1E16] text-[#F6EFE2] border-b-2 border-[#5C3A21]/50">
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 min-h-16 py-2">
          <Link href="/admin" className="flex min-h-11 min-w-0 items-center gap-2">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-[#C85A32] flex items-center justify-center text-white border-2 border-[#F6EFE2]/60 overflow-hidden">
              <Image
                src="/logo.png"
                alt="Logo Resepedia"
                width={512}
                height={512}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-display font-black truncate">Admin Resepedia</span>
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setMenuOpen((v) => !v)}
            className="w-11 h-11 shrink-0 rounded-xl border-2 border-[#8C6239]/60 flex items-center justify-center"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
        {menuOpen && (
          <div className="px-3 pb-4">
            <div className="bg-[#2C1E16] rounded-2xl border-2 border-[#5C3A21]/50 p-2">{sidebar}</div>
          </div>
        )}
      </header>

      <main className="md:pl-64 min-w-0">
        <div className="max-w-6xl mx-auto w-full min-w-0 px-3 min-[420px]:px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-[calc(2rem+env(safe-area-inset-bottom))]">{children}</div>
      </main>
    </div>
  );
}
