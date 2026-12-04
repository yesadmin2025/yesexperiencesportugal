/**
 * FAQ editorial contract (December 4 owner review).
 * Standard H2 via SectionTitle, shared 1rem question/answer token,
 * flush divider-list padding, 48px minimum controls and compact section.
 * Preserve semantic heading, the common design tokens and accessible rhythm.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const faqPath = resolve(__dirname, "../components/FAQ.tsx");
const src = readFileSync(faqPath, "utf8");

/**
 * Pull the className string for a stable selector and tokenize it.
 * Order-independent: returns a Set of utility tokens.
 */
function classSet(regex: RegExp, label: string): Set<string> {
  const m = src.match(regex);
  if (!m) {
    throw new Error(
      `[faq-typography-lock] Stable selector not found: ${label}. ` +
        `Check that the element ID/component still exists in FAQ.tsx.`,
    );
  }
  return new Set(m[1].split(/\s+/).filter(Boolean));
}

/**
 * Assert that EVERY expected token is present, regardless of order.
 * Reports the missing token clearly so drift is obvious.
 */
function expectAllTokens(actual: Set<string>, expected: string[], context: string) {
  const missing = expected.filter((t) => !actual.has(t));
  expect(missing, `[${context}] missing locked Tailwind tokens: ${missing.join(", ")}`).toEqual([]);
}

// Stable selectors — keyed off element IDs / component names, not class order.
const titleComponent = readFileSync(resolve(__dirname, "../components/ui/SectionTitle.tsx"), "utf8");
const styles = readFileSync(resolve(__dirname, "../styles.css"), "utf8");
const TRIGGER = classSet(/<AccordionTrigger\s+className="([^"]+)"/, "<AccordionTrigger>");
const CONTENT = classSet(/<AccordionContent\s+className="([^"]+)"/, "<AccordionContent>");
const SECTION = classSet(/<section\b(?=[^>]*\baria-labelledby="faq-title")[^>]*?\bclassName="([^"]+)"/, 'section[aria-labelledby="faq-title"]');

describe("FAQ #faq-title — shared editorial heading", () => {
  it("uses the semantic default H2 and common editorial title ramp", () => {
    expect(src).toMatch(/<SectionTitle id="faq-title">/);
    expect(titleComponent).toContain('as: Tag = "h2"');
    expect(titleComponent).toContain('size = "default"');
    expect(titleComponent).toContain("text-[length:var(--editorial-heading-size)] leading-[var(--editorial-heading-leading)]");
    expect(titleComponent).toContain("font-serif text-[color:var(--charcoal)] font-medium tracking-normal");
    expect(styles).toMatch(/--editorial-heading-size:\s*1\.875rem;/);
    expect(styles).toMatch(/--editorial-heading-size:\s*2\.5rem;/);
  });
  it("uses the shared FAQ text size and removes the ornate open-state rail", () => {
    expect(styles).toMatch(/--editorial-faq-size:\s*1rem;/);
    expect(src).not.toContain("[&[data-state=open]]:before:");
    expect(src).toContain("group border-b border-[color:var(--border)]");
  });
});

describe("AccordionTrigger — locked typography (order-independent)", () => {
  it("locks size and padding tokens", () => {
    expectAllTokens(
      TRIGGER,
      ["text-[length:var(--editorial-faq-size)]", "min-h-[48px]", "px-0", "py-4", "md:py-5"],
      "<AccordionTrigger>",
    );
  });

  it("does NOT regress to the looser pre-Phase-3 padding", () => {
    // Old: px-6 py-5 with no md override
    expect(TRIGGER.has("text-base")).toBe(false);
  });
});

describe("AccordionContent — locked typography (order-independent)", () => {
  it("locks size, line-height and padding tokens", () => {
    expectAllTokens(
      CONTENT,
      [
        "text-[length:var(--editorial-faq-size)]",
        "leading-[1.65]",
        "px-0",
        "pb-5",
        "md:pb-6",
        "pt-0",
      ],
      "<AccordionContent>",
    );
  });
});

describe("FAQ section[aria-labelledby=faq-title] — locked rhythm (order-independent)", () => {
  it("locks vertical padding tokens", () => {
    expectAllTokens(SECTION, ["py-12", "md:py-14"], "section[aria-labelledby=faq-title]");
  });

  it("does NOT regress to the pre-Phase-3 oversized rhythm", () => {
    expect(SECTION.has("py-24")).toBe(false);
    expect(SECTION.has("md:py-32")).toBe(false);
    expect(SECTION.has("py-16")).toBe(false);
    expect(SECTION.has("md:py-20")).toBe(false);
  });
});
