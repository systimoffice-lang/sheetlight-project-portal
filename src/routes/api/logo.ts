import { createFileRoute } from "@tanstack/react-router";
import { readLogo } from "@/lib/portal.server";

// The portal logo, shown to every visitor. Its address carries a version, so it can be cached.
export const Route = createFileRoute("/api/logo")({
  server: {
    handlers: {
      GET: async () => {
        const logo = await readLogo().catch(() => null);
        if (!logo) return new Response("Not found", { status: 404 });
        return new Response(logo.body, {
          headers: {
            "Content-Type": logo.type,
            "Cache-Control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
