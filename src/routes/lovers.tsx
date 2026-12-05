import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  Phone,
  Plus,
  ShieldAlert,
  UserPlus,
  WifiOff,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  Field,
  Notice,
  PORTAL_TITLE,
  PortalShell,
  StatusBadge,
  primaryButton,
  quietButton,
} from "@/components/portal";
import {
  EDUCATION_OPTIONS,
  LOGIN_FAILED_MESSAGE,
  MARITAL_OPTIONS,
  SAVED_MESSAGE,
  individualSchema,
  welcomeMessage,
  type Individual,
  type IndividualInput,
} from "@/lib/lovers";
import { addIndividual, memberLogin } from "@/lib/lovers.functions";
import { serviceQuery } from "@/lib/services.queries";
import { toLatinDigits } from "@/lib/sheet";

const loversService = serviceQuery("lovers");
const DESCRIPTION = "بوابة خاصة بالمنتسبين: سجّل الدخول برقم هاتفك ورمزك السري لتسجيل أفرادك ومتابعتهم.";

export const Route = createFileRoute("/lovers")({
  loader: ({ context }) => context.queryClient.ensureQueryData(loversService),
  head: () => ({
    meta: [
      { title: `استمارة المحبين | ${PORTAL_TITLE}` },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: `استمارة المحبين | ${PORTAL_TITLE}` },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoversPage,
  errorComponent: () => (
    <PortalShell>
      <Notice icon={WifiOff}>تعذر تحميل الخدمة حالياً، يرجى المحاولة مرة أخرى بعد قليل.</Notice>
    </PortalShell>
  ),
  notFoundComponent: () => (
    <PortalShell>
      <Notice icon={ShieldAlert}>هذه الخدمة غير متاحة حالياً.</Notice>
    </PortalShell>
  ),
});

type Session = {
  phone: string;
  code: string;
  name: string;
  individuals: Individual[];
  listAvailable: boolean;
};

function LoversPage() {
  const { data: service } = useSuspenseQuery(loversService);
  // Kept in memory only: closing or reloading the page signs the member out.
  const [session, setSession] = useState<Session | null>(null);

  if (!service) {
    return (
      <PortalShell>
        <Notice icon={ShieldAlert}>خدمة استمارة المحبين متوقفة حالياً، يرجى مراجعة الإدارة.</Notice>
      </PortalShell>
    );
  }

  return (
    <PortalShell wide={session !== null}>
      {session ? (
        <MemberPanel
          session={session}
          onAdded={(individual) =>
            setSession({ ...session, individuals: [...session.individuals, individual] })
          }
          onSignOut={() => setSession(null)}
        />
      ) : (
        <LoginForm title={service.title} details={service.details} onSignedIn={setSession} />
      )}
    </PortalShell>
  );
}

function LoginForm({
  title,
  details,
  onSignedIn,
}: {
  title: string;
  details: string;
  onSignedIn: (session: Session) => void;
}) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const login = useServerFn(memberLogin);
  const signIn = useMutation({
    mutationFn: () => login({ data: { phone, code } }),
    onSuccess: (result) => {
      if (result.status === "ok") {
        onSignedIn({
          phone,
          code,
          name: result.name,
          individuals: result.individuals,
          listAvailable: result.listAvailable,
        });
      }
    },
  });
  const ready = /\d/.test(phone) && code.trim() !== "";

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ready && !signIn.isPending) signIn.mutate();
  }

  const status = signIn.isError ? "unavailable" : signIn.data?.status;

  return (
    <section
      className="glass-panel fade-up mx-auto w-full max-w-xl rounded-3xl p-5 sm:p-9"
      style={{ animationDelay: "120ms" }}
    >
      <h2 className="text-center text-lg font-extrabold text-gold sm:text-2xl">{title}</h2>
      <p className="mt-2 text-center text-sm text-muted-foreground sm:text-base">
        بوابة خاصة بالمنتسبين. يرجى إدخال رقم الهاتف والرمز السري للتحقق.
      </p>
      {details ? (
        <p className="glass-tile mt-5 rounded-2xl p-4 text-sm leading-loose break-words whitespace-pre-line hover:translate-y-0">
          {details}
        </p>
      ) : null}
      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        <Field label="رقم الهاتف" htmlFor="member-phone">
          <div className="search-field flex items-center gap-3 rounded-2xl px-4">
            <Phone className="size-5 shrink-0 text-gold" aria-hidden="true" />
            <input
              id="member-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              dir="ltr"
              maxLength={20}
              placeholder="07XX XXX XXXX"
              value={phone}
              onChange={(e) => setPhone(toLatinDigits(e.target.value).replace(/[^\d\s+]/g, ""))}
              className="h-13 min-w-0 flex-1 bg-transparent text-center text-lg font-semibold tracking-widest outline-hidden placeholder:text-muted-foreground/60"
            />
          </div>
        </Field>
        <Field label="الرمز السري" htmlFor="member-code">
          <div className="search-field flex items-center gap-3 rounded-2xl px-4">
            <KeyRound className="size-5 shrink-0 text-gold" aria-hidden="true" />
            <input
              id="member-code"
              type="password"
              autoComplete="off"
              dir="ltr"
              maxLength={60}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="h-13 min-w-0 flex-1 bg-transparent text-center text-lg font-semibold tracking-widest outline-hidden"
            />
          </div>
        </Field>
        <button type="submit" disabled={!ready || signIn.isPending} className={primaryButton}>
          {signIn.isPending ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              جارٍ التحقق...
            </>
          ) : (
            <>
              <LogIn className="size-5" aria-hidden="true" />
              دخول
            </>
          )}
        </button>
      </form>

      <div aria-live="polite" className="mt-5 empty:hidden">
        {signIn.isPending ? null : status === "invalid" ? (
          <Notice icon={ShieldAlert}>{LOGIN_FAILED_MESSAGE}</Notice>
        ) : status === "disabled" ? (
          <Notice icon={ShieldAlert}>خدمة استمارة المحبين متوقفة حالياً، يرجى مراجعة الإدارة.</Notice>
        ) : status === "unavailable" ? (
          <Notice icon={WifiOff}>
            تعذر الاتصال بقاعدة البيانات حالياً، يرجى المحاولة مرة أخرى بعد قليل.
          </Notice>
        ) : null}
      </div>
    </section>
  );
}

function MemberPanel({
  session,
  onAdded,
  onSignOut,
}: {
  session: Session;
  onAdded: (individual: Individual) => void;
  onSignOut: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      <section className="glass-panel fade-up flex flex-col items-center gap-4 rounded-3xl p-5 text-center sm:flex-row sm:justify-between sm:p-7 sm:text-right">
        <p className="min-w-0 text-base leading-loose font-bold break-words sm:text-xl">
          {welcomeMessage(session.name)}
        </p>
        <button type="button" onClick={onSignOut} className={`${quietButton} shrink-0`}>
          <LogOut className="size-4" aria-hidden="true" />
          تسجيل الخروج
        </button>
      </section>

      <div aria-live="polite" className="empty:hidden">
        {saved ? (
          <Notice icon={CheckCircle2} tone="success">
            {SAVED_MESSAGE}
          </Notice>
        ) : null}
      </div>

      <section className="glass-panel fade-up rounded-3xl p-5 sm:p-7" style={{ animationDelay: "120ms" }}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-extrabold text-gold sm:text-xl">
            أفرادي المسجلون ({session.individuals.length})
          </h2>
          {adding ? null : (
            <button
              type="button"
              onClick={() => {
                setAdding(true);
                setSaved(false);
              }}
              className={primaryButton}
            >
              <Plus className="size-5" aria-hidden="true" />
              إضافة فرد جديد
            </button>
          )}
        </div>

        {adding ? (
          <AddForm
            session={session}
            onCancel={() => setAdding(false)}
            onSaved={(individual) => {
              onAdded(individual);
              setAdding(false);
              setSaved(true);
            }}
          />
        ) : null}

        {session.listAvailable ? null : (
          <p className="mt-4 text-sm leading-loose text-muted-foreground">
            تعذر جلب سجلك السابق حالياً؛ تظهر هنا الأفراد الذين تضيفهم في هذه الجلسة فقط.
          </p>
        )}

        {session.individuals.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed border-input p-6 text-center text-sm leading-loose text-muted-foreground">
            لم تقم بتسجيل أي فرد بعد. اضغط «إضافة فرد جديد» للبدء.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[56rem] text-right text-sm">
              <thead className="bg-gold/10 text-gold-soft">
                <tr>
                  {["ت", "الاسم الثلاثي واللقب", "حالة الاستمارة", "رقم الهاتف", "اسم الأم الثلاثي", "عنوان السكن", "التحصيل الدراسي", "الحالة الزوجية", "ملاحظات"].map(
                    (title) => (
                      <th key={title} scope="col" className="px-3 py-3 font-bold whitespace-nowrap">
                        {title}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {session.individuals.map((person, i) => (
                  <tr key={`${i}-${person.phone}`} className="border-t border-border">
                    <td className="px-3 py-3 font-bold text-gold">{i + 1}</td>
                    <td className="px-3 py-3 font-semibold">{person.name}</td>
                    <td className="px-3 py-3">
                      <StatusBadge status={person.status} />
                      {person.statusNote ? (
                        <p className="mt-2 min-w-40 text-xs leading-relaxed font-semibold text-warning">
                          المطلوب: {person.statusNote}
                        </p>
                      ) : null}
                    </td>
                    <td dir="ltr" className="px-3 py-3 text-right tracking-wider whitespace-nowrap">
                      {person.phone}
                    </td>
                    <td className="px-3 py-3">{person.motherName}</td>
                    <td className="px-3 py-3">{person.address}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{person.education}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{person.marital}</td>
                    <td className="px-3 py-3 text-muted-foreground">{person.notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

const EMPTY = {
  name: "",
  phone: "",
  motherName: "",
  address: "",
  education: "",
  marital: "",
  notes: "",
};
type FormValues = typeof EMPTY;
type FieldName = keyof FormValues;

function AddForm({
  session,
  onCancel,
  onSaved,
}: {
  session: Session;
  onCancel: () => void;
  onSaved: (individual: Individual) => void;
}) {
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const add = useServerFn(addIndividual);
  const save = useMutation({
    mutationFn: (individual: IndividualInput) =>
      add({
        data: {
          phone: session.phone,
          code: session.code,
          knownCount: session.individuals.length,
          individual,
        },
      }),
    onSuccess: (result) => {
      if (result.status === "saved") onSaved(result.individual);
    },
  });

  function set(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;
    const parsed = individualSchema.safeParse(values);
    if (!parsed.success) {
      const next: Partial<Record<FieldName, string>> = {};
      for (const issue of parsed.error.issues) {
        const name = issue.path[0] as FieldName;
        next[name] =
          name === "phone" ? "رقم الهاتف يجب أن يتكون من 11 رقماً" : "هذا الحقل مطلوب";
      }
      setErrors(next);
      return;
    }
    save.mutate(parsed.data);
  }

  const failed = save.isError || (save.data && save.data.status !== "saved");
  const text = (name: FieldName, label: string, wide = false) => (
    <Field
      label={label}
      htmlFor={`add-${name}`}
      error={errors[name]}
      className={wide ? "sm:col-span-2" : ""}
    >
      <input
        id={`add-${name}`}
        value={values[name]}
        maxLength={150}
        aria-invalid={errors[name] ? true : undefined}
        onChange={(e) => set(name, e.target.value)}
        className="field-input"
      />
    </Field>
  );
  const select = (name: FieldName, label: string, options: readonly string[]) => (
    <Field label={label} htmlFor={`add-${name}`} error={errors[name]}>
      <select
        id={`add-${name}`}
        value={values[name]}
        aria-invalid={errors[name] ? true : undefined}
        onChange={(e) => set(name, e.target.value)}
        className="field-input"
      >
        <option value="">— اختر —</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </Field>
  );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="glass-tile fade-up mt-5 rounded-2xl p-4 hover:translate-y-0 sm:p-6"
    >
      <h3 className="flex items-center gap-2 text-base font-extrabold sm:text-lg">
        <UserPlus className="size-5 text-gold" aria-hidden="true" />
        استمارة إضافة فرد جديد
      </h3>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {text("name", "الاسم الثلاثي واللقب", true)}
        <Field label="رقم الهاتف (11 رقماً)" htmlFor="add-phone" error={errors.phone}>
          <input
            id="add-phone"
            type="tel"
            inputMode="numeric"
            dir="ltr"
            maxLength={11}
            placeholder="07XXXXXXXXX"
            value={values.phone}
            aria-invalid={errors.phone ? true : undefined}
            onChange={(e) => set("phone", toLatinDigits(e.target.value).replace(/\D/g, ""))}
            className="field-input text-right tracking-widest"
          />
        </Field>
        {text("motherName", "اسم الأم الثلاثي")}
        {text("address", "عنوان السكن", true)}
        {select("education", "التحصيل الدراسي", EDUCATION_OPTIONS)}
        {select("marital", "الحالة الزوجية", MARITAL_OPTIONS)}
        <Field label="ملاحظات (اختياري)" htmlFor="add-notes" className="sm:col-span-2">
          <textarea
            id="add-notes"
            rows={2}
            maxLength={500}
            value={values.notes}
            onChange={(e) => set("notes", e.target.value)}
            className="field-input"
          />
        </Field>
      </div>

      {failed && !save.isPending ? (
        <div className="mt-4">
          <Notice icon={WifiOff}>
            تعذر حفظ بيانات الفرد حالياً، لم تُسجَّل البيانات. يرجى المحاولة مرة أخرى أو مراجعة
            الإدارة.
          </Notice>
        </div>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button type="submit" disabled={save.isPending} className={`${primaryButton} sm:flex-1`}>
          {save.isPending ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              جارٍ الحفظ...
            </>
          ) : (
            "حفظ بيانات الفرد"
          )}
        </button>
        <button type="button" onClick={onCancel} disabled={save.isPending} className={quietButton}>
          <X className="size-4" aria-hidden="true" />
          إلغاء
        </button>
      </div>
    </form>
  );
}
