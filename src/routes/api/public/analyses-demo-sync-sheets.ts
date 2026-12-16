import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const retryRequest = z.object({
  analysis_id: z.string().uuid(),
  demo_session_id: z.string().uuid(),
});

export const Route = createFileRoute("/api/public/analyses-demo-sync-sheets")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: corsHeaders }),
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return json(400, { success: false, error: "Некорректный JSON в теле запроса" });
        }
        const parsed = retryRequest.safeParse(body);
        if (!parsed.success) {
          return json(400, { success: false, error: "Нужны корректные analysis_id и demo_session_id" });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: row, error } = await supabaseAdmin
          .from("analyses")
          .select("id, created_at, status, match_score, result")
          .eq("id", parsed.data.analysis_id)
          .eq("demo_session_id", parsed.data.demo_session_id)
          .maybeSingle();
        if (error) {
          console.error("analyses-demo-sync-sheets read failed:", error.code, error.message);
          return json(500, { success: false, error: "Не удалось получить результат анализа" });
        }
        if (!row) return json(404, { success: false, error: "Запись не найдена" });
        if (row.status !== "completed" || row.match_score === null) {
          return json(409, { success: false, error: "Повторная отправка доступна только для завершённого анализа" });
        }

        const { syncAnalysisToGoogleSheets } = await import("@/lib/google-sheets-sync.server");
        const sheetsSync = await syncAnalysisToGoogleSheets({
          analysis_id: row.id,
          demo_session_id: parsed.data.demo_session_id,
          created_at: row.created_at,
          match_score: row.match_score,
          result: row.result,
        });
        if (!sheetsSync.success) {
          return json(502, {
            success: false,
            analysis_id: row.id,
            status: row.status,
            error: sheetsSync.error,
            sheets_sync: sheetsSync,
          });
        }
        return json(200, {
          success: true,
          analysis_id: row.id,
          status: row.status,
          sheets_sync: sheetsSync,
        });
      },
    },
  },
});
