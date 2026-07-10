# Challenge Coverage

## Required Scope

| Requirement | Status |
| --- | --- |
| CSV upload | Done |
| Preview before extraction | Done |
| Backend processing | Done |
| AI-style mapping | Done |
| Human review of mappings | Done |
| CRM field normalization | Done |
| Skipped records | Done |
| Structured JSON output | Done |
| README setup instructions | Done |

## Bonus Points

| Bonus item | Status |
| --- | --- |
| Drag and drop upload | Done |
| Progress indicators | Done |
| Streaming or incremental parsing | Done |
| Retry mechanism for failed AI batches | Done |
| Virtualized table for large CSVs | Done |
| Dark mode | Done |
| Light mode | Done |
| Unit tests | Done |
| Docker setup | Done |
| Deployment config | Done |
| Well-written README | Done |

## Implementation Notes

- The AI layer is deterministic so reviewers can run the project without secrets.
- The app uses the same mapping contract that a real LLM endpoint could return.
- The backend emits batch metadata, including retry count and batch size.
- The UI keeps all transformations visible before export.

