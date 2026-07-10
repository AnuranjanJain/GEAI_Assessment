import type { CrmField, CsvRow, MappingConfidence, MappingSuggestion } from "../types";

const keywordHints: Record<CrmField, string[]> = {
  created_at: ["created", "created time", "date", "added", "added on", "timestamp"],
  name: ["name", "full name", "lead name", "customer", "client", "contact person"],
  email: ["email", "mail", "email address", "mail id", "e-mail"],
  country_code: ["country code", "dial code", "isd", "phone code"],
  mobile_without_country_code: ["phone", "mobile", "contact", "number", "whatsapp", "tel"],
  company: ["company", "project", "property", "builder", "organization", "interested project"],
  city: ["city", "location", "area", "place"],
  state: ["state", "province", "region"],
  country: ["country", "nation"],
  lead_owner: ["lead owner", "owner", "assigned", "agent", "sales owner"],
  crm_status: ["status", "stage", "lead stage", "crm status"],
  data_source: ["source", "origin", "campaign", "channel", "data origin"],
  possession_time: ["possession", "possession time", "handover", "move in"],
  description: ["description", "details", "additional description"],
  crm_note: ["note", "comment", "remark", "requirement", "message", "description"],
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /(?:\+?\d[\d\s().-]{7,}\d)/;
const datePattern = /\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/;

function normalize(value: string) {
  return value.toLowerCase().replace(/[_-]/g, " ").replace(/\s+/g, " ").trim();
}

function sampleValues(rows: CsvRow[], column: string) {
  return rows
    .map((row) => row[column]?.trim() ?? "")
    .filter(Boolean)
    .slice(0, 8);
}

function valueScore(field: CrmField, values: string[]) {
  if (values.length === 0) return 0;
  const matches = values.filter((value) => {
    if (field === "email") return emailPattern.test(value);
    if (field === "country_code") return /^\+?\d{1,4}$/.test(value.trim());
    if (field === "mobile_without_country_code") {
      return phonePattern.test(value);
    }
    if (field === "created_at") return datePattern.test(value);
    if (field === "crm_status") return /new|hot|warm|cold|follow|contact|qualified|visit/i.test(value);
    return false;
  }).length;

  return matches / values.length;
}

function confidenceFor(score: number): MappingConfidence {
  if (score >= 0.76) return "High";
  if (score >= 0.45) return "Medium";
  return "Low";
}

export function suggestMappings(headers: string[], rows: CsvRow[]): MappingSuggestion[] {
  const usedFields = new Set<CrmField>();

  return headers.map((sourceColumn) => {
    const normalizedHeader = normalize(sourceColumn);
    const values = sampleValues(rows, sourceColumn);
    const candidates = Object.entries(keywordHints).map(([field, hints]) => {
      const keywordScore = hints.some((hint) => normalizedHeader === hint)
        ? 1
        : hints.some((hint) => normalizedHeader.includes(hint))
          ? 0.78
          : hints.some((hint) => hint.includes(normalizedHeader))
            ? 0.62
            : 0;

      const sampleScore = valueScore(field as CrmField, values);
      const score = Math.max(keywordScore, sampleScore * 0.9);

      return { field: field as CrmField, score, keywordScore, sampleScore };
    });

    const best = candidates
      .filter((candidate) => !usedFields.has(candidate.field) || candidate.score > 0.88)
      .sort((a, b) => b.score - a.score)[0];

    if (!best || best.score < 0.28) {
      return {
        sourceColumn,
        targetField: "",
        confidence: "Low",
        score: 0,
        reason: "No strong CRM field match found.",
      };
    }

    usedFields.add(best.field);

    const reason =
      best.sampleScore > best.keywordScore
        ? "Sample values match the expected field format."
        : "Header text matches a known CRM field pattern.";

    return {
      sourceColumn,
      targetField: best.field,
      confidence: confidenceFor(best.score),
      score: Number(best.score.toFixed(2)),
      reason,
    };
  });
}
