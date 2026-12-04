import type { ReactNode } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SectionTitle } from "@/components/ui/SectionTitle";

/**
 * FAQ — conversion support.
 *
 * Eight high-intent questions, in the order that matches how a guest
 * actually decides: how to book, which path fits, can I talk to a
 * human, is it private, occasion paths, multi-day, what happens next.
 * Answers are short, human, reassuring — never robotic.
 *
 * The first three answers are open by default so the highest-intent
 * objections (booking, the three paths, talking to a local) are
 * resolved without an extra click.
 *
 * Closing micro-section ends the page on the human escape hatch:
 * "Not sure yet?" → Talk to a Local. Per brand rules, the primary
 * CTA goes to the contact form, not WhatsApp.
 */
const FAQS: { q: string; a: ReactNode }[] = [
  {
    q: "What is the difference between Signature, Studio and Travel Designer?",
    a: (
      <>
        Signature is a private day, already designed by YES. Studio designs a private day in real
        time around your mood, group and rhythm. Travel Designer is a full Portugal journey,
        designed around you and delivered as a travel file.
      </>
    ),
  },
  {
    q: "Can I customize a Signature day?",
    a: (
      <>
        Yes. Many Signature days can be tailored — pace, timing and selected additions — within the
        same route. For a multi-day journey across regions, a Travel Designer is the right path.
      </>
    ),
  },
  {
    q: "Do I speak directly with a local designer?",
    a: (
      <>
        Yes. A local from our team follows up personally on every reservation and request. For
        Travel Designer journeys, the conversation begins before anything is confirmed.
      </>
    ),
  },
  {
    q: "How far in advance should I reserve?",
    a: (
      <>
        Studio days need at least 3 days’ notice, and the Signature booking calendar shows the
        earliest available date for each experience. For multi-day Travel Designer journeys, two to
        four weeks gives us room to design properly; peak season fills earlier.
      </>
    ),
  },
  {
    q: "What happens after I reserve or send a request?",
    a: (
      <>
        Instant reservations are confirmed right away. For requests, a local replies personally
        within 24 hours, shares a clear proposal, and only then asks for confirmation — no pressure.
      </>
    ),
  },
  {
    q: "Do you offer private tours from Lisbon?",
    a: (
      <>
        Yes. Our Lisbon-area Signature days can begin with hotel or address pickup for your private
        group. We also design private journeys across Portugal, with the starting point agreed
        around your plans.
      </>
    ),
  },
  {
    q: "Can I reserve a private wine tour from Lisbon?",
    a: (
      <>
        Yes. Our most-loved wine days visit family wineries in Arrábida, Azeitão and the Alentejo —
        private tastings, only your group, and lunch included where the experience says so. Reserve
        as a Signature day or design your own in the Studio.
      </>
    ),
  },
  {
    q: "Can you plan a proposal in Portugal?",
    a: (
      <>
        Yes. Proposals are one of our specialties — cliff-top viewpoints, private beaches, quiet
        vineyards, or a candle-lit table at sunset. Location, timing, photography and every detail
        arranged discreetly.
      </>
    ),
  },
  {
    q: "Do you create corporate experiences in Portugal?",
    a: (
      <>
        Yes. Corporate days, client hospitality, incentives and larger private groups are planned
        through our Corporate &amp; private groups service — transport, venues, suppliers and timing
        coordinated for you, with invoicing.
      </>
    ),
  },
  {
    q: "Can a Travel Designer plan a multi-day Portugal itinerary?",
    a: (
      <>
        Yes. A local Travel Designer composes full Portugal journeys, from a few days to a full trip
        across the country, shaped around your time, rhythm and interests — delivered as a curated
        travel file.
      </>
    ),
  },
];

const DEFAULT_OPEN = "item-0";

export function FAQ({ anchorId = "faq" }: { anchorId?: string } = {}) {
  return (
    <section
      id={anchorId}
      className="he-section-rule py-12 md:py-14 bg-[color:var(--ivory)]"
      aria-labelledby="faq-title"
    >
      <div className="container-x">
        <div className="reveal max-w-3xl mx-auto text-center">
          <Eyebrow flank>Before you book</Eyebrow>
          <SectionTitle id="faq-title">A few things before you decide.</SectionTitle>
        </div>

        {/* ── Questions ─────────────────────────────────────── */}
        <div className="reveal mt-8 md:mt-10 max-w-3xl mx-auto">
          <Accordion type="single" collapsible defaultValue={DEFAULT_OPEN} className="border-t border-[color:var(--border)]">
            {FAQS.slice(0, 5).map((item, i) => renderFaqItem(item, i))}

          </Accordion>
          <details data-testid="home-more-faqs" className="mt-4">
            <summary className="flex min-h-11 w-fit mx-auto cursor-pointer items-center rounded-sm px-3 text-sm font-medium text-[color:var(--teal)] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--gold)]">
              More questions
            </summary>
            <Accordion type="single" collapsible className="mt-3 border-t border-[color:var(--border)]">
              {FAQS.slice(5).map((item, i) => renderFaqItem(item, i + 5))}
            </Accordion>
          </details>
        </div>
      </div>
    </section>
  );
}

function renderFaqItem(item: (typeof FAQS)[number], i: number) {
  return (
    <AccordionItem
                key={i}
                value={`item-${i}`}
                className="reveal-stagger group border-b border-[color:var(--border)]"
              >
                <AccordionTrigger className="homepage-faq-trigger min-h-[48px] px-0 py-4 md:py-5 text-left font-sans text-[length:var(--editorial-faq-size)] font-medium text-[color:var(--charcoal)] hover:no-underline hover:text-[color:var(--teal)] transition-colors duration-200 [&[data-state=open]]:text-[color:var(--teal)]">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="editorial-faq-answer px-0 pb-5 md:pb-6 pt-0 text-[length:var(--editorial-faq-size)] leading-[1.65] text-[color:var(--charcoal)]">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
  );
}
