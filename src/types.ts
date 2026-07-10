export type CrmField =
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

export type MappingConfidence = "High" | "Medium" | "Low";

export type ReviewState = "Imported" | "Needs Review" | "Skipped";

export type CsvRow = Record<string, string>;

export interface FieldDefinition {
  field: CrmField;
  label: string;
  description: string;
}

export interface MappingSuggestion {
  sourceColumn: string;
  targetField: CrmField | "";
  confidence: MappingConfidence;
  score: number;
  reason: string;
}

export interface LeadRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: string;
  crm_note: string;
  data_source: string;
  possession_time: string;
  description: string;
}

export interface ProcessedLead {
  id: string;
  rowNumber: number;
  original: CsvRow;
  lead: LeadRecord;
  state: ReviewState;
  issues: string[];
  confidence: number;
}

export interface ImportSummary {
  totalRows: number;
  imported: number;
  needsReview: number;
  skipped: number;
  confidence: number;
  commonIssue: string;
}
