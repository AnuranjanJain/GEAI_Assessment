# Product Idea: CRM Lead Import Studio

## One-Line Pitch

An AI-assisted CSV import tool that converts messy lead exports into clean GrowEasy CRM records after a transparent preview, mapping, validation, and confirmation flow.

## Problem

CRM teams receive lead files from many sources. Every source names columns differently, formats contact details differently, and may include incomplete rows. Manual cleanup is slow and error-prone, while fully automatic import is risky because bad mappings can pollute CRM data.

## Proposed Solution

Create a CSV import studio with an AI mapping layer and a human confirmation step. The importer should make a best-effort guess, explain the mapping, validate every row, and separate clean records from rows that need attention.

## Target User

The primary user is a GrowEasy operations or sales team member who regularly imports leads from external campaigns, partner sheets, or old CRM systems.

## Key UX Principle

Never import hidden transformations. Every AI decision should be previewed before the user confirms it.

## Data Model Draft

Recommended CRM lead fields:

| Field | Description |
| --- | --- |
| `name` | Lead or customer name |
| `email` | Email address |
| `country_code` | Country calling code |
| `mobile_without_country_code` | Normalized mobile number |
| `company` | Company, builder, or organization name |
| `city` | City or location |
| `state` | State |
| `country` | Country |
| `lead_owner` | Lead owner |
| `crm_status` | Lead stage or status |
| `data_source` | Origin of the lead |
| `crm_note` | Notes, comments, or requirements |
| `created_at` | Lead creation date when available |
| `possession_time` | Property possession time |
| `description` | Additional description |

## AI Prompting Approach

The AI should receive:

- CSV headers.
- A small sample of rows.
- The allowed GrowEasy CRM fields.
- Strict JSON schema instructions.
- A requirement to return confidence and reasoning for each mapping.

Expected AI output shape:

```json
{
  "mappings": [
    {
      "sourceColumn": "Phone Number",
      "targetField": "mobile_without_country_code",
      "confidence": 0.94,
      "reason": "Values look like Indian mobile numbers."
    }
  ],
  "unmappedColumns": ["Campaign Name"],
  "warnings": ["No obvious column for city was found."]
}
```

## Validation Rules

Validation should run after mapping and before import:

- A record is importable only if it has an email or mobile number.
- Mobile numbers should be normalized before display.
- Invalid emails should be marked for review.
- Status values should map only to `GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, or `SALE_DONE`.
- Data source values should map only to `leads_on_demand`, `meridian_tower`, `eden_park`, `varah_swamy`, or `sarjapur_plots`; otherwise leave blank.
- `created_at` should be compatible with JavaScript `new Date(created_at)`.
- Duplicate rows should be identified.
- Empty rows should be skipped.

## Review States

Each row should end in one of three states:

| State | Meaning |
| --- | --- |
| Imported | Valid and ready for CRM |
| Needs Review | Mostly valid but contains uncertain fields |
| Skipped | Missing required contact data or impossible to parse safely |

## Demo Walkthrough

1. User opens the app and uploads a messy CSV.
2. App shows a raw table preview.
3. AI suggests column mappings with confidence scores.
4. User edits one or two mappings.
5. App validates all rows.
6. User sees a quality summary.
7. User confirms import or downloads cleaned output.

## What Would Make This Stand Out

- Clear confidence scores for AI mappings.
- Manual override before import.
- Skipped row explanations.
- Large-file table performance.
- Clean dashboard-style UI.
- Sample CSV files for instant demo.
- Strong validation around AI output.

## Build Plan

### Phase 1: Documentation and Design

- Finalize CRM schema.
- Define validation rules.
- Prepare sample CSV files.
- Sketch the import screens.

### Phase 2: Core Import Flow

- Implement CSV upload.
- Parse file safely.
- Show raw preview.
- Add field mapping UI.
- Validate parsed rows.

### Phase 3: AI Integration

- Add AI mapping endpoint.
- Enforce structured JSON output.
- Add confidence and warning display.
- Add fallback behavior when AI fails.

### Phase 4: Polish

- Add skipped rows view.
- Add export buttons.
- Add import quality summary.
- Add dark mode and responsive layout.
