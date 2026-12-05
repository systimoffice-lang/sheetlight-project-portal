import { useQuery } from "@tanstack/react-query";
import { Megaphone, Newspaper, ArrowUpLeft } from "lucide-react";
import { publicPortalContent } from "@/lib/portal-content.functions";

export function PortalContentDisplay() {
  const { data } = useQuery({
    queryKey: ["portal-content"],
    queryFn: () => publicPortalContent(),
    staleTime: 60_000,
  });
  if (!data || (!data.ticker.length && !data.news.length && !data.sections.length)) return null;

  return (
    <div className="mb-8 flex flex-col gap-7">
      {data.ticker.length ? (
        <section aria-label="تنويهات عاجلة" className="overflow-hidden rounded-2xl border border-gold/35 bg-emerald/90 text-white shadow-lg">
          <div className="flex min-h-12 items-center gap-3 px-4">
            <span className="flex shrink-0 items-center gap-2 font-extrabold text-gold"><Megaphone className="size-5" /> عاجل</span>
            <div className="min-w-0 flex-1 overflow-x-auto">
              <div className="flex min-w-max items-center gap-10 py-3 text-sm font-semibold">
                {data.ticker.map((item) => <span key={item.id}>{item.message}</span>)}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {data.news.length ? (
        <section aria-labelledby="portal-news-title">
          <div className="mb-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-gold/30" />
            <h2 id="portal-news-title" className="text-gold-gradient flex items-center gap-2 text-lg font-extrabold"><Newspaper className="size-5" /> الأخبار والبيانات الرسمية</h2>
            <span className="h-px flex-1 bg-gold/30" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {data.news.map((news) => (
              <article key={news.id} className="glass-panel overflow-hidden rounded-2xl">
                {news.image_url ? <img src={news.image_url} alt="" loading="lazy" className="h-44 w-full object-cover" /> : null}
                <div className="p-5">
                  {news.published_at ? <time className="text-xs text-muted-foreground" dateTime={news.published_at}>{new Date(news.published_at).toLocaleDateString("ar-IQ")}</time> : null}
                  <h3 className="mt-2 text-lg font-extrabold">{news.title}</h3>
                  {news.summary ? <p className="mt-2 whitespace-pre-wrap text-sm leading-loose text-muted-foreground">{news.summary}</p> : null}
                  {news.body ? <details className="mt-3"><summary className="flex cursor-pointer items-center gap-2 text-sm font-bold text-gold">قراءة التفاصيل <ArrowUpLeft className="size-4" /></summary><p className="mt-3 whitespace-pre-wrap text-sm leading-loose">{news.body}</p></details> : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {data.sections.map((section) => (
        <section key={section.id} aria-labelledby={`section-${section.id}`} className="glass-panel rounded-2xl p-5">
          <h2 id={`section-${section.id}`} className="text-lg font-extrabold text-gold">{section.title}</h2>
          {section.description ? <p className="mt-2 text-sm leading-loose text-muted-foreground">{section.description}</p> : null}
          {section.items.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{section.items.map((item) => (
            <div key={item.id} className="glass-tile rounded-xl p-4">
              {item.image_url ? <img src={item.image_url} alt="" loading="lazy" className="mb-3 max-h-40 w-full rounded-lg object-cover" /> : null}
              <h3 className="font-bold">{item.title}</h3>
              {item.description ? <p className="mt-1 text-sm leading-loose text-muted-foreground">{item.description}</p> : null}
              {item.href ? <a href={item.href} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-bold text-gold">فتح الرابط</a> : null}
            </div>
          ))}</div> : null}
        </section>
      ))}
    </div>
  );
}
