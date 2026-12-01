/** Canonical premium chapter markup and shared typography contract. */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
const read = (file: string) => readFileSync(resolve(__dirname, "..", file), "utf8");
const home = read("routes/index.tsx");
const journey = read("components/home/RecentJourney.tsx");
const intro = read("components/ui/EditorialChapterIntro.tsx");
const title = read("components/ui/SectionTitle.tsx");
const css = read("styles.css");

describe("Homepage H2 — canonical premium hierarchy", () => {
  it("uses the same chapter primitive for all three commercial introductions", () => {
    for (const id of ["studio-title", "signatures-title"]) {
      expect(home).toMatch(new RegExp(`<EditorialChapterIntro\\s+id="${id}"`));
    }
    expect(journey).toMatch(/<EditorialChapterIntro\s+id="bespoke-designer-title"/);
    expect(intro).toContain('<SplitLines as="h2" id={id}');
    expect(intro).toContain("<SectionTitle.Em");
  });
  it("uses the same canonical ramp in static and animated headings", () => {
    expect(title).toContain("text-[length:var(--editorial-heading-size)] leading-[var(--editorial-heading-leading)]");
    expect(title).toContain("font-medium tracking-normal");
    expect(css).toContain("--editorial-heading-size: 1.875rem;");
    expect(css).toContain("--editorial-heading-size: 2.5rem;");
    expect(css).toMatch(/\.home-energy :is\(\.home-major-intro, \.home-editorial-intro\) > :is\(h2, \.motion-split, \.scene-title\)\s*\{[^}]*font-size: var\(--editorial-heading-size\)/);
    expect(css).toContain("--editorial-heading-weight: 500;");
  });
  it("keeps all commercial eyebrows on the shared primitive", () => {
    for (const label of ["Experience Studio", "Signature Experiences"]) expect(home).toContain(`label="${label}"`);
    expect(journey).toContain('label="Portugal Travel Designer"');
    expect(intro).toContain("<Eyebrow>{label}</Eyebrow>");
    expect(read("components/ui/Eyebrow.tsx")).toContain('"he-eyebrow-bar"');
  });
});
