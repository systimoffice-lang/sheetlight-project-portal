import { Link } from "@tanstack/react-router";
import { ArrowRight, Lock, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export const PORTAL_TITLE = "حركة العصائب - مجموعة المركز";
export const PORTAL_SUBTITLE = "بوابة الاستعلام الإلكتروني وتدقيق البيانات";

export function PortalShell({
  children,
  wide = false,
  home = false,
}: {
  children: ReactNode;
  wide?: boolean;
  home?: boolean;
}) {
  return (
    <main
      className={`mx-auto flex min-h-screen w-full flex-col items-center px-4 py-10 sm:py-14 ${wide ? "max-w-5xl" : "max-w-3xl"}`}
    >
      <header className="fade-up flex flex-col items-center text-center">
        <Link to="/" className="glass-panel rounded-full px-5 py-2.5 sm:px-8 sm:py-3">
          <h1 className="text-gold-gradient font-display text-xl leading-relaxed font-extrabold sm:text-3xl">
            {PORTAL_TITLE}
          </h1>
        </Link>
        <p className="mt-4 text-sm font-semibold tracking-wide text-gold-soft sm:text-lg">
          {PORTAL_SUBTITLE}
        </p>
      </header>

      {home ? null : (
        <nav className="fade-up mt-6 w-full">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-gold-soft transition-colors hover:text-gold"
          >
            <ArrowRight className="size-4" aria-hidden="true" />
            العودة إلى الخدمات الإلكترونية
          </Link>
        </nav>
      )}

      <div className={`w-full ${home ? "mt-8 sm:mt-10" : "mt-3"}`}>{children}</div>

      <footer
        className="fade-up mt-10 flex flex-col items-center gap-3 text-center text-xs text-muted-foreground"
        style={{ animationDelay: "240ms" }}
      >
        <p>جميع البيانات والمعلومات تحت الحمايه المطلقه من قبل مجموعه المركز</p>
        <Link
          to="/admin"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 transition-colors hover:text-gold"
        >
          <Lock className="size-3.5" aria-hidden="true" />
          إدارة البوابة
        </Link>
      </footer>
    </main>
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
