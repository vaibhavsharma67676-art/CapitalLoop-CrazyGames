/**
 * CrazyGames iframe-safe document title helper.
 * Avoids external domains, canonical links, or website SEO metadata.
 */

interface SeoMetaInput {
  title: string;
  description: string;
  path: string;
  ogType?: 'website' | 'article';
}

const GAME_TITLE = 'CapitalLoop';

export function applySeoMeta(input: SeoMetaInput): void {
  if (typeof document === 'undefined') return;
  const cleanTitle = input.title.trim();
  document.title = cleanTitle.length > 0 && cleanTitle.includes(GAME_TITLE) ? cleanTitle : GAME_TITLE;
}

export function resetSeoMetaToHome(): void {
  if (typeof document === 'undefined') return;
  document.title = GAME_TITLE;
}
