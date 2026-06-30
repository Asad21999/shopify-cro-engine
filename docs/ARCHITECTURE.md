# Shopify CRO Opportunity Engine - Architecture

## Stack
- Next.js 15 (App Router, Node runtime)
- TypeScript (strict mode)
- Tailwind CSS
- React Query
- Zustand
- Framer Motion
- Cheerio + optional Playwright fallback

## Layers
- src/components: Presentational and reusable UI components only.
- src/features: Feature-facing hooks, client API integration, and UI state stores.
- src/lib: Shared framework-agnostic helpers.
- src/services: App-level utility services for derived metrics.
- src/server: Crawler, analyzer modules, scoring engine, and competitor comparison.
- src/utils: Generic text, score, and export utilities.
- src/types: Shared domain models for crawl snapshots, recommendations, reports.
- src/api: Client-side HTTP helper abstraction.

## Main Flow
1. User submits store URL (+ optional competitor URL) on landing page.
2. Client sends POST /api/analyze with normalized URLs.
3. API route invokes server audit engine.
4. Crawler discovers pages via robots/sitemaps, crawls key routes, extracts evidence with Cheerio.
5. Shopify product JSON endpoints are queried from discovered PDP URLs.
6. Modular analyzers generate evidence-backed recommendations.
7. Priority model computes 0-100 score using impact, confidence, effort, business value, traffic influence.
8. Summary and experiment generator create executive and test artifacts.
9. Optional competitor crawl generates gap analysis.
10. Report is returned to client, rendered in tabbed dashboard, and exportable as PDF/Markdown/JSON/CSV.

## Error Handling
- Invalid URL: schema validation and clear message.
- Non-Shopify detection: fails with evidence-based reason.
- Timeout/network failures: captured in crawl errors and partial data approach.
- Missing pages or blocked crawl paths: gracefully continue with available evidence.

## Caching and Performance
- Fetch requests include Next revalidate hints.
- API response sends cache-control for short-term reuse.
- Crawl concurrency is bounded using p-limit.

## Extensibility
- New analyzers can be added in src/server/analyzers and merged in audit-engine.
- New export formats can be added in src/utils/export.
- Additional diagnostics (accessibility, SEO, performance) can be introduced as separate analyzer modules.
