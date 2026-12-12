import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Resepedia — Ensiklopedi & Kitab Kuliner Nusantara',
    short_name: 'Resepedia',
    description:
      'Eksplorasi ribuan resep masakan tradisional autentik Nusantara, dilengkapi Mode Perapian dengan panduan suara, Kitab Rempah & Substitusi bumbu instan, dan kalkulator porsi rombongan.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F6EFE2',
    theme_color: '#C85A32',
    icons: [
      {
        src: '/logo-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/logo-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/logo-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/logo-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
