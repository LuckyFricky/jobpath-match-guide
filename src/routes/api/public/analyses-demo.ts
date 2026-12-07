import { createFileRoute } from "@tanstack/react-router";
import { validateAnalysisRequest } from "@/lib/analysis-request";

// Публичный демо-endpoint без авторизации. Для реального использования нужны
// ограничение частоты запросов и защита от ботов (например, CAPTCHA).
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
const fail = (status: number, error: string) => json(status, { success: false, error });

export const Route = createFileRoute("/api/public/analyses-demo")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: corsHeaders }),
      GET: async () => fail(405, "Разрешён только метод POST"),
      POST: async ({ request }) => {
        const contentType = request.headers.get("content-type") ?? "";
        if (!contentType.toLowerCase().includes("application/json")) {
          return fail(400, "Content-Type должен быть application/json");
        }
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return fail(400, "Некорректный JSON в теле запроса");
        }
        const parsed = validateAnalysisRequest(body);
        if (!parsed.ok) return fail(400, parsed.error);

        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin
            .from("analyses")
            .insert({ ...parsed.data, status: "pending", is_demo: true })
            .select("id, status")
            .single();
          if (error || !data) {
            console.error("analyses-demo insert failed:", error?.code, error?.message, error?.details);
            return fail(500, "Не удалось сохранить запрос на анализ. Попробуйте позже");
          }
          return json(201, { success: true, analysis_id: data.id, status: data.status });
        } catch (e) {
          console.error("analyses-demo unexpected error:", e);
          return fail(500, "Сервис временно недоступен");
        }
      },
    },
  },
});
