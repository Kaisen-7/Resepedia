import React from 'react';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['600', '700', '800', '900'],
  variable: '--font-fraunces',
  display: 'swap',
});
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});
const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});
import { AuthProvider } from '@/contexts/AuthContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { TimerProvider } from '@/contexts/TimerContext';
import { AIProvider } from '@/contexts/AIContext';
import AIChatDrawer from '@/components/ai/AIChatDrawer';
import CookingTimer from '@/components/widgets/CookingTimer';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://resepedia-seven.vercel.app';

export const metadata: Metadata = {
  title: {
    default: 'Resepedia — Ensiklopedi & Kitab Kuliner Nusantara',
    template: '%s | Resepedia',
  },
  description:
    'Arsip resep masakan tradisional Nusantara dari berbagai daerah, dilengkapi Chef Rasa, Asisten Dapur AI Resepedia, Mode Perapian dengan panduan suara, Kitab Rempah, dan kalkulator porsi.',
  keywords: [
    'resep masakan',
    'kuliner nusantara',
    'masakan indonesia',
    'resep rendang',
    'resep soto',
    'kitab rempah',
    'chef rasa',
    'asisten dapur ai',
    'resepedia',
    'agent ai chef',
    'ai chef',
    'asisten dapur ai',
  ],
  authors: [{ name: 'Resepedia Community' }],
  metadataBase: new URL(siteUrl),
  icons: {
    icon: [
      { url: '/logo.png', sizes: '512x512', type: 'image/png' },
      { url: '/logo-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: ['/logo.png'],
  },
  openGraph: {
    title: 'Resepedia — Ensiklopedi & Kitab Kuliner Nusantara',
    description:
      'Arsip resep Nusantara dengan Chef Rasa, Mode Perapian, dan Kitab Rempah Tradisional.',
    url: siteUrl,
    siteName: 'Resepedia',
    locale: 'id_ID',
    type: 'website',
    images: [
      {
        url: '/logo.png',
        width: 512,
        height: 512,
        alt: 'Logo Resepedia',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'Resepedia — Ensiklopedi & Kitab Kuliner Nusantara',
    description:
      'Arsip resep Nusantara dengan Chef Rasa, Mode Perapian, dan Kitab Rempah Tradisional.',
    images: ['/logo.png'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#C85A32',
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning className={`${fraunces.variable} ${jakarta.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen bg-surface text-on-surface font-sans antialiased selection:bg-primary/20 selection:text-primary">
        <AuthProvider>
          <LanguageProvider>
            <ToastProvider>
              <TimerProvider>
                <AIProvider>
                  {children}
                  <AIChatDrawer />
                  <CookingTimer />
                </AIProvider>
              </TimerProvider>
            </ToastProvider>
          </LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
