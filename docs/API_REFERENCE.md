# API Reference

The backend API is implemented in `server/index.ts`.

## Health Check

```http
GET /api/health
```

Example response:

```json
{
  "ok": true,
  "service": "groweasy-import-api"
}
```

## Import CSV

```http
POST /api/import
Content-Type: multipart/form-data
```

Form fields:

| Field | Required | Description |
| --- | --- | --- |
| `file` | Yes | CSV file |
| `mappings` | No | JSON string of user-reviewed mapping overrides |

Example response shape:

```json
{
  "mappings": [],
  "records": [],
  "summary": {
    "totalRows": 250,
    "imported": 180,
    "needsReview": 56,
    "skipped": 14,
    "confidence": 94,
    "commonIssue": "Missing or unsupported CRM status"
  },
  "meta": {
    "fileName": "groweasy-large-stress-test.csv",
    "totalRows": 250,
    "totalColumns": 16,
    "batches": 3,
    "retries": 0,
    "batchSize": 100
  }
}
```

## Error Response

```json
{
  "error": "CSV file is required."
}
```

