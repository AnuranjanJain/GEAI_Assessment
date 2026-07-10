# How It Works

GrowEasy AI Import Studio is built around a safe import workflow: preview first, process after confirmation, and never hide transformations from the user.

## Workflow

```mermaid
flowchart LR
    A["CSV upload or sample"] --> B["Incremental parser"]
    B --> C["Raw preview"]
    C --> D["Confirm Import"]
    D --> E["Express /api/import"]
    E --> F["AI-style mapping"]
    F --> G["Row validation"]
    G --> H["Imported leads"]
    G --> I["Needs review"]
    G --> J["Skipped rows"]
    H --> K["CSV / JSON export"]
```

## User Journey

1. The user uploads a CSV or loads a sample dataset.
2. The frontend parses the file incrementally and shows progress.
3. The user sees the raw preview before any extraction.
4. The user clicks **Confirm Import**.
5. The frontend sends the CSV to the backend as multipart form data.
6. The backend suggests mappings and processes records in batches.
7. The app displays mapping confidence, parsed leads, skipped rows, and summary metrics.
8. The user exports clean CRM-ready records.

## Row States

| State | Meaning |
| --- | --- |
| Imported | Safe to use as a CRM lead |
| Needs Review | Usable contact exists, but one or more fields need attention |
| Skipped | Missing required contact data or invalid email |

## Why Confirmation Matters

The assignment asks for preview before extraction. The app follows that explicitly: upload only creates a raw preview, while backend extraction begins only after the user confirms import.

