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
- Google Sheets are read only on the server (`fetchSheetRows` in `src/lib/portal.server.ts`); server functions return just the caller's own row(s). Why: the full lists of personal data and member codes must never reach the browser.
- Pure rules live in `src/lib/sheet.ts` (inquiry lookup, phone matching, sheet links) and `src/lib/lovers.ts` (member sign-in, own-list filter, new-individual form), tested in `src/test/`. Why: one place per rule set.
- Services shown on the home page are rows of the `services` table, reachable only through `src/lib/portal.server.ts` (service-role client; the table has no browser access). Why: sheet links stay private and the admin controls the list.
- No accounts: admin functions take the admin password and member functions take phone + code on every call and re-check them on the server (`ADMIN_PASSWORD` secret; codes in the membership sheet). The browser keeps them in memory only. Why: the owner asked for a password and sheet-managed codes, not sign-in accounts.
- New individuals are written by POSTing to the owner's Apps Script with its own field names (`buildSubmission`); the script assigns the serial. Why: the sheet is the owner's record of truth.
- UI is Arabic, RTL (`<html lang="ar" dir="rtl">`); phone numbers render `dir="ltr"` with Latin digits. Shared header/footer and form pieces are in `src/components/portal.tsx`.
