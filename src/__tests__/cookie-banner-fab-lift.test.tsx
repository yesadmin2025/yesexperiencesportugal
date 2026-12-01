/**
 * Mobile regression (393px): while the cookie banner is visible on a first
 * visit, the floating WhatsApp support button must sit above it (via the
 * --cookie-banner-lift custom property) and return to its normal position
 * once the banner is dismissed. Consent logic itself is untouched.
 */
import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, cleanup } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CookieConsent } from "@/components/CookieConsent";
import { LocaleProvider } from "@/i18n/locale-context";

const FAB_SRC = readFileSync(
  join(process.cwd(), "src/components/support/WhatsAppSupportButton.tsx"),
  "utf8",
);
const FLOATING_ACTIONS_SRC = readFileSync(
  join(process.cwd(), "src/components/FloatingActions.tsx"),
  "utf8",
);

describe("cookie banner vs floating WhatsApp button (393px)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.style.removeProperty("--cookie-banner-lift");
    // iPhone-class mobile viewport
    (window as unknown as { innerWidth: number }).innerWidth = 393;
    (window as unknown as { innerHeight: number }).innerHeight = 852;
  });

  afterEach(() => {
    cleanup();
    document.documentElement.style.removeProperty("--cookie-banner-lift");
  });

  it("floating buttons consume --cookie-banner-lift in their bottom offset", () => {
    expect(FAB_SRC).toContain("var(--cookie-banner-lift,0px)");
    expect(FLOATING_ACTIONS_SRC).toContain("var(--cookie-banner-lift,0px)");
  });

  it("first visit: banner sets --cookie-banner-lift, dismissing removes it", async () => {
    render(<CookieConsent />);

    // Banner is shown on a first visit (no stored consent).
    expect(screen.getByRole("dialog")).toBeTruthy();

    const lift = document.documentElement.style.getPropertyValue("--cookie-banner-lift");
    // jsdom reports 0 height; the contract is "banner height + 12px gap".
    expect(lift).toBe("12px");

    // Dismiss via "Accept all" — the lift must be removed so the button
    // returns to its normal position.
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /accept all/i }));
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.documentElement.style.getPropertyValue("--cookie-banner-lift")).toBe("");
  });

  it("Portuguese visitors see translated choices and the Portuguese policy", async () => {
    render(<LocaleProvider locale="pt"><CookieConsent /></LocaleProvider>);
    expect(screen.getByText("Utilizamos cookies")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Política de cookies" }).getAttribute("href")).toBe("/pt/cookies");
    expect(screen.queryByText("We use cookies")).toBeNull();
    expect(screen.getByRole("button", { name: "Aceitar todos" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Personalizar" }));
    expect(screen.getByText("Essenciais")).toBeTruthy();
    expect(screen.getByText("Análise")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Guardar preferências" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Só essenciais" }));
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    const stored = JSON.parse(window.localStorage.getItem("yes.cookieConsent.v1") ?? "{}");
    expect(stored.analytics).toBe("denied");
    expect(stored.ads).toBe("denied");
  });

  it("Portuguese policy reflects the existing advertising disclosure", () => {
    const policy = readFileSync(join(process.cwd(), "src/routes/pt.cookies.tsx"), "utf8");
    expect(policy).not.toContain("Não usamos cookies para publicidade");
    expect(policy).toContain("Google Ads");
    expect(policy).toContain("A recusa explícita");
    expect(policy).toContain("Não são enviados dados de contacto das reservas");
  });

  it("returning visitor with stored consent: no banner, no lift", () => {
    window.localStorage.setItem(
      "yes.cookieConsent.v1",
      JSON.stringify({ analytics: "denied", ads: "denied", decidedAt: "2026-09-25T00:00:00Z", version: 1 }),
    );
    render(<CookieConsent />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.documentElement.style.getPropertyValue("--cookie-banner-lift")).toBe("");
  });

  it("both banner actions and the lift contract keep controls tappable (min 44px)", () => {
    render(<CookieConsent />);
    for (const name of [/customise/i, /essential only/i, /accept all/i]) {
      const btn = screen.getByRole("button", { name });
      expect(btn.className).toContain("min-h-11");
    }
    // FAB keeps its 48px mobile target and transition for the lift change.
    expect(FAB_SRC).toContain("h-[48px] w-[48px]");
    expect(FAB_SRC).toContain("transition-all");
  });
});
