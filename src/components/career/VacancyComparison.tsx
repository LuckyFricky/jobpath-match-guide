import { Component, Suspense, useState, type ReactNode } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDemoSessionId, listAnalyses, openAnalysis } from "@/services/analysisService";
import { sortVacancies } from "@/lib/vacancy-comparison";
import type { AnalysisResultData } from "@/types/analysis";
import { AnalysisResult } from "./AnalysisResult";

const loading = <p role="status" className="py-6 text-sm text-muted-foreground">Загружаем сравнение из Google Sheets…</p>;

class ComparisonError extends Component<{ children: ReactNode; retry: () => void }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  override render() {
    return this.state.error ? <div className="py-6"><p role="alert" className="text-sm text-destructive">{this.state.error.message}</p>
      <Button type="button" variant="outline" className="mt-3" onClick={() => { this.props.retry(); this.setState({ error: null }); }}>Обновить список</Button></div> : this.props.children;
  }
}

export function VacancyComparison() {
  const client = useQueryClient();
  return <section aria-labelledby="comparison-title" className="mt-10 rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
    <h2 id="comparison-title" className="text-xl font-semibold">Сравнение вакансий</h2>
    <p className="mt-2 text-sm text-muted-foreground">Завершённые анализы текущей демосессии · реестр Google Sheets</p>
    <ClientOnly fallback={loading}>
      <ComparisonError retry={() => client.resetQueries({ queryKey: ["vacancy-comparison"] })}>
        <Suspense fallback={loading}><ComparisonTable /></Suspense>
      </ComparisonError>
    </ClientOnly>
  </section>;
}

function ComparisonTable() {
  const { data, refetch, isFetching, error } = useSuspenseQuery({
    queryKey: ["vacancy-comparison", getDemoSessionId()], queryFn: listAnalyses, retry: false,
  });
  const items = sortVacancies(data);
  const [selected, setSelected] = useState<{ id: string; result: AnalysisResultData } | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);
  const open = async (id: string) => {
    setOpening(id); setOpenError(null); setSelected(null);
    try { setSelected({ id, result: await openAnalysis(id) }); }
    catch (e) { setOpenError(e instanceof Error ? e.message : "Не удалось открыть анализ"); }
    finally { setOpening(null); }
  };
  return <>
    <Button type="button" variant="outline" className="mt-4" disabled={isFetching} onClick={() => { void refetch(); }}>
      {isFetching ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}Обновить список
    </Button>
    {isFetching && <p role="status" className="mt-3 text-sm text-muted-foreground">Загружаем сравнение из Google Sheets…</p>}
    {error ? <p role="alert" className="mt-4 text-sm text-destructive">{error.message}</p> : <>
      {!items.length && <p className="py-8 text-sm text-muted-foreground">Анализов пока нет. Проанализируйте первую вакансию — после синхронизации она появится здесь.</p>}
      {items.length === 1 && <p className="mt-4 text-sm text-muted-foreground">Проанализирована одна вакансия. Добавьте ещё одну, чтобы сравнить результаты.</p>}
      {!!items.length && <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm">
        <caption className="sr-only">Оценки вакансий, по убыванию общего соответствия</caption>
        <thead className="border-b text-muted-foreground"><tr>{["Вакансия", "Дата", "Общий score", "Навыки", "Опыт", "Обязанности", "Предметная область", "Анализ"].map((title) => <th key={title} scope="col" className="p-3 font-medium">{title}</th>)}</tr></thead>
        <tbody>{items.map((item) => <tr key={item.analysis_id} className={item.match_score === items[0]?.match_score ? "border-b bg-accent/50" : "border-b"}>
          <th scope="row" className="max-w-64 break-words p-3 font-medium">{item.vacancy_title || "Без названия"}
            {items.length > 1 && item.match_score === items[0]?.match_score && <span className="mt-1 block text-xs text-primary">Лучшее совпадение</span>}</th>
          <td className="p-3">{new Date(item.created_at).toLocaleDateString("ru-RU")}</td>
          {[item.match_score, item.skills_score, item.experience_score, item.responsibilities_score, item.domain_score].map((score, index) => <td key={index} className="p-3 tabular-nums">{score}</td>)}
          <td className="p-3"><Button type="button" size="sm" variant="outline" disabled={opening !== null} onClick={() => { void open(item.analysis_id); }}>{opening === item.analysis_id ? "Открываем…" : "Открыть анализ"}</Button></td>
        </tr>)}</tbody>
      </table></div>}
    </>}
    {openError && <p role="alert" className="mt-4 text-sm text-destructive">{openError}</p>}
    {selected && <div className="mt-6"><AnalysisResult saved={{ analysis_id: selected.id, status: "completed" }} result={selected.result} /></div>}
  </>;
}