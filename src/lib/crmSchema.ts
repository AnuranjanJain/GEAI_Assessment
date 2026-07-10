import type { CrmField, FieldDefinition } from "../types";

export const fieldDefinitions: FieldDefinition[] = [
  {
    field: "created_at",
    label: "Created At",
    description: "Lead creation date",
  },
  {
    field: "name",
    label: "Name",
    description: "Lead name",
  },
  {
    field: "email",
    label: "Email",
    description: "Lead email address",
  },
  {
    field: "country_code",
    label: "Country Code",
    description: "Country calling code, such as +91",
  },
  {
    field: "mobile_without_country_code",
    label: "Mobile Number",
    description: "Normalized mobile number without country code",
  },
  {
    field: "company",
    label: "Company / Project",
    description: "Company, builder, project, or property name",
  },
  {
    field: "city",
    label: "City",
    description: "City",
  },
  {
    field: "state",
    label: "State",
    description: "State",
  },
  {
    field: "country",
    label: "Country",
    description: "Country",
  },
  {
    field: "lead_owner",
    label: "Lead Owner",
    description: "Lead owner email or name",
  },
  {
    field: "crm_status",
    label: "CRM Status",
    description: "Allowed lead status",
  },
  {
    field: "crm_note",
    label: "CRM Note",
    description: "Notes, remarks, requirements, or comments",
  },
  {
    field: "data_source",
    label: "Data Source",
    description: "Allowed lead source",
  },
  {
    field: "possession_time",
    label: "Possession Time",
    description: "Property possession time",
  },
  {
    field: "description",
    label: "Description",
    description: "Additional description",
  },
];

export const crmFieldOptions: Array<{ value: CrmField | ""; label: string }> = [
  { value: "", label: "Do not import" },
  ...fieldDefinitions.map((definition) => ({
    value: definition.field,
    label: definition.label,
  })),
];

export const emptyLeadRecord = {
  created_at: "",
  name: "",
  email: "",
  country_code: "",
  mobile_without_country_code: "",
  company: "",
  city: "",
  state: "",
  country: "",
  lead_owner: "",
  crm_status: "",
  crm_note: "",
  data_source: "",
  possession_time: "",
  description: "",
};

export const allowedCrmStatuses = [
  "GOOD_LEAD_FOLLOW_UP",
  "DID_NOT_CONNECT",
  "BAD_LEAD",
  "SALE_DONE",
] as const;

export const allowedDataSources = [
  "leads_on_demand",
  "meridian_tower",
  "eden_park",
  "varah_swamy",
  "sarjapur_plots",
] as const;
