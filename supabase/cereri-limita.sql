-- Limita formularului de cereri de pe site (/api/cereri).
-- Rulați în Supabase: SQL Editor → New query → lipiți tot → Run. Se poate rula din nou (actualizează funcția).
-- Ordinea: ÎNTÂI acest script, APOI publicarea codului (fără el, formularul răspunde 503).
--
-- Reguli: un vizitator, cel mult 3 cereri în 10 minute și 10 în 24 de ore;
-- tot site-ul, cel mult 300 în 24 de ore; la prima atingere (cel mult o dată la 24 h)
-- serverul trimite proprietarei o alertă în Telegram. Vizitatorul e o amprentă HMAC a IP-ului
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

-- 2. Alertele trimise proprietarei când se atinge plafonul zilnic (cel mult una la 24 h).
create table if not exists public.request_limit_alerts (
  id bigint generated always as identity primary key,
  sent_at timestamptz not null default now()
);

alter table public.request_limit_alerts enable row level security;
revoke all on public.request_limit_alerts from public, anon, authenticated;
grant all on public.request_limit_alerts to service_role;

-- 3. Rezervarea unui loc: numără și inserează atomic (un singur lacăt pentru toți).
--    Întoarce 'ok' (rândul a fost scris), 'visitor' (limita vizitatorului), 'global' (plafonul zilnic)
--    sau 'global_alert' (plafonul zilnic, prima dată în ultimele 24 h: serverul trimite o alertă în Telegram).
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
  delete from public.request_limit_alerts where sent_at < now() - interval '7 days';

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
  if v_total >= 300 then
    if not exists (select 1 from public.request_limit_alerts where sent_at > now() - interval '1 day') then
      insert into public.request_limit_alerts default values;
      return 'global_alert';
    end if;
    return 'global';
  end if;

  insert into public.request_rate_events (ip_hash) values (p_ip_hash);
  return 'ok';
end $$;

-- 4. Dacă alerta nu a putut fi trimisă în Telegram, serverul o „eliberează”, ca următoarea cerere refuzată să reîncerce.
create or replace function public.release_request_alert()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.request_limit_alerts where sent_at > now() - interval '1 minute';
end $$;

revoke execute on function public.release_request_alert() from public, anon, authenticated;
grant execute on function public.release_request_alert() to service_role;

revoke execute on function public.claim_request_slot(text) from public, anon, authenticated;
grant execute on function public.claim_request_slot(text) to service_role;
