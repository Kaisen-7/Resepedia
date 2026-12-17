import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { ChefHat, Globe, Shield, Heart, ArrowRight, Flame, Scroll, Sparkles } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Tentang Resepedia — Ensiklopedi Kuliner Nusantara',
  description:
    'Misi Resepedia dalam melestarikan warisan resep masakan autentik Nusantara dari Sabang sampai Merauke.',
};

export default function TentangPage() {
  return (
    <div className="container-archive max-w-4xl py-12 sm:py-20 pb-28 md:pb-20 space-y-14 sm:space-y-20">
      {/* Hero Mission */}
      <div className="space-y-5">
        <p className="archive-kicker">Arsip Dapur Nusantara — Tentang</p>
        <div className="archive-rule w-24" aria-hidden="true" />
        <h1 className="type-hero text-[#2C1E16] dark:text-[#F6EFE2] max-w-3xl">
          Menjaga Autentisitas Kuliner Nusantara Tetap Hidup
        </h1>
        <p className="type-lede text-[#5C3A21] dark:text-[#D9C8AA] max-w-2xl">
          Resepedia lahir dari kecintaan mendalam pada pusaka kuliner tradisional Indonesia yang kaya rempah, kaya filosofi, dan penuh kehangatan persaudaraan.
        </p>
      </div>

      {/* Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
        <div className="p-5 sm:p-8 bg-[#FCF9F2] dark:bg-[#342419] rounded-2xl border border-[#5C3A21]/30 shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)] space-y-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#C85A32] text-white flex items-center justify-center border-2 border-[#2C1E16] shadow-[0_6px_18px_-10px_rgba(44,30,22,0.35)]">
            <Globe className="w-6 h-6" />
          </div>
          <h3 className="font-display font-bold text-xl text-[#2C1E16] dark:text-[#F6EFE2]">
            Pelestarian Autentik
          </h3>
          <p className="text-xs sm:text-sm text-[#5C3A21] dark:text-[#D9C8AA] leading-relaxed">
            Mendokumentasikan resep dari Sabang sampai Merauke secara terperinci—mulai dari peran setiap bumbu aromatik, takaran porsi, hingga teknik pengolahan lambat khas warisan leluhur.
          </p>
        </div>

        <div className="p-5 sm:p-8 bg-[#FCF9F2] dark:bg-[#342419] rounded-2xl border border-[#5C3A21]/30 shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)] space-y-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#4A7C59] text-white flex items-center justify-center border-2 border-[#2C1E16] shadow-[0_6px_18px_-10px_rgba(44,30,22,0.35)]">
            <Flame className="w-6 h-6" />
          </div>
          <h3 className="font-display font-bold text-xl text-[#2C1E16] dark:text-[#F6EFE2]">
            Teknologi Ramah Dapur
          </h3>
          <p className="text-xs sm:text-sm text-[#5C3A21] dark:text-[#D9C8AA] leading-relaxed">
            Menghadirkan fitur interaktif seperti <em>Zen Cook Mode</em> yang membacakan langkah memasak dengan audio bebas genggam, timer masak serbaguna, kalkulator porsi dinamis, dan Kitab Rempah.
          </p>
        </div>
      </div>

      {/* Community Banner */}
      <div className="bg-[#EFE4CE] dark:bg-[#2C1E16] rounded-2xl p-6 sm:p-8 border border-[#5C3A21]/30 shadow-[0_12px_32px_-18px_rgba(44,30,22,0.35)] flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-black uppercase text-[#8C2D19] dark:text-[#E26E45]">
            <Sparkles className="w-4 h-4" />
            <span>Seruan Pahlawan Kuliner</span>
          </div>
          <h4 className="font-display font-bold text-xl text-[#2C1E16] dark:text-[#F6EFE2]">
            Bergabunglah Menjadi Kontributor Resepedia
          </h4>
          <p className="text-xs sm:text-sm text-[#5C3A21] dark:text-[#D9C8AA] max-w-lg leading-relaxed">
            Bagikan resep khas daerahmu atau kreasi hidangan keluarga yang paling dicintai ke segenap penjelajah rasa Nusantara.
          </p>
        </div>

        <Link
          href="/resep/tambah"
          className="btn-primary w-full sm:w-auto shrink-0"
        >
          Tulis Resep Sekarang
        </Link>
      </div>
    </div>
  );
}
