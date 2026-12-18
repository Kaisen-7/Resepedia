'use client';

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * Transisi rute ringan: fade + naik 4px, 200ms, sekali per navigasi
 * (template remount tiap pergantian rute). Tanpa overlay pemblokir,
 * tanpa mengubah scroll/fokus; mati total saat prefers-reduced-motion.
 */
export default function MainTemplate({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <>{children}</>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
