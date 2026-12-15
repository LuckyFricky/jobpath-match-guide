import { useRef, useState, type FormEvent } from "react";
import { AlertCircle, Briefcase, FileText, Loader2, Sparkles } from "lucide-react";
import { TextAreaField } from "./TextAreaField";
import { AnalysisResult } from "./AnalysisResult";
import { SaveAnalysisError, analyzeMatch, saveAnalysis, validateText } from "@/services/analysisService";
import type { AnalysisResultData, SavedAnalysis } from "@/types/analysis";
import { Button } from "@/components/ui/button";

export function AnalysisForm() {
  const [resume, setResume] = useState("");
  const [vacancy, setVacancy] = useState("");
  const [errors, setErrors] = useState<{ resume: string | null; vacancy: string | null }>({ resume: null, vacancy: null });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState<SavedAnalysis | null>(null);
  const [result, setResult] = useState<AnalysisResultData | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (inFlight.current) return;
    const next = {
      resume: validateText(resume, "Добавьте текст резюме"),
      vacancy: validateText(vacancy, "Добавьте описание вакансии"),
    };
    setErrors(next);
    if (next.resume || next.vacancy) return;
    inFlight.current = true;
    setLoading(true);
    setSubmitError(null);
    setSaved(null);
    setResult(null);
    try {
      const response = await saveAnalysis(resume.trim(), vacancy.trim());
      setSaved(response);
      setAnalyzing(true);
      setResult(await analyzeMatch(response.analysis_id));
    } catch (err) {
      setSaved(null);
      setSubmitError(err instanceof SaveAnalysisError ? err.message : "Что-то пошло не так. Попробуйте ещё раз");
    } finally {
      inFlight.current = false;
      setLoading(false);
      setAnalyzing(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <TextAreaField id="resume" title="Ваше резюме" description="Добавьте информацию о своём опыте, навыках и образовании"
          placeholder="Вставьте текст резюме целиком..." value={resume} icon={FileText} disabled={loading}
          onChange={(v) => { setResume(v); if (errors.resume) setErrors((p) => ({ ...p, resume: null })); }} error={errors.resume} />
        <TextAreaField id="vacancy" title="Описание вакансии" description="Добавьте требования работодателя и описание обязанностей"
          placeholder="Вставьте описание вакансии..." value={vacancy} icon={Briefcase} disabled={loading}
          onChange={(v) => { setVacancy(v); if (errors.vacancy) setErrors((p) => ({ ...p, vacancy: null })); }} error={errors.vacancy} />
      </div>
      <div className="flex justify-center">
        <Button type="submit" disabled={loading}
          className="h-auto w-full whitespace-normal rounded-xl px-8 py-3.5 text-base font-semibold shadow-elegant sm:w-auto">
          {loading ? <Loader2 className="size-5 animate-spin" /> : <Sparkles className="size-5" />}
          {analyzing ? "Анализируем резюме и вакансию…" : loading ? "Сохраняем запрос..." : "Проанализировать соответствие"}
        </Button>
      </div>
      {submitError && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 p-5 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-5 shrink-0" />
          <p>{submitError}</p>
        </div>
      )}
      {saved && result && <AnalysisResult saved={saved} result={result} />}
    </form>
  );
}
