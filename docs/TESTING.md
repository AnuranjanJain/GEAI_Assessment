# Testing Guide

## Automated Checks

Run all core checks:

```bash
npm run lint
npm test
npm run build
```

## Unit Tests

Tests are written with Vitest.

Current coverage focuses on:

- Mapping messy headers into CRM fields.
- Phone and email normalization.
- CRM status/source normalization.
- Skipping rows without contact data.
- Duplicate detection across batch-like processing.

Test files:

```text
src/lib/mapping.test.ts
src/lib/processor.test.ts
```

## Manual QA Flow

1. Run `npm run dev:full`.
2. Open `http://127.0.0.1:5173`.
3. Load **Large stress test**.
4. Confirm import.
5. Check mapping confidence.
6. Filter parsed leads by state.
7. Open skipped rows.
8. Export clean CSV and JSON.
9. Toggle light/dark mode.

## Stress Samples

The repo includes:

- `public/samples/groweasy-challenge-stress-test.csv`
- `public/samples/groweasy-large-stress-test.csv`

These include invalid dates, duplicate contacts, missing contacts, unsupported statuses/sources, alternate emails, and extra phones.

