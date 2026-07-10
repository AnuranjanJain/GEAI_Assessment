import Papa from "papaparse";
import type { CsvRow } from "../types";

export function parseCsvFile(file: File): Promise<{ rows: CsvRow[]; headers: string[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse<CsvRow>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim(),
      complete: (result) => {
        const rows = result.data.filter((row) =>
          Object.values(row).some((value) => String(value ?? "").trim()),
        );
        const headers = result.meta.fields ?? [];
        resolve({ rows, headers });
      },
      error: reject,
    });
  });
}

export async function parseCsvFromUrl(url: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Unable to load sample CSV: ${response.statusText}`);
  }
  const text = await response.text();
  const result = Papa.parse<CsvRow>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
  });

  return {
    rows: result.data.filter((row) => Object.values(row).some((value) => String(value ?? "").trim())),
    headers: result.meta.fields ?? [],
  };
}

