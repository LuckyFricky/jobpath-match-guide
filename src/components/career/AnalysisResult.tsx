import { useState } from "react";
import { Check, CheckCircle2, Copy } from "lucide-react";
import type { AnalysisResultData, SavedAnalysis } from "@/types/analysis";
import { Button } from "@/components/ui/button";

export function AnalysisResult({ saved, result }: { saved: SavedAnalysis; result: AnalysisResultData }) {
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
          <h3 className="text-lg font-semibold text-foreground">Результат анализа</h3>
          {result.vacancy_title && <p className="mt-1 break-words font-medium">{result.vacancy_title}</p>}
          {result.sheets_sync && !result.sheets_sync.success && <p role="alert" className="mt-3 text-sm text-destructive">{result.sheets_sync.error}. Анализ сохранён, но пока не появился в сравнении.</p>}
          <p className="mt-3 text-4xl font-bold text-primary">{result.match_score}<span className="ml-2 text-sm font-normal text-muted-foreground">из 100 · соответствие вакансии</span></p>
          <p className="mt-4 whitespace-pre-wrap break-words text-sm text-foreground">{result.summary}</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {([
              ["Совпадающие навыки", result.matching_skills],
              ["Неподтверждённые требования", result.unconfirmed_requirements],
              ["Сильные стороны", result.strengths],
              ["Рекомендации", result.recommendations],
            ] as const).map(([title, items]) => (
              <section key={title} className="min-w-0">
                <h4 className="mb-2 font-semibold text-foreground">{title}</h4>
                {items.length ? <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">{items.map((item, index) => <li key={index} className="break-words">{item}</li>)}</ul> : <p className="text-sm text-muted-foreground">Не отмечены в анализе</p>}
              </section>
            ))}
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-[auto_1fr_auto] sm:items-center">
            <dt className="text-muted-foreground">Статус:</dt>
            <dd className="sm:col-span-2">
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
                Анализ завершён
              </span>
            </dd>
            <dt className="text-muted-foreground">ID записи:</dt>
            <dd className="font-mono text-foreground" title={saved.analysis_id} data-testid="analysis-id">{shortId}</dd>
            <dd>
              <Button type="button" onClick={copy} variant="outline" size="sm">
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied ? "Скопировано" : "Скопировать ID"}
              </Button>
            </dd>
          </dl>
        </div>
      </div>
    </div>
  );
}
