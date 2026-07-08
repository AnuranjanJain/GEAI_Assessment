# GrowEasy AI Assessment

GrowEasy AI Assessment is planned as an AI-powered CSV import workbench for CRM leads. The goal is to help a user upload messy lead exports, preview the raw data, let AI suggest mappings into GrowEasy CRM fields, review the result, and only then confirm the import.

This repo currently documents the product direction and implementation plan for the assessment.

## Product Idea

Build a **CRM Lead Import Studio** that turns unstructured or inconsistently named CSV exports into clean GrowEasy-ready lead records.

The experience should feel like an internal CRM operations tool:

1. Upload a CSV file.
2. Preview raw rows and columns.
3. Use AI to infer column meanings.
4. Let the user review and adjust mappings.
5. Validate parsed records against the GrowEasy schema.
6. Confirm import.
7. Show imported, review-needed, and skipped rows separately.
8. Export the cleaned result as JSON or a GrowEasy-compatible CSV.

## Why This Is Useful

Lead CSVs usually arrive from many sources, such as ad platforms, real estate portals, partner sheets, and older CRMs. They often use different column names, inconsistent formats, and missing data.

Instead of asking users to manually reformat every file, the importer should combine deterministic parsing with AI-assisted mapping. This makes importing faster while still keeping a human confirmation step before data enters the CRM.

## Core Workflow

```mermaid
flowchart LR
    A["Upload CSV"] --> B["Raw Preview"]
    B --> C["AI Column Mapping"]
    C --> D["User Review"]
    D --> E["Validation"]
    E --> F["Confirm Import"]
    F --> G["Imported Leads"]
    E --> H["Skipped Rows"]
```

## Main Features

### AI Column Mapping

The system should inspect CSV headers and sample rows, then suggest mappings into CRM fields.

Example:

| CSV Column | Suggested CRM Field | Confidence |
| --- | --- | --- |
| Full Name | `name` | High |
| Phone Number | `mobile_without_country_code` | High |
| Comments | `crm_note` | Medium |
| Lead Stage | `crm_status` | Medium |

### Human-in-the-Loop Review

Before importing, users should be able to correct AI suggestions through a mapping editor. This prevents accidental imports and makes the AI behavior transparent.

### Record Validation

After mapping, each row should be validated before import.

Recommended checks:

- Require at least one contact method: email or mobile.
- Normalize mobile numbers and country codes.
- Validate email format.
- Restrict CRM status and source fields to supported values.
- Detect missing names, invalid dates, and duplicate contacts.

### Skipped Rows Inspector

Rows that cannot be safely imported should not disappear. They should be shown in a separate table with:

- Original row number.
- Reason for skipping.
- Original row values.
- Suggested fix when possible.

### Import Quality Summary

After processing, the user should see a concise summary:

- Total rows detected.
- Successfully parsed rows.
- Rows needing review.
- Skipped rows.
- Overall import confidence.
- Most common data issue.

### Export Options

The cleaned result should be downloadable as:

- JSON for debugging or API use.
- GrowEasy-compatible CSV for manual upload or review.

## Suggested Application Screens

1. **Upload**
   - Drag-and-drop CSV upload.
   - Sample CSV shortcuts for demo data.

2. **Raw Preview**
   - First 50 to 100 rows.
   - Column count, row count, and detected delimiter.

3. **AI Mapping**
   - Suggested CRM field mapping.
   - Confidence indicators.
   - Manual override controls.

4. **Parsed Leads**
   - Cleaned CRM-ready records.
   - Search and filters.
   - Validation status per row.

5. **Skipped Rows**
   - Failed rows with reasons.
   - Export skipped rows for follow-up.

## Recommended Tech Stack

- Frontend: Next.js, React, Tailwind CSS, shadcn/ui
- Tables: TanStack Table with virtualization for large files
- Backend: Node.js with Express or Next.js API routes
- CSV parsing: Papa Parse or csv-parse
- Validation: Zod
- AI: OpenAI structured outputs or Gemini JSON mode
- Deployment: Vercel, Render, Railway, or a single full-stack host

## AI Strategy

Use a hybrid approach:

- Deterministic code handles obvious extraction such as emails, phone numbers, dates, and duplicate detection.
- AI handles ambiguous column intent, messy labels, and source-specific naming patterns.
- Structured JSON output keeps the AI response predictable.
- Zod validation protects the app from malformed AI output.

This approach is cheaper, faster, and safer than sending every row directly to AI.

## MVP Scope

The MVP should focus on one polished end-to-end import path:

- Upload CSV.
- Preview raw rows.
- Generate AI mapping suggestions.
- Allow manual mapping edits.
- Validate records.
- Show imported and skipped rows.
- Export cleaned CSV or JSON.

## Stretch Goals

- Dark mode.
- Import history.
- Saved mapping templates per lead source.
- Duplicate detection against an existing CRM dataset.
- Batch progress UI for large CSV files.
- Retry failed AI batches.
- Role-based approval before final import.

## Demo Data Ideas

Include a few messy sample CSVs:

- Facebook lead export.
- Google Ads lead form export.
- Real estate portal export.
- Old CRM export with unusual column names.
- File with invalid rows and missing contact details.

Good demo data will make the project easier to evaluate and show the importer handling real-world messiness.

