import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Day tour public catalog metadata", () => {
  for (const [file, textName] of [
    ["day-tours.tsx", "DAY_TOURS_DESCRIPTION"],
    ["pt.day-tours.tsx", "DESCRIPTION"],
  ]) {
    it("describes the actual public day tour collection in " + file, () => {
      const source = readFileSync(resolve(process.cwd(), "src/routes", file), "utf8");
      const description = source.match(new RegExp("const " + textName + " =\\s*\"([^\"]+)\""))?.[1];
      expect(description).toBeDefined();
      expect(description).toContain("Arrábida");
      expect(description).toContain("Sintra");
      expect(description).toContain("Évora");
      expect(description).not.toMatch(/Douro|instant confirmation|confirmação imediata/i);
      expect(source).toMatch(new RegExp('name: "description",\\s*content:\\s*' + textName));
      expect(source).toContain('property: "og:description"');
    });
  }
});
