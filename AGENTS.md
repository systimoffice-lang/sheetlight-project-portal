## Project rules
- Google Sheets are read only on the server (`fetchSheetRows` in `src/lib/portal.server.ts`); server functions return just the caller's own row(s). Why: the full lists of personal data and member codes must never reach the browser.
- Pure rules live in `src/lib/sheet.ts` (inquiry lookup, phone matching, sheet links) and `src/lib/lovers.ts` (member sign-in, own-list filter, new-individual form), tested in `src/test/`. Why: one place per rule set.
- Services shown on the home page are rows of the `services` table, reachable only through `src/lib/portal.server.ts` (service-role client; the table has no browser access). Why: sheet links stay private and the admin controls the list.
- No accounts: admin functions take the admin password and member functions take phone + code on every call and re-check them on the server (`ADMIN_PASSWORD` secret; codes in the membership sheet). The browser keeps them in memory only. Why: the owner asked for a password and sheet-managed codes, not sign-in accounts.
- New individuals are written by POSTing to the owner's Apps Script with its own field names (`buildSubmission`); the script assigns the serial. Why: the sheet is the owner's record of truth.
- UI is Arabic, RTL (`<html lang="ar" dir="rtl">`); phone numbers render `dir="ltr"` with Latin digits. Shared header/footer and form pieces are in `src/components/portal.tsx`.
