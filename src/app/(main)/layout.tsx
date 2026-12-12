import React from 'react';
import Navbar from '@/components/layout/Navbar';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import Footer from '@/components/layout/Footer';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-dvh min-w-0">
      <Navbar />
      <main className="flex-1 min-w-0 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
