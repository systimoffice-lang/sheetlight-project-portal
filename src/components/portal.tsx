import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { useRef, type ReactNode } from "react";

import type { ReviewStatus } from "@/lib/lovers";
import { STATUS_LABELS } from "@/lib/lovers";
import { brandingQuery } from "@/lib/services.queries";

export const PORTAL_TITLE = "حركة الصادقون - مجموعة المركز";
export const PORTAL_SUBTITLE = "البوابة الإلكترونية الرسمية";
export const PORTAL_NOTE = "جميع البيانات والمعلومات تحت الحمايه المطلقه من قبل مجموعه المركز";

/**
 * The portal name. Pressing the word «العصائب» three times in a row opens the admin sign-in;
 * there is no visible link to it anywhere.
 */
export function PortalName() {
  const navigate = useNavigate();
  const presses = useRef<number[]>([]);

  function onPress() {
    const now = Date.now();
    presses.current = [...presses.current.filter((t) => now - t < 2000), now];
    if (presses.current.length >= 3) {
      presses.current = [];
      void navigate({ to: "/admin" });
    }
  }

  return (
    <>
      حركة{" "}
      <span onClick={onPress} className="touch-manipulation select-none">
        العصائب
      </span>{" "}
      - مجموعة المركز
    </>
  );
}

/** Mark shown inside the frame until the admin uploads the real logo. */
function Emblem() {
  return (
    <svg viewBox="0 0 64 64" className="size-[62%] text-gold-deep" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
        <rect x="16" y="16" width="32" height="32" />
        <rect x="16" y="16" width="32" height="32" transform="rotate(45 32 32)" />
      </g>
      <circle cx="32" cy="32" r="6" fill="currentColor" />
    </svg>
  );
}

export function PortalLogo({ size }: { size: "bar" | "hero" }) {
  const { data } = useQuery(brandingQuery);
  const hero = size === "hero";
  return (
    <span
      className={`royal-frame flex shrink-0 items-center justify-center overflow-hidden ${hero ? "size-36 rounded-[2rem] sm:size-48" : "size-12 rounded-xl outline-hidden sm:size-14"}`}
    >
      {data?.logoUrl ? (
        <img
          src={data.logoUrl}
          alt="شعار البوابة"
          width={hero ? 192 : 56}
          height={hero ? 192 : 56}
          fetchPriority={hero ? "high" : "auto"}
          className="size-full object-contain p-1.5"
        />
      ) : (
        <Emblem />
      )}
    </span>
  );
}

const navLink =
  "inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-bold text-gold-soft transition-colors hover:bg-gold/10 hover:text-gold sm:px-4";

function SectionLinks({ className }: { className: string }) {
  return (
    <>
      <Link to="/" className={className}>
        الرئيسية
      </Link>
      <Link to="/" hash="services" className={className}>
        الخدمات الإلكترونية
      </Link>
      <Link to="/lovers" className={className}>
        استمارة المحبين
      </Link>
    </>
  );
}

export function PortalShell({
  children,
  wide = false,
  home = false,
}: {
  children: ReactNode;
  wide?: boolean;
  home?: boolean;
}) {
  const width = wide || home ? "max-w-5xl" : "max-w-3xl";
  return (
    <div className="flex min-h-screen flex-col">
      <header className="royal-bar sticky top-0 z-30">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-4 py-2.5 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/" aria-label="الصفحة الرئيسية">
              <PortalLogo size="bar" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-gold-gradient font-display text-base leading-relaxed font-extrabold sm:text-xl">
                <PortalName />
              </h1>
              <p className="text-xs font-semibold text-muted-foreground sm:text-sm">
                {PORTAL_SUBTITLE}
              </p>
            </div>
          </div>
          <nav aria-label="أقسام البوابة" className="-mx-1 flex items-center overflow-x-auto">
            <SectionLinks className={`${navLink} shrink-0`} />
          </nav>
        </div>
      </header>

      <main className={`mx-auto w-full flex-1 px-4 py-8 sm:py-12 ${width}`}>
        {home ? null : (
          <nav className="fade-up mb-3 w-full" aria-label="رجوع">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-gold-soft transition-colors hover:text-gold"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              العودة إلى الخدمات الإلكترونية
            </Link>
          </nav>
        )}
        {children}
      </main>

      <footer className="mt-6 border-t border-gold/25 bg-background/70">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-4 px-4 py-8 text-center">
          <p className="text-gold-gradient text-base font-extrabold sm:text-lg">{PORTAL_TITLE}</p>
          <span className="gold-rule w-40" />
          <p className="max-w-xl text-sm leading-loose text-muted-foreground">{PORTAL_NOTE}</p>
          <nav aria-label="روابط سريعة" className="flex flex-wrap items-center justify-center">
            <SectionLinks className={navLink} />
          </nav>
        </div>
      </footer>
    </div>
  );
}

export function StatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <span className={`status-badge status-${status}`} data-status={status}>
      <span className="size-2 rounded-full bg-current" aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function Notice({
  icon: Icon,
  tone = "warning",
  children,
}: {
  icon: LucideIcon;
  tone?: "warning" | "success";
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "warning" ? "alert" : "status"}
      className={`${tone === "warning" ? "glow-warning fade-up" : "glow-emerald"} flex flex-col items-center gap-3 rounded-2xl p-5 text-center`}
    >
      <Icon
        className={`size-9 ${tone === "warning" ? "text-warning" : "text-emerald"}`}
        aria-hidden="true"
      />
      <p className="text-base leading-loose sm:text-lg">{children}</p>
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string | undefined;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-gold-soft">
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
      {error ? <p className="text-xs font-semibold text-warning">{error}</p> : null}
    </div>
  );
}

export const primaryButton =
  "bg-gold-gradient flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-base font-extrabold text-primary-foreground shadow-[var(--shadow-gold)] transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60";
export const quietButton =
  "flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-input px-5 text-sm font-bold text-foreground transition-colors hover:border-gold hover:text-gold disabled:cursor-not-allowed disabled:opacity-60";
