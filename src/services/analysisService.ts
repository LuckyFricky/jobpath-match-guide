import type { AnalysisRequest, AnalysisResultData } from "@/types/analysis";

export const MIN_TEXT_LENGTH = 100;

/**
 * Будущий запрос к AI-анализу. Интеграция будет добавлена на следующем этапе.
 */
export async function analyzeMatch(_request: AnalysisRequest): Promise<AnalysisResultData> {
  throw new Error("AI-анализ ещё не подключён");
}

/** Возвращает текст ошибки или null, если поле заполнено корректно. */
export function validateText(value: string, emptyMessage: string): string | null {
  const length = value.trim().length;
  if (length === 0) return emptyMessage;
  if (length < MIN_TEXT_LENGTH)
    return `Минимум ${MIN_TEXT_LENGTH} символов (сейчас ${length})`;
  return null;
}
