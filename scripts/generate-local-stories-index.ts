import { writeFileSync, readFileSync } from "node:fs";
import { LOCAL_STORIES_ARTICLES } from "../src/content/local-stories-articles";
const target = new URL("../src/content/local-stories-index.generated.json", import.meta.url);
const rows = LOCAL_STORIES_ARTICLES.map(({ slug, title, metaDescription, h1, eyebrow, standfirst, signatureSlug, plannerRegionIds, datePublished, dateModified, heroImage, heroImageAlt, relatedReads, sections }) => ({
  slug, title, metaDescription, h1, eyebrow, standfirst, signatureSlug, plannerRegionIds, datePublished, dateModified, heroImage, heroImageAlt, relatedReads,
  sections: sections.map(({ heading }) => ({ heading })),
}));
if (new Set(rows.map(({ slug }) => slug)).size !== rows.length) throw new Error("Duplicate Local Stories slug");
const output = JSON.stringify(rows) + "\n";
if (process.argv.includes("--check")) {
  if (readFileSync(target, "utf8") !== output) throw new Error("Local Stories index stale; run bun scripts/generate-local-stories-index.ts");
} else {
  writeFileSync(target, output);
}
console.log("YES_LOCAL_STORIES_INDEX", JSON.stringify({ count: rows.length, bytes: Buffer.byteLength(output) }));
