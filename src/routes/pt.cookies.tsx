import { localeAlternateLinks } from "@/i18n/seo";
import { createFileRoute } from "@tanstack/react-router";

import { SiteLayout } from "@/components/SiteLayout";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SectionTitle } from "@/components/ui/SectionTitle";
import ogImg from "@/assets/hero-coast.jpg";

const TITLE = "Política de cookies — YES Experiences Portugal";
const DESCRIPTION =
  "Saiba como a YES Experiences Portugal utiliza cookies essenciais e analíticos, como gerir as suas preferências e como recusar cookies não essenciais.";
const PAGE_URL = "https://yesexperiencesportugal.com/pt/cookies";
const OG_IMAGE = `https://yesexperiencesportugal.com${ogImg}`;

export const Route = createFileRoute("/pt/cookies")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, follow" },
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "YES Experiences Portugal — Política de cookies" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: OG_IMAGE },
      { property: "og:locale", content: "pt_PT" },
      { property: "og:locale:alternate", content: "en_US" },
      { property: "og:url", content: PAGE_URL },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }, ...localeAlternateLinks("/cookies")],
  }),
  component: PtCookiesPage,
});

function PtCookiesPage() {
  return (
    <SiteLayout>
      <section className="mx-auto max-w-2xl px-6 py-16 md:py-24">
        <Eyebrow>Legal</Eyebrow>
        <SectionTitle as="h1" size="anchor" spacing="loose">Política de cookies</SectionTitle>

        <div className="prose-longform mt-10 space-y-6 text-[15px] leading-relaxed text-[color:var(--charcoal-soft)]">
          <p>
            Utilizamos cookies para que o nosso site funcione corretamente e para compreender, de
            forma agregada, como é utilizado. Os cookies opcionais de publicidade da Google
            permitem medir a publicidade e melhorar a apresentação de anúncios, de acordo com as suas
            preferências de marketing.
          </p>

          <h2 className="mt-10 font-[family-name:var(--font-editorial)] text-xl text-[color:var(--charcoal)]">
            Cookies essenciais
          </h2>
          <p>
            Necessários para o funcionamento do site — sessão, preferências de idioma e moeda,
            proteção contra fraude no processo de reserva. Não podem ser desativados.
          </p>

          <h2 className="mt-8 font-[family-name:var(--font-editorial)] text-xl text-[color:var(--charcoal)]">
            Cookies de análise
          </h2>
          <p>
            Ajudam-nos a medir, de forma anónima, quais as páginas mais úteis e onde melhorar.
            Utilizamos Google Analytics e ferramentas semelhantes, sempre em modo agregado.
          </p>

          <h2 className="mt-8 font-[family-name:var(--font-editorial)] text-xl text-[color:var(--charcoal)]">
            Serviços de terceiros
          </h2>
          <p>
            O Google Ads recebe endereços de páginas sem parâmetros de consulta, informações do
            dispositivo e do navegador, o endereço IP e identificadores de cookies publicitários.
            A etiqueta de publicidade é bloqueada até aceitar a opção de marketing nas regiões em
            que é exigido consentimento ou quando a localização é desconhecida. A recusa explícita
            é respeitada em todas as regiões. Não são enviados dados de contacto das reservas.
            Consulte as{" "}
            <a href="https://business.safety.google/privacy/" className="underline underline-offset-4">
              informações de privacidade da Google
            </a>.
          </p>
          <p>
            Algumas páginas incluem conteúdos de parceiros: processamento de pagamentos (Stripe),
            mapas (Mapbox) e plataformas de avaliações (Tripadvisor e Viator). Estes serviços
            podem utilizar os seus próprios cookies quando os respetivos conteúdos são carregados.
          </p>

          <h2 className="mt-8 font-[family-name:var(--font-editorial)] text-xl text-[color:var(--charcoal)]">
            Como recusar ou apagar
          </h2>
          <p>
            Pode alterar ou retirar a autorização de marketing nas preferências de cookies
            disponíveis no rodapé. O navegador conserva a data e hora, o aviso, a região e o
            histórico das escolhas como prova do consentimento. Também pode bloquear ou apagar
            cookies nas definições do seu navegador. O bloqueio dos cookies estritamente
            necessários pode impedir o funcionamento de algumas partes do site, como a reserva.
          </p>

          <h2 className="mt-8 font-[family-name:var(--font-editorial)] text-xl text-[color:var(--charcoal)]">
            Alterações a esta política
          </h2>
          <p>
            Podemos atualizar esta política pontualmente. A versão mais recente está sempre
            disponível nesta página.
          </p>
        </div>
      </section>
    </SiteLayout>
  );
}
