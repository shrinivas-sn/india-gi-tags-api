# Candidate: India Geographical Indications (GI) Registry API

Date: 2026-11-28
Researched by: api-idea-scout (discovery mode). Area: commerce, agri-exports, handicrafts, and provenance.

## Idea

A free, keyless REST API serving India's official Geographical Indications (GI) Registry from the Office of the Controller General of Patents, Designs and Trade Marks (CGPDTM / IP India), searchable by product name, state, goods class (`Agricultural`, `Handicraft`, `Manufactured`, `Food Stuff`, `Natural Goods`), application number, and filing date.

Problem it solves: E-commerce marketplaces, ONDC/ODOP (One District One Product) apps, agri-export verification tools, and cultural/tourism platforms have no free, machine-readable REST API to verify official Indian GI-tagged products (e.g., Darjeeling Tea, Pochampalli Ikat, Tirupathi Laddu, Andaman Karen Musley Rice).

## Gates

- `dedupe-gate`: `proceed` (confidence `1.0`, distinct from all 30 logged ideas).
- `prescreen-gate`: `ask-user` (`1:unsure 2:unsure 5:unsure`, advisory; resolved below).

## Data source

Primary authority: Office of the Controller General of Patents, Designs and Trade Marks (CGPDTM), DPIIT, Ministry of Commerce and Industry, Government of India (`https://ipindia.gov.in/`).

Verified downloadable files (tested live `2026-11-28`, HTTP 200, no auth/CAPTCHA):
- State-wise Registered GI PDF: `https://ipindia.gov.in/frontend/pdf/gi/registered/State_wise_Registered_GI_of_India.pdf` (`193,497` bytes, `Last-Modified: Sat, 14 Nov 2026 20:01:30 GMT`)
- Chronological Registered GI PDF: `https://ipindia.gov.in/frontend/pdf/gi/registered/Total_Registered_GI_details_of_GI_Application_in_India.pdf` (`279,525` bytes, `Last-Modified: Sat, 14 Nov 2026 20:01:30 GMT`)

Sample extracted rows (`pdftotext -layout` on `State_wise_Registered_GI_of_India.pdf`, 652+ numbered rows):
- `Sl.No. 1 | App.No. 1055 | Andaman Karen Musley Rice | Registered | 03.02.2023 | Agricultural | Andaman and Nicobar Islands`
- `Sl.No. 13 | App.No. 143 | Guntur Sannam Chilli | Registered | 31.03.2008 | Food Stuff | Andhra Pradesh`
- `Sl.No. 15 | App.No. 121 | Tirupathi Laddu | Registered | 13.12.2021 | Food Stuff | Andhra Pradesh`

**Parser note:** In `pdftotext -layout`, the `State` and `Sl.No.` cells sit at different vertical y-coordinates than the middle columns (`App.No.`, `Geographical Indications`, `Status`, `Date of Filing`, `Goods`), causing row drift if parsed as plain text. During build, parse word bounding-box `(x, y)` coordinates (PyMuPDF or `pdfjs-dist`) and reconcile row counts between `State_wise_Registered_GI_of_India.pdf` and `Total_Registered_GI_details_of_GI_Application_in_India.pdf`.

## License findings (criterion 1)

Verified on `https://ipindia.gov.in/copyright-policy` (scraped `2026-11-28`):

> "Material featured on this website may be reproduced free of charge in any format or medium without requiring specific permission, subject to the conditions below. This is in accordance with the Government of India’s policy on the reuse of public information.
> - The material must be reproduced accurately and not used in a derogatory manner or in a misleading context.
> - Wherever the material is being published or issued to others, the source must be prominently acknowledged as “Office of the Controller General of Patents, Designs and Trade Marks, Government of India (ipindia.gov.in)”."

Criterion 1: **pass** (attribution required; do not reuse logos/emblems).

## Duplication check (criterion 2)

- Live `public-apis/public-apis` README (`2026-11-28`, 385 KB): zero entries for Geographical Indications, GI tags, or IP India.
- Web search (`"Geographical Indications" India "API" free OR github`): returned only academic PDFs (Semantic Scholar, Preprints, Sagepub) and USDA/EU reports; zero REST APIs.
- GitHub topic/repo check (`geographical-indications`): zero hosted REST APIs serving IP India's GI registry.

Criterion 2: **pass**.

## Update cadence (criterion 3)

- Both official PDFs carry `Last-Modified: Sat, 14 Nov 2026 20:01:30 GMT` (`"Details of GI Applications Registered as on December 31, 2025"` / periodic updates as new GI batches are gazetted).
- Weekly or monthly GitHub Actions cron checking `ETag` / `Last-Modified` handles updates cleanly with zero real-time requirement.

Criterion 3: **pass**.

## Scope sketch (criterion 4)

5 endpoints matching `CONVENTIONS.md` (`/v1` prefix, standard envelope, flat JSON or SQLite):
- `GET /v1/gi` — Search and filter GI tags (`?q=`, `?state=`, `?goods=`, `?status=`, `?limit=`, `?offset=`)
- `GET /v1/gi/:appNo` — Single GI tag detail by IP India application number
- `GET /v1/states` — State/UT-wise GI counts and summary
- `GET /v1/categories` — Goods categories (`Agricultural`, `Handicraft`, `Manufactured`, `Food Stuff`, `Natural Goods`) with counts
- `GET /v1/meta` — Dataset provenance, source PDF timestamps, and total count

Dataset volume (~650–700 records) is compact and directly comparable to `calendar-api` and `msp-benchmarks-api`.

Criterion 4: **pass**.

## Awesome-list fit (criterion 5)

Keyless, HTTPS, CORS-enabled, working root route returning 200, no auth required on ingestion or public endpoints.

Criterion 5: **pass**.

## Scorecard

| # | Criterion | Result |
|---|---|---|
| 1 | Source and redistribution | **pass** — IP India Copyright Policy explicitly permits free reproduction with attribution |
| 2 | Not already well-served | **pass** — Zero competing APIs in `public-apis`, GitHub, or web search |
| 3 | Sane update cadence | **pass** — Periodic PDF updates (`Last-Modified: 2026-11-14`), weekly/monthly cron |
| 4 | Buildable v1 scope | **pass** — ~652+ records, 5 endpoints, flat JSON/SQLite |
| 5 | Awesome-list fit | **pass** — Keyless, CORS, HTTPS, root route 200 |

## Verdict: go
