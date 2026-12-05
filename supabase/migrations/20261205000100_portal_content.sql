-- Official portal content: ticker, news, and dynamic sections.
-- Public visitors can read published/enabled content. Mutations are server-only.
create extension if not exists pgcrypto;

create table if not exists public.portal_ticker_items (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 1 and 500),
  enabled boolean not null default true,
  sort_order integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ticker_valid_window check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table if not exists public.portal_news (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 180),
  summary text not null default '' check (char_length(summary) <= 500),
  body text not null default '',
  image_url text,
  published boolean not null default false,
  send_to_ticker boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.portal_sections (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 300),
  icon text not null default 'layout-grid',
  slug text not null unique,
  sort_order integer not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.portal_section_items (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.portal_sections(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '' check (char_length(description) <= 500),
  item_type text not null default 'link' check (item_type in ('link','card','text')),
  href text,
  image_url text,
  content jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists portal_ticker_active_order_idx
  on public.portal_ticker_items (enabled, sort_order);
create index if not exists portal_news_published_idx
  on public.portal_news (published, published_at desc);
create index if not exists portal_sections_visible_order_idx
  on public.portal_sections (enabled, sort_order);
create index if not exists portal_section_items_order_idx
  on public.portal_section_items (section_id, enabled, sort_order);

alter table public.portal_ticker_items enable row level security;
alter table public.portal_news enable row level security;
alter table public.portal_sections enable row level security;
alter table public.portal_section_items enable row level security;

-- Read-only public policies. Admin writes must go through authenticated server
-- functions that verify the administrator password and use server credentials.
drop policy if exists "Public reads active ticker" on public.portal_ticker_items;
create policy "Public reads active ticker" on public.portal_ticker_items
  for select to anon, authenticated
  using (
    enabled = true
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
  );

drop policy if exists "Public reads published news" on public.portal_news;
create policy "Public reads published news" on public.portal_news
  for select to anon, authenticated using (published = true);

drop policy if exists "Public reads enabled sections" on public.portal_sections;
create policy "Public reads enabled sections" on public.portal_sections
  for select to anon, authenticated using (enabled = true);

drop policy if exists "Public reads enabled section items" on public.portal_section_items;
create policy "Public reads enabled section items" on public.portal_section_items
  for select to anon, authenticated using (
    enabled = true and exists (
      select 1 from public.portal_sections s
      where s.id = section_id and s.enabled = true
    )
  );

grant select on public.portal_ticker_items to anon, authenticated;
grant select on public.portal_news to anon, authenticated;
grant select on public.portal_sections to anon, authenticated;
grant select on public.portal_section_items to anon, authenticated;

-- No INSERT/UPDATE/DELETE grants are given to anon or authenticated roles.
