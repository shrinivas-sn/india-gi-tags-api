# India GI Tags API Implementation Plan

> **For agentic workers:** Implementing via TDD (`node --test`) directly per `DECISIONS.md` and `api-idea-scout` §4.

**Goal:** Build and verify a free, keyless REST API and SSG-prerendered React portal for IP India's 684+ registered Geographical Indications.

**Architecture:** Node.js >=22 ESM monorepo (`ingest/`, `backend/`, `frontend/`, `api/index.js`) backed by committed JSON (`data/gi/tags.json`, `data/gi/meta.json`) parsed via `pdftotext -raw -enc UTF-8`, served by Express 5 under `/v1` and Vercel Serverless (`bom1`).

**Tech Stack:** Node.js 22+, Express 5.3, `cors`, `express-rate-limit` 8.7, React 18.3, Vite 5.4, `react-router-dom` 6.28, `node --test`.

## Global Constraints

- Keyless `/v1` routes, `cors({ origin: '*' })`, `100 req / 15 min / IP` per instance, `400` invalid params, `404` unknown state/goods/appNo with valid enum list.
- Zero synthetic/fake data (`real-data-gate.js` clean pass).
- Real URL routes + `prerender.mjs` + `404.html` + `og-image.png` + `verify-seo.mjs` 0 errors / 0 warnings.
- Attribution to `Office of the Controller General of Patents, Designs and Trade Marks, Government of India (ipindia.gov.in)`.

---

### Task 1: Root Package, Ingestion Parser & Real Data Generation (`ingest/`)
- **Files:** `package.json`, `ingest/parser.js`, `ingest/normalize.js`, `ingest/ingest.js`, `ingest/test/parser.test.js`, `.github/workflows/gi-ingest.yml`
- **Steps:**
  1. Write `ingest/test/parser.test.js` covering multi-line names, compound `App.No.` (`115 & 118`, `116 &117`), `DD-MM-YYYY` & `03.012.2024` dates, multiple dates, `Agriculture`/`Food stuff`/`Natural` goods normalization, multi-state & typo state normalization (`Uttar Predesh`, `Pondicherry`, unclosed parentheses), and invalid input rejection.
  2. Run `node --test ingest/test/parser.test.js` (expect FAIL before implementation).
  3. Implement `ingest/normalize.js`, `ingest/parser.js`, and `ingest/ingest.js` (fetching `State_wise_Registered_GI_of_India.pdf` or reading `--pdf` local file, computing SHA-256, validating 1..N continuity, writing `data/gi/tags.json` and `data/gi/meta.json`).
  4. Run tests (expect PASS) and run `node ingest/ingest.js` against the live IP India PDF to produce verified `data/gi/tags.json` (`684` real records) + `data/gi/meta.json`.
  5. Commit Task 1.

### Task 2: Express 5 Backend, Validation, Manifest & Tests (`backend/`, `api/index.js`, `api.json`)
- **Files:** `backend/src/gi-service.js`, `backend/src/app.js`, `backend/src/index.js`, `api/index.js`, `api.json`, `backend/test/api.test.js`
- **Steps:**
  1. Write `backend/test/api.test.js` testing `/`, `/health`, `/v1/gi` (search `q`, `state` including multi-state matches, `goods`, `filed_after`/`filed_before`, `limit`/`offset`, `404` unknown state/goods with valid options, `400` array/bad limit/bad date), `/v1/gi/:appNo` (single and compound component lookup, `404`), `/v1/states`, `/v1/categories`, `/v1/meta`, CORS headers, rate limit 429 shape, unknown `/v1/*` JSON 404, and manifest route alignment.
  2. Run `node --test backend/test/api.test.js` (expect FAIL).
  3. Implement `gi-service.js`, `app.js`, `index.js`, `api/index.js`, and `api.json`.
  4. Run all backend + ingest tests (expect PASS) and commit Task 2.

### Task 3: React + Vite Portal, Guides, Prerender & SEO (`frontend/`, `vercel.json`, `ci.yml`)
- **Files:** `frontend/package.json`, `frontend/vite.config.js`, `frontend/index.html`, `frontend/src/**`, `frontend/scripts/build-snapshot.mjs`, `frontend/scripts/og-image.mjs`, `frontend/scripts/prerender.mjs`, `frontend/scripts/verify-seo.mjs`, `frontend/scripts/*.test.mjs`, `vercel.json`, `.github/workflows/ci.yml`, `README.md`
- **Steps:**
  1. Write unit/SSR/build tests (`snapshot.test.mjs`, `ssr.test.mjs`, `after-build/portal.test.mjs`).
  2. Implement Archival Indigo & Terracotta theme CSS + reusable components (`Navbar`, `Footer`, `JsonViewer`, `CodeSnippet`, `StatusBadge`, `CustomSelect`, `ErrorBoundary`) + 5 pages (`HomePage`, `PlaygroundPage`, `DocsPage`, `GuidesPage`, `StatusPage`, `NotFoundPage`) + 3 real-data-grounded guides in `guidesData.js`.
  3. Implement `build-snapshot.mjs`, `og-image.mjs`, `prerender.mjs`, `verify-seo.mjs`, `vercel.json` (`framework: "vite"`, explicit rewrites, zero wildcard page rewrites), and `.github/workflows/ci.yml`.
  4. Run `npm run verify` (all tests + build + `test:build` + `verify:seo`), commit Task 3.

### Task 4: Quality Gates, Real-Data Gate, Pipeline Checks & Live Browser/Protocol Verification
- **Steps:**
  1. Run `real-data-gate.js`, `slop-prelint-gate.js`, `awesome-list-gate.js`.
  2. Audit UI & copy against `no-ai-slop` and `no-ai-slop-writing`, run `code-reviewer` / security checks and `prod-bug-auditor`, fix any findings (up to 2 attempts, logged in `DECISIONS.md`).
  3. Start Express server serving `frontend/dist` + `/v1/*`, verify live HTTP (`curl` root 200, `/v1/gi`, CORS headers, 404 JSON & 404 HTML), run headless Playwright Chromium check across Home, Playground, Docs, Guides, Status at desktop & mobile (`390x844`) viewports, and run `run-checks.js --stage production` against the local server.
  4. Update `IDEA-LOG.md` → `prod-audit-passed` and report back.
