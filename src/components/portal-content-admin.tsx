import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { adminDeletePortalContent, adminPortalContent, adminSavePortalContent } from "@/lib/portal-content.functions";
import { Field, primaryButton, quietButton } from "@/components/portal";

type Kind = "ticker" | "news" | "section";
type Draft = {
  id?: string; message: string; enabled: boolean; title: string; summary: string;
  body: string; image_url: string; published: boolean; send_to_ticker: boolean;
  description: string; slug: string;
};
const emptyDraft = (): Draft => ({
  message: "", enabled: true, title: "", summary: "", body: "", image_url: "",
  published: false, send_to_ticker: false, description: "", slug: "",
});

export function PortalContentAdmin({ password }: { password: string }) {
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<Kind>("ticker");
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [problem, setProblem] = useState("");
  const load = useServerFn(adminPortalContent);
  const save = useServerFn(adminSavePortalContent);
  const remove = useServerFn(adminDeletePortalContent);
  const query = useQuery({
    queryKey: ["admin-portal-content"],
    queryFn: () => load({ data: { password } }),
    gcTime: 0,
  });
  const data = query.data?.status === "ok" ? query.data : null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProblem("");
    try {
      let item;
      if (kind === "ticker") item = { kind, id: draft.id, message: draft.message, enabled: draft.enabled };
      else if (kind === "news") item = {
        kind, id: draft.id, title: draft.title, summary: draft.summary, body: draft.body,
        image_url: draft.image_url.trim() || null, published: draft.published, send_to_ticker: draft.send_to_ticker,
      };
      else item = { kind, id: draft.id, title: draft.title, description: draft.description, slug: draft.slug, enabled: draft.enabled };
      const result = await save({ data: { password, item } });
      if (result.status === "ok") {
        setDraft(emptyDraft());
        await queryClient.invalidateQueries({ queryKey: ["admin-portal-content"] });
        await queryClient.invalidateQueries({ queryKey: ["portal-content"] });
      } else setProblem(result.status === "denied" ? "انتهت صلاحية الدخول، أعد تسجيل الدخول." : "تعذر حفظ المحتوى.");
    } catch { setProblem("تعذر الاتصال بالخادم أثناء الحفظ."); }
  }

  async function erase(target: Kind, id: string) {
    if (!window.confirm("هل تريد حذف هذا العنصر نهائياً؟")) return;
    try {
      const result = await remove({ data: { password, kind: target, id } });
      if (result.status === "ok") {
        await queryClient.invalidateQueries({ queryKey: ["admin-portal-content"] });
        await queryClient.invalidateQueries({ queryKey: ["portal-content"] });
      } else setProblem("تعذر حذف العنصر.");
    } catch { setProblem("تعذر الاتصال بالخادم أثناء الحذف."); }
  }

  function edit(target: Kind, row: any) {
    setKind(target);
    setDraft({
      id: row.id, message: row.message ?? "", enabled: row.enabled ?? true,
      title: row.title ?? "", summary: row.summary ?? "", body: row.body ?? "",
      image_url: row.image_url ?? "", published: row.published ?? false,
      send_to_ticker: row.send_to_ticker ?? false, description: row.description ?? "", slug: row.slug ?? "",
    });
    document.getElementById("portal-content-editor")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section className="glass-panel fade-up rounded-3xl p-5 sm:p-7">
      <h3 className="text-lg font-extrabold text-gold">إدارة المحتوى الرسمي</h3>
      <p className="mt-2 text-sm text-muted-foreground">إضافة وتعديل وحذف التنويهات العاجلة والأخبار والأقسام الإضافية.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {([["ticker", "الشريط العاجل"], ["news", "الأخبار والبيانات"], ["section", "الأقسام الإضافية"]] as const).map(([value, label]) => (
          <button key={value} type="button" onClick={() => { setKind(value); setDraft(emptyDraft()); }} className={kind === value ? primaryButton : quietButton}>{label}</button>
        ))}
      </div>
      <form id="portal-content-editor" onSubmit={submit} className="mt-5 grid gap-4 rounded-2xl border border-gold/20 p-4">
        {kind === "ticker" ? (
          <>
            <Field label="نص التنويه" htmlFor="ticker-message"><textarea id="ticker-message" required maxLength={500} value={draft.message} onChange={e => setDraft({ ...draft, message: e.target.value })} className="field-input min-h-24" /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.enabled} onChange={e => setDraft({ ...draft, enabled: e.target.checked })} /> إظهار التنويه للزوار</label>
          </>
        ) : kind === "news" ? (
          <>
            <Field label="عنوان الخبر" htmlFor="news-title"><input id="news-title" required maxLength={180} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} className="field-input" /></Field>
            <Field label="ملخص الخبر" htmlFor="news-summary"><textarea id="news-summary" maxLength={500} value={draft.summary} onChange={e => setDraft({ ...draft, summary: e.target.value })} className="field-input min-h-20" /></Field>
            <Field label="تفاصيل الخبر" htmlFor="news-body"><textarea id="news-body" value={draft.body} onChange={e => setDraft({ ...draft, body: e.target.value })} className="field-input min-h-32" /></Field>
            <Field label="رابط الصورة (اختياري)" htmlFor="news-image"><input id="news-image" type="url" dir="ltr" value={draft.image_url} onChange={e => setDraft({ ...draft, image_url: e.target.value })} className="field-input text-left" /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.published} onChange={e => setDraft({ ...draft, published: e.target.checked })} /> نشر الخبر للزوار</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.send_to_ticker} onChange={e => setDraft({ ...draft, send_to_ticker: e.target.checked })} /> إضافة عنوان الخبر إلى الشريط العاجل</label>
          </>
        ) : (
          <>
            <Field label="اسم القسم" htmlFor="section-title"><input id="section-title" required maxLength={100} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} className="field-input" /></Field>
            <Field label="وصف القسم" htmlFor="section-description"><textarea id="section-description" maxLength={300} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} className="field-input min-h-20" /></Field>
            <Field label="معرّف القسم بالإنجليزية (مثال: announcements)" htmlFor="section-slug"><input id="section-slug" required pattern="[a-z0-9-]{2,80}" dir="ltr" value={draft.slug} onChange={e => setDraft({ ...draft, slug: e.target.value })} className="field-input text-left" /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.enabled} onChange={e => setDraft({ ...draft, enabled: e.target.checked })} /> إظهار القسم للزوار</label>
          </>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={primaryButton}>{draft.id ? "حفظ التعديل" : "إضافة المحتوى"}</button>
          {draft.id ? <button type="button" className={quietButton} onClick={() => setDraft(emptyDraft())}>إلغاء التعديل</button> : null}
        </div>
      </form>
      {problem ? <p role="alert" className="mt-4 rounded-xl border border-warning/40 p-3 text-sm text-warning">{problem}</p> : null}
      {query.isPending ? <p className="mt-4 text-sm text-muted-foreground">جارٍ تحميل المحتوى...</p> : !data ? <p className="mt-4 text-sm text-muted-foreground">تعذر تحميل المحتوى.</p> : (
        <div className="mt-6 flex flex-col gap-5">
          <div><h4 className="font-bold text-gold">التنويهات</h4>{data.ticker.map((row: any) => <div key={row.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold/15 p-3"><span className="text-sm">{row.message}</span><div className="flex gap-2"><button type="button" className={quietButton} onClick={() => edit("ticker", row)}>تعديل</button><button type="button" className={quietButton} onClick={() => erase("ticker", row.id)}>حذف</button></div></div>)}</div>
          <div><h4 className="font-bold text-gold">الأخبار</h4>{data.news.map((row: any) => <div key={row.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold/15 p-3"><span className="text-sm">{row.title} — {row.published ? "منشور" : "مسودة"}</span><div className="flex gap-2"><button type="button" className={quietButton} onClick={() => edit("news", row)}>تعديل</button><button type="button" className={quietButton} onClick={() => erase("news", row.id)}>حذف</button></div></div>)}</div>
          <div><h4 className="font-bold text-gold">الأقسام</h4>{data.sections.map((row: any) => <div key={row.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold/15 p-3"><span className="text-sm">{row.title}</span><div className="flex gap-2"><button type="button" className={quietButton} onClick={() => edit("section", row)}>تعديل</button><button type="button" className={quietButton} onClick={() => erase("section", row.id)}>حذف</button></div></div>)}</div>
        </div>
      )}
    </section>
  );
}
