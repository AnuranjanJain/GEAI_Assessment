import { describe, expect, it } from "vitest";
import { processRows } from "./processor";
import type { MappingSuggestion } from "../types";

const mappings: MappingSuggestion[] = [
  { sourceColumn: "Name", targetField: "name", confidence: "High", score: 1, reason: "test" },
  { sourceColumn: "Email", targetField: "email", confidence: "High", score: 1, reason: "test" },
  { sourceColumn: "Phone", targetField: "mobile_without_country_code", confidence: "High", score: 1, reason: "test" },
  { sourceColumn: "Status", targetField: "crm_status", confidence: "High", score: 1, reason: "test" },
  { sourceColumn: "Source", targetField: "data_source", confidence: "High", score: 1, reason: "test" },
];

describe("processRows", () => {
  it("normalizes contact fields and allowed enum values", () => {
    const [record] = processRows(
      [
        {
          Name: "Riya Sharma",
          Email: "RIYA@EXAMPLE.COM",
          Phone: "+91 98765 43210",
          Status: "follow up",
          Source: "leads on demand",
        },
      ],
      mappings,
    );

    expect(record.state).toBe("Imported");
    expect(record.lead.email).toBe("riya@example.com");
    expect(record.lead.country_code).toBe("+91");
    expect(record.lead.mobile_without_country_code).toBe("9876543210");
    expect(record.lead.crm_status).toBe("GOOD_LEAD_FOLLOW_UP");
    expect(record.lead.data_source).toBe("leads_on_demand");
  });

  it("skips rows that have no usable contact method", () => {
    const [record] = processRows([{ Name: "No Contact", Email: "", Phone: "", Status: "follow up", Source: "" }], mappings);

    expect(record.state).toBe("Skipped");
    expect(record.issues).toContain("Missing email or mobile number");
  });

  it("tracks duplicate contacts across batched calls when a shared set is passed", () => {
    const seenContacts = new Set<string>();

    processRows([{ Name: "First", Email: "same@example.com", Phone: "", Status: "follow up", Source: "" }], mappings, {
      seenContacts,
    });

    const [duplicate] = processRows(
      [{ Name: "Second", Email: "same@example.com", Phone: "", Status: "follow up", Source: "" }],
      mappings,
      { seenContacts, rowOffset: 100 },
    );

    expect(duplicate.rowNumber).toBe(102);
    expect(duplicate.state).toBe("Needs Review");
    expect(duplicate.issues).toContain("Possible duplicate contact");
  });
});

