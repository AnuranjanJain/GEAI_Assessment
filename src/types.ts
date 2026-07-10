export type CrmField =
  | "name"
  | "email"
  | "mobile_country_code"
  | "mobile_without_country_code"
  | "company"
  | "city"
  | "crm_status"
  | "data_source"
  | "crm_note"
  | "created_at";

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
  name: string;
  email: string;
  mobile_country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  crm_status: string;
  data_source: string;
  crm_note: string;
  created_at: string;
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

