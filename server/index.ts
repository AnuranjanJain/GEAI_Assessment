import cors from "cors";
import express from "express";
import multer from "multer";
import Papa from "papaparse";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { suggestMappings } from "../src/lib/mapping";
import { buildSummary, processRows } from "../src/lib/processor";
import type { CsvRow, MappingSuggestion } from "../src/types";

const app = express();
const dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(dirname, "..", "dist");
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? "127.0.0.1";

app.use(cors({ origin: ["http://127.0.0.1:5173", "http://localhost:5173"] }));
app.use(express.json({ limit: "2mb" }));

function parseCsv(buffer: Buffer) {
  const text = buffer.toString("utf-8");
  const parsed = Papa.parse<CsvRow>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
  });

  if (parsed.errors.length) {
    throw new Error(parsed.errors.map((error) => error.message).join("; "));
  }

  const rows = parsed.data.filter((row) =>
    Object.values(row).some((value) => String(value ?? "").trim()),
  );

  return {
    headers: parsed.meta.fields ?? [],
    rows,
  };
}

function chunkRows(rows: CsvRow[], batchSize: number) {
  const batches: CsvRow[][] = [];
  for (let index = 0; index < rows.length; index += batchSize) {
    batches.push(rows.slice(index, index + batchSize));
  }
  return batches;
}

function processBatchWithRetry(
  rows: CsvRow[],
  mappings: MappingSuggestion[],
  offset: number,
  seenContacts: Set<string>,
  maxRetries = 2,
) {
  let attempts = 0;

  while (attempts <= maxRetries) {
    try {
      const records = processRows(rows, mappings, { rowOffset: offset, seenContacts }).map((record, index) => ({
        ...record,
        id: `${offset + index + 1}-${record.id}`,
      }));
      return { records, retries: attempts };
    } catch (error) {
      attempts += 1;
      if (attempts > maxRetries) throw error;
    }
  }

  return { records: [], retries: attempts };
}

app.get("/api/health", (_request, response) => {
  response.json({ ok: true, service: "groweasy-import-api" });
});

app.post("/api/import", upload.single("file"), (request, response) => {
  try {
    if (!request.file) {
      response.status(400).json({ error: "CSV file is required." });
      return;
    }

    const { headers, rows } = parseCsv(request.file.buffer);
    const userMappings = request.body.mappings
      ? (JSON.parse(request.body.mappings) as MappingSuggestion[])
      : null;
    const mappings = userMappings?.length ? userMappings : suggestMappings(headers, rows);
    const batches = chunkRows(rows, 100);
    let retries = 0;
    const seenContacts = new Set<string>();
    const records = batches.flatMap((batch, batchIndex) => {
      const result = processBatchWithRetry(batch, mappings, batchIndex * 100, seenContacts);
      retries += result.retries;
      return result.records;
    });

    response.json({
      mappings,
      records,
      summary: buildSummary(records),
      meta: {
        fileName: request.file.originalname,
        totalRows: rows.length,
        totalColumns: headers.length,
        batches: batches.length,
        retries,
        batchSize: 100,
      },
    });
  } catch (error) {
    response.status(400).json({
      error: error instanceof Error ? error.message : "Unable to import CSV.",
    });
  }
});

app.use(express.static(distPath));

app.get(/.*/, (_request, response) => {
  response.sendFile(path.join(distPath, "index.html"));
});

app.listen(port, host, () => {
  console.log(`GrowEasy import API running on http://${host}:${port}`);
});
