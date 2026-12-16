import { describe, expect, it } from "vitest";
import { comparisonListSchema, vacancyTitleSchema } from "@/lib/vacancy-comparison";

describe("vacancy comparison inputs", () => {
  it("allows an omitted or empty title and trims a supplied title", () => {
    expect(vacancyTitleSchema.parse(undefined)).toBe("");
    expect(vacancyTitleSchema.parse("  ")).toBe("");
    expect(vacancyTitleSchema.parse("  Разработчик  ")).toBe("Разработчик");
  });
  it("rejects invalid or oversized titles", () => {
    expect(vacancyTitleSchema.safeParse(25).success).toBe(false);
    expect(vacancyTitleSchema.safeParse("x".repeat(201)).success).toBe(false);
  });
  it("requires explicit success and a valid list from Sheets", () => {
    expect(comparisonListSchema.safeParse({ success: true, items: [] }).success).toBe(true);
    expect(comparisonListSchema.safeParse({ success: false, items: [] }).success).toBe(false);
    expect(comparisonListSchema.safeParse({ success: true, items: [{ match_score: "90" }] }).success).toBe(false);
  });
});