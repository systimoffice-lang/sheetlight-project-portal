import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, FileSearch, HeartHandshake, Inbox, LayoutGrid } from "lucide-react";

import {
  Notice,
  PORTAL_SUBTITLE,
  PORTAL_TITLE,
  PortalLogo,
  PortalName,
  PortalShell,
  primaryButton,
  quietButton,
} from "@/components/portal";
import type { PublicService } from "@/lib/services.functions";
import { PortalContentDisplay } from "@/components/portal-content";
import { servicesQuery } from "@/lib/services.queries";

const DESCRIPTION =
  "البوابة الإلكترونية الرسمية: الاستعلام عن المعاملات والطلبات برقم الهاتف، واستمارة المحبين للمنتسبين.";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () => ({
    meta: [
      { title: `${PORTAL_TITLE} | الخدمات الإلكترونية` },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: PORTAL_TITLE },
      { property: "og:description", content: `${PORTAL_SUBTITLE}. ${DESCRIPTION}` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: () => (
    <PortalShell home>
      <Notice icon={Inbox}>تعذر تحميل الخدمات حالياً، يرجى المحاولة مرة أخرى بعد قليل.</Notice>
    </PortalShell>
  ),
  notFoundComponent: () => (
    <PortalShell home>
      <Notice icon={Inbox}>الصفحة غير موجودة.</Notice>
    </PortalShell>
  ),
});

function Index() {
  const { data: services } = useSuspenseQuery(servicesQuery);

  return (
    <PortalShell home>
      <PortalContentDisplay />
      <section
        className="glass-panel fade-up flex flex-col items-center rounded-[2rem] px-5 py-10 text-center sm:px-10 sm:py-14"
        style={{ animationDelay: "100ms" }}
      >
        <PortalLogo size="hero" />
        <p className="text-gold-gradient mt-9 font-display text-2xl leading-relaxed font-extrabold sm:text-4xl">
          <PortalName />
        </p>
        <p className="mt-2 text-sm font-bold tracking-wide text-gold-soft sm:text-lg">
          {PORTAL_SUBTITLE}
        </p>
        <span className="gold-rule mt-6 w-48" />
        <h2 className="mt-6 text-lg font-extrabold sm:text-2xl">
          مرحباً بكم في البوابة الإلكترونية الرسمية
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-loose text-muted-foreground sm:text-base">
          نضع بين أيديكم خدماتنا الإلكترونية لمتابعة معاملاتكم وطلباتكم بسهولة وخصوصية تامة. اختر
          الخدمة المطلوبة من القائمة أدناه.
        </p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link to="/" hash="services" className={`${primaryButton} sm:min-w-52`}>
            <LayoutGrid className="size-5" aria-hidden="true" />
            الخدمات الإلكترونية
          </Link>
          <Link to="/lovers" className={`${quietButton} border-gold/60 text-base sm:min-w-52`}>
            <HeartHandshake className="size-5 text-gold" aria-hidden="true" />
            استمارة المحبين
          </Link>
        </div>
      </section>

      <section id="services" className="mt-10 scroll-mt-32" aria-labelledby="services-title">
        <div className="fade-up flex items-center gap-4" style={{ animationDelay: "160ms" }}>
          <span className="h-px flex-1 bg-gold/30" />
          <h2 id="services-title" className="text-gold-gradient text-lg font-extrabold sm:text-2xl">
            الخدمات الإلكترونية
          </h2>
          <span className="h-px flex-1 bg-gold/30" />
        </div>

        {services.length === 0 ? (
          <div className="mt-6">
            <Notice icon={Inbox}>لا توجد خدمات متاحة حالياً.</Notice>
          </div>
        ) : (
          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {services.map((service, i) => (
              <li
                key={service.id}
                className="fade-up"
                style={{ animationDelay: `${220 + i * 90}ms` }}
              >
                <ServiceCard service={service} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </PortalShell>
  );
}

function ServiceCard({ service }: { service: PublicService }) {
  const Icon = service.kind === "lovers" ? HeartHandshake : FileSearch;
  const className =
    "glass-panel group flex h-full flex-col gap-4 rounded-3xl p-6 transition-transform duration-300 hover:-translate-y-1";
  const content = (
    <>
      <span className="flex size-14 items-center justify-center rounded-2xl bg-gold/15 text-gold">
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-lg font-extrabold break-words sm:text-xl">{service.title}</h3>
        {service.description ? (
          <p className="mt-2 text-sm leading-loose break-words text-muted-foreground">
            {service.description}
          </p>
        ) : null}
      </div>
      <span className="flex items-center gap-2 text-sm font-bold text-gold">
        الدخول إلى الخدمة
        <ArrowLeft
          className="size-4 transition-transform duration-300 group-hover:-translate-x-1"
          aria-hidden="true"
        />
      </span>
    </>
  );

  return service.kind === "lovers" ? (
    <Link to="/lovers" className={className}>
      {content}
    </Link>
  ) : (
    <Link to="/inquiry/$serviceId" params={{ serviceId: service.id }} className={className}>
      {content}
    </Link>
  );
}
