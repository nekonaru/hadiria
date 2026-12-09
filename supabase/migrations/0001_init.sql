-- Hadiria initial schema for Supabase (Postgres).
-- The app talks to this database with the service role key from the server only.
-- Row level security is enabled with no policies, so the anon key cannot read anything.

create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  username text not null unique,
  password_hash text not null,
  role text not null default 'panitia' check (role in ('admin', 'panitia')),
  created_at timestamptz not null default now()
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  location text not null default '',
  event_date date not null,
  open_at timestamptz not null,
  close_at timestamptz not null,
  qr_mode text not null default 'static' check (qr_mode in ('static', 'dynamic')),
  qr_secret text not null,
  status text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  form_schema jsonb not null default '[]'::jsonb,
  identity_field text,
  created_by uuid not null references users (id),
  created_at timestamptz not null default now()
);

create table if not exists attendances (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  display_name text not null,
  identity_value text,
  checked_in_at timestamptz not null default now(),
  method text not null default 'qr' check (method in ('qr', 'manual')),
  input_by uuid references users (id),
  device_id text,
  flagged boolean not null default false
);

create unique index if not exists ux_attendances_event_identity
  on attendances (event_id, identity_value)
  where identity_value is not null;

create index if not exists ix_attendances_event_time
  on attendances (event_id, checked_in_at desc);

create index if not exists ix_attendances_device
  on attendances (event_id, device_id);

alter table users enable row level security;
alter table events enable row level security;
alter table attendances enable row level security;
