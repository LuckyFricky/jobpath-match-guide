import { useState, type FormEvent } from "react";
import { Briefcase, FileText, Loader2, Sparkles } from "lucide-react";
import { TextAreaField } from "./TextAreaField";
import { AnalysisResult } from "./AnalysisResult";
import { validateText } from "@/services/analysisService";

type Status = "idle" | "loading" | "ready";

export function AnalysisForm() {
  const [resume, setResume] = useState("");
  const [vacancy, setVacancy] = useState("");
  const [errors, setErrors] = useState<{ resume: string | null; vacancy: string | null }>({ resume: null, vacancy: null });
  const [status, setStatus] = useState<Status>("idle");

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next = {
      resume: validateText(resume, "Добавьте текст резюме"),
      vacancy: validateText(vacancy, "Добавьте описание вакансии"),
    };
    setErrors(next);
    if (next.resume || next.vacancy) {
      setStatus("idle");
      return;
    }
    setStatus("loading");
    window.setTimeout(() => setStatus("ready"), 1500);
  };

  const loading = status === "loading";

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
        <button type="submit" disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-8 py-3.5 text-base font-semibold text-primary-foreground shadow-elegant transition hover:bg-primary/90 disabled:cursor-wait disabled:opacity-80 sm:w-auto">
          {loading ? <Loader2 className="size-5 animate-spin" /> : <Sparkles className="size-5" />}
          {loading ? "Анализируем..." : "Проанализировать соответствие"}
        </button>
      </div>
      {status === "ready" && <AnalysisResult />}
    </form>
  );
}
