alter table public.devhub_connect_sessions
  add column if not exists web_token_hash text;

alter table public.devhub_connect_sessions
  drop column if exists token_value;

create table if not exists public.devhub_pair_attempts (
  ip_hash text primary key,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.devhub_pair_attempts enable row level security;
revoke all on public.devhub_pair_attempts from anon, authenticated, public;
grant all on public.devhub_pair_attempts to service_role;

create or replace function public.devhub_check_pair_rate_limit(p_ip_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_attempts integer;
begin
  insert into public.devhub_pair_attempts(ip_hash, window_started_at, attempts, updated_at)
  values (p_ip_hash, now(), 1, now())
  on conflict (ip_hash) do update
    set attempts = case
          when public.devhub_pair_attempts.window_started_at <= now() - interval '5 minutes' then 1
          else public.devhub_pair_attempts.attempts + 1
        end,
        window_started_at = case
          when public.devhub_pair_attempts.window_started_at <= now() - interval '5 minutes' then now()
          else public.devhub_pair_attempts.window_started_at
        end,
        updated_at = now()
  returning attempts into v_attempts;

  return v_attempts <= 8;
end;
$function$;

revoke all on function public.devhub_check_pair_rate_limit(text) from public, anon, authenticated;
grant execute on function public.devhub_check_pair_rate_limit(text) to service_role;

create or replace function public.devhub_claim_pairing(p_code text, p_web_token_hash text)
returns table(session_id uuid, plugin_version text, place_id text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_session_id uuid;
begin
  select p.session_id into v_session_id
  from public.devhub_connect_pairings p
  where p.code = p_code and p.expires_at > now()
  for update;

  if v_session_id is null then
    return;
  end if;

  delete from public.devhub_connect_pairings where code = p_code;

  return query
  update public.devhub_connect_sessions s
  set web_token_hash = p_web_token_hash
  where s.session_id = v_session_id and s.expires_at > now()
  returning s.session_id, s.plugin_version, s.place_id;
end;
$function$;

revoke all on function public.devhub_claim_pairing(text, text) from public, anon, authenticated;
grant execute on function public.devhub_claim_pairing(text, text) to service_role;

revoke all on function public.devhub_poll_messages(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.devhub_poll_messages(uuid, text, integer) to service_role;

-- Remove the legacy RPC that returned the plugin token from the database.
drop function if exists public.devhub_claim_pairing(text);
