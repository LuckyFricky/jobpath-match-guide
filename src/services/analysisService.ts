import type { AnalysisResultData, SavedAnalysis } from "@/types/analysis";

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
export async function analyzeMatch(analysisId: string): Promise<AnalysisResultData> {
  let response: Response;
  try {
    response = await fetch("/api/public/analyses-demo-analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ analysis_id: analysisId, demo_session_id: getDemoSessionId() }),
    });
  } catch {
    throw new SaveAnalysisError("Не удалось связаться с сервером. Проверьте подключение к интернету", "network");
  }
  if (!response.ok) {
    throw new SaveAnalysisError("Не удалось выполнить анализ. Попробуйте позже", "server");
  }
  const body = await response.json() as { success?: boolean; result?: AnalysisResultData };
  if (body.success !== true || !body.result) {
    throw new SaveAnalysisError("Не удалось получить результат анализа. Попробуйте ещё раз", "unexpected");
  }
  return body.result;
}

/** Возвращает текст ошибки или null, если поле заполнено корректно. */
export function validateText(value: string, emptyMessage: string): string | null {
  const length = value.trim().length;
  if (length === 0) return emptyMessage;
  if (length < MIN_TEXT_LENGTH) return `Минимум ${MIN_TEXT_LENGTH} символов (сейчас ${length})`;
  return null;
}
