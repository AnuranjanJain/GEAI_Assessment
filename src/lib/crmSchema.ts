import type { CrmField, FieldDefinition } from "../types";

export const fieldDefinitions: FieldDefinition[] = [
  {
    field: "name",
    label: "Name",
    description: "Lead or customer name",
  },
  {
    field: "email",
    label: "Email",
    description: "Lead email address",
  },
  {
    field: "mobile_country_code",
    label: "Mobile Country Code",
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
    description: "City or location",
  },
  {
    field: "crm_status",
    label: "CRM Status",
    description: "Lead stage or sales status",
  },
  {
    field: "data_source",
    label: "Data Source",
    description: "Origin channel for the lead",
  },
  {
    field: "crm_note",
    label: "CRM Note",
    description: "Notes, remarks, requirements, or comments",
  },
  {
    field: "created_at",
    label: "Created At",
    description: "Lead creation date if available",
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
  name: "",
  email: "",
  mobile_country_code: "",
  mobile_without_country_code: "",
  company: "",
  city: "",
  crm_status: "",
  data_source: "",
  crm_note: "",
  created_at: "",
};

