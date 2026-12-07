import type { AnalysisResultData, SavedAnalysis } from "@/types/analysis";

export const MIN_TEXT_LENGTH = 100;
const DEMO_SESSION_KEY = "careerai_demo_session_id";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class SaveAnalysisError extends Error {
  constructor(message: string, readonly kind: "validation" | "server" | "network" | "unexpected") {
    super(message);
  }
}

/** UUID демосессии из localStorage; создаётся один раз. Вызывать только в браузере. */
export function getDemoSessionId(): string {
  if (typeof window === "undefined") throw new Error("getDemoSessionId доступен только в браузере");
  try {
    const stored = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (stored && UUID_RE.test(stored)) return stored;
    const id = crypto.randomUUID();
    window.localStorage.setItem(DEMO_SESSION_KEY, id);
    return id;
  } catch {
    // localStorage недоступен (приватный режим) — UUID только на эту загрузку страницы
    return crypto.randomUUID();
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

/** Будущий запрос к AI-анализу. Интеграция будет добавлена на следующем этапе. */
export async function analyzeMatch(_analysisId: string): Promise<AnalysisResultData> {
  throw new Error("AI-анализ ещё не подключён");
}

/** Возвращает текст ошибки или null, если поле заполнено корректно. */
export function validateText(value: string, emptyMessage: string): string | null {
  const length = value.trim().length;
  if (length === 0) return emptyMessage;
  if (length < MIN_TEXT_LENGTH) return `Минимум ${MIN_TEXT_LENGTH} символов (сейчас ${length})`;
  return null;
}
