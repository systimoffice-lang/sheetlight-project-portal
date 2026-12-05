# بوابة حركة الصادقون - مجموعة المركز

بوابة إلكترونية رسمية لإدارة وعرض الخدمات والأخبار والتنويهات والطلبات.

## التقنية
- React + TypeScript + Vite
- TanStack Start (SSR / server functions)
- Supabase
- Google Sheets / Apps Script للتكاملات القائمة

## التطوير المحلي
يتطلب Node.js و Bun.

```bash
git clone https://github.com/systimoffice-lang/sheetlight-project-portal.git
cd sheetlight-project-portal
bun install
bun run dev
```

## البناء والاختبار

```bash
bun run build
bun run test
```

## النشر المستقل
المشروع قيد تهيئة النشر المستقل على Cloudflare. لا تحذف إعدادات أو أسرار Supabase من بيئة الاستضافة؛ يجب ضبط مفاتيح الخادم كـ Secrets وعدم وضع مفتاح service role في ملفات الواجهة أو المستودع.

## الإعدادات
- إعدادات Supabase العامة موجودة في `src/config/portal.config.ts`.
- مفاتيح الخادم السرية تُضبط من إعدادات بيئة الاستضافة.
- لا ترفع ملفات `.env` إلى GitHub.
