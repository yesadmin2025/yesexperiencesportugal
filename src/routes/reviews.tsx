/**
 * /reviews — public reviews aggregator.
 *
 * Groups visible reviews per tour and emits breadcrumb, collection and
 * reviewed-experience list data. It intentionally emits no self-serving
 * Organization AggregateRating or Review schema.
 *
 * Source links use the stored platform URL only when its host matches the attribution.
 */
import { localeAlternateLinks } from "@/i18n/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { Scene } from "@/components/motion/Scene";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SectionTitle, sectionTitleClassName } from "@/components/ui/SectionTitle";
import { SOCIAL } from "@/config/business-nap";
import { reviewSourceUrl } from "@/lib/review-source-url";
import { CtaButton } from "@/components/ui/CtaButton";
import ogSocialImg from "@/assets/hero-coast.jpg";
import { useMarketingMotion } from "@/hooks/use-marketing-motion";
import { getReviewsPageData } from "@/lib/reviews.functions";
import { GuestReviewForm } from "@/components/reviews/GuestReviewForm";
import { REVIEW_CERTIFICATE, REVIEW_COUNT_DISPLAY } from "@/config/trust-certificate";

import { SITE_URL } from "@/lib/seo";

const SOURCE_LABEL: Record<string, string> = {
  viator: "Viator",
  tripadvisor: "Tripadvisor",
  getyourguide: "GetYourGuide",
  google: "Google",
  first_party: "Direct guest review",
};

export const Route = createFileRoute("/reviews")({
  component: ReviewsPage,
  // Whole page (stats + every review card) resolved server-side so the
  // cards and their schema ship inside the initial HTML.
  loader: async () => getReviewsPageData(),
  head: ({ loaderData }) => {
    const tours = loaderData?.tours ?? [];
    const meta = [
      {
        title: "YES Experiences Portugal Reviews | Guest Experiences",
      },
      {
        name: "description",
        content:
          "Read guest reviews of YES Experiences Portugal, explore private tour feedback by experience and visit independent review sources.",
      },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: "YES Experiences Portugal Reviews | Guest Experiences" },
      {
        property: "og:description",
        content:
          "Read guest reviews of YES Experiences Portugal and explore independent review sources.",
      },
      { property: "og:url", content: `${SITE_URL}/reviews` },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "en_US" },
      { property: "og:locale:alternate", content: "pt_PT" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: `https://yesexperiencesportugal.com${ogSocialImg}` },
      { name: "twitter:image", content: `https://yesexperiencesportugal.com${ogSocialImg}` },
    ];
    const links = [
      { rel: "canonical", href: `${SITE_URL}/reviews` },
      // Reciprocal hreflang with /pt/reviews.
      ...localeAlternateLinks("/reviews"),
    ];

    const scripts: Array<{ type: string; children: string }> = [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: `${SITE_URL}/`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: "Reviews",
              item: `${SITE_URL}/reviews`,
            },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${SITE_URL}/reviews#collection`,
          name: "YES Experiences Portugal — Real guest reviews",
          description:
            "Read guest reviews of YES Experiences Portugal, explore private tour feedback by experience and visit independent review sources.",
          url: `${SITE_URL}/reviews`,
          inLanguage: "en",
          isPartOf: { "@id": `${SITE_URL}/#website` },
          about: { "@id": `${SITE_URL}/#organization` },
        }),
      },
    ];

    if (tours.length > 0) {
      scripts.push({
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Reviewed private experiences",
          itemListElement: tours.map((t, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: t.title,
            url: `${SITE_URL}/tours/${t.tour_id}`,
          })),
        }),
      });
    }

    return { meta, links, scripts };
  },
});

function Stars({ rating }: { rating: number }) {
  return (
    <span
      role="img"
      className="inline-flex items-center gap-0.5 text-[color:var(--gold)]"
      aria-label={`${rating} out of 5`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={12}
          fill={i < Math.round(rating) ? "currentColor" : "none"}
          strokeWidth={i < Math.round(rating) ? 0 : 1.5}
        />
      ))}
    </span>
  );
}

function ReviewsPage() {
  useMarketingMotion();
  const { tours } = Route.useLoaderData();

  return (
    <SiteLayout>
      <article>
        <header className="page-hero public-page-header reveal">
          <div className="container-x max-w-3xl text-center">
            <Scene>
              <div className="scene-atmosphere">
                <Eyebrow flank>Real guest experiences</Eyebrow>
              </div>
              <div className="scene-title">
                <h1 className={sectionTitleClassName("anchor", "loose")}>
                  YES Experiences Portugal <SectionTitle.Em>reviews.</SectionTitle.Em>
                </h1>
              </div>
              <p className="scene-body mt-6 font-serif italic text-[1.1rem] md:text-[1.25rem] leading-[1.55] text-[color:var(--charcoal-soft)]">
                <span className="tabular-nums">{REVIEW_COUNT_DISPLAY}</span> reviews ·{" "}
                <span className="tabular-nums">{REVIEW_CERTIFICATE.ratingValue}</span>★ across
                platforms.
              </p>
            </Scene>
            <p className="mt-4 text-sm leading-relaxed text-[color:var(--charcoal-soft)]" data-testid="review-source-context">
              Explore selected guest feedback by experience. For current platform-specific ratings and totals, visit the original{" "}
              <a href={SOCIAL.tripadvisor} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 text-[color:var(--teal)]">Tripadvisor</a>{" "}and{" "}<a href={SOCIAL.google} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 text-[color:var(--teal)]">Google</a>{" "}review profiles, or browse the wider collection on{" "}
              <a href={SOCIAL.trustindex} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 text-[color:var(--teal)]">Trustindex</a>. The collections can overlap.
              {" "}Learn more <Link to="/about" className="underline underline-offset-4 text-[color:var(--teal)]">about our local team</Link> and find our tourism listing on{" "}
              <a href={SOCIAL.visitportugal} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 text-[color:var(--teal)]">VisitPortugal</a>.
            </p>
          </div>
        </header>

        <section className="reveal section-y chapter-flow bg-[color:var(--ivory)]">
          <div className="container-x max-w-5xl">
            <div className="space-y-16 md:space-y-20">
              {tours.map((b) => {
                const id = b.tour_id;
                return (
                  <article key={id}>
                    <header className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[color:var(--gold-soft)]/40 pb-4">
                      <Link
                        {...(id === "p23-artisan-pottery-cork"
                          ? { to: "/experiences" as const }
                          : { to: "/tours/$tourId" as const, params: { tourId: id } })}
                        className="font-serif font-medium text-[24px] leading-[1.2] text-[color:var(--charcoal)] transition-colors hover:text-[color:var(--teal)] md:text-[26px]"
                      >
                        {b.title}
                      </Link>
                      <div className="font-sans text-[13px] text-[color:var(--charcoal-soft)]">
                        {b.stats.average_rating && (
                          <>
                            <span className="tabular-nums">
                              {b.stats.average_rating.toFixed(1)}
                            </span>
                            ★ ·{" "}
                          </>
                        )}
                        <span className="tabular-nums">{b.stats.total_reviews}</span>{" "}
                        {b.stats.total_reviews === 1 ? "review" : "reviews"}
                      </div>
                    </header>

                    {b.reviews.length > 0 ? (
                      <ul className="mt-6 grid gap-5 md:grid-cols-2 list-none p-0">
                        {b.reviews.map((r) => (
                          <li
                            key={r.id}
                            className="rounded-[2px] border border-[color:var(--gold-soft)]/40 bg-[color:var(--ivory)] p-6"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <Stars rating={r.rating} />
                              <span className="font-sans text-[11px] uppercase tracking-[0.22em] text-[color:var(--charcoal-soft)]">
                                {r.is_first_party ? "Direct guest review" : reviewSourceUrl(r.source, r.source_url) ? (
                                  <a href={reviewSourceUrl(r.source, r.source_url)!} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" data-testid="review-source-link">
                                    via {SOURCE_LABEL[r.source]}
                                  </a>
                                ) : `via ${SOURCE_LABEL[r.source]}`}
                              </span>
                            </div>
                            {r.title && (
                              <p className="mt-3 font-display font-medium text-[15px] text-[color:var(--charcoal)]">
                                {r.title}
                              </p>
                            )}
                            <p className="mt-2 text-[14px] text-[color:var(--charcoal)] leading-[1.75]">
                              {r.body}
                            </p>
                            <p className="mt-3 font-sans text-[12px] text-[color:var(--charcoal-soft)]">
                              {r.reviewer_name ?? "Guest"}
                              {r.reviewer_country ? ` · ${r.reviewer_country}` : ""}
                            </p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-5 font-sans text-[13px] text-[color:var(--charcoal-soft)]">
                        Aggregate data above is verified from the platform listing. Curated quotes
                        will appear here as guests submit them.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>

            <GuestReviewForm
              locale="en"
              tours={tours.map((t) => ({ tour_id: t.tour_id, title: t.title }))}
            />

            <aside className="mt-20 pt-12 border-t border-[color:var(--gold-soft)]/40 text-center">
              <CtaButton to="/experiences" variant="primary">
                Browse all Signature experiences
              </CtaButton>
            </aside>

          </div>
        </section>
      </article>
    </SiteLayout>
  );
}
