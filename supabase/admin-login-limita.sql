-- Limita încercărilor de logare în panoul admin (/admin/login, acțiunea signIn).
-- Rulați în Supabase: SQL Editor → New query → lipiți tot → Run.
-- Ordinea: ÎNTÂI acest script, APOI publicarea codului (fără el, logarea admin răspunde „nu e configurat”).
--
-- Reguli, înainte de verificarea parolei:
--   - aceeași pereche (IP, email): cel mult 5 încercări în 15 minute;
--   - același email: cel mult 20 de încercări într-o oră;
--   - același IP: cel mult 30 de încercări în 15 minute (pentru orice email).
-- În bază ajung doar amprente HMAC (64 de caractere hex), calculate pe server.
-- Deblocare manuală (de ex. dacă cineva a consumat limita pe emailul administratorului):
--   delete from public.admin_login_attempts where kind = 'email';

-- 1. Evidența încercărilor, păstrată cel mult o zi
create table if not exists public.admin_login_attempts (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('ip', 'pair', 'email')),
  key_hash text not null check (char_length(key_hash) = 64),
  created_at timestamptz not null default now()
);

create index if not exists admin_login_attempts_key_idx
  on public.admin_login_attempts (kind, key_hash, created_at desc);
create index if not exists admin_login_attempts_created_idx
  on public.admin_login_attempts (created_at);

-- RLS fără politici: tabelul se folosește doar de pe server, cu cheia secretă.
alter table public.admin_login_attempts enable row level security;
revoke all on public.admin_login_attempts from public, anon, authenticated;
grant all on public.admin_login_attempts to service_role;

-- 2. Rezervarea unei încercări: verifică limitele și scrie încercarea atomic.
--    Întoarce 'ok' (se poate verifica parola) sau 'limited' (prea multe încercări).
create or replace function public.claim_login_attempt(p_ip_hash text, p_pair_hash text, p_email_hash text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$'
     or p_pair_hash is null or p_pair_hash !~ '^[0-9a-f]{64}$'
     or p_email_hash is null or p_email_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'claim_login_attempt: amprentă invalidă';
  end if;

  -- Lacăte pe chei, mereu în aceeași ordine (IP, apoi email), ca să nu se blocheze reciproc.
  perform pg_advisory_xact_lock(hashtext('login-limita:ip:' || p_ip_hash));
  perform pg_advisory_xact_lock(hashtext('login-limita:email:' || p_email_hash));

  delete from public.admin_login_attempts where created_at < now() - interval '1 day';

  select count(*) into v_count from public.admin_login_attempts
  where kind = 'ip' and key_hash = p_ip_hash and created_at > now() - interval '15 minutes';
  if v_count >= 30 then
    return 'limited';
  end if;

  select count(*) into v_count from public.admin_login_attempts
  where kind = 'pair' and key_hash = p_pair_hash and created_at > now() - interval '15 minutes';
  if v_count >= 5 then
    return 'limited';
  end if;

  select count(*) into v_count from public.admin_login_attempts
  where kind = 'email' and key_hash = p_email_hash and created_at > now() - interval '1 hour';
  if v_count >= 20 then
    return 'limited';
  end if;

  insert into public.admin_login_attempts (kind, key_hash)
  values ('ip', p_ip_hash), ('pair', p_pair_hash), ('email', p_email_hash);
  return 'ok';
end $$;

revoke execute on function public.claim_login_attempt(text, text, text) from public, anon, authenticated;
grant execute on function public.claim_login_attempt(text, text, text) to service_role;
