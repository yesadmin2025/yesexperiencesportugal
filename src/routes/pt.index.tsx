import { localeAlternateLinks } from "@/i18n/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, MapPin } from "lucide-react";

import { SiteLayout } from "@/components/SiteLayout";
import { CtaButton } from "@/components/ui/CtaButton";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { TourImage } from "@/components/tours/TourImage";
import { PriceCurrencyChip } from "@/components/PriceCurrencyChip";
import { PriceEur } from "@/components/ui/PriceEur";
import { signatureTours, publicSignatureTours } from "@/data/signatureTours";
import { useImportedTourImages } from "@/hooks/use-imported-tour-images";
import { itemListLd, jsonLdScript, studioServiceLd } from "@/lib/jsonld";

import { useMarketingMotion } from "@/hooks/use-marketing-motion";
import { signatureDurationLabel } from "@/lib/tourContent";
import { getSignatureCardHighlights, getSignaturePickupLabel } from "@/lib/signatureCardHighlights";
import ogSocialImg from "@/assets/hero-coast.jpg";

/**
 * Portuguese homepage (`/pt`). Editorial European Portuguese, mirroring
 * the completed PT surface: Signature → Studio (EN) → Multi-day paths,
 * featured day experiences, corporate & reviews strips, contact.
 */
const PT_TITLE = "YES Experiences Portugal | Studio e Travel Designer";
const PT_DESCRIPTION =
  "YES Experiences Portugal: experiências Signature, Experience Studio, viagens com Travel Designer, pedidos de casamento, celebrações e eventos para empresas.";

export const Route = createFileRoute("/pt/")({
  head: () => ({
    meta: [
      { title: PT_TITLE },
      { name: "description", content: PT_DESCRIPTION },
      { property: "og:title", content: PT_TITLE },
      { property: "og:description", content: PT_DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: `https://yesexperiencesportugal.com${ogSocialImg}` },
      { name: "twitter:image", content: `https://yesexperiencesportugal.com${ogSocialImg}` },
      { property: "og:locale", content: "pt_PT" },
      { property: "og:locale:alternate", content: "en_US" },
      { property: "og:url", content: "https://yesexperiencesportugal.com/pt" },
    ],
    links: [
      { rel: "canonical", href: "https://yesexperiencesportugal.com/pt" },
      ...localeAlternateLinks("/"),
    ],
    scripts: [
      jsonLdScript(
        itemListLd({
          name: "Experiências Signature — YES Experiences Portugal",
          path: "/pt",
          items: publicSignatureTours.map((t) => ({
            id: t.id,
            name: t.title,
            description: t.blurb,
            image: t.img,
          })),
        }),
      ),
      jsonLdScript(
        studioServiceLd({
          path: "/pt",
          name: "YES Experiences Portugal — experiências e viagens privadas em Portugal",
          description:
            "Experiências Signature, Experience Studio para dias privados, viagens com Travel Designer, pedidos de casamento, celebrações e experiências para empresas e grupos, em Portugal.",
        }),
      ),
    ],
  }),
  component: PtHomePage,
});

// Featured trio for the homepage — same source of truth as EN.
const FEATURED_IDS = ["arrabida-wine-allinclusive", "wild-beaches-picnic", "arrabida-boat"];
const FEATURED = FEATURED_IDS.map((id) => signatureTours.find((t) => t.id === id)).filter(
  (t): t is (typeof signatureTours)[number] => Boolean(t),
);

function PtHomePage() {
  useMarketingMotion();
  const { resolveImg } = useImportedTourImages();

  return (
    <SiteLayout>
      {/* Hero */}
      <section className="page-hero public-page-header text-center reveal">
        <div className="container-x max-w-3xl">
          <Eyebrow flank>Bem-vindo</Eyebrow>
          <SectionTitle as="h1" size="anchor" spacing="normal">
            Portugal privado,{" "}
            <SectionTitle.Em>mostrado como um local mostra a um amigo.</SectionTitle.Em>
          </SectionTitle>
          <p className="page-header-support mt-[var(--editorial-title-copy-gap)] mx-auto max-w-xl text-[length:var(--editorial-body-size)] leading-[1.65] text-[color:var(--charcoal-soft)]">
            A YES Experiences Portugal cria experiências privadas à sua medida: dias Signature,
            um dia desenhado no Experience Studio, viagens completas com Travel Designer,
            pedidos de casamento, celebrações e experiências para empresas e grupos.
            Sempre com anfitriões locais, sem grupos partilhados.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <CtaButton to="/pt/experiences" variant="primary">
              Ver experiências Signature
            </CtaButton>
            <CtaButton to="/pt/day-tours" variant="ghost">
              Experiências de um dia
            </CtaButton>
          </div>
          <p className="mt-5 text-[13px] leading-relaxed text-[color:var(--charcoal-soft)]">
            Conheça também os{" "}
            <Link to="/proposal-in-portugal" className="underline underline-offset-4">
              pedidos de casamento e celebrações
            </Link>{" "}
            (página em inglês) e as{" "}
            <Link to="/pt/corporate" className="underline underline-offset-4">
              experiências corporate e de grupo
            </Link>.
          </p>
        </div>
      </section>

      {/* Positioning — three paths */}
      <section className="bg-[color:var(--sand)]/40 section-y-major">
        <div className="container-x max-w-5xl grid gap-[var(--editorial-copy-gap)] md:grid-cols-3">
          {[
            {
              eyebrow: "Signature",
              title: "Dias assinados",
              body: "Experiências privadas desenhadas pela nossa equipa local, inspiradas na gastronomia, paisagem e tradições de Portugal. Escolha o itinerário original ou personalize alguns detalhes.",
              href: "/pt/experiences",
              cta: "Ver a coleção",
            },
            {
              eyebrow: "Studio",
              title: "Desenhe o seu dia",
              body: "Crie o seu próprio dia privado, escolhendo interesses, companhia e ritmo. Veja o percurso real, o preço em tempo real e reserve diretamente.",
              href: "/studio",
              cta: "Abrir o Studio · em inglês",
              external: true,
            },
            {
              eyebrow: "Roteiros à Medida",
              title: "Jornadas de vários dias",
              body: "Viagens privadas desenhadas por um Travel Designer, com alojamentos selecionados, experiências locais, transfers e aviação privada mediante pedido.",
              href: "/pt/contact",
              cta: "Falar connosco",
            },
          ].map((card) => (
            <article key={card.title} className="flex flex-col">
              <Eyebrow>{card.eyebrow}</Eyebrow>
              <h2 className="mt-[var(--editorial-label-gap)] font-[family-name:var(--font-editorial)] font-medium text-[length:var(--editorial-card-heading-size)] leading-[var(--editorial-card-heading-leading)] text-[color:var(--charcoal)]">
                {card.title}
              </h2>
              <p className="mt-[var(--editorial-title-copy-gap)] text-[length:var(--editorial-body-size)] leading-[1.65] text-[color:var(--charcoal-soft)] flex-1">
                {card.body}
              </p>
              <Link
                to={card.href}
                className="mt-[var(--editorial-copy-gap)] self-start min-h-11 inline-flex items-center text-[length:var(--editorial-action-size)] uppercase tracking-[var(--editorial-action-tracking)] text-[color:var(--teal)] hover:text-[color:var(--charcoal)] transition-colors"
              >
                {card.cta} →
              </Link>
              {card.eyebrow === "Roteiros à Medida" && (
                <Link
                  to="/portugal-travel-designer"
                  className="mt-3 self-start text-[11px] text-[color:var(--teal)] underline underline-offset-4"
                >
                  Conhecer o Travel Designer (página em inglês)
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Featured Signature experiences */}
      <section className="container-x max-w-6xl section-y-major">
        <div className="max-w-2xl mx-auto text-center md:text-left md:mx-0">
          <Eyebrow>Coleção Signature</Eyebrow>
          <SectionTitle spacing="normal">
            Desenhadas por nós. <SectionTitle.Em>Personalizadas por si.</SectionTitle.Em>
          </SectionTitle>
          <p className="mt-[var(--editorial-title-copy-gap)] text-[length:var(--editorial-body-size)] leading-[1.65] text-[color:var(--charcoal-soft)]">
            Descubra experiências privadas desenhadas pela nossa equipa local, em torno dos lugares, pessoas e tradições que melhor conhecemos. Escolha o itinerário original ou personalize alguns detalhes ao seu gosto. As páginas detalhadas estão, para já, em inglês.
          </p>
        </div>

        <div className="mt-8 flex justify-end">
          <PriceCurrencyChip align="end" />
        </div>

        <div className="mt-4 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURED.map((t) => (
            <article key={t.id} className="group flex flex-col text-left">
              <Link
                to="/tours/$tourId"
                params={{ tourId: t.id }}
                className="relative block overflow-hidden rounded-[4px] mb-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--teal)] focus-visible:ring-offset-2"
                aria-label={`Abrir ${t.title}`}
              >
                <TourImage
                  {...resolveImg(t, "lg")}
                  alt={`${t.title} — experiência privada em ${t.region}, Portugal`}
                  ratio="3/2"
                  focal={t.focal ?? "50% 50%"}
                  imgClassName="group-hover:scale-[1.02] transition-transform duration-700"
                />
              </Link>
              <p className="text-[11px] uppercase tracking-[0.12em] font-medium text-[color:var(--teal)]">
                {t.region}
              </p>
              <Link
                to="/tours/$tourId"
                params={{ tourId: t.id }}
                className="serif text-[length:var(--editorial-product-heading-size)] leading-[var(--editorial-card-heading-leading)] mt-2 text-[color:var(--charcoal)] hover:text-[color:var(--teal)] transition-colors"
              >
                {t.title}
              </Link>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs uppercase tracking-[0.2em] text-[color:var(--charcoal-soft)]">
                <span className="flex items-center gap-1.5">
                  <Clock size={12} /> {signatureDurationLabel(t.id, t.durationHours)}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin size={12} /> {t.theme}
                </span>
                <span className="text-[color:var(--teal)]">
                  A partir de <PriceEur amountEur={t.priceFrom} role="from" />
                </span>
              </div>
              {getSignaturePickupLabel(t.id, "pt") && <p data-testid="signature-pickup" className="mt-3 font-sans text-[length:var(--editorial-secondary-size)]">{getSignaturePickupLabel(t.id, "pt")}</p>}
              <ul className="mt-4 space-y-1.5 list-disc pl-5 text-[14px] leading-relaxed text-[color:var(--charcoal-soft)]">{getSignatureCardHighlights(t.id, "pt").map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>
              <div className="mt-auto flex flex-col gap-2 pt-4"><CtaButton to="/tours/$tourId" params={{ tourId: t.id }} variant="primary">Ver datas e reservar</CtaButton><Link to="/tours/$tourId/tailor" params={{ tourId: t.id }} className="min-h-11 inline-flex items-center justify-center underline text-[color:var(--teal)]">Personalizar este dia</Link></div>
            </article>
          ))}
        </div>

        <div className="mt-12 text-center">
          <CtaButton to="/pt/experiences" variant="ghost">
            Ver todas as experiências Signature
          </CtaButton>
        </div>
      </section>

      {/* What to expect */}
      <section className="bg-[color:var(--ivory)] section-y-major">
        <div className="container-x max-w-3xl">
          <Eyebrow>O que esperar</Eyebrow>
          <SectionTitle spacing="normal">
            Experiências privadas, sempre. <SectionTitle.Em>Guias locais, sempre.</SectionTitle.Em>
          </SectionTitle>
          <ul className="mt-8 space-y-5 text-[15px] leading-relaxed text-[color:var(--charcoal-soft)]">
            <li>
              <strong className="font-medium text-[color:var(--charcoal)]">Só o seu grupo.</strong>{" "}
              Nunca partilhamos experiências com desconhecidos.
            </li>
            <li>
              <strong className="font-medium text-[color:var(--charcoal)]">Guias locais.</strong>{" "}
              Portugueses que conhecem os produtores, os cozinheiros e os miradouros que não estão
              nos guias.
            </li>
            <li>
              <strong className="font-medium text-[color:var(--charcoal)]">
                Recolha incluída.
              </strong>{" "}
              De Lisboa, Cascais, Sintra, Sesimbra ou Setúbal, no seu hotel ou no seu alojamento.
            </li>
            <li>
              <strong className="font-medium text-[color:var(--charcoal)]">Sem surpresas.</strong>{" "}
              Preço final claro e política de cancelamento apresentada antes do pagamento.
            </li>
          </ul>
        </div>
      </section>

      {/* Corporate strip */}
      <section className="container-x max-w-5xl section-y-major grid gap-[var(--editorial-copy-gap)] md:grid-cols-2 md:items-center">
        <div>
          <Eyebrow>Grupos & Empresas</Eyebrow>
          <SectionTitle spacing="normal">
            Retiros e team building, <SectionTitle.Em>desenhados por locais.</SectionTitle.Em>
          </SectionTitle>
          <p className="mt-[var(--editorial-title-copy-gap)] text-[length:var(--editorial-body-size)] leading-[1.65] text-[color:var(--charcoal-soft)]">
            Dias corporativos privados, off-sites executivos e hosting de clientes por Portugal —
            transporte, guias e locais coordenados de ponta a ponta, com fatura em nome da empresa.
          </p>
          <div className="mt-[var(--editorial-copy-gap)]">
            <CtaButton to="/pt/corporate" variant="ghost">
              Ver experiências corporativas
            </CtaButton>
          </div>
        </div>
        <div className="md:border-l md:border-[color:var(--gold-soft)]/40 md:pl-8">
          <Eyebrow>Avaliações reais</Eyebrow>
          <SectionTitle spacing="normal">
            O que os clientes <SectionTitle.Em>realmente dizem.</SectionTitle.Em>
          </SectionTitle>
          <p className="mt-[var(--editorial-title-copy-gap)] text-[length:var(--editorial-body-size)] leading-[1.65] text-[color:var(--charcoal-soft)]">
            Centenas de avaliações verificadas no Viator, Tripadvisor, GetYourGuide e submissões
            diretas de clientes.
          </p>
          <div className="mt-[var(--editorial-copy-gap)]">
            <CtaButton to="/pt/reviews" variant="ghost">
              Ler as avaliações
            </CtaButton>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-[color:var(--sand)]/60 section-y-major">
        <div className="container-x max-w-2xl text-center">
          <Eyebrow flank>Comece por aqui</Eyebrow>
          <SectionTitle spacing="normal">
            Vamos desenhar <SectionTitle.Em>o seu Portugal.</SectionTitle.Em>
          </SectionTitle>
          <p className="mt-[var(--editorial-title-copy-gap)] text-[length:var(--editorial-body-size)] leading-[1.65] text-[color:var(--charcoal-soft)]">
            Diga-nos as datas, o grupo e o que gostaria de sentir. Respondemos com uma proposta
            editorial em 24 horas.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <CtaButton to="/pt/contact" variant="primary">
              Falar connosco
            </CtaButton>
            <CtaButton to="/pt/experiences" variant="ghost">
              Ver a coleção
            </CtaButton>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}