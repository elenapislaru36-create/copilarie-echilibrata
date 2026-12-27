-- Legătura CRM ↔ Claude (serverul MCP, app/api/mcp): ce are voie să vadă și să schimbe Claude.
-- Se rulează DUPĂ crm.sql: SQL Editor → New query → lipiți tot → Run.
-- Poate fi rulat din nou: data din mcp_settings se păstrează.
-- Dacă rulați din nou crm.sql, rulați după el și acest fișier (crm.sql readuce triggerul fără „via”).

begin;

-- 1. De unde vine mutarea: null = din panou, din formular sau din Telegram; 'mcp' = prin Claude.
alter table public.client_stage_events add column if not exists via text;
alter table public.client_stage_events drop constraint if exists client_stage_events_via_check;
alter table public.client_stage_events
  add constraint client_stage_events_via_check check (via is null or via = 'mcp');

-- Aceeași funcție ca în crm.sql, plus „via”.
-- Comparația cu 'mcp' e obligatorie: după o mutare prin Claude, setarea rămâne pe conexiune
-- ca text gol, nu ca null, iar textul gol ar fi refuzat de regula de mai sus.
create or replace function public.log_client_stage()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_via text := case when current_setting('app.stage_via', true) = 'mcp' then 'mcp' end;
begin
  if tg_op = 'INSERT' then
    insert into public.client_stage_events (client_id, from_stage, to_stage, changed_at, changed_by, via)
    values (new.id, null, new.stage, new.created_at, auth.uid(), v_via);
  elsif new.stage is distinct from old.stage then
    insert into public.client_stage_events (client_id, from_stage, to_stage, changed_by, via)
    values (new.id, old.stage, new.stage, auth.uid(), v_via);
  end if;
  return new;
end $$;

revoke execute on function public.log_client_stage() from public, anon, authenticated;

-- 2. De la ce dată vede Claude clienții. 'infinity' = nimeni (accesul nu e pornit încă).
--    Clienții de dinainte au citit alt text sub formular, deci nu apar.
create table if not exists public.mcp_settings (
  id boolean primary key default true check (id),
  visible_from timestamptz not null default 'infinity'
);
insert into public.mcp_settings (id) values (true) on conflict (id) do nothing;

alter table public.mcp_settings enable row level security;
revoke all on public.mcp_settings from public, anon, authenticated;
grant select, update on public.mcp_settings to service_role;

-- 3. Ajutoare: textul fără diacritice și ultimele 3 cifre ale telefonului
create or replace function public.mcp_plain(p_text text)
returns text language sql immutable security invoker set search_path = '' as $$
  select translate(lower(p_text), 'ăâîșşțţ', 'aaisstt');
$$;

create or replace function public.mcp_last3(p_phone text)
returns text language sql immutable security invoker set search_path = '' as $$
  select case
    when length(regexp_replace(p_phone, '[^0-9]', '', 'g')) >= 6
    then right(regexp_replace(p_phone, '[^0-9]', '', 'g'), 3)
  end;
$$;

-- 4. Cererile dintr-o perioadă: totaluri și cele mai noi 50. Sfârșitul perioadei nu e inclus.
create or replace function public.mcp_requests_summary(p_from timestamptz, p_to timestamptz)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with settings as (
    select visible_from from public.mcp_settings
  ), visible as (
    select c.id, c.name, public.mcp_last3(c.phone) as last3, c.created_at, c.source, c.stage
    from public.clients c, settings s
    where c.created_at >= s.visible_from
      and c.source <> 'document'
      and c.created_at >= p_from and c.created_at < p_to
  )
  select jsonb_build_object(
    'visible_from', (select case when isfinite(visible_from) then visible_from end from settings),
    'total', (select count(*) from visible),
    'by_stage', (select coalesce(jsonb_object_agg(g.stage, g.n), '{}'::jsonb)
                 from (select stage, count(*) as n from visible group by stage) g),
    'by_source', (select coalesce(jsonb_object_agg(g.source, g.n), '{}'::jsonb)
                  from (select source, count(*) as n from visible group by source) g),
    'rows', (select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc), '[]'::jsonb)
             from (select * from visible order by created_at desc limit 50) r)
  );
$$;

-- 5. Căutarea: cuvinte întregi din nume (fără diacritice) sau exact ultimele 3 cifre.
--    Fragmentele și numărul complet nu se acceptă: ar permite ghicirea telefonului ascuns.
create or replace function public.mcp_search_clients(p_words text[], p_last3 text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with settings as (
    select visible_from from public.mcp_settings
  ), found as (
    select c.id, c.name, public.mcp_last3(c.phone) as last3, c.created_at, c.source, c.stage
    from public.clients c, settings s
    where c.created_at >= s.visible_from
      and c.source <> 'document'
      and case
        when p_last3 is not null then
          p_last3 ~ '^[0-9]{3}$' and public.mcp_last3(c.phone) = p_last3
        when coalesce(cardinality(p_words), 0) > 0 then
          (select array_agg(public.mcp_plain(w)) from unnest(p_words) w)
            <@ regexp_split_to_array(public.mcp_plain(c.name), '[^[:alnum:]]+')
        else false
      end
    order by c.created_at desc
    limit 20
  )
  select jsonb_build_object(
    'visible_from', (select case when isfinite(visible_from) then visible_from end from settings),
    'rows', (select coalesce(jsonb_agg(to_jsonb(f) order by f.created_at desc), '[]'::jsonb) from found f)
  );
$$;

-- 6. Mutarea pe altă etapă, doar dacă etapa actuală e cea așteptată.
create or replace function public.mcp_move_client_stage(
  p_client_id uuid, p_expected public.client_stage, p_stage public.client_stage
)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  v_stage public.client_stage;
begin
  select c.stage into v_stage
  from public.clients c
  where c.id = p_client_id
    and c.created_at >= (select visible_from from public.mcp_settings)
    and c.source <> 'document'
  for update of c;

  if not found then return 'not_found'; end if;
  if v_stage <> p_expected then return 'changed'; end if;
  if v_stage = p_stage then return 'same'; end if;

  perform set_config('app.stage_via', 'mcp', true);
  update public.clients set stage = p_stage where id = p_client_id;
  perform set_config('app.stage_via', '', true);
  return 'ok';
end $$;

-- 7. Funcțiile rulează doar de pe server, cu cheia secretă.
revoke execute on function
  public.mcp_plain(text),
  public.mcp_last3(text),
  public.mcp_requests_summary(timestamptz, timestamptz),
  public.mcp_search_clients(text[], text),
  public.mcp_move_client_stage(uuid, public.client_stage, public.client_stage)
from public, anon, authenticated;
grant execute on function
  public.mcp_plain(text),
  public.mcp_last3(text),
  public.mcp_requests_summary(timestamptz, timestamptz),
  public.mcp_search_clients(text[], text),
  public.mcp_move_client_stage(uuid, public.client_stage, public.client_stage)
to service_role;

commit;

-- Pornirea accesului, DUPĂ ce textul nou apare sub formularul de pe site
-- (o oră în plus, pentru paginile deja deschise):
--   update public.mcp_settings set visible_from = now() + interval '1 hour';
-- Oprirea accesului:
--   update public.mcp_settings set visible_from = 'infinity';
