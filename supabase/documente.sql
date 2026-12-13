-- Documente („Copilărie echilibrată”): chestionarele de hârtie fotografiate și salvate ca clienți în CRM.
-- Se rulează DUPĂ schema.sql și crm.sql: SQL Editor → New query → lipiți tot → Run.
-- Poate fi rulat din nou fără erori și fără să strice datele (if not exists / or replace / on conflict).

-- 1. Documentul original al fiecărui client venit dintr-un chestionar
create table if not exists public.client_documents (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  -- calea fișierului în bucket-ul privat „documente”
  storage_path text not null unique check (char_length(storage_path) between 5 and 300),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  original_name text not null default '' check (char_length(original_name) <= 255),
  -- câmpurile așa cum le-a recunoscut Claude (null dacă au fost completate de mână)
  extracted jsonb,
  created_at timestamptz not null default now()
);

create index if not exists client_documents_client_idx on public.client_documents (client_id, created_at desc);

-- 2. Securitate (RLS): doar administratorii citesc și adaugă documente
alter table public.client_documents enable row level security;

drop policy if exists "Admins can read client documents" on public.client_documents;
create policy "Admins can read client documents" on public.client_documents
  for select to authenticated using ((select public.is_admin()));

drop policy if exists "Admins can add client documents" on public.client_documents;
create policy "Admins can add client documents" on public.client_documents
  for insert to authenticated with check ((select public.is_admin()));

revoke all on public.client_documents from anon;
grant select, insert on public.client_documents to authenticated;
grant all on public.client_documents to service_role;

-- 3. Clientul și documentul se salvează împreună: ori amândouă, ori niciunul.
--    Rulează cu drepturile celui care o apelează (security invoker), deci respectă RLS de mai sus.
create or replace function public.create_client_from_document(
  p_name text,
  p_phone text,
  p_message text,
  p_storage_path text,
  p_mime_type text,
  p_original_name text,
  p_extracted jsonb
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_client_id uuid;
begin
  if not (select public.is_admin()) then
    raise exception 'Doar administratorul poate salva documente.' using errcode = '42501';
  end if;

  insert into public.clients (name, phone, source, stage, message)
  values (p_name, nullif(p_phone, ''), 'document', 'new', nullif(p_message, ''))
  returning id into v_client_id;

  insert into public.client_documents (client_id, storage_path, mime_type, original_name, extracted)
  values (v_client_id, p_storage_path, p_mime_type, coalesce(p_original_name, ''), p_extracted);

  return v_client_id;
end $$;

revoke execute on function public.create_client_from_document(text, text, text, text, text, text, jsonb) from public, anon;
grant execute on function public.create_client_from_document(text, text, text, text, text, text, jsonb) to authenticated;

-- 4. Bucket PRIVAT pentru fișiere (Storage). Fără link public: se deschid doar prin link semnat, valabil câteva minute.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documente', 'documente', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 5. Cine are acces la fișierele din bucket: doar administratorii.
--    Citire (și link semnat), adăugare și ștergere. Ștergerea e folosită doar de aplicație, ca să nu rămână
--    un fișier fără client dacă salvarea clientului eșuează.
drop policy if exists "Admins can read documente" on storage.objects;
create policy "Admins can read documente" on storage.objects
  for select to authenticated
  using (bucket_id = 'documente' and (select public.is_admin()));

drop policy if exists "Admins can add documente" on storage.objects;
create policy "Admins can add documente" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documente' and (select public.is_admin()));

drop policy if exists "Admins can delete documente" on storage.objects;
create policy "Admins can delete documente" on storage.objects
  for delete to authenticated
  using (bucket_id = 'documente' and (select public.is_admin()));
