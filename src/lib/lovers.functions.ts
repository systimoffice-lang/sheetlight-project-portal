import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  buildSubmission,
  findMember,
  individualSchema,
  listIndividuals,
  nextSerial,
  type Individual,
} from "./lovers";
import {
  LOVERS_SCRIPT_URL,
  MEMBERS_SHEET_URL,
  fetchSheetRows,
  getService,
  listReviews,
} from "./portal.server";

const credentials = {
  phone: z.string().trim().min(1).max(40),
  code: z.string().trim().min(1).max(60),
};

export type MemberLoginResult =
  | { status: "ok"; name: string; individuals: Individual[]; listAvailable: boolean }
  | { status: "invalid" }
  | { status: "disabled" }
  | { status: "unavailable" };

export type AddIndividualResult =
  | { status: "saved"; individual: Individual }
  | { status: "invalid" }
  | { status: "disabled" }
  | { status: "failed" };

/** Every call re-checks the phone and code, then reads only that member's own rows. */
async function signIn(phone: string, code: string) {
  const service = await getService("lovers");
  if (!service || !service.enabled) return { status: "disabled" as const };
  const member = findMember(await fetchSheetRows(MEMBERS_SHEET_URL), phone, code);
  if (!member) return { status: "invalid" as const };
  let individuals: Individual[] = [];
  let listAvailable = false;
  if (service.sheetUrl) {
    try {
      const [rows, reviews] = await Promise.all([fetchSheetRows(service.sheetUrl), listReviews()]);
      individuals = listIndividuals(rows, member.name, reviews);
      listAvailable = true;
    } catch (error) {
      console.error("Lovers sheet read failed", error);
    }
  }
  return { status: "ok" as const, name: member.name, individuals, listAvailable };
}

export const memberLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object(credentials).parse(d))
  .handler(async ({ data }): Promise<MemberLoginResult> => {
    try {
      const session = await signIn(data.phone, data.code);
      return session;
    } catch (error) {
      console.error("Member sign-in failed", error);
      return { status: "unavailable" };
    }
  });

/** Sends the row to the Apps Script and returns the serial ("ت") it gave the row, if it said. */
async function sendToSheet(payload: Record<string, string>): Promise<number | null> {
  const response = await fetch(LOVERS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    redirect: "follow",
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Apps Script failed [${response.status}]: ${text.slice(0, 300)}`);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    // A deployment that is not open to "Anyone" answers with a Google sign-in page.
    throw new Error(`Apps Script did not return its JSON result: ${text.slice(0, 200)}`);
  }
  const result = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  if (result["result"] !== "success") {
    throw new Error(`Apps Script reported an error: ${text.slice(0, 300)}`);
  }
  const seq = Number(result["seq"]);
  return Number.isInteger(seq) && seq > 0 ? seq : null;
}

export const addIndividual = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        ...credentials,
        knownCount: z.number().int().min(0).max(100000),
        individual: individualSchema,
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<AddIndividualResult> => {
    try {
      const session = await signIn(data.phone, data.code);
      if (session.status !== "ok") return session;
      const seq = await sendToSheet(buildSubmission(session.name, data.individual));
      const serial = seq ?? nextSerial(session.individuals.length, data.knownCount);
      return { status: "saved", individual: { serial, ...data.individual, status: "processing", statusNote: "" },
      };
    } catch (error) {
      console.error("Saving individual failed", error);
      return { status: "failed" };
    }
  });
