/**
 * Wine-cluster consolidation (Sept 2026).
 *
 * The wine guides below all answered the same search intent as
 * `/local-stories/best-wine-tours-from-lisbon`, so Google kept rotating which
 * one it showed and none of them built authority ("best wine tours lisbon"
 * fell from page 1 to position 42). Their unique reading now lives in the hub
 * guide, and each retired slug 301-redirects to its surviving target.
 *
 * Keys are retired slugs; values are the surviving slug that owns the intent.
 * Retired slugs stay out of the sitemap and out of the Local Stories index,
 * and must never be used as an internal link target.
 */
export const CONSOLIDATED_LOCAL_STORY_SLUGS: Readonly<Record<string, string>> = {
  "wine-tours-lisbon": "best-wine-tours-from-lisbon",
  "portugal-wine-tours": "best-wine-tours-from-lisbon",
  "private-wine-tour-lisbon": "best-wine-tours-from-lisbon",
  "best-wine-regions-near-lisbon": "best-wine-tours-from-lisbon",
  "best-wine-tasting-near-lisbon": "best-wine-tours-from-lisbon",
  "is-a-wine-tour-from-lisbon-worth-it": "best-wine-tours-from-lisbon",
  "arrabida-vs-alentejo": "best-wine-tours-from-lisbon",
  "arrabida-wine-tour": "arrabida-wine-tour-from-lisbon",
  "evora-alentejo-wine-tour": "alentejo-wine-tour-from-lisbon",
  "evora-private-tour-from-lisbon": "alentejo-wine-tour-from-lisbon",
} as const;

/** Surviving slug for a retired one, or undefined when the slug still publishes. */
export function consolidatedLocalStoryTarget(slug: string): string | undefined {
  return CONSOLIDATED_LOCAL_STORY_SLUGS[slug];
}

/**
 * Day-trip / private-tour cluster consolidation (US market pass).
 *
 * These guides answered the same US search intent as the commercial hub pages
 * that hold live prices, the comparison table and instant booking
 * (`/day-trips-from-lisbon`, `/lisbon-private-tours`), so the hub owns the
 * intent and each retired guide 301-redirects to it.
 *
 * Keys are retired slugs; values are absolute site paths.
 */
export const CONSOLIDATED_LOCAL_STORY_PATHS: Readonly<Record<string, string>> = {
  "best-day-trips-from-lisbon": "/day-trips-from-lisbon",
  "lisbon-day-trips-by-drive-time": "/day-trips-from-lisbon",
  "must-visit-places-near-lisbon": "/day-trips-from-lisbon",
  "private-tours-from-lisbon": "/lisbon-private-tours",
  "best-private-day-tours-from-lisbon": "/lisbon-private-tours",
  // Duplicated the established /how-many-days-in-portugal planning page.
  "how-many-days-in-portugal": "/how-many-days-in-portugal",
} as const;

/** Surviving site path for a retired guide, or undefined when it still publishes. */
export function consolidatedLocalStoryPath(slug: string): string | undefined {
  return CONSOLIDATED_LOCAL_STORY_PATHS[slug];
}

/** True when the slug was retired into another guide or into a hub page. */
export function isRetiredLocalStorySlug(slug: string): boolean {
  return slug in CONSOLIDATED_LOCAL_STORY_SLUGS || slug in CONSOLIDATED_LOCAL_STORY_PATHS;
}

/**
 * Inline booking cards — day-trip guides where the reader arrives with clear
 * booking intent (Arrábida, Sesimbra). The card is rendered high in the
 * article by `GuideBookingCta`, which reads every fact (title, duration,
 * from-price) from `signatureTours`. Only the editorial lead lives here.
 */
export const GUIDE_INLINE_BOOKING: Readonly<
  Record<string, { tourSlug: string; lead: string; afterSection?: number }>
> = {
  "arrabida-day-trip-from-lisbon": {
    tourSlug: "arrabida-wine-allinclusive",
    lead: "The Arrábida day we run ourselves: family cellars, a long Azeitão lunch and the coast road home, private to your party and confirmed instantly.",
  },
  "arrabida-wine-tour": {
    tourSlug: "arrabida-wine-allinclusive",
    lead: "Everything on this page, run as one private day from your Lisbon door — cellars, tastings and lunch already arranged.",
  },
  "arrabida-wine-tour-from-lisbon": {
    tourSlug: "arrabida-wine-allinclusive",
    lead: "Skip the driving and the guesswork: the same route, hosted door to door and confirmed the moment you book.",
  },
  "arrabida-wine-tour-what-to-expect": {
    tourSlug: "arrabida-wine-allinclusive",
    lead: "This is the day described above, exactly as we run it — private, unhurried, and bookable now.",
  },
  "best-wine-tours-from-lisbon": {
    tourSlug: "arrabida-wine-allinclusive",
    lead: "Prefer to leave the driving and arrangements to a local? Explore the private Arrábida wine day, with tastings, lunch and hotel pickup included.",
    afterSection: 2,
  },
  "what-to-do-in-sesimbra": {
    tourSlug: "wild-beaches-picnic",
    lead: "The coastal version of this guide: Arrábida viewpoints, a quiet cove and a picnic by the sea, with pickup in Lisbon.",
    afterSection: 1,
  },
  "fatima-day-trip-from-lisbon": {
    tourSlug: "fatima-nazare-obidos",
    lead: "The loop described above, run as one private day: Fátima sanctuary, Nazaré's cliffs and Óbidos, with pickup included; lunch is at your own expense.",
  },
  "azulejo-tile-painting-workshop-lisbon": {
    tourSlug: "tiles-workshop",
    lead: "The craft day itself: the tile atelier, a Setúbal winery tasting and Sesimbra by the sea, private to your party.",
  },
  "tomar-coimbra-day-trip-from-lisbon": {
    tourSlug: "tomar-coimbra",
    lead: "The day above, run privately from your Lisbon door: the Templar convent, Coimbra University and entrances included; lunch is at your own expense.",
  },
  "arrabida-boat-tour-from-lisbon": {
    tourSlug: "arrabida-boat",
    lead: "The coastal day with the boat ride included — hidden coves, Sesimbra at golden hour and pickup on both sides of the Tagus.",
  },
  "setubal-wine-guide": {
    tourSlug: "arrabida-wine-allinclusive",
    lead: "The Setúbal wine day we run ourselves: family cellars, Azeitão lunch and the Arrábida coast, private from your Lisbon door and confirmed instantly.",
  },
  "arrabida-vs-sintra": {
    tourSlug: "arrabida-wine-allinclusive",
    lead: "If Arrábida wins for you: cellars, a long lunch and the coast road, private to your party with hotel pickup.",
  },
  "portugal-coastal-drives-from-lisbon": {
    tourSlug: "wild-beaches-picnic",
    lead: "Prefer the coast without the wheel? Arrábida viewpoints, a quiet cove and a picnic by the sea, private from your Lisbon door.",
    afterSection: 1,
  },
} as const;
