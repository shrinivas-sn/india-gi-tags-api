# Decisions Log

Decisions for `india-gi-tags-api`. Written before the code that follows them.

## 2026-11-28 — Scaffold & Hub Conventions

- **Project location:** `E:\OSC\api-projects\projects\india-gi-tags-api\` (slug `india-gi-tags`), standalone git repo on `main`, matching sibling repos (`india-petroleum-api`, `ev-charging-stations-api`, `gst-hsn-sac-api`) inside the consolidated `E:\OSC\api-projects\` hub.
- **Tech stack:** Node.js >=22 + Express 5 (`"type": "module"`), `cors`, `express-rate-limit`, React 18 + Vite 5 + `react-router-dom@^6.28.0` per `CONVENTIONS.md` and `SEO-AND-INDEXING-GUIDE.md`.

## 2026-11-28 — Design Decisions (Stage 4a)

- **Source & Ingestion Strategy:** Ingest directly from IP India's official `State_wise_Registered_GI_of_India.pdf` (`https://ipindia.gov.in/frontend/pdf/gi/registered/State_wise_Registered_GI_of_India.pdf`). IP India's Copyright Policy (`https://ipindia.gov.in/copyright-policy`) permits free reproduction in any format with prominent attribution to *"Office of the Controller General of Patents, Designs and Trade Marks, Government of India (ipindia.gov.in)"*.
- **PDF Parsing (`pdftotext -raw -enc UTF-8`):** Verified against the live 12-page, 684-row PDF: `-layout` scrambles the `State` column vertically across rows, whereas `-raw -enc UTF-8` preserves exact logical row order (`Sl.No.`, `App.No.`, `Geographical Indications`, `Status`, `Date of Filing`, `Goods`, `State`) and UTF-8 punctuation. Parser handles multi-line GI names, compound application numbers (`1 & 2`, `115 & 118`, `116 &117`), `DD.MM.YYYY` / `DD-MM-YYYY` / `03.012.2024` dates, multiple filing dates (`19.11.2007 22.11.2007` and `05.01.2009 & 09.02.2009`), and raw goods typos (`Agriculture` → `Agricultural`, `Food stuff` → `Food Stuff`, `Natural` → `Natural Goods`) while preserving `raw_goods`, `raw_state`, and `raw_filing_date`.
- **Multi-state & Typo Normalization:** Each record carries `raw_state` verbatim plus a normalized `states: string[]` array (fixing `"Uttar Predesh"` → `"Uttar Pradesh"`, `"Pondicherry"` → `"Puducherry"`, `"Ladakh (UT)"` → `"Ladakh"`, `"Jammu & Kashmir"` → `"Jammu and Kashmir"`, `"Uttarkhand"` → `"Uttarakhand"`, `"Dadara & Nagar Haveli, Daman Diu"` → `"Dadra and Nagar Haveli and Daman and Diu"`, `"Tamilnadu"` → `"Tamil Nadu"`). Filtering by `?state=Maharashtra` matches both single-state and multi-state GIs (e.g. Kolhapuri Chappal).
- **Storage & Architecture:** Flat committed JSON (`data/gi/tags.json` + `data/gi/meta.json` with `sha256`, `fetched_at`, `source_last_modified`, `count`). Justification: 684 static/periodically-updated records (~180 KB JSON) require zero external DB, load into memory in <2 ms, support instant case-insensitive substring/filter queries, and deploy cleanly to Vercel Serverless (`bom1`) with zero cold-start DB latency. Weekly GitHub Actions workflow checks `ETag` / `Last-Modified` and commits updated JSON when IP India publishes new GI batches.
- **API Endpoints (`/v1`):**
  - `GET /` & `GET /health`: API info, dataset coverage, attribution, rate limit, operational status.
  - `GET /v1/gi`: Search & filter (`?q=`, `?state=`, `?goods=`, `?status=`, `?filed_after=`, `?filed_before=`, `?limit=`, `?offset=`). Rejects invalid array query params with `400 INVALID_PARAM` and unknown `goods` / `state` / `status` enum values with `404` listing valid values per `CONVENTIONS.md`.
  - `GET /v1/gi/:appNo`: Lookup by IP India application number (matches exact `app_no` or individual component of compound applications like `115` in `115 & 118`) or `sl_no` via `?by=sl`.
  - `GET /v1/states`: State/UT directory with single-state, shared/multi-state, and total GI counts + goods breakdown.
  - `GET /v1/categories`: Normalized goods categories (`Agricultural`, `Food Stuff`, `Handicraft`, `Manufactured`, `Natural Goods`) with counts and sample tags.
  - `GET /v1/meta`: Provenance (`source_url`, `source_sha256`, `source_last_modified`, `fetched_at`, `attribution`, `count`, `coverage`).
- **Visual Identity (Domain-Derived — Archival Craft & Provenance Ledger):**
  - Competitors found in research are generic academic PDFs and IP India's plain government table.
  - Identity: **Archival Indigo & Terracotta Craft Ledger** — warm unbleached handloom paper canvas (`#F7F3EB`), crisp card surface (`#FFFDF9`), deep natural indigo ink (`#172554` / `#1D3557`), terracotta seal accent (`#B4432C`), warm ochre secondary (`#A16207`), charcoal text (`#1F2421`), muted slate (`#57534E`), hairline border (`#E2D9C8`). Light-mode only (`color-scheme: light`). Distinct from mandi (harvest green/brown), petroleum (petrol green/burnt orange), GST (cobalt paper), EV (amber/graphite), and MSP (forest/ochre).
  - Typography: `Fraunces` (editorial serif for headings), `Plus Jakarta Sans` (body UI), `JetBrains Mono` (application numbers, filing dates, JSON payloads).
  - Layout: Left-aligned editorial header, zero eyebrow labels, zero centered hero stack, zero emoji icons; leads immediately with a live searchable GI Registry Ledger + state/goods distribution bar + quick filter pills. Subtle 120ms CSS transitions only, disabled under `prefers-reduced-motion`.
- **Implementation Workflow Choice (Stage 4b/4c):** Executing the bite-sized TDD plan directly in-session (`executing-plans` + `test-driven-development`), committing each verified unit cleanly on `main`.
