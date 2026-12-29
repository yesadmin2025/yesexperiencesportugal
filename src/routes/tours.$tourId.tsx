import { TourContextLinks } from "@/components/tours/TourContextLinks";
import { isPendingVenueSignature } from "@/data/pendingSignatures";
import { SITE_RATING_LABEL } from "@/config/trust-certificate";
import { ShareDayButton } from "@/components/ShareDayButton";
import {
  createFileRoute,
  Link,
  Outlet,
  notFound,
  redirect,
  useRouterState,
} from "@tanstack/react-router";

import { SiteLayout } from "@/components/SiteLayout";
import { SiteBreadcrumbs } from "@/components/SiteBreadcrumbs";
import { Clock, MapPin, ArrowLeft, Check, Sparkles, Info, Heart, Shield, Star } from "lucide-react";
import {
  publicSignatureTours,
  signatureTours,
  findTour,
  isValidTourId,
  type SignatureTour,
  type TourStop,
} from "@/data/signatureTours";
import { getViatorMeta, type ViatorMeta } from "@/data/signatureToursViator";
import {
  bookableIncluded,
  bookableStops,
  validateTour,
  logTourValidation,
} from "@/lib/viatorValidation";
import { useEffect } from "react";
import { SimpleBookingForm } from "@/components/SimpleBookingForm";
import { MobileReserveBar } from "@/components/booking/MobileReserveBar";
import { dispatchSignatureReserveIntent } from "@/lib/booking/reserve-intent";
import { useImportedTourImages } from "@/hooks/use-imported-tour-images";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { DirectAnswer } from "@/components/DirectAnswer";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { CtaButton, CtaMotionArrow } from "@/components/ui/CtaButton";
import { Scene } from "@/components/motion/Scene";

import { CtaPair } from "@/components/ui/CtaPair";
import { breadcrumbLd, tourProductLd, faqPageLd, jsonLdScript } from "@/lib/jsonld";
import { getFaqForTour } from "@/content/seo-faq";
import { getTourGallery, getHeroAlt } from "@/lib/tour-gallery";
import { getTourContent, signatureDurationLabel } from "@/lib/tourContent";
import { getSignatureCardHighlights } from "@/lib/signatureCardHighlights";
import { getFirstPartyReviewBundle } from "@/lib/reviews.functions";
import { projectPublicSotItinerary } from "@/lib/publicItineraryProjection";
import { publicItineraryStops, routeGlancePoints } from "@/lib/tourItineraryStops";
import { RouteGlance } from "@/components/tours/RouteGlance";

import { TourReviews } from "@/components/TourReviews";
import { PriceQualifier } from "@/components/ui/PriceQualifier";
import { GroupSizePriceRow } from "@/components/tours/GroupSizePriceRow";
import { GuestReviewForm } from "@/components/reviews/GuestReviewForm";
import { RecognisedByGuides } from "@/components/RecognisedByGuides";
import { CredentialStrip } from "@/components/ui/CredentialStrip";
import { TourImage } from "@/components/tours/TourImage";
import { TourFaq } from "@/components/tours/TourFaq";
import { useMarketingMotion } from "@/hooks/use-marketing-motion";
import { PriceCurrencyChip } from "@/components/PriceCurrencyChip";
import { PriceEur } from "@/components/ui/PriceEur";
import { useAdminTourPhotos } from "@/lib/useAdminTourPhotos";

import { CANCELLATION } from "@/config/business-nap";
import { resolveLegacyTourId } from "@/lib/legacy-tour-redirects";
import { TourEditorialNote } from "@/components/tours/TourEditorialNote";
import { getPublishedExperienceContent } from "@/lib/experienceContent.functions";
import { getSignatureSeo } from "@/content/signature-seo";
import { withFirstPartyReviews } from "@/lib/first-party-review-schema";
import { getPublicTourPriceTierRows } from "@/lib/tourPriceTiers.functions";
import { normaliseTourPriceTierRows, TOUR_PRICE_TIERS_QUERY_KEY } from "@/hooks/use-tour-price-tiers";
import type { TourPriceTiersMap } from "@/hooks/use-tour-price-tiers";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";


export const Route = createFileRoute("/tours/$tourId")({
  beforeLoad: ({ params }) => {
    const current = resolveLegacyTourId(params.tourId);
    if (current) {
      throw redirect({
        to: "/tours/$tourId",
        params: { tourId: current },
        statusCode: 301,
        replace: true,
      });
    }
    // Pending-venue Signatures are not publicly released yet: no page, no
    // reserve flow. Data stays intact for release (see pendingSignatures.ts).
    if (isPendingVenueSignature(params.tourId)) {
      throw redirect({ to: "/experiences", statusCode: 302, replace: true });
    }
  },
  loader: async ({ params }) => {
    const base = findTour(params.tourId);
    if (!base) throw notFound();
    // Owner-edited editorial copy, when published. Falls back silently to the
    // code copy so the page can never render an empty teaser or intro.
    let tour = base;
    // Verified highlights (Viator source of truth) are the default; the
    // owner's published list wins when it exists.
    const verifiedHighlights = getTourContent(params.tourId).highlights;
    tour = {
      ...base,
      highlights: verifiedHighlights.length > 0 ? verifiedHighlights : base.highlights,
    };
    let priceState: ReturnType<typeof dehydrate> | null = null;
    // Use the same read-only public pricing source for every released Signature.
    // The full-group anchor and checkout tier data are hydrated together.
    try {
      const rows = await getPublicTourPriceTierRows();
      const overrides = normaliseTourPriceTierRows(rows);
      const fullGroupRate = overrides[base.id]?.[8];
      if (typeof fullGroupRate === "number" && Number.isFinite(fullGroupRate) && fullGroupRate > 0) {
        tour = {
          ...tour,
          priceFrom: fullGroupRate,
          contextParagraph: tour.contextParagraph?.replace(`€${base.priceFrom}`, `€${fullGroupRate}`),
        };
        const prices = new QueryClient();
        prices.setQueryData<TourPriceTiersMap>(TOUR_PRICE_TIERS_QUERY_KEY, overrides);
        priceState = dehydrate(prices);
      }
    } catch {
      // Network failure keeps this tour's approved direct-price fallback.
    }
    try {
      const override = await getPublishedExperienceContent({ data: { tourId: params.tourId } });
      if (override) {
        tour = {
          ...tour,
          blurb: override.blurb ?? base.blurb,
          intro: override.intro ?? base.intro,
          highlights: override.highlights ?? tour.highlights,
          fitsBest: override.fitsBest ?? base.fitsBest,
          durationHours: override.durationHours ?? base.durationHours,
        };
      }
    } catch {
      /* copy overrides are optional — never block the page */
    }
    // Keep visible guest reviews on the first request without rating schema.
    let firstPartyReviews: Awaited<ReturnType<typeof getFirstPartyReviewBundle>> | null = null;
    try {
      firstPartyReviews = await getFirstPartyReviewBundle({ data: { tourId: params.tourId } });
    } catch {
      /* Guest reviews must never block the booking page. */
    }
    return { tour, firstPartyReviews, priceState };
  },

  head: ({ params, loaderData }) => {
    const url = `https://yesexperiencesportugal.com/tours/${params.tourId}`;
    // loaderData is undefined during SSR head evaluation in some cases —
    // resolve the tour directly from params to guarantee JSON-LD is emitted.
    const t = loaderData?.tour ?? findTour(params.tourId);
    if (!t)
      return {
        meta: [
          { title: "Signature not found — YES Experiences Portugal" },
          { name: "robots", content: "noindex, nofollow" },
        ],
      };
    const img = t.img?.startsWith("http") ? t.img : `https://yesexperiencesportugal.com${t.img}`;
    // LCP preload — the hero <img> on this route uses the same resolution
    // chain (localGallery → viator gallery → t.img). We preload t.img
    // as the safe cross-render candidate; the actual hero will hit warm
    // cache when it renders (or fall back cleanly if the resolver picks
    // a different source). Absolute URL keeps SSR + CDN happy.
    const lcpHref = t.img?.startsWith("http") ? t.img : t.img;

    // Keep <title> under 60 chars for SERP truncation. When the tour supplies
    // an explicit `seoTitle` (Phase 2 SEO focus tours) use it verbatim.
    // Otherwise auto-build: full brand suffix → short suffix → raw → truncated.
    const SUFFIX_PRIVATE = " · Private Tour Portugal | YES";
    const SUFFIX_FULL = " — YES Experiences Portugal";
    const SUFFIX_SHORT = " | YES Portugal";
    const hasPrivate = /private/i.test(t.title);
    const seo = getSignatureSeo(t.id);
    const pageTitle =
      seo?.title ??
      t.seoTitle ??
      (!hasPrivate && t.title.length + SUFFIX_PRIVATE.length <= 60
        ? `${t.title}${SUFFIX_PRIVATE}`
        : t.title.length + SUFFIX_FULL.length <= 60
          ? `${t.title}${SUFFIX_FULL}`
          : t.title.length + SUFFIX_SHORT.length <= 60
            ? `${t.title}${SUFFIX_SHORT}`
            : t.title.length <= 60
              ? t.title
              : `${t.title.slice(0, 57)}…`);
    // Fallback descriptions get one booking-intent sentence when the blurb
    // leaves room inside the 165-char snippet budget. Tours with a curated
    // `seoDescription` are used verbatim.
    const BOOK_INTENT = " Book this private day in Portugal — instant confirmation.";
    const pageDescription =
      seo?.description ??
      t.seoDescription ??
      (t.blurb.length + BOOK_INTENT.length <= 165 ? `${t.blurb}${BOOK_INTENT}` : t.blurb);
    const sharePrice = (t as { priceFrom?: number }).priceFrom;
    const shareBase = seo?.ogDescription ?? pageDescription;
    const shareDescription =
      typeof sharePrice === "number" && !shareBase.includes("€")
        ? `From €${Math.round(sharePrice)} per person · ${shareBase}`
        : shareBase;

    return {
      meta: [
        { title: pageTitle },
        { name: "description", content: pageDescription },
        { property: "og:title", content: pageTitle },
        { name: "twitter:title", content: pageTitle },
        { property: "og:description", content: shareDescription },
        { name: "twitter:description", content: shareDescription },

        { property: "og:image", content: img },
        { property: "og:image:alt", content: `${t.title} with YES Experiences Portugal` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: img },
        { name: "twitter:image:alt", content: `${t.title} with YES Experiences Portugal` },
        { property: "og:url", content: url },
        { property: "og:type", content: "product" },
      ],

      links: [
        { rel: "canonical", href: url },
        { rel: "preload", as: "image", href: lcpHref, fetchPriority: "high" },
      ],
      scripts: [
        jsonLdScript(
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Signature Experiences", path: "/experiences" },
            { name: t.title, path: `/tours/${params.tourId}` },
          ]),
        ),
        jsonLdScript(
            (() => {
              // Prefer the SoT itinerary (verified against Viator) for JSON-LD.
              // Falls back to legacy tour.stops when SoT is not populated for a tour.
              const content = getTourContent(params.tourId);
              const projected: Array<{ label: string; description: string; optional: boolean }> =
                projectPublicSotItinerary(params.tourId) ??
                content.itinerary.map((c) => ({
                  label: c.label,
                  description: c.description,
                  optional: c.optional,
                }));
              const sotStops = projected
                .filter((c) => !c.optional)
                .map((c) => ({ label: c.label, story: c.description }));


              const stops =
                sotStops.length > 0
                  ? sotStops
                  : (t.stops ?? []).map((s) => ({ label: s.label, story: s.story }));
              const product = tourProductLd({
                id: params.tourId,
                title: seo?.h1 ?? t.title,
                blurb: seo?.opening ?? t.blurb,
                img: t.img,
                priceFrom: (t as { priceFrom?: number }).priceFrom,
                currency: "EUR",
                region: (t as { region?: string }).region ?? null,
                durationHours: signatureDurationLabel(
                  t.id,
                  (t as { durationHours?: string }).durationHours ?? null,
                ),
                stops,
              });
              return withFirstPartyReviews(product, loaderData?.firstPartyReviews);
            })(),
        ),
        jsonLdScript(faqPageLd(getFaqForTour(params.tourId))),
      ],
    };
  },

  notFoundComponent: () => (
    <SiteLayout>
      <section className="pt-32 pb-20 min-h-[60vh]">
        <div className="container-x max-w-xl text-center">
          <h1 className="serif text-4xl" data-mixed-emphasis="exempt">
            Experience not found
          </h1>
          <p className="mt-4 text-[color:var(--charcoal-soft)]">
            That Signature Experience doesn't exist anymore.
          </p>
          <Link
            to="/experiences"
            className="mt-8 inline-flex items-center gap-2 border border-[color:var(--border)] hover:border-[color:var(--gold)] px-5 py-3 text-sm"
          >
            <ArrowLeft size={14} /> Back to all experiences
          </Link>
        </div>
      </section>
    </SiteLayout>
  ),
  errorComponent: ({ error }) => (
    <SiteLayout>
      <section className="pt-32 pb-20 min-h-[60vh]">
        <div className="container-x max-w-xl text-center">
          <h1 className="serif text-3xl" data-mixed-emphasis="exempt">
            Something went sideways
          </h1>
          <p className="mt-3 text-[color:var(--charcoal-soft)] text-sm">{(error as Error).message}</p>
          <Link
            to="/experiences"
            className="mt-6 inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[color:var(--teal)]"
          >
            <ArrowLeft size={12} /> Back to experiences
          </Link>
        </div>
      </section>
    </SiteLayout>
  ),
  component: TourDetailWithPrices,
});

function TourDetailWithPrices() {
  const { priceState } = Route.useLoaderData();
  return <HydrationBoundary state={priceState}><TourDetailPage /></HydrationBoundary>;
}

function TourDetailPage() {
  useMarketingMotion();
  const { tour, firstPartyReviews } = Route.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { resolveImg } = useImportedTourImages();
  const meta = getViatorMeta(tour.id);
  const adminPhotos = useAdminTourPhotos(tour.id, {
    defaultAlt: `${tour.title} — ${tour.region}`,
  });
  const validation = validateTour(tour, meta);
  useEffect(() => {
    logTourValidation(validation);
  }, [validation]);
  useEffect(() => {
    // GA4 view_item — fired once per tour page.
    void import("@/lib/analytics-ga4").then((m) => m.gaViewItem({ tour }));
  }, [tour.id]);

  if (pathname.replace(/\/$/, "").endsWith(`/tours/${tour.id}/tailor`)) {
    return <Outlet />;
  }

  return (
    <SiteLayout>
      {/* ── 1 · HERO ─────────────────────────────────────────────── */}
      <TourHero tour={tour} resolveImg={resolveImg} meta={meta} adminPhotos={adminPhotos} />

      {/* ── 1b · BREADCRUMBS (mirrors BreadcrumbList JSON-LD) ──── */}
      <SiteBreadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Signature Experiences", path: "/experiences" },
          { name: tour.title, path: `/tours/${tour.id}` },
        ]}
      />

      {/* ── A · WHY THIS DAY ────────────────────────────────────── */}
      <IntroBlock tour={tour} />

      {/* ── B · HIGHLIGHTS — verified, what the day actually is ─── */}
      <HighlightsBlock tour={tour} />

      {/* ── C · INCLUDED / NOT INCLUDED + PRACTICAL DETAILS ────── */}
      <IncludedAndIdeal tour={tour} meta={meta} />

      {/* ── D · THE ROUTE — real stops, in order ───────────────── */}
      <ItineraryTimeline
        tour={tour}
        meta={meta}
        adminPhotos={adminPhotos}
      />


      {/* ── F · GALLERY (real photos) ─────────────────────────── */}
      <GalleryStrip tour={tour} resolveImg={resolveImg} meta={meta} adminPhotos={adminPhotos} />

      {/* Editorial mentions — shown ONLY on Arrábida-region signatures
          (the dataset's `arrabida-tour` placement) so other tours don't
          get the same trust strip when no real article exists for them. */}
      {(tour.id === "arrabida-wine-allinclusive" ||
        tour.id === "arrabida-boat" ||
        tour.id === "azeitao-cheese") && <RecognisedByGuides placement="arrabida-tour" compact />}

      {/* ── G · CONVERSION — reserve this day ──────────────────── */}
      <BookingBlock tour={tour} meta={meta} />

      <MobileReserveBar
        tourId={tour.id}
        priceFrom={(tour as { priceFrom?: number }).priceFrom}
      />

      {/* ── H · REVIEWS — proof right after the decision ───────── */}
      <section className="container-x py-6" data-floating-quiet>
        <TourReviews tourId={tour.id} initialFirstParty={firstPartyReviews} />
        <GuestReviewForm lockedTour={{ tour_id: tour.id, title: tour.title }} />
      </section>

      <FinalCta tour={tour} />

      {/* ── H · LONG-FORM CONTEXT + FAQ — quiet, below the decision ── */}
      <TourFaq tourId={tour.id} />

      <details className="container-x my-6 max-w-5xl border-t border-[color:var(--border)] pt-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-[color:var(--teal)] underline underline-offset-4 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--gold)]">
          More about this region and experience
        </summary>
        <div className="mt-3">
          <TourEditorialNote tour={tour} />
          <SecondaryContext tour={tour} />
          <TourContextLinks tourId={tour.id} />
        </div>
      </details>

      <RelatedTours currentId={tour.id} />
    </SiteLayout>
  );
}

/* ════════════════════════════════════════════════════════════════
 * 1 · HERO
 * ════════════════════════════════════════════════════════════ */
function TourHero({
  tour,
  resolveImg,
  meta,
  adminPhotos,
}: {
  tour: SignatureTour;
  resolveImg: ReturnType<typeof useImportedTourImages>["resolveImg"];
  meta: ViatorMeta | undefined;
  adminPhotos: ReturnType<typeof useAdminTourPhotos>;
}) {
  const heroResolved = resolveImg(tour, "hero");
  // Prefer admin-uploaded photos (cover first), then locally-baked YES photos,
  // then Viator gallery cover, then the imported tour image.
  const adminCover = adminPhotos[0];
  const heroSrc =
    adminCover?.src ?? meta?.localGallery?.[0]?.src ?? meta?.gallery?.[0] ?? heroResolved.src;
  // A srcset must describe the same photo as `src`; never pair gallery/admin
  // sources with the bundled image's derivatives.
  const heroSrcSet = adminCover
    ? adminCover.srcSet
    : heroSrc === heroResolved.src
      ? heroResolved.srcSet
      : undefined;
  const heroAlt = adminCover?.alt || getHeroAlt(tour, meta);
  return (
    <>
      {/* Breadcrumb */}
      <section className="pt-20 pb-3 lg:pt-24">
        <div className="container-x max-w-6xl">
          <Link
            to="/experiences"
            className="inline-flex items-center gap-1.5 text-[12px] uppercase tracking-[0.12em] text-[color:var(--charcoal-soft)] hover:text-[color:var(--charcoal)]"
          >
            <ArrowLeft size={12} /> All Signature Experiences
          </Link>
        </div>
      </section>

      <section className="pb-8">
        <div className="container-x max-w-6xl lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
          {/* The detail hero stays image-led while keeping the reserve decision
              visible in the first viewport on both mobile and desktop. */}
          <div>
            <TourImage
              src={heroSrc}
              srcSet={heroSrcSet}
              alt={heroAlt}
              ratio="16/9"
              className="!aspect-[12/5] lg:!aspect-[16/9]"
              priority
              focal={tour.focal ?? "50% 50%"}
              sizes="(min-width: 1024px) 576px, 100vw"
            />
          </div>

          <div className="mt-5 flex flex-col sm:mt-8 sm:block lg:mt-0">
            <Eyebrow>Private Signature Experience</Eyebrow>
            <h1 className="serif mt-3 max-w-3xl text-[length:var(--editorial-anchor-size)] font-medium leading-[var(--editorial-anchor-leading)] tracking-normal text-[color:var(--charcoal)]">
              {getSignatureSeo(tour.id)?.h1 ?? tour.title}
            </h1>
            <p className="serif font-normal not-italic mt-4 text-[16px] sm:text-lg md:text-xl text-[color:var(--teal)] max-w-2xl leading-snug">
              {getSignatureSeo(tour.id)?.opening ?? tour.blurb}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] uppercase tracking-[0.12em] text-[color:var(--charcoal-soft)]">
              <span className="flex items-center gap-2">
                <MapPin size={12} className="text-[color:var(--gold)]" /> {tour.region}
              </span>
              <span aria-hidden className="h-3 w-px bg-[color:var(--border)]" />
              <span className="flex items-center gap-2">
                <Clock size={12} className="text-[color:var(--gold)]" />{" "}
                {signatureDurationLabel(tour.id, tour.durationHours)}
              </span>
              {meta && meta.reviewCount > 0 && (
                <>
                  <span aria-hidden className="h-3 w-px bg-[color:var(--border)]" />
                  <span className="flex items-center gap-1.5 normal-case tracking-normal text-[12px] text-[color:var(--charcoal)]">
                    <Star
                      size={11}
                      fill="currentColor"
                      strokeWidth={0}
                      className="text-[color:var(--gold)]"
                    />
                    <span className="font-semibold">{meta.rating.toFixed(1)}</span>
                    <a href="#tour-reviews-heading" className="inline-flex min-h-11 items-center text-[color:var(--charcoal-soft)] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--teal)]">
                      · {meta.reviewCount} guest reviews · View sources
                    </a>
                  </span>
                </>
              )}
            </div>

             {/* On phones the highlights + cancellation line follow the price
                 and Reserve action so booking is reachable in the first screen. */}
             <ul className="max-sm:order-2 mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] leading-snug text-[color:var(--charcoal)]" aria-label="Highlights of this day">
               {getSignatureCardHighlights(tour.id).map((highlight) => (
                 <li key={highlight} className="flex max-w-full items-start gap-1.5">
                   <Check size={12} className="mt-0.5 shrink-0 text-[color:var(--teal)]" aria-hidden="true" />
                   <span>{highlight}</span>
                 </li>
               ))}
             </ul>
              <p className="max-sm:order-3 mt-4 text-[12px] leading-snug text-[color:var(--charcoal-soft)]">
                {CANCELLATION.signature.en} · Secure payment
              </p>

          <div className="max-sm:order-1 mt-6 flex flex-col items-start gap-3 max-sm:pr-[72px]">
            {typeof (tour as { priceFrom?: number }).priceFrom === "number" ? (
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="text-[12px] uppercase tracking-[0.12em] text-[color:var(--charcoal-soft)]">
                  From
                </span>{" "}
                <span className="serif text-[24px] sm:text-[28px] leading-none font-semibold text-[color:var(--charcoal)]">
                  <PriceEur amountEur={(tour as { priceFrom: number }).priceFrom} role="from" />
                </span>{" "}
                <span className="text-[12px] uppercase tracking-[0.12em] text-[color:var(--charcoal-soft)]">
                  per person <PriceQualifier />
                </span>
                <PriceCurrencyChip align="start" />
              </div>
            ) : null}
            <CtaButton
              href="#book"
              variant="primary"
              size="md"
              className="w-full sm:w-auto"
              onClick={() =>
                dispatchSignatureReserveIntent({ tourId: tour.id, placement: "hero" })
              }
              data-analytics="signature_reserve_click"
              data-analytics-placement="hero"
              data-analytics-experience-id={tour.id}
              data-analytics-experience-type="signature"
            >
              Reserve this day
            </CtaButton>
             {tour.id !== "p23-artisan-pottery-cork" && <CtaButton
              to="/tours/$tourId/tailor"
              params={{ tourId: tour.id }}
               variant="hairline"
              data-analytics="signature_tailor_click"
              data-analytics-placement="hero"
              data-analytics-experience-id={tour.id}
              data-analytics-experience-type="signature"
            >
               Tailor this day
             </CtaButton>}
            <ShareDayButton
              path={`/tours/${tour.id}`}
              title={tour.title}
              experienceId={tour.id}
            />
          </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* ════════════════════════════════════════════════════════════════
 * 2 · TRUST STRIP
 * ════════════════════════════════════════════════════════════ */
function TrustStrip({ meta: _meta }: { meta?: ViatorMeta }) {
  const items = [
    { icon: <Check size={14} />, label: "Book directly with YES · Private to your party" },
    { icon: <Shield size={14} />, label: "Secure payment with Stripe · Instant confirmation" },
    { icon: <Check size={14} />, label: CANCELLATION.signature.en },
  ];
  return (
    <section className="border-y border-[color:var(--border)] bg-[color:var(--ivory)] reveal">
      <div className="px-4 py-5 sm:px-7">
        <ul className="grid gap-3 text-[13px] leading-relaxed text-[color:var(--charcoal-soft)]" aria-label="Booking confidence">
          {items.map((it) => (
            <li key={it.label} className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-1 shrink-0 text-[color:var(--teal)]">{it.icon}</span>
              {it.label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════════════════════════
 * 3 · INTRO
 * ════════════════════════════════════════════════════════════ */
function IntroBlock({ tour }: { tour: SignatureTour }) {
  return (
     <section className="py-10 md:py-16 reveal">
       <div className="container-x max-w-3xl text-center">
         <Eyebrow flank>Picture the day</Eyebrow>
        <p className="serif mt-5 text-[24px] leading-[1.25] text-[color:var(--charcoal)] md:text-[30px]">
          {tour.intro}
        </p>
         <DirectAnswer>
           {tour.title} is a private {tour.duration.toLowerCase()} experience in{" "}
           {tour.region}, lasting {signatureDurationLabel(tour.id, tour.durationHours)}, from €
            {tour.priceFrom} per person. It is reserved online with instant confirmation.{" "}
            {CANCELLATION.signature.en}
         </DirectAnswer>
      </div>
    </section>
  );
}

function SecondaryContext({ tour }: { tour: SignatureTour }) {
  if (!tour.contextParagraph && !tour.contextLink) return null;
  return (
    <section className="reveal py-12 md:py-16">
      <div className="container-x prose-longform max-w-3xl">
        <Eyebrow>Local context</Eyebrow>
        {tour.contextParagraph && (
          <p className="mt-5 text-[15px] leading-[1.8] text-[color:var(--charcoal-soft)] md:text-[16px]">
            {tour.contextParagraph}
          </p>
        )}
        {tour.contextLink && (
          <p className="mt-4 text-[14px]">
            <a
              href={tour.contextLink.href}
              className="editorial-action inline-flex min-h-[44px] items-center gap-2 text-[color:var(--teal)] underline decoration-[color:var(--gold)]/60 underline-offset-4 transition-colors hover:text-[color:var(--charcoal)]"
            >
              {tour.contextLink.label} <CtaMotionArrow />
            </a>
          </p>
        )}
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════════════════════════
 * 4 · HIGHLIGHTS — clean bullets only
 * ════════════════════════════════════════════════════════════ */
function HighlightsBlock({ tour }: { tour: SignatureTour }) {
  const content = getTourContent(tour.id);
  // `tour.highlights` already carries the published override or the verified
  // Viator highlights (resolved in the route loader).
  const items = tour.highlights?.length ? tour.highlights : content.highlights;
  if (items.length === 0) return null;
  return (
    <section className="py-12 md:py-20 reveal">
      <div className="container-x max-w-5xl">
        <div className="editorial-chapter-open text-center mb-8">
          <Eyebrow flank>Highlights</Eyebrow>
          <SectionTitle size="compact">
            What you'll <SectionTitle.Em>actually do</SectionTitle.Em>
          </SectionTitle>
        </div>
         <ul className="grid sm:grid-cols-2 gap-x-10 gap-y-4 max-w-3xl mx-auto">
           {items.map((h) => (
            <li
              key={h}
              className="flex gap-3 text-[15px] leading-relaxed text-[color:var(--charcoal)]"
            >
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[color:var(--gold)] flex-shrink-0" />
              <span>{h}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════════════════════════
 * 5 · THE ROUTE — plain numbered list of the real stops, in order
 * ════════════════════════════════════════════════════════════ */
function normaliseStopKey(label: string): string {
  return label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function ItineraryTimeline({
  tour,
  meta,
  adminPhotos,
}: {
  tour: SignatureTour;
  meta?: ViatorMeta;
  adminPhotos: ReturnType<typeof useAdminTourPhotos>;
}) {
  const stops = publicItineraryStops(tour, meta);
  // The glance map orients the guest: only the places the day always visits,
  // so an optional add-on never reads as a fixed leg of the route.
  const points = routeGlancePoints(stops.filter((s) => !s.optional));

  void adminPhotos;
  if (stops.length === 0) return null;

  return (
    <section className="py-16 md:py-24 bg-[color:var(--sand)]/40 border-y border-[color:var(--border)] reveal">
      <div className="container-x max-w-3xl">
        <div className="editorial-chapter-open mb-8">
          <Eyebrow>Itinerary</Eyebrow>
          <SectionTitle size="compact">
            Your day, <SectionTitle.Em>stop by stop</SectionTitle.Em>
          </SectionTitle>
          <p className="mt-2 text-[13px] text-[color:var(--charcoal-soft)]">
            {tour.id === "p23-artisan-pottery-cork" ? "The shape of your day" : `${stops.length} places across the day`} · {signatureDurationLabel(tour.id, tour.durationHours)}
          </p>
        </div>

        <RouteGlance tourId={tour.id} points={points} region={tour.region} />

        <Scene as="ol" className="m-0 list-none space-y-5 p-0">
          {stops.map((s, i) => {
            return (
              <li
                key={s.label + i}
                className="scene-item grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-t border-[color:var(--border)] pt-5 first:border-t-0 first:pt-0"
              >
                <span className="serif mt-[2px] text-[15px] tabular-nums text-[color:var(--charcoal-soft)]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <h3
                    className="serif text-[24px] leading-[1.08] text-[color:var(--charcoal)] font-medium md:text-[26px]"
                    data-mixed-emphasis="exempt"
                  >
                    {s.label}
                    {s.optional && " "}
                    {s.optional && (
                      <span className="ml-1 align-middle text-[11px] uppercase tracking-[0.16em] text-[color:var(--charcoal-soft)]">
                        Optional
                      </span>
                    )}
                  </h3>
                  {typeof s.durationMinutes === "number" && s.durationMinutes >= 20 && (
                    <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-[color:var(--charcoal-soft)]">
                      About{" "}
                      {s.durationMinutes >= 60 && s.durationMinutes % 60 === 0
                        ? `${s.durationMinutes / 60}h`
                        : s.durationMinutes >= 60
                          ? `${Math.floor(s.durationMinutes / 60)}h ${s.durationMinutes % 60}min`
                          : `${s.durationMinutes} min`}{" "}
                      here
                    </p>
                  )}
                  {s.story && (
                    <p className="mt-1.5 text-[14px] leading-relaxed text-[color:var(--charcoal-soft)]">
                      {s.story}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </Scene>
      </div>
    </section>
  );
}


/* ════════════════════════════════════════════════════════════════
 * 7 · INCLUDED / NOT INCLUDED + PRACTICAL DETAILS
 * ════════════════════════════════════════════════════════════ */
function IncludedAndIdeal({ tour, meta }: { tour: SignatureTour; meta?: ViatorMeta }) {
  const inc = bookableIncluded(tour, meta);
  const notIncluded = getTourContent(tour.id).notIncluded;
  const ideal = tour.idealFor ?? [];
  const notes = tour.notes ?? [];
  const hasInc = inc.items.length > 0;
  const hasIdeal = ideal.length > 0;
  if (!hasInc && !hasIdeal && notes.length === 0 && notIncluded.length === 0) return null;
  return (
    <section className="py-16 md:py-24 bg-[color:var(--ivory)] border-y border-[color:var(--border)] reveal">
      <div className="container-x max-w-5xl grid md:grid-cols-2 gap-10 md:gap-14">
        {hasInc && (
          <Block icon={<Check size={14} />} title="What's included">
            <ul className="space-y-3 text-[14.5px] leading-relaxed">
              {inc.items.map((h) => (
                <li key={h} className="flex gap-2.5">
                  <Check size={15} className="mt-0.5 text-[color:var(--teal)] flex-shrink-0" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </Block>
        )}

        {notIncluded.length > 0 && (
          <Block icon={<Info size={14} />} title="Not included">
            <ul className="space-y-3 text-[14.5px] leading-relaxed text-[color:var(--charcoal-soft)]">
              {notIncluded.map((h) => (
                <li key={h} className="flex gap-2.5">
                  <span className="mt-2 h-px w-3 flex-shrink-0 bg-[color:var(--charcoal-soft)]" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </Block>
        )}

        {hasIdeal && (
          <Block icon={<Heart size={14} />} title="Who it's for">
            <ul className="space-y-3 text-[14.5px] leading-relaxed">
              {ideal.map((h) => (
                <li key={h} className="flex gap-2.5">
                  <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[color:var(--teal)] flex-shrink-0" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </Block>
        )}

        {notes.length > 0 && (
          <Block icon={<Info size={14} />} title="Good to know">
            <ul className="space-y-2 text-[13.5px] leading-relaxed text-[color:var(--charcoal-soft)]">
              {notes.map((h) => (
                <li key={h} className="flex gap-2.5">
                  <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[color:var(--charcoal-soft)] flex-shrink-0" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </Block>
        )}
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════════════════════════
 * 9 · GALLERY — real photos only
 * ════════════════════════════════════════════════════════════ */
function GalleryStrip({
  tour,
  resolveImg,
  meta,
  adminPhotos,
}: {
  tour: SignatureTour;
  resolveImg: ReturnType<typeof useImportedTourImages>["resolveImg"];
  meta?: ViatorMeta;
  adminPhotos: ReturnType<typeof useAdminTourPhotos>;
}) {
  const seen = new Set<string>();
  const photos: { src: string; alt: string; srcSet?: string; focal?: string }[] = [];
  const push = (src: string, alt: string, srcSet?: string, focal?: string) => {
    if (!src || seen.has(src)) return;
    seen.add(src);
    photos.push({ src, alt, srcSet, focal });
  };

  // Priority: admin-uploaded YES photos first (cover then sort_order),
  // then baked local gallery, then curated Viator gallery.
  for (const p of adminPhotos) push(p.src, p.alt, p.srcSet);
  for (const p of getTourGallery(tour, meta)) push(p.src, p.alt);

  if (photos.length < 3) return null;

  return (
    <section className="py-16 md:py-24 reveal">
      <div className="container-x max-w-6xl">
        <div className="flex items-end justify-between mb-8 flex-wrap gap-3">
          <div className="editorial-chapter-open">
            <Eyebrow>Gallery</Eyebrow>
            <SectionTitle size="compact">
              Inside <SectionTitle.Em>the day</SectionTitle.Em>
            </SectionTitle>
          </div>
          <p className="text-[12px] uppercase tracking-[0.12em] text-[color:var(--charcoal-soft)]">
            Real photos · real stops
          </p>
        </div>

        <div tabIndex={0} role="region" aria-label="Day photo gallery" className="-mx-4 px-4 overflow-x-auto overscroll-x-contain scrollbar-thin focus-visible:outline-2 focus-visible:outline-[color:var(--teal)] focus-visible:outline-offset-4">
          <div className="flex gap-3 md:gap-4 snap-x snap-mandatory">
            {photos.map((p, i) => (
              <figure
                key={p.src + i}
                className={`shrink-0 snap-start relative ${
                  i === 0
                    ? "w-[80vw] sm:w-[60vw] md:w-[42rem]"
                    : "w-[64vw] sm:w-[40vw] md:w-[22rem]"
                }`}
              >
                <TourImage
                  src={p.src}
                  srcSet={p.srcSet}
                  sizes={
                    i === 0 ? "(min-width: 768px) 42rem, 80vw" : "(min-width: 768px) 22rem, 64vw"
                  }
                  alt={p.alt}
                  ratio="3/2"
                  focal={p.focal ?? "50% 50%"}
                  imgClassName="transition-transform duration-700 hover:scale-[1.04]"
                >
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[color:var(--charcoal-deep)]/80 to-transparent">
                    <figcaption className="text-[12px] uppercase tracking-[0.12em] text-[color:var(--ivory)]/90">
                      {p.alt}
                    </figcaption>
                  </div>
                </TourImage>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════════════════════════
 * 10 · BOOK — reserve the Signature as designed
 * ════════════════════════════════════════════════════════════ */
function BookingBlock({ tour, meta }: { tour: SignatureTour; meta?: ViatorMeta }) {
  return (
    <section
      id="book"
      data-floating-quiet
      className="py-16 md:py-24 bg-[color:var(--sand)]/50 scroll-mt-24 md:scroll-mt-28"
    >
      <div className="container-x max-w-3xl">
        {/* One booking heading only: the form below carries "Reserve this private day". */}
        <div className="border border-[color:var(--border)] bg-[color:var(--ivory)]">
          <TrustStrip meta={meta} />
          <div className="px-4 pt-5 sm:px-7 sm:pt-6">
            <GroupSizePriceRow tour={tour} />
          </div>
          <SimpleBookingForm tour={tour} />
        </div>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════════════════════════
 * 11 · REVIEWS / SOCIAL PROOF — handled by <TourReviews /> above
 * ════════════════════════════════════════════════════════════ */

/* ════════════════════════════════════════════════════════════════
 * 12 · FINAL CTA
 * ════════════════════════════════════════════════════════════ */
function FinalCta({ tour }: { tour: SignatureTour }) {
  return (
    <section className="relative py-20 md:py-28 overflow-hidden reveal">
      <div className="absolute inset-0">
        <img
          src={tour.img}
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          style={{ objectPosition: tour.focal ?? "50% 50%" }}
          className="w-full h-full object-cover"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[color:var(--charcoal-deep)]/95 via-[color:var(--charcoal-deep)]/75 to-[color:var(--charcoal-deep)]/55" />
      </div>

      <div className="relative container-x max-w-3xl text-center text-[color:var(--ivory)]">
        <Eyebrow flank tone="onDark">
          Ready when you are
        </Eyebrow>
        <SectionTitle size="default" spacing="loose" className="text-[color:var(--ivory)]">
          {tour.title.split("—")[0].trim()}
        </SectionTitle>
        <p className="serif italic font-normal mt-4 text-lg md:text-xl text-[color:var(--ivory)]/85">
          Confirm in real time. The day is yours.
        </p>

        <div className="mt-8 flex flex-col items-stretch gap-3 sm:items-center">
          <CtaButton
            href="#book"
            variant="primary"
            iconLeading={<Sparkles size={14} aria-hidden="true" />}
            data-analytics="signature_reserve_click"
            data-analytics-placement="final"
            onClick={() =>
              dispatchSignatureReserveIntent({ tourId: tour.id, placement: "final" })
            }
          >
             Reserve this day
          </CtaButton>
           {tour.id !== "p23-artisan-pottery-cork" && <CtaButton
            to="/tours/$tourId/tailor"
            params={{ tourId: tour.id }}
             variant="ghostDark"
            data-analytics="signature_tailor_click"
            data-analytics-placement="final"
            data-analytics-experience-id={tour.id}
            data-analytics-experience-type="signature"
             className="justify-between"
          >
             Tailor this day
           </CtaButton>}
        </div>

        <CredentialStrip variant="dark" className="mt-8" />
        <p className="mt-6 text-[13px] text-[color:var(--ivory)]/75">
          Want a different shape of day?{" "}
          <Link
            to="/studio"
            className="underline decoration-[color:var(--gold)]/60 underline-offset-4 hover:text-[color:var(--gold)] transition-colors"
          >
            Design your own private Portugal day in the Studio
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════════════════════════
 * Helpers
 * ════════════════════════════════════════════════════════════ */
function Block({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="flex items-center gap-2 text-[12px] uppercase tracking-[0.26em] text-[color:var(--charcoal-soft)]">
        <span className="text-[color:var(--gold)]">{icon}</span>
        {title}
      </h3>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function RelatedTours({ currentId }: { currentId: string }) {
  // Relevance from existing metadata only: same region first (case-insensitive
  // region string already on each Signature), then the rest of the collection
  // in published order. Never links to the current page or a legacy slug —
  // every href is built from the canonical `/tours/$tourId` route.
  const current = signatureTours.find((t) => t.id === currentId);
  const currentRegion = (current?.region ?? "").trim().toLowerCase();
  const pool = publicSignatureTours.filter((t) => t.id !== currentId && isValidTourId(t.id));
  const sameRegion = pool.filter((t) => t.region.trim().toLowerCase() === currentRegion);
  const others = [...sameRegion, ...pool.filter((t) => !sameRegion.includes(t))].slice(0, 3);
  const { resolveImg } = useImportedTourImages();
  if (others.length === 0) return null;
  return (
    <section className="py-16 md:py-24 bg-[color:var(--ivory)] border-t border-[color:var(--border)] reveal">
      <div className="editorial-chapter-open container-x max-w-5xl">
        <Eyebrow>More like this</Eyebrow>
        <SectionTitle size="compact">
          Other <SectionTitle.Em>Signature Experiences</SectionTitle.Em>
        </SectionTitle>
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {others.map((t) => (
            <Link
              key={t.id}
              to="/tours/$tourId"
              params={{ tourId: t.id }}
              className="group flex flex-col"
            >
              <TourImage
                {...resolveImg(t, "md")}
                alt={t.title}
                ratio="3/2"
                focal={t.focal ?? "50% 50%"}
                className="mb-3"
                imgClassName="transition-transform duration-700 group-hover:scale-105"
              />
              <h3 className="serif text-[length:var(--editorial-card-heading-size)] leading-[var(--editorial-card-heading-leading)]">{t.title}</h3>
              <p className="text-xs uppercase tracking-[0.12em] text-[color:var(--charcoal-soft)] mt-1">
                {t.region}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
