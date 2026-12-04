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
