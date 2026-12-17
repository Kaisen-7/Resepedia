import { Recipe } from '@/types';
import { parseDurationMinutes } from './recipe-discovery';

/** "4 Hours" -> "PT4H", "1 jam 30 menit" -> "PT1H30M", tak terbaca -> fallback. */
function toIsoDuration(value: string | undefined, fallback: string): string {
  const minutes = parseDurationMinutes(value);
  if (minutes === null) return fallback;
  const wholeMinutes = Math.round(minutes);
  const hours = Math.floor(wholeMinutes / 60);
  const rest = wholeMinutes % 60;
  if (hours === 0) return `PT${rest}M`;
  return rest === 0 ? `PT${hours}H` : `PT${hours}H${rest}M`;
}

export function generateRecipeJsonLd(recipe: Recipe, baseUrl: string = 'https://resepedia-seven.vercel.app') {
  const recipeUrl = `${baseUrl}/resep/${recipe.slug || recipe.id}`;

  return {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.title,
    image: [recipe.image || `${baseUrl}/logo.png`],
    description: recipe.description,
    url: recipeUrl,
    author: {
      '@type': 'Person',
      name: recipe.authorName || 'Resepedia Chef',
    },
    datePublished: '2026-01-01',
    prepTime: toIsoDuration(recipe.prepTime, 'PT15M'),
    cookTime: toIsoDuration(recipe.cookTime, 'PT30M'),
    recipeYield: recipe.servings || '4 Servings',
    recipeCategory: recipe.category,
    recipeCuisine: `Indonesian (${recipe.region || 'Nusantara'})`,
    keywords: `${recipe.title}, resep ${recipe.region}, masakan nusantara, kuliner indonesia`,
    recipeIngredient: (recipe.ingredients || []).map(
      (ing) => `${ing.name} ${ing.detail ? `(${ing.detail})` : ''}`.trim()
    ),
    recipeInstructions: (recipe.instructions || []).map((step, idx) => ({
      '@type': 'HowToStep',
      name: step.title || `Langkah ${idx + 1}`,
      text: step.text,
      position: idx + 1,
    })),
    aggregateRating: recipe.rating && recipe.rating > 0
      ? {
          '@type': 'AggregateRating',
          ratingValue: recipe.rating.toString(),
          reviewCount: (recipe.ratingCount || 1).toString(),
        }
      : undefined,
    video: recipe.youtubeUrl
      ? {
          '@type': 'VideoObject',
          name: `Cara Memasak ${recipe.title}`,
          description: recipe.description,
          thumbnailUrl: [recipe.image],
          embedUrl: recipe.youtubeUrl,
          uploadDate: '2026-01-01',
        }
      : undefined,
  };
}
