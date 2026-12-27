-- CRM („Copilărie echilibrată”): clienții pe etapele pâlniei, cu istoria mutărilor.
-- Se rulează DUPĂ schema.sql, o singură dată: SQL Editor → New query → lipiți tot → Run.
-- Poate fi rulat din nou fără să strice datele (create if not exists / or replace).
-- După o rulare din nou, rulați din nou și mcp.sql: altfel dispare eticheta „MCP” din istorie.

-- 1. Etapele pâlniei și sursele clienților
do $$ begin
  create type public.client_stage as enum ('new', 'contacted', 'scheduled', 'paid', 'lost');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.client_source as enum ('site', 'manual', 'telegram', 'document');
exception when duplicate_object then null; end $$;

-- 2. Clienții (cardurile din CRM)
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 80),
  phone text check (phone is null or char_length(phone) between 6 and 30),
  source public.client_source not null,
  stage public.client_stage not null default 'new',
  -- mesajul clientului (comentariul din formular, textul din Telegram etc.)
  message text check (message is null or char_length(message) <= 1000),
  -- notițele administratorului
  notes text not null default '' check (char_length(notes) <= 4000),
  -- de unde vine: cererea de pe site sau utilizatorul Telegram
  request_id uuid unique references public.requests (id) on delete set null,
  telegram_user_id bigint,
  telegram_username text
);

create index if not exists clients_stage_created_at_idx on public.clients (stage, created_at desc);
create index if not exists clients_created_at_idx on public.clients (created_at desc);

drop trigger if exists clients_touch_updated_at on public.clients;
create trigger clients_touch_updated_at
  before update on public.clients
  for each row execute function public.touch_updated_at();

-- 3. Istoria mutărilor între etape (se scrie automat, nu din aplicație)
create table if not exists public.client_stage_events (
  id bigint generated always as identity primary key,
  client_id uuid not null references public.clients (id) on delete cascade,
  from_stage public.client_stage,
  to_stage public.client_stage not null,
  changed_at timestamptz not null default now(),
  changed_by uuid references auth.users (id) on delete set null
);

create index if not exists client_stage_events_client_idx on public.client_stage_events (client_id, changed_at);

create or replace function public.log_client_stage()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.client_stage_events (client_id, from_stage, to_stage, changed_at, changed_by)
    values (new.id, null, new.stage, new.created_at, auth.uid());
  elsif new.stage is distinct from old.stage then
    insert into public.client_stage_events (client_id, from_stage, to_stage, changed_by)
    values (new.id, old.stage, new.stage, auth.uid());
  end if;
  return new;
end $$;

drop trigger if exists clients_log_stage on public.clients;
create trigger clients_log_stage
  after insert or update of stage on public.clients
  for each row execute function public.log_client_stage();

-- 4. Fiecare cerere nouă de pe site devine automat client pe prima etapă, sursa „site”,
--    cu aceeași oră ca cererea.
create or replace function public.client_from_request()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.clients (created_at, name, phone, source, stage, message, request_id)
  values (new.created_at, new.name, new.phone, 'site', 'new', new.comment, new.id)
  on conflict (request_id) do nothing;
  return new;
end $$;

drop trigger if exists requests_to_client on public.requests;
create trigger requests_to_client
  after insert on public.requests
  for each row execute function public.client_from_request();

-- Cererile primite înainte de CRM intră și ele, o singură dată.
insert into public.clients (created_at, name, phone, source, stage, message, request_id)
select r.created_at, r.name, r.phone, 'site', 'new', r.comment, r.id
from public.requests r
where not exists (select 1 from public.clients c where c.request_id = r.id);

-- 5. Securitate (RLS): doar administratorii văd și modifică clienții
alter table public.clients enable row level security;
alter table public.client_stage_events enable row level security;

drop policy if exists "Admins can read clients" on public.clients;
create policy "Admins can read clients" on public.clients
  for select to authenticated using ((select public.is_admin()));

drop policy if exists "Admins can add clients" on public.clients;
create policy "Admins can add clients" on public.clients
  for insert to authenticated with check ((select public.is_admin()));

drop policy if exists "Admins can update clients" on public.clients;
create policy "Admins can update clients" on public.clients
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can read stage history" on public.client_stage_events;
create policy "Admins can read stage history" on public.client_stage_events
  for select to authenticated using ((select public.is_admin()));

revoke all on public.clients, public.client_stage_events from anon;
grant select, insert, update on public.clients to authenticated;
grant select on public.client_stage_events to authenticated;
grant all on public.clients, public.client_stage_events to service_role;

-- Funcțiile de mai sus rulează doar ca triggere, nu direct.
revoke execute on function public.log_client_stage(), public.client_from_request() from public, anon, authenticated;
