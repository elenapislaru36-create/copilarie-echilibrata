-- Schema bazei de date pentru cererile de pe site („Copilărie echilibrată”).
-- Rulați o singură dată în Supabase: SQL Editor → New query → lipiți tot → Run.

-- 1. Statusurile unei cereri
do $$ begin
  create type public.request_status as enum ('new', 'in_progress', 'closed');
exception when duplicate_object then null; end $$;

-- 2. Cererile trimise prin formular
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (char_length(phone) between 6 and 30),
  comment text not null check (char_length(comment) between 5 and 1000),
  status public.request_status not null default 'new'
);

create index if not exists requests_created_at_idx on public.requests (created_at desc);
create index if not exists requests_status_created_at_idx on public.requests (status, created_at desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists requests_touch_updated_at on public.requests;
create trigger requests_touch_updated_at
  before update on public.requests
  for each row execute function public.touch_updated_at();

-- 3. Administratorii: doar utilizatorii din acest tabel văd și modifică cererile
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- 4. Securitate la nivel de rând (RLS)
alter table public.requests enable row level security;
alter table public.admins enable row level security;

drop policy if exists "Admins can read requests" on public.requests;
create policy "Admins can read requests" on public.requests
  for select to authenticated using ((select public.is_admin()));

drop policy if exists "Admins can update requests" on public.requests;
create policy "Admins can update requests" on public.requests
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can see their own admin row" on public.admins;
create policy "Admins can see their own admin row" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

-- Drepturi explicite: proiectele noi Supabase pot să nu le mai dea automat
-- tabelelor noi. Vizitatorii fără logare (anon) nu primesc nimic.
revoke all on public.requests, public.admins from anon;
grant select, update on public.requests to authenticated;
grant select on public.admins to authenticated;
grant all on public.requests, public.admins to service_role;
grant execute on function public.is_admin() to authenticated;

-- Nu există politică de INSERT pentru public: cererile noi se salvează doar
-- de pe server (ruta /api/cereri), cu cheia secretă din setările Vercel.
-- Vizitatorii fără logare nu pot citi nimic.

-- 5. După ce creați utilizatorul administrator în Authentication → Users,
--    rulați (înlocuiți adresa cu cea a administratorului):
--
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'adresa-administratorului@exemplu.com';
