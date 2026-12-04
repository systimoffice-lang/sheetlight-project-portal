import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { countIndividuals, countMembers } from "./lovers";
import {
  MEMBERS_SHEET_URL,
  createInquiryService,
  deleteService,
  fetchSheetRows,
  isAdminPassword,
  listServices,
  updateService,
  type ServiceRow,
} from "./portal.server";
import { isGoogleSheetUrl, normalizePhone } from "./sheet";

const password = z.string().min(1).max(200);
const title = z.string().trim().min(1).max(80);
const description = z.string().trim().max(200);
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
      .object({ password, title, description, sheetUrl: sheetUrl.refine((v) => v !== "") })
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
        sheetUrl,
        enabled: z.boolean(),
      })
      .parse(d),
  )
  .handler(({ data }) => guarded(data.password, () => updateService(data)));

export const adminDeleteService = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password, id: z.string().min(1).max(80) }).parse(d))
  .handler(({ data }) => guarded(data.password, () => deleteService(data.id)));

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
