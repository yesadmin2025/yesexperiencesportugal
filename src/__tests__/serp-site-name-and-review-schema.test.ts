/**
 * SERP appearance lock — site name, brand-critical snippets and
 * policy-compliant review structured data.
 *
 * Google forbids using review markup built from ratings/reviews collected on
 * other websites (Viator/Tripadvisor/GetYourGuide/Google). Those stay visible
 * as attributed social proof; only first-party reviews may feed schema.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { organizationLd, websiteLd, tourProductLd } from "@/lib/jsonld";
import { withFirstPartyReviews } from "@/lib/first-party-review-schema";

const read = (p: string) => readFileSync(p, "utf8");

describe("WebSite / site-name signals", () => {
  it("WebSite node carries the exact brand name, alternates and canonical url", () => {
    const ld = websiteLd() as unknown as Record<string, unknown>;
    expect(ld["@type"]).toBe("WebSite");
    expect(ld.name).toBe("YES Experiences Portugal");
    expect(ld.alternateName).toEqual(["YES Experiences", "YESExperiences", "YESExperiences Portugal", "Yes Experiences Portugal"]);
    expect(ld.url).toBe("https://yesexperiencesportugal.com/");
    expect(ld.publisher).toEqual({ "@id": "https://yesexperiencesportugal.com/#organization" });
  });

  it("Organization keeps the exact brand name and brand-consistent alternates", () => {
    const ld = organizationLd() as unknown as Record<string, unknown>;
    expect(ld.name).toBe("YES Experiences Portugal");
    expect(ld.alternateName).toEqual(["YES Experiences", "YESExperiences", "YESExperiences Portugal", "Yes Experiences Portugal"]);
    expect(ld.logo).toMatchObject({
      "@type": "ImageObject",
      url: "https://yesexperiencesportugal.com/icon-192.png",
      width: 192,
      height: 192,
    });
  });

  it("Organization carries no self-serving rating or review markup", () => {
    const ld = organizationLd() as unknown as Record<string, unknown>;
    expect(ld.aggregateRating).toBeUndefined();
    expect(ld.review).toBeUndefined();
    expect(ld.reviews).toBeUndefined();
  });

  it("root og:site_name uses the exact brand casing", () => {
    const root = read("src/routes/__root.tsx");
    expect(root).toContain('{ property: "og:site_name", content: "YES Experiences Portugal" }');
    expect(root).not.toContain('content: "YES experiences Portugal"');
  });

  it("only one WebSite node is emitted sitewide", () => {
    const jsonld = read("src/lib/jsonld.ts");
    expect(jsonld.match(/"@type": "WebSite"/g)?.length ?? 0).toBe(1);
  });

  it("header and footer brand links use the exact brand string", () => {
    for (const p of ["src/components/Navbar.tsx", "src/components/Footer.tsx"]) {
      expect(read(p)).toContain('aria-label="YES Experiences Portugal — Home"');
    }
    expect(read("src/components/Logo.tsx")).toContain('alt = "YES Experiences Portugal"');
  });

  it("uses the canonical five-service names in sitewide footer navigation", () => {
    const footer = read("src/components/Footer.tsx");
    for (const label of [
      "Signature Experiences",
      "YES Experience Studio",
      "Portugal Travel Designer",
      "Proposals & Celebrations",
      "Corporate & Groups",
      "About YES Experiences Portugal",
    ]) {
      expect(footer).toContain(`label: "${label}"`);
    }
  });

  it("renders crawlable mobile navigation links before any menu interaction", () => {
    const navbar = read("src/components/Navbar.tsx");
    expect(navbar).not.toContain("{open && (");
    expect(navbar).toContain('id="mobile-nav"');
    expect(navbar).toContain('aria-hidden={!open}');
    expect(navbar).toContain('inert={!open}');
    for (const route of ["/experiences", "/portugal-travel-designer", "/studio", "/corporate"]) {
      expect(navbar).toContain(`"${route}"`);
    }
  });
});

describe("commercial SEO crawl paths", () => {
  it("links from the homepage to both indexed, booking-focused Lisbon hubs", () => {
    const home = read("src/routes/index.tsx");
    const wine = read("src/routes/lisbon-wine-tours.tsx");
    const tours = read("src/routes/lisbon-private-tours.tsx");
    expect(home).toContain('to="/lisbon-wine-tours"');
    expect(home).toContain('to="/lisbon-private-tours"');
    expect(home).toContain('aria-label="Private tours from Lisbon"');
    expect(wine).toContain('const TITLE = "Lisbon Wine Tours | Private Arrábida & Alentejo Days | YES"');
    expect(tours).toContain('const TITLE = "Private Day Tours From Lisbon');
  });
});

describe("brand-critical SERP snippets", () => {
  it("homepage title and description are locked", () => {
    const home = read("src/routes/index.tsx");
    expect(home).toContain(
      '"YES Experiences Portugal | Private Tours & Travel Designer"',
    );
    expect(home).toContain(
      "Private tours in Portugal, Signature Experiences, YES Experience Studio, Travel Designer journeys, Proposals & Celebrations, and Corporate & Groups.",
    );
  });

  it("Signature Experiences is distinct from the Lisbon day-trip search landing", () => {
    const signature = read("src/routes/experiences.tsx");
    const dayTrips = read("src/routes/day-trips-from-lisbon.tsx");
    expect(signature).toContain(
      "Signature Experiences in Portugal | YES Experiences Portugal",
    );
    expect(signature).not.toContain("Private Day Trips from Lisbon | YES Experiences Portugal");
    expect(dayTrips).toContain('const TITLE = "Best Day Trips from Lisbon (2026) — Compared by Locals"');
    expect(dayTrips).not.toContain('const TITLE = "Private Day Tours From Lisbon');
  });

  it("contact title and description are locked", () => {
    const contact = read("src/routes/contact.tsx");
    expect(contact).toContain("Contact YES Experiences Portugal | Tours & Travel Design");
    expect(contact).toContain(
      "Contact YES Experiences Portugal for private tours, tailor-made journeys, proposals and corporate experiences. WhatsApp, email or a short call.",
    );
  });

  it("homepage and wine results describe their real preview photography", () => {
    const home = read("src/routes/index.tsx");
    const tour = read("src/routes/tours.$tourId.tsx");
    const guide = read("src/routes/local-stories.$slug.tsx");
    const hub = read("src/routes/lisbon-wine-tours.tsx");
    for (const source of [home, tour, guide]) {
      expect(source).toContain("og:image:alt");
      expect(source).toContain("twitter:image:alt");
    }
    expect(hub).toContain("arrabidaWineImage");
  });

  it("wine guide title/description are locked and never describe YES as small-group", async () => {
    const { LOCAL_STORIES_ARTICLES } = await import("@/content/local-stories-articles");
    const article = (
      LOCAL_STORIES_ARTICLES as Array<{
        slug: string;
        title: string;
        metaDescription: string;
        standfirst: string;
      }>
    ).find((a) => a.slug === "best-wine-tours-from-lisbon");
    expect(article).toBeTruthy();
    expect(article!.title).toBe("Best Wine Tours from Lisbon: Arrábida or Alentejo? | YES");
    expect(article!.metaDescription).toBe(
      "Compare Arrábida, Azeitão and Alentejo wine tours from Lisbon: driving time, wineries, food, hotel pickup and links to live tour dates and prices.",
    );
    for (const text of [article!.title, article!.metaDescription, article!.standfirst]) {
      expect(text.toLowerCase()).not.toMatch(/small[- ]group/);
    }
  });
});

describe("brand identity and structured homepage FAQ parity", () => {
  it("keeps private-tour search intent and the brand's Experience Studio and Travel Designer in metadata", () => {
    const home = read("src/routes/index.tsx");
    const about = read("src/routes/about.tsx");
    expect(home).toContain("YES Experiences Portugal | Private Tours & Travel Designer");
    expect(home).toContain("YES Experience Studio");
    // Homepage metadata names the three primary ways to buy; secondary paths stay on-page.
    for (const service of ["Signature", "Experience Studio", "Travel Designer"]) {
      expect(home).toContain(service);
    }
    const visiblePaths = home + read("src/components/home/RecentJourney.tsx") + read("src/components/Footer.tsx");
    for (const service of ["Studio", "Signature", "Travel Designer", "Proposals &", "Corporate &"]) {
      expect(visiblePaths).toContain(service);
    }
    const ptHomeDescription = read("src/routes/pt.index.tsx");
    for (const service of ["Signature", "Experience Studio", "Travel Designer", "pedidos de casamento", "celebrações", "empresas"]) {
      expect(ptHomeDescription).toContain(service);
    }
    expect(about).toContain("About YES Experiences Portugal | Travel Design & Studio");
    expect(about).toContain("founder-led travel design brand");
    const ptHome = read("src/routes/pt.index.tsx");
    const ptAbout = read("src/routes/pt.about.tsx");
    expect(ptHome).toContain("YES Experiences Portugal | Studio e Travel Designer");
    expect(ptHome).not.toContain("Reservar Tour Privado");
    expect(ptAbout).toContain("Sobre a YES Experiences Portugal | Studio e Travel Designer");
    expect(ptAbout).toContain("marca portuguesa de design de experiências e viagens");
  });

  it("homepage FAQ structured questions match those presented to visitors", async () => {
    const { HOMEPAGE_FAQ } = await import("@/content/faq-data");
    const visible = read("src/components/FAQ.tsx");
    const visibleQuestions = [...visible.matchAll(/q:\s*"([^"]+)"/g)].map((match) => match[1]);
    expect(HOMEPAGE_FAQ.map((faq) => faq.q)).toEqual(visibleQuestions);
    expect(HOMEPAGE_FAQ.map((faq) => faq.q)).not.toContain("What is YES Experiences Portugal best known for?");
    expect(visible).toContain("Travel Designer");
    expect(visible).toContain("Studio");
  });
});

describe("review structured data is first-party only", () => {
  it("the external-platform schema helper is retired", () => {
    expect(existsSync("src/lib/aggregate-review-schema.ts")).toBe(false);
    const route = read("src/routes/tours.$tourId.tsx");
    expect(route).not.toContain("withAggregateAndReviews");
    expect(route).toContain("getFirstPartyReviewBundle");
    expect(route).toContain("withFirstPartyReviews(product, loaderData?.firstPartyReviews)");
  });

  it("tourProductLd emits no aggregateRating of its own", () => {
    const ld = tourProductLd({
      id: "arrabida-wine-allinclusive",
      title: "Arrábida Wine",
      blurb: "A private wine day.",
      img: "/img.jpg",
      priceFrom: 100,
    }) as unknown as Record<string, unknown>;
    expect(ld.aggregateRating).toBeUndefined();
    expect(ld.review).toBeUndefined();
  });

  it("tour offers are experience-truthful: named Brand, no shipping, real cancellation policy", () => {
    const ld = tourProductLd({
      id: "arrabida-wine-allinclusive",
      title: "Arrábida Wine",
      blurb: "A private wine day.",
      img: "/img.jpg",
      priceFrom: 100,
    }) as unknown as Record<string, unknown>;
    expect(ld.brand).toEqual({ "@type": "Brand", name: "YES Experiences Portugal" });
    const offers = ld.offers as Record<string, unknown>;
    expect(offers.doesNotShip).toBe(true);
    expect(offers).not.toHaveProperty("shippingDetails");
    expect(offers.hasMerchantReturnPolicy).toMatchObject({
      "@type": "MerchantReturnPolicy",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 1,
      returnMethod: "https://schema.org/ReturnByMail",
      returnFees: "https://schema.org/FreeReturn",
      refundType: "https://schema.org/FullRefund",
    });
  });

  it("no Viator meta rating/reviewCount is passed into tour Product schema", () => {
    const route = read("src/routes/tours.$tourId.tsx");
    expect(route).not.toMatch(/rating:\s*getViatorMeta/);
    expect(route).not.toMatch(/reviewCount:\s*getViatorMeta/);
  });

  it("connects the verified first-party bundle to each Signature Product", () => {
    const route = read("src/routes/tours.$tourId.tsx");
    expect(route).toContain('import { withFirstPartyReviews } from "@/lib/first-party-review-schema"');
    expect(route).toContain("const product = tourProductLd({");
    expect(route).toContain("withFirstPartyReviews(product, loaderData?.firstPartyReviews)");
  });

  it("omits rating and review when no first-party data exists", () => {
    const base = { "@id": "https://yesexperiencesportugal.com/tours/x#product" };
    expect(withFirstPartyReviews(base, null)).toEqual(base);
    expect(
      withFirstPartyReviews(base, { count: 0, average: null, reviews: [] }),
    ).toEqual(base);
  });

  it("emits first-party aggregateRating and Review nodes when data exists", () => {
    const out = withFirstPartyReviews(
      { "@id": "https://yesexperiencesportugal.com/tours/x#product" },
      {
        count: 2,
        average: 5,
        reviews: [
          {
            rating: 5,
            title: "Perfect day",
            body: "Exactly the day we hoped for.",
            reviewer_name: "Anna",
            published_at: "2026-05-04T10:00:00Z",
          },
        ],
      },
    ) as Record<string, unknown>;
    expect(out.aggregateRating).toMatchObject({ ratingValue: 5, reviewCount: 2 });
    const reviews = out.review as Array<Record<string, unknown>>;
    expect(reviews).toHaveLength(1);
    expect(reviews[0]!.publisher).toEqual({
      "@id": "https://yesexperiencesportugal.com/#organization",
    });
    expect(reviews[0]!.datePublished).toBe("2026-05-04");
    // Google warning: a Review nested inside its Product must NOT repeat
    // itemReviewed (directional conflict). Standalone Review nodes keep it.
    expect(reviews[0]).not.toHaveProperty("itemReviewed");
  });

  it("first-party rows used in schema are rendered in the visible review list", () => {
    const tr = read("src/components/TourReviews.tsx");
    expect(tr).toContain("initialFirstParty");
    expect(tr).toContain("...ssrFirstParty");
    const route = read("src/routes/tours.$tourId.tsx");
    expect(route).toContain("initialFirstParty={firstPartyReviews}");
  });

  it("the first-party bundle query filters to published first-party rows", () => {
    const fns = read("src/lib/reviews.functions.ts");
    expect(fns).toContain("getFirstPartyReviewBundle");
    expect(fns).toContain('.eq("is_first_party", true)');
  });
});
