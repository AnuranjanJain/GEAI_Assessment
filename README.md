<div align="center">

# GrowEasy AI Import Studio

![GrowEasy AI Import Studio animated title](docs/assets/groweasy-title.gif)

[![Typing SVG](https://readme-typing-svg.demolab.com?font=Inter&weight=700&size=24&duration=2500&pause=700&color=7C3AED&center=true&vCenter=true&width=900&lines=Upload+messy+lead+CSVs;Preview+before+processing;AI-style+CRM+field+mapping;Validate+records+and+skip+bad+rows;Export+clean+GrowEasy-ready+leads)](https://git.io/typing-svg)

An AI-assisted CSV import workbench for the GrowEasy hiring challenge. It converts messy lead exports into reviewed, validated, GrowEasy CRM-ready records with a real backend import API, batch metadata, retry handling, progress states, and exportable results.

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=111827)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Express](https://img.shields.io/badge/Express-API-111827?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](Dockerfile)

<p>
  <a href="https://vercel.com/new/clone?repository-url=https://github.com/AnuranjanJain/GEAI_Assessment">
    <img src="https://img.shields.io/badge/Deploy_on_Vercel-111827?style=for-the-badge&logo=vercel&logoColor=white" alt="Deploy on Vercel" />
  </a>
  <a href="docs/HOW_IT_WORKS.md">
    <img src="https://img.shields.io/badge/Read_the_Workflow-7C3AED?style=for-the-badge" alt="Read the workflow" />
  </a>
  <a href="docs/TECHNICAL_ARCHITECTURE.md">
    <img src="https://img.shields.io/badge/Technical_Docs-4F46E5?style=for-the-badge" alt="Technical docs" />
  </a>
  <a href="docs/CHALLENGE_COVERAGE.md">
    <img src="https://img.shields.io/badge/Challenge_Coverage-0F766E?style=for-the-badge" alt="Challenge coverage" />
  </a>
</p>

**Live Vercel:** [groweasy-ai-import-studio.vercel.app](https://groweasy-ai-import-studio.vercel.app)

</div>

## What This Solves

CRM lead imports are rarely clean. Sales and operations teams receive files from ad platforms, real estate portals, agencies, old CRMs, and manual spreadsheets. Column names vary, phones are inconsistent, statuses do not match CRM enums, and bad rows can quietly pollute the database.

GrowEasy AI Import Studio makes that workflow safer:

1. Upload or drag-drop a CSV.
2. Parse and preview rows incrementally.
3. Confirm import before backend processing.
4. Let the backend suggest GrowEasy CRM mappings.
5. Validate contacts, dates, statuses, sources, and duplicates.
6. Review imported, needs-review, and skipped rows.
7. Export clean CSV or full JSON.

![GrowEasy import pipeline](docs/assets/import-flow.gif)

## Feature Highlights

| Area | Built |
| --- | --- |
| Upload UX | Drag and drop, manual picker, sample datasets |
| Parsing | Incremental CSV parsing with progress feedback |
| Backend | Express API with multipart CSV import |
| Mapping | AI-style deterministic mapper using headers and sample values |
| Safety | Confirm-before-import flow and manual mapping overrides |
| Validation | Required contact method, email format, phone normalization, CRM enums, duplicate checks |
| Scale | Virtualized parsed-leads table and 250-row stress sample |
| Recovery | Retry button and retryable backend batch processing |
| Export | Clean CSV and full JSON downloads |
| Theme | Light/dark mode with animated sun/moon pill switcher |
| Quality | Vitest unit tests, ESLint, TypeScript build |
| Deployment | Dockerfile, Render blueprint, Vercel full-stack deployment |

## Quick Start

```bash
npm install
npm run dev:full
```

Open:

```text
http://127.0.0.1:5173
```

Run checks:

```bash
npm run lint
npm test
npm run build
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite frontend |
| `npm run server` | Start Express backend |
| `npm run dev:full` | Start frontend and backend together |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest unit tests |
| `npm run build` | Type-check and build frontend |
| `npm run preview` | Preview production frontend build |

## Documentation

All detailed documentation lives in [`docs/`](docs/):

- [Product Idea](docs/PRODUCT_IDEA.md)
- [How It Works](docs/HOW_IT_WORKS.md)
- [Technical Architecture](docs/TECHNICAL_ARCHITECTURE.md)
- [API Reference](docs/API_REFERENCE.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Testing Guide](docs/TESTING.md)
- [Challenge Coverage](docs/CHALLENGE_COVERAGE.md)

## CRM Output Schema

The importer maps source CSV columns into the GrowEasy CRM shape:

| Field | Meaning |
| --- | --- |
| `created_at` | Lead creation date |
| `name` | Lead name |
| `email` | Email address |
| `country_code` | Phone country code |
| `mobile_without_country_code` | Normalized mobile number |
| `company` | Company, project, builder, or property |
| `city` | City |
| `state` | State |
| `country` | Country |
| `lead_owner` | Owner or assigned salesperson |
| `crm_status` | GrowEasy CRM status enum |
| `crm_note` | Notes or remarks |
| `data_source` | GrowEasy source enum |
| `possession_time` | Possession timeline |
| `description` | Additional details |

Allowed `crm_status` values:

```text
GOOD_LEAD_FOLLOW_UP
DID_NOT_CONNECT
BAD_LEAD
SALE_DONE
```

Allowed `data_source` values:

```text
leads_on_demand
meridian_tower
eden_park
varah_swamy
sarjapur_plots
```

## Docker

```bash
docker build -t groweasy-ai-import-studio .
docker run --rm -p 3001:3001 groweasy-ai-import-studio
```

Open:

```text
http://127.0.0.1:3001
```

## API Preview

```http
GET /api/health
```

```http
POST /api/import
Content-Type: multipart/form-data

file=<csv file>
mappings=<optional JSON mapping overrides>
```

Response includes suggested mappings, parsed records, row states, summary totals, and batch metadata.

## Project Structure

```text
src/                    React app, UI, CSV helpers, mapping, validation
server/                 Express backend import API
public/samples/         Demo and stress-test CSV files
docs/                   Product, technical, API, deployment, and testing docs
docs/assets/            README visual assets
Dockerfile              Full-stack production container
render.yaml             Render deployment blueprint
```

## Submission Notes

This build focuses on what a hiring reviewer can evaluate quickly:

- Real end-to-end CSV import flow.
- Backend API rather than frontend-only parsing.
- Visible AI-style reasoning through mapping confidence and explanations.
- Human confirmation before processing.
- Strong validation and skipped-row transparency.
- Bonus items implemented and documented.
