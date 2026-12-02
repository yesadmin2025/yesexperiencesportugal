import { socialImageMeta } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";

import { SiteLayout } from "@/components/SiteLayout";
import { SiteBreadcrumbs } from "@/components/SiteBreadcrumbs";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { CtaButton } from "@/components/ui/CtaButton";
import { CTA_LABELS } from "@/content/cta-vocabulary";
import { RealReviewsStrip } from "@/components/home/RealReviewsStrip";
import {
  breadcrumbLd,
  faqPageLd,
  jsonLdScript,
  localBusinessLd,
} from "@/lib/jsonld";
import { US_TRAVELER_NOTES } from "@/content/lisbon-day-trip-comparison";
import { WEBSITE_URL, LICENSE_LABEL } from "@/config/business-nap";

/**
 * /portugal-for-american-travelers — top-of-funnel planning page for the
 * US market.
 *
 * Everything here is either general, verifiable travel fact (flight
 * durations, currency, voltage, driving side, tipping custom) or a
 * statement about how we ourselves operate. No tour, stop, partner,
 * price or inclusion is invented.
 */

const PATH = "/portugal-for-american-travelers";
const PAGE_URL = `${WEBSITE_URL}${PATH}`;
const TITLE = "Portugal for American Travelers — A Local's Planning Guide";
const DESCRIPTION =
  "Planning a trip to Portugal from the USA? Get local advice on arrival, safety, travel documents, tipping and private tours from Lisbon.";

const TRAVEL_SOURCES = [
  { href: "https://travel.state.gov/en/international-travel/travel-advisories/portugal.html", label: "U.S. Department of State: Portugal travel and safety information" },
  { href: "https://travel-europe.europa.eu/etias", label: "European Union: official ETIAS information" },
] as const;

const crumbs = [
  { name: "Home", path: "/" },
  { name: "Portugal for American travelers", path: PATH },
];

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "Getting here is shorter than most Americans expect",
    body: [
      "Non-stop flights from the US East Coast to Lisbon commonly take around six to eight hours. Routes, schedules and flight times vary by departure city and season; check your airline for your travel dates.",
      "Many eastbound flights arrive the following morning. If you are taking an overnight flight, allow time to rest before committing to a full day of sightseeing.",
    ],
  },
  {
    heading: "Plan your first day badly and you lose two",
    body: [
      "Lisbon is usually five hours ahead of New York and eight ahead of Los Angeles, with brief differences around daylight-saving changes. Morning arrivals may be too early for hotel check-in; confirm luggage storage or early check-in in advance.",
      "Keep arrival day flexible: leave your bags at the hotel if possible, enjoy a gentle walk and a meal, and adjust to local time. Plan your first full-day private tour for the next day, or contact us about a shorter arrival-day experience.",
    ],
  },
  {
    heading: "Money, tipping and what things actually cost",
    body: [
      "Portugal uses the euro. Cards and contactless payments are widely accepted, but some smaller businesses may prefer cash. Carry a modest amount of euros and check your bank’s exchange rate and foreign transaction fees.",
      "Tipping is not compulsory in Portugal, but it has become increasingly common in private tourism, especially among international guests. If your guide made the day special, a gratuity is genuinely appreciated. There is no fixed amount — it is entirely at your discretion.",
      "Costs vary by season, location and travel style. Our Signature pages show per-person pricing for your party size and what is included, so you can compare private transport, admissions, tastings and meals before booking.",
    ],
  },
  {
    heading: "You almost certainly do not need a rental car",
    body: [
      "Portugal drives on the right. Historic town centers can have narrow streets and limited parking. If you prefer an automatic rental car, check availability and reserve it ahead of time.",
      "Sintra, Cascais, Arrábida and the Setúbal wine country are practical day trips from Lisbon; Évora is farther inland. Driving times vary with traffic and the exact pickup and destination. Our private day tours include transport, so you can explore without renting a car for those days.",
    ],
  },
  {
    heading: "Language, safety and the practical small print",
    body: [
      "English is widely used in tourist areas, though availability varies in smaller villages. Portugal welcomes international visitors; as in any destination, take normal precautions and keep valuables secure in busy areas. Check current U.S. travel advice before departure.",
      "Portugal uses 230V electricity and European round-pin sockets. Check each device’s voltage rating before using a plug adapter. Tap water is generally safe to drink; compare your mobile carrier’s roaming terms with local SIM or eSIM plans.",
    ],
  },
  {
    heading: "When to come",
    body: [
      "For sightseeing, we often recommend spring and early autumn for milder weather and generally fewer crowds. Summer can be hot and busy. Atlantic water temperatures and sea conditions vary, and swimming is never guaranteed.",
      "Winter can bring quieter viewpoints, green landscapes and enjoyable winery visits, but also shorter daylight, rain and occasional changes to coastal plans.",
    ],
  },
  {
    heading: "How we fit in",
    body: [
      "We are a licensed Portuguese operator based in Sesimbra, forty minutes south of Lisbon. Our Signature day tours are private to your party, with a local host and transport. Check each experience’s inclusions, pickup arrangements and available customization before booking.",
      "Some guests book one Signature day. Others hand us the whole week and we design around their hotel, their flights and what they actually enjoy. Either way you are talking to the people who will be with you on the day, not a call center.",
    ],
  },
];

const FAQS = [
  {
    q: "How long is the flight from the US to Portugal?",
    a: "Non-stop flights from the US East Coast commonly take around six to eight hours; longer journeys depend on departure city and connections. Many eastbound flights arrive the next morning. Confirm your flight schedule with the airline.",
  },
  {
    q: "Is Portugal expensive for American travelers?",
    a: "Costs depend on the season and your travel style. Portugal uses the euro. Cards are widely accepted, but some cash is useful. Compare our live tour prices and listed inclusions before booking.",
  },
  {
    q: "Do I need to speak Portuguese?",
    a: "No. English is widely spoken in Lisbon and along the coast. Inland, in the Alentejo villages, far less so — which is one practical reason guests travel with a local host there.",
  },
  {
    q: "Is Portugal safe for American tourists?",
    a: "Portugal is generally welcoming to American visitors. Use normal travel precautions, especially against petty theft in busy places, and consult the current U.S. Department of State travel advisory before departure.",
  },
  {
    q: "Do American travelers need a visa or ETIAS to visit Portugal?",
    a: "For short tourism visits, U.S. passport holders should confirm current Schengen entry rules, passport validity and permitted stay with official authorities. ETIAS is a separate travel authorization system; check the official EU website for its launch status and requirements before traveling.",
  },
  ...US_TRAVELER_NOTES,
];

const FEATURED_STORIES = [
  {
    slug: "lisbon-neighborhoods-guide",
    label: "Lisbon neighborhoods: where each part of the city feels different",
  },
  {
    slug: "portuguese-culture-for-first-time-visitors",
    label: "Portuguese culture: what first-time visitors should know",
  },
  {
    slug: "arrabida-day-trip-from-lisbon",
    label: "The Arrábida day trip from Lisbon, hour by hour",
  },
] as const;

export const Route = createFileRoute("/portugal-for-american-travelers")({
  head: () => ({
    meta: [
      ...socialImageMeta(),
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { property: "og:url", content: PAGE_URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
    scripts: [
      jsonLdScript(breadcrumbLd(crumbs)),
      jsonLdScript(faqPageLd(FAQS)),
      jsonLdScript(
        localBusinessLd({
          path: PATH,
          name: "YES Experiences Portugal — private tours for American travelers",
          description: DESCRIPTION,
          areaServed: ["Lisbon", "Sintra", "Cascais", "Sesimbra", "Setúbal", "Évora", "Comporta"],
        }),
      ),
    ],
  }),
  component: PortugalForAmericans,
});

function PortugalForAmericans() {
  return (
    <SiteLayout>
      <SiteBreadcrumbs crumbs={crumbs} />

      <section className="public-page-header bg-[color:var(--sand)] py-16 md:py-24">
        <div className="container-x max-w-3xl">
          <Eyebrow flank>Planning from the United States</Eyebrow>
          <SectionTitle as="h1" size="anchor" spacing="loose">
            Portugal for American travelers,{" "}
            <SectionTitle.Em>
              explained by people who live here.
            </SectionTitle.Em>
          </SectionTitle>
          <p className="page-header-support mt-6 text-[16px] md:text-[17px] leading-[1.8] text-[color:var(--charcoal-soft)]">
            Flight times, jet lag, money, tipping, driving, the months worth flying for, and how
            long to stay. Everything below is what we tell American guests before they arrive — we
            are a licensed operator based forty minutes south of Lisbon, and we host these days
            ourselves.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <CtaButton to="/day-trips-from-lisbon">Compare day trips from Lisbon</CtaButton>
            <CtaButton to="/portugal-travel-designer" variant="ghost">
              {CTA_LABELS.travelDesigner}
            </CtaButton>
          </div>
          <p className="mt-6 font-sans text-[11.5px] uppercase tracking-[0.18em] text-[color:var(--charcoal-soft)]">
            {LICENSE_LABEL}
          </p>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container-x max-w-3xl">
          {SECTIONS.map((section) => (
            <article key={section.heading} className="mb-11 last:mb-0">
              <h2 className="font-display text-[1.45rem] md:text-[1.7rem] font-medium leading-snug text-[color:var(--charcoal)]">
                {section.heading}
              </h2>
              {section.body.map((p) => (
                <p
                  key={p.slice(0, 40)}
                  className="mt-4 text-[15.5px] leading-[1.85] text-[color:var(--charcoal-soft)]"
                >
                  {p}
                </p>
              ))}
            </article>
          ))}
        </div>
      </section>

      <section className="pb-12">
        <div className="container-x max-w-3xl">
          <h2 className="font-display text-[1.35rem] font-medium text-[color:var(--charcoal)]">
            Check official travel requirements before departure
          </h2>
          <p className="mt-3 text-[15.5px] leading-[1.85] text-[color:var(--charcoal-soft)]">
            Entry rules and safety advice can change. Use these official sources for current passport, visa, ETIAS and travel guidance.
          </p>
          <ul className="mt-4 space-y-3">
            {TRAVEL_SOURCES.map((source) => (
              <li key={source.href}>
                <a href={source.href} className="underline underline-offset-4 text-[color:var(--teal)]">
                  {source.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-[15.5px] leading-[1.85] text-[color:var(--charcoal-soft)]">
            Ready to choose your days? Compare our{" "}
            <Link to="/lisbon-wine-tours" className="underline underline-offset-4">private Lisbon wine tours</Link>, explore{" "}
            <Link to="/experiences" className="underline underline-offset-4">Signature Experiences</Link>, or plan a custom itinerary with our{" "}
            <Link to="/portugal-travel-designer" className="underline underline-offset-4">Portugal Travel Designer</Link>.
          </p>
        </div>
      </section>
      <RealReviewsStrip />

      <section className="py-16 md:py-24">
        <div className="container-x max-w-3xl">
          <Eyebrow>Read before you arrive</Eyebrow>
          <SectionTitle as="h2" spacing="tight">
            Lisbon and Portugal, <SectionTitle.Em>through local eyes</SectionTitle.Em>.
          </SectionTitle>
          <ul className="mt-8 divide-y divide-[color:var(--border)] border-y border-[color:var(--border)]">
            {FEATURED_STORIES.map((story) => (
              <li key={story.slug}>
                <Link
                  to="/local-stories/$slug"
                  params={{ slug: story.slug }}
                  className="flex min-h-[64px] items-center justify-between gap-4 py-3 font-display text-[1.05rem] leading-snug text-[color:var(--charcoal)] no-underline hover:text-[color:var(--teal)]"
                >
                  <span>{story.label}</span>
                  <span aria-hidden className="shrink-0 text-[color:var(--gold)]">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-[color:var(--sand)] py-16 md:py-24">
        <div className="container-x max-w-3xl">
          <Eyebrow>Questions we get from the US</Eyebrow>
          <SectionTitle as="h2" spacing="tight">
            The answers <SectionTitle.Em>before you book the flight</SectionTitle.Em>.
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
            Next:{" "}
            <Link to="/how-many-days-in-portugal" className="underline underline-offset-4">
              how many days you need in Portugal
            </Link>{" "}
            ·{" "}
            <Link to="/day-trips-from-lisbon" className="underline underline-offset-4">
              day trips from Lisbon compared
            </Link>{" "}
            ·{" "}
            <Link to="/lisbon-wine-tours" className="underline underline-offset-4">
              Lisbon wine tours
            </Link>{" "}
            ·{" "}
            <Link to="/faq" className="underline underline-offset-4">
              booking FAQs
            </Link>
          </p>
        </div>
      </section>

      <section className="pb-16 md:pb-24 pt-14 md:pt-20">
        <div className="container-x max-w-3xl text-center">
          <SectionTitle as="h2" spacing="tight">
            Tell us your dates and{" "}
            <SectionTitle.Em>we will shape the days around them</SectionTitle.Em>.
          </SectionTitle>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <CtaButton to="/experiences">{CTA_LABELS.signatureDiscovery}</CtaButton>
            <CtaButton to="/portugal-travel-designer" variant="ghost">
              {CTA_LABELS.travelDesigner}
            </CtaButton>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
