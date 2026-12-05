import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getLogoUrl, getService, listServices, type ServiceRow } from "./portal.server";

/** What a visitor may know about a service; the sheet link never leaves the server. */
export type PublicService = Pick<ServiceRow, "id" | "kind" | "title" | "description" | "details">;

function toPublic(service: ServiceRow): PublicService {
  return {
    id: service.id,
    kind: service.kind,
    title: service.title,
    description: service.description,
    details: service.details,
  };
}

export const listPublicServices = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicService[]> => {
    try {
      return (await listServices()).filter((s) => s.enabled).map(toPublic);
    } catch (error) {
      console.error("Services list failed", error);
      return [];
    }
  },
);

export const getPublicService = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().trim().min(1).max(80) }).parse(d))
  .handler(async ({ data }): Promise<PublicService | null> => {
    const service = await getService(data.id);
    return service && service.enabled ? toPublic(service) : null;
  });

export type Branding = { logoUrl: string | null };

export const getBranding = createServerFn({ method: "GET" }).handler(async (): Promise<Branding> => {
  try {
    return { logoUrl: await getLogoUrl() };
  } catch (error) {
    console.error("Branding read failed", error);
    return { logoUrl: null };
  }
});
