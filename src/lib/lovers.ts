import { z } from "zod";
import { findHeaderRow, normalizePhone, toLatinDigits } from "./sheet";

export const EDUCATION_OPTIONS = [
  "أمي",
  "يقرأ ويكتب",
  "ابتدائية",
  "متوسطة",
  "إعدادية",
  "دبلوم",
  "بكالوريوس",
  "دراسات عليا",
] as const;

export const MARITAL_OPTIONS = ["أعزب", "متزوج", "أرمل", "مطلق"] as const;

export const LOGIN_FAILED_MESSAGE =
  "عذراً، رقم الهاتف أو الرمز السري غير صحيح، يرجى مراجعة الإدارة";
export const SAVED_MESSAGE = "تم تسجيل بيانات الفرد بنجاح وإدراجها ضمن قائمتك";

export function welcomeMessage(name: string): string {
  return `أهلاً ومرحباً بك الأخ ${name} في بوابة تسجيل المحبين`;
}

function phoneDigits(value: string): string {
  return toLatinDigits(value).replace(/\D/g, "");
}

const required = z.string().trim().min(1).max(150);

export const individualSchema = z.object({
  name: required,
  phone: z.string().max(40).transform(phoneDigits).pipe(z.string().regex(/^\d{11}$/)),
  motherName: required,
  address: required,
  education: z.enum(EDUCATION_OPTIONS),
  marital: z.enum(MARITAL_OPTIONS),
  notes: z.string().trim().max(500),
});

export type IndividualInput = z.infer<typeof individualSchema>;

export type Individual = {
  serial: number;
  name: string;
  phone: string;
  motherName: string;
  address: string;
  education: string;
  marital: string;
  notes: string;
  status: ReviewStatus;
  /** What the management asked to fix; only set while the status is "deficient". */
  statusNote: string;
};

/** Every submitted form starts as "processing" until the management reviews it. */
export const REVIEW_STATUSES = ["processing", "deficient", "done"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
export type Review = { status: ReviewStatus; note: string };

export const STATUS_LABELS: Record<ReviewStatus, string> = {
  processing: "قيد المعالجة",
  deficient: "يوجد نقص / ملاحظة",
  done: "تمت المعالجة",
};

/** A submitted form is recognised by its phone and name, whatever its place in the sheet. */
export function reviewKey(phone: string, name: string): string {
  return `${normalizePhone(phone)}|${clean(name)}`;
}

export function reviewOf(reviews: ReadonlyMap<string, Review>, phone: string, name: string): Review {
  const review = reviews.get(reviewKey(phone, name));
  if (!review) return { status: "processing", note: "" };
  return { status: review.status, note: review.status === "deficient" ? review.note : "" };
}

export type Submission = Individual & { owner: string };

function clean(value: string | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function column(header: string[], test: (title: string) => boolean, fallback: number): number {
  const index = header.findIndex(test);
  return index >= 0 ? index : fallback;
}

/** الانتماء العام columns: ت، الاسم الثلاثي، رقم الهاتف، …، الرمز. Found by header title. */
function memberColumns(rows: string[][]) {
  const headerIndex = findHeaderRow(rows, "الهاتف");
  const header = rows[headerIndex] ?? [];
  return {
    first: headerIndex + 1,
    name: column(header, (t) => t.includes("الاسم"), 1),
    phone: column(header, (t) => t.includes("الهاتف"), 2),
    code: column(header, (t) => t.includes("الرمز"), 7),
  };
}

/** A member signs in with the phone (leading zero optional) and the code the admin set for them. */
export function findMember(rows: string[][], phone: string, code: string): { name: string } | null {
  const targetPhone = normalizePhone(phone);
  const targetCode = toLatinDigits(code).trim();
  if (!targetPhone || !targetCode) return null;
  const cols = memberColumns(rows);
  for (const row of rows.slice(cols.first)) {
    const name = clean(row[cols.name]);
    if (!name || normalizePhone(row[cols.phone] ?? "") !== targetPhone) continue;
    // A member whose code cell is empty has no access yet.
    if (toLatinDigits(row[cols.code] ?? "").trim() === targetCode) return { name };
  }
  return null;
}

export function countMembers(rows: string[][]): number {
  const cols = memberColumns(rows);
  return rows.slice(cols.first).filter((row) => clean(row[cols.name]) !== "").length;
}

/** استمارة المحبين columns, in the order the Apps Script writes them; "المعرف" is the 9th. */
function individualColumns(rows: string[][]) {
  const headerIndex = Math.max(findHeaderRow(rows, "المعرف"), 0);
  const header = rows[headerIndex] ?? [];
  return {
    first: headerIndex + 1,
    name: 1,
    phone: 2,
    motherName: 3,
    address: 4,
    education: 5,
    marital: 6,
    notes: 7,
    owner: column(header, (t) => t.includes("المعرف"), 8),
  };
}

/** Only the rows whose "المعرف" is this member's name, numbered from 1 for this member. */
export function listIndividuals(
  rows: string[][],
  memberName: string,
  reviews: ReadonlyMap<string, Review> = new Map(),
): Individual[] {
  const owner = clean(memberName);
  if (!owner) return [];
  return listSubmissions(rows, reviews)
    .filter((row) => row.owner === owner)
    .map((row, i) => {
      const person: Individual & { owner?: string } = { ...row, serial: i + 1 };
      delete person.owner;
      return person;
    });
}

/** Every submitted form in the sheet with its member ("المعرف") and status, for the management. */
export function listSubmissions(
  rows: string[][],
  reviews: ReadonlyMap<string, Review> = new Map(),
): Submission[] {
  const cols = individualColumns(rows);
  return rows
    .slice(cols.first)
    .filter((row) => clean(row[cols.owner]) !== "")
    .map((row, i) => {
      const phone = normalizePhone(row[cols.phone] ?? "");
      const name = clean(row[cols.name]);
      const review = reviewOf(reviews, phone, name);
      return {
        serial: i + 1,
        name,
        phone: phone ? `0${phone}` : "",
        motherName: clean(row[cols.motherName]),
        address: clean(row[cols.address]),
        education: clean(row[cols.education]),
        marital: clean(row[cols.marital]),
        notes: clean(row[cols.notes]),
        status: review.status,
        statusNote: review.note,
        owner: clean(row[cols.owner]),
      };
    });
}

export function countIndividuals(rows: string[][]): number {
  const cols = individualColumns(rows);
  return rows.slice(cols.first).filter((row) => clean(row[cols.owner]) !== "").length;
}

/** Next "ت" for this member: one more than what the sheet and the screen already hold. */
export function nextSerial(sheetCount: number, knownCount: number): number {
  return Math.max(sheetCount, knownCount, 0) + 1;
}

/** JSON the Apps Script reads; it writes "المعرف" from guarantorName and numbers the row itself. */
export function buildSubmission(memberName: string, input: IndividualInput) {
  return {
    fullName: input.name,
    phone: input.phone,
    motherName: input.motherName,
    address: input.address,
    education: input.education,
    maritalStatus: input.marital,
    notes: input.notes,
    guarantorName: memberName,
  };
}
