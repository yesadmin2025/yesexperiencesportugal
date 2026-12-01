/**
 * Cookie consent banner — RGPD + Google Consent Mode v2.
 *
 * Consent Mode v2 is already booted in `src/routes/__root.tsx` with all
 * signals denied by default. This component captures the user's choice
 * and calls `gtag('consent','update', …)` accordingly. Choice is
 * persisted in localStorage so the banner never reappears once decided.
 *
 * The footer surfaces a "Cookie preferences" link that dispatches
 * `yes:open-cookie-consent` to let guests revise their choice later.
 */

import * as React from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { useLocale } from "@/i18n/locale-context";
import { trackEvent, setAnalyticsConsent } from "@/lib/analytics-events";
import { Button } from "@/components/ui/button";
import { AD_NOTICE_VERSION, lookupAdRegion, requiresAdConsent, recordAdDecision, syncGoogleAds } from "@/lib/google-ads";

const STORAGE_KEY = "yes.cookieConsent.v1";
const OPEN_EVENT = "yes:open-cookie-consent";

type ConsentState = "granted" | "denied";

interface ConsentChoice {
  analytics: ConsentState;
  ads: ConsentState;
  decidedAt: string;
  version: 1;
  noticeVersion?: string;
}

function applyConsent(choice: Pick<ConsentChoice, "analytics" | "ads">) {
  const g = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof g === "function") {
    g("consent", "update", {
      analytics_storage: choice.analytics,
      ad_storage: choice.ads,
      ad_user_data: "denied",
      ad_personalization: choice.ads,
    });
  }
}

function persist(choice: ConsentChoice) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
    document.cookie = `${STORAGE_KEY}=1; path=/; max-age=${60 * 60 * 24 * 180}; SameSite=Lax`;
  } catch {
    /* no-op */
  }
}

function readStored(): ConsentChoice | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ConsentChoice;
  } catch {
    return null;
  }
}

export function CookieConsent() {
  const hydrated = useHydrated();
  const isPt = useLocale() === "pt";
  const [open, setOpen] = React.useState(false);
  const [customize, setCustomize] = React.useState(false);
  const [analytics, setAnalytics] = React.useState(true);
  const [ads, setAds] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  // Conversion-critical UI (guest details, checkout, validation toasts) must
  // never be blocked by the consent bar on small screens.
  const [conversionOverlayOpen, setConversionOverlayOpen] = React.useState(false);
  const cardRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!hydrated) return;
    const sync = () =>
      setConversionOverlayOpen(
        document.querySelectorAll(
          '[role="dialog"][data-state="open"]:not([data-cookie-consent-dialog]), [role="dialog"][aria-modal="true"]:not([data-cookie-consent-dialog]), [data-radix-dialog-content], [data-sonner-toast][data-visible="true"]',
        ).length > 0,
      );
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-state", "aria-modal"],
    });
    return () => observer.disconnect();
  }, [hydrated]);

  React.useEffect(() => {
    if (!hydrated) return;
    if (open && !conversionOverlayOpen) {
      document.documentElement.dataset.cookieConsentOpen = "true";
    } else {
      delete document.documentElement.dataset.cookieConsentOpen;
    }
    return () => {
      delete document.documentElement.dataset.cookieConsentOpen;
    };
  }, [conversionOverlayOpen, hydrated, open]);

  // While the banner is visible, publish its height (+ a small gap) as
  // --cookie-banner-lift so floating buttons (WhatsApp support, FloatingActions)
  // sit above it instead of being covered. Removed as soon as the banner
  // closes, returning the buttons to their normal position.
  React.useEffect(() => {
    if (!hydrated || !open || conversionOverlayOpen) return;
    const root = document.documentElement;
    const card = cardRef.current;
    if (!card) return;
    const GAP_PX = 12;
    const apply = () => {
      root.style.setProperty(
        "--cookie-banner-lift",
        `${Math.ceil(card.getBoundingClientRect().height) + GAP_PX}px`,
      );
    };
    apply();
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(apply) : null;
    observer?.observe(card);
    window.addEventListener("resize", apply);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", apply);
      root.style.removeProperty("--cookie-banner-lift");
    };
  }, [conversionOverlayOpen, hydrated, open, customize]);

  React.useEffect(() => {
    if (!hydrated) return;
    const existing = readStored();
    if (!existing) {
      // No decision yet — hold custom events in the queue until the guest
      // chooses (they flush automatically on "granted").
      setAnalyticsConsent("denied");
      setOpen(true);
    } else {
      // Re-apply on every mount so late-loading GTM sees the correct signals.
      applyConsent(existing);
      setAnalyticsConsent(existing.analytics);
      if (existing.analytics === "granted") {
        trackEvent("page_view", {
          page_path: window.location.pathname,
          page_location: `${window.location.origin}${window.location.pathname}`,
          page_title: document.title,
        });
      }
      if (existing.ads === "granted" && existing.noticeVersion !== AD_NOTICE_VERSION) {
        void lookupAdRegion().then((country) => {
          if (requiresAdConsent(country)) {
            setAnalytics(existing.analytics === "granted");
            setAds(false);
            setOpen(true);
          }
        });
      }
    }
    const onOpen = () => {
      const cur = readStored();
      if (cur) {
        setAnalytics(cur.analytics === "granted");
        setAds(cur.ads === "granted");
      }
      setCustomize(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      const latest = readStored();
      if (latest) {
        applyConsent(latest);
        setAnalyticsConsent(latest.analytics);
        setAnalytics(latest.analytics === "granted");
        setAds(latest.ads === "granted");
      }
      void syncGoogleAds();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      window.removeEventListener("storage", onStorage);
    };
  }, [hydrated]);

  const commit = React.useCallback(
    async (choice: Pick<ConsentChoice, "analytics" | "ads">, source: string) => {
      if (saving) return;
      setSaving(true);
      try {
        await recordAdDecision(choice.ads, choice.analytics);
      } catch {
        // A grant without retained evidence must not enable advertising.
        choice = { ...choice, ads: "denied" };
      }
      const full: ConsentChoice = { ...choice, decidedAt: new Date().toISOString(), version: 1, noticeVersion: AD_NOTICE_VERSION };
      persist(full);
      applyConsent(full);
      void syncGoogleAds();
      setAnalyticsConsent(full.analytics);
      // GTM starts while Consent Mode is denied, so its automatic initial
      // page view cannot be collected. Emit that one page view immediately
      // after a first-time grant; later SPA navigations are handled by
      // usePageViewTracking.
      if (full.analytics === "granted") {
        trackEvent("page_view", {
          page_path: window.location.pathname,
          page_location: `${window.location.origin}${window.location.pathname}`,
          page_title: document.title,
        });
      }
      trackEvent("consent_choice", {
        source,
        analytics: full.analytics,
        ads: full.ads,
      });
      setOpen(false);
      setCustomize(false);
      setSaving(false);
    },
    [saving],
  );

  if (!hydrated || !open || conversionOverlayOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-consent-title"
      data-cookie-consent-dialog
      className="fixed inset-x-0 bottom-0 z-[70] pointer-events-none px-0 pb-0 sm:px-5 sm:pb-4"
    >
      <div
        ref={cardRef}
        className="cookie-consent-card pointer-events-auto mx-auto max-w-none overflow-hidden rounded-t-[8px] border-t border-[color:var(--charcoal)]/[0.1] bg-[color:var(--ivory)] shadow-[var(--shadow-elevated)] sm:max-w-[980px] sm:rounded-[6px] sm:border"
      >
        <div
          data-cookie-card
          className={
            customize
              ? "px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-4"
              : "px-3 pt-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] sm:flex sm:items-center sm:gap-5 sm:px-5 sm:py-2.5"
          }
        >
          <div className={customize ? undefined : "sm:flex-1"}>
            <p
              id="cookie-consent-title"
              className="font-sans text-[12px] font-semibold leading-[1.25] text-[color:var(--charcoal)] sm:text-[15px]"
            >
              {isPt ? "Utilizamos cookies" : "We use cookies"}
            </p>
            <p className="mt-0.5 max-w-[62ch] font-sans text-[12px] leading-[1.4] text-[color:var(--charcoal-soft)] sm:leading-[1.42]">
              {isPt
                ? "Os cookies essenciais permitem o funcionamento do site. Os cookies opcionais de análise e publicidade da Google medem visitas e melhoram a apresentação de anúncios."
                : "Essential cookies keep the site working. Optional Google analytics and advertising measure visits and improve ad delivery."}{" "}
              <a
                href={isPt ? "/pt/cookies" : "/cookies"}
                className="underline decoration-[color:var(--gold-warm)]/60 underline-offset-[3px] hover:text-[color:var(--charcoal)]"
              >
                {isPt ? "Política de cookies" : "Cookie policy"}
              </a>
              .
            </p>
          </div>

          {customize && (
            <div className="mt-3 space-y-2.5 rounded-md bg-[color:var(--sand,rgba(201,169,106,0.06))] p-3">
              <ConsentRow
                label={isPt ? "Essenciais" : "Essential"}
                hint={isPt ? "Necessários ao funcionamento do site. Sempre ativos." : "Required for the site to work. Always on."}
                checked
                disabled
                onChange={() => {}}
              />
              <ConsentRow
                label={isPt ? "Análise" : "Analytics"}
                hint={isPt ? "Métricas anónimas de utilização (GA4)." : "Anonymous usage metrics (GA4)."}
                checked={analytics}
                onChange={setAnalytics}
              />
              <ConsentRow
                label="Marketing"
                hint={isPt ? "Google Ads: medição de publicidade e apresentação de anúncios. Os dados de contacto das reservas não são partilhados. Pode alterar esta escolha a qualquer momento nas preferências abaixo." : "Google Ads: advertising measurement and ad delivery. No booking contact details are shared. Change this choice anytime below."}
                checked={ads}
                onChange={setAds}
              />
            </div>
          )}

          <div
            className={
              customize
                ? "mt-3 flex items-center justify-end gap-2"
                : "mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 sm:mt-0 sm:shrink-0 sm:flex-nowrap sm:gap-2"
            }
          >
            {!customize ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setCustomize(true)}
                  className="tap min-h-11 shrink-0 rounded-sm px-2 text-[11.5px] uppercase tracking-[0.06em] text-[color:var(--charcoal-soft)] hover:bg-transparent hover:text-[color:var(--teal)] sm:px-3 sm:tracking-[0.16em]"
                >
                  {isPt ? "Personalizar" : "Customise"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={() => commit({ analytics: "denied", ads: "denied" }, "essential_only")}
                  className="tap min-h-11 flex-1 rounded-sm border-[color:var(--charcoal)]/[0.18] bg-transparent px-2 text-[11.5px] uppercase tracking-[0.04em] text-[color:var(--charcoal)] shadow-none hover:border-[color:var(--teal)] hover:bg-transparent hover:text-[color:var(--teal)] sm:flex-none sm:px-3 sm:tracking-[0.14em]"
                >
                  {isPt ? "Só essenciais" : "Essential only"}
                </Button>
                <Button
                  type="button"
                  onClick={() => commit({ analytics: "granted", ads: "granted" }, "accept_all")}
                  disabled={saving}
                  className="tap min-h-11 flex-1 rounded-sm bg-[color:var(--teal)] px-2 text-[11.5px] uppercase tracking-[0.05em] text-[color:var(--ivory)] shadow-none hover:bg-[color:var(--teal-2)] sm:flex-none sm:px-4 sm:tracking-[0.16em]"
                >
                  {isPt ? "Aceitar todos" : "Accept all"}
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setCustomize(false)}
                  className="tap min-h-11 rounded-sm text-[11px] uppercase tracking-[0.16em] text-[color:var(--charcoal-soft)]"
                >
                  {isPt ? "Voltar" : "Back"}
                </Button>
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    commit(
                      {
                        analytics: analytics ? "granted" : "denied",
                        ads: ads ? "granted" : "denied",
                      },
                      "customise_save",
                    )
                  }
                  className="tap min-h-11 rounded-sm bg-[color:var(--teal)] px-4 text-[11px] uppercase tracking-[0.12em] text-[color:var(--ivory)] shadow-none hover:bg-[color:var(--teal-2)]"
                >
                  {isPt ? "Guardar preferências" : "Save preferences"}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ConsentRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      className={`flex items-start justify-between gap-4 ${disabled ? "opacity-70" : "cursor-pointer"}`}
    >
      <span className="flex-1">
        <span className="block text-[12px] uppercase tracking-[0.2em] text-[color:var(--charcoal)]">
          {label}
        </span>
        <span className="mt-1 block text-[12px] leading-[1.5] text-[color:var(--charcoal-soft)] font-[family-name:var(--font-sans)] normal-case tracking-normal">
          {hint}
        </span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 accent-[color:var(--teal)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--teal)]"
      />
    </label>
  );
}

/** Trigger the banner in "customise" mode from anywhere (e.g. footer link). */
export function openCookieConsent() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("yes:open-cookie-consent"));
}
