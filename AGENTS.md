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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Arabic, RTL, phone-first UI; all colors come from tokens in `src/styles.css`. Why: single owner uses it on a phone.
- Signed-in pages live under `src/routes/_authenticated/` and read/write through the browser Supabase client with owner-only RLS; helpers are in `src/lib/data.ts`. Why: one private account, no server logic needed for plain reads and writes.
- Status and selection rules are pure functions in `src/lib/mastery.ts` and `src/lib/selection.ts`, tested in `src/test/`. Why: they are agreed business rules.
- Book text is stored in the database, with mathematics between `$…$` rendered by `MathText` (KaTeX). Content is loaded by SQL from the owner's pages, never authored in code or invented.
- A test record (`session_items`) freezes `status_before`/`status_after`; `question_states` holds only the current status. Why: old records must not change.
