-- Hadiria wave 2/3 schema: sessions, capacity, waitlist, members, audit,
-- templates, invites, idempotency keys, and session versions.

create table if not exists event_sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events (id) on delete cascade,
  name text not null,
  open_at timestamptz not null,
  close_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists event_members (
  event_id uuid not null references events (id) on delete cascade,
  user_id uuid not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table if not exists attendance_audit (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events (id) on delete cascade,
  attendance_id uuid not null,
  actor_id uuid references users (id) on delete set null,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists event_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users (id) on delete cascade,
  name text not null,
  form_schema jsonb not null default '[]'::jsonb,
  identity_field text,
  created_at timestamptz not null default now()
);

create table if not exists invite_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  created_by uuid not null references users (id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

alter table events
  add column if not exists capacity integer,
  add column if not exists waitlist_enabled boolean not null default false,
  add column if not exists late_after timestamptz;

alter table attendances
  add column if not exists status text not null default 'present'
    check (status in ('present', 'waitlist')),
  add column if not exists session_id uuid references event_sessions (id) on delete set null,
  add column if not exists client_uuid text;

alter table users
  add column if not exists session_version integer not null default 0;

create unique index if not exists ux_attendances_event_client
  on attendances (event_id, client_uuid)
  where client_uuid is not null;

create index if not exists ix_attendances_session
  on attendances (session_id);

create index if not exists ix_audit_attendance
  on attendance_audit (attendance_id, created_at desc);

alter table event_sessions enable row level security;
alter table event_members enable row level security;
alter table attendance_audit enable row level security;
alter table event_templates enable row level security;
alter table invite_tokens enable row level security;
