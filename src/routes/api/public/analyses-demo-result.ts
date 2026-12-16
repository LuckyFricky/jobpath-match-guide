import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/public/analyses-demo-result")({
  server: { handlers: {
    POST: async ({ request }) => {
      const parsed = z.object({ analysis_id: z.string().uuid(), demo_session_id: z.string().uuid() }).safeParse(await request.json().catch(() => null));
      const headers = { "Cache-Control": "no-store" };
      if (!parsed.success) return Response.json({ success: false, error: "Нужны корректные идентификаторы анализа и демосессии" }, { status: 400, headers });
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data, error } = await supabaseAdmin.from("analyses").select("id, status, result")
        .eq("id", parsed.data.analysis_id).eq("demo_session_id", parsed.data.demo_session_id).eq("status", "completed").maybeSingle();
      if (error) return Response.json({ success: false, error: "Не удалось открыть анализ" }, { status: 500, headers });
      if (!data?.result) return Response.json({ success: false, error: "Завершённый анализ не найден в текущей демосессии" }, { status: 404, headers });
      return Response.json({ success: true, analysis_id: data.id, result: data.result }, { headers });
    },
  } },
});