import { RegionHubLinks } from "@/components/seo/RegionHubLinks";
import { localeAlternateLinks } from "@/i18n/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { breadcrumbLd, itemListLd, jsonLdScript } from "@/lib/jsonld";
import { SiteLayout } from "@/components/SiteLayout";
import { SiteBreadcrumbs } from "@/components/SiteBreadcrumbs";
import { Clock, MapPin, Star } from "lucide-react";
import { signatureTours, publicSignatureTours } from "@/data/signatureTours";
import { getViatorMeta } from "@/data/signatureToursViator";
import { useImportedTourImages } from "@/hooks/use-imported-tour-images";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SectionTitle, sectionTitleClassName } from "@/components/ui/SectionTitle";
import { CtaButton } from "@/components/ui/CtaButton";
import { TourImage } from "@/components/tours/TourImage";
import { useMarketingMotion } from "@/hooks/use-marketing-motion";
import { PriceCurrencyChip } from "@/components/PriceCurrencyChip";
import { PriceEur } from "@/components/ui/PriceEur";
import { signatureDurationLabel } from "@/lib/tourContent";
import ogSocialImg from "@/assets/hero-coast.jpg";

const DAY_TOURS_DESCRIPTION = "Book private day tours from Lisbon to Arrábida, Setúbal, Sintra, Évora and the Atlantic coast. Compare itineraries, pickup details, prices and dates.";

export const Route = createFileRoute("/day-tours")({
  head: () => ({
    meta: [
      { title: "Private Day Tours in Portugal — Hotel Pickup, Book Online" },
      {
        name: "description",
        content:
          DAY_TOURS_DESCRIPTION,
      },
      {
        property: "og:title",
        content: "Private Day Tours in Portugal — Hotel Pickup, Book Online",
      },
      {
        property: "og:description",
        content:
          DAY_TOURS_DESCRIPTION,
      },
      { property: "og:url", content: "https://yesexperiencesportugal.com/day-tours" },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "en_US" },
      { property: "og:locale:alternate", content: "pt_PT" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: `https://yesexperiencesportugal.com${ogSocialImg}` },
      { name: "twitter:image", content: `https://yesexperiencesportugal.com${ogSocialImg}` },
    ],
    links: [
      { rel: "canonical", href: "https://yesexperiencesportugal.com/day-tours" },
      // Reciprocal hreflang — the PT twin at /pt/day-tours points back with the
      // identical set. Emitted from the shared helper so both stay in sync.
      ...localeAlternateLinks("/day-tours"),
    ],
    scripts: [
      jsonLdScript(
        breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Day Tours", path: "/day-tours" },
        ]),
      ),
      jsonLdScript(
        itemListLd({
          name: "Private day tours from Lisbon",
          path: "/day-tours",
          items: publicSignatureTours
            .filter((t) => !/days?/i.test(t.duration) || /half|full|long/i.test(t.duration))
            .map((t) => ({ id: t.id, name: t.title, description: t.blurb, image: t.img })),
        }),
      ),
    ],
  }),

  component: DayToursPage,
});

const dayTours = publicSignatureTours.filter(
  (t) => !/days?/i.test(t.duration) || /half|full|long/i.test(t.duration),
);

function DayToursPage() {
  useMarketingMotion();
  const { resolveImg } = useImportedTourImages();
  return (
    <SiteLayout>
      <section className="public-page-header reveal pt-32 pb-12 bg-[color:var(--sand)] text-center">
        <div className="container-x">
          <SiteBreadcrumbs
            containerClassName=""
            className="bg-transparent pt-0 pb-6 text-left"
            crumbs={[
              { name: "Home", path: "/" },
              { name: "Day Tours", path: "/day-tours" },
            ]}
          />
          <div>
            <Eyebrow flank>Half &amp; Full Day</Eyebrow>
            <h1 className={sectionTitleClassName("anchor", "loose")}>
              Private day tours <SectionTitle.Em>in Portugal.</SectionTitle.Em>
            </h1>
            <p className="page-header-support mt-[var(--editorial-title-copy-gap)] max-w-xl mx-auto text-[color:var(--charcoal-soft)] text-[length:var(--editorial-body-size)] leading-[1.65]">
              Choose your day by how much time you have. Each card shows the duration, the region
              and the price from, so you can compare a half day with a full one at a glance. These are
              the same ready-made Signature days as our Experiences collection, sorted by length; pickup
              is shown on each tour page.
            </p>
          </div>
        </div>
      </section>

      <section className="reveal py-16 md:py-20">
        <div className="container-x">
          <h2 className="sr-only">Available Day Tours</h2>
          <div className="flex flex-wrap items-center justify-end gap-4 mb-6">
            <PriceCurrencyChip />
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {dayTours.map((t) => {
              const meta = getViatorMeta(t.id);
              return (
                <article key={t.id} className="group flex flex-col text-left" aria-label={t.title}>
                  <Link
                    to="/tours/$tourId"
                    params={{ tourId: t.id }}
                    className="lift-layer-sm relative block mb-5 shadow-[0_10px_30px_-20px_rgba(46,46,46,0.25)] group-hover:shadow-[0_28px_55px_-22px_rgba(41,91,97,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--teal)] focus-visible:ring-offset-2"
                    aria-label={`Open ${t.title}`}
                  >
                    <TourImage
                      {...resolveImg(t, "lg")}
                      alt={`${t.title} — private day tour in ${t.region}, Portugal (${t.theme})`}
                      ratio="3/2"
                      focal={t.focal ?? "50% 50%"}
                      imgClassName="group-hover:scale-105 transition-transform duration-700"
                    >
                      <span className="absolute top-4 right-4 text-[11px] uppercase tracking-[0.22em] bg-[color:var(--gold)]/95 text-[color:var(--charcoal)] px-3 py-1.5">
                        Signature day
                      </span>
                    </TourImage>
                  </Link>

                  <p className="text-xs uppercase tracking-[0.3em] text-[color:var(--charcoal)]">
                    {t.region}
                  </p>
                  <h3 className="mt-2">
                    <Link
                      to="/tours/$tourId"
                      params={{ tourId: t.id }}
                      className="serif text-2xl text-[color:var(--charcoal)] hover:text-[color:var(--teal)] transition-colors focus-visible:outline-none focus-visible:underline"
                    >
                      {t.title}
                    </Link>
                  </h3>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs uppercase tracking-[0.2em] text-[color:var(--charcoal-soft)]">
                    <span className="flex items-center gap-1.5">
                      <Clock size={12} /> {signatureDurationLabel(t.id, t.durationHours)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin size={12} /> {t.theme}
                    </span>
                    <span className="text-[color:var(--teal)]">
                      From <PriceEur amountEur={t.priceFrom} role="from" />{" "}
                      <span className="ml-1 text-[11px] tracking-[0.18em] text-[color:var(--charcoal-soft)]">
                        per person
                      </span>
                    </span>
                  </div>

                  {meta && meta.reviewCount > 0 && (
                    <div className="mt-2 flex items-center gap-2 text-[12px] text-[color:var(--charcoal-soft)] tabular-nums">
                      <Star
                        size={13}
                        className="text-[color:var(--gold)] fill-[color:var(--gold)]"
                        strokeWidth={0}
                      />
                      <span>
                        <span className="text-[color:var(--charcoal)] font-medium">
                          {meta.rating.toFixed(1)}
                        </span>
                        {" · "}
                        {meta.reviewCount} {meta.reviewCount === 1 ? "review" : "reviews"}
                        <span className="text-[color:var(--charcoal-soft)]">
                          {" "}
                          · Tripadvisor &amp; Viator
                        </span>
                      </span>
                    </div>
                  )}

                  <p className="mt-3 text-sm text-[color:var(--charcoal-soft)] leading-relaxed">
                    {t.blurb}
                  </p>

                  <CtaButton
                    to="/tours/$tourId"
                    params={{ tourId: t.id }}
                    variant="ghost"
                    size="sm"
                    className="mt-5 self-start"
                  >
                    See dates &amp; reserve
                  </CtaButton>
                </article>
              );
            })}
          </div>
        </div>
      </section>
      <RegionHubLinks />
    </SiteLayout>
  );
}
