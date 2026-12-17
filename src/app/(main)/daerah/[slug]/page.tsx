import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getRecipes,
  getCurrentUser,
  getSavedRecipeIds,
} from '@/lib/firebase/firestore-queries';
import {
  listRegions,
  recipesForRegionSlug,
  slugifyRegion,
} from '@/lib/utils/recipe-discovery';
import DaerahClient from '@/components/daerah/DaerahClient';

interface Props {
  params: Promise<{ slug: string }>;
}

/**
 * Slug daerah diturunkan dari wilayah yang benar-benar ada di data resep
 * (Firestore, atau fallback seed bila Firestore tidak tersedia — pola yang
 * sama seperti halaman lain lewat getRecipes()).
 */
export async function generateStaticParams() {
  const recipes = await getRecipes();
  return listRegions(recipes).map((region) => ({ slug: region.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const recipes = await getRecipes();
  const region = listRegions(recipes).find(
    (candidate) => candidate.slug === slugifyRegion(slug)
  );

  if (!region) {
    return {
      title: 'Daerah Tidak Ditemukan',
      robots: { index: false, follow: false },
    };
  }

  const regionRecipes = recipesForRegionSlug(recipes, region.slug);
  const title = `Resep Khas ${region.name} — ${region.count} Resep Nusantara`;
  const description = `Jelajahi ${region.count} resep masakan khas ${region.name} di Resepedia, lengkap dengan bahan, langkah memasak, dan tips rempah Nusantara.`;
  const image = regionRecipes.find((recipe) => recipe.image)?.image || '/logo.png';

  return {
    title,
    description,
    alternates: {
      canonical: `/daerah/${region.slug}`,
    },
    openGraph: {
      title: `${title} | Resepedia`,
      description,
      url: `/daerah/${region.slug}`,
      siteName: 'Resepedia',
      locale: 'id_ID',
      type: 'website',
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: `Resep khas ${region.name}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Resepedia`,
      description,
      images: [image],
    },
  };
}

export default async function DaerahPage({ params }: Props) {
  const { slug } = await params;
  const [recipes, user] = await Promise.all([getRecipes(), getCurrentUser()]);
  const regions = listRegions(recipes);
  const region = regions.find(
    (candidate) => candidate.slug === slugifyRegion(slug)
  );

  // Wilayah yang tidak ada di data -> 404, bukan halaman kosong.
  if (!region) {
    notFound();
  }

  const savedIds = user ? await getSavedRecipeIds(user.id) : [];

  return (
    <DaerahClient
      regionName={region.name}
      recipes={recipesForRegionSlug(recipes, region.slug)}
      savedRecipeIds={savedIds}
      otherRegions={regions.filter((candidate) => candidate.slug !== region.slug)}
    />
  );
}
