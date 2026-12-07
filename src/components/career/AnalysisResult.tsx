import { CheckCircle2 } from "lucide-react";
import type { AnalysisResultData } from "@/types/analysis";

interface AnalysisResultProps {
  /** Результат AI-анализа; появится после подключения интеграции. */
  result?: AnalysisResultData | null;
}

export function AnalysisResult({ result }: AnalysisResultProps) {
  if (result) return null; // Отображение результатов будет реализовано на следующем этапе
  return (
    <div role="status" className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-accent p-5 text-accent-foreground">
      <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" />
      <p className="text-sm font-medium">Форма готова к анализу. Подключение AI будет добавлено на следующем этапе.</p>
    </div>
  );
}
