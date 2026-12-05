ALTER TABLE public.services ADD COLUMN details text NOT NULL DEFAULT '';

CREATE TABLE public.portal_settings (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.portal_settings TO service_role;
ALTER TABLE public.portal_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.submission_reviews (
  individual_key text PRIMARY KEY,
  status text NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'deficient', 'done')),
  note text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.submission_reviews TO service_role;
ALTER TABLE public.submission_reviews ENABLE ROW LEVEL SECURITY;