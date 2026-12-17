/**
 * Parsing jawaban Chef Rasa (Markdown) menjadi struktur resep sederhana.
 * Dipakai tombol aksi di AIChatDrawer ("Tambahkan bahan ke Belanja" dan
 * "Jadikan draf resep") serta AddRecipeClient yang membaca drafnya.
 */

export const CHEF_RASA_DRAFT_KEY = 'resepedia-chef-rasa-draft';

export interface ChefRasaRecipeDraft {
  title: string;
  description: string;
  ingredients: string[];
  instructions: string[];
}

const INGREDIENT_HEADING = /^#{1,6}\s+.*\b(bahan(?:-bahan)?|ingredients?)\b/i;
const INSTRUCTION_HEADING =
  /^#{1,6}\s+.*\b(cara memasak|langkah(?:-langkah)?|instructions?|directions?|method)\b/i;
const ANY_HEADING = /^#{1,6}\s+/;
const BULLET_LINE = /^\s*[-*•]\s+(.+)$/;
const NUMBERED_LINE = /^\s*\d+[.)]\s+(.+)$/;

/** Bersihkan penanda Markdown inline (bold, italic, code, tautan). */
export function cleanMarkdownInline(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectSectionLines(
  lines: string[],
  headingPattern: RegExp
): string[] | null {
  const start = lines.findIndex((line) => headingPattern.test(line.trim()));
  if (start === -1) return null;
  const section: string[] = [];
  for (let i = start + 1; i < lines.length; i += 1) {
    if (ANY_HEADING.test(lines[i].trim())) break;
    section.push(lines[i]);
  }
  return section;
}

/**
 * Parse judul (heading ## pertama), deskripsi singkat, bullet bahan di
 * bawah heading Bahan-Bahan/Ingredients, dan langkah bernomor di bawah
 * heading Cara Memasak/Instructions. Semua field boleh kosong bila
 * jawaban AI tidak mengikuti format resep; pemanggil yang memutuskan
 * pesan ramahnya.
 */
export function parseChefRasaRecipe(text: string): ChefRasaRecipeDraft {
  const lines = text.split(/\r?\n/);

  const titleMatch = text.match(/^##\s+(.+)$/m);
  const title = titleMatch ? cleanMarkdownInline(titleMatch[1]) : '';

  const descriptionMatch = text.match(
    /\*\*(?:Deskripsi Singkat|Short Description)\*\*\s*:?\s*(.+)/i
  );
  const description = descriptionMatch
    ? cleanMarkdownInline(descriptionMatch[1])
    : '';

  const ingredientSection = collectSectionLines(lines, INGREDIENT_HEADING);
  const ingredients = (ingredientSection ?? [])
    .map((line) => line.match(BULLET_LINE)?.[1] ?? '')
    .map(cleanMarkdownInline)
    .filter(Boolean);

  const instructionSection = collectSectionLines(lines, INSTRUCTION_HEADING);
  const instructions: string[] = [];
  for (const line of instructionSection ?? []) {
    const numbered = line.match(NUMBERED_LINE)?.[1];
    if (numbered) {
      instructions.push(cleanMarkdownInline(numbered));
    } else if (instructions.length > 0 && line.trim()) {
      // Baris lanjutan langkah sebelumnya (teks terbungkus).
      const continuation = cleanMarkdownInline(line.replace(BULLET_LINE, '$1'));
      if (continuation) {
        instructions[instructions.length - 1] += ` ${continuation}`;
      }
    }
  }

  return { title, description, ingredients, instructions };
}

/** True bila teks jawaban memuat heading bahan dengan minimal 1 bullet. */
export function hasIngredientList(text: string): boolean {
  return parseChefRasaRecipe(text).ingredients.length > 0;
}

/**
 * Pisahkan baris bahan "Nama: takaran" menjadi nama + detail untuk
 * daftar belanja / form resep. Tanpa titik dua, seluruh baris jadi nama.
 */
export function splitIngredientLine(line: string): {
  name: string;
  detail: string;
} {
  const colonIndex = line.indexOf(':');
  if (colonIndex > 0 && colonIndex < 80) {
    const name = line.slice(0, colonIndex).trim();
    const detail = line.slice(colonIndex + 1).trim();
    if (name) return { name, detail };
  }
  return { name: line.trim(), detail: '' };
}
