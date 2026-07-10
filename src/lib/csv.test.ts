import { describe, expect, it } from "vitest";
import { parseCsvText } from "./csv";

describe("parseCsvText", () => {
  it("parses CSV text with chunk progress without requiring complete result metadata", async () => {
    const progress: Array<{ percent: number; rows: number }> = [];

    const result = await parseCsvText(
      "Name,Email,Phone\nRiya,riya@example.com,9876543210\nArjun,arjun@example.com,9988776655\n",
      (percent, rows) => progress.push({ percent, rows }),
    );

    expect(result.headers).toEqual(["Name", "Email", "Phone"]);
    expect(result.rows).toHaveLength(2);
    expect(progress.at(-1)).toEqual({ percent: 100, rows: 2 });
  });

  it("returns a helpful error when a deployed route returns HTML instead of CSV", async () => {
    await expect(parseCsvText("<!doctype html><html></html>")).rejects.toThrow("Expected a CSV file");
  });
});

