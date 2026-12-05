import { ptTheme, ptSignatureCardTitle } from "@/lib/ptTheme";
import { localeAlternateLinks } from "@/i18n/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { breadcrumbLd, itemListLd, jsonLdScript } from "@/lib/jsonld";
import { SiteLayout } from "@/components/SiteLayout";
import { Clock, MapPin } from "lucide-react";
import { signatureTours, publicSignatureTours } from "@/data/signatureTours";
import { VIATOR_META } from "@/data/signatureToursViator";
import { signatureDurationLabel } from "@/lib/tourContent";
import { getSignatureCardHighlights, getSignatureCardPromise, getSignaturePickupLabel } from "@/lib/signatureCardHighlights";
import { useImportedTourImages } from "@/hooks/use-imported-tour-images";
import { SIGNATURE_PT_SIZES } from "@/content/tour-card-images";
import { TourImage } from "@/components/tours/TourImage";
import ogImg from "@/assets/hero-coast.jpg";

import { Eyebrow } from "@/components/ui/Eyebrow";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { CtaButton } from "@/components/ui/CtaButton";
import { useMarketingMotion } from "@/hooks/use-marketing-motion";
import { PriceCurrencyChip } from "@/components/PriceCurrencyChip";
import { PriceEur } from "@/components/ui/PriceEur";

export const Route = createFileRoute("/pt/experiences")({
  head: () => ({
    meta: [
      { title: "Experiências Signature Privadas em Portugal | YES" },
      {
        name: "description",
        content:
          "Uma coleção editada de dias privados em Portugal — Sintra, Arrábida, Évora e mais. Reserve como desenhado, ou ajuste discretamente alguns detalhes.",
      },
      { property: "og:title", content: "Experiências Signature Privadas em Portugal | YES" },
      {
        property: "og:description",
        content:
          "Uma coleção editada de dias privados em Portugal — Sintra, Arrábida, Évora e mais.",
      },
      { property: "og:url", content: "https://yesexperiencesportugal.com/pt/experiences" },
      { property: "og:image", content: `https://yesexperiencesportugal.com${ogImg}` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      {
        property: "og:image:alt",
        content: "YES Signature Experiences — dias privados em Portugal",
      },
      { property: "og:locale", content: "pt_PT" },
      { property: "og:locale:alternate", content: "en_US" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `https://yesexperiencesportugal.com${ogImg}` },
    ],
    links: [
      { rel: "canonical", href: "https://yesexperiencesportugal.com/pt/experiences" },
      ...localeAlternateLinks("/experiences"),
    ],
    scripts: [
      jsonLdScript(
        breadcrumbLd([
          { name: "Início", path: "/pt" },
          { name: "Experiências Signature", path: "/pt/experiences" },
        ]),
      ),
      jsonLdScript(
        itemListLd({
          name: "Signature Experiences",
          path: "/pt/experiences",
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
  useMarketingMotion();
  const { resolveImg } = useImportedTourImages();

  return (
    <SiteLayout>
      <section
        data-audit="experiences-hero"
        className="page-hero public-page-header reveal text-center"
      >
        <div className="container-x">
          <Eyebrow flank>Coleção Signature</Eyebrow>
          <SectionTitle as="h1" size="anchor" spacing="loose">
            Experiências <SectionTitle.Em>Signature</SectionTitle.Em>
          </SectionTitle>
          <p className="page-header-support mt-5 max-w-xl mx-auto text-[color:var(--charcoal-soft)]">
            Descubra experiências privadas desenhadas pela nossa equipa local, em torno dos lugares, pessoas e tradições que melhor conhecemos. Escolha o itinerário original ou personalize alguns detalhes ao seu gosto.
          </p>
          <p className="page-header-secondary mt-4 mx-auto max-w-xl text-[12px] uppercase tracking-[0.16em] text-[color:var(--charcoal-soft)]">
            Os detalhes e a reserva de cada experiência estão disponíveis em inglês.
          </p>
        </div>
      </section>

      <section className="reveal section-y">
        <div className="container-x">
          <h2 className="sr-only">A nossa coleção Signature</h2>
          <div className="mb-6 flex justify-end">
            <PriceCurrencyChip />
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {publicSignatureTours.map((tour) => {
              const meta = VIATOR_META[tour.id];
              const cardTitle = ptSignatureCardTitle(tour.id, tour.title);
               const topHighlights = getSignatureCardHighlights(tour.id, "pt");
               const pickup = getSignaturePickupLabel(tour.id, "pt");

              return (
                <article key={tour.id} className="group flex min-w-0 flex-col text-left" aria-label={cardTitle}>
                  <Link
                    to="/tours/$tourId"
                    params={{ tourId: tour.id }}
                    className="relative block overflow-hidden rounded-[4px] mb-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--teal)] focus-visible:ring-offset-2"
                    aria-label={`Abrir ${cardTitle}`}
                  >
                    <TourImage
                      {...resolveImg(tour, "lg", SIGNATURE_PT_SIZES)}
                      alt={`${tour.title} — experiência privada de ${ptTheme(tour.theme).toLowerCase()} em ${tour.region}, Portugal`}
                      ratio="3/2"
                      focal={tour.focal ?? "50% 50%"}
                      imgClassName="transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  </Link>
                  <p className="mb-2 text-[11px] uppercase tracking-[0.12em] font-medium text-[color:var(--teal)]">{ptTheme(tour.theme)}</p>

                  <Link
                    to="/tours/$tourId"
                    params={{ tourId: tour.id }}
                    className="serif text-[length:var(--editorial-product-heading-size)] leading-[var(--editorial-card-heading-leading)] text-[color:var(--charcoal)] hover:text-[color:var(--teal)] transition-colors focus-visible:outline-none focus-visible:underline"
                  >
                    {cardTitle}
                  </Link>
                  <p className="mt-3 editorial-product-card-copy text-[color:var(--charcoal-soft)]">
                     {getSignatureCardPromise(tour.id, "pt")}
                  </p>

                  {pickup && <p data-testid="signature-pickup" className="mt-3 font-sans text-[length:var(--editorial-secondary-size)] text-[color:var(--charcoal)]">{pickup}</p>}
                  {topHighlights.length > 0 && (
                    <ul className="mt-4 flex flex-col gap-1.5 text-[13px] leading-[1.55] text-[color:var(--charcoal)]">
                      {topHighlights.map((highlight: string) => (
                        <li key={highlight} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[color:var(--gold)]"
                          />
                          <span>{highlight}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {meta && meta.reviewCount > 0 ? (
                    <p className="mt-3 text-[12px] text-[color:var(--charcoal-soft)]">
                      {meta.rating.toFixed(1)} de 5 · {meta.reviewCount} avaliações
                    </p>
                  ) : null}
                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] uppercase tracking-[0.16em] text-[color:var(--charcoal-soft)]">
                    <span className="flex items-center gap-1.5">
                      <MapPin size={11} /> {tour.region}
                    </span>
                    <span aria-hidden="true" className="h-px w-2 bg-[color:var(--gold)]/55" />
                    <span className="flex items-center gap-1.5">
                      <Clock size={11} /> {signatureDurationLabel(tour.id, tour.durationHours)}
                    </span>
                  </div>

                  <div className="mt-auto pt-5">
                    <p className="font-semibold text-[color:var(--charcoal)]">
                      A partir de <PriceEur amountEur={tour.priceFrom} role="from" /> por pessoa
                    </p>
                    <p className="mt-1 text-[12px] text-[color:var(--charcoal-soft)]">O valor por pessoa varia consoante o grupo.</p>
                  </div>

                  <div className="mt-5 flex flex-col gap-2.5">
                    <CtaButton
                      to="/tours/$tourId"
                      params={{ tourId: tour.id }}
                      variant="primary"
                      size="sm"
                      aria-label={`Reservar ${cardTitle}`}
                    >
                      Ver disponibilidade e reservar
                    </CtaButton>
                    {tour.id !== "p23-artisan-pottery-cork" && (
                      <CtaButton
                        to="/tours/$tourId/tailor"
                        params={{ tourId: tour.id }}
                        variant="hairline"
                        size="sm"
                        aria-label={`Adaptar ${cardTitle} ao seu dia`}
                      >
                        Adaptar este dia
                      </CtaButton>
                    )}
                    <p className="text-[12px] text-[color:var(--charcoal-soft)]">
                      <span lang="en" className="font-medium text-[color:var(--charcoal)]">EN</span>{" "}
                      · Detalhes e reserva desta experiência em inglês.
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <CtaStrip />
    </SiteLayout>
  );
}

function CtaStrip() {
  return (
    <section data-audit="experiences-cta" className="reveal section-y-sm pt-0">
      <div className="container-x">
        <div className="bg-[color:var(--charcoal-deep)] text-[color:var(--ivory)] p-12 md:p-16 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <SectionTitle spacing="tight" className="text-[color:var(--ivory)]">
              Quer começar do zero?{" "}
              <SectionTitle.Em className="text-[color:var(--gold-soft)]">Abra o Studio.</SectionTitle.Em>
            </SectionTitle>
            <p className="mt-3 text-[color:var(--ivory)]/80 max-w-lg">
              Comece à sua maneira — por um lugar, uma região ou um sentimento. Guiamo-lo enquanto
              constrói, dentro do que funciona melhor no terreno.
            </p>
            <p className="mt-3 text-[13px] text-[color:var(--ivory)]/80">
              Vai viajar durante vários dias?{" "}
              <Link to="/portugal-travel-designer" className="underline underline-offset-4 decoration-[color:var(--gold)]">
                Planeie uma viagem por Portugal
              </Link>.
            </p>
          </div>
          <CtaButton to="/studio" variant="ghostDark" className="flex-shrink-0">
            Abrir o Studio
          </CtaButton>
        </div>
      </div>
    </section>
  );
}
