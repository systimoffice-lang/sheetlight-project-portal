import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getService, listServices, type ServiceRow } from "./portal.server";

/** What a visitor may know about a service; the sheet link never leaves the server. */
export type PublicService = Pick<ServiceRow, "id" | "kind" | "title" | "description">;

function toPublic(service: ServiceRow): PublicService {
  return {
    id: service.id,
    kind: service.kind,
    title: service.title,
    description: service.description,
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
