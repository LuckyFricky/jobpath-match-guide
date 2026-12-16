import type { AnalysisResultData, SavedAnalysis } from "@/types/analysis";
import { comparisonListSchema, type VacancyComparisonItem } from "@/lib/vacancy-comparison";

export const MIN_TEXT_LENGTH = 100;
const DEMO_SESSION_KEY = "careerai_demo_session_id";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let sessionId: string | null = null;

export class SaveAnalysisError extends Error {
  constructor(message: string, readonly kind: "validation" | "server" | "network" | "unexpected") {
    super(message);
  }
}

/** UUID демосессии из localStorage; создаётся один раз. Вызывать только в браузере. */
export function getDemoSessionId(): string {
  if (typeof window === "undefined") throw new Error("getDemoSessionId доступен только в браузере");
  if (sessionId) return sessionId;
  try {
    const stored = window.localStorage.getItem(DEMO_SESSION_KEY);
    sessionId = stored && UUID_RE.test(stored) ? stored : crypto.randomUUID();
    window.localStorage.setItem(DEMO_SESSION_KEY, sessionId);
    return sessionId;
  } catch {
    // localStorage недоступен (приватный режим) — UUID только на эту загрузку страницы
    sessionId ??= crypto.randomUUID();
    return sessionId;
  }
}

export async function saveAnalysis(resume_text: string, vacancy_text: string): Promise<SavedAnalysis> {
  const demo_session_id = getDemoSessionId();
  let response: Response;
  try {
    response = await fetch("/api/public/analyses-demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ demo_session_id, resume_text, vacancy_text }),
    });
  } catch {
    throw new SaveAnalysisError("Не удалось связаться с сервером. Проверьте подключение к интернету", "network");
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const obj = body && typeof body === "object" ? (body as Record<string, unknown>) : null;

  if (response.status === 400) {
    const msg = typeof obj?.["error"] === "string" ? obj["error"] : "проверьте введённый текст";
    throw new SaveAnalysisError(`Некорректные данные: ${msg}`, "validation");
  }
  if (response.status >= 500) {
    throw new SaveAnalysisError("Не удалось сохранить запрос. Попробуйте позже", "server");
  }
  if (!response.ok || obj?.["success"] !== true || typeof obj["analysis_id"] !== "string" || typeof obj["status"] !== "string") {
    throw new SaveAnalysisError("Что-то пошло не так. Попробуйте ещё раз", "unexpected");
  }
  return { analysis_id: obj["analysis_id"], status: obj["status"] };
}

/** Анализ ранее сохранённого запроса через существующий серверный endpoint. */
export async function analyzeMatch(analysisId: string, vacancyTitle = ""): Promise<AnalysisResultData> {
  let response: Response;
  try {
    response = await fetch("/api/public/analyses-demo-analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ analysis_id: analysisId, demo_session_id: getDemoSessionId(), vacancy_title: vacancyTitle }),
    });
  } catch {
    throw new SaveAnalysisError("Не удалось связаться с сервером. Проверьте подключение к интернету", "network");
  }
  if (!response.ok) {
    throw new SaveAnalysisError("Не удалось выполнить анализ. Попробуйте позже", "server");
  }
  const body = await response.json() as { success?: boolean; result?: AnalysisResultData; sheets_sync?: AnalysisResultData["sheets_sync"] };
  if (body.success !== true || !body.result) {
    throw new SaveAnalysisError("Не удалось получить результат анализа. Попробуйте ещё раз", "unexpected");
  }
  return { ...body.result, ...(body.sheets_sync ? { sheets_sync: body.sheets_sync } : {}) };
}

async function readSavedData(path: string, extra: Record<string, string> = {}): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ demo_session_id: getDemoSessionId(), ...extra }),
    });
  } catch {
    throw new Error("Не удалось связаться с сервером. Проверьте подключение к интернету");
  }
  const body = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!response.ok || body?.["success"] !== true) {
    throw new Error(typeof body?.["error"] === "string" ? body["error"] : "Не удалось получить данные. Попробуйте ещё раз");
  }
  return body;
}

export async function listAnalyses(): Promise<VacancyComparisonItem[]> {
  const parsed = comparisonListSchema.safeParse(await readSavedData("/api/public/analyses-demo-compare"));
  if (!parsed.success) throw new Error("Google Sheets вернул некорректный список анализов");
  return parsed.data.items;
}

export async function openAnalysis(analysisId: string): Promise<AnalysisResultData> {
  const body = await readSavedData("/api/public/analyses-demo-result", { analysis_id: analysisId }) as { result?: AnalysisResultData };
  if (!body.result) throw new Error("Не удалось получить результат анализа");
  return body.result;
}

/** Возвращает текст ошибки или null, если поле заполнено корректно. */
export function validateText(value: string, emptyMessage: string): string | null {
  const length = value.trim().length;
  if (length === 0) return emptyMessage;
  if (length < MIN_TEXT_LENGTH) return `Минимум ${MIN_TEXT_LENGTH} символов (сейчас ${length})`;
  return null;
}
