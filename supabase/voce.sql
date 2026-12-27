-- Cererile lăsate prin asistentul vocal de pe site (/api/voce/cerere): intră în CRM cu sursa „Voce”.
-- Se rulează DUPĂ crm.sql: SQL Editor → New query → lipiți tot → Run. Poate fi rulat din nou.
-- Ordinea: ÎNTÂI acest script, APOI publicarea codului (fără el, cererile vocale nu se salvează).
--
-- Reguli: o convorbire creează cel mult un client; cel mult 30 de cereri vocale în 24 de ore.

-- 1. Sursa nouă și legătura cu convorbirea din ElevenLabs
alter type public.client_source add value if not exists 'voice';
alter table public.clients add column if not exists voice_conversation_id text unique;

-- 2. Crearea clientului, atomic. Întoarce { "result": 'created' | 'duplicate' | 'limit', "id", "created_at" }.
--    'duplicate' = convorbirea are deja o cerere: datele ei NU se schimbă.
create or replace function public.create_voice_client(
  p_conversation_id text,
  p_name text,
  p_phone text,
  p_message text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_created_at timestamptz;
  v_count integer;
begin
  if p_conversation_id is null or p_conversation_id !~ '^[A-Za-z0-9_-]{8,80}$' then
    raise exception 'create_voice_client: convorbire invalidă';
  end if;

  perform pg_advisory_xact_lock(hashtext('voce-cereri'));

  select c.id into v_id from public.clients c where c.voice_conversation_id = p_conversation_id;
  if found then
    return jsonb_build_object('result', 'duplicate');
  end if;

  select count(*) into v_count
  from public.clients c
  where c.created_at > now() - interval '24 hours' and c.source = 'voice';
  if v_count >= 30 then
    return jsonb_build_object('result', 'limit');
  end if;

  insert into public.clients (name, phone, source, stage, message, voice_conversation_id)
  values (p_name, p_phone, 'voice', 'new', p_message, p_conversation_id)
  returning id, created_at into v_id, v_created_at;

  return jsonb_build_object('result', 'created', 'id', v_id, 'created_at', v_created_at);
end $$;

revoke execute on function public.create_voice_client(text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_voice_client(text, text, text, text) to service_role;
