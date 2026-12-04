import { socialImageMeta } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";

import { SiteLayout } from "@/components/SiteLayout";
import { SiteBreadcrumbs } from "@/components/SiteBreadcrumbs";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SectionTitle, sectionTitleClassName } from "@/components/ui/SectionTitle";
import { CtaButton } from "@/components/ui/CtaButton";
import { useMarketingMotion } from "@/hooks/use-marketing-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { breadcrumbLd, faqPageLd, jsonLdScript } from "@/lib/jsonld";
import { FAQ_PAGE_GROUPS, FAQ_PAGE_ITEMS } from "@/content/faq-page";
import { EMAIL, EMAIL_HREF, PHONE_DISPLAY, whatsappUrl } from "@/config/business-nap";

const TITLE = "FAQs — Private Tours in Portugal | YES Experiences";
const DESCRIPTION =
  "Answers on private days in Portugal: how trips are designed, what they cost, cancellation terms, pickups and how to book — from the local team who run them.";
const PAGE_URL = "https://yesexperiencesportugal.com/faq";

const crumbs = [
  { name: "Home", path: "/" },
  { name: "FAQs", path: "/faq" },
];

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      ...socialImageMeta(),
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
    scripts: [jsonLdScript(breadcrumbLd(crumbs)), jsonLdScript(faqPageLd(FAQ_PAGE_ITEMS))],
  }),
  component: FaqPage,
});

function FaqPage() {
  useMarketingMotion();
  return (
    <SiteLayout>
      <SiteBreadcrumbs crumbs={crumbs} />

      {/* Hero */}
      <section className="page-hero public-page-header reveal bg-[color:var(--sand)] text-center">
        <div className="container-x max-w-3xl header-seq">
          <Eyebrow flank>Before you book</Eyebrow>
          <h1 className={sectionTitleClassName("anchor", "loose")}>
            Private tour questions, <SectionTitle.Em>answered honestly.</SectionTitle.Em>
          </h1>
          <p className="page-header-support mt-[var(--editorial-title-copy-gap)]  text-[color:var(--charcoal-soft)] text-[length:var(--editorial-body-size)] leading-[1.65]">
            Design, prices, changes and booking. Anything else, a local answers personally.
          </p>
        </div>
      </section>

      {/* Grouped questions */}
      <section className="section-y chapter-flow">
        <div className="container-x max-w-3xl">
          {FAQ_PAGE_GROUPS.map((group, gi) => (
            <div
              key={group.id}
              id={group.id}
              className={gi === 0 ? "reveal" : "reveal mt-14 md:mt-16"}
              data-testid={`faq-group-${group.id}`}
            >
              <Eyebrow>{group.title}</Eyebrow>
              <SectionTitle as="h2" size="compact" spacing="tight">
                {group.intro}
              </SectionTitle>

              <Accordion type="single" collapsible className="mt-6 space-y-3">
                {group.items.map((item, i) => (
                  <AccordionItem
                    key={item.q}
                    value={`${group.id}-${i}`}
                    className="group relative border border-[color:var(--border)] bg-[color:var(--ivory)]/80 transition-colors duration-200 hover:border-[color:var(--teal)]/40 [&[data-state=open]]:border-[color:var(--teal)]/55 [&[data-state=open]]:shadow-[var(--shadow-card)]"
                  >
                    <AccordionTrigger className="px-5 md:px-6 py-4 md:py-5 text-left text-[length:var(--editorial-faq-size)] font-sans text-[color:var(--charcoal)] hover:no-underline hover:text-[color:var(--teal)] transition-colors duration-200 [&[data-state=open]]:text-[color:var(--teal)]">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent
                      forceMount
                      className="group-data-[state=closed]:hidden px-5 md:px-6 pb-5 md:pb-6 pt-0 text-[length:var(--editorial-faq-size)] leading-[1.65] text-[color:var(--charcoal)]"
                    >
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          ))}
        </div>
      </section>

      {/* Closing */}
      <section className="pb-16 md:pb-24">
        <div className="container-x max-w-3xl">
          <div className="rounded-[6px] border border-[color:var(--gold)]/45 bg-[color:var(--sand)] p-7 md:p-10 text-center">
            <Eyebrow flank>Still deciding?</Eyebrow>
            <SectionTitle as="h2" size="compact" spacing="tight">
              Ask a local, <SectionTitle.Em>not a call center</SectionTitle.Em>.
            </SectionTitle>
            <p className="mt-4 text-[15px] leading-[1.75] text-[color:var(--charcoal-soft)]">
              Email{" "}
              <a href={EMAIL_HREF} className="underline">
                {EMAIL}
              </a>{" "}
              or WhatsApp{" "}
              <a href={whatsappUrl()} className="underline">
                {PHONE_DISPLAY}
              </a>
              . Or send your dates and we reply personally within 24 hours.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row gap-4 justify-center">
              <CtaButton to="/book" variant="primary">
                Send a booking request
              </CtaButton>
              <CtaButton to="/experiences" variant="ghost">
                Explore Signature days
              </CtaButton>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
