export interface SubScores {
  skills_score: number;
  experience_score: number;
  responsibilities_score: number;
  domain_score: number;
}

/** Итоговая оценка: 40% навыки, 30% опыт, 20% обязанности, 10% отрасль; округление до целого. */
export function computeMatchScore(s: SubScores): number {
  return Math.round(
    0.4 * s.skills_score + 0.3 * s.experience_score + 0.2 * s.responsibilities_score + 0.1 * s.domain_score,
  );
}
