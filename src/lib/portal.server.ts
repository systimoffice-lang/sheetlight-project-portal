import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Review, ReviewStatus } from "./lovers";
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
  details: string;
  sheetUrl: string;
  enabled: boolean;
  builtin: boolean;
  sortOrder: number;
};

const COLUMNS = "id, kind, title, description, details, sheet_url, enabled, builtin, sort_order";

type DbRow = {
  id: string;
  kind: string;
  title: string;
  description: string;
  details: string;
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
    details: row.details,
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
  details: string;
  sheetUrl: string;
  enabled: boolean;
}): Promise<void> {
  const services = await listServices();
  const sortOrder = Math.max(0, ...services.map((s) => s.sortOrder)) + 1;
  const { error } = await supabaseAdmin.from("services").insert({
    kind: "inquiry",
    title: input.title,
    description: input.description,
    details: input.details,
    sheet_url: input.sheetUrl,
    enabled: input.enabled,
    sort_order: sortOrder,
  });
  if (error) throw new Error(`Service insert failed: ${error.message}`);
}

export async function updateService(input: {
  id: string;
  title: string;
  description: string;
  details: string;
  sheetUrl: string;
  enabled: boolean;
}): Promise<void> {
  const { error } = await supabaseAdmin
    .from("services")
    .update({
      title: input.title,
      description: input.description,
      details: input.details,
      sheet_url: input.sheetUrl,
      enabled: input.enabled,
    })
    .eq("id", input.id);
  if (error) throw new Error(`Service update failed: ${error.message}`);
}

export async function deleteService(id: string): Promise<void> {
  const { error } = await supabaseAdmin.from("services").delete().eq("id", id).eq("builtin", false);
  if (error) throw new Error(`Service delete failed: ${error.message}`);
}

/** Moves a service one place up or down in the home page order. */
export async function moveService(id: string, direction: "up" | "down"): Promise<void> {
  const services = await listServices();
  const from = services.findIndex((s) => s.id === id);
  const to = direction === "up" ? from - 1 : from + 1;
  const moved = services[from];
  if (!moved || to < 0 || to >= services.length) return;
  services.splice(from, 1);
  services.splice(to, 0, moved);
  for (const [index, service] of services.entries()) {
    if (service.sortOrder === index + 1) continue;
    const { error } = await supabaseAdmin
      .from("services")
      .update({ sort_order: index + 1 })
      .eq("id", service.id);
    if (error) throw new Error(`Service reorder failed: ${error.message}`);
  }
}

const LOGO_BUCKET = "branding";
const LOGO_KEY = "logo_path";
export const LOGO_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

async function logoPath(): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from("portal_settings")
    .select("value")
    .eq("key", LOGO_KEY)
    .maybeSingle();
  if (error) throw new Error(`Settings read failed: ${error.message}`);
  return data?.value || null;
}

/** Address the pages load the logo from; it changes whenever a new logo is saved. */
export async function getLogoUrl(): Promise<string | null> {
  const path = await logoPath();
  return path ? `/api/logo?v=${encodeURIComponent(path)}` : null;
}

export async function readLogo(): Promise<{ body: Blob; type: string } | null> {
  const path = await logoPath();
  if (!path) return null;
  const { data, error } = await supabaseAdmin.storage.from(LOGO_BUCKET).download(path);
  if (error || !data) return null;
  const ext = path.split(".").pop() ?? "";
  const type = Object.keys(LOGO_TYPES).find((t) => LOGO_TYPES[t] === ext) ?? "image/png";
  return { body: data, type };
}

export async function saveLogo(bytes: Uint8Array, contentType: string): Promise<void> {
  const ext = LOGO_TYPES[contentType];
  if (!ext) throw new Error("Unsupported logo type");
  const previous = await logoPath();
  const path = `logo-${Date.now()}.${ext}`;
  const upload = await supabaseAdmin.storage
    .from(LOGO_BUCKET)
    .upload(path, bytes, { contentType, upsert: true });
  if (upload.error) throw new Error(`Logo upload failed: ${upload.error.message}`);
  const { error } = await supabaseAdmin
    .from("portal_settings")
    .upsert({ key: LOGO_KEY, value: path, updated_at: new Date().toISOString() });
  if (error) throw new Error(`Logo save failed: ${error.message}`);
  if (previous) await supabaseAdmin.storage.from(LOGO_BUCKET).remove([previous]);
}

/** Statuses the management gave to submitted forms, by individual key (see `reviewKey`). */
export async function listReviews(): Promise<Map<string, Review>> {
  const { data, error } = await supabaseAdmin
    .from("submission_reviews")
    .select("individual_key, status, note");
  if (error) throw new Error(`Reviews read failed: ${error.message}`);
  return new Map(
    data.map((row) => [
      row.individual_key,
      { status: row.status as ReviewStatus, note: row.note },
    ]),
  );
}

export async function saveReview(key: string, review: Review): Promise<void> {
  const { error } = await supabaseAdmin.from("submission_reviews").upsert({
    individual_key: key,
    status: review.status,
    note: review.note,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(`Review save failed: ${error.message}`);
}

export async function fetchSheetRows(link: string): Promise<string[][]> {
  const headers = { "Cache-Control": "no-cache", Pragma: "no-cache" };
  let lastStatus = 0;
  for (const candidate of sheetCsvCandidates(link)) {
    const url = `${candidate}${candidate.includes("?") ? "&" : "?"}t=${Date.now()}`;
    let response: Response;
    try {
      response = await fetch(url, { cache: "no-store", headers });
    } catch {
      response = await fetch(url, { headers });
    }
    lastStatus = response.status;
    if (!response.ok) continue;
    const text = await response.text();
    if ((response.headers.get("content-type") ?? "").includes("html") || /^\s*</.test(text)) continue;
    return parseCsv(text);
  }
  throw new Error(`Sheet request failed [${lastStatus}]`);
}

export function isAdminPassword(candidate: string): boolean {
  const expected = process.env["ADMIN_PASSWORD"];
  if (!expected) return false;
  const a = new TextEncoder().encode(candidate);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}
