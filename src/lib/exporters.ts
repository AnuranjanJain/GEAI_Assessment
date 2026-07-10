import Papa from "papaparse";
import type { ProcessedLead } from "../types";

function downloadFile(filename: string, contents: string, type: string) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function exportJson(records: ProcessedLead[]) {
  const payload = records.map(({ lead, state, issues, confidence, rowNumber }) => ({
    rowNumber,
    import_state: state,
    confidence,
    issues,
    ...lead,
  }));

  downloadFile("groweasy-import-result.json", JSON.stringify(payload, null, 2), "application/json");
}

export function exportCleanCsv(records: ProcessedLead[]) {
  const payload = records
    .filter((record) => record.state !== "Skipped")
    .map((record) => ({
      import_status: record.state,
      import_confidence: record.confidence,
      issues: record.issues.join("; "),
      ...record.lead,
    }));

  downloadFile("groweasy-clean-leads.csv", Papa.unparse(payload), "text/csv;charset=utf-8");
}
