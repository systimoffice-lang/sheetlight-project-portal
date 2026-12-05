import { queryOptions } from "@tanstack/react-query";
import { getBranding, getPublicService, listPublicServices } from "./services.functions";

export const servicesQuery = queryOptions({
  queryKey: ["services"],
  queryFn: () => listPublicServices(),
});

export const serviceQuery = (id: string) =>
  queryOptions({
    queryKey: ["services", id],
    queryFn: () => getPublicService({ data: { id } }),
  });

export const brandingQuery = queryOptions({
  queryKey: ["branding"],
  queryFn: () => getBranding(),
  staleTime: 60_000,
});
