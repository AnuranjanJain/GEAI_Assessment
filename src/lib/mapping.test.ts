import { describe, expect, it } from "vitest";
import { suggestMappings } from "./mapping";

describe("suggestMappings", () => {
  it("maps messy lead headers into CRM fields", () => {
    const headers = ["Customer Full Name", "Mobile / WhatsApp", "Primary Email", "Lead Status"];
    const rows = [
      {
        "Customer Full Name": "Aarav Sharma",
        "Mobile / WhatsApp": "+91 98765 43210",
        "Primary Email": "aarav@example.com",
        "Lead Status": "follow up",
      },
    ];

    const mappings = suggestMappings(headers, rows);

    expect(mappings.find((mapping) => mapping.sourceColumn === "Customer Full Name")?.targetField).toBe("name");
    expect(mappings.find((mapping) => mapping.sourceColumn === "Mobile / WhatsApp")?.targetField).toBe(
      "mobile_without_country_code",
    );
    expect(mappings.find((mapping) => mapping.sourceColumn === "Primary Email")?.targetField).toBe("email");
    expect(mappings.find((mapping) => mapping.sourceColumn === "Lead Status")?.targetField).toBe("crm_status");
  });
});

