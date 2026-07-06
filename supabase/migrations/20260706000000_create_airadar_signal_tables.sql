create extension if not exists pgcrypto;

create table if not exists public.signal_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null,
  normalized_url text not null unique,
  type text not null check (type in ('primary', 'media', 'analyst', 'social')),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.signal_batches (
  id uuid primary key default gen_random_uuid(),
  contract_version text not null,
  query_date date not null,
  generated_at timestamptz not null,
  topic text not null,
  query text,
  locale text,
  raw_batch jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (query_date, topic)
);

create table if not exists public.signals (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.signal_batches(id) on delete cascade,
  source_id uuid not null references public.signal_sources(id),
  fixture_index integer not null,
  local_id text not null,
  title text not null,
  summary text,
  source_published_at date,
  evidence_claim text not null,
  evidence_confidence text not null check (evidence_confidence in ('high', 'medium', 'low')),
  evidence_checked_at timestamptz not null,
  evidence_notes text,
  impact_level text not null check (impact_level in ('critical', 'high', 'medium', 'low')),
  impact_area text not null,
  impact_why text not null,
  action_recommendation text not null,
  action_next_review_date date not null,
  status text not null check (status in ('new', 'tracking', 'validate', 'act', 'archived')),
  raw_signal jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (batch_id, local_id)
);

create index if not exists signal_sources_type_idx on public.signal_sources(type);
create index if not exists signal_batches_query_date_idx on public.signal_batches(query_date desc);
create index if not exists signals_batch_fixture_index_idx on public.signals(batch_id, fixture_index);
create index if not exists signals_status_idx on public.signals(status);
create index if not exists signals_impact_level_idx on public.signals(impact_level);
create index if not exists signals_source_published_at_idx on public.signals(source_published_at desc);

alter table public.signal_sources enable row level security;
alter table public.signal_batches enable row level security;
alter table public.signals enable row level security;

revoke all on public.signal_sources from anon, authenticated;
revoke all on public.signal_batches from anon, authenticated;
revoke all on public.signals from anon, authenticated;
