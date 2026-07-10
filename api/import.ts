import type { VercelRequest, VercelResponse } from "@vercel/node";
import formidable from "formidable";
import fs from "node:fs/promises";
import Papa from "papaparse";

type CrmField =
  | "created_at"
  | "name"
  | "email"
  | "country_code"
  | "mobile_without_country_code"
  | "company"
  | "city"
  | "state"
  | "country"
  | "lead_owner"
  | "crm_status"
  | "data_source"
  | "possession_time"
  | "description"
  | "crm_note";

type CsvRow = Record<string, string>;
type MappingSuggestion = {
  sourceColumn: string;
  targetField: CrmField | "";
  confidence: "High" | "Medium" | "Low";
  score: number;
  reason: string;
};

type LeadRecord = Record<CrmField, string>;

const crmFields: CrmField[] = [
  "created_at",
  "name",
  "email",
  "country_code",
  "mobile_without_country_code",
  "company",
  "city",
  "state",
  "country",
  "lead_owner",
  "crm_status",
  "data_source",
  "possession_time",
  "description",
  "crm_note",
];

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
  possession_time: ["possession", "possession time", "handover", "move in", "timeline"],
  description: ["description", "details", "additional description", "requirement"],
  crm_note: ["note", "comment", "remark", "remarks", "message"],
};

const statusMap: Record<string, string> = {
  hot: "GOOD_LEAD_FOLLOW_UP",
  warm: "GOOD_LEAD_FOLLOW_UP",
  "new lead": "GOOD_LEAD_FOLLOW_UP",
  new: "GOOD_LEAD_FOLLOW_UP",
  "did not connect": "DID_NOT_CONNECT",
  contacted: "DID_NOT_CONNECT",
  qualified: "GOOD_LEAD_FOLLOW_UP",
  "follow up": "GOOD_LEAD_FOLLOW_UP",
  "site visit": "GOOD_LEAD_FOLLOW_UP",
  cold: "BAD_LEAD",
  bad: "BAD_LEAD",
  closed: "SALE_DONE",
  sale: "SALE_DONE",
  "sale done": "SALE_DONE",
  GOOD_LEAD_FOLLOW_UP: "GOOD_LEAD_FOLLOW_UP",
  DID_NOT_CONNECT: "DID_NOT_CONNECT",
  BAD_LEAD: "BAD_LEAD",
  SALE_DONE: "SALE_DONE",
};

const sourceMap: Record<string, string> = {
  "leads on demand": "leads_on_demand",
  facebook: "leads_on_demand",
  "facebook leads": "leads_on_demand",
  google: "leads_on_demand",
  web: "leads_on_demand",
  "web form": "leads_on_demand",
  "meridian tower": "meridian_tower",
  "eden park": "eden_park",
  "varah swamy": "varah_swamy",
  "sarjapur plots": "sarjapur_plots",
  leads_on_demand: "leads_on_demand",
  meridian_tower: "meridian_tower",
  eden_park: "eden_park",
  varah_swamy: "varah_swamy",
  sarjapur_plots: "sarjapur_plots",
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /(?:\+?\d[\d\s().-]{7,}\d)/;
const datePattern = /\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/;

export const config = {
  api: {
    bodyParser: false,
  },
};

function parseForm(request: VercelRequest) {
  const form = formidable({
    maxFileSize: 5 * 1024 * 1024,
    multiples: false,
  });

  return new Promise<{ fields: formidable.Fields; files: formidable.Files }>((resolve, reject) => {
    form.parse(request, (error, fields, files) => {
      if (error) reject(error);
      else resolve({ fields, files });
    });
  });
}

function firstValue<T>(value: T | T[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parseCsv(text: string) {
  const parsed = Papa.parse<CsvRow>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
  });

  if (parsed.errors.length) {
    throw new Error(parsed.errors.map((error) => error.message).join("; "));
  }

  return {
    headers: parsed.meta.fields ?? [],
    rows: parsed.data.filter((row) => Object.values(row).some((value) => String(value ?? "").trim())),
  };
}

function chunkRows(rows: CsvRow[], batchSize: number) {
  const batches: CsvRow[][] = [];
  for (let index = 0; index < rows.length; index += batchSize) {
    batches.push(rows.slice(index, index + batchSize));
  }
  return batches;
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[_-]/g, " ").replace(/\s+/g, " ").trim();
}

function confidenceFor(score: number) {
  if (score >= 0.76) return "High";
  if (score >= 0.45) return "Medium";
  return "Low";
}

function valueScore(field: CrmField, values: string[]) {
  if (!values.length) return 0;
  const matches = values.filter((value) => {
    if (field === "email") return emailPattern.test(value);
    if (field === "country_code") return /^\+?\d{1,4}$/.test(value.trim());
    if (field === "mobile_without_country_code") return phonePattern.test(value);
    if (field === "created_at") return datePattern.test(value);
    if (field === "crm_status") return /new|hot|warm|cold|follow|contact|qualified|visit|sale|bad/i.test(value);
    return false;
  }).length;
  return matches / values.length;
}

function suggestMappings(headers: string[], rows: CsvRow[]): MappingSuggestion[] {
  const usedFields = new Set<CrmField>();

  return headers.map((sourceColumn) => {
    const normalizedHeader = normalize(sourceColumn);
    const values = rows.map((row) => row[sourceColumn]?.trim() ?? "").filter(Boolean).slice(0, 8);
    const best = crmFields
      .filter((field) => !usedFields.has(field))
      .map((field) => {
        const hints = keywordHints[field];
        const keywordScore = hints.some((hint) => normalizedHeader === hint)
          ? 1
          : hints.some((hint) => normalizedHeader.includes(hint))
            ? 0.78
            : hints.some((hint) => hint.includes(normalizedHeader))
              ? 0.62
              : 0;
        const sampleScore = valueScore(field, values);
        return { field, score: Math.max(keywordScore, sampleScore * 0.9), keywordScore, sampleScore };
      })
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
    return {
      sourceColumn,
      targetField: best.field,
      confidence: confidenceFor(best.score),
      score: Number(best.score.toFixed(2)),
      reason:
        best.sampleScore > best.keywordScore
          ? "Sample values match the expected field format."
          : "Header text matches a known CRM field pattern.",
    };
  });
}

function emptyLead(): LeadRecord {
  return Object.fromEntries(crmFields.map((field) => [field, ""])) as LeadRecord;
}

function normalizePhone(value: string, fallbackCountryCode: string) {
  const raw = value.replace(/[^\d+]/g, "");
  const digits = raw.replace(/\D/g, "");
  if (!digits) return { countryCode: fallbackCountryCode, mobile: "" };
  if (raw.startsWith("+91") && digits.length >= 12) return { countryCode: "+91", mobile: digits.slice(-10) };
  if (digits.startsWith("91") && digits.length === 12) return { countryCode: "+91", mobile: digits.slice(-10) };
  if (digits.length > 10) return { countryCode: `+${digits.slice(0, digits.length - 10)}`, mobile: digits.slice(-10) };
  return { countryCode: fallbackCountryCode, mobile: digits };
}

function mapRow(row: CsvRow, mappings: MappingSuggestion[]) {
  const lead = emptyLead();
  for (const mapping of mappings) {
    if (!mapping.targetField) continue;
    const value = (row[mapping.sourceColumn] ?? "").trim();
    if (!value) continue;
    if (mapping.targetField === "email") lead.email = value.toLowerCase();
    else if (mapping.targetField === "crm_status") lead.crm_status = statusMap[value] ?? statusMap[value.toLowerCase()] ?? "";
    else if (mapping.targetField === "data_source") lead.data_source = sourceMap[value] ?? sourceMap[value.toLowerCase()] ?? "";
    else lead[mapping.targetField] = value;
  }
  if (lead.mobile_without_country_code) {
    const phone = normalizePhone(lead.mobile_without_country_code, lead.country_code || "+91");
    lead.country_code = phone.countryCode;
    lead.mobile_without_country_code = phone.mobile;
  }
  return lead;
}

function processRows(rows: CsvRow[], mappings: MappingSuggestion[], offset: number, seenContacts: Set<string>) {
  const averageMappingScore =
    mappings.length === 0 ? 0 : mappings.reduce((sum, mapping) => sum + mapping.score, 0) / mappings.length;

  return rows.map((row, index) => {
    const lead = mapRow(row, mappings);
    const issues: string[] = [];
    if (!lead.email && !lead.mobile_without_country_code) issues.push("Missing email or mobile number");
    if (lead.email && !emailPattern.test(lead.email)) issues.push("Invalid email format");
    if (lead.mobile_without_country_code && !/^\d{10}$/.test(lead.mobile_without_country_code)) {
      issues.push("Mobile number should be 10 digits");
    }
    if (!lead.name) issues.push("Missing lead name");
    if (!lead.crm_status) issues.push("Missing or unsupported CRM status");
    if (lead.created_at && Number.isNaN(new Date(lead.created_at).getTime())) {
      issues.push("created_at is not JavaScript Date compatible");
    }

    const contactKey = lead.email || `${lead.country_code}${lead.mobile_without_country_code}`;
    if (contactKey && seenContacts.has(contactKey)) issues.push("Possible duplicate contact");
    if (contactKey) seenContacts.add(contactKey);

    const state = issues.some((issue) => issue.includes("Missing email or mobile") || issue.includes("Invalid email"))
      ? "Skipped"
      : issues.length
        ? "Needs Review"
        : "Imported";
    let confidence = Math.round(averageMappingScore * 100);
    if (lead.email || lead.mobile_without_country_code) confidence += 10;
    if (lead.name) confidence += 5;
    confidence = Math.max(0, Math.min(99, confidence - issues.length * 15));

    return {
      id: `${offset + index + 1}-${contactKey || "empty"}`,
      rowNumber: offset + index + 2,
      original: row,
      lead,
      state,
      issues,
      confidence,
    };
  });
}

function buildSummary(records: ReturnType<typeof processRows>) {
  const issueCounts = new Map<string, number>();
  for (const record of records) {
    for (const issue of record.issues) issueCounts.set(issue, (issueCounts.get(issue) ?? 0) + 1);
  }
  return {
    totalRows: records.length,
    imported: records.filter((record) => record.state === "Imported").length,
    needsReview: records.filter((record) => record.state === "Needs Review").length,
    skipped: records.filter((record) => record.state === "Skipped").length,
    confidence: records.length
      ? Math.round(records.reduce((sum, record) => sum + record.confidence, 0) / records.length)
      : 0,
    commonIssue: [...issueCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "No major issues detected",
  };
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
      const records = processRows(rows, mappings, offset, seenContacts);
      return { records, retries: attempts };
    } catch (error) {
      attempts += 1;
      if (attempts > maxRetries) throw error;
    }
  }

  return { records: [], retries: attempts };
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    const { fields, files } = await parseForm(request);
    const file = firstValue(files.file);

    if (!file) {
      response.status(400).json({ error: "CSV file is required." });
      return;
    }

    const csvText = await fs.readFile(file.filepath, "utf-8");
    const { headers, rows } = parseCsv(csvText);
    const mappingField = firstValue(fields.mappings);
    const userMappings = mappingField ? (JSON.parse(String(mappingField)) as MappingSuggestion[]) : null;
    const mappings = userMappings?.length ? userMappings : suggestMappings(headers, rows);
    const batches = chunkRows(rows, 100);
    const seenContacts = new Set<string>();
    let retries = 0;
    const records = batches.flatMap((batch, batchIndex) => {
      const result = processBatchWithRetry(batch, mappings, batchIndex * 100, seenContacts);
      retries += result.retries;
      return result.records;
    });

    response.status(200).json({
      mappings,
      records,
      summary: buildSummary(records),
      meta: {
        fileName: file.originalFilename ?? "upload.csv",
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
}
