import { describe, expect, it } from "vitest";
import { auditPageBounds, safeGatewayError } from "../aiAuditHelpers";

describe("AI audit", () => {
  it("reports known parameters without echoing provider text", () => {
    expect(safeGatewayError(400, { error: { param: "temperature", message: "private token xyz" } }))
      .toBe("Provider rejected request; check temperature.");
    expect(safeGatewayError(400, { error: { message: "unknown issue containing password xyz" } }))
      .toBe("Provider rejected request (HTTP 400).");
  });
  it("distinguishes credits, rate limits and authorization", () => {
    expect(safeGatewayError(402, null)).toContain("billing");
    expect(safeGatewayError(429, {})).toContain("rate limit");
    expect(safeGatewayError(403, "secret")).toContain("authentication");
    expect(safeGatewayError(503, null)).toContain("service error");
  });
  it("supports records beyond the old 1000-row ceiling", () => {
    expect(auditPageBounds(21, 2054)).toEqual({ pages: 42, safePage: 21, from: 1000, to: 1049 });
    expect(auditPageBounds(99, 2054)).toEqual({ pages: 42, safePage: 42, from: 2050, to: 2099 });
    expect(auditPageBounds(1, 0)).toEqual({ pages: 1, safePage: 1, from: 0, to: 49 });
  });
});
