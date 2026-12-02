import { describe, expect, it } from "vitest";
import { reviewSourceUrl } from "../lib/review-source-url";

describe("review source attribution", () => {
  it("preserves HTTPS links to the attributed platform", () => {
    const url = "https://www.tripadvisor.pt/ShowUserReviews-g123-d456-r789.html";
    expect(reviewSourceUrl("tripadvisor", url)).toBe(url);
    expect(reviewSourceUrl("viator", "https://www.viator.com/tours/Lisbon/example")).not.toBeNull();
  });
  it("never substitutes another platform or links first-party reviews externally", () => {
    expect(reviewSourceUrl("tripadvisor", "https://www.viator.com/tours/Lisbon/example")).toBeNull();
    expect(reviewSourceUrl("first_party", "https://www.tripadvisor.com/")).toBeNull();
    expect(reviewSourceUrl("tripadvisor", null)).toBeNull();
  });
  it("rejects lookalike domains, unsafe protocols and malformed URLs", () => {
    for (const url of ["https://tripadvisor.com.example.org/", "https://tripadvisor.com@evil.example/", "http://www.tripadvisor.com/", "javascript:alert(1)", "/reviews"]) {
      expect(reviewSourceUrl("tripadvisor", url)).toBeNull();
    }
  });
});
