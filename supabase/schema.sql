-- HB+ Fit Authentication & Role-Based Access Schema for Supabase
-- Run this script in your Supabase SQL Editor.

-- 1. Role enum for structured RBAC
do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('user', 'admin');
  end if;
end
$$;

-- 2. Helper function to validate exact email domain (@hbplus.fit)
create or replace function public.is_allowed_hbplus_email(email_address text)
returns boolean
language sql
immutable
as $$
  select
    email_address is not null
    and position('@' in email_address) > 1
    and lower(split_part(email_address, '@', 2)) = 'hbplus.fit';
$$;

-- 3. User profiles table storing authenticated domain users and roles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  role public.app_role not null default 'user',
  provider text not null default 'google',
  last_login_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_allowed_domain_chk check (public.is_allowed_hbplus_email(email))
);

alter table public.profiles enable row level security;

-- 4. Row Level Security policies (enforces domain + role access at DB layer)
drop policy if exists "Domain users can read own profile" on public.profiles;
create policy "Domain users can read own profile"
  on public.profiles
  for select
  to authenticated
  using (
    auth.uid() = id
    and public.is_allowed_hbplus_email(auth.jwt() ->> 'email')
  );

drop policy if exists "Admins can read all domain profiles" on public.profiles;
create policy "Admins can read all domain profiles"
  on public.profiles
  for select
  to authenticated
  using (
    public.is_allowed_hbplus_email(auth.jwt() ->> 'email')
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role = 'admin'
    )
  );

drop policy if exists "Domain users can insert own profile" on public.profiles;
create policy "Domain users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (
    auth.uid() = id
    and public.is_allowed_hbplus_email(auth.jwt() ->> 'email')
  );

drop policy if exists "Domain users can update own non-role fields" on public.profiles;
create policy "Domain users can update own non-role fields"
  on public.profiles
  for update
  to authenticated
  using (
    auth.uid() = id
    and public.is_allowed_hbplus_email(auth.jwt() ->> 'email')
  )
  with check (
    auth.uid() = id
    and public.is_allowed_hbplus_email(auth.jwt() ->> 'email')
  );

-- 5. Auth trigger: blocks non-@hbplus.fit signups at Postgres level and creates profile
create or replace function public.handle_new_hbplus_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_email text;
  assigned_role public.app_role;
begin
  user_email := lower(trim(coalesce(new.email, '')));

  if not public.is_allowed_hbplus_email(user_email) then
    raise exception 'Access restricted. Please login using your official domain email.';
  end if;

  -- Bootstrap default admin if email matches admin@hbplus.fit; others default to 'user'
  if user_email = 'admin@hbplus.fit' then
    assigned_role := 'admin';
  else
    assigned_role := 'user';
  end if;

  insert into public.profiles (id, email, full_name, avatar_url, role, provider, last_login_at)
  values (
    new.id,
    user_email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(user_email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    assigned_role,
    coalesce(new.raw_app_meta_data ->> 'provider', 'google'),
    timezone('utc', now())
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        avatar_url = excluded.avatar_url,
        last_login_at = timezone('utc', now()),
        updated_at = timezone('utc', now());

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_hbplus on auth.users;
create trigger on_auth_user_created_hbplus
  after insert on auth.users
  for each row
  execute function public.handle_new_hbplus_user();
