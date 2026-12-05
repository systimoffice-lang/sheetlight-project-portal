import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  REVIEW_STATUSES,
  countIndividuals,
  countMembers,
  listSubmissions,
  reviewKey,
  type Submission,
} from "./lovers";
import {
  MEMBERS_SHEET_URL,
  createInquiryService,
  deleteService,
  fetchSheetRows,
  getService,
  isAdminPassword,
  listReviews,
  listServices,
  moveService,
  saveLogo,
  saveReview,
  updateService,
  LOGO_TYPES,
  type ServiceRow,
} from "./portal.server";
import { isGoogleSheetUrl, normalizePhone } from "./sheet";

const password = z.string().min(1).max(200);
const title = z.string().trim().min(1).max(80);
const description = z.string().trim().max(200);
const details = z.string().trim().max(2000);
const sheetUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || isGoogleSheetUrl(v));

export type AdminService = ServiceRow;
export type AdminServicesResult =
  | { status: "ok"; services: AdminService[] }
  | { status: "denied" }
  | { status: "failed" };

export type AdminStats = {
  members: number | null;
  services: { id: string; title: string; kind: ServiceRow["kind"]; count: number | null }[];
};
export type AdminStatsResult = { status: "ok"; stats: AdminStats } | { status: "denied" };

async function guarded(
  candidate: string,
  work: () => Promise<void>,
): Promise<AdminServicesResult> {
  if (!isAdminPassword(candidate)) return { status: "denied" };
  try {
    await work();
    return { status: "ok", services: await listServices() };
  } catch (error) {
    console.error("Admin action failed", error);
    return { status: "failed" };
  }
}

export const adminServices = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password }).parse(d))
  .handler(({ data }) => guarded(data.password, async () => {}));

export const adminCreateService = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        password,
        title,
        description,
        details,
        sheetUrl: sheetUrl.refine((v) => v !== ""),
        enabled: z.boolean(),
      })
      .parse(d),
  )
  .handler(({ data }) => guarded(data.password, () => createInquiryService(data)));

export const adminUpdateService = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        password,
        id: z.string().min(1).max(80),
        title,
        description,
        details,
        sheetUrl,
        enabled: z.boolean(),
      })
      .parse(d),
  )
  .handler(({ data }) => guarded(data.password, () => updateService(data)));

export const adminDeleteService = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password, id: z.string().min(1).max(80) }).parse(d))
  .handler(({ data }) => guarded(data.password, () => deleteService(data.id)));

export const adminMoveService = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({ password, id: z.string().min(1).max(80), direction: z.enum(["up", "down"]) })
      .parse(d),
  )
  .handler(({ data }) => guarded(data.password, () => moveService(data.id, data.direction)));

export type AdminActionResult = { status: "ok" } | { status: "denied" } | { status: "failed" };

/** The logo arrives as base64 text; the 2 MB limit is checked here and by the storage itself. */
export const adminUploadLogo = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        password,
        contentType: z.string().refine((v) => v in LOGO_TYPES),
        base64: z.string().min(1).max(2_800_000),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<AdminActionResult> => {
    if (!isAdminPassword(data.password)) return { status: "denied" };
    try {
      const binary = atob(data.base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      await saveLogo(bytes, data.contentType);
      return { status: "ok" };
    } catch (error) {
      console.error("Logo upload failed", error);
      return { status: "failed" };
    }
  });

export type AdminSubmissionsResult =
  | { status: "ok"; submissions: Submission[] }
  | { status: "denied" }
  | { status: "failed" };

export const adminSubmissions = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password }).parse(d))
  .handler(async ({ data }): Promise<AdminSubmissionsResult> => {
    if (!isAdminPassword(data.password)) return { status: "denied" };
    try {
      const service = await getService("lovers");
      if (!service?.sheetUrl) return { status: "ok", submissions: [] };
      const [rows, reviews] = await Promise.all([fetchSheetRows(service.sheetUrl), listReviews()]);
      return { status: "ok", submissions: listSubmissions(rows, reviews) };
    } catch (error) {
      console.error("Submissions read failed", error);
      return { status: "failed" };
    }
  });

export const adminSetReview = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        password,
        phone: z.string().trim().min(1).max(40),
        name: z.string().trim().min(1).max(150),
        status: z.enum(REVIEW_STATUSES),
        note: z.string().trim().max(500),
      })
      // A deficiency must say what is missing, so the owner of the form knows what to fix.
      .refine((v) => v.status !== "deficient" || v.note !== "")
      .parse(d),
  )
  .handler(async ({ data }): Promise<AdminActionResult> => {
    if (!isAdminPassword(data.password)) return { status: "denied" };
    try {
      await saveReview(reviewKey(data.phone, data.name), {
        status: data.status,
        note: data.status === "deficient" ? data.note : "",
      });
      return { status: "ok" };
    } catch (error) {
      console.error("Review save failed", error);
      return { status: "failed" };
    }
  });

async function count(link: string, counter: (rows: string[][]) => number | null) {
  if (!link) return null;
  try {
    return counter(await fetchSheetRows(link));
  } catch (error) {
    console.error("Stats sheet read failed", error);
    return null;
  }
}

export const adminStats = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password }).parse(d))
  .handler(async ({ data }): Promise<AdminStatsResult> => {
    if (!isAdminPassword(data.password)) return { status: "denied" };
    const services = await listServices();
    const [members, ...counts] = await Promise.all([
      count(MEMBERS_SHEET_URL, countMembers),
      ...services.map((s) =>
        count(
          s.sheetUrl,
          s.kind === "lovers"
            ? countIndividuals
            : (rows) => rows.slice(1).filter((r) => normalizePhone(r[4] ?? "") !== "").length,
        ),
      ),
    ]);
    return {
      status: "ok",
      stats: {
        members: members ?? null,
        services: services.map((s, i) => ({
          id: s.id,
          title: s.title,
          kind: s.kind,
          count: counts[i] ?? null,
        })),
      },
    };
  });
