import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  insert: vi.fn(),
  mirror: vi.fn(),
  excluded: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ insert: mocks.insert }) },
}));
vi.mock("@/lib/analytics-events", () => ({ trackEvent: mocks.mirror }));
vi.mock("@/lib/analytics-exclusions", () => ({
  isInternalTelemetryDisabled: mocks.excluded,
}));
vi.mock("@/lib/studio-v3/experiments", () => ({
  assignP14YourDayCtaVariant: () => "control",
}));

import { trackStep } from "../studio-v3-funnel";

const testUrl = "https://example.invalid";
const request = vi.fn();
const originalVitest = process.env.VITEST;

beforeEach(() => {
  delete process.env.VITEST;
  vi.stubEnv("VITE_SUPABASE_URL", testUrl);
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "unit-test-key");
  vi.stubGlobal("fetch", request);
  request.mockReset().mockResolvedValue({ ok: true });
  mocks.insert.mockReset().mockResolvedValue({});
  mocks.mirror.mockReset();
  mocks.excluded.mockReset().mockReturnValue(false);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  if (originalVitest === undefined) delete process.env.VITEST;
  else process.env.VITEST = originalVitest;
});

describe("Studio page-exit telemetry", () => {
  it("uses the existing keepalive transport for abandonment", () => {
    trackStep({ stepNumber: 1, stepKey: "feeling", event: "abandon", value: { ms_on_step: 500 } });
    expect(request).toHaveBeenCalledTimes(1);
    const [url, options] = request.mock.calls[0];
    expect(url).toBe(testUrl + "/rest/v1/studio_v3_funnel_events");
    expect(options).toMatchObject({ method: "POST", keepalive: true });
    expect(JSON.parse(options.body)).toMatchObject({
      step_key: "feeling", event: "abandon", value: { ms_on_step: 500 },
    });
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.mirror).toHaveBeenCalledTimes(1);
  });

  it("retains normal transport for selection events", () => {
    trackStep({ stepNumber: 1, stepKey: "feeling", event: "select", value: { selection: "wine-food" } });
    expect(request).not.toHaveBeenCalled();
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ event: "select" }));
  });

  it("does not send excluded traffic", () => {
    mocks.excluded.mockReturnValue(true);
    trackStep({ stepNumber: 1, stepKey: "feeling", event: "abandon" });
    expect(request).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.mirror).not.toHaveBeenCalled();
  });

  it("keeps payment confirmation on the navigation-safe path", () => {
    trackStep({ stepNumber: 9, stepKey: "confirmation", event: "secure_confirm" });
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][1].keepalive).toBe(true);
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("falls back to the existing client when REST configuration is absent", () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    trackStep({ stepNumber: 1, stepKey: "feeling", event: "abandon" });
    expect(request).not.toHaveBeenCalled();
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ event: "abandon" }));
  });
});
