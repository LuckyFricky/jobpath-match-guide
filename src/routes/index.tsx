import { createFileRoute } from "@tanstack/react-router";
import { Lightbulb, ListChecks, Target } from "lucide-react";
import { Header } from "@/components/career/Header";
import { AnalysisForm } from "@/components/career/AnalysisForm";
import { FeatureCard } from "@/components/career/FeatureCard";
import { VacancyComparison } from "@/components/career/VacancyComparison";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CareerAI — анализ соответствия резюме вакансии" },
      { name: "description", content: "Сравните резюме с требованиями вакансии и получите рекомендации по улучшению." },
      { property: "og:title", content: "CareerAI — анализ соответствия резюме вакансии" },
      { property: "og:description", content: "Сравните резюме с требованиями вакансии и получите рекомендации по улучшению." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
        <section className="mx-auto mb-10 max-w-3xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">Найди свою точку соответствия вакансии</h1>
          <p className="mt-4 text-base text-muted-foreground sm:text-lg">
            Сравни своё резюме с требованиями работодателя, узнай свои сильные стороны и получи рекомендации по улучшению резюме.
          </p>
        </section>
        <AnalysisForm />
        <VacancyComparison />
        <section className="mt-16 grid gap-6 md:grid-cols-3">
          <FeatureCard icon={Target} title="Оценка соответствия" description="Понимание того, насколько ваш опыт подходит требованиям вакансии." />
          <FeatureCard icon={ListChecks} title="Анализ навыков" description="Выявление совпадающих навыков и требований, которые пока не подтверждены резюме." />
          <FeatureCard icon={Lightbulb} title="Рекомендации" description="Практические предложения по улучшению резюме под конкретную позицию." />
        </section>
      </main>
    </div>
  );
}
