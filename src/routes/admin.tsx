import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  BarChart3,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
  WifiOff,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  Field,
  Notice,
  PORTAL_TITLE,
  PortalShell,
  primaryButton,
  quietButton,
} from "@/components/portal";
import {
  adminCreateService,
  adminDeleteService,
  adminServices,
  adminStats,
  adminUpdateService,
  type AdminService,
  type AdminServicesResult,
} from "@/lib/admin.functions";
import { isGoogleSheetUrl } from "@/lib/sheet";
import { PortalContentAdmin } from "@/components/portal-content-admin";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: `إدارة البوابة | ${PORTAL_TITLE}` },
      { name: "description", content: "لوحة إدارة البوابة، خاصة بالمدير." },
      { property: "og:title", content: `إدارة البوابة | ${PORTAL_TITLE}` },
      { property: "og:description", content: "لوحة إدارة البوابة، خاصة بالمدير." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const SHEET_HINT =
  "رابط جدول Google Sheets بعد مشاركته «أي شخص لديه الرابط» أو نشره على الويب بصيغة CSV.";

function AdminPage() {
  // The password lives in memory only and is re-checked by the server on every action.
  const [password, setPassword] = useState<string | null>(null);
  const [services, setServices] = useState<AdminService[]>([]);

  return (
    <PortalShell wide={password !== null}>
      {password === null ? (
        <AdminLogin
          onSignedIn={(value, list) => {
            setServices(list);
            setPassword(value);
          }}
        />
      ) : (
        <Dashboard
          password={password}
          services={services}
          onServices={setServices}
          onSignOut={() => setPassword(null)}
        />
      )}
    </PortalShell>
  );
}

function AdminLogin({
  onSignedIn,
}: {
  onSignedIn: (password: string, services: AdminService[]) => void;
}) {
  const [value, setValue] = useState("");
  const load = useServerFn(adminServices);
  const signIn = useMutation({
    mutationFn: () => load({ data: { password: value } }),
    onSuccess: (result) => {
      if (result.status === "ok") onSignedIn(value, result.services);
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (value && !signIn.isPending) signIn.mutate();
  }

  const status = signIn.isError ? "failed" : signIn.data?.status;

  return (
    <section className="glass-panel fade-up mx-auto w-full max-w-xl rounded-3xl p-5 sm:p-9">
      <h2 className="text-center text-lg font-extrabold text-gold sm:text-2xl">إدارة البوابة</h2>
      <p className="mt-2 text-center text-sm text-muted-foreground sm:text-base">
        هذه الصفحة خاصة بالمدير. يرجى إدخال كلمة المرور.
      </p>
      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        <Field label="كلمة مرور المدير" htmlFor="admin-password">
          <div className="search-field flex items-center gap-3 rounded-2xl px-4">
            <KeyRound className="size-5 shrink-0 text-gold" aria-hidden="true" />
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              dir="ltr"
              maxLength={200}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="h-13 min-w-0 flex-1 bg-transparent text-center text-lg font-semibold outline-hidden"
            />
          </div>
        </Field>
        <button type="submit" disabled={!value || signIn.isPending} className={primaryButton}>
          {signIn.isPending ? (
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <LogIn className="size-5" aria-hidden="true" />
          )}
          دخول
        </button>
      </form>
      <div aria-live="polite" className="mt-5 empty:hidden">
        {signIn.isPending ? null : status === "denied" ? (
          <Notice icon={ShieldAlert}>كلمة المرور غير صحيحة.</Notice>
        ) : status === "failed" ? (
          <Notice icon={WifiOff}>تعذر الاتصال حالياً، يرجى المحاولة مرة أخرى بعد قليل.</Notice>
        ) : null}
      </div>
    </section>
  );
}

function Dashboard({
  password,
  services,
  onServices,
  onSignOut,
}: {
  password: string;
  services: AdminService[];
  onServices: (services: AdminService[]) => void;
  onSignOut: () => void;
}) {
  const queryClient = useQueryClient();
  const [problem, setProblem] = useState<string | null>(null);

  function settle(result: AdminServicesResult) {
    if (result.status === "ok") {
      setProblem(null);
      onServices(result.services);
      void queryClient.invalidateQueries({ queryKey: ["services"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
    } else if (result.status === "denied") {
      onSignOut();
    } else {
      setProblem("تعذر حفظ التغيير، يرجى المحاولة مرة أخرى.");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="glass-panel fade-up flex flex-col items-center gap-4 rounded-3xl p-5 sm:flex-row sm:justify-between sm:p-7">
        <h2 className="text-xl font-extrabold text-gold sm:text-2xl">لوحة إدارة البوابة</h2>
        <button type="button" onClick={onSignOut} className={quietButton}>
          <LogOut className="size-4" aria-hidden="true" />
          تسجيل الخروج
        </button>
      </section>

      <Stats password={password} />

      <PortalContentAdmin password={password} />

      {problem ? <Notice icon={WifiOff}>{problem}</Notice> : null}

      <section className="glass-panel fade-up rounded-3xl p-5 sm:p-7" style={{ animationDelay: "160ms" }}>
        <h3 className="text-lg font-extrabold text-gold">الخدمات الظاهرة في الصفحة الرئيسية</h3>
        <ul className="mt-4 flex flex-col gap-4">
          {services.map((service) => (
            <li key={service.id}>
              <ServiceEditor
                service={service}
                password={password}
                onSettled={settle}
                onError={() => setProblem("تعذر حفظ التغيير، يرجى المحاولة مرة أخرى.")}
              />
            </li>
          ))}
        </ul>
      </section>

      <NewService
        password={password}
        onSettled={settle}
        onError={() => setProblem("تعذر إضافة الخدمة، يرجى المحاولة مرة أخرى.")}
      />
    </div>
  );
}

function Stats({ password }: { password: string }) {
  const load = useServerFn(adminStats);
  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => load({ data: { password } }),
    gcTime: 0,
  });
  const data = stats.data?.status === "ok" ? stats.data.stats : null;
  const tiles = data
    ? [
        { label: "المنتسبون (الانتماء العام)", count: data.members },
        ...data.services.map((s) => ({
          label: `المسجلون في ${s.title}`,
          count: s.count,
        })),
      ]
    : [];

  return (
    <section className="glass-panel fade-up rounded-3xl p-5 sm:p-7" style={{ animationDelay: "90ms" }}>
      <h3 className="flex items-center gap-2 text-lg font-extrabold text-gold">
        <BarChart3 className="size-5" aria-hidden="true" />
        إحصائيات سريعة
      </h3>
      {stats.isPending ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          جارٍ جلب الأعداد من الجداول...
        </p>
      ) : !data ? (
        <p className="mt-4 text-sm text-muted-foreground">تعذر جلب الإحصائيات حالياً.</p>
      ) : (
        <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {tiles.map((tile) => (
            <div key={tile.label} className="glass-tile rounded-2xl p-4">
              <dt className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {tile.label}
              </dt>
              <dd className="mt-1 text-3xl font-extrabold text-gold">
                {tile.count === null ? (
                  <span className="text-sm font-semibold text-muted-foreground">
                    تعذرت قراءة الجدول
                  </span>
                ) : (
                  tile.count
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

function ServiceEditor({
  service,
  password,
  onSettled,
  onError,
}: {
  service: AdminService;
  password: string;
  onSettled: (result: AdminServicesResult) => void;
  onError: () => void;
}) {
  const [title, setTitle] = useState(service.title);
  const [description, setDescription] = useState(service.description);
  const [sheetUrl, setSheetUrl] = useState(service.sheetUrl);
  const [confirming, setConfirming] = useState(false);
  const update = useServerFn(adminUpdateService);
  const remove = useServerFn(adminDeleteService);
  const save = useMutation({
    mutationFn: (enabled: boolean) =>
      update({ data: { password, id: service.id, title, description, sheetUrl, enabled } }),
    onSuccess: onSettled,
    onError,
  });
  const destroy = useMutation({
    mutationFn: () => remove({ data: { password, id: service.id } }),
    onSuccess: onSettled,
    onError,
  });
  const busy = save.isPending || destroy.isPending;
  const urlOk = sheetUrl.trim() === "" ? service.kind === "lovers" : isGoogleSheetUrl(sheetUrl);
  const valid = title.trim() !== "" && urlOk;
  const id = `service-${service.id}`;

  return (
    <div className="glass-tile rounded-2xl p-4 hover:translate-y-0 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-muted-foreground">
          {service.kind === "lovers" ? "استمارة المحبين" : "خدمة استعلام برقم الهاتف"}
        </span>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${service.enabled ? "bg-emerald/15 text-emerald" : "bg-warning/15 text-warning"}`}
        >
          {service.enabled ? "ظاهرة للزوار" : "مخفية"}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="عنوان الخدمة" htmlFor={`${id}-title`}>
          <input
            id={`${id}-title`}
            value={title}
            maxLength={80}
            onChange={(e) => setTitle(e.target.value)}
            className="field-input"
          />
        </Field>
        <Field label="الوصف" htmlFor={`${id}-description`}>
          <input
            id={`${id}-description`}
            value={description}
            maxLength={200}
            onChange={(e) => setDescription(e.target.value)}
            className="field-input"
          />
        </Field>
        <Field
          label={service.kind === "lovers" ? "رابط جدول استمارة المحبين" : "رابط جدول البيانات"}
          htmlFor={`${id}-sheet`}
          hint={SHEET_HINT}
          error={urlOk ? undefined : "يرجى إدخال رابط Google Sheets صحيح."}
          className="sm:col-span-2"
        >
          <input
            id={`${id}-sheet`}
            dir="ltr"
            value={sheetUrl}
            maxLength={500}
            aria-invalid={urlOk ? undefined : true}
            onChange={(e) => setSheetUrl(e.target.value)}
            className="field-input text-left text-sm"
          />
        </Field>
      </div>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          disabled={!valid || busy}
          onClick={() => save.mutate(service.enabled)}
          className={primaryButton}
        >
          {save.isPending ? (
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-5" aria-hidden="true" />
          )}
          حفظ التعديلات
        </button>
        <button
          type="button"
          disabled={!valid || busy}
          onClick={() => save.mutate(!service.enabled)}
          className={quietButton}
        >
          {service.enabled ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
          {service.enabled ? "إخفاء الخدمة" : "إظهار الخدمة"}
        </button>
        {service.builtin ? null : confirming ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => destroy.mutate()}
            className={`${quietButton} border-destructive text-destructive`}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            تأكيد الحذف النهائي
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirming(true)}
            className={quietButton}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            حذف الخدمة
          </button>
        )}
      </div>
    </div>
  );
}

function NewService({
  password,
  onSettled,
  onError,
}: {
  password: string;
  onSettled: (result: AdminServicesResult) => void;
  onError: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sheetUrl, setSheetUrl] = useState("");
  const create = useServerFn(adminCreateService);
  const add = useMutation({
    mutationFn: () => create({ data: { password, title, description, sheetUrl } }),
    onSuccess: (result) => {
      if (result.status === "ok") {
        setTitle("");
        setDescription("");
        setSheetUrl("");
      }
      onSettled(result);
    },
    onError,
  });
  const urlOk = isGoogleSheetUrl(sheetUrl);
  const valid = title.trim() !== "" && urlOk;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (valid && !add.isPending) add.mutate();
  }

  return (
    <form
      onSubmit={onSubmit}
      className="glass-panel fade-up rounded-3xl p-5 sm:p-7"
      style={{ animationDelay: "220ms" }}
    >
      <h3 className="text-lg font-extrabold text-gold">إضافة خدمة استعلام جديدة</h3>
      <p className="mt-2 text-sm leading-loose text-muted-foreground">
        يجب أن تكون أعمدة الجدول بهذا الترتيب: ت، الاسم الرباعي واللقب، اسم الأم الثلاثي، السكن، رقم
        الهاتف، النقوصات.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="عنوان الخدمة" htmlFor="new-title">
          <input
            id="new-title"
            value={title}
            maxLength={80}
            onChange={(e) => setTitle(e.target.value)}
            className="field-input"
          />
        </Field>
        <Field label="الوصف (اختياري)" htmlFor="new-description">
          <input
            id="new-description"
            value={description}
            maxLength={200}
            onChange={(e) => setDescription(e.target.value)}
            className="field-input"
          />
        </Field>
        <Field
          label="رابط جدول البيانات"
          htmlFor="new-sheet"
          hint={SHEET_HINT}
          error={sheetUrl.trim() !== "" && !urlOk ? "يرجى إدخال رابط Google Sheets صحيح." : undefined}
          className="sm:col-span-2"
        >
          <input
            id="new-sheet"
            dir="ltr"
            value={sheetUrl}
            maxLength={500}
            onChange={(e) => setSheetUrl(e.target.value)}
            className="field-input text-left text-sm"
          />
        </Field>
      </div>
      <button type="submit" disabled={!valid || add.isPending} className={`${primaryButton} mt-5`}>
        {add.isPending ? (
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        ) : (
          <Plus className="size-5" aria-hidden="true" />
        )}
        إضافة الخدمة
      </button>
    </form>
  );
}
