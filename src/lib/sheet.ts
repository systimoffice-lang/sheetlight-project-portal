// ضع هنا رابط نشر جدول Google Sheets بصيغة CSV (ملف ← مشاركة ← النشر على الويب ← CSV)
export const GOOGLE_SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQxiAtHcv54dnfa3YLQZnUpqoJgYFo0vvyT1MycrZQe24WG19kIOk3hTLYTCdt0s2TVFlukWKkXXumL/pub?output=csv";

export const WHATSAPP_DISPLAY_NUMBER = "07811845667";
export const WHATSAPP_INTL_NUMBER = "9647811845667";

export const SUCCESS_MESSAGE =
  "تم إكمال المعلومات بنجاح.. تحية طيبة وشكر وتقدير لالتزامكم، نود إعلامكم بأنه تم تدقيق ورفع كافة معلوماتكم بنجاح ولا يوجد أي نقص.";

export const NOT_FOUND_MESSAGE =
  "عذراً، رقم الهاتف المدخل غير مسجل في قاعدة البيانات، يرجى التأكد من كتابة الرقم بشكل صحيح والمحاولة مرة أخرى.";

export type Person = {
  name: string;
  motherName: string;
  address: string;
  phone: string;
  deficiencies: string;
};

export type LookupResult =
  | { status: "found"; person: Person }
  | { status: "not_found" }
  | { status: "unavailable" };

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function toLatinDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (d) => {
    const i = ARABIC_DIGITS.indexOf(d);
    return String(i >= 0 ? i : PERSIAN_DIGITS.indexOf(d));
  });
}

/** Digits only, without country code or leading zero, so 0780…, 780… and +964780… all match. */
export function normalizePhone(value: string): string {
  let digits = toLatinDigits(value).replace(/\D/g, "");
  if (digits.startsWith("00964")) digits = digits.slice(5);
  else if (digits.startsWith("964") && digits.length > 10) digits = digits.slice(3);
  return digits.replace(/^0+/, "");
}

export function formatPhone(value: string): string {
  const digits = normalizePhone(value);
  return digits ? `0${digits}` : "";
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src.charAt(i);
    if (quoted) {
      if (ch === '"') {
        if (src.charAt(i + 1) === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src.charAt(i + 1) === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** Columns in order: ت، الاسم الرباعي واللقب، اسم الام الثلاثي، السكن، رقم الهاتف، النقوصات */
export function findPersonByPhone(rows: string[][], phone: string): Person | null {
  const target = normalizePhone(phone);
  if (!target) return null;
  for (const row of rows.slice(1)) {
    const rowPhone = normalizePhone(row[4] ?? "");
    if (rowPhone && rowPhone === target) {
      return {
        name: (row[1] ?? "").trim(),
        motherName: (row[2] ?? "").trim(),
        address: (row[3] ?? "").trim(),
        phone: formatPhone(row[4] ?? ""),
        deficiencies: (row[5] ?? "").trim(),
      };
    }
  }
  return null;
}

export function buildWhatsAppUrl(person: Pick<Person, "name" | "deficiencies">): string {
  const text = `السلام عليكم، أنا ${person.name}، أرسل لكم النقص المطلوب وهو: ${person.deficiencies}`;
  return `https://wa.me/${WHATSAPP_INTL_NUMBER}?text=${encodeURIComponent(text)}`;
}
