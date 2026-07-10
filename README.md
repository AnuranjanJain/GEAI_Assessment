# GrowEasy AI Import Studio

An AI-assisted CSV import workbench for the GrowEasy hiring challenge. The app helps CRM teams upload messy lead exports, preview raw data, confirm import, call a backend API, review AI-style field mappings, validate each row, inspect skipped records, and export clean GrowEasy-ready leads.

## Live Product Flow

1. Upload a CSV file or load a sample file.
2. Preview detected columns and raw rows.
3. Click Confirm Import to call the backend API.
4. Review suggested mappings into GrowEasy CRM fields.
5. Override mappings and reprocess when needed.
6. Inspect parsed leads with import confidence and validation issues.
7. Review skipped rows with original row data and failure reasons.
8. Export clean records as CSV or the full result as JSON.

## Features Built

- CSV upload and parsing with header normalization.
- Drag-and-drop CSV upload.
- Incremental preview parsing with progress feedback.
- Three bundled sample datasets for instant demos.
- Express backend API for multipart CSV upload and structured JSON output.
- AI-style column mapping suggestions using header and sample-value scoring.
- Progress indicators during backend AI-style processing.
- Retry handling for failed backend processing.
- Retryable batch processing on the backend.
- Manual mapping override controls.
- GrowEasy CRM schema reference.
- Row-level validation with imported, needs-review, and skipped states.
- Phone normalization for Indian mobile numbers.
- Email validation.
- Duplicate contact detection.
- Import quality summary.
- Backend batch metadata.
- Search and status filtering for parsed leads.
- Virtualized parsed-leads table for large CSVs.
- Skipped rows inspector with original row payload.
- Export to clean CSV and JSON.
- Responsive light/dark dashboard UI with a sun/moon theme switcher.
- Unit tests for mapping and validation logic.
- Docker setup.
- Render deployment blueprint.

## Tech Stack

- React 19
- TypeScript
- Vite
- Node.js
- Express
- Multer
- Papa Parse
- Zod
- Lucide React icons
- Plain CSS for a lightweight custom dashboard

## Getting Started

Install dependencies:

```bash
npm install
```

Start the dev server:

```bash
npm run dev
```

Start the backend API:

```bash
npm run server
```

Start both frontend and backend together:

```bash
npm run dev:full
```

Run tests:

```bash
npm test
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Docker

Build and run locally:

```bash
docker build -t groweasy-ai-import-studio .
docker run --rm -p 3001:3001 groweasy-ai-import-studio
```

Then open:

```text
http://127.0.0.1:3001
```

## Deployment

The repo includes `render.yaml` for a Docker-based Render deployment. The Express server serves both:

- Frontend static build from `dist/`.
- Backend API under `/api`.

Expected deployment health check:

```text
/api/health
```

## Project Structure

```text
src/
  App.tsx              Main dashboard and workflow UI
  main.tsx             React entrypoint
  styles.css           Responsive dashboard styling
  lib/
    crmSchema.ts       GrowEasy field definitions
    csv.ts             CSV parsing helpers
    exporters.ts       CSV and JSON export helpers
    mapping.ts         AI-style mapping suggestion engine
    processor.ts       Row mapping, normalization, and validation
  types.ts             Shared TypeScript types
server/
  index.ts             Express CSV upload and import API
public/
  samples/             Demo CSV files
docs/
  PRODUCT_IDEA.md      Product plan and implementation notes
Dockerfile             Production container
render.yaml            Render deployment blueprint
```

## CRM Fields

The importer maps CSV columns into these GrowEasy-style fields:

| Field | Purpose |
| --- | --- |
| `created_at` | Lead creation date |
| `name` | Lead or customer name |
| `email` | Email address |
| `country_code` | Country calling code |
| `mobile_without_country_code` | Normalized mobile number |
| `company` | Company, builder, project, or property |
| `city` | City or location |
| `state` | State |
| `country` | Country |
| `lead_owner` | Lead owner |
| `crm_status` | Lead stage or status |
| `crm_note` | Notes, remarks, or requirements |
| `data_source` | Lead origin |
| `possession_time` | Property possession time |
| `description` | Additional description |

## Validation Rules

- A row must include at least one contact method: email or mobile.
- Email addresses must be valid.
- Mobile numbers should normalize to 10 digits.
- Missing names are allowed but marked as needs review.
- CRM status must be one of `GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, or `SALE_DONE`.
- Data source must be one of `leads_on_demand`, `meridian_tower`, `eden_park`, `varah_swamy`, or `sarjapur_plots`; otherwise it is left blank.
- `created_at` must be compatible with JavaScript `new Date(created_at)`.
- Missing or unsupported CRM status is marked as needs review.
- Duplicate contacts are marked as needs review.
- Rows with no usable contact method or invalid email are skipped.

## AI Strategy

The current app ships with a deterministic AI-style mapping engine inside the backend so the demo works without API keys. It scores each column using:

- Header keywords.
- Sample value patterns.
- Email, phone, date, and lead-stage detection.
- Confidence labels and explanation text.

In a production version, this layer can be replaced or enhanced with OpenAI, Gemini, Claude, or any equivalent LLM endpoint that returns structured JSON. The app is already organized around explicit mappings, validation, and review states, so swapping in a real AI model would not require changing the whole UI.

## API

Health check:

```http
GET /api/health
```

Import CSV:

```http
POST /api/import
Content-Type: multipart/form-data

file=<csv file>
mappings=<optional JSON mapping overrides>
```

The import endpoint returns:

- Suggested mappings.
- Parsed CRM records.
- Imported, needs-review, and skipped states.
- Summary totals.
- Batch metadata.

## Sample Data

The app includes:

- Facebook lead export.
- Real estate portal export.
- Old CRM export.

These samples include clean rows, missing contact details, invalid emails, unusual field names, and empty rows so the review and skipped-row states are easy to demonstrate.

## Hiring Challenge Notes

This build focuses on the core experience expected from a production CRM import tool: transparent AI assistance, human confirmation, validation, and safe export. The implementation avoids hidden imports and makes every transformation visible before the final output.
