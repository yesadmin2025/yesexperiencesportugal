import { describe, expect, it } from "vitest";
import {
  LOCAL_STORIES_ARTICLES as full,
  PUBLISHED_LOCAL_STORIES_ARTICLES as published,
} from "@/content/local-stories-articles";
import {
  LOCAL_STORIES_ARTICLES as summaries,
  PUBLISHED_LOCAL_STORIES_ARTICLES as publishedSummaries,
} from "@/content/local-stories-index";

describe("Lightweight Local Stories index", () => {
  it("preserves every displayed field, search heading and slug in order", () => {
    const expected = full.map(({ slug, title, metaDescription, h1, eyebrow, standfirst, signatureSlug, plannerRegionIds, datePublished, dateModified, heroImage, heroImageAlt, relatedReads, sections }) => ({
      slug, title, metaDescription, h1, eyebrow, standfirst, signatureSlug, plannerRegionIds, datePublished, dateModified, heroImage, heroImageAlt, relatedReads,
      sections: sections.map(({ heading }) => ({ heading })),
    }));
    expect(summaries).toEqual(JSON.parse(JSON.stringify(expected)));
    expect(new Set(summaries.map(a => a.slug)).size).toBe(full.length);
  });
  it("preserves all published routes and retired redirects without shipping article bodies", () => {
    expect(publishedSummaries.map(a => a.slug)).toEqual(published.map(a => a.slug));
    for (const summary of summaries) {
      expect(summary).not.toHaveProperty("faq");
      expect(summary).not.toHaveProperty("directAnswer");
      for (const section of summary.sections) expect(Object.keys(section)).toEqual(["heading"]);
    }
  });
});
