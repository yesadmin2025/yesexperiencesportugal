import { RegionHubLinks } from "@/components/seo/RegionHubLinks";
import { localeAlternateLinks } from "@/i18n/seo";
import { PriceQualifier } from "@/components/ui/PriceQualifier";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { breadcrumbLd, itemListLd, jsonLdScript } from "@/lib/jsonld";
import { SiteLayout } from "@/components/SiteLayout";
import { SiteBreadcrumbs } from "@/components/SiteBreadcrumbs";
import { signatureTours, publicSignatureTours, type SignatureTour } from "@/data/signatureTours";
import { getTourContent, signatureDurationLabel } from "@/lib/tourContent";
import { useImportedTourImages } from "@/hooks/use-imported-tour-images";
import { SIGNATURE_EN_SIZES } from "@/content/tour-card-images";
import { TourImage } from "@/components/tours/TourImage";
import ogImg from "@/assets/og-experiences.jpg";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { CtaButton, CtaMotionArrow } from "@/components/ui/CtaButton";
import { Button } from "@/components/ui/button";
import { useMarketingMotion } from "@/hooks/use-marketing-motion";
import { PriceCurrencyChip } from "@/components/PriceCurrencyChip";
import { PriceEur } from "@/components/ui/PriceEur";
import { CTA_LABELS } from "@/content/cta-vocabulary";
import { getViatorMeta } from "@/data/signatureToursViator";
import { Star } from "lucide-react";
import {
  listPublishedExperienceContent,
  type ExperienceContentOverride,
} from "@/lib/experienceContent.functions";
import { CompareControl, ExperienceCompare } from "@/components/experiences/ExperienceCompare";
import { getSignatureCardHighlights, getSignatureCardPromise, getSignaturePickupLabel } from "@/lib/signatureCardHighlights";

const EXPERIENCE_FILTERS = [
  { id: "all", label: "All" },
  { id: "wine-food", label: "Wine & food" },
  { id: "coast", label: "Coast" },
  { id: "heritage", label: "Heritage" },
] as const;

type ExperienceFilter = (typeof EXPERIENCE_FILTERS)[number]["id"];

function matchesExperienceFilter(tour: SignatureTour, filter: ExperienceFilter) {
  if (filter === "all") return true;
  if (filter === "wine-food") return tour.theme === "Wine" || tour.theme === "Gastronomy";
  if (filter === "coast") return tour.theme === "Coastal";
  return tour.theme === "Heritage";
}

export const Route = createFileRoute("/experiences")({
  head: () => ({
    meta: [
      { title: "Signature Experiences in Portugal | YES Experiences Portugal" },
      {
        name: "description",
        content:
          "Private Portugal days designed by locals: wine, coast and heritage with hotel pickup. See real prices, choose your date and reserve in minutes.",
      },
      { property: "og:title", content: "Signature Experiences in Portugal | YES Experiences Portugal" },
      {
        property: "og:description",
        content:
          "Private Portugal days designed by locals: wine, coast and heritage with hotel pickup. See real prices, choose your date and reserve in minutes.",
      },
      { property: "og:url", content: "https://yesexperiencesportugal.com/experiences" },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `https://yesexperiencesportugal.com${ogImg}` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "YES Signature Experiences — private Portugal days" },
      { property: "og:locale", content: "en_US" },
      { property: "og:locale:alternate", content: "pt_PT" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `https://yesexperiencesportugal.com${ogImg}` },
    ],
    links: [
      { rel: "canonical", href: "https://yesexperiencesportugal.com/experiences" },
      ...localeAlternateLinks("/experiences"),
    ],
    scripts: [
      jsonLdScript(
        breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Signature Experiences", path: "/experiences" },
        ]),
      ),
      jsonLdScript(
        itemListLd({
          name: "Signature Experiences",
          path: "/experiences",
          items: publicSignatureTours.map((tour) => ({
            id: tour.id,
            name: tour.title,
            description: tour.blurb,
            image: tour.img,
          })),
        }),
      ),
    ],
  }),
  component: ExperiencesPage,
});

function ExperiencesPage() {
  // The catalogue is source-controlled, so it paints immediately. Published
  // admin copy fades in after hydration rather than delaying the first render.
  const [contentOverrides, setContentOverrides] = useState<ExperienceContentOverride[]>([]);
  useMarketingMotion();

  useEffect(() => {
    void listPublishedExperienceContent()
      .then(setContentOverrides)
      .catch(() => {});
  }, []);

  useEffect(() => {
    void import("@/lib/analytics-events").then((a) => a.trackEvent("view_item_list", { list_id: "experiences", item_count: publicSignatureTours.length }));
  }, []);

  const { resolveImg } = useImportedTourImages();
  const [selectedTours, setSelectedTours] = useState<string[]>([]);
  const [activeFilter, setActiveFilter] = useState<ExperienceFilter>("all");
  const tours = publicSignatureTours.map((tour) => {
    const canonicalContent = getTourContent(tour.id);
    const override = contentOverrides.find((row) => row.tourId === tour.id);
    return override
      ? {
          ...tour,
          blurb: override.blurb ?? tour.blurb,
          highlights: override.highlights ?? canonicalContent.highlights,
        }
      : { ...tour, highlights: canonicalContent.highlights };
  });
  const visibleTours = tours.filter((tour) => matchesExperienceFilter(tour, activeFilter));

  const toggleComparison = (id: string) => {
    setSelectedTours((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : current.length < 2 ? [...current, id] : current);
  };

  return (
    <SiteLayout>
      <section className="page-hero text-center">
        <div className="container-x">
          <SiteBreadcrumbs
            containerClassName=""
            className="bg-transparent pt-0 pb-4 text-left"
            crumbs={[
              { name: "Home", path: "/" },
              { name: "Signature Experiences", path: "/experiences" },
            ]}
          />
          <Eyebrow flank>Signature Collection</Eyebrow>
          <SectionTitle as="h1" size="anchor" spacing="loose" className="signature-collection-heading [&>span]:block">
            Designed by us. <SectionTitle.Em>Made personal by you.</SectionTitle.Em>
          </SectionTitle>
          <p className="mt-[var(--editorial-title-copy-gap)] max-w-[52ch] mx-auto sm:min-h-[calc(3*1.65em)] text-[length:var(--editorial-body-size)] leading-[1.65] text-[color:var(--charcoal-soft)]">
            Our private Signature Experiences are designed locally. Choose the original itinerary or tailor selected details to make it yours.
          </p>
          <div className="mt-4 flex justify-center">
            <PriceCurrencyChip />
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-[color:var(--charcoal-soft)]">
            Clear inclusions · Hotel pickup on listed routes · Secure checkout
          </p>
          <div className="mx-auto mt-4 grid max-w-md grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Filter Signature Experiences">
            {EXPERIENCE_FILTERS.map((filter) => {
              const active = activeFilter === filter.id;
              return (
                <Button
                  key={filter.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveFilter(filter.id)}
                  variant="outline"
                  className={`min-h-[44px] rounded-sm border px-2 py-2 font-sans text-[12px] font-medium tracking-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--teal)] ${
                    active
                      ? "border-primary bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"
                      : "border-[color:var(--border)] bg-[color:var(--ivory)] text-[color:var(--charcoal)] hover:border-[color:var(--gold)]"
                  }`}
                >
                  {filter.label}
                </Button>
              );
            })}
          </div>
        </div>
      </section>

      <section
        className="motion-skip pb-16 pt-6 md:py-24 bg-[color:var(--ivory)] border-b border-[color:var(--border)]"
        aria-label="Signature collection"
      >
        <div className="container-x">
          {/* Keeps the heading order h1 → h2 → h3 without adding visible chrome
              to the conversion-first collection layout. */}
          <h2 className="sr-only">Signature Experiences</h2>
          <div className="experiences-editorial-grid experiences-story grid gap-6 md:grid-cols-2 md:gap-7 lg:gap-8">
            {visibleTours.map((tour, index) => (
              <TourCard key={tour.id} tour={tour} resolveImg={resolveImg} featured={index < 2} priorityImage={index === 0} compareActive={selectedTours.includes(tour.id)} compareDisabled={selectedTours.length >= 2 && !selectedTours.includes(tour.id)} onCompare={() => toggleComparison(tour.id)} />
            ))}
          </div>
          <ExperienceCompare tours={tours} selected={selectedTours} onToggle={toggleComparison} onClear={() => setSelectedTours([])} />
        </div>
      </section>

      <CtaStrip />
      <RegionHubLinks />
    </SiteLayout>
  );
}

type ResolveImg = ReturnType<typeof useImportedTourImages>["resolveImg"];

function TourCard({
  tour,
  resolveImg,
  featured = false,
  priorityImage = false,
  compareActive,
  compareDisabled,
  onCompare,
}: {
  tour: SignatureTour;
  resolveImg: ResolveImg;
  featured?: boolean;
  /** Only the first, above-the-fold card image competes for bandwidth. */
  priorityImage?: boolean;
  compareActive: boolean;
  compareDisabled: boolean;
  onCompare: () => void;
}) {
  // Teaser reads through the tour-content getter so the collection stays
  // source-of-truth with the experience detail page.
  const teaser = getSignatureCardPromise(tour.id);
  const meta = getViatorMeta(tour.id);
  const verifiedRating = meta?.rating;
  const verifiedReviewCount = meta?.reviewCount;
  const highlights = getSignatureCardHighlights(tour.id);
  const pickup = getSignaturePickupLabel(tour.id);
  return (
    <article
      className="experience-editorial-card scene-item group flex min-w-0 flex-col overflow-hidden rounded-[4px] border border-[color:var(--border)] bg-[color:var(--ivory)] text-left"
      data-experience-position={featured ? "lead" : "collection"}
      aria-label={tour.title}
    >
      <Link
        to="/tours/$tourId"
        params={{ tourId: tour.id }}
        className="experience-card-image relative block overflow-hidden rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--teal)]"
        aria-label={`Open ${tour.title}`}
      >
        <TourImage
          {...resolveImg(tour, featured ? "lg" : "md", SIGNATURE_EN_SIZES)}
          alt={`${tour.title} — private ${tour.theme.toLowerCase()} experience in ${tour.region}, Portugal`}
          ratio="3/2"
          priority={priorityImage}
          focal={tour.focal ?? "50% 50%"}
          imgClassName="transition-transform duration-[var(--dur-slow)] ease-[var(--ease-premium)] group-hover:scale-[1.02]"
        />
      </Link>

      <div className="experience-card-content editorial-product-card-body flex flex-1 flex-col">
        <h3
          className="experience-card-title text-[color:var(--charcoal)] md:min-h-[3.1rem]"
        >
          <Link
            to="/tours/$tourId"
            params={{ tourId: tour.id }}
            className="hover:text-[color:var(--teal)] transition-colors focus-visible:outline-none focus-visible:underline"
          >
            {tour.title}
          </Link>
        </h3>

        <ExperienceCardMeta
          rating={verifiedRating}
          reviewCount={verifiedReviewCount}
          duration={signatureDurationLabel(tour.id, tour.durationHours)}
          location={tour.region}
        />

        <p className="experience-card-promise editorial-product-card-copy mt-4 text-[color:var(--charcoal-soft)] md:min-h-[2.9rem]">
          {teaser}
        </p>

        {pickup && <p data-testid="signature-pickup" className="mt-3 font-sans text-[length:var(--editorial-secondary-size)] text-[color:var(--charcoal)]">{pickup}</p>}

        {highlights.length > 0 && (
          <ul className="experience-card-highlights mt-3 space-y-2 text-[13px] leading-[1.5] text-[color:var(--charcoal)]">
            {highlights.map((highlight) => (
              <li key={highlight} className="flex gap-2">
                <span
                  aria-hidden="true"
                   className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-[color:var(--teal)]"
                />
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="experience-card-action mt-auto pt-4 md:pt-5" data-floating-quiet>
          <div className="experience-card-price mb-3">
            <span className="font-sans text-[13px] font-normal text-[color:var(--charcoal-soft)]">
              From <strong className="text-[22px] font-semibold text-[color:var(--teal)]"><PriceEur amountEur={tour.priceFrom} role="from" /></strong> <span className="text-[13px] font-normal">per person</span> <PriceQualifier concise />
            </span>
          </div>
          <CtaButton
            to="/tours/$tourId"
            params={{ tourId: tour.id }}
            hash="book"
            variant="primary"
            size="sm"
            className="w-full"
            aria-label={`See dates and reserve — ${tour.title}`}
          >
            {CTA_LABELS.signatureCardBooking}
          </CtaButton>
          {tour.id !== "p23-artisan-pottery-cork" && <Link
            to="/tours/$tourId/tailor"
            params={{ tourId: tour.id }}
            className="editorial-action mt-2 inline-flex min-h-[44px] w-full items-center justify-between gap-3 font-sans text-[14px] font-medium text-[color:var(--teal)] underline decoration-[color:var(--gold)]/60 underline-offset-4 transition-colors hover:text-[color:var(--charcoal)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--gold)]"
            aria-label={`Tailor this day — ${tour.title}`}
          >
            {CTA_LABELS.tailor} <CtaMotionArrow />
          </Link>}
          <div className="mt-1 hidden justify-end md:flex">
            <CompareControl
              active={compareActive}
              disabled={compareDisabled}
              onClick={onCompare}
              title={tour.title}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

function ExperienceCardMeta({
  rating,
  reviewCount,
  duration,
  location,
}: {
  rating?: number;
  reviewCount?: number;
  duration: string | null;
  location?: string;
}) {
  const hasReviews = Boolean(rating && reviewCount && reviewCount > 0);
  return (
    <div className="experience-card-meta mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-[color:var(--border)] pb-3 font-sans text-[13px] text-[color:var(--charcoal-soft)]">
      {hasReviews ? (
        <span
          className="inline-flex items-center gap-1 text-[color:var(--charcoal)]"
          aria-label={`${rating?.toFixed(1)} out of 5, ${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}`}
        >
          <Star
            size={12}
            fill="currentColor"
            strokeWidth={0}
            className="text-[color:var(--gold)]"
            aria-hidden="true"
          />
          <strong>{rating?.toFixed(1)}</strong>
          <span className="text-[color:var(--charcoal-soft)]">({reviewCount})</span>
        </span>
      ) : (
        <span className="text-[color:var(--charcoal-soft)]">New</span>
      )}
      {duration ? <span>{duration}</span> : null}
      {location ? <span>{location}</span> : null}
    </div>
  );
}

function CtaStrip() {
  return (
    <section className="reveal section-y bg-[color:var(--sand)] border-t border-[color:var(--border)]">
      <div className="container-x">
        <div className="mx-auto flex max-w-4xl flex-col items-start justify-between gap-7 md:flex-row md:items-center">
          <div>
            <SectionTitle spacing="tight">
              None of these feels{" "}
              <SectionTitle.Em>quite right?</SectionTitle.Em>
            </SectionTitle>
            <p className="mt-[var(--editorial-title-copy-gap)] text-[length:var(--editorial-body-size)] leading-[1.65] text-[color:var(--charcoal-soft)] max-w-lg">
              Design your own private day in the YES Experience Studio and confirm it instantly.
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-[color:var(--charcoal-soft)]">
              Traveling for several days?{" "}
              <Link to="/portugal-travel-designer" className="underline underline-offset-4 decoration-[color:var(--gold)]">
                Plan a journey across Portugal
              </Link>.
            </p>
          </div>
          <CtaButton to="/studio" variant="primary" className="flex-shrink-0">
            {CTA_LABELS.studio}
          </CtaButton>
        </div>
      </div>
    </section>
  );
}
