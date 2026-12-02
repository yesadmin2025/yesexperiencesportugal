import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Press editorial evidence", () => {
  const page = readFileSync(resolve(process.cwd(), "src/routes/press.tsx"), "utf8");
  it("links to original independent accounts and distinguishes them from current offers", () => {
    for (const slug of [
      "best-way-portugal-s-alentejo-wine-region-in-a-day",
      "great-day-lisbon-s-setubal-wine-region",
      "tips-portugal-guidebooks-may-not-tell-you",
    ]) {
      expect(page).toContain("https://www.winewithourfamily.com/post/" + slug);
    }
    expect(page).toContain("These are historical accounts");
    expect(page).toContain("https://www.visitportugal.com/en/content/yesexperiences-portugal");
    expect(page).toContain('to="/lisbon-wine-tours"');
  });
});
