import Papa, { ParseResult } from "papaparse";
import type { CsvRow } from "../types";

type ProgressCallback = (progress: number, rowsParsed: number) => void;

function compactRows(rows: CsvRow[]) {
  return rows.filter((row) => Object.values(row).some((value) => String(value ?? "").trim()));
}

export function parseCsvText(text: string, onProgress?: ProgressCallback): Promise<{ rows: CsvRow[]; headers: string[] }> {
  return new Promise((resolve, reject) => {
    const rows: CsvRow[] = [];
    let headers: string[] = [];

    if (/^\s*<!doctype html/i.test(text) || /^\s*<html/i.test(text)) {
      reject(new Error("Expected a CSV file but received HTML. Check the file URL or deployment routing."));
      return;
    }

    Papa.parse<CsvRow>(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim(),
      chunk: (result: ParseResult<CsvRow>) => {
        if (!result?.data) return;
        rows.push(...compactRows(result.data));
        headers = result.meta?.fields ?? headers;
        const cursor = result.meta?.cursor ?? 0;
        const progress = text.length ? Math.min(99, Math.round((cursor / text.length) * 100)) : 99;
        onProgress?.(progress, rows.length);
      },
      complete: (result?: ParseResult<CsvRow>) => {
        headers = result?.meta?.fields ?? headers;
        onProgress?.(100, rows.length);
        resolve({ rows, headers });
      },
      error: reject,
    });
  });
}

export async function parseCsvFile(file: File, onProgress?: ProgressCallback): Promise<{ rows: CsvRow[]; headers: string[] }> {
  return parseCsvText(await file.text(), onProgress);
}

export async function parseCsvFromUrl(url: string, onProgress?: ProgressCallback) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Unable to load sample CSV: ${response.statusText}`);
  }
  const text = await response.text();
  return parseCsvText(text, onProgress);
}
