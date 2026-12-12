# India Geographical Indications (GI) Registry API

Free, keyless REST API serving India's official Geographical Indications (GI) Register from the Office of the Controller General of Patents, Designs and Trade Marks (CGPDTM / [ipindia.gov.in](https://ipindia.gov.in)).

## Overview

- **Keyless access:** No API key, no signup, CORS `*` enabled (`100` requests / 15 min / IP).
- **Authoritative dataset:** Parsed weekly from IP India's official `State_wise_Registered_GI_of_India.pdf` (`684` registered records across `34` States/UTs and `5` goods classes).
- **Multi-state normalization:** Preserves `raw_state` verbatim alongside a clean `states: string[]` array so queries such as `?state=Maharashtra` match both single-state GIs and shared registrations like Kolhapuri Chappal (`App. No. 169`, Karnataka & Maharashtra).
- **Cryptographic provenance:** `/v1/meta` exposes the upstream `ETag`, `Last-Modified` header, SHA-256 checksum, and ingestion timestamp.

## Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | API metadata, dataset coverage, attribution, rate limits |
| `GET` | `/health` | Operational status, record count, upstream PDF checksum |
| `GET` | `/v1/gi` | Search and filter GI registrations (`q`, `state`, `goods`, `status`, `filed_after`, `filed_before`, `limit`, `offset`) |
| `GET` | `/v1/gi/:appNo` | Lookup a registration by IP India application number (or `?by=sl` for serial number) |
| `GET` | `/v1/states` | All States/UTs with single-state, shared, and goods-class counts |
| `GET` | `/v1/categories` | Registered goods classes (`Agricultural`, `Food Stuff`, `Handicraft`, `Manufactured`, `Natural Goods`) |
| `GET` | `/v1/meta` | Full upstream source provenance and checksum |

## Query Parameters (`GET /v1/gi`)

| Parameter | Type | Description |
|---|---|---|
| `q` | string | Case-insensitive substring search against GI product name or `app_no` |
| `state` | string | Exact normalized State/UT name or comma-separated list (matches single & shared GIs) |
| `goods` | string | Goods class (`Agricultural`, `Food Stuff`, `Handicraft`, `Manufactured`, `Natural Goods`) |
| `status` | string | Registration status (`Registered`) |
| `filed_after` | `YYYY-MM-DD` | Filter records whose primary ISO filing date is on or after this date |
| `filed_before` | `YYYY-MM-DD` | Filter records whose primary ISO filing date is on or before this date |
| `limit` | integer | Page size (`1`–`100`, default `50`) |
| `offset` | integer | Pagination offset (`>= 0`, default `0`) |

## Quick Examples

```bash
# Filter Maharashtra Handicraft GIs
curl "https://india-gi-tags-api.vercel.app/v1/gi?state=Maharashtra&goods=Handicraft"

# Lookup Kolhapuri Chappal (shared between Karnataka & Maharashtra)
curl "https://india-gi-tags-api.vercel.app/v1/gi/169"

# List state-level counts and provenance metadata
curl "https://india-gi-tags-api.vercel.app/v1/states"
curl "https://india-gi-tags-api.vercel.app/v1/meta"
```

```js
const res = await fetch('https://india-gi-tags-api.vercel.app/v1/gi?q=Darjeeling');
const json = await res.json();
console.log(json.data[0]);
```

```python
import requests

res = requests.get(
    "https://india-gi-tags-api.vercel.app/v1/gi",
    params={"state": "Kerala", "goods": "Agricultural"},
    timeout=10,
)
print(res.json()["meta"]["total_matched"])
```

## Local Development

**Requirements:** Node.js `>=22` and `pdftotext` (Poppler / Xpdf) for re-running PDF ingestion.

```bash
npm install
npm --prefix frontend install
npm run verify      # backend + ingest + frontend unit/SSR tests, Vite + SSG build, SEO check
npm start           # starts API + static portal on PORT (default 3001)
```

To re-ingest live data from IP India:

```bash
npm run ingest
```

## Project Layout

- `ingest/` — IP India PDF downloader, `-raw -enc UTF-8` row-stream parser, and normalization rules
- `data/gi/` — Committed `tags.json` and `meta.json` provenance snapshot
- `backend/` — Express 5 app, rate limiter, query validation (`gi-service.js`)
- `api/` — Vercel Serverless wrapper (`api/index.js`)
- `frontend/` — React 18 + Vite 5 interactive ledger, playground, docs, guides, and SSG prerender scripts

## Attribution & License

Data is sourced from the **Office of the Controller General of Patents, Designs and Trade Marks (CGPDTM), Government of India** ([ipindia.gov.in](https://ipindia.gov.in)) under IP India's copyright policy permitting free reproduction with attribution.

Source code in this repository is licensed under the MIT License.

## Licence

Code: MIT (see LICENSE). Data: Government of India public information reuse policy (ipindia.gov.in/copyright-policy): free reproduction in any format with attribution

Attribution: Office of the Controller General of Patents, Designs and Trade Marks, Government of India (ipindia.gov.in)

<!-- identity:start -->
## Built by

Built and maintained by [Shrinivas Nemagoudar](https://www.shrinivasn.com/) ([GitHub](https://github.com/shrinivas-sn)). Why this API exists, and how to report a bug, a data error or a feature request: [About page](https://india-gi-tags-api.vercel.app/about).
More free India data APIs by Shrinivas Nemagoudar: [23 more on the About page](https://india-gi-tags-api.vercel.app/about#more-apis).
<!-- identity:end -->
