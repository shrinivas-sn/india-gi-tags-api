# Design Spec: India Geographical Indications (GI) Registry API

Date: 2026-11-28
Status: Approved (autonomous pipeline per `api-idea-scout` §4)
Research basis: `DOCS/RESEARCH.md`

## 1. Problem & Goal

Provide a free, keyless, CORS-enabled REST API and interactive developer portal for India's officially registered Geographical Indications (GIs) published by IP India (CGPDTM). Developers building ONDC/ODOP catalogs, agri-export verification, handicraft provenance badges, and regional discovery apps currently must manually scrape a 12-page PDF with mismatched column coordinates.

## 2. Data Model & Ingestion Architecture

- **Upstream source:** `https://ipindia.gov.in/frontend/pdf/gi/registered/State_wise_Registered_GI_of_India.pdf` (verified `684` records as of `2026-11-14`).
- **Ingestion pipeline (`ingest/`):**
  - Downloads PDF via `fetch` with `If-None-Match` / `If-Modified-Since` support and SHA-256 hashing.
  - Runs `pdftotext -raw -enc UTF-8` (Xpdf/Poppler) to preserve row-logical cell sequence across page breaks.
  - Groups continuation lines onto each numbered `Sl.No.` row, parses `app_no`, `app_numbers` (array of individual integer/string tokens for compound entries like `115 & 118`), `name`, `status`, `filing_date` (ISO `YYYY-MM-DD`, plus `filing_dates` array for multi-date filings and `raw_filing_date`), `goods` (normalized to `Agricultural`, `Food Stuff`, `Handicraft`, `Manufactured`, `Natural Goods`, plus `raw_goods`), `states` (normalized Indian State/UT array handling multi-state GIs and PDF typos, plus `raw_state`).
  - Validates record continuity (`1..N` with zero silent drops, valid ISO dates, non-empty names/goods/states) before writing `data/gi/tags.json` and `data/gi/meta.json`.
- **Storage justification:** `684` records serialize to ~180 KB JSON (`<2 ms` load, zero DB dependency, deterministic diffs in Git).

## 3. HTTP API Contract (`/v1`)

All responses follow `CONVENTIONS.md`:
- Success: `{ "success": true, "data": ..., "meta": { ..., "attribution": "...", "source_last_modified": "...", "latest_fetched_at": "..." } }`
- Error: `{ "success": false, "error": { "code": "...", "message": "..." } }`
- Rate limit: `express-rate-limit`, `100` requests / `15` minutes / IP per server instance (`RATE_LIMITED` 429). `app.set('trust proxy', 1)`, `cors({ origin: '*' })`, `app.disable('x-powered-by')`.
- Routes:
  - `GET /`, `GET /health` → API info, coverage, endpoints, attribution, status.
  - `GET /v1/gi` → Filterable list (`q`, `state`, `goods`, `status`, `filed_after`, `filed_before`, `limit` max `100` default `50`, `offset`). Unknown `state` or `goods` or `status` returns `404` listing valid values. Array query params or malformed dates/numbers return `400 INVALID_PARAM`.
  - `GET /v1/gi/:appNo` → Lookup by application number (exact or component of compound `app_no`). Returns `404` if not found.
  - `GET /v1/states` → All 35+ covered States/UTs with `total_count`, `single_state_count`, `shared_count`, and per-goods breakdown.
  - `GET /v1/categories` → 5 normalized goods categories with counts and sample GI names.
  - `GET /v1/meta` → Full provenance, SHA-256, filing date range, and record counts.
- Unknown `/v1/*` routes return JSON `404 NOT_FOUND`; unknown portal HTML routes serve `frontend/dist/404.html` with status `404`.

## 4. Portal & SEO Architecture

- **Pages (`react-router-dom@^6.28.0`):**
  - `/` (`HomePage`): Left-aligned archival header, live searchable GI Ledger explorer (with real state & goods filter chips), category distribution strip, and latest verified attribution.
  - `/playground` (`PlaygroundPage`): Interactive query builder for `/v1/gi`, `/v1/gi/:appNo`, `/v1/states`, `/v1/categories`, `/v1/meta` with `CustomSelect`, `JsonViewer`, `CodeSnippet`.
  - `/docs` (`DocsPage`): Full endpoint documentation, error codes, rate limit, attribution requirements, and copyable cURL/JS/Python snippets matching `api.json`.
  - `/guides` & `/guides/:id` (`GuidesPage`): 3 fact-checked technical guides computed from real `data/gi/tags.json` facts (state & category breakdown, multi-state GI normalization, PDF-to-JSON ingestion provenance).
  - `/status` (`StatusPage`): Live `/health` + `/v1/meta` probe via `StatusBadge`, source PDF SHA-256, `Last-Modified`, and record counts.
  - `404.html` (`NotFoundPage`): Real 404 route (`noindex`, no canonical).
- **SEO & Hosting (`vercel.json`):** `framework: "vite"`, explicit rewrites for `/docs`, `/playground`, `/guides`, `/guides/:id`, `/status`, `/health`, `/v1`, `/v1/(.*)` (zero wildcard page catch-all), `prerender.mjs` generating `dist/**/index.html`, `dist/404.html`, `og-image.png`, `sitemap.xml`, `robots.txt` when `SITE_URL` / `VERCEL_PROJECT_PRODUCTION_URL` is present, and `verify-seo.mjs` passing with 0 errors and 0 warnings.
