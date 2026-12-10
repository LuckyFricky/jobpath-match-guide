import type { SubScores } from "./match-score";

export interface GeminiAnalysis extends SubScores {
  matching_skills: string[];
  unconfirmed_requirements: string[];
  strengths: string[];
  recommendations: string[];
  summary: string;
}

const MODEL = "gemini-3.1-flash-lite";
const list = { type: "ARRAY", items: { type: "STRING" } };
const score = { type: "INTEGER", minimum: 0, maximum: 100 };
const schema = {
  type: "OBJECT",
  properties: {
    skills_score: score,
    experience_score: score,
    responsibilities_score: score,
    domain_score: score,
    matching_skills: list,
    unconfirmed_requirements: list,
    strengths: list,
    recommendations: list,
    summary: { type: "STRING" },
  },
  required: [
    "skills_score", "experience_score", "responsibilities_score", "domain_score",
    "matching_skills", "unconfirmed_requirements", "strengths", "recommendations", "summary",
  ],
};

const SYSTEM = `Ты — карьерный консультант. Сравни резюме кандидата с вакансией.
Используй только факты, явно указанные в резюме и вакансии; ничего не придумывай.
Если требование вакансии не упомянуто в резюме, считай его неподтверждённым (unconfirmed_requirements), а не отсутствующим у кандидата.
Оценки 0–100: skills_score — навыки, experience_score — опыт, responsibilities_score — соответствие обязанностям, domain_score — отрасль/предметная область.
Все тексты пиши на русском языке.`;

export async function analyzeWithGemini(resume: string, vacancy: string): Promise<GeminiAnalysis> {
  const key = process.env["GEMINI_API_KEY"];
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: `РЕЗЮМЕ:\n${resume}\n\nВАКАНСИЯ:\n${vacancy}` }] }],
        generationConfig: { responseMimeType: "application/json", responseSchema: schema },
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 500)}`);
  const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned no content");
  return JSON.parse(text) as GeminiAnalysis;
}
