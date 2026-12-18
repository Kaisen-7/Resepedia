'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Reveal — kemunculan editorial sekali jalan (Arsip Dapur Nusantara).
 *
 * Konten tidak pernah tersembunyi tanpa JS: keadaan awal di globals.css
 * hanya berlaku bila <html> berclass `js-reveal`, dan class itu baru
 * ditambahkan komponen ini saat mount di browser. Elemen yang sudah
 * terlihat saat mount langsung ditandai `is-in` pada task yang sama
 * (tanpa kedip / tanpa menunda LCP); elemen di bawah lipatan diamati
 * IntersectionObserver, lalu berhenti diamati setelah muncul sekali.
 * prefers-reduced-motion atau tanpa IntersectionObserver: langsung tampil.
 */

type RevealVariant = 'rise' | 'line' | 'stamp';

interface RevealProps extends React.HTMLAttributes<HTMLElement> {
  as?: React.ElementType;
  /** Jeda stagger (ms), dibatasi 0–360 agar grid tidak terasa lambat. */
  delay?: number;
  variant?: RevealVariant;
  className?: string;
  children?: React.ReactNode;
}

const VARIANT_CLASS: Record<RevealVariant, string> = {
  rise: 'reveal',
  line: 'reveal reveal-line',
  stamp: 'reveal reveal-stamp',
};

export default function Reveal({
  as: Tag = 'div',
  delay = 0,
  variant = 'rise',
  className = '',
  style,
  children,
  ...rest
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const clampedDelay = Math.min(360, Math.max(0, delay));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    document.documentElement.classList.add('js-reveal');

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      el.classList.add('is-in');
      return;
    }

    // Sudah di dalam viewport saat mount: tampilkan seketika, tanpa transisi
    // dari keadaan tersembunyi (menghindari kedip setelah hidrasi).
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      el.classList.add('is-in');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`${VARIANT_CLASS[variant]}${className ? ` ${className}` : ''}`}
      style={
        clampedDelay > 0
          ? { ...style, transitionDelay: `${clampedDelay}ms` }
          : style
      }
      {...rest}
    >
      {children}
    </Tag>
  );
}
