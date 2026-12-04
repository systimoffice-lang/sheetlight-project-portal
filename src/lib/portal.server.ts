import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { parseCsv, sheetCsvCandidates } from "./sheet";

// شيت الانتماء العام (المنتسبون ورموزهم) ورابط حفظ استمارة المحبين.
export const MEMBERS_SHEET_URL =
  "https://docs.google.com/spreadsheets/d/1rPKYqJfOIisZkCcL14v7LvEnhK4Llsn-IU5-FKNTh8E/gviz/tq?tqx=out:csv";
export const LOVERS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbw135CjGRTp9o3rovttkWCp-1X6BPUduJ2XMiyGPtd851-zg0817mnzLFW4OGYZ34uP/exec";

export type ServiceRow = {
  id: string;
  kind: "inquiry" | "lovers";
  title: string;
  description: string;
  sheetUrl: string;
  enabled: boolean;
  builtin: boolean;
  sortOrder: number;
};

const COLUMNS = "id, kind, title, description, sheet_url, enabled, builtin, sort_order";

type DbRow = {
  id: string;
  kind: string;
  title: string;
  description: string;
  sheet_url: string;
  enabled: boolean;
  builtin: boolean;
  sort_order: number;
};

function toService(row: DbRow): ServiceRow {
  return {
    id: row.id,
    kind: row.kind === "lovers" ? "lovers" : "inquiry",
    title: row.title,
    description: row.description,
    sheetUrl: row.sheet_url,
    enabled: row.enabled,
    builtin: row.builtin,
    sortOrder: row.sort_order,
  };
}

export async function listServices(): Promise<ServiceRow[]> {
  const { data, error } = await supabaseAdmin
    .from("services")
    .select(COLUMNS)
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`Services read failed: ${error.message}`);
  return data.map(toService);
}

export async function getService(id: string): Promise<ServiceRow | null> {
  const { data, error } = await supabaseAdmin
    .from("services")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Service read failed: ${error.message}`);
  return data ? toService(data) : null;
}

export async function createInquiryService(input: {
  title: string;
  description: string;
  sheetUrl: string;
}): Promise<void> {
  const services = await listServices();
  const sortOrder = Math.max(0, ...services.map((s) => s.sortOrder)) + 1;
  const { error } = await supabaseAdmin.from("services").insert({
    kind: "inquiry",
    title: input.title,
    description: input.description,
    sheet_url: input.sheetUrl,
    sort_order: sortOrder,
  });
  if (error) throw new Error(`Service insert failed: ${error.message}`);
}

export async function updateService(input: {
  id: string;
  title: string;
  description: string;
  sheetUrl: string;
  enabled: boolean;
}): Promise<void> {
  const { error } = await supabaseAdmin
    .from("services")
    .update({
      title: input.title,
      description: input.description,
      sheet_url: input.sheetUrl,
      enabled: input.enabled,
    })
    .eq("id", input.id);
  if (error) throw new Error(`Service update failed: ${error.message}`);
}

/** Only services the admin added can be removed; the two built-in ones are hidden instead. */
export async function deleteService(id: string): Promise<void> {
  const { error } = await supabaseAdmin.from("services").delete().eq("id", id).eq("builtin", false);
  if (error) throw new Error(`Service delete failed: ${error.message}`);
}

/** Reads a Google Sheet fresh on every call. The rows stay on the server. */
export async function fetchSheetRows(link: string): Promise<string[][]> {
  const headers = { "Cache-Control": "no-cache", Pragma: "no-cache" };
  let lastStatus = 0;
  for (const candidate of sheetCsvCandidates(link)) {
    const url = `${candidate}${candidate.includes("?") ? "&" : "?"}t=${Date.now()}`;
    let response: Response;
    try {
      response = await fetch(url, { cache: "no-store", headers });
    } catch {
      // Some runtimes reject the cache option; the timestamp still bypasses caching.
      response = await fetch(url, { headers });
    }
    lastStatus = response.status;
    if (!response.ok) continue;
    const text = await response.text();
    // A sheet that is not shared answers with a sign-in page instead of CSV.
    if ((response.headers.get("content-type") ?? "").includes("html") || /^\s*</.test(text)) continue;
    return parseCsv(text);
  }
  throw new Error(`Sheet request failed [${lastStatus}]`);
}

/** Compares in constant time so the response time does not hint at the password. */
export function isAdminPassword(candidate: string): boolean {
  const expected = process.env["ADMIN_PASSWORD"];
  if (!expected) return false;
  const a = new TextEncoder().encode(candidate);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}
