<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Public demo endpoints live in src/routes/api/public/ as TanStack server routes, not Supabase Edge Functions: the platform blocks new edge functions on this stack.
- Inserts into public.analyses go through the server-side admin client only; RLS denies anon/authenticated, so no public policies are added.
- Request validation for analyses lives in src/lib/analysis-request.ts (pure, tested in src/test/).
- Gemini requests use a server-only helper with the project provider secret; score calculation stays pure and tested so credentials never enter the browser and weights are independently verifiable.
- The form saves first, then analyzes the returned ID through the existing service; one browser session ID is reused across both requests, including when storage is unavailable.
- Google Sheets synchronization runs after an analysis is completed, uses server-only webhook secrets and never changes the completed status on failure; retries load the existing scores from Supabase using both demo identifiers.
- Vacancy titles live in the existing result JSON, so comparison needs no schema changes. Sheets is the sole comparison registry (sync/list actions, strict success checks); saved report reads verify both demo identifiers and never rerun Gemini.
