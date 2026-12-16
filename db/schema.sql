-- DealRadar persistence model. Intended for PostgreSQL/Supabase.
create extension if not exists pgcrypto;

create table if not exists stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  network text not null check (network in ('adtraction','partner-ads','tradetracker')),
  program_id text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists stores_name_network_unique on stores(name, network);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  external_id text,
  ean text,
  brand text,
  name text not null,
  category text,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists products_ean_unique on products(ean) where ean is not null;
-- Partial index. persistDealSnapshot must use ON CONFLICT (external_id) WHERE external_id IS NOT NULL.
create unique index if not exists products_external_id_unique on products(external_id) where external_id is not null;

create table if not exists offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  store_id uuid not null references stores(id) on delete cascade,
  price numeric(12,2) not null check (price > 0),
  previous_price numeric(12,2),
  stock text not null default 'unknown' check (stock in ('in_stock','out_of_stock','unknown')),
  product_url text not null,
  affiliate_url text not null,
  last_seen_at timestamptz not null default now(),
  unique(product_id, store_id)
);

create table if not exists price_observations (
  id bigserial primary key,
  product_id uuid not null references products(id) on delete cascade,
  store_id uuid not null references stores(id) on delete cascade,
  price numeric(12,2) not null check (price > 0),
  observed_at timestamptz not null default now()
);

create index if not exists price_observations_lookup on price_observations(product_id, store_id, observed_at desc);

create table if not exists deal_scores (
  offer_id uuid primary key references offers(id) on delete cascade,
  score integer not null check (score between 0 and 100),
  label text not null,
  reasons jsonb not null default '[]'::jsonb,
  calculated_at timestamptz not null default now()
);

create table if not exists click_events (
  id bigserial primary key,
  uid text,
  merchant text,
  product_id text,
  affiliate_url text not null,
  referrer text,
  clicked_at timestamptz not null default now()
);

create index if not exists click_events_uid on click_events (uid, clicked_at desc);
create index if not exists click_events_clicked_at on click_events (clicked_at desc);

-- One rendered catalog. Pages and the sitemap read this instead of downloading feeds.
-- RLS is on with no policies so the Data API cannot read it; the table owner (DATABASE_URL) bypasses RLS.
create table if not exists catalog_snapshots (
  id smallint primary key,
  generated_at timestamptz not null,
  payload jsonb not null,
  constraint catalog_snapshots_one_row check (id = 1)
);

alter table catalog_snapshots enable row level security;

-- Weekly email. The app role dealradar_app does not bypass RLS, so it needs the same
-- app_full_access policy as the other tables. anon, authenticated and service_role
-- are revoked so subscriber addresses stay off the Data API.
create table if not exists newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  status text not null default 'pending',
  confirm_token text,
  unsubscribe_token text not null,
  consent_text text not null,
  consent_version text not null,
  consented_at timestamptz not null default now(),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  confirm_email_status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint newsletter_subscribers_email_unique unique (email),
  constraint newsletter_subscribers_email_shape check (
    email = lower(email)
    and char_length(email) between 3 and 254
    and position('@' in email) > 1
    and email !~ '[[:space:]]'
  ),
  constraint newsletter_subscribers_status_check check (status in ('pending', 'confirmed', 'unsubscribed')),
  constraint newsletter_subscribers_confirm_email_status_check check (confirm_email_status in ('pending', 'sent', 'skipped'))
);

create unique index if not exists newsletter_subscribers_confirm_token_idx
  on newsletter_subscribers (confirm_token) where confirm_token is not null;
create unique index if not exists newsletter_subscribers_unsubscribe_token_idx
  on newsletter_subscribers (unsubscribe_token);
create index if not exists newsletter_subscribers_confirmed_idx
  on newsletter_subscribers (created_at, id) where status = 'confirmed';
create index if not exists newsletter_subscribers_confirm_queue_idx
  on newsletter_subscribers (created_at, id)
  where status = 'pending' and confirm_email_status = 'pending';

create table if not exists newsletter_deliveries (
  id bigint generated always as identity primary key,
  subscriber_id uuid not null references newsletter_subscribers (id) on delete cascade,
  issue_key text not null,
  status text not null default 'sending',
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  constraint newsletter_deliveries_once unique (subscriber_id, issue_key),
  constraint newsletter_deliveries_status_check check (status in ('sending', 'sent', 'failed'))
);

alter table newsletter_subscribers enable row level security;
alter table newsletter_deliveries enable row level security;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'dealradar_app') then
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = 'newsletter_subscribers' and policyname = 'app_full_access'
    ) then
      create policy app_full_access on public.newsletter_subscribers
        for all to dealradar_app using (true) with check (true);
    end if;
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = 'newsletter_deliveries' and policyname = 'app_full_access'
    ) then
      create policy app_full_access on public.newsletter_deliveries
        for all to dealradar_app using (true) with check (true);
    end if;
    grant select, insert, update, delete on public.newsletter_subscribers to dealradar_app;
    grant select, insert, update, delete on public.newsletter_deliveries to dealradar_app;
    execute format(
      'grant usage, select on sequence %s to dealradar_app',
      pg_get_serial_sequence('public.newsletter_deliveries', 'id')
    );
  end if;

  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on table public.newsletter_subscribers from anon';
    execute 'revoke all on table public.newsletter_deliveries from anon';
    execute format('revoke all on sequence %s from anon', pg_get_serial_sequence('public.newsletter_deliveries', 'id'));
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on table public.newsletter_subscribers from authenticated';
    execute 'revoke all on table public.newsletter_deliveries from authenticated';
    execute format('revoke all on sequence %s from authenticated', pg_get_serial_sequence('public.newsletter_deliveries', 'id'));
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'revoke all on table public.newsletter_subscribers from service_role';
    execute 'revoke all on table public.newsletter_deliveries from service_role';
    execute format('revoke all on sequence %s from service_role', pg_get_serial_sequence('public.newsletter_deliveries', 'id'));
  end if;
end $$;
