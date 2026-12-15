import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { syncAnalysisToGoogleSheets } from "@/lib/google-sheets-sync.server";

const analysis = {
  analysis_id: "8163c208-e0ff-4aba-a3d6-9999955d2bcd",
  created_at: "2026-12-15T18:18:20.412071+00:00",
  match_score: 65,
  result: {
    skills_score: 75,
    experience_score: 70,
    responsibilities_score: 50,
    domain_score: 40,
  },
};

describe("syncAnalysisToGoogleSheets", () => {
  beforeEach(() => {
    vi.stubEnv("GOOGLE_SHEETS_WEBHOOK_URL", "https://script.google.com/macros/s/test/exec");
    vi.stubEnv("GOOGLE_SHEETS_SECRET", "test-token");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends the completed analysis scores and token to the configured webhook", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"success":true}', { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(syncAnalysisToGoogleSheets(analysis)).resolves.toEqual({ success: true });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(JSON.parse(String(init?.body))).toEqual({
      token: "test-token",
      analysis_id: analysis.analysis_id,
      created_at: analysis.created_at,
      match_score: 65,
      skills_score: 75,
      experience_score: 70,
      responsibilities_score: 50,
      domain_score: 40,
      status: "completed",
    });
  });

  it("returns an integration error instead of throwing when the webhook fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Unavailable", { status: 500 })));

    await expect(syncAnalysisToGoogleSheets(analysis)).resolves.toEqual({
      success: false,
      error: "Не удалось отправить результат в Google Sheets",
    });
  });
});
