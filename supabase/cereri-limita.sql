-- Limita formularului de cereri de pe site (/api/cereri).
-- Rulați o singură dată în Supabase: SQL Editor → New query → lipiți tot → Run.
-- Ordinea: ÎNTÂI acest script, APOI publicarea codului (fără el, formularul răspunde 503).
--
-- Reguli: un vizitator, cel mult 3 cereri în 10 minute și 10 în 24 de ore;
-- tot site-ul, cel mult 50 în 24 de ore. Vizitatorul e o amprentă HMAC a IP-ului
-- (64 de caractere hex), calculată pe server: IP-ul în clar nu ajunge în bază.

-- 1. Evidența: un rând pentru fiecare cerere acceptată, păstrat cel mult o zi
create table if not exists public.request_rate_events (
  id bigint generated always as identity primary key,
  ip_hash text not null check (char_length(ip_hash) = 64),
  created_at timestamptz not null default now()
);

create index if not exists request_rate_events_ip_created_idx
  on public.request_rate_events (ip_hash, created_at desc);
create index if not exists request_rate_events_created_idx
  on public.request_rate_events (created_at);

-- RLS fără politici: tabelul se folosește doar de pe server, cu cheia secretă.
alter table public.request_rate_events enable row level security;
revoke all on public.request_rate_events from public, anon, authenticated;
grant all on public.request_rate_events to service_role;

-- 2. Rezervarea unui loc: numără și inserează atomic (un singur lacăt pentru toți).
--    Întoarce 'ok' (rândul a fost scris), 'visitor' sau 'global' (limita atinsă).
create or replace function public.claim_request_slot(p_ip_hash text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recent integer;
  v_day integer;
  v_total integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'claim_request_slot: amprentă invalidă';
  end if;

  perform pg_advisory_xact_lock(hashtext('cereri-limita'));

  delete from public.request_rate_events where created_at < now() - interval '1 day';

  select
    count(*) filter (where created_at > now() - interval '10 minutes'),
    count(*)
  into v_recent, v_day
  from public.request_rate_events
  where ip_hash = p_ip_hash;

  if v_recent >= 3 or v_day >= 10 then
    return 'visitor';
  end if;

  select count(*) into v_total from public.request_rate_events;
  if v_total >= 50 then
    return 'global';
  end if;

  insert into public.request_rate_events (ip_hash) values (p_ip_hash);
  return 'ok';
end $$;

revoke execute on function public.claim_request_slot(text) from public, anon, authenticated;
grant execute on function public.claim_request_slot(text) to service_role;
