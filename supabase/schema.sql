-- LeadPulse CRM — Supabase PostgreSQL Schema
-- Run this SQL in your Supabase Dashboard: SQL Editor -> New query -> Run

create table if not exists public.leads (
  id text primary key,
  client_name text not null,
  lead_type text not null check (lead_type in ('New', 'Upselling')),
  location text default '',
  employee_count integer not null default 0,
  approximate_cost numeric not null default 0,
  contact_person text default '',
  contact_number text default '',
  email text,
  stage text not null default 'New' check (
    stage in ('New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost')
  ),
  created_at date not null default current_date,
  closed_at date,
  updated_at timestamptz not null default now(),
  remark text default ''
);

-- If upgrading an existing leads table, safely add the location column:
alter table public.leads add column if not exists location text default '';

-- Helpful indexes for fast dashboard & location analytics
create index if not exists idx_leads_created_at on public.leads (created_at desc);
create index if not exists idx_leads_stage on public.leads (stage);
create index if not exists idx_leads_location on public.leads (location);

-- Enable Row Level Security (RLS)
alter table public.leads enable row level security;

-- NOTE: Open policy below lets your anon key read/write leads directly.
-- For production multi-user security, replace with authenticated user policies.
drop policy if exists "Allow public CRM access" on public.leads;
create policy "Allow public CRM access"
  on public.leads
  for all
  using (true)
  with check (true);

-- Enable realtime updates (optional — lets mobile & Windows sync live)
alter publication supabase_realtime add table public.leads;
