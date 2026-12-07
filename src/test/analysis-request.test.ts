import { describe, expect, it } from "vitest";
import { validateAnalysisRequest } from "@/lib/analysis-request";

const id = "3f2b8c1e-4a5d-4e6f-9a7b-1c2d3e4f5a6b";
const ok = "а".repeat(100);

describe("validateAnalysisRequest", () => {
  it("принимает корректный запрос", () => {
    expect(validateAnalysisRequest({ demo_session_id: id, resume_text: ok, vacancy_text: ok }).ok).toBe(true);
  });
  it("требует все три поля", () => {
    expect(validateAnalysisRequest({ demo_session_id: id, resume_text: ok }).ok).toBe(false);
  });
  it("отклоняет неверный UUID", () => {
    expect(validateAnalysisRequest({ demo_session_id: "abc", resume_text: ok, vacancy_text: ok }).ok).toBe(false);
  });
  it("минимум 100 символов после trim", () => {
    const short = "  " + "а".repeat(99) + "  ";
    expect(validateAnalysisRequest({ demo_session_id: id, resume_text: short, vacancy_text: ok }).ok).toBe(false);
  });
  it("максимум 20000 символов", () => {
    expect(validateAnalysisRequest({ demo_session_id: id, resume_text: ok, vacancy_text: "б".repeat(20001) }).ok).toBe(false);
  });
  it("тексты должны быть строками", () => {
    expect(validateAnalysisRequest({ demo_session_id: id, resume_text: 123, vacancy_text: ok }).ok).toBe(false);
  });
});
