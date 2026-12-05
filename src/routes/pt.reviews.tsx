import { localeAlternateLinks } from "@/i18n/seo";
/**
 * /pt/reviews — Portuguese reviews aggregator.
 * Same data source as /reviews, chrome in European Portuguese.
 */
import { createFileRoute, Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SectionTitle, sectionTitleClassName } from "@/components/ui/SectionTitle";
import { SOCIAL } from "@/config/business-nap";
import { reviewSourceUrl } from "@/lib/review-source-url";
import { CtaButton } from "@/components/ui/CtaButton";
import { getReviewsPageData } from "@/lib/reviews.functions";
import { GuestReviewForm } from "@/components/reviews/GuestReviewForm";

import { SITE_URL, socialImageMeta } from "@/lib/seo";

import { useMarketingMotion } from "@/hooks/use-marketing-motion";

const SOURCE_LABEL: Record<string, string> = {
  viator: "Viator",
  tripadvisor: "Tripadvisor",
  getyourguide: "GetYourGuide",
  google: "Google",
  first_party: "Cliente verificado",
};

export const Route = createFileRoute("/pt/reviews")({
  component: ReviewsPage,
  // Server-rendered: every card is in the initial HTML.
  loader: async () => getReviewsPageData(),
  head: ({ loaderData }) => {
    const title = "Avaliações YES Experiences Portugal | Experiências de clientes";
    const description =
      "Leia avaliações da YES Experiences Portugal, descubra experiências privadas por região e consulte fontes independentes de opiniões de clientes.";
    const meta = [
      ...socialImageMeta(),
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: `${SITE_URL}/pt/reviews` },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "pt_PT" },
      { property: "og:locale:alternate", content: "en_US" },
    ];
    const links = [
      { rel: "canonical", href: `${SITE_URL}/pt/reviews` },
      ...localeAlternateLinks("/reviews"),
    ];
    const scripts: Array<{ type: string; children: string }> = [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Início", item: `${SITE_URL}/pt` },
            {
              "@type": "ListItem",
              position: 2,
              name: "Avaliações",
              item: `${SITE_URL}/pt/reviews`,
            },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${SITE_URL}/pt/reviews#collection`,
          name: "YES Experiences Portugal — Avaliações reais de clientes",
          description,
          url: `${SITE_URL}/pt/reviews`,
          inLanguage: "pt-PT",
          isPartOf: { "@id": `${SITE_URL}/#website` },
          about: { "@id": `${SITE_URL}/#organization` },
        }),
      },
    ];
    return { meta, links, scripts };
  },
});

function Stars({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5 text-[color:var(--gold)]"
      aria-label={`${rating} em 5`}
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
  const { global, tours } = Route.useLoaderData();

  return (
    <SiteLayout>
      <article>
        <header className="page-hero public-page-header reveal">
          <div className="container-x max-w-3xl text-center">
            <Eyebrow flank>Avaliações reais de clientes</Eyebrow>
            <h1 className={sectionTitleClassName("anchor", "loose")}>
              Avaliações da <SectionTitle.Em>YES Experiences Portugal.</SectionTitle.Em>
            </h1>
            {global.total_reviews >= 25 && (
              <p className="page-header-support mt-6 font-serif italic text-[1.1rem] md:text-[1.25rem] leading-[1.55] text-[color:var(--charcoal-soft)]">
                <span className="tabular-nums">{global.total_reviews.toLocaleString("pt-PT")}</span>{" "}
                avaliações
                {global.average_rating && (
                  <>
                    {" "}
                    · <span className="tabular-nums">{global.average_rating.toFixed(1)}</span>★
                  </>
                )}{" "}
                em várias plataformas.
              </p>
            )}
            <p className="page-header-secondary mt-4 font-sans text-[12.5px] text-[color:var(--charcoal-soft)]" data-testid="review-source-context">
              Consulte opiniões selecionadas por experiência. Para as classificações e totais atuais de cada plataforma, visite os perfis originais no{" "}
              <a href={SOCIAL.tripadvisor} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 text-[color:var(--teal)]">Tripadvisor</a>{" "}e no{" "}<a href={SOCIAL.google} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 text-[color:var(--teal)]">Google</a>{" "}, ou a coleção mais abrangente no{" "}
              <a href={SOCIAL.trustindex} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 text-[color:var(--teal)]">Trustindex</a>. As coleções podem incluir as mesmas avaliações.
              {" "}Conheça <Link to="/pt/about" className="underline underline-offset-4 text-[color:var(--teal)]">a nossa equipa local</Link> e a ficha turística no{" "}
              <a href={SOCIAL.visitportugal} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 text-[color:var(--teal)]">VisitPortugal</a>.
            </p>
          </div>
        </header>

        <section className="reveal py-20 md:py-28 bg-[color:var(--ivory)]">
          <div className="container-x max-w-5xl">
            <div className="space-y-16 md:space-y-20">
              {tours.map((b) => {
                const id = b.tour_id;
                return (
                  <article key={id}>
                    <header className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[color:var(--gold-soft)]/40 pb-4">
                      <Link
                        {...(id === "p23-artisan-pottery-cork"
                          ? { to: "/pt/experiences" as const }
                          : { to: "/tours/$tourId" as const, params: { tourId: id } })}
                        className="font-display font-semibold text-[1.4rem] md:text-[1.7rem] leading-[1.25] text-[color:var(--charcoal)] hover:text-[color:var(--teal)] transition-colors"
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
                        <span className="tabular-nums">{b.stats.total_reviews}</span> avaliações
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
                                {r.is_first_party ? "Cliente verificado" : reviewSourceUrl(r.source, r.source_url) ? (
                                  <a href={reviewSourceUrl(r.source, r.source_url)!} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" data-testid="review-source-link">
                                    via {SOURCE_LABEL[r.source]}
                                  </a>
                                ) : `via ${SOURCE_LABEL[r.source]}`}
                              </span>
                            </div>
                            {r.title && (
                              <p className="mt-3 font-display font-semibold text-[15px] text-[color:var(--charcoal)]">
                                {r.title}
                              </p>
                            )}
                            <p className="mt-2 text-[14px] text-[color:var(--charcoal)] leading-[1.75]">
                              {r.body}
                            </p>
                            <p className="mt-3 font-sans text-[12px] text-[color:var(--charcoal-soft)]">
                              {r.reviewer_name ?? "Cliente"}
                              {r.reviewer_country ? ` · ${r.reviewer_country}` : ""}
                            </p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-5 font-sans text-[13px] text-[color:var(--charcoal-soft)]">
                        Os dados agregados acima são verificados a partir da listagem da plataforma.
                        Citações selecionadas aparecerão aqui à medida que os clientes as submetem.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>

            <GuestReviewForm
              locale="pt"
              tours={tours.map((t) => ({ tour_id: t.tour_id, title: t.title }))}
            />

            <aside className="mt-20 pt-12 border-t border-[color:var(--gold-soft)]/40 text-center">

              <CtaButton to="/pt/experiences" variant="primary">
                Ver todas as experiências Signature
              </CtaButton>
            </aside>
          </div>
        </section>
      </article>
    </SiteLayout>
  );
}
