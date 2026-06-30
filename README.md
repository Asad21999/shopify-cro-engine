# Shopify CRO Opportunity Engine

Production-quality, evidence-based CRO audit platform for Shopify stores.

## What It Does
- Accepts a Shopify store URL and optional competitor URL.
- Crawls sitemap, homepage, collections, product pages, search, cart, navigation, footer, and policy routes.
- Extracts normalized evidence (CTAs, metadata, trust signals, reviews, product JSON pricing/inventory/media, breadcrumbs, schema hints).
- Runs modular CRO analyzers for Homepage, Collections, Product Pages, Cart, and Merchandising.
- Produces prioritized recommendations with impact, confidence, effort, business value, traffic influence, and 0-100 priority score.
- Generates executive summary, quick wins, long-term improvements, strengths/weaknesses, and top-10 experiment briefs.
- Supports competitor gap analysis and export to PDF, Markdown, JSON, CSV.
- Uses a live LLM (when configured) to enhance executive summary and experiment briefs from crawl evidence.

## Tech Stack
- Next.js 15
- TypeScript (strict)
- React + Tailwind CSS
- React Query
- Zustand
- Framer Motion
- Cheerio + optional Playwright fallback

## Run Locally
1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
cp .env.example .env.local
```

3. Start development server:

```bash
npm run dev
```

4. Open:

```text
http://localhost:3000
```

## Build and Lint
```bash
npm run lint
npm run build
```

## Environment Variables
- `PLAYWRIGHT_CHROMIUM_PATH` (optional): absolute path to Chromium executable for JS-render fallback crawling.
- `LLM_PROVIDER` (optional): `gemini` or `openai`.
- `LLM_STRICT` (optional, default: `true`): enforce LLM-calculated recommendations, scores, and chart data.
- `GEMINI_API_KEY` or `GOOGLE_API_KEY` (required for Gemini).
- `GEMINI_MODEL` (optional, default: `gemini-2.0-flash`).
- `GEMINI_MODEL_FALLBACKS` (optional, comma-separated fallback list).
- `GEMINI_BASE_URL` (optional, default: `https://generativelanguage.googleapis.com/v1beta`).
- `OPENAI_API_KEY` (required for OpenAI only when `LLM_PROVIDER=openai`).
- `OPENAI_MODEL` (optional, default: `gpt-4.1-mini`).
- `OPENAI_BASE_URL` (optional, default: `https://api.openai.com/v1`).

## How LLM Is Used
- LLM is invoked server-side after deterministic analysis and scoring.
- It generates recommendations, priority scores, overall score, revenue estimate, summary, experiments, and chart distribution.
- Supports Gemini and OpenAI providers via env configuration.
- Default behavior is Gemini-first; OpenAI is used only if explicitly configured with `LLM_PROVIDER=openai`.
- In strict mode (`LLM_STRICT=true`), request fails when LLM output is missing/invalid.
- If strict mode is disabled, the engine falls back to deterministic generation.
- API response includes `ai.llmEnhanced`, `ai.provider`, `ai.model`, and `ai.reason` diagnostics.

### Gemini 429 Notes
- A `429` from Gemini can indicate either request rate limiting or project quota/billing exhaustion.
- This app now retries across fallback Gemini models (`GEMINI_MODEL_FALLBACKS`) with smaller output token limits.
- If 429 persists across models, verify quota and billing in the exact Google AI Studio project tied to the API key.

## Architecture
See `docs/ARCHITECTURE.md`.

## Key Implementation Notes
- Recommendations are always evidence-backed using extracted crawl signals.
- Non-Shopify stores are rejected with an explicit reason.
- Crawl failures are handled gracefully with partial evidence where possible.
- Business logic is outside components (`src/server`, `src/services`, `src/utils`).

## Known Practical Limitations
- Some storefronts block bot traffic or require authenticated/geographic access.
- Shopify checkout is often non-crawlable without active session state.
- Dynamic client-rendered sections may need Playwright fallback availability.

## Future Improvements
- Accessibility analyzer module.
- SEO analyzer module with richer structured data validation.
- Performance analyzer with Core Web Vitals collection.
- Historical report snapshots and trend comparison.
- In-app AI chat assistant over report artifacts.
# shopify-cro-engine
