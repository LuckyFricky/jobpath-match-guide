export const ANALYSIS_TEXT_MIN = 100;
export const ANALYSIS_TEXT_MAX = 20000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ValidAnalysisRequest {
  demo_session_id: string;
  resume_text: string;
  vacancy_text: string;
}

export type ValidationResult = { ok: true; data: ValidAnalysisRequest } | { ok: false; error: string };

function checkText(value: unknown, name: string): string | null {
  if (typeof value !== "string") return `Поле ${name} должно быть строкой`;
  const len = value.trim().length;
  if (len === 0) return `Поле ${name} не может быть пустым`;
  if (len < ANALYSIS_TEXT_MIN) return `Поле ${name} должно содержать не менее ${ANALYSIS_TEXT_MIN} символов`;
  if (len > ANALYSIS_TEXT_MAX) return `Поле ${name} должно содержать не более ${ANALYSIS_TEXT_MAX} символов`;
  return null;
}

/** Проверяет тело запроса на создание демо-анализа. is_demo и status клиент не передаёт. */
export function validateAnalysisRequest(body: unknown): ValidationResult {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Тело запроса должно быть JSON-объектом" };
  }
  const b = body as Record<string, unknown>;
  const id = b["demo_session_id"], resume = b["resume_text"], vacancy = b["vacancy_text"];
  if (id === undefined || resume === undefined || vacancy === undefined) {
    return { ok: false, error: "Обязательные поля: demo_session_id, resume_text, vacancy_text" };
  }
  if (typeof id !== "string" || !UUID_RE.test(id)) {
    return { ok: false, error: "demo_session_id должен быть корректным UUID" };
  }
  const textError = checkText(resume, "resume_text") ?? checkText(vacancy, "vacancy_text");
  if (textError) return { ok: false, error: textError };
  return {
    ok: true,
    data: { demo_session_id: id, resume_text: (resume as string).trim(), vacancy_text: (vacancy as string).trim() },
  };
}
