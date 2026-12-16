import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listGoogleSheetsAnalyses, syncAnalysisToGoogleSheets } from "@/lib/google-sheets-sync.server";
import { sortVacancies } from "@/lib/vacancy-comparison";

const analysis = {
  analysis_id: "8163c208-e0ff-4aba-a3d6-9999955d2bcd",
  demo_session_id: "39f3507d-45a4-4908-9997-4196b3bc9d2c",
  created_at: "2026-12-15T18:18:20.412071+00:00",
  match_score: 65,
  result: {
    vacancy_title: "Разработчик",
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
      action: "sync",
      demo_session_id: analysis.demo_session_id,
      vacancy_title: "Разработчик",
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

  it.each(['{"success":false}', '{"ok":true}', 'OK', ''])("rejects unconfirmed sync despite HTTP 200: %s", async (body) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body)));
    expect((await syncAnalysisToGoogleSheets(analysis)).success).toBe(false);
  });

  it("reads only the requested session through the Sheets list action", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"success":true,"items":[]}'));
    vi.stubGlobal("fetch", fetchMock);
    await expect(listGoogleSheetsAnalyses(analysis.demo_session_id)).resolves.toEqual({ success: true, items: [] });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ action: "list", token: "test-token", demo_session_id: analysis.demo_session_id });
  });

  it.each(['{"success":false,"items":[]}', '{"success":true}', 'not JSON'])("returns list errors without fallback: %s", async (body) => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(body));
    vi.stubGlobal("fetch", fetchMock);
    expect((await listGoogleSheetsAnalyses(analysis.demo_session_id)).success).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects rows belonging to another demo session", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ success: true, items: [{
      ...analysis.result, ...analysis, demo_session_id: "00000000-0000-4000-8000-000000000000",
    }] })));
    expect((await listGoogleSheetsAnalyses(analysis.demo_session_id)).success).toBe(false);
  });

  it("sorts the best score first without changing scores or input", () => {
    const low = { ...analysis.result, analysis_id: analysis.analysis_id, created_at: analysis.created_at, match_score: 65 };
    const high = { ...low, match_score: 90 };
    const items = [low, high];
    expect(sortVacancies(items).map((item) => item.match_score)).toEqual([90, 65]);
    expect(items.map((item) => item.match_score)).toEqual([65, 90]);
  });
});
