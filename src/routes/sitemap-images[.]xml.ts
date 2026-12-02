import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

import { publicSignatureTours } from "@/data/signatureTours";
import { abs, SITE_URL } from "@/lib/seo";
import { getViatorMeta } from "@/data/signatureToursViator";
import { getTourGallery } from "@/lib/tour-gallery";

const BASE_URL = SITE_URL;

/**
 * /sitemap-images.xml — Google Images discovery for our own photography.
 *
 * Use the same curated gallery source as the public tour page, together
 * with its permanent metadata/fallback cover. Never advertise expiring
 * signed storage URLs, and do not enumerate private storage objects.
 * No lastmod (there is no reliable per-image change timestamp).
 */

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Only permanent, same-origin image assets; never signed or tokenized URLs. */
function stableImageUrl(src: string): string | null {
  try {
    const url = new URL(abs(src));
    if (
      url.origin !== BASE_URL ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      /\/storage\/v1\//i.test(url.pathname) ||
      !/\.(?:avif|webp|jpe?g|png|gif)$/i.test(url.pathname)
    ) return null;
    return url.href;
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/sitemap-images.xml")({
  server: {
    handlers: {
      GET: async () => {
        const blocks = publicSignatureTours
          .map((tour) => {
            const gallery = getTourGallery(tour, getViatorMeta(tour.id));
            const galleryImages = gallery
              .map((photo) => stableImageUrl(photo.src))
              .filter((src): src is string => src !== null);
            // Preserve the stable metadata cover and use legacy gallery assets
            // only as a fallback if no curated permanent images are available.
            const images = [
              ...galleryImages,
              ...[tour.img, ...(galleryImages.length ? [] : tour.gallery ?? [])]
                .map(stableImageUrl)
                .filter((src): src is string => src !== null),
            ];
            const unique = Array.from(new Set(images));
            if (unique.length === 0) return null;
            return [
              `  <url>`,
              `    <loc>${BASE_URL}/tours/${tour.id}</loc>`,
              ...unique.flatMap((src) => [
                `    <image:image>`,
                `      <image:loc>${esc(src)}</image:loc>`,
                `    </image:image>`,
              ]),
              `  </url>`,
            ].join("\n");
          })
          .filter((block): block is string => Boolean(block));

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`,
          ...blocks,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
