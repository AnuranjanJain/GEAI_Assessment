# Technical Architecture

## Stack

- React 19
- TypeScript
- Vite
- Node.js
- Express
- Multer
- Papa Parse
- Zod
- Vitest
- Docker

## Frontend

The frontend lives in `src/`.

Important files:

| File | Purpose |
| --- | --- |
| `src/App.tsx` | Main workflow UI, tabs, upload, mapping, tables, theme toggle |
| `src/styles.css` | Light/dark theme tokens and responsive dashboard styling |
| `src/lib/csv.ts` | Incremental CSV parsing helpers |
| `src/lib/exporters.ts` | JSON and clean CSV export helpers |
| `src/lib/mapping.ts` | Header/sample-value mapping engine |
| `src/lib/processor.ts` | CRM normalization, validation, summary building |
| `src/lib/crmSchema.ts` | CRM field definitions and allowed enums |

## Backend

The backend lives in `server/index.ts`.

It provides:

- `GET /api/health`
- `POST /api/import`
- Multipart CSV upload using Multer.
- Batch processing metadata.
- Retryable batch execution.
- Static serving for the built frontend in production.

## Mapping Strategy

The current mapper is deterministic and API-key free. It scores columns using:

- Header keywords.
- Sample value patterns.
- Email regex.
- Phone pattern detection.
- Date pattern detection.
- CRM status/source hints.

This mimics the behavior expected from an LLM-backed mapper while remaining reliable for local review. A real LLM provider can be added behind the same mapping contract.

## Validation Strategy

Validation checks:

- At least one contact method exists.
- Email format is valid.
- Phone numbers normalize to 10 digits when present.
- `crm_status` maps to the allowed GrowEasy enum.
- `data_source` maps to the allowed GrowEasy enum or remains blank.
- `created_at` is JavaScript Date compatible.
- Duplicate contacts are marked for review.

## Performance

- Preview parsing is incremental.
- Backend processing is batched.
- Parsed leads table is virtualized so large datasets do not render every row at once.

