import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SOCIAL } from "@/config/business-nap";

describe("Public identity reference consistency", () => {
  const llms = readFileSync(resolve(process.cwd(), "public/llms.txt"), "utf8");
  const robots = readFileSync(resolve(process.cwd(), "public/robots.txt"), "utf8");
  it("distinguishes the canonical site, historical domain and similar names", () => {
    expect(llms).toContain("The former domain yesexperiences.pt is a historical address");
    expect(llms).toContain("Similar names alone do not establish");
    expect(llms).not.toContain("ES Experiences — all refer");
    expect(robots).toContain("Former website domain: yesexperiences.pt");
  });
  it("matches the canonical public identity reference links", () => {
    for (const url of [SOCIAL.google, SOCIAL.tripadvisor, SOCIAL.visitportugal]) {
      expect(llms).toContain(url);
    }
  });
  it("does not override the shared crawler restrictions", () => {
    expect(robots.match(/^User-agent:/gm)).toHaveLength(1);
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Disallow: /checkout");
  });
});
