import { useState } from "react";
import { Check, CheckCircle2, Copy } from "lucide-react";
import type { SavedAnalysis } from "@/types/analysis";

const STATUS_LABELS: Record<string, string> = { pending: "Ожидает анализа" };

export function AnalysisResult({ saved }: { saved: SavedAnalysis }) {
  const [copied, setCopied] = useState(false);
  const shortId = `${saved.analysis_id.slice(0, 8)}…${saved.analysis_id.slice(-4)}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(saved.analysis_id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div role="status" className="rounded-2xl border border-primary/30 bg-card p-5 shadow-soft sm:p-6">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold text-foreground">Запрос сохранён</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Запрос успешно сохранён! Ваши данные записаны, и приложение готово к подключению AI-анализа.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Данные резюме и вакансии успешно записаны в базу данных. На следующем этапе мы подключим AI-анализ.
          </p>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-[auto_1fr_auto] sm:items-center">
            <dt className="text-muted-foreground">Статус:</dt>
            <dd className="sm:col-span-2">
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
                {STATUS_LABELS[saved.status] ?? saved.status}
              </span>
            </dd>
            <dt className="text-muted-foreground">ID записи:</dt>
            <dd className="font-mono text-foreground" title={saved.analysis_id} data-testid="analysis-id">{shortId}</dd>
            <dd>
              <button type="button" onClick={copy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-accent">
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied ? "Скопировано" : "Скопировать ID"}
              </button>
            </dd>
          </dl>
        </div>
      </div>
    </div>
  );
}
