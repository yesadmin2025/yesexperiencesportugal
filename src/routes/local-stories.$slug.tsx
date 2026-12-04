import {
  ADDRESS_LINE,
  BUSINESS_NAME,
  EMAIL,
  EMAIL_HREF,
  LICENSE_LABEL,
  PHONE_DISPLAY,
  PHONE_HREF,
  SERVICE_AREAS_LABEL,
} from "@/config/business-nap";
import type React from "react";
import { createFileRoute, Link, notFound, redirect, useRouter } from "@tanstack/react-router";

import { SiteLayout } from "@/components/SiteLayout";
import { SiteBreadcrumbs } from "@/components/SiteBreadcrumbs";
import { CtaButton } from "@/components/ui/CtaButton";
import { useMarketingMotion } from "@/hooks/use-marketing-motion";
import {
  jsonLdScript,
  breadcrumbLd,
  personFounderLd,
  localStoryArticleLd,
  faqPageLd,
  regionDestinationLd,
  LOCAL_GUIDES_AUTHOR,
} from "@/lib/jsonld";
import { PLANNER_REGIONS } from "@/content/portugal-planner-map";
import {
  consolidatedLocalStoryPath,
  consolidatedLocalStoryTarget,
  GUIDE_INLINE_BOOKING,
} from "@/content/local-stories-policy";
import type { LocalStoryArticle } from "@/content/local-stories-articles";
import { localStoryShareImage } from "@/content/local-story-share-images";
import { ResponsiveEditorialImage } from "@/components/ui/ResponsiveEditorialImage";
import troiaRuins from "@/assets/tours/troia-comporta/beach.jpg";
import troiaCoast from "@/assets/tours/troia-comporta/extra.jpg";
import talhaVessels from "@/assets/tours/roman-heritage-alentejo/winery.jpg";
import talhaDay from "@/assets/tours/roman-heritage-alentejo/hero.jpg";
import arrabidaWinery from "@/assets/tours/arrabida-wine-allinclusive/winery.jpg";
import arrabidaView from "@/assets/tours/arrabida-wine-allinclusive/viewpoint.jpg";
import evoraWinery from "@/assets/tours/evora-alentejo/winery.jpg";
import vicentineCover from "@/assets/tours/southwest-vicentine-coast-cover.jpg.asset.json";
import { GuideNextSteps, useGuideLinkTracker } from "@/components/journal/GuideNextSteps";
import { GuideBookingCta } from "@/components/journal/GuideBookingCta";
import { EditorialSources } from "@/components/journal/EditorialSources";
import { DirectAnswer } from "@/components/DirectAnswer";
import { guideRefDataAttrs } from "@/lib/guide-attribution-inline";
import {
  getPublishedJournalPost,
  type PublicJournalPost,
} from "@/lib/journalPublic.functions";

/**
 * Static Local Stories are editorial pages first. Their primary content,
 * metadata and internal links stay in the route bundle; database-only work is
 * loaded only for a slug that is not part of the static editorial catalogue.
 * Database access stays behind a TanStack server function so Supabase does not
 * become part of the browser route just to support the dynamic fallback.
 */

export function renderBodyWithTourLinks(text: string): React.ReactNode[] {
  const re = /\[([^\]]+)\]\((\/[a-z0-9-]+(?:\/[a-z0-9-]+)?)\)/g;
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const href = m[2];
    const tourMatch = href.match(/^\/tours\/([a-z0-9-]+)$/);
    const storyMatch = href.match(/^\/local-stories\/([a-z0-9-]+)$/);
    nodes.push(
      tourMatch ? (
        <Link
          key={`tl-${key++}`}
          to="/tours/$tourId"
          params={{ tourId: tourMatch[1] }}
          className="underline decoration-[color:var(--gold)]/60 underline-offset-4 hover:text-[color:var(--teal)] transition-colors"
        >
          {m[1]}
        </Link>
      ) : storyMatch ? (
        <Link
          key={`tl-${key++}`}
          to="/local-stories/$slug"
          params={{ slug: storyMatch[1] }}
          className="underline decoration-[color:var(--gold)]/60 underline-offset-4 hover:text-[color:var(--teal)] transition-colors"
        >
          {m[1]}
        </Link>
      ) : (
        <a
          key={`tl-${key++}`}
          href={href}
          className="underline decoration-[color:var(--gold)]/60 underline-offset-4 hover:text-[color:var(--teal)] transition-colors"
        >
          {m[1]}
        </a>
      ),
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

const BASE = "https://yesexperiencesportugal.com";

// Owned tour imagery only. A chapter image is editorial context, never a claim
// that the exact stop or supplier is guaranteed on every date.
const CHAPTER_IMAGES: Record<string, Record<number, { src: string; alt: string; height: number }>> = {
  "troia-comporta-guide": {
    1: { src: troiaRuins, alt: "Remains at the Roman ruins of Tróia", height: 1058 },
    3: { src: troiaCoast, alt: "Aerial view of the sand and water around Tróia", height: 1065 },
  },
  "southwest-vicentine-coast-guide": {
    1: { src: vicentineCover.url, alt: "Atlantic coast on the southwest Vicentine route in Portugal", height: 1065 },
  },
  "roman-heritage-alentejo-talha-wines": {
    1: { src: talhaDay, alt: "Guests beside a large clay talha in the Alentejo", height: 1058 },
    3: { src: talhaVessels, alt: "Traditional wine cellar on the Alentejo talha-wine route", height: 1058 },
  },
  "best-wine-tours-from-lisbon": {
    2: { src: arrabidaWinery, alt: "Winery on the Arrábida wine route near Lisbon", height: 1058 },
    5: { src: evoraWinery, alt: "Winery on the Évora and Alentejo private wine route", height: 1058 },
    8: { src: arrabidaView, alt: "Travelers looking over the Arrábida coast from a viewpoint", height: 1066 },
  },
};

function articleImageUrl(article: LocalStoryArticle): string {
  const src = article.heroImage ?? localStoryShareImage(article.signatureSlug);
  return src.startsWith("http") ? src : `${BASE}${src}`;
}

type LoaderData = {
  article: LocalStoryArticle | null;
  dbPost: PublicJournalPost | null;
};

export const Route = createFileRoute("/local-stories/$slug")({
  loader: async ({ params }): Promise<LoaderData> => {
    const { getLocalStoryArticle } = await import("@/content/local-stories-articles");
    const article = getLocalStoryArticle(params.slug);
    if (article) return { article, dbPost: null };

    let post: PublicJournalPost | null = null;
    try {
      post = await getPublishedJournalPost({ data: { slug: params.slug } });
    } catch {
      post = null;
    }
    if (!post) throw notFound();

    return { article: null, dbPost: post };
  },

  head: ({ params, loaderData }) => {
    const article = loaderData?.article;

    if (article) {
      const url = `${BASE}/local-stories/${params.slug}`;
      const imageUrl = articleImageUrl(article);
      return {
        meta: [
          { title: article.title },
          { name: "description", content: article.metaDescription },
          { property: "og:title", content: article.title },
          { property: "og:description", content: article.metaDescription },
          { property: "og:url", content: url },
          { property: "og:type", content: "article" },
          { name: "twitter:card", content: "summary_large_image" },
          ...(imageUrl ? [{ property: "og:image", content: imageUrl }] : []),
          ...(imageUrl ? [{ property: "og:image:alt", content: `${article.h1} — local guide by YES Experiences Portugal` }] : []),
          ...(imageUrl ? [{ name: "twitter:image", content: imageUrl }] : []),
          ...(imageUrl ? [{ name: "twitter:image:alt", content: `${article.h1} — local guide by YES Experiences Portugal` }] : []),
          { property: "article:published_time", content: article.datePublished },
          ...(article.dateModified
            ? [{ property: "article:modified_time", content: article.dateModified }]
            : []),
        ],
        links: [{ rel: "canonical", href: url }],
        scripts: [
          jsonLdScript(
            localStoryArticleLd({
              slug: article.slug,
              headline: article.h1,
              name: article.title,
              description: article.metaDescription,
              datePublished: article.datePublished,
              dateModified: article.dateModified,
              imageUrl,
            }),
          ),
          jsonLdScript(personFounderLd()),
          jsonLdScript(
            breadcrumbLd([
              { name: "Home", path: "/" },
              { name: "Local Stories", path: "/local-stories" },
              { name: article.h1, path: `/local-stories/${article.slug}` },
            ]),
          ),
          ...(article.faq && article.faq.length > 0 ? [jsonLdScript(faqPageLd(article.faq))] : []),
          ...(article.plannerRegionIds && article.plannerRegionIds.length > 0
            ? [
                jsonLdScript(
                  regionDestinationLd({
                    slug: article.slug,
                    name: article.h1,
                    description: article.metaDescription,
                    places: PLANNER_REGIONS.filter((region) =>
                      article.plannerRegionIds!.includes(region.id),
                    ).map((region) => ({ label: region.label, lat: region.lat, lon: region.lon })),
                  }),
                ),
              ]
            : []),
        ],
      };
    }

    const post = (loaderData as { dbPost?: any } | undefined)?.dbPost ?? null;
    if (!post) {
      return {
        meta: [
          { title: "Story not found — YES Experiences Portugal" },
          { name: "robots", content: "noindex, nofollow" },
        ],
      };
    }

    const url = `${BASE}/local-stories/${params.slug}`;
    const description = post.excerpt ?? `A local story from Portugal · ${params.slug}`;
    return {
      meta: [
        { title: post.title },
        { name: "description", content: description },
        { property: "og:title", content: post.title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(post.heroImage?.startsWith("https://") ? [{ name: "twitter:image", content: post.heroImage }] : []),
        ...(post.heroImage ? [{ property: "og:image", content: post.heroImage }] : []),
        ...(post.publishedAt
          ? [{ property: "article:published_time", content: post.publishedAt }]
          : []),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        jsonLdScript(
          localStoryArticleLd({
            slug: post.slug,
            headline: post.title,
            name: post.title,
            description: post.excerpt ?? undefined,
            datePublished: post.publishedAt,
            dateModified: post.publishedAt,
            imageUrl: post.heroImage,
            authorName: post.authorName,
          }),
        ),
        jsonLdScript(
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Local Stories", path: "/local-stories" },
            { name: post.title, path: `/local-stories/${post.slug}` },
          ]),
        ),
      ],
    };
  },

  beforeLoad: ({ params }) => {
    const raw = params.slug ?? "";
    const slug = raw.trim().toLowerCase();
    const placeholders = new Set(["", "slug", "undefined", "null", "example"]);
    const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length >= 2;
    if (placeholders.has(slug) || slug.startsWith("$") || !validSlug) throw notFound();

    // Cluster consolidation: retired guides 301 to whichever URL owns the same
    // search intent — a surviving guide, or the commercial hub page.
    const consolidatedPath = consolidatedLocalStoryPath(slug);
    if (consolidatedPath) {
      throw redirect({ href: consolidatedPath, statusCode: 301 });
    }
    const consolidatedTarget = consolidatedLocalStoryTarget(slug);
    if (consolidatedTarget) {
      throw redirect({
        to: "/local-stories/$slug",
        params: { slug: consolidatedTarget },
        statusCode: 301,
      });
    }
    return undefined as never;
  },

  errorComponent: ErrorView,
  notFoundComponent: NotFoundView,
  component: Page,
});

function Page() {
  useMarketingMotion();
  const loaderData = Route.useLoaderData();
  const article = loaderData.article;

  if (article) return <StaticArticleView article={article} />;

  const post = (loaderData as { dbPost?: any } | undefined)?.dbPost;
  if (!post) throw notFound();
  return <DbPostView post={post} />;
}

function StaticArticleView({ article }: { article: LocalStoryArticle }) {
  const trackGuideLink = useGuideLinkTracker(article.slug);
  const inlineBooking = GUIDE_INLINE_BOOKING[article.slug];

  return (
    <SiteLayout>
      <article className="local-stories-scope">
        <header className="page-hero public-page-header">
          <SiteBreadcrumbs
            containerClassName="container-x max-w-3xl"
            className="bg-transparent pt-0 pb-6"
            crumbs={[
              { name: "Home", path: "/" },
              { name: "Local Stories", path: "/local-stories" },
              { name: article.h1, path: `/local-stories/${article.slug}` },
            ]}
          />
          <div className="container-x max-w-3xl text-center">
            <span className="block font-sans text-[12px] uppercase tracking-[0.28em] text-[color:var(--gold-ink)] mb-5">
              {article.eyebrow}
            </span>
            <h1 className="font-serif font-medium text-[length:var(--editorial-anchor-size)] leading-[var(--editorial-anchor-leading)] tracking-normal text-[color:var(--charcoal)]">
              {article.h1}
            </h1>
            {article.standfirst && (
              <p className="page-header-support mt-6 font-sans text-[16px] md:text-[17px] text-[color:var(--charcoal-soft)] max-w-2xl mx-auto">
                {article.standfirst}
              </p>
            )}
            {article.directAnswer && (
              <div className="mx-auto max-w-2xl">
                <DirectAnswer>{article.directAnswer}</DirectAnswer>
              </div>
            )}
            <div className="mt-6">
              <p className="text-[12px] uppercase tracking-[0.24em] text-[color:var(--charcoal-soft)]">
                By {LOCAL_GUIDES_AUTHOR.replace(/^The /, "the ")}, YES Experiences Portugal
              </p>
              <p className="mt-2 font-sans text-[13px] leading-[1.6] text-[color:var(--charcoal-soft)]">
                A decade designing private days across Portugal.{" "}
                <br />
                Licensed operator {LICENSE_LABEL}.
              </p>
            </div>
          </div>
        </header>

        <section className="py-16 md:py-24 bg-[color:var(--ivory)] reveal">
          <div className="container-x prose-longform">
            <div className="prose-yes">
              {article.sections.map((section, index) => (
                <div key={index} className="mb-12">
                  <h2 className="mb-5 font-serif font-medium text-[length:var(--editorial-heading-size)] leading-[var(--editorial-heading-leading)] text-[color:var(--charcoal)]">
                    {section.heading}
                  </h2>
                  <p className="text-[16px] md:text-[17px] text-[color:var(--charcoal)] leading-[1.85]">
                    {renderBodyWithTourLinks(section.body)}
                  </p>
                  <EditorialSources sources={section.sources} />
                  {CHAPTER_IMAGES[article.slug]?.[index] && (
                    <figure className="mt-8 overflow-hidden rounded-sm">
                      <ResponsiveEditorialImage
                        image={{ ...CHAPTER_IMAGES[article.slug]![index], width: 1600 }}
                        sizes="(min-width: 1024px) 780px, 100vw"
                        pictureClassName="block w-full"
                        className="block w-full h-auto object-cover"
                      />
                    </figure>
                  )}
                  {inlineBooking && index === (inlineBooking.afterSection ?? 0) && (
                    <GuideBookingCta
                      guideSlug={article.slug}
                      tourSlug={inlineBooking.tourSlug}
                      lead={inlineBooking.lead}
                    />
                  )}
                </div>
              ))}
            </div>


            {article.comparison && article.comparison.rows.length > 0 && (
              <section
                aria-label={article.comparison.caption}
                className="mt-4 mb-12 reveal"
                data-testid="local-story-comparison"
              >
                <span className="block font-sans text-[12px] uppercase tracking-[0.28em] text-[color:var(--gold-ink)] mb-5">
                  {article.comparison.caption}
                </span>
                <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
                  <table className="w-full min-w-[520px] border-collapse text-left text-[14px] md:text-[15px]">
                    <thead>
                      <tr>
                        {article.comparison.columns.map((column) => (
                          <th
                            key={column}
                            scope="col"
                            className="border-b border-[color:var(--gold-soft)]/60 py-3 pr-4 font-sans text-[12px] uppercase tracking-[0.14em] text-[color:var(--charcoal-soft)]"
                          >
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {article.comparison.rows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {row.map((cell, cellIndex) => (
                            <td
                              key={cellIndex}
                              className={`border-b border-[color:var(--sand)] py-3 pr-4 align-top leading-[1.6] text-[color:var(--charcoal)] ${cellIndex === 0 ? "font-medium" : ""}`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {article.slug === "best-wine-tours-from-lisbon" && (
              <aside
                aria-labelledby="wine-guide-operator-title"
                className="my-12 border-y border-[color:var(--gold-soft)]/50 py-8 text-center"
                data-testid="wine-guide-operator-details"
              >
                <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.22em] text-[color:var(--gold-ink)]">
                  Licensed local operator
                </span>
                <h2
                  id="wine-guide-operator-title"
                  className="mt-3 font-serif text-[24px] font-medium leading-[1.2] text-[color:var(--charcoal)] md:text-[30px]"
                >
                  {BUSINESS_NAME}
                </h2>
                <p className="mx-auto mt-4 max-w-xl font-sans text-[14px] leading-[1.75] text-[color:var(--charcoal-soft)] md:text-[15px]">
                  {ADDRESS_LINE} · {LICENSE_LABEL}
                  <br />
                  Service areas: {SERVICE_AREAS_LABEL}
                  <br />
                  <a
                    href={PHONE_HREF}
                    className="underline decoration-[color:var(--gold)]/60 underline-offset-4 hover:text-[color:var(--teal)]"
                  >
                    {PHONE_DISPLAY}
                  </a>{" "}
                  ·{" "}
                  <a
                    href={EMAIL_HREF}
                    className="underline decoration-[color:var(--gold)]/60 underline-offset-4 hover:text-[color:var(--teal)]"
                  >
                    {EMAIL}
                  </a>
                </p>
              </aside>
            )}

            {article.faq && article.faq.length > 0 && (
              <section
                aria-label="Frequently asked questions"
                className="mt-16 pt-10 border-t border-[color:var(--gold-soft)]/40 reveal"
              >
                <span className="block text-center font-sans text-[12px] uppercase tracking-[0.28em] text-[color:var(--gold-ink)] mb-8">
                  Frequently asked
                </span>
                <dl className="space-y-8">
                  {article.faq.map((item, index) => (
                    <div key={index}>
                      <dt className="font-display font-semibold text-[1.05rem] md:text-[1.15rem] leading-[1.3] text-[color:var(--charcoal)] mb-3">
                        {item.q}
                      </dt>
                      <dd className="text-[15px] md:text-[16px] text-[color:var(--charcoal)] leading-[1.8]">
                        {item.a}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            <GuideNextSteps article={article} />

            <aside className="mt-16 pt-10 border-t border-[color:var(--gold-soft)]/40 text-center">
              <span className="block font-sans text-[12px] uppercase tracking-[0.28em] text-[color:var(--gold-ink)] mb-4">
                Make it yours
              </span>
              <p className="text-[15px] text-[color:var(--charcoal-soft)] mb-6 max-w-xl mx-auto leading-[1.75]">
                {GUIDE_INLINE_BOOKING[article.slug]
                  ? "Looking for a different pace, starting point or a longer journey? Tell us what you have in mind."
                  : article.ctaLead}
              </p>
              {/*
                Guide → booking links are clean canonical URLs. Attribution is
                persisted at click time (recordGuideLinkClick) — no tracking
                query string, so crawlers never see duplicate URL variants.
              */}
              {article.signatureSlug && !GUIDE_INLINE_BOOKING[article.slug] ? (
                <>
                  {article.ctaLabel === "See all Signature Experiences" ? (
                    <CtaButton
                      to="/experiences"
                      variant="primary"
                      {...guideRefDataAttrs(article.slug, "article_cta")}
                      onClick={trackGuideLink("article_cta", "signature", "/experiences")}
                    >
                      {article.ctaLabel}
                    </CtaButton>
                  ) : (
                    <CtaButton
                      to="/tours/$tourId"
                      params={{ tourId: article.signatureSlug }}
                      variant="primary"
                      {...guideRefDataAttrs(article.slug, "article_cta")}
                      onClick={trackGuideLink("article_cta",
                        "signature",
                        `/tours/${article.signatureSlug}`,
                      )}
                    >
                      {article.ctaLabel}
                    </CtaButton>
                  )}
                  <p className="mt-6 text-[13px] text-[color:var(--charcoal-soft)] leading-[1.7]">
                    Or{" "}
                    <Link
                       to="/contact"
                       {...guideRefDataAttrs(article.slug, "article_contact")}
                       onClick={trackGuideLink("article_contact", "contact", "/contact")}
                      className="underline decoration-[color:var(--gold)]/60 underline-offset-4 hover:text-[color:var(--teal)] transition-colors"
                    >
                       ask us to design something entirely your own
                    </Link>
                    .
                  </p>
                </>
              ) : article.ctaLabel === "Design my journey" ? (
                <>
                  <CtaButton
                    to="/portugal-travel-designer"
                    variant="primary"
                    {...guideRefDataAttrs(article.slug, "article_cta")}
                    onClick={trackGuideLink("article_cta", "other", "/portugal-travel-designer")}
                  >
                    Design my journey
                  </CtaButton>
                  <p className="mt-6 text-[13px] text-[color:var(--charcoal-soft)] leading-[1.7]">
                    Share your dates and pace; a local designer replies personally.
                  </p>
                </>
              ) : (
                <>
                  <CtaButton
                    to="/contact"
                     search={{ type: "other", place: article.h1 }}
                    variant="primary"
                    {...guideRefDataAttrs(article.slug, "article_cta")}
                    onClick={trackGuideLink("article_cta", "contact", "/contact")}
                  >
                     Contact a local designer
                  </CtaButton>
                  <p className="mt-6 text-[13px] text-[color:var(--charcoal-soft)] leading-[1.7]">
                    A local designer reads every request and replies personally, usually within a few hours.
                  </p>
                </>
              )}

              {!GUIDE_INLINE_BOOKING[article.slug] && article.relatedSignatures && article.relatedSignatures.length > 0 && (
                <ul className="mt-10 flex flex-wrap justify-center gap-x-6 gap-y-3 text-[13px] uppercase tracking-[0.2em] text-[color:var(--charcoal-soft)]">
                  {article.relatedSignatures.map((related) => (
                    <li key={related.slug}>
                      <Link
                        to="/tours/$tourId"
                        params={{ tourId: related.slug }}
                        {...guideRefDataAttrs(article.slug, "related_signature")}
                    onClick={trackGuideLink("related_signature",
                          "signature",
                          `/tours/${related.slug}`,
                        )}
                        className="hover:text-[color:var(--teal)] transition-colors"
                      >
                        {related.label} →
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              {article.relatedReads && article.relatedReads.length > 0 && (
                <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-3 text-[13px] tracking-[0.02em] text-[color:var(--charcoal-soft)]">
                  {article.relatedReads.map((related) => (
                    <li key={related.path}>
                      <a
                        href={related.path}
                        {...guideRefDataAttrs(article.slug, "related_read")}
                    onClick={trackGuideLink("related_read", "guide", related.path)}
                        className="underline decoration-[color:var(--gold)]/60 underline-offset-4 hover:text-[color:var(--teal)] transition-colors"
                      >
                        {related.label} →
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </aside>

            <nav className="mt-16 text-center">
              <Link
                to="/local-stories"
                className="inline-flex min-h-[44px] items-center font-sans text-[13px] uppercase tracking-[0.24em] text-[color:var(--charcoal-soft)] hover:text-[color:var(--teal)] transition-colors"
              >
                ← All Local Stories
              </Link>
            </nav>
          </div>
        </section>
      </article>
    </SiteLayout>
  );
}

function DbPostView({ post }: { post: NonNullable<LoaderData["dbPost"]> }) {
  const paragraphs = post.body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <SiteLayout>
      <article>
        <header className="page-hero public-page-header">
          <SiteBreadcrumbs
            containerClassName="container-x max-w-3xl"
            className="bg-transparent pt-0 pb-6"
            crumbs={[
              { name: "Home", path: "/" },
              { name: "Local Stories", path: "/local-stories" },
              { name: post.title, path: `/local-stories/${post.slug}` },
            ]}
          />
          <div className="container-x max-w-3xl text-center">
            {post.region && (
              <span className="block font-sans text-[12px] uppercase tracking-[0.28em] text-[color:var(--gold-ink)] mb-5">
                {post.region}
              </span>
            )}
            <h1 className="font-serif text-[length:var(--editorial-anchor-size)] font-medium leading-[var(--editorial-anchor-leading)] tracking-normal text-[color:var(--charcoal)]">
              {post.title}
            </h1>
            {post.authorName && (
              <p className="mt-6 text-[12px] uppercase tracking-[0.24em] text-[color:var(--charcoal-soft)]">
                By {post.authorName}
              </p>
            )}
          </div>
          {post.heroImage && (
            <div className="container-x max-w-4xl mt-10">
              <div className="aspect-[16/9] overflow-hidden bg-[color:var(--sand)]">
                <img
                  src={post.heroImage}
                  alt={post.heroImageAlt ?? post.title}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          )}
        </header>

        <section className="reveal bg-[color:var(--ivory)] py-16 md:py-24">
          <div className="container-x max-w-2xl">
            {post.excerpt && (
              <p className="font-serif italic text-[1.25rem] md:text-[1.4rem] leading-[1.55] text-[color:var(--charcoal)] mb-10 pb-10 border-b border-[color:var(--gold-soft)]/40">
                {post.excerpt}
              </p>
            )}
            <div className="prose-yes">
              {paragraphs.map((paragraph, index) => (
                <p
                  key={index}
                  className="text-[16px] md:text-[17px] text-[color:var(--charcoal)] leading-[1.85] mb-6"
                >
                  {paragraph}
                </p>
              ))}
            </div>

            {post.signatureSlug && (
              <aside className="mt-16 pt-10 border-t border-[color:var(--gold-soft)]/40 text-center">
                <span className="block font-sans text-[12px] uppercase tracking-[0.28em] text-[color:var(--gold-ink)] mb-4">
                  Travel this story
                </span>
                <p className="text-[15px] text-[color:var(--charcoal-soft)] mb-6">
                  The places in this piece live inside one of our private days.
                </p>
                <CtaButton
                  to="/tours/$tourId"
                  params={{ tourId: post.signatureSlug }}
                  variant="primary"
                >
                  See the Signature
                </CtaButton>
              </aside>
            )}

            <nav className="mt-16 text-center">
              <Link
                to="/local-stories"
                className="inline-flex min-h-[44px] items-center font-sans text-[13px] uppercase tracking-[0.24em] text-[color:var(--charcoal-soft)] hover:text-[color:var(--teal)] transition-colors"
              >
                ← All Local Stories
              </Link>
            </nav>
          </div>
        </section>
      </article>
    </SiteLayout>
  );
}

function NotFoundView() {
  return (
    <SiteLayout>
      <section className="py-32 text-center bg-[color:var(--ivory)] reveal">
        <div className="container-x max-w-xl">
          <h1 className="font-display text-[1.8rem] text-[color:var(--charcoal)] mb-4">
            Story not found
          </h1>
          <p className="text-[color:var(--charcoal-soft)] mb-8">
            This story may have moved or is being written.
          </p>
          <CtaButton to="/local-stories" variant="primary">
            All Local Stories
          </CtaButton>
        </div>
      </section>
    </SiteLayout>
  );
}

function ErrorView({ error: rawError, reset }: { error: unknown; reset: () => void }) {
  const error = (rawError instanceof Error ? rawError : new Error(String(rawError)));
  const router = useRouter();
  return (
    <SiteLayout>
      <section className="py-32 text-center bg-[color:var(--ivory)] reveal">
        <div className="container-x max-w-xl">
          <h1 className="font-display text-[1.6rem] text-[color:var(--charcoal)] mb-4">
            Something went off route
          </h1>
          <p className="text-[color:var(--charcoal-soft)] mb-8">{error.message}</p>
          <button
            onClick={() => {
              reset();
              router.invalidate();
            }}
            className="inline-flex min-h-[44px] items-center font-sans text-[13px] uppercase tracking-[0.24em] text-[color:var(--teal)]"
          >
            Try again
          </button>
        </div>
      </section>
    </SiteLayout>
  );
}
