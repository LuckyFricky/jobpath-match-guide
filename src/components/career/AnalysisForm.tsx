import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { AlertCircle, Briefcase, FileText, Loader2, Sparkles, Upload } from "lucide-react";
import { TextAreaField } from "./TextAreaField";
import { AnalysisResult } from "./AnalysisResult";
import { SaveAnalysisError, analyzeMatch, saveAnalysis, validateText } from "@/services/analysisService";
import { extractTextFromPdf } from "@/lib/pdf-text-extractor";
import type { AnalysisResultData, SavedAnalysis } from "@/types/analysis";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";

const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024;

export function AnalysisForm() {
  const queryClient = useQueryClient();
  const resumeFileInput = useRef<HTMLInputElement>(null);
  const [vacancyTitle, setVacancyTitle] = useState("");
  const [resume, setResume] = useState("");
  const [vacancy, setVacancy] = useState("");
  const [errors, setErrors] = useState<{ resume: string | null; vacancy: string | null }>({ resume: null, vacancy: null });
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfFileName, setPdfFileName] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedAnalysis | null>(null);
  const [result, setResult] = useState<AnalysisResultData | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const onPdfSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setPdfError(null);
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setPdfError("Выберите файл в формате PDF.");
      return;
    }
    if (file.size > MAX_PDF_SIZE_BYTES) {
      setPdfError("Размер PDF не должен превышать 10 МБ.");
      return;
    }
    if (file.size === 0) {
      setPdfError("Файл пустой. Выберите другой PDF.");
      return;
    }

    setPdfLoading(true);
    try {
      const extractedText = await extractTextFromPdf(file);
      setResume(extractedText);
      setPdfFileName(file.name);
      setErrors((previous) => ({ ...previous, resume: null }));
    } catch (error) {
      setPdfError(
        error instanceof Error && error.message.startsWith("В PDF")
          ? error.message
          : "Не удалось прочитать PDF. Проверьте, что файл не повреждён и не защищён паролем.",
      );
    } finally {
      setPdfLoading(false);
    }
  };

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
      setResult(await analyzeMatch(response.analysis_id, vacancyTitle.trim()));
      void queryClient.invalidateQueries({ queryKey: ["vacancy-comparison"] });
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
      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
        <label htmlFor="vacancy-title" className="text-base font-semibold">Название вакансии</label>
        <p id="vacancy-title-hint" className="mt-1 text-sm text-muted-foreground">Необязательно · поможет различать вакансии в сравнении</p>
        <input id="vacancy-title" aria-describedby="vacancy-title-hint" maxLength={200} value={vacancyTitle}
          onChange={(e) => setVacancyTitle(e.target.value)} disabled={loading} placeholder="Например: Frontend-разработчик · компания"
          className="mt-3 w-full rounded-xl border border-input bg-background p-3 text-sm outline-hidden focus:border-primary focus:ring-3 focus:ring-ring/30 disabled:opacity-60" />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <TextAreaField id="resume" title="Ваше резюме" description="Добавьте информацию о своём опыте, навыках и образовании"
            placeholder="Вставьте текст резюме целиком..." value={resume} icon={FileText} disabled={loading || pdfLoading}
            onChange={(v) => { setResume(v); setPdfFileName(null); if (errors.resume) setErrors((p) => ({ ...p, resume: null })); }} error={errors.resume} />
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={resumeFileInput}
              type="file"
              accept=".pdf,application/pdf"
              onChange={onPdfSelected}
              disabled={loading || pdfLoading}
              className="sr-only"
              aria-label="Выбрать PDF-файл резюме"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading || pdfLoading}
              onClick={() => resumeFileInput.current?.click()}
            >
              {pdfLoading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
              {pdfLoading ? "Извлекаем текст..." : "Загрузить PDF"}
            </Button>
            {pdfFileName && <span className="text-xs text-muted-foreground">Загружен: {pdfFileName}</span>}
          </div>
          {pdfError && (
            <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{pdfError}</span>
            </p>
          )}
          <p className="text-xs text-muted-foreground">PDF до 10 МБ и 50 страниц. Поддерживаются файлы с выделяемым текстом, сканы пока не распознаются. Обработка выполняется в браузере.</p>
        </div>
        <TextAreaField id="vacancy" title="Описание вакансии" description="Добавьте требования работодателя и описание обязанностей"
          placeholder="Вставьте описание вакансии..." value={vacancy} icon={Briefcase} disabled={loading}
          onChange={(v) => { setVacancy(v); if (errors.vacancy) setErrors((p) => ({ ...p, vacancy: null })); }} error={errors.vacancy} />
      </div>
      <div className="flex justify-center">
        <Button type="submit" disabled={loading || pdfLoading}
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
