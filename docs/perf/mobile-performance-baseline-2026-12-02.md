# Mobile performance baseline — 2026-12-02

Baseline commit: `70c2fa2c009c2f743afbb0b99747581f7db6675b`. [Lighthouse CI](https://github.com/yesadmin2025/yesexperiencesportugal/actions/runs/46917985507). Lab measurements under mobile throttling, not field Core Web Vitals. A green run does not mean all warning thresholds pass.

- Homepage LCP 8.08 s; main-thread work 8.16 s. [Report](https://storage.googleapis.com/lighthouse-infrastructure.appspot.com/reports/1796226587722-81686.report.html). Two below-fold Signature covers (330 KB, 238 KB) were eager; their top was about 1276px. Estimated image savings 407 KiB, unused JS 303 KiB; not realized savings.
- Experiences LCP 7.51 s; performance 73, accessibility 100. [Report](https://storage.googleapis.com/lighthouse-infrastructure.appspot.com/reports/1796226589633-12493.report.html). Original JPEGs were transferred before responsive WebP became available. First Arrabida image is the observed LCP node. Do not remove the hydration guard until generated server and client asset URLs have been proven to match.
- Both reports show the main index JS resource (~1.54 MB uncompressed), GTM and gtag. Identify import ownership and production consent behavior before changing any analytics. The HEIC converter is already dynamically imported by the admin photo route; chunk existence is not evidence of public loading.

## Scope of this PR
Change only homepage Signature cover loading hints; preserve hero poster priority and all content, image sources, geometry, animation, pricing, booking, SEO and brand. Extend existing layout/CLS test; no thresholds relaxed. Native lazy-loading can still fetch nearby images before scroll, so savings are not guaranteed.

## Release evidence required
Compare like-for-like Lighthouse reports on exact candidate commit; inspect mobile and desktop hero-to-Signatures screenshots and photo decoding. Verify unchanged hero, links, layout and booking gates. Keep production unchanged until reviewed and authorized. Treat Vercel preview failures separately from Lovable's published site; diagnose logs before attributing cause. No additional Lovable AI credits.

## Follow-on investigation (not implemented)
Prefer stable responsive URLs visible in first HTML; verify every generated variant responds with image bytes and no hydration mismatch, and test fallback on failed derivatives. Consider a stable public manifest for just the approved card assets rather than enumerating every gallery file eagerly. Measure the main JS dependency graph and route-specific imports. Keep original images and brand fidelity. No promise of SEO or sales uplift.
