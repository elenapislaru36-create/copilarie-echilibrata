-- Ilustrații („Copilărie echilibrată”): imaginile generate de părinți în Telegram Mini App (punctul 6).
-- Se rulează DUPĂ schema.sql: SQL Editor → New query → lipiți tot → Run.
-- Poate fi rulat din nou fără erori și fără să strice datele (if not exists / or replace / on conflict).

-- 1. Istoria generărilor: cine (utilizatorul Telegram verificat), ce a cerut, în ce stil, unde e fișierul
create table if not exists public.image_generations (
  id uuid primary key default gen_random_uuid(),
  telegram_user_id bigint not null,
  prompt text not null check (char_length(prompt) between 3 and 200),
  style text not null check (style in ('watercolor', 'coloring', 'cartoon')),
  -- calea fișierului în bucket-ul privat „ilustratii”
  storage_path text not null unique check (char_length(storage_path) between 5 and 300),
  created_at timestamptz not null default now()
);

-- pentru istoria fiecărui utilizator și pentru limita de 5 pe zi
create index if not exists image_generations_user_idx on public.image_generations (telegram_user_id, created_at desc);

-- 2. Securitate (RLS): vizitatorii nu văd nimic. Serverul scrie cu cheia secretă (ocolește RLS);
--    administratorul poate citi istoria din panou.
alter table public.image_generations enable row level security;

drop policy if exists "Admins can read image generations" on public.image_generations;
create policy "Admins can read image generations" on public.image_generations
  for select to authenticated using ((select public.is_admin()));

revoke all on public.image_generations from anon;
grant select on public.image_generations to authenticated;
grant all on public.image_generations to service_role;

-- 3. Bucket PRIVAT pentru imagini. Se deschid doar prin link semnat, valabil o oră.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ilustratii', 'ilustratii', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 4. Administratorii pot vedea fișierele din panou (serverul lucrează cu cheia secretă).
drop policy if exists "Admins can read ilustratii" on storage.objects;
create policy "Admins can read ilustratii" on storage.objects
  for select to authenticated
  using (bucket_id = 'ilustratii' and (select public.is_admin()));
