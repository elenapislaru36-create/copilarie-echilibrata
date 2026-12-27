-- Facturile (conturile de plată) din cardul clientului: servicii, datele emitentului, facturi, fișierele PDF.
-- Se rulează DUPĂ crm.sql: SQL Editor → New query → lipiți tot → Run.
-- Poate fi rulat din nou: serviciile, datele emitentului, facturile și numerotarea se păstrează.
-- Limitele (1–10 poziții, 1–100 bucăți, 0–90 de zile, prețul maxim) sunt aceleași ca în lib/invoices.ts: se schimbă împreună.

begin;

-- 1. Serviciile cu prețuri. Banii se țin în bani (1 leu = 100 de bani), ca număr întreg, fără rotunjiri.
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  price_bani integer not null check (price_bani between 1 and 100000000),
  active boolean not null default true
);

-- 2. Datele emitentului și numărul următoarei facturi (un singur rând)
create table if not exists public.invoice_settings (
  id boolean primary key default true check (id),
  issuer_name text not null default '' check (char_length(issuer_name) <= 120),
  issuer_idno text not null default '' check (char_length(issuer_idno) <= 20),
  issuer_address text not null default '' check (char_length(issuer_address) <= 160),
  issuer_bank text not null default '' check (char_length(issuer_bank) <= 120),
  issuer_iban text not null default '' check (char_length(issuer_iban) <= 40),
  -- true = pe factură scrie „MODEL DEMONSTRATIV – nu se achită”
  is_demo boolean not null default true,
  next_number integer not null default 1 check (next_number >= 1)
);
insert into public.invoice_settings (id) values (true) on conflict (id) do nothing;

-- 3. Facturile. Păstrează o copie a datelor din ziua emiterii: schimbarea prețului nu schimbă facturile vechi.
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  number integer not null unique check (number >= 1),
  -- cheia formularului: un dublu click nu face două facturi
  request_key uuid not null unique,
  request jsonb not null,
  client_id uuid not null references public.clients (id) on delete restrict,
  client_name text not null check (char_length(client_name) between 2 and 80),
  -- { name, idno, address, bank, iban, is_demo }
  issuer jsonb not null,
  -- [{ service_id, name, qty, price_bani, total_bani }]
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  total_bani bigint not null check (total_bani >= 1),
  issued_on date not null,
  due_on date not null,
  status text not null default 'unpaid' check (status in ('unpaid', 'paid')),
  paid_at timestamptz,
  -- sending_at completat fără sent_at = trimitere în curs sau cu rezultat nesigur
  sending_at timestamptz,
  sent_at timestamptz,
  -- o încercare mai veche cu rezultat nesigur: nu se șterge la un refuz, ca retrimiterea să ceară în continuare confirmare
  uncertain_at timestamptz,
  constraint invoices_due_after_issue check (due_on >= issued_on),
  constraint invoices_paid_at_check check ((status = 'paid') = (paid_at is not null))
);

create index if not exists invoices_client_idx on public.invoices (client_id, number desc);

-- 4. Securitate: Supabase dă drepturi implicite tabelelor noi, deci întâi le retragem pe toate.
alter table public.services enable row level security;
alter table public.invoice_settings enable row level security;
alter table public.invoices enable row level security;

revoke all on public.services, public.invoice_settings, public.invoices from public, anon, authenticated;
grant all on public.services, public.invoice_settings, public.invoices to service_role;

grant select on public.services, public.invoice_settings, public.invoices to authenticated;
grant insert (name, price_bani) on public.services to authenticated;
grant update (name, price_bani, active) on public.services to authenticated;
-- fără next_number: numerotarea o schimbă doar create_invoice
grant update (issuer_name, issuer_idno, issuer_address, issuer_bank, issuer_iban, is_demo)
  on public.invoice_settings to authenticated;

drop policy if exists "Admins can read services" on public.services;
create policy "Admins can read services" on public.services
  for select to authenticated using ((select public.is_admin()));
drop policy if exists "Admins can add services" on public.services;
create policy "Admins can add services" on public.services
  for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "Admins can update services" on public.services;
create policy "Admins can update services" on public.services
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Admins can read invoice settings" on public.invoice_settings;
create policy "Admins can read invoice settings" on public.invoice_settings
  for select to authenticated using ((select public.is_admin()));
drop policy if exists "Admins can update invoice settings" on public.invoice_settings;
create policy "Admins can update invoice settings" on public.invoice_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Facturile se citesc; se scriu doar prin funcțiile de mai jos.
drop policy if exists "Admins can read invoices" on public.invoices;
create policy "Admins can read invoices" on public.invoices
  for select to authenticated using ((select public.is_admin()));

-- 5. Emiterea. Întoarce { result, id?, number? }; result: ok | conflict | settings | client | items | service | price
--    p_expected_total = totalul văzut în formular, doar pentru comparație: suma o calculează baza.
create or replace function public.create_invoice(
  p_key uuid, p_client_id uuid, p_items jsonb, p_due_days integer, p_expected_total bigint
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_settings public.invoice_settings%rowtype;
  v_existing public.invoices%rowtype;
  v_request jsonb;
  v_client_name text;
  v_items jsonb;
  v_total bigint;
  v_today date := (now() at time zone 'Europe/Chisinau')::date;
  v_id uuid;
begin
  if not (select public.is_admin()) then
    raise exception 'Doar administratorul poate emite facturi.' using errcode = '42501';
  end if;

  if p_key is null or p_client_id is null or p_due_days is null or p_due_days not between 0 and 90
     or p_items is null or jsonb_typeof(p_items) <> 'array' then
    return jsonb_build_object('result', 'items');
  end if;
  if jsonb_array_length(p_items) not between 1 and 10 then
    return jsonb_build_object('result', 'items');
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where jsonb_typeof(e) <> 'object'
       or coalesce(e->>'service_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or coalesce(e->>'qty', '') !~ '^([1-9][0-9]?|100)$'
  ) then
    return jsonb_build_object('result', 'items');
  end if;
  if (select count(distinct lower(e->>'service_id')) from jsonb_array_elements(p_items) e) <> jsonb_array_length(p_items) then
    return jsonb_build_object('result', 'items');
  end if;

  -- Rândul blocat aici pune emiterile la coadă: numerele nu se repetă și nu au goluri.
  select * into v_settings from public.invoice_settings where id for update;

  v_request := jsonb_build_object('client_id', p_client_id, 'items', p_items, 'due_days', p_due_days);
  select * into v_existing from public.invoices where request_key = p_key;
  if found then
    if v_existing.request = v_request then
      return jsonb_build_object('result', 'ok', 'id', v_existing.id, 'number', v_existing.number);
    end if;
    return jsonb_build_object('result', 'conflict');
  end if;

  if v_settings.id is null
     or '' in (btrim(v_settings.issuer_name), btrim(v_settings.issuer_idno), btrim(v_settings.issuer_address),
               btrim(v_settings.issuer_bank), btrim(v_settings.issuer_iban)) then
    return jsonb_build_object('result', 'settings');
  end if;

  select c.name into v_client_name from public.clients c where c.id = p_client_id;
  if not found then return jsonb_build_object('result', 'client'); end if;

  -- Numele și prețul vin din tabelul services, nu din browser.
  select jsonb_agg(jsonb_build_object(
           'service_id', s.id, 'name', s.name, 'qty', (e.value->>'qty')::integer,
           'price_bani', s.price_bani, 'total_bani', s.price_bani::bigint * (e.value->>'qty')::integer
         ) order by e.ordinality),
         sum(s.price_bani::bigint * (e.value->>'qty')::integer)
    into v_items, v_total
  from jsonb_array_elements(p_items) with ordinality e
  join public.services s on s.id = (e.value->>'service_id')::uuid and s.active;

  if v_items is null or jsonb_array_length(v_items) <> jsonb_array_length(p_items) then
    return jsonb_build_object('result', 'service');
  end if;
  -- Prețul s-a schimbat după deschiderea formularului: nu emitem cu altă sumă decât cea văzută.
  if v_total is distinct from p_expected_total then
    return jsonb_build_object('result', 'price');
  end if;

  insert into public.invoices
    (number, request_key, request, client_id, client_name, issuer, items, total_bani, issued_on, due_on)
  values (
    v_settings.next_number, p_key, v_request, p_client_id, v_client_name,
    jsonb_build_object('name', v_settings.issuer_name, 'idno', v_settings.issuer_idno,
                       'address', v_settings.issuer_address, 'bank', v_settings.issuer_bank,
                       'iban', v_settings.issuer_iban, 'is_demo', v_settings.is_demo),
    v_items, v_total, v_today, v_today + p_due_days
  )
  returning id into v_id;

  update public.invoice_settings set next_number = v_settings.next_number + 1 where id;
  return jsonb_build_object('result', 'ok', 'id', v_id, 'number', v_settings.next_number);
end $$;

-- 6. Achitarea: factura devine „achitată”, iar clientul trece pe etapa „Achitat”. ok | already | not_found
create or replace function public.mark_invoice_paid(p_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_invoice public.invoices%rowtype;
begin
  if not (select public.is_admin()) then
    raise exception 'Doar administratorul poate marca facturi.' using errcode = '42501';
  end if;

  select * into v_invoice from public.invoices where id = p_id for update;
  if not found then return 'not_found'; end if;
  if v_invoice.status = 'paid' then return 'already'; end if;

  update public.invoices set status = 'paid', paid_at = now() where id = p_id;
  update public.clients set stage = 'paid' where id = v_invoice.client_id and stage <> 'paid';
  return 'ok';
end $$;

-- 7. Trimiterea în Telegram: rezervarea dinainte și rezultatul de după.
--    ok | busy (altă trimitere pornită de sub 60 s) | confirm (trimisă deja sau rezultat nesigur) | paid | not_found
create or replace function public.claim_invoice_send(p_id uuid, p_again boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_invoice public.invoices%rowtype;
begin
  if not (select public.is_admin()) then
    raise exception 'Doar administratorul poate trimite facturi.' using errcode = '42501';
  end if;

  select * into v_invoice from public.invoices where id = p_id for update;
  if not found then return 'not_found'; end if;
  if v_invoice.status = 'paid' then return 'paid'; end if;
  if v_invoice.sending_at > now() - interval '60 seconds' then return 'busy'; end if;
  if (v_invoice.sending_at is not null or v_invoice.sent_at is not null or v_invoice.uncertain_at is not null) and p_again is not true then
    return 'confirm';
  end if;

  -- Rezervarea veche rămasă fără răspuns devine încercare nesigură.
  update public.invoices
  set sending_at = now(), uncertain_at = coalesce(v_invoice.sending_at, v_invoice.uncertain_at)
  where id = p_id;
  return 'ok';
end $$;

-- p_ok = true: a ajuns. p_ok = false: Telegram a refuzat clar, deci nu a ajuns.
-- La un rezultat nesigur (timp expirat) funcția NU se apelează: sending_at rămâne și cere confirmare.
create or replace function public.finish_invoice_send(p_id uuid, p_ok boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not (select public.is_admin()) then
    raise exception 'Doar administratorul poate trimite facturi.' using errcode = '42501';
  end if;
  update public.invoices
  set sending_at = null,
      sent_at = case when p_ok then now() else sent_at end,
      uncertain_at = case when p_ok then null else uncertain_at end
  where id = p_id and sending_at is not null and p_ok is not null;
end $$;

revoke execute on function
  public.create_invoice(uuid, uuid, jsonb, integer, bigint),
  public.mark_invoice_paid(uuid),
  public.claim_invoice_send(uuid, boolean),
  public.finish_invoice_send(uuid, boolean)
from public, anon, authenticated;
grant execute on function
  public.create_invoice(uuid, uuid, jsonb, integer, bigint),
  public.mark_invoice_paid(uuid),
  public.claim_invoice_send(uuid, boolean),
  public.finish_invoice_send(uuid, boolean)
to authenticated;

-- 8. Bucket PRIVAT pentru PDF-uri: administratorul citește și adaugă; nimeni nu înlocuiește și nu șterge.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('facturi', 'facturi', false, 1048576, array['application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can read facturi" on storage.objects;
create policy "Admins can read facturi" on storage.objects
  for select to authenticated
  using (bucket_id = 'facturi' and (select public.is_admin()));

drop policy if exists "Admins can add facturi" on storage.objects;
create policy "Admins can add facturi" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'facturi' and (select public.is_admin()));

commit;
