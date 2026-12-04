import { describe, expect, it } from "vitest";
import {
  buildSubmission,
  findMember,
  individualSchema,
  listIndividuals,
  nextSerial,
} from "@/lib/lovers";
import { isGoogleSheetUrl, sheetCsvCandidates } from "@/lib/sheet";

// Same shape as the real الانتماء العام sheet: a junk first row, then the titles.
const members = [
  ["Version:1.0 StartHTML", "", "", "", "", "", "", ""],
  ["ت", "الاسم الثلاثي", "رقم الهاتف", "التحصيل الدراسي", "العنوان", "التولد", "ملاحظات", "الرمز"],
  ["1", "زيد عبد السلام لطيف", "7801234567", "دبلوم", "الرافدين", "1992", "", "51234"],
  ["2", "عباس ريسان عوده", "7809876543", "امي", "الصخيين", "1984", "", ""],
];

const lovers = [
  ["ت", "الاسم الثلاثي واللقب", "رقم الهاتف", "اسم الام الثلاثي ", "عنوان السكن ", "التحصيل الثلاثي", "الحاله الزوجيه", "ملاحضات ", "المعرف"],
  ["1", "علي حسن كاظم", "7700000001", "زهراء علي", "الناصرية", "دبلوم", "متزوج", "", "زيد عبد السلام لطيف"],
  ["1", "حسين جاسم محمد", "7700000002", "فاطمة حسن", "الشطرة", "أمي", "أعزب", "", "عباس ريسان عوده"],
  ["2", "كرار سعد عبد", "7700000003", "مريم كاظم", "الناصرية", "بكالوريوس", "أعزب", "جار", " زيد عبد السلام  لطيف "],
];

describe("member sign-in", () => {
  it("accepts the phone with or without the leading zero when the code matches", () => {
    expect(findMember(members, "07801234567", "51234")?.name).toBe("زيد عبد السلام لطيف");
    expect(findMember(members, "7801234567", "٥١٢٣٤")?.name).toBe("زيد عبد السلام لطيف");
  });

  it("refuses a wrong code, an unknown phone and a member with no code set", () => {
    expect(findMember(members, "07801234567", "00000")).toBeNull();
    expect(findMember(members, "07700000000", "51234")).toBeNull();
    expect(findMember(members, "07809876543", "")).toBeNull();
    expect(findMember(members, "07809876543", " ")).toBeNull();
  });
});

describe("member's own list", () => {
  it("shows only the rows whose المعرف is the member, numbered from 1", () => {
    const mine = listIndividuals(lovers, "زيد عبد السلام لطيف");
    expect(mine.map((p) => p.name)).toEqual(["علي حسن كاظم", "كرار سعد عبد"]);
    expect(mine.map((p) => p.serial)).toEqual([1, 2]);
    expect(mine[0]?.phone).toBe("07700000001");
    expect(listIndividuals(lovers, "شخص آخر")).toEqual([]);
    expect(listIndividuals(lovers, "")).toEqual([]);
  });

  it("numbers the next individual after the ones already there", () => {
    expect(nextSerial(0, 0)).toBe(1);
    expect(nextSerial(2, 3)).toBe(4);
  });
});

describe("new individual form", () => {
  const valid = {
    name: "علي حسن كاظم الخفاجي",
    phone: "07700000001",
    motherName: "زهراء علي حسين",
    address: "الناصرية - حي سومر",
    education: "دبلوم",
    marital: "متزوج",
    notes: "",
  };

  it("requires an 11-digit phone and every field except notes", () => {
    expect(individualSchema.safeParse(valid).success).toBe(true);
    expect(individualSchema.safeParse({ ...valid, phone: "0770000001" }).success).toBe(false);
    expect(individualSchema.safeParse({ ...valid, phone: "077000000012" }).success).toBe(false);
    expect(individualSchema.safeParse({ ...valid, name: " " }).success).toBe(false);
    expect(individualSchema.safeParse({ ...valid, motherName: "" }).success).toBe(false);
    expect(individualSchema.safeParse({ ...valid, address: "" }).success).toBe(false);
    expect(individualSchema.safeParse({ ...valid, education: "دكتوراه" }).success).toBe(false);
    expect(individualSchema.safeParse({ ...valid, marital: "" }).success).toBe(false);
  });

  it("fills المعرف with the signed-in member's name", () => {
    const sent = buildSubmission("زيد عبد السلام لطيف", individualSchema.parse(valid));
    expect(sent.guarantorName).toBe("زيد عبد السلام لطيف");
    expect(sent.fullName).toBe(valid.name);
    expect(sent.phone).toBe("07700000001");
  });
});

describe("sheet links", () => {
  it("accepts only Google Sheets links", () => {
    expect(isGoogleSheetUrl("https://docs.google.com/spreadsheets/d/abc/edit")).toBe(true);
    expect(isGoogleSheetUrl("https://example.com/spreadsheets/d/abc")).toBe(false);
    expect(isGoogleSheetUrl("http://docs.google.com/spreadsheets/d/abc")).toBe(false);
  });

  it("reads a shared sheet through its CSV export and keeps a published link as is", () => {
    expect(sheetCsvCandidates("https://docs.google.com/spreadsheets/d/abc/edit?usp=sharing#gid=7")).toEqual([
      "https://docs.google.com/spreadsheets/d/abc/export?format=csv&gid=7",
    ]);
    const published = "https://docs.google.com/spreadsheets/d/e/2PACX-x/pub?output=csv";
    expect(sheetCsvCandidates(published)).toEqual([published]);
  });
});
