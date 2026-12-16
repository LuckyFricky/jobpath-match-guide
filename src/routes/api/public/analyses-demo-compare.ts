import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/public/analyses-demo-compare")({
  server: { handlers: {
    POST: async ({ request }) => {
      const parsed = z.object({ demo_session_id: z.string().uuid() }).safeParse(await request.json().catch(() => null));
      const headers = { "Cache-Control": "no-store" };
      if (!parsed.success) return Response.json({ success: false, error: "Нужен корректный demo_session_id" }, { status: 400, headers });
      const { listGoogleSheetsAnalyses } = await import("@/lib/google-sheets-sync.server");
      const result = await listGoogleSheetsAnalyses(parsed.data.demo_session_id);
      return Response.json(result, { status: result.success ? 200 : 502, headers });
    },
  } },
});