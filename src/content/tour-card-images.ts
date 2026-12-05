import manifest from "./tour-card-variants.json";

/**
 * Stable, source-hash-versioned responsive covers. The committed WebP files
 * live in public/ so SSR and the browser always emit the same candidate URLs.
 * Match the original imported asset, not a title or a guessed tour slug.
 * Keep the original JPEG as src so failed derivatives have a real fallback.
 */
const originals = import.meta.glob<string>(
  ["/src/assets/tours/*/hero.jpg", "/src/assets/tours/*.jpg"],
  { eager: true, import: "default" },
);
const byUrl = new Map<string, string>();
for (const source of manifest.sources) {
  const original = originals["/" + source.path];
  if (!original) continue;
  const srcSet = manifest.widths.map((width) =>
    `/tour-card-variants/${source.id}-${source.sha.slice(0, 10)}-${width}.webp ${width}w`,
  ).join(", ");
  byUrl.set(original, srcSet);
}
export const TOUR_CARD_SIZES = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw";

// Match the editorial container (24px mobile, 16px at <=360px,
// 48px from 768px; max 1240px from 1024px) and each collection grid.
export const SIGNATURE_EN_SIZES = "(min-width: 1240px) 556px, (min-width: 1024px) calc((100vw - 128px) / 2), (min-width: 768px) calc((100vw - 124px) / 2), (max-width: 360px) calc(100vw - 32px), calc(100vw - 48px)";
export const SIGNATURE_PT_SIZES = "(min-width: 1240px) 360px, (min-width: 1024px) calc((100vw - 160px) / 3), (min-width: 768px) calc((100vw - 128px) / 2), (min-width: 640px) calc((100vw - 80px) / 2), (max-width: 360px) calc(100vw - 32px), calc(100vw - 48px)";

export function bundledTourCardImage(
  src: string,
  sizes: string = TOUR_CARD_SIZES,
): { src: string; srcSet?: string; sizes?: string } {
  const srcSet = byUrl.get(src);
  return srcSet ? { src, srcSet, sizes } : { src };
}

export function bundledTourCardImageCount(): number {
  return byUrl.size;
}
