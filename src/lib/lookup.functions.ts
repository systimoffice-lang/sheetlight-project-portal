import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  GOOGLE_SHEET_CSV_URL,
  findPersonByPhone,
  parseCsv,
  type LookupResult,
} from "./sheet";

async function fetchSheetCsv(): Promise<string> {
  // Timestamp + no-store so every lookup reads the latest published sheet.
  const url = `${GOOGLE_SHEET_CSV_URL}${GOOGLE_SHEET_CSV_URL.includes("?") ? "&" : "?"}t=${Date.now()}`;
  const headers = { "Cache-Control": "no-cache", Pragma: "no-cache" };
  let response: Response;
  try {
    response = await fetch(url, { cache: "no-store", headers });
  } catch {
    // Some runtimes reject the cache option; the timestamp still bypasses caching.
    response = await fetch(url, { headers });
  }
  if (!response.ok) throw new Error(`Sheet request failed [${response.status}]`);
  return response.text();
}

export const lookupByPhone = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ phone: z.string().trim().min(1).max(40) }).parse(d))
  .handler(async ({ data }): Promise<LookupResult> => {
    try {
      const rows = parseCsv(await fetchSheetCsv());
      const person = findPersonByPhone(rows, data.phone);
      return person ? { status: "found", person } : { status: "not_found" };
    } catch (error) {
      console.error("Sheet lookup failed", error);
      return { status: "unavailable" };
    }
  });
