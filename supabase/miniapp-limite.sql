-- Limitele din Telegram Mini App (/api/tg/cerere și /api/tg/imagine), atomice.
-- Rulați o singură dată în Supabase: SQL Editor → New query → lipiți tot → Run.
-- Ordinea: ÎNTÂI acest script, APOI publicarea codului (fără el, Mini App-ul răspunde 503).
--
-- Cereri: cel mult una la 2 minute și 5 pe zi pentru un utilizator Telegram; 50 pe zi în total.
-- Ilustrații: 3 reușite și 6 încercări pe zi pentru un utilizator, o singură generare în curs;
-- 40 de încercări pe zi în total. Locul se rezervă ÎNAINTE de generare, sub un lacăt,
-- deci cererile trimise în același timp nu mai trec toate de verificare.

-- 1. Evidența: o cerere sau o încercare de ilustrație pe rând, păstrată cel mult o zi
create table if not exists public.miniapp_rate_events (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('request', 'image')),
  telegram_user_id bigint not null,
  status text not null check (status in ('pending', 'done', 'failed')),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists miniapp_rate_events_user_idx
  on public.miniapp_rate_events (kind, telegram_user_id, created_at desc);
create index if not exists miniapp_rate_events_created_idx
  on public.miniapp_rate_events (created_at);

-- RLS fără politici: tabelul se folosește doar de pe server, cu cheia secretă.
alter table public.miniapp_rate_events enable row level security;
revoke all on public.miniapp_rate_events from public, anon, authenticated;
grant all on public.miniapp_rate_events to service_role;

-- 2. Rezervarea unui loc. Întoarce { "result": ..., "slot_id": ... }:
--    result = 'ok' | 'too_soon' | 'daily_limit' | 'global_limit' | 'busy' | 'attempts'
--    slot_id = id-ul rezervării de ilustrație (doar la 'ok' pentru 'image'), altfel null.
create or replace function public.claim_miniapp_slot(p_kind text, p_user bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_id bigint;
begin
  if p_kind is null or p_kind not in ('request', 'image') then
    raise exception 'claim_miniapp_slot: tip invalid';
  end if;
  if p_user is null or p_user <= 0 then
    raise exception 'claim_miniapp_slot: utilizator invalid';
  end if;

  perform pg_advisory_xact_lock(hashtext('miniapp-limita'));

  delete from public.miniapp_rate_events where created_at < now() - interval '1 day';

  if p_kind = 'request' then
    if exists (
      select 1 from public.miniapp_rate_events
      where kind = 'request' and telegram_user_id = p_user
        and created_at > now() - interval '2 minutes'
    ) then
      return jsonb_build_object('result', 'too_soon', 'slot_id', null);
    end if;

    select count(*) into v_count from public.miniapp_rate_events
    where kind = 'request' and telegram_user_id = p_user;
    if v_count >= 5 then
      return jsonb_build_object('result', 'daily_limit', 'slot_id', null);
    end if;

    select count(*) into v_count from public.miniapp_rate_events where kind = 'request';
    if v_count >= 50 then
      return jsonb_build_object('result', 'global_limit', 'slot_id', null);
    end if;

    insert into public.miniapp_rate_events (kind, telegram_user_id, status, finished_at)
    values ('request', p_user, 'done', now());
    return jsonb_build_object('result', 'ok', 'slot_id', null);
  end if;

  -- p_kind = 'image'
  if exists (
    select 1 from public.miniapp_rate_events
    where kind = 'image' and telegram_user_id = p_user and status = 'pending'
      and created_at > now() - interval '3 minutes'
  ) then
    return jsonb_build_object('result', 'busy', 'slot_id', null);
  end if;

  select
    (select count(*) from public.image_generations
       where telegram_user_id = p_user and created_at > now() - interval '1 day')
    + (select count(*) from public.miniapp_rate_events
       where kind = 'image' and telegram_user_id = p_user and status = 'pending'
         and created_at > now() - interval '3 minutes')
  into v_count;
  if v_count >= 3 then
    return jsonb_build_object('result', 'daily_limit', 'slot_id', null);
  end if;

  select count(*) into v_count from public.miniapp_rate_events
  where kind = 'image' and telegram_user_id = p_user;
  if v_count >= 6 then
    return jsonb_build_object('result', 'attempts', 'slot_id', null);
  end if;

  select count(*) into v_count from public.miniapp_rate_events where kind = 'image';
  if v_count >= 40 then
    return jsonb_build_object('result', 'global_limit', 'slot_id', null);
  end if;

  insert into public.miniapp_rate_events (kind, telegram_user_id, status)
  values ('image', p_user, 'pending')
  returning id into v_id;
  return jsonb_build_object('result', 'ok', 'slot_id', v_id);
end $$;

-- 3. Închiderea unei rezervări de ilustrație: reușită ('done') sau eșuată ('failed').
--    Atinge doar rezervările de ilustrație încă deschise.
create or replace function public.finish_miniapp_slot(p_id bigint, p_ok boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.miniapp_rate_events
  set status = case when p_ok then 'done' else 'failed' end,
      finished_at = now()
  where id = p_id and kind = 'image' and status = 'pending';
end $$;

revoke execute on function public.claim_miniapp_slot(text, bigint) from public, anon, authenticated;
revoke execute on function public.finish_miniapp_slot(bigint, boolean) from public, anon, authenticated;
grant execute on function public.claim_miniapp_slot(text, bigint) to service_role;
grant execute on function public.finish_miniapp_slot(bigint, boolean) to service_role;
