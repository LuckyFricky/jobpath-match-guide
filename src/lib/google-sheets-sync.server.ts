import type { SubScores } from "./match-score";
import { comparisonListSchema, sortVacancies, type VacancyComparisonItem } from "./vacancy-comparison";

export interface GoogleSheetsAnalysis {
  analysis_id: string;
  demo_session_id: string;
  created_at: string;
  match_score: number;
  result: unknown;
}

export type GoogleSheetsSyncResult = { success: true } | { success: false; error: string };

const SYNC_ERROR = "Не удалось отправить результат в Google Sheets";

function getSubScores(result: unknown): SubScores | null {
  if (!result || typeof result !== "object" || Array.isArray(result)) return null;
  const data = result as Record<string, unknown>;
  const skills_score = data["skills_score"];
  const experience_score = data["experience_score"];
  const responsibilities_score = data["responsibilities_score"];
  const domain_score = data["domain_score"];
  if (
    typeof skills_score !== "number" || !Number.isFinite(skills_score) ||
    typeof experience_score !== "number" || !Number.isFinite(experience_score) ||
    typeof responsibilities_score !== "number" || !Number.isFinite(responsibilities_score) ||
    typeof domain_score !== "number" || !Number.isFinite(domain_score)
  ) return null;
  return { skills_score, experience_score, responsibilities_score, domain_score };
}

/** Never throws: a Sheets failure must not change an already completed analysis. */
export async function syncAnalysisToGoogleSheets(
  analysis: GoogleSheetsAnalysis,
): Promise<GoogleSheetsSyncResult> {
  const url = process.env["GOOGLE_SHEETS_WEBHOOK_URL"];
  const token = process.env["GOOGLE_SHEETS_SECRET"];
  if (!url || !token) {
    console.error("Google Sheets sync is not configured");
    return { success: false, error: "Интеграция Google Sheets не настроена" };
  }

  const scores = getSubScores(analysis.result);
  if (!scores) {
    return { success: false, error: "В результате анализа нет оценок для отправки в Google Sheets" };
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        action: "sync",
        demo_session_id: analysis.demo_session_id,
        vacancy_title: analysis.result && typeof analysis.result === "object" && "vacancy_title" in analysis.result
          ? String(analysis.result.vacancy_title ?? "") : "",
        analysis_id: analysis.analysis_id,
        created_at: analysis.created_at,
        match_score: analysis.match_score,
        ...scores,
        status: "completed",
      }),
      signal: AbortSignal.timeout(20000),
    });
    // Read the body so Apps Script can report an application error with HTTP 200.
    const responseText = await response.text();
    if (!response.ok) {
      console.error(`Google Sheets sync returned HTTP ${response.status}`);
      return { success: false, error: SYNC_ERROR };
    }
    try {
      const data = JSON.parse(responseText) as unknown;
      if (!data || typeof data !== "object" || !("success" in data) || data.success !== true) {
        return { success: false, error: SYNC_ERROR };
      }
    } catch {
      return { success: false, error: SYNC_ERROR };
    }
    return { success: true };
  } catch (error) {
    console.error("Google Sheets sync request failed:", error instanceof Error ? error.name : "Unknown error");
    return { success: false, error: SYNC_ERROR };
  }
}

export async function listGoogleSheetsAnalyses(demoSessionId: string): Promise<
  { success: true; items: VacancyComparisonItem[] } | { success: false; error: string }
> {
  const url = process.env["GOOGLE_SHEETS_WEBHOOK_URL"];
  const token = process.env["GOOGLE_SHEETS_SECRET"];
  if (!url || !token) return { success: false, error: "Интеграция Google Sheets не настроена" };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "list", token, demo_session_id: demoSessionId }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error("Sheets HTTP error");
    const parsed = comparisonListSchema.safeParse(await response.json());
    if (!parsed.success) throw new Error("Sheets response error");
    if (parsed.data.items.some((item) => item.demo_session_id && item.demo_session_id !== demoSessionId)) {
      throw new Error("Sheets session mismatch");
    }
    return { success: true, items: sortVacancies(parsed.data.items) };
  } catch {
    return { success: false, error: "Не удалось загрузить сравнение из Google Sheets. Попробуйте обновить список" };
  }
}
