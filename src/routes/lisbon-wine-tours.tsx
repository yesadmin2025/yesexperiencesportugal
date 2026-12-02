import { socialImageMeta } from "@/lib/seo";
import { PriceQualifier } from "@/components/ui/PriceQualifier";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Grape, Star } from "lucide-react";

import { SiteLayout } from "@/components/SiteLayout";
import { SiteBreadcrumbs } from "@/components/SiteBreadcrumbs";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { CtaButton } from "@/components/ui/CtaButton";
import { RealReviewsStrip } from "@/components/home/RealReviewsStrip";
import { HubBookingPicker } from "@/components/booking/HubBookingPicker";
import { signatureTours } from "@/data/signatureTours";
import {
  breadcrumbLd,
  faqPageLd,
  itemListLd,
  jsonLdScript,
  localBusinessLd,
} from "@/lib/jsonld";
import { SITE_RATING_LABEL } from "@/config/trust-certificate";
import { CANCELLATION, LICENSE_LABEL, WEBSITE_URL } from "@/config/business-nap";
import arrabidaWineImage from "@/assets/tours/arrabida-wine-allinclusive/hero.jpg";

/**
 * /lisbon-wine-tours — wine-intent hub ("Lisbon wine tour", "best Lisbon
 * wine tours", "private wine tours Lisbon"). Every day listed is a real
 * Signature product; regions and durations come from the tour data.
 */

const PATH = "/lisbon-wine-tours";
const PAGE_URL = `${WEBSITE_URL}${PATH}`;
const TITLE = "Lisbon Wine Tours | Private Arrábida & Alentejo Days | YES";

const crumbs = [
  { name: "Home", path: "/" },
  { name: "Lisbon wine tours", path: PATH },
];

const WINE_IDS = [
  "arrabida-wine-allinclusive",
  "azeitao-cheese",
  "evora-alentejo",
  "roman-heritage-alentejo",
] as const;

const WINE_DAYS = WINE_IDS.map((id) => signatureTours.find((t) => t.id === id)).filter(
  (t): t is (typeof signatureTours)[number] => Boolean(t),
);

const DESCRIPTION =
  "Private wine tours from Lisbon to Arrábida, Azeitão and Alentejo. Compare winery visits, hotel pickup and inclusions; check dates and prices before booking.";

const BOOKABLE_IDS = [
  "arrabida-wine-allinclusive",
  "azeitao-cheese",
  "evora-alentejo",
] as const;

const REGIONS = [
  {
    name: "Azeitão & Arrábida",
    body: "Forty minutes south of Lisbon, behind the Arrábida ridge. Small family cellars, Moscatel de Setúbal, and cheese made in the same village. The shortest drive and the easiest full day.",
  },
  {
    name: "Évora & the Alentejo",
    body: "Around ninety minutes inland: Évora’s UNESCO historic center, cork traditions and two selected Alentejo wineries. For traditional clay-amphora wines, choose the separate Vidigueira & Vinho de Talha route.",
  },
  {
    name: "Vidigueira & Vinho de Talha",
    body: "A deeper Alentejo wine journey through Vila de Frades and Vidigueira, where clay-amphora winemaking remains a living family tradition. Explore it on our separate Roman Heritage Signature.",
  },
] as const;

const FAQS = [
  {
    q: "How do I book a wine tour from Lisbon?",
    a: "Choose a wine day on this page, pick your date and number of guests, and pay securely online. Your booking is confirmed instantly and your host contacts you about the pickup.",
  },
  {
    q: "Are your Lisbon wine tours private?",
    a: "Always. Your party only, your own host and vehicle. We do not sell seats on shared minibuses.",
  },
  {
    q: "Are tastings and lunch included?",
    a: "Tastings are included on every wine day. Lunch is included on the Arrábida Wine Signature; on other wine days, such as Évora & Alentejo, lunch is at your own expense. Each tour page lists exactly what is included before you pay.",
  },
  {
    q: "How long is a wine day from Lisbon?",
    a: "Seven to nine hours door to door for Azeitão and Arrábida; nine to eleven for Évora and the Alentejo, because the drive is longer.",
  },
  {
    q: "Can the driver drink?",
    a: "No — your host drives and does not taste. That is the point of a private day: everyone in your party can enjoy the wine.",
  },
  {
    q: "Can I change my date?",
    a: CANCELLATION.signature.en,
  },
];

export const Route = createFileRoute("/lisbon-wine-tours")({
  head: () => ({
    meta: [
      ...socialImageMeta(
        arrabidaWineImage,
        "Guests tasting wine among the vines on a private Arrábida wine day from Lisbon",
      ),
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
    scripts: [
      jsonLdScript(breadcrumbLd(crumbs)),
      jsonLdScript(
        localBusinessLd({
          path: PATH,
          name: "YES Experiences Portugal — private wine tours from Lisbon",
          description: DESCRIPTION,
          areaServed: ["Lisbon", "Azeitão", "Setúbal", "Sesimbra", "Évora", "Sintra"],
        }),
      ),
      jsonLdScript(
        itemListLd({
          name: "Private wine tours from Lisbon",
          path: PATH,
          items: WINE_DAYS.map((t) => ({ id: t.id, name: t.title, description: t.blurb })),
        }),
      ),
      jsonLdScript(faqPageLd(FAQS)),
    ],
  }),
  component: LisbonWineTours,
});

const cardClass =
  "group flex flex-col rounded-[6px] border border-[color:var(--border)] bg-[color:var(--card)] p-6 transition-colors duration-200 hover:border-[color:var(--gold)]/60";

function LisbonWineTours() {
  return (
    <SiteLayout>
      <SiteBreadcrumbs crumbs={crumbs} />

      <section className="public-page-header bg-[color:var(--sand)] py-16 md:py-24">
        <div className="container-x max-w-3xl">
          <Eyebrow flank icon={<Grape aria-hidden />}>
            Azeitão · Arrábida · Alentejo
          </Eyebrow>
          <SectionTitle as="h1" size="anchor" spacing="loose">
            Private wine tours from Lisbon,{" "}
            <SectionTitle.Em>
              with local wineries and your own guide.
            </SectionTitle.Em>
          </SectionTitle>
          <p className="page-header-support mt-6 text-[16px] md:text-[17px] leading-[1.8] text-[color:var(--charcoal-soft)]">
            Compare four private wine tours from Lisbon with hotel pickup, tastings and your own local guide. Choose Arrábida for two wineries and included lunch, Azeitão for cheese-making, Évora for heritage and estate wines, or Vidigueira for traditional talha wine. Lunch is included only where stated on the individual tour. Check live dates and group prices.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <CtaButton href="#reserve">Reserve a wine day</CtaButton>
            <CtaButton to="/contact" variant="ghost">
              Ask about a cellar
            </CtaButton>
          </div>
          <p className="page-header-secondary mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 font-sans text-[11.5px] uppercase tracking-[0.18em] text-[color:var(--charcoal-soft)]">
            <span className="inline-flex items-center gap-1.5">
              <Star size={13} className="text-[color:var(--gold)]" aria-hidden />
              {SITE_RATING_LABEL}
            </span>
            <span>{LICENSE_LABEL}</span>
          </p>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container-x">
          <Eyebrow>The wine days</Eyebrow>
          <SectionTitle as="h2" spacing="tight">
            Four private wine days, <SectionTitle.Em>with dates and prices</SectionTitle.Em>.
          </SectionTitle>
          <p className="mt-5 max-w-2xl text-[15.5px] leading-[1.8] text-[color:var(--charcoal-soft)]">
            Compare our actual bookable wine-focused tours below. Still deciding between Arrábida,
            Azeitão and the Alentejo? Our guide to the{" "}
            <Link
              to="/local-stories/$slug"
              params={{ slug: "best-wine-tours-from-lisbon" }}
              className="underline decoration-[color:var(--gold)]/60 underline-offset-4 hover:text-[color:var(--teal)] transition-colors"
            >
              best wine tours from Lisbon
            </Link>{" "}
            compares the regions and the kind of day each one gives you.
          </p>
          <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3 list-none p-0">
            {WINE_DAYS.map((tour) => (
              <li key={tour.id} className={cardClass}>
                <span className="font-sans text-[11px] uppercase tracking-[0.22em] font-bold text-[color:var(--gold)]">
                  {tour.region}
                </span>
                <h3 className="mt-3 font-serif text-[24px] leading-[1.2] text-[color:var(--charcoal)] md:text-[26px]">
                  {tour.title}
                </h3>
                <p className="mt-3 flex-1 text-[14.5px] leading-[1.75] text-[color:var(--charcoal-soft)]">
                  {tour.blurb}
                </p>
                <p className="mt-4 font-sans text-[11.5px] uppercase tracking-[0.16em] text-[color:var(--charcoal-soft)]">
                  {tour.durationHours} · from €{tour.priceFrom} per person <PriceQualifier />
                </p>
                <Link
                  to="/tours/$tourId"
                  params={{ tourId: tour.id }}
                  className="mt-5 inline-flex min-h-[44px] items-center gap-2 font-sans text-[12px] uppercase tracking-[0.18em] font-semibold text-[color:var(--teal)] no-underline hover:text-[color:var(--charcoal)]"
                >
                  Dates &amp; prices
                  <span aria-hidden className="text-[color:var(--gold)]">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-[color:var(--sand)] py-16 md:py-24">
        <div className="container-x max-w-4xl">
          <Eyebrow>Three wine countries</Eyebrow>
          <SectionTitle as="h2" spacing="tight">
            Three wine routes <SectionTitle.Em>within reach of Lisbon</SectionTitle.Em>.
          </SectionTitle>
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {REGIONS.map((r) => (
              <div
                key={r.name}
                className="rounded-[6px] border border-[color:var(--border)] bg-[color:var(--card)] p-6"
              >
                <h3 className="font-display text-[1.1rem] leading-snug text-[color:var(--charcoal)]">
                  {r.name}
                </h3>
                <p className="mt-3 text-[14.5px] leading-[1.75] text-[color:var(--charcoal-soft)]">
                  {r.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="reserve" className="scroll-mt-24 py-16 md:py-24">
        <div className="container-x max-w-3xl">
          <Eyebrow>Reserve online</Eyebrow>
          <SectionTitle as="h2" spacing="tight">
            Choose your cellars, <SectionTitle.Em>confirm your date</SectionTitle.Em>.
          </SectionTitle>
          <div className="mt-8 rounded-[6px] border border-[color:var(--border)] bg-[color:var(--card)] p-5 md:p-7">
            <HubBookingPicker tourIds={BOOKABLE_IDS} />
          </div>
        </div>
      </section>

      <RealReviewsStrip />

      <section className="py-14 pb-16 md:py-20 md:pb-24">
        <div className="container-x max-w-3xl">
          <Eyebrow>Wine questions</Eyebrow>
          <SectionTitle as="h2" spacing="tight">
            Before <SectionTitle.Em>the first pour</SectionTitle.Em>.
          </SectionTitle>
          <dl className="mt-8 space-y-5">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-[6px] border border-[color:var(--border)] bg-[color:var(--card)] p-5 md:p-6"
              >
                <dt className="font-display text-[1.05rem] leading-snug text-[color:var(--charcoal)]">
                  {item.q}
                </dt>
                <dd className="mt-2 text-[14.5px] leading-[1.75] text-[color:var(--charcoal-soft)]">
                  {item.a}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 text-[14px] text-[color:var(--charcoal-soft)]">
            More:{" "}
            <Link
              to="/lisbon-wine-tour-pickup-and-wineries"
              className="underline underline-offset-4"
            >
              Lisbon wine tour pickup and wineries
            </Link>{" "}
            ·{" "}
            <Link
              to="/lisbon-wine-tour-prices-and-inclusions"
              className="underline underline-offset-4"
            >
              wine tour from Lisbon prices and inclusions
            </Link>{" "}
            ·{" "}
            <Link to="/lisbon-private-tours" className="underline underline-offset-4">
              private Lisbon tours
            </Link>{" "}
            ·{" "}
            <Link to="/private-tours-arrabida-sesimbra" className="underline underline-offset-4">
              Arrábida &amp; Sesimbra
            </Link>{" "}
            ·{" "}
            <Link to="/private-tours-alentejo-evora" className="underline underline-offset-4">
              Évora &amp; the Alentejo
            </Link>{" "}
            ·{" "}
            <a href="/wineries" className="underline underline-offset-4">
              the wineries we visit
            </a>{" "}
            ·{" "}
            <Link to="/local-stories" className="underline underline-offset-4">
              local stories
            </Link>
          </p>
        </div>
      </section>
    </SiteLayout>
  );
}
