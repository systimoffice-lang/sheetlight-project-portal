import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  SearchX,
  ShieldCheck,
  User,
  Users,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { Notice, PORTAL_TITLE, PortalShell, StatusBadge } from "@/components/portal";
import { lookupByPhone } from "@/lib/lookup.functions";
import { serviceQuery } from "@/lib/services.queries";
import {
  NOT_FOUND_MESSAGE,
  SUCCESS_MESSAGE,
  WHATSAPP_DISPLAY_NUMBER,
  buildWhatsAppUrl,
  toLatinDigits,
  type LookupResult,
  type Person,
} from "@/lib/sheet";

export const Route = createFileRoute("/inquiry/$serviceId")({
  loader: async ({ context, params }) => {
    const service = await context.queryClient.ensureQueryData(serviceQuery(params.serviceId));
    if (!service || service.kind !== "inquiry") throw notFound();
    return { title: service.title, description: service.description };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} | ${PORTAL_TITLE}` : PORTAL_TITLE;
    const description = loaderData?.description || "استعلم برقم هاتفك عن حالة بياناتك.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: InquiryPage,
  notFoundComponent: () => (
    <PortalShell>
      <Notice icon={SearchX}>هذه الخدمة غير متاحة حالياً.</Notice>
    </PortalShell>
  ),
  errorComponent: () => (
    <PortalShell>
      <Notice icon={WifiOff}>تعذر تحميل الخدمة حالياً، يرجى المحاولة مرة أخرى بعد قليل.</Notice>
    </PortalShell>
  ),
});

function InquiryPage() {
  const { serviceId } = Route.useParams();
  const { data: service } = useSuspenseQuery(serviceQuery(serviceId));
  const [phone, setPhone] = useState("");
  const lookup = useServerFn(lookupByPhone);
  const query = useMutation({
    mutationFn: (value: string) => lookup({ data: { serviceId, phone: value } }),
  });
  const hasDigits = /\d/.test(phone);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasDigits || query.isPending) return;
    query.mutate(phone);
  }

  const result: LookupResult | null = query.isError
    ? { status: "unavailable" }
    : (query.data ?? null);

  return (
    <PortalShell>
      <section
        className="glass-panel fade-up w-full rounded-3xl p-5 sm:p-9"
        style={{ animationDelay: "120ms" }}
      >
        <h2 className="text-center text-lg font-extrabold text-gold sm:text-2xl">
          {service?.title}
        </h2>
        {service?.description ? (
          <p className="mt-2 text-center text-sm text-muted-foreground sm:text-base">
            {service.description}
          </p>
        ) : null}
        {service?.details ? (
          <div className="glass-tile mt-6 flex gap-3 rounded-2xl p-4 hover:translate-y-0 sm:p-5">
            <Info className="mt-1 size-5 shrink-0 text-gold" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-gold-soft sm:text-base">عن هذه الخدمة</h3>
              <p className="mt-1.5 text-sm leading-loose break-words whitespace-pre-line sm:text-base">
                {service.details}
              </p>
            </div>
          </div>
        ) : null}
        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          <label htmlFor="phone" className="text-center text-base font-semibold sm:text-lg">
            أدخل رقم هاتفك للاستعلام
          </label>
          <p className="-mt-2 text-center text-xs leading-relaxed text-muted-foreground sm:text-sm">
            اكتب رقم الهاتف المسجَّل لدى الإدارة، مع الصفر في أوله أو بدونه.
          </p>
          <div className="search-field flex items-center gap-3 rounded-2xl px-4 py-1 sm:px-5">
            <Phone className="size-6 shrink-0 text-gold" aria-hidden="true" />
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              dir="ltr"
              maxLength={20}
              placeholder="07XX XXX XXXX"
              value={phone}
              onChange={(e) => setPhone(toLatinDigits(e.target.value).replace(/[^\d\s+]/g, ""))}
              className="h-14 min-w-0 flex-1 bg-transparent text-center text-xl font-semibold tracking-[0.18em] text-foreground outline-hidden placeholder:tracking-widest placeholder:text-muted-foreground/60 sm:h-16 sm:text-2xl"
            />
          </div>
          <button
            type="submit"
            disabled={!hasDigits || query.isPending}
            className="bg-gold-gradient shimmer flex h-14 items-center justify-center gap-2.5 rounded-2xl text-lg font-extrabold text-primary-foreground shadow-[var(--shadow-gold)] transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:h-16 sm:text-xl"
          >
            {query.isPending ? (
              <>
                <Loader2 className="size-6 animate-spin" aria-hidden="true" />
                جارٍ جلب البيانات...
              </>
            ) : (
              <>
                <Search className="size-6" aria-hidden="true" />
                استعلام
              </>
            )}
          </button>
        </form>

        <div aria-live="polite" className="empty:hidden">
          {result && !query.isPending ? (
            <div key={query.submittedAt} className="mt-7">
              <Result result={result} />
            </div>
          ) : null}
        </div>
      </section>
    </PortalShell>
  );
}

function Result({ result }: { result: LookupResult }) {
  if (result.status === "not_found") {
    return (
      <Notice icon={SearchX}>
        {NOT_FOUND_MESSAGE}
      </Notice>
    );
  }
  if (result.status === "unavailable") {
    return (
      <Notice icon={WifiOff}>
        تعذر الاتصال بقاعدة البيانات حالياً، يرجى المحاولة مرة أخرى بعد قليل.
      </Notice>
    );
  }
  return (
    <div className="flex flex-col gap-8">
      {result.people.length > 1 ? (
        <p className="text-center text-sm font-bold text-gold-soft">
          عدد السجلات المطابقة لهذا الرقم: {result.people.length}
        </p>
      ) : null}
      {result.people.map((person, i) => (
        <PersonCard key={`${i}-${person.name}`} person={person} />
      ))}
    </div>
  );
}

function PersonCard({ person }: { person: Person }) {
  const complete = person.deficiencies === "";
  const tiles: { label: string; value: string; icon: LucideIcon; wide?: boolean; ltr?: boolean }[] =
    [
      { label: "الاسم الرباعي واللقب", value: person.name, icon: User, wide: true },
      { label: "اسم الأم الثلاثي", value: person.motherName, icon: Users },
      { label: "السكن", value: person.address, icon: MapPin },
      { label: "رقم الهاتف", value: person.phone, icon: Phone, wide: true, ltr: true },
    ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/25 pb-3">
        <h3 className="text-base font-extrabold text-gold sm:text-lg">نتيجة الاستعلام</h3>
        <StatusBadge status={complete ? "done" : "deficient"} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {tiles.map((tile, i) => (
          <div
            key={tile.label}
            className={`glass-tile fade-up flex items-center gap-4 rounded-2xl p-4 ${tile.wide ? "sm:col-span-2" : ""}`}
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
              <tile.icon className="size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground sm:text-sm">{tile.label}</p>
              <p
                dir={tile.ltr ? "ltr" : undefined}
                className={`mt-1 text-base font-semibold break-words sm:text-lg ${tile.ltr ? "text-right tracking-widest" : ""}`}
              >
                {tile.value || "—"}
              </p>
            </div>
          </div>
        ))}
      </div>

      {complete ? (
        <div
          data-testid="status-complete"
          className="glow-emerald flex flex-col items-center gap-4 rounded-2xl p-6 text-center"
          style={{ animationDelay: "380ms" }}
        >
          <svg viewBox="0 0 56 56" className="size-16 text-emerald" fill="none" aria-hidden="true">
            <circle
              className="check-circle"
              cx="28"
              cy="28"
              r="25"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              className="check-mark"
              d="M17 29l8 8 15-17"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <p className="flex items-center gap-2 text-lg font-extrabold text-emerald sm:text-xl">
            <ShieldCheck className="size-5" aria-hidden="true" />
            البيانات مكتملة
          </p>
          <p className="text-base leading-loose sm:text-lg">{SUCCESS_MESSAGE}</p>
        </div>
      ) : (
        <div
          data-testid="status-deficient"
          className="glow-warning fade-up flex flex-col items-center gap-4 rounded-2xl p-6 text-center"
          style={{ animationDelay: "380ms" }}
        >
          <AlertTriangle className="size-12 text-warning" aria-hidden="true" />
          <p className="text-base leading-loose sm:text-lg">
            تحية طيبة عزيزي <strong className="font-extrabold text-gold">{person.name}</strong>،
            يرجى العلم بأن لديكم نقص في البيانات والمتمثل بـ: ({" "}
            <strong className="font-extrabold text-warning">{person.deficiencies}</strong> ). يرجى
            مراسلة الرقم{" "}
            <span dir="ltr" className="font-bold tracking-wider text-gold">
              {WHATSAPP_DISPLAY_NUMBER}
            </span>{" "}
            على تطبيق واتساب وإرسال النقص المطلوب لإكمال ملفكم.
          </p>
          <a
            href={buildWhatsAppUrl(person)}
            target="_blank"
            rel="noopener noreferrer"
            className="shimmer flex min-h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-whatsapp px-5 py-3 text-base font-extrabold text-whatsapp-foreground transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99] sm:w-auto sm:text-lg"
          >
            <MessageCircle className="size-6 shrink-0" aria-hidden="true" />
            إرسال النقص عبر واتساب الآن
          </a>
        </div>
      )}
    </div>
  );
}
