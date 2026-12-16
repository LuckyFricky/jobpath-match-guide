export interface AnalysisResultData {
  match_score: number;
  vacancy_title?: string;
  sheets_sync?: { success: true } | { success: false; error: string };
  summary: string;
  matching_skills: string[];
  unconfirmed_requirements: string[];
  strengths: string[];
  recommendations: string[];
}

export interface AnalysisRequest {
  resume: string;
  vacancy: string;
}

export interface SavedAnalysis {
  analysis_id: string;
  status: string;
}
