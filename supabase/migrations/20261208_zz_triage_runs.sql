-- One row per triage run (workflow or agent), for the scorecard: when, how long, cost, results.
create table public.triage_runs (
  id uuid primary key default gen_random_uuid(),
  method text not null check (method in ('workflow', 'agent')),
  started_at timestamptz not null default now(),
  duration_ms integer,
  tokens integer,
  cost_usd numeric(10, 4),
  labelled integer not null default 0,
  total integer not null default 0,
  model text,
  tools text[] not null default '{}',
  labels jsonb not null default '[]'::jsonb,
  notes text
);

-- RLS on with no policies: nobody can read or write through the public API. Runs are written
-- through triage_log_run (server secret) and read on /admin with the service role.
alter table public.triage_runs enable row level security;

create or replace function public.triage_log_run(
  p_secret text, p_method text, p_duration_ms integer, p_tokens integer, p_cost_usd numeric,
  p_labelled integer, p_total integer, p_model text, p_tools text[], p_labels jsonb, p_notes text default null,
  p_started_at timestamptz default now()
) returns uuid language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid;
begin
  if not exists (select 1 from private.app_secrets where key = 'server' and value = p_secret) then
    raise exception 'Not allowed.';
  end if;
  insert into public.triage_runs (method, started_at, duration_ms, tokens, cost_usd, labelled, total, model, tools, labels, notes)
  values (p_method, p_started_at, p_duration_ms, p_tokens, p_cost_usd, p_labelled, p_total, p_model,
          coalesce(p_tools, '{}'), coalesce(p_labels, '[]'::jsonb), p_notes)
  returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.triage_log_run(text, text, integer, integer, numeric, integer, integer, text, text[], jsonb, text, timestamptz) from public;
grant execute on function public.triage_log_run(text, text, integer, integer, numeric, integer, integer, text, text[], jsonb, text, timestamptz) to anon, authenticated;
