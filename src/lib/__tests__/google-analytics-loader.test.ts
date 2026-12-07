import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/analytics-exclusions", () => ({
  isTrackingDisabled: vi.fn(),
}));

import { isTrackingDisabled } from "@/lib/analytics-exclusions";

const disabled = vi.mocked(isTrackingDisabled);
const selector = 'script[src*="googletagmanager.com/gtag/js"]';
let originalGtag: typeof window.gtag;
let originalLayer: typeof window.dataLayer;

beforeEach(() => {
  vi.resetModules();
  disabled.mockReset();
  vi.stubEnv("VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY", "G-TEST123456");
  originalGtag = window.gtag;
  originalLayer = window.dataLayer;
  window.gtag = vi.fn();
  window.dataLayer = [];
});

afterEach(() => {
  document.querySelectorAll(selector).forEach((node) => node.remove());
  window.gtag = originalGtag;
  window.dataLayer = originalLayer;
  vi.unstubAllEnvs();
});

describe("direct GA4 loader traffic exclusions", () => {
  it("does not load or configure GA4 for excluded traffic", async () => {
    disabled.mockReturnValue(true);
    const { initializeGoogleAnalytics } = await import("../google-analytics");
    initializeGoogleAnalytics();
    expect(disabled).toHaveBeenCalled();
    expect(document.querySelector(selector)).toBeNull();
    expect(window.gtag).not.toHaveBeenCalled();
  });

  it("initializes once if tracking becomes allowed, without an automatic page_view", async () => {
    disabled.mockReturnValue(true);
    const { initializeGoogleAnalytics } = await import("../google-analytics");
    initializeGoogleAnalytics();
    disabled.mockReturnValue(false);
    initializeGoogleAnalytics();
    initializeGoogleAnalytics();
    expect(document.querySelectorAll(selector)).toHaveLength(1);
    expect(window.gtag).toHaveBeenCalledWith("config", "G-TEST123456", { send_page_view: false });
    expect(window.gtag).toHaveBeenCalledTimes(2);
  });
});
