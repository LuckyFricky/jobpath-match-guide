import { describe, expect, it } from "vitest";
import { computeMatchScore } from "@/lib/match-score";

describe("computeMatchScore", () => {
  it("взвешивает 0.4/0.3/0.2/0.1", () => {
    expect(computeMatchScore({ skills_score: 100, experience_score: 0, responsibilities_score: 0, domain_score: 0 })).toBe(40);
    expect(computeMatchScore({ skills_score: 0, experience_score: 0, responsibilities_score: 0, domain_score: 100 })).toBe(10);
  });
  it("округляет до целого", () => {
    // 0.4*81 + 0.3*67 + 0.2*55 + 0.1*42 = 32.4 + 20.1 + 11 + 4.2 = 67.7
    expect(computeMatchScore({ skills_score: 81, experience_score: 67, responsibilities_score: 55, domain_score: 42 })).toBe(68);
  });
});
