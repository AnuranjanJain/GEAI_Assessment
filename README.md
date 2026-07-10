# GrowEasy AI Import Studio

An AI-assisted CSV import workbench for the GrowEasy hiring challenge. The app helps CRM teams upload messy lead exports, preview raw data, review AI-style field mappings, validate each row, inspect skipped records, and export clean GrowEasy-ready leads.

## Live Product Flow

1. Upload a CSV file or load a sample file.
2. Preview detected columns and raw rows.
3. Review suggested mappings into GrowEasy CRM fields.
4. Override any mapping before processing.
5. Inspect parsed leads with import confidence and validation issues.
6. Review skipped rows with original row data and failure reasons.
7. Export clean records as CSV or the full result as JSON.

## Features Built

- CSV upload and parsing with header normalization.
- Three bundled sample datasets for instant demos.
- AI-style column mapping suggestions using header and sample-value scoring.
- Manual mapping override controls.
- GrowEasy CRM schema reference.
- Row-level validation with imported, needs-review, and skipped states.
- Phone normalization for Indian mobile numbers.
- Email validation.
- Duplicate contact detection.
- Import quality summary.
- Search and status filtering for parsed leads.
- Skipped rows inspector with original row payload.
- Export to clean CSV and JSON.
- Responsive dark dashboard UI.

## Tech Stack

- React 19
- TypeScript
- Vite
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

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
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
public/
  samples/             Demo CSV files
docs/
  PRODUCT_IDEA.md      Product plan and implementation notes
```

## CRM Fields

The importer maps CSV columns into these GrowEasy-style fields:

| Field | Purpose |
| --- | --- |
| `name` | Lead or customer name |
| `email` | Email address |
| `mobile_country_code` | Country calling code |
| `mobile_without_country_code` | Normalized mobile number |
| `company` | Company, builder, project, or property |
| `city` | City or location |
| `crm_status` | Lead stage or status |
| `data_source` | Lead origin |
| `crm_note` | Notes, remarks, or requirements |
| `created_at` | Lead creation date |

## Validation Rules

- A row must include at least one contact method: email or mobile.
- Email addresses must be valid.
- Mobile numbers should normalize to 10 digits.
- Missing names are allowed but marked as needs review.
- Missing CRM status is marked as needs review.
- Duplicate contacts are marked as needs review.
- Rows with no usable contact method or invalid email are skipped.

## AI Strategy

The current app ships with a deterministic AI-style mapping engine so the demo works without API keys. It scores each column using:

- Header keywords.
- Sample value patterns.
- Email, phone, date, and lead-stage detection.
- Confidence labels and explanation text.

In a production version, this layer can be replaced or enhanced with an LLM endpoint that returns structured JSON. The app is already organized around explicit mappings, validation, and review states, so swapping in a real AI model would not require changing the whole UI.

## Sample Data

The app includes:

- Facebook lead export.
- Real estate portal export.
- Old CRM export.

These samples include clean rows, missing contact details, invalid emails, unusual field names, and empty rows so the review and skipped-row states are easy to demonstrate.

## Hiring Challenge Notes

This build focuses on the core experience expected from a production CRM import tool: transparent AI assistance, human confirmation, validation, and safe export. The implementation avoids hidden imports and makes every transformation visible before the final output.

