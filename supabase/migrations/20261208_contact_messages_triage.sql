-- Triage labels for contact messages (class exercise: workflow vs agent).
-- Both start empty; the /api/triage workflow or the triage agent fills them in.
alter table public.contact_messages
  add column if not exists category text check (category in ('question', 'complaint', 'order', 'spam', 'job')),
  add column if not exists urgent boolean;

-- Server-side access without the service role key: both functions need the server secret
-- (private.app_secrets 'server', same as create_wyd), so the public can't read or relabel messages.
create or replace function public.triage_list(p_secret text, p_only_untagged boolean default true)
returns table (id uuid, message text, category text, urgent boolean, created_at timestamptz)
language plpgsql security definer set search_path to 'public' as $$
begin
  if not exists (select 1 from private.app_secrets where key = 'server' and value = p_secret) then
    raise exception 'Not allowed.';
  end if;
  return query
    select m.id, m.message, m.category, m.urgent, m.created_at from public.contact_messages m
    where not p_only_untagged or m.category is null
    order by m.created_at;
end;
$$;

create or replace function public.triage_set(p_secret text, p_id uuid, p_category text, p_urgent boolean)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not exists (select 1 from private.app_secrets where key = 'server' and value = p_secret) then
    raise exception 'Not allowed.';
  end if;
  update public.contact_messages set category = p_category, urgent = p_urgent where id = p_id;
end;
$$;

revoke execute on function public.triage_list(text, boolean) from public;
revoke execute on function public.triage_set(text, uuid, text, boolean) from public;
grant execute on function public.triage_list(text, boolean) to anon, authenticated;
grant execute on function public.triage_set(text, uuid, text, boolean) to anon, authenticated;
