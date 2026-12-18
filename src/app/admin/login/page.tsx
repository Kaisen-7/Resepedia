'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { Lock, Mail, Eye, EyeOff } from 'lucide-react';
import { auth } from '@/lib/firebase/client';
import { verifyAdminAction } from '@/actions/admin.actions';

/**
 * Login Admin — email + password SAJA, tanpa Google.
 * Login utama situs tetap Google (AuthContext); halaman ini memakai
 * Firebase Email/Password Auth. Setelah login, token diverifikasi server
 * (verifyIdToken + ADMIN_EMAILS). Bukan admin -> langsung signOut.
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const idToken = await cred.user.getIdToken(true);
      const check = await verifyAdminAction(idToken);
      if (!check.isAdmin) {
        await signOut(auth);
        setError(check.error || 'Akun ini bukan admin.');
        setLoading(false);
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch (err: unknown) {
      // Jangan bocorkan detail error Firebase mentah ke layar bila tidak perlu;
      // pesan umum sudah cukup, detail ada di console untuk debugging.
      console.error('[Admin Login]', err);
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setError('Email atau kata sandi salah. Silakan coba lagi.');
      } else if (code === 'auth/too-many-requests') {
        setError('Terlalu banyak percobaan gagal. Tunggu sebentar lalu coba lagi.');
      } else if (code === 'auth/invalid-email') {
        setError('Format email tidak valid.');
      } else if (code === 'auth/operation-not-allowed') {
        setError('Login email/kata sandi belum diaktifkan. Aktifkan Email/Password di Firebase Console (lihat docs/ADMIN.md).');
      } else {
        setError('Tidak bisa masuk. Periksa koneksi lalu coba lagi.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F6EFE2] dark:bg-[#1C1410] flex items-center justify-center px-3 min-[420px]:px-4 py-8 sm:py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#C85A32] flex items-center justify-center text-white border-2 border-[#2C1E16] shadow-[0_6px_18px_-10px_rgba(44,30,22,0.35)] overflow-hidden">
            <Image
              src="/logo.png"
              alt="Logo Resepedia"
              width={512}
              height={512}
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="font-display font-black text-3xl break-words text-[#2C1E16] dark:text-[#F6EFE2] mt-4">
            Admin Resepedia
          </h1>
          <p className="text-sm font-bold text-[#5C3A21] dark:text-[#D9C8AA] mt-1">
            Masuk dengan email dan kata sandi admin.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#FCF9F2] dark:bg-[#241912] rounded-2xl border border-[#5C3A21]/35 p-4 min-[420px]:p-6 shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)] space-y-4"
        >
          {error && (
            <div className="rounded-xl border-2 border-[#B83B2B] bg-[#feece8] dark:bg-[#3d1409] px-4 py-3 text-sm font-bold text-[#B83B2B] dark:text-[#ffd3c7]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="admin-email" className="block text-xs font-bold uppercase tracking-wider text-[#5C3A21] dark:text-[#D9C8AA] mb-1.5">
              Email Admin
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-[#5C3A21]/30 bg-white dark:bg-[#1C1410] px-3 focus-within:border-[#C85A32]">
              <Mail className="w-4 h-4 text-[#8C6239] shrink-0" />
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@contoh.id"
                className="w-full min-w-0 min-h-12 py-3 text-base font-bold text-[#2C1E16] dark:text-[#F6EFE2] bg-transparent outline-none placeholder:text-[#8C6239]/70"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-bold uppercase tracking-wider text-[#5C3A21] dark:text-[#D9C8AA] mb-1.5">
              Kata Sandi
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-[#5C3A21]/30 bg-white dark:bg-[#1C1410] px-3 focus-within:border-[#C85A32]">
              <Lock className="w-4 h-4 text-[#8C6239] shrink-0" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-w-0 min-h-12 py-3 text-base font-bold text-[#2C1E16] dark:text-[#F6EFE2] bg-transparent outline-none placeholder:text-[#8C6239]/70"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                onClick={() => setShowPassword((v) => !v)}
                className="min-w-11 min-h-11 -mr-2 grid place-items-center shrink-0 text-[#8C6239] hover:text-[#2C1E16] dark:hover:text-[#F6EFE2]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-12 py-3 rounded-xl bg-[#C85A32] text-white text-sm font-black border-2 border-[#2C1E16] shadow-[0_6px_18px_-10px_rgba(44,30,22,0.35)] hover:bg-[#A64422] active:shadow-[0_6px_18px_-10px_rgba(44,30,22,0.35)] active:translate-x-0.5 active:translate-y-0.5 transition-[background-color,transform,box-shadow,opacity] duration-200 disabled:opacity-60"
          >
            {loading ? 'Memeriksa…' : 'Masuk ke Admin'}
          </button>

          <p className="text-center text-xs font-bold text-[#8C6239]">
            Bukan halaman login pengunjung — login pengunjung tetap memakai Google di situs utama.
          </p>
        </form>

        <p className="text-center mt-4">
          <Link href="/" className="inline-flex min-h-11 items-center px-3 text-sm font-bold text-[#C85A32] hover:underline">
            ← Kembali ke situs Resepedia
          </Link>
        </p>
      </div>
    </div>
  );
}
