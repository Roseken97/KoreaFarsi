-- Secure admin RBAC. This table is server-only; roles are never read from
-- user-editable metadata or exposed through the public Data API.
create table if not exists public.admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('superadmin', 'admin', 'editor', 'support', 'creator')),
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_roles enable row level security;
revoke all on public.admin_roles from anon, authenticated;
grant all on public.admin_roles to service_role;
create index if not exists admin_roles_role_idx on public.admin_roles(role);

create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  target_user_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('grant', 'revoke', 'change')),
  old_role text,
  new_role text,
  reason text,
  created_at timestamptz not null default now()
);

alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;
grant all on public.admin_audit_log to service_role;
create index if not exists admin_audit_actor_idx on public.admin_audit_log(actor_id, created_at desc);
create index if not exists admin_audit_target_idx on public.admin_audit_log(target_user_id, created_at desc);
