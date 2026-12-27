## Arrábida direct website pricing — December 27 (not published)
- [x] Re-read approved direct tiers and unchanged platform tiers; production browser uses the configured Lovable Cloud instance.
- [x] Correct only Arrábida fallback/from-price and SSR price hydration; fallback query refreshes immediately; existing grouping separates 7 and 8.
- [x] Verify SSR/share/schema and mobile/desktop totals 478/1323/1432 without checkout; 200 tests passed, build OK. Pre-existing JSON typing blockers corrected with type-only assertions; operational runtime unchanged.
- [x] Prepare scoped patch; no publication, database write, booking or charge.

# Phase 1 optimization

## Selected security fixes — November 23 (no publication)
- [x] Applied and read back the guide own-profile policy requiring active=true; administrator policy unchanged.
- [x] Drift story generator now enforces the existing server-owned network/daily AI allowance, preserving public composition and deterministic fallback without a new sign-in step.
- [x] All 51 tests passed in seven suites, including actual migration SQL against isolated PostgreSQL permission fixtures; automatic build and 76-route metadata check passed. Only the two selected findings addressed; no publication or real staff-record changes.

## Approved SEO findings — November 23 (no publication)
- [x] Current homepage already has H1 → H2 → H3 hierarchy and visibly named Madeira/Azores controls; both selections verified at 393/1366px, so no homepage changes were needed for the stale finding.
- [x] Clarify the existing Regions introduction, direct answer and search/share description using its seven existing chapters; title, H1, canonical, regional facts, links and booking paths preserved.
- [x] All 41 focused tests passed; metadata check passed for 76 routes, automatic build OK, mobile/desktop screenshots and planning link checked with no page errors or Regions overflow; both findings recorded as fixed awaiting rescan, no publication.

## SEO findings — November 13 (no publication)
- [x] Verify all 105 sitemap pages: HTTP 200 and exactly one non-empty H1; Local Story article, database, not-found and error views are mutually exclusive, not duplicate headings. No heading changes warranted; current finding remains unresolved pending scanner correction.
- [x] Clarify only the approved wine-guide search title and description around Setúbal Peninsula versus Alentejo; existing opening already distinguishes the regions and separates Évora from Vidigueira, so preserve it, H1, links and all tour facts.
- [x] All 40 focused tests passed; rendered title/description match exactly, H1 and self-canonical preserved; automatic build OK. Record the completed snippet correction without publication.

## Approved Proposal snippet and remaining SEO proposals — November 13 (no publication)
- [x] Apply only the exact approved Proposal title/description through existing search/share constants; preserve visible content, canonical, schema and enquiry flow.
- [x] Verify focused service-search tests and rendered Proposal metadata: 21 tests passed, exact title/description and OG, self-canonical and single H1 confirmed; automatic build OK.
- [x] Prepare exact, localized proposals for wine, private tours, Travel Designer and Corporate; implementation awaits owner approval.
- [x] Owner approved the plan: apply only the three proposed paragraphs and contextual links; wine content remains unchanged.
- [x] Validate scoped changes: only the three approved paragraphs changed; 14 focused tests passed, identical rendered head/H1/form counts, nine Chromium layouts at 320/393/1366px without overflow and all three links reached their pages. Corporate contact preselection retained; automatic build OK; no submissions or publication. Wine measurement awaits separately authorized publication and 28 days of observations.

## Approved search snippets and contextual links — November 11 (no publication)
- [x] Apply the owner-approved Regions title/description only, retaining H1, canonical, schema and page content.
- [x] Add one contextual wine-guide link in Coastal Drives and one contextual service link in the proposal-planning guide; retain existing booking actions and other article metadata.
- [x] All 24 focused SEO/link tests passed; automatic build OK. Chromium 393px confirmed approved title/description, one unchanged H1, self-canonical and both new links reaching their intended pages. No publication or ranking-gain claim.

## Regions SEO findings — November 8 (no publication)
- [x] List the two current content findings; clarify the Regions H1 using the existing heading style and shorten the search/share description to factual scope and trip-planning value. Retain the already descriptive search title.
- [x] SSR 200 and one descriptive H1; canonical, robots, hreflang, JSON-LD, seven region chapters, body copy, links and images unchanged. Chromium 320/393/1366 has no horizontal overflow; heading screenshots checked. All 41 focused SEO tests passed; automatic build OK. Record both corrections awaiting scanner verification; no publication.

## Travel Designer enquiry relocation — November 7 (no publication)
- [x] Confirm authorized base e0d0672c1cc61827627fe0ec033b8917eebd6c3b; move only the intact enquiry section after the first introductory chapter
- [x] Preserve a single form, anchor links, submit-time sample attribution and all SEO/content/assets; test requests intercepted, no real leads
- [x] Chromium 320/375/393/768/1366 with cookies open/closed: one form/H1, no overflow, submit target 279×50px unobstructed; all three anchor links work. Two mocked sample-attributed submissions confirmed visible/focused success; zero page errors.
- [x] Local 393px section/form start 7155/7339→1485/1669px; 1366px 7853/8076→1281/1504px. Intro/form retain existing ivory styling; no palette/spacing changes.
- [x] SSR metadata/canonical/hreflang/JSON-LD/H1 and content/link/image/control multisets unchanged (excluding development source-line annotations); 39 focused tests passed, automatic build OK. Existing React act warning only; no physical Safari or full-suite check. Await owner diff review; no publication or promised conversion gain.

## Evidence-led image priority — November 7 (no publication)
- [x] Confirm authorized HEAD f7f07ffc7803a32320369810acec702f3d4fbdd2; measure nine routes at 320/393/1366 without submissions
- [x] Reproduce lazy first-screen LCP photos in Local Stories and Regions; change only their loading/fetch priority, preserving assets, geometry and metadata
- [x] Three-run local LCP medians: Local Stories 612→576ms; Regions 492→560ms (no consistent speed gain established). Image bytes and geometry unchanged.
- [x] 63 page checks: Chromium 320/375/393/768/1366 and WebKit 320/393, with/without cookies; zero overflow, broken completed images or page errors. Deferred offscreen sample thumbnails retained. Keyboard/input focus checked; all browser writes intercepted.
- [x] 104 focused regressions + one lazy-image decode test passed; automatic build OK. Initial broader run passed 90 assertions but reported existing jsdom scrollIntoView absence in enquiry success test; production code not changed for that test limitation.
- Remaining variable local CLS (Regions 320px 0.147→0.131) involves text reflow/floating controls rather than collapsed image frames; no font/motion/consent changes authorized or made. No physical Safari test, real leads, checkout session or production interaction.
- Real visitor samples are insufficient for page ranking; no CrUX data or production speed improvement claim. Protected systems and publication remain out of scope.

## Corporate narrow-button correction — November 7 (no publication)
- [x] Reduce proven four-line primary CTA wrapping at 320px in both Corporate placements; retain copy, destination, typography, materials and floating-control clearance
- [x] Corporate validated at 320/393/768/1366px: four lines reduced to three at 320px, 208×75px touch targets, contact destination intact and wider layouts unchanged. Eight pages checked at 320/393px: no horizontal overflow, failed loaded images, clipped CTA labels or page errors. 253 focused regressions passed; build OK. No publication or physical Safari check.

## Owner-authorized editorial corrections — November 7 (no publication)
- [x] A: compact cookie actions at narrow widths and reserve scroll clearance only while open
- [x] B: localize PT catalogue names and move existing commercial information before teaser/highlights
- [x] C: update indicative USD rate/date only; preserve EUR payment
- [x] D: tighten About mobile chapters and add one early editorial discovery link
- [x] E–F: shorten opening support copy and align isolated contact CTA labels
- [x] Verify 197 focused tests + 517 Studio tests, protected SEO, 32 browser page checks and 20 CTA clicks at 320/393/768/1366; build OK. Full image/CLS pass not established: lazy/offscreen/vendor media and variable preview shifts reported, no speculative changes. No separate lint/typecheck/full-suite or physical Safari check.
- [ ] G: performance optimization blocked on real per-page mobile Web Vitals and sample; no speculative changes

## Minimal measurement correction — November 6 (no publication)
- [x] Correct visit and card CTA route classification without changing storage, consent or booking logic
- [x] Derive historical view categories in memory and retain the existing report shape
- [x] Run 56 focused measurement/checkout regressions and mobile guest-details opening (€366, no overflow); all browser writes blocked, no payment or lead submitted
- Existing admin label “Studio / Tailor” retained because copy/UI edits are outside this package; distinct tailor row uses the current fallback label.
- Publication is explicitly not authorized for this package.

## SEO findings — November 1
- [x] Investigate the persistent /experiences and /day-tours H1 alert: stale agent_content scan (bfffa675 vs 24ad041); live and local raw HTML each contain exactly one H1, and four 393px JavaScript-on/off checks pass with logical heading order, no overflow or page errors; resolve stale finding without changing approved content
- [x] Verify the reported missing H1s on /experiences and /day-tours in the browser; each already renders one H1 with correct heading order, so leave current no-op finding awaiting scanner verification
- [x] Improve the approved Lisbon wine guide title, description and opening using verified regions; retain the URL and booking links
- [x] Run 38 relevant SEO tests, check 76-route metadata and mobile rendering with the guide-to-tour link; record only the completed guide correction, not the unconfirmed current H1 alert

## Mobile conversion verification — November 1
- [x] Verify homepage and Signature guest-details-to-test-payment flow at 393px; €366 retained, no payment submitted
- [x] Preload guest details on valid booking intent and show immediate opening feedback; prices and reservation rules unchanged
- [x] Verify 20 focused regressions, metadata on 76 routes and final mobile payment entry; preview build OK, no browser errors
- [ ] Publish only on explicit request

## WhatsApp assistant and daily summary — October 31
- [ ] Connect existing WhatsApp Business number and verify incoming-message destination (owner deferred connection)
- [x] Prepare lead assistance using authoritative prices, existing experience checkout and human handoff; remains disabled
- [ ] Add call scheduling (blocked: calendar and call availability not supplied)
- [x] Prepare previous-day AI summary; one October 30 test email recorded as sent to owner
- [ ] Schedule 09:00 Europe/Lisbon delivery and event-driven WhatsApp worker (blocked: authorized scheduler dispatch credential setup unavailable)
- [ ] Verify signed WhatsApp callback persistence and actual assistant replies (blocked: WhatsApp not connected); call scheduling awaits owner availability; admin browser check awaits sign-in

## Google Ads tag — October 26
- [x] Verify conversion owner and absence of the requested destination in the published GTM container
- [x] Reuse existing marketing choices, retain notice evidence and disclose Google advertising measurement
- [x] Verify permitted loading, refusal, withdrawal and reload at 393px; 14 focused tests passed, preview build OK and no browser errors; no publication or campaign changes

## Article-to-reservation conversion — October 25 (preview only)
- [x] Refine one contextual recommendation in each priority guide, using existing tours and canonical booking controls
- [x] Clarify direct-booking confidence beside the tour reservation form without changing checkout or policies
- [x] Verify all three article-to-tour-to-reservation journeys at 393px and the recommendation at 1280px; 20 focused tests passed, images rendered, no overflow or runtime errors; no payment initiated
- [ ] Publish only after Nídia explicitly requests it

## Complete public-flow audit implementation — October 19
- [x] Recover all ten audit priorities and prepare a sequenced implementation plan with protected-system boundaries
- [x] Reproduce Studio opening and public hydration warnings with cold loads and restored drafts; repair confirmed causes — mobile refresh and internal navigation regressions passed
- [x] Simplify homepage hero decisions and consolidate repeated explanations/actions without hiding the five services
- [x] Bring Experiences cards earlier; align mobile typography, labels, prices and touch targets
- [x] Keep authoritative reservation context accessible through Signature, /book, Tailor and Studio payment entry; preserve quiet guest details
- [x] Clarify human enquiry paths and review provenance; remove only redundant CTAs and competing decorative motion — four QA enquiries returned success and persistence was confirmed; no invented review sources
- [x] Run mobile, tablet, desktop and reduced-motion checks plus focused regressions; complete a real sandbox payment-entry/retry sweep — four paths reached test payment without charge; eight public routes passed final axe checks; 76-route metadata check passed; preview build OK
- [x] Review every audit item against before/after evidence and report any external blockers — no blocker for preview delivery; no publication or paid confirmation claimed, QA enquiry records retained and disclosed

## Final mobile checkout review and authorized publication — October 18
- [x] Re-run mobile Signature, /book, Tailor and Studio payment-entry and validation/retry checks: final 17/17 mobile checks passed, plus six invalid-request checks; five-person profile passed three repeats and full final sweep
- [x] Fix demonstrated remaining checkout friction: Signature/Book/Tailor corrected fields clear their own warnings and invalid submit focuses the first missing contact field; frozen SEO and pricing/payment rules preserved
- [x] Verify 41 focused regressions, preview build OK, 76-route metadata check and payment-screen screenshots; no payment submitted or paid confirmation claimed
- [x] Publish on Nídia's explicit request and verify live pages: corrected-field repair confirmed on production at 393px with zero overflow; /book, /studio, /experiences and Tailor HTTP 200; current security scan has 12 informational catalogue notes only

## Current mobile checkout friction audit — preview only
- [x] Exercise Signature, /book, Tailor and Studio through real sandbox Stripe at 393px; stop before payment
- [x] Correct demonstrated frontend friction only: clear corrected Studio field errors, limit Signature urgent support to near-term dates, show configured lead time; preserve prices, booking/payment authorities and frozen SEO
- [x] Run 28 focused unit regressions and six mobile checks; inspect Signature/Book/Tailor payment screenshots, build OK; no publication or payment submitted

## SEO findings — October 18
- [x] Verify reported missing H1s: sampled named pages already render one H1; /moments redirects to Proposal. No speculative heading changes; composite scanner finding remains unmodified pending scanner review
- [x] Replace generic homepage search and share descriptions with factual, differentiated copy
- [x] Validate rendered metadata/headings, 40 focused tests and 76-route metadata check; record the two complete corrections without publishing
- [x] Wine-guide snippet opportunity approved: clarify Setúbal Peninsula vs Alentejo in existing title and description; preserve content and URL

## Studio and checkout completion — October 18 (prepare, do not publish)
- [x] Confirm preview error is resolved
- [x] Align composed-day inclusions through reveal, guest recap and frozen purchase payload
- [x] Audit recent funnel exits by device; historical events cannot establish reliable cohort abandonment rates
- [x] Complete date/pickup clarity and quiet WhatsApp day sharing
- [x] Align existing checkout recap and add instant-booking/urgent contact shortcuts
- [x] Exercise nine Studio profiles, Signature, Tailor and /book at 393px through test Stripe; no payment
- [x] Run focused regressions and security scan; prepare publication without deploying
- [ ] Publish this completion only after explicit authorization

## Studio Monday wine mobile verification — October 17
- [x] Exercise a real Monday/wine journey at 393×596: 26 October, two adults, Lisbon → Tróia/Comporta wine day → Stripe test form, HTTP 200, €484 unchanged through summary/payment; no charge
- [x] Correct demonstrated blockers by certifying composed routes before admission, without changing prices or booking rules; focused regressions pass
- [x] Verify mobile screenshots, enabled reserve action and zero horizontal overflow; preview only (no publication requested)

## Corporate, indexing and direct conversion — October 17
- [x] Strengthen Corporate using existing formats and operational proof only
- [x] Inspect Sesimbra, Studio, FAQ and sitemaps in Search Console; indexed, zero sitemap errors; owner-only reindexing steps supplied
- [x] Compare recent live visits and direct bookings; limited visitor history prevents reliable abandonment rates; promote direct booking from the existing request selector
- [x] Verify mobile booking details and corporate enquiry destination; no payments submitted; focused tests passed
- [ ] Publish current Corporate and booking-entry improvements (awaiting explicit publication request)

# Urgent Travel Book restoration — October 7
- [x] Trace original book section: September 25 commit 6467bbd4b converted /multi-day to redirect without transferring sample proof; assets survived
- [x] Restore original 23-page shared preview before existing enquiry bridge; metadata, layout/CTA repairs and checkout unchanged
- [x] Verify 23/23 original live assets, mobile/desktop image loading, browsing/full-size preview, no overflow; 47 targeted tests and build passed
- [ ] Confirm production restoration after requested publication (first post-request check still served previous page)

# Urgent public layout repair — October 7
- [x] Audit CTA destinations across requested pages; exercise Signature/Tailor payment entry, winery controls, enquiry anchor and Studio entry at mobile/desktop
- [x] Fix demonstrated conversion friction only: inline Reserve guidance and mobile payment-header close-button overlap
- [x] Publish conversion fixes and verify production assets: inline guidance and mobile header repair both confirmed; 4,021 tests passed, build OK
- [x] Record audit limitation: Studio entry checked, full Studio journey-to-payment not verified; no Studio changes or payments submitted
- [x] Audit production and shared styles at 375px and desktop
- [x] Repair proven About alignment and shared label-spacing gaps without changing content or SEO
- [x] Run focused regression tests and verify rendered layouts (4,019 tests passed; preview build OK; 375px/1280px layouts checked)
- [x] Check security and request publication (12 informational public-catalogue notes; no security changes)
- [x] Verify repaired production spacing (About alignment marker confirmed live)

# October 5 performance-only cleanup

# October 5 Travel Designer enquiries and publication

- [x] Embed a journey enquiry form using the existing contact/admin/Conversions pipeline
- [x] Add a factual “Best travel designer in Portugal” selection guide using Local Stories
- [x] Verify enquiry persistence/admin counts, guide metadata, and mobile/desktop rendering
- [x] Complete safe performance fixes, check security, and request publication of the updates

- [x] Identify shared loading causes across the 13 requested pages
- [x] Apply only safe centralized media/priority/loading fixes
- [x] Verify focused tests, preview build, and Designer/Studio mobile + desktop
- [x] Report exact changes; keep SEO, appearance, booking logic and intentional noindex unchanged

- [x] Audit trust proof and centralize approved 4.9/5 · 1,000 reviews
- [x] Add quiet USD estimate / EUR checkout clarity
- [x] Strengthen tour detail reassurance and mobile booking CTA (sticky bar already compliant)
- [x] Improve /experiences perceived speed and reliability (already synchronous; no change needed)
- [x] Apply safe media and third-party performance wins (already in place; no risky changes)
- [x] Centralize typed analytics events and wire requested low-risk signals
- [x] Audit and safely fix technical SEO hygiene (no defects found)
- [x] Correct Press Kit link language
- [x] Validate specified EN/PT routes on mobile and desktop

# Conversion refinement pass

- [x] Clarify the homepage hierarchy between three primary and two secondary paths
- [x] Consolidate Signature reassurance into the booking decision area
- [x] Strengthen Studio chapter orientation without changing its flow
- [x] Add a Travel Designer action directly after operational proof
- [x] Validate key conversion routes at mobile and desktop sizes

# Public conversion and search clarity

- [x] Keep the three homepage buying paths dominant and Portugal-wide
- [x] Localize verified experience card copy and link multi-day alternatives
- [x] Surface tour-specific moments in the first screen and keep booking proof factual
- [x] Clarify About and structured organization identity without review schema
- [x] Keep existing booking and Studio flow safeguards unchanged
- [x] Check priority public pages at mobile and desktop widths

# Guide and admin calendar simplification

- [x] Unify guide and admin month controls and date selection
- [x] Add selected-day summaries and clearer status keys
- [x] Simplify both mobile navigation bars
- [x] Add Guide App home-screen installation action
- [x] Validate both calendars at mobile and desktop widths

# Founder-led About page

- [x] Rebuild the existing public About page around the approved founder narrative
- [x] Retain verified trust, legal, SEO, schema, navigation, and contact details
- [x] Reuse founder imagery and approved Studio and Travel Designer actions
- [x] Verify About at 393px and desktop with focused tests and link checks
- [x] Update the legacy About hero-structure check for the approved founder-led opening
- [x] Verify the existing Guide App sign-in, tours, availability, and profile flows
- [ ] Publish the new About page, then request Google to recrawl it (blocked: publication not authorized)

# Guide App v2 (preview only)

- [x] Safe tour brief: guest contact, itinerary, inclusions via guide_my_tours (no finance fields)
- [x] Precise availability: morning/afternoon/custom hours + calendar shortcut
- [x] New-assignment device notifications (foreground) + unread badge
- [x] Verify at 393px, finance-field exclusion, overlap guard, notification flow

- [x] Guide App corrections: snapshot itinerary + source_tour_id fallback, real partial-hour availability, server-side partial-hour assignment check (preview only)
- [x] Fix Guide App Home Screen launch and isolate its manifest/install prompt from the public PWA (must launch /guide)
- [x] Simplify Guide App to three tabs with one My Tours home for Today, Upcoming, and unread alerts
- [x] Validate signed-in My Tours states with safe mock data at 393px, then run focused checks
- [ ] Resubmit /about to Google + private-tour landing pages (needs owner scope decision)
- [ ] Auto-assign a guide after Studio payment (needs owner decision; currently office assigns)
- [ ] Guide self sign-up without saved email (needs owner approval model)

# Admin consolidation (preview only)

- [x] Operations home: Today, Upcoming (14 days), Needs attention
- [x] Vouchers & Payments tabs with one shared matching rule set
- [x] Rows open the single Booking Details page
- [x] Guide app invite sends real email (tested on owner's own guide profile)
- [x] Admin walk at 393px: Operations, Bookings, Vouchers & Payments

# Phase 3 admin simplification (preview only)

- [ ] Operations: clear Today / Upcoming / Needs attention list with optional calendar
- [ ] Bookings: single searchable/filterable list opening one detail page
- [ ] Booking Details: Tour / Guest / Operations / Payment & Vouchers / History
- [ ] Guides: concise directory and individual guide detail
- [ ] More: demote duplicate planning/calendar/technical destinations
- [ ] Verify signed-in mobile and desktop flows, focused tests and preview build

- [ ] Investigate checkout payment-step concern: live Stripe checkout already exists (cs_live_ sessions); verify what guest sees before paying and confirm end-to-end

- [x] Publish checkout inclusions fix + Guide calendar; confirmed live (home + /guide 200, guide.webmanifest 200)

# Local-search copy (preview only)

- [x] Refine homepage metadata and existing editorial sections for private Lisbon tours and Portugal travel designer intent
- [x] Refine the Lisbon wine guide using verified tour facts and add centrally sourced operator details
- [x] Verify focused SEO tests, mobile rendering and metadata

# Conversion surgery (Oct 2026, no publish)

- [ ] Finish the Studio walkthrough and open the Stripe payment screen (blocked: needs owner go-ahead, because it creates a pending booking in the shared database)
- [x] Check visibility of the group-size price note (keep €135)
- [x] Booking action easy to reach on the first phone screen (no stacked bars)
- [x] Reserve with no date → focus date + inline message
- [x] Tailor shown as a quieter secondary action
- [x] Children age info hidden until a child is added (check current state)
- [x] Mobile checkout drawer density
- [x] Plain-English pairing for "Signature" at booking points
- [x] Re-test at mobile + desktop

# Tailor instant pricing (supersedes manual confirmation)

- [ ] Remove Tailor "Request this day" gate and automatic Contact handoff
- [ ] Admin-editable Tailor Price Map (DB) seeded with approved rules only
- [ ] Admin completeness view: Missing price per tour
- [ ] Client + server price from the same map; reject unknown/tampered ids
- [ ] Price details ledger in Tailor; Contact/WhatsApp optional only
- [ ] Tests: client == server == Stripe; listed Tailor scenarios
- [ ] Owner enters missing prices before publish (blocked on Nídia)
- [x] Brand spelling: no 'YES!' anywhere public (owner correction)

# Studio guest details — October 11
- [x] Move closed day summary below client fields and verify name above mobile fixed bar (393×706)
- [x] Keep chosen tour language on checkout return; paid webhook fills bookings.language from purchase snapshot without overwriting ops edits
- [x] Verified actual sandbox Studio snapshot pt and local signed webhook database read-back pt; 36 tests + mobile checkout pass. Admin UI read unavailable without owner session.
- [x] Published on request and verified live build: served Studio chunk summary has no open attribute (closed by default) and sits after the client fields; quiet language marker present
- [ ] Read the stored tour language back in the admin booking view (blocked: needs an owner admin session)

# Audit follow-up — October 12
- [x] Homepage: cached published card copy with short timeout so the first response never waits on the database
- [x] Experiences: card copy loaded before render (no shift after load)
- [x] Studio: visible "About the Studio" answers below the composer for indexing
- [ ] Studio intro drop-off: proposal only, awaiting owner choice

## Studio funnel — October 13
- [x] Studio opens on feeling; date/pickup/party asked just before the reveal
- [x] Payment sweep in test mode (8/9 profiles reach Stripe)
- [x] Backfilled payment status on 17 paid site bookings
- [x] Cheese day: owner chose B — winery (Quinta de Catralvos, blueprint core) is no longer swapped out when the traveller has no wine intent; regression test added
- [x] Sesimbra guide title/description — owner chose option 1, applied
- [x] Publish — completed on owner request

## Service SEO and publication — October 13 evening
- [x] Improve Proposal and Travel Designer titles/descriptions using existing page facts only; preserve content, canonical URLs, schema and booking flows
- [x] Verify rendered metadata (all three pages HTTP 200, one H1, self-canonical) and 35 focused SEO tests; preview build OK; publication requested with the pending About search text
- [ ] FAQ and Studio indexing request — blocked: Google Search Console API cannot request indexing; owner must use URL Inspection
