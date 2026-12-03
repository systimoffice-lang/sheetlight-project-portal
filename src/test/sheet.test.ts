import { describe, expect, it } from "vitest";
import { buildWhatsAppUrl, findPersonByPhone, normalizePhone, parseCsv } from "@/lib/sheet";

const csv = [
  "ت,الاسم الرباعي واللقب,اسم الام الثلاثي,السكن,رقم الهاتف,النقوصات",
  "1,محمد علي كاظم مالك الخفاجي,نعيمه داود سلمان,الناصريه- حي سومر,7811845667,",
  '3,حلمي اياد نويع نور,رقيه جاسم محمد,"الناصريه, الموحيه",7810334589,نقص اللقب',
  "12,,,,,",
].join("\r\n");
const rows = parseCsv(csv);

describe("phone lookup", () => {
  it("matches a number typed with or without the leading zero", () => {
    expect(normalizePhone("0781 184 5667")).toBe("7811845667");
    expect(normalizePhone("٠٧٨١١٨٤٥٦٦٧")).toBe("7811845667");
    expect(findPersonByPhone(rows, "07811845667")?.name).toBe("محمد علي كاظم مالك الخفاجي");
    expect(findPersonByPhone(rows, "7811845667")?.name).toBe("محمد علي كاظم مالك الخفاجي");
  });

  it("reports no deficiencies when the column is empty and the text when filled", () => {
    expect(findPersonByPhone(rows, "07811845667")?.deficiencies).toBe("");
    const p = findPersonByPhone(rows, "7810334589");
    expect(p?.deficiencies).toBe("نقص اللقب");
    expect(p?.address).toBe("الناصريه, الموحيه");
    expect(p?.phone).toBe("07810334589");
  });

  it("returns nothing for an unknown or empty number", () => {
    expect(findPersonByPhone(rows, "07000000000")).toBeNull();
    expect(findPersonByPhone(rows, "")).toBeNull();
    expect(findPersonByPhone(rows, "0")).toBeNull();
  });

  it("opens WhatsApp to 9647811845667 with the ready message", () => {
    const url = buildWhatsAppUrl({ name: "حلمي اياد نويع نور", deficiencies: "نقص اللقب" });
    expect(url.startsWith("https://wa.me/9647811845667?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1] ?? "")).toBe(
      "السلام عليكم، أنا حلمي اياد نويع نور، أرسل لكم النقص المطلوب وهو: نقص اللقب",
    );
  });
});
