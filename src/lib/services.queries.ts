import { queryOptions } from "@tanstack/react-query";
import { getPublicService, listPublicServices } from "./services.functions";

export const servicesQuery = queryOptions({
  queryKey: ["services"],
  queryFn: () => listPublicServices(),
});

export const serviceQuery = (id: string) =>
  queryOptions({
    queryKey: ["services", id],
    queryFn: () => getPublicService({ data: { id } }),
  });
