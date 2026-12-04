CREATE TABLE public.services (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  kind text NOT NULL CHECK (kind IN ('inquiry', 'lovers')),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  sheet_url text NOT NULL DEFAULT '',
  enabled boolean NOT NULL DEFAULT true,
  builtin boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.services TO service_role;

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "No direct access to services" ON public.services
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

INSERT INTO public.services (id, kind, title, description, sheet_url, builtin, sort_order) VALUES
  ('inquiry', 'inquiry', 'الاستعلام عن المعاملات والطلبات', 'استعلام عن اسم مرفوع / راتب العاطلين عبر رقم الهاتف.', 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQxiAtHcv54dnfa3YLQZnUpqoJgYFo0vvyT1MycrZQe24WG19kIOk3hTLYTCdt0s2TVFlukWKkXXumL/pub?output=csv', true, 1),
  ('lovers', 'lovers', 'استمارة المحبين', 'بوابة خاصة بالمنتسبين لتسجيل أفرادهم ومتابعة قوائمهم.', '', true, 2);