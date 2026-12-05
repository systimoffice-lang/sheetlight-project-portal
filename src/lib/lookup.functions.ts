import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { fetchSheetRows, getService } from "./portal.server";
import { findPeopleByPhone, type LookupResult } from "./sheet";

export const lookupByPhone = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        serviceId: z.string().trim().min(1).max(80),
        phone: z.string().trim().min(1).max(40),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<LookupResult> => {
    try {
      const service = await getService(data.serviceId);
      if (!service || !service.enabled || service.kind !== "inquiry" || !service.sheetUrl) {
        return { status: "unavailable" };
      }
      const people = findPeopleByPhone(await fetchSheetRows(service.sheetUrl), data.phone);
      return people.length > 0 ? { status: "found", people } : { status: "not_found" };
    } catch (error) {
      console.error("Sheet lookup failed", error);
      return { status: "unavailable" };
    }
  });
