import { z } from "zod";

const score = z.number().finite().min(0).max(100);
export const vacancyTitleSchema = z.string().trim().max(200).default("");
export const comparisonItemSchema = z.object({
  analysis_id: z.string().uuid(),
  vacancy_title: z.string().optional().default(""),
  created_at: z.string().refine((value) => Number.isFinite(Date.parse(value))),
  match_score: score,
  skills_score: score,
  experience_score: score,
  responsibilities_score: score,
  domain_score: score,
  demo_session_id: z.string().uuid().optional(),
});
export const comparisonListSchema = z.object({ success: z.literal(true), items: z.array(comparisonItemSchema) });
export type VacancyComparisonItem = z.infer<typeof comparisonItemSchema>;

export function sortVacancies(items: VacancyComparisonItem[]): VacancyComparisonItem[] {
  return [...items].sort((a, b) => b.match_score - a.match_score || b.created_at.localeCompare(a.created_at));
}