import { z } from "zod";
import { allowedCrmStatuses, allowedDataSources, emptyLeadRecord } from "./crmSchema";
import type { CrmField, CsvRow, ImportSummary, LeadRecord, MappingSuggestion, ProcessedLead } from "../types";

const emailSchema = z.string().email();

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
};

function clean(value: string | undefined) {
  return (value ?? "").trim();
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function normalizePhoneParts(value: string, fallbackCountryCode: string) {
  const raw = value.replace(/[^\d+]/g, "");
  const digits = raw.replace(/\D/g, "");

  if (!digits) {
    return { countryCode: fallbackCountryCode, mobile: "" };
  }

  if (raw.startsWith("+91") && digits.length >= 12) {
    return { countryCode: "+91", mobile: digits.slice(-10) };
  }

  if (digits.startsWith("91") && digits.length === 12) {
    return { countryCode: "+91", mobile: digits.slice(-10) };
  }

  if (digits.length > 10) {
    return { countryCode: `+${digits.slice(0, digits.length - 10)}`, mobile: digits.slice(-10) };
  }

  return { countryCode: fallbackCountryCode, mobile: digits };
}

function normalizeStatus(value: string) {
  const key = value.toLowerCase().trim();
  return statusMap[key] ?? (allowedCrmStatuses.includes(value as never) ? value : "");
}

function normalizeDataSource(value: string) {
  const key = value.toLowerCase().trim();
  return sourceMap[key] ?? (allowedDataSources.includes(value as never) ? value : "");
}

function normalizeDate(value: string) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : value;
}

function mapRow(row: CsvRow, mappings: MappingSuggestion[]): LeadRecord {
  const lead: LeadRecord = { ...emptyLeadRecord };

  for (const mapping of mappings) {
    if (!mapping.targetField) continue;
    const value = clean(row[mapping.sourceColumn]);
    if (!value) continue;

    const field = mapping.targetField as CrmField;
    if (field === "email") lead.email = normalizeEmail(value);
    else if (field === "crm_status") lead.crm_status = normalizeStatus(value);
    else if (field === "data_source") lead.data_source = normalizeDataSource(value);
    else if (field === "created_at") lead.created_at = normalizeDate(value);
    else lead[field] = value;
  }

  if (lead.mobile_without_country_code) {
    const phoneParts = normalizePhoneParts(
      lead.mobile_without_country_code,
      lead.country_code || "+91",
    );
    lead.country_code = phoneParts.countryCode;
    lead.mobile_without_country_code = phoneParts.mobile;
  }

  return lead;
}

function confidenceFor(lead: LeadRecord, issues: string[], mappingScore: number) {
  let score = Math.round(mappingScore * 100);
  if (lead.email || lead.mobile_without_country_code) score += 10;
  if (lead.name) score += 5;
  score -= issues.length * 15;
  return Math.max(0, Math.min(99, score));
}

function validateLead(lead: LeadRecord) {
  const issues: string[] = [];

  if (!lead.email && !lead.mobile_without_country_code) {
    issues.push("Missing email or mobile number");
  }

  if (lead.email && !emailSchema.safeParse(lead.email).success) {
    issues.push("Invalid email format");
  }

  if (lead.mobile_without_country_code && !/^\d{10}$/.test(lead.mobile_without_country_code)) {
    issues.push("Mobile number should be 10 digits");
  }

  if (!lead.name) {
    issues.push("Missing lead name");
  }

  if (!lead.crm_status) {
    issues.push("Missing or unsupported CRM status");
  }

  if (lead.created_at && Number.isNaN(new Date(lead.created_at).getTime())) {
    issues.push("created_at is not JavaScript Date compatible");
  }

  return issues;
}

export function processRows(
  rows: CsvRow[],
  mappings: MappingSuggestion[],
  options: { rowOffset?: number; seenContacts?: Set<string> } = {},
): ProcessedLead[] {
  const averageMappingScore =
    mappings.length === 0 ? 0 : mappings.reduce((sum, mapping) => sum + mapping.score, 0) / mappings.length;
  const seenContacts = options.seenContacts ?? new Set<string>();
  const rowOffset = options.rowOffset ?? 0;

  return rows.map((row, index) => {
    const lead = mapRow(row, mappings);
    const issues = validateLead(lead);
    const contactKey = lead.email || `${lead.country_code}${lead.mobile_without_country_code}`;

    if (contactKey && seenContacts.has(contactKey)) {
      issues.push("Possible duplicate contact");
    }

    if (contactKey) seenContacts.add(contactKey);

    const state =
      issues.some((issue) => issue.includes("Missing email or mobile") || issue.includes("Invalid email"))
        ? "Skipped"
        : issues.length > 0
          ? "Needs Review"
          : "Imported";

    return {
      id: `${index + 1}-${contactKey || "empty"}`,
      rowNumber: rowOffset + index + 2,
      original: row,
      lead,
      state,
      issues,
      confidence: confidenceFor(lead, issues, averageMappingScore),
    };
  });
}

export function buildSummary(records: ProcessedLead[]): ImportSummary {
  const issueCounts = new Map<string, number>();

  for (const record of records) {
    for (const issue of record.issues) {
      issueCounts.set(issue, (issueCounts.get(issue) ?? 0) + 1);
    }
  }

  const commonIssue =
    [...issueCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "No major issues detected";
  const confidence =
    records.length === 0
      ? 0
      : Math.round(records.reduce((sum, record) => sum + record.confidence, 0) / records.length);

  return {
    totalRows: records.length,
    imported: records.filter((record) => record.state === "Imported").length,
    needsReview: records.filter((record) => record.state === "Needs Review").length,
    skipped: records.filter((record) => record.state === "Skipped").length,
    confidence,
    commonIssue,
  };
}
