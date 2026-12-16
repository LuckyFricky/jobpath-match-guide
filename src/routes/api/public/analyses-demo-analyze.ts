import { createFileRoute } from "@tanstack/react-router";
import { computeMatchScore } from "@/lib/match-score";
import { vacancyTitleSchema } from "@/lib/vacancy-comparison";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

export const Route = createFileRoute("/api/public/analyses-demo-analyze")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: corsHeaders }),
      POST: async ({ request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { analyzeWithGemini } = await import("@/lib/gemini-analysis.server");
        let analysisId: string | null = null;
        try {
          const body = (await request.json()) as Record<string, unknown>;
          const id = body["analysis_id"], session = body["demo_session_id"];
          if (typeof id !== "string" || typeof session !== "string") {
            return json(400, { success: false, error: "Нужны analysis_id и demo_session_id" });
          }
          const title = vacancyTitleSchema.safeParse(body["vacancy_title"]);
          if (!title.success) {
            return json(400, { success: false, error: "Название вакансии должно быть строкой до 200 символов" });
          }
          const { data: row, error } = await supabaseAdmin
            .from("analyses")
            .select("id, created_at, resume_text, vacancy_text")
            .eq("id", id)
            .eq("demo_session_id", session)
            .maybeSingle();
          if (error) throw error;
          if (!row) return json(404, { success: false, error: "Запись не найдена" });
          analysisId = row.id;

          const { error: processingError } = await supabaseAdmin.from("analyses")
            .update({ status: "processing" }).eq("id", row.id);
          if (processingError) throw processingError;
          const ai = await analyzeWithGemini(row.resume_text, row.vacancy_text);
          const match_score = computeMatchScore(ai);
          const result = { ...ai, match_score, vacancy_title: title.data };

          const { error: upErr } = await supabaseAdmin
            .from("analyses")
            .update({ status: "completed", match_score, result, completed_at: new Date().toISOString() })
            .eq("id", row.id);
          if (upErr) throw upErr;

          const { syncAnalysisToGoogleSheets } = await import("@/lib/google-sheets-sync.server");
          const sheets_sync = await syncAnalysisToGoogleSheets({
            analysis_id: row.id,
            demo_session_id: session,
            created_at: row.created_at,
            match_score,
            result,
          });
          return json(200, { success: true, analysis_id: row.id, status: "completed", result, sheets_sync });
        } catch (e) {
          console.error("analyses-demo-analyze failed:", e);
          if (analysisId) {
            await supabaseAdmin.from("analyses")
              .update({ status: "failed", error_message: "AI analysis failed" }).eq("id", analysisId);
          }
          return json(500, { success: false, error: "Не удалось выполнить анализ. Попробуйте позже" });
        }
      },
    },
  },
});
