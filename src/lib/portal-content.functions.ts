import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isAdminPassword } from "./portal.server";

// Content is queried only on the server; public handlers return published/active rows.
const db = supabaseAdmin as any;
const passwordSchema = z.string().min(1).max(200);

export type PortalTickerItem = { id: string; message: string; sort_order: number };
export type PortalNewsItem = {
  id: string; title: string; summary: string; body: string; image_url: string | null;
  published_at: string | null; created_at: string;
};
export type PortalSection = {
  id: string; title: string; description: string; icon: string; slug: string;
  sort_order: number; items: {
    id: string; title: string; description: string; item_type: string;
    href: string | null; image_url: string | null; content: Record<string, unknown>;
    sort_order: number;
  }[];
};
export type PortalContent = {
  ticker: PortalTickerItem[];
  news: PortalNewsItem[];
  sections: PortalSection[];
};

export const publicPortalContent = createServerFn({ method: "GET" }).handler(
  async (): Promise<PortalContent> => {
    const now = new Date().toISOString();
    const [ticker, news, sections] = await Promise.all([
      db.from("portal_ticker_items").select("id,message,sort_order").eq("enabled", true)
        .or(`starts_at.is.null,starts_at.lte.${now}`).or(`ends_at.is.null,ends_at.gt.${now}`)
        .order("sort_order"),
      db.from("portal_news").select("id,title,summary,body,image_url,published_at,created_at")
        .eq("published", true).order("published_at", { ascending: false }).limit(8),
      db.from("portal_sections").select("id,title,description,icon,slug,sort_order")
        .eq("enabled", true).order("sort_order"),
    ]);
    if (ticker.error || news.error || sections.error) {
      console.error("Portal content read failed", ticker.error ?? news.error ?? sections.error);
      return { ticker: [], news: [], sections: [] };
    }
    const sectionRows = sections.data ?? [];
    const ids = sectionRows.map((s: { id: string }) => s.id);
    let items: any[] = [];
    if (ids.length) {
      const result = await db.from("portal_section_items")
        .select("id,section_id,title,description,item_type,href,image_url,content,sort_order")
        .in("section_id", ids).eq("enabled", true).order("sort_order");
      if (result.error) console.error("Portal section items read failed", result.error);
      else items = result.data ?? [];
    }
    return {
      ticker: ticker.data ?? [],
      news: news.data ?? [],
      sections: sectionRows.map((section: any) => ({
        ...section,
        items: items.filter((item) => item.section_id === section.id),
      })),
    };
  },
);

export const adminPortalContent = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password: passwordSchema }).parse(d))
  .handler(async ({ data }) => {
    if (!isAdminPassword(data.password)) return { status: "denied" as const };
    const [ticker, news, sections] = await Promise.all([
      db.from("portal_ticker_items").select("*").order("sort_order"),
      db.from("portal_news").select("*").order("created_at", { ascending: false }),
      db.from("portal_sections").select("*").order("sort_order"),
    ]);
    if (ticker.error || news.error || sections.error) return { status: "failed" as const };
    return { status: "ok" as const, ticker: ticker.data ?? [], news: news.data ?? [], sections: sections.data ?? [] };
  });

const contentInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("ticker"), id: z.string().uuid().optional(), message: z.string().trim().min(1).max(500), enabled: z.boolean() }),
  z.object({ kind: z.literal("news"), id: z.string().uuid().optional(), title: z.string().trim().min(1).max(180), summary: z.string().max(500), body: z.string().max(20000), image_url: z.string().url().nullable().optional(), published: z.boolean(), send_to_ticker: z.boolean() }),
  z.object({ kind: z.literal("section"), id: z.string().uuid().optional(), title: z.string().trim().min(1).max(100), description: z.string().max(300), slug: z.string().regex(/^[a-z0-9-]{2,80}$/), enabled: z.boolean() }),
]);

export const adminSavePortalContent = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password: passwordSchema, item: contentInput }).parse(d))
  .handler(async ({ data }) => {
    if (!isAdminPassword(data.password)) return { status: "denied" as const };
    const item = data.item;
    let table = item.kind === "ticker" ? "portal_ticker_items" : item.kind === "news" ? "portal_news" : "portal_sections";
    const values: Record<string, unknown> = item.kind === "ticker"
      ? { message: item.message, enabled: item.enabled }
      : item.kind === "news"
        ? { title: item.title, summary: item.summary, body: item.body, image_url: item.image_url ?? null,
            published: item.published, send_to_ticker: item.send_to_ticker,
            published_at: item.published ? new Date().toISOString() : null }
        : { title: item.title, description: item.description, slug: item.slug, enabled: item.enabled };
    values.updated_at = new Date().toISOString();
    const query = item.id ? db.from(table).update(values).eq("id", item.id) : db.from(table).insert(values);
    const { error } = await query;
    if (error) { console.error("Portal content save failed", error); return { status: "failed" as const }; }
    if (item.kind === "news" && item.send_to_ticker && !item.id) {
      const { error: tickerError } = await db.from("portal_ticker_items").insert({ message: item.title, enabled: true });
      if (tickerError) console.error("News ticker publish failed", tickerError);
    }
    return { status: "ok" as const };
  });

export const adminDeletePortalContent = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password: passwordSchema, kind: z.enum(["ticker", "news", "section"]), id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    if (!isAdminPassword(data.password)) return { status: "denied" as const };
    const table = data.kind === "ticker" ? "portal_ticker_items" : data.kind === "news" ? "portal_news" : "portal_sections";
    const { error } = await db.from(table).delete().eq("id", data.id);
    if (error) { console.error("Portal content delete failed", error); return { status: "failed" as const }; }
    return { status: "ok" as const };
  });
