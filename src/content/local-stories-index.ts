/**
 * Lightweight, generated editorial metadata for navigation, search, map and
 * the story collection. Article bodies live exclusively in the full registry.
 * Regenerate with bun scripts/generate-local-stories-index.ts after editing
 * the canonical articles; the build checks parity.
 */
import rows from "./local-stories-index.generated.json";
import { isRetiredLocalStorySlug } from "./local-stories-policy";
import type { LocalStoryArticle } from "./local-stories-articles";

export type LocalStorySummary = Pick<LocalStoryArticle,
  "slug" | "title" | "metaDescription" | "h1" | "eyebrow" | "standfirst" |
  "signatureSlug" | "plannerRegionIds" | "datePublished" | "dateModified" |
  "heroImage" | "heroImageAlt" | "relatedReads"
> & { sections: Pick<LocalStoryArticle["sections"][number], "heading">[] };

export const LOCAL_STORIES_ARTICLES: LocalStorySummary[] = rows;
export const PUBLISHED_LOCAL_STORIES_ARTICLES = LOCAL_STORIES_ARTICLES.filter(
  (article) => !isRetiredLocalStorySlug(article.slug),
);
