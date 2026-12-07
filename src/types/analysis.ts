export interface AnalysisResultData {
  match_score: number;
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
