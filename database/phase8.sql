-- Phase 8: columns for summaries, plus a safe outcome list.
-- Safe to run more than once. Run it in the Supabase SQL editor.

alter table public.conversations
  add column if not exists ended_at timestamptz,
  add column if not exists summary text,
  add column if not exists topic text,
  add column if not exists customer_name text,
  add column if not exists duration_seconds integer;

alter table public.appointments
  add column if not exists created_at timestamptz not null default now();

-- Replace any old rule on "outcome" with one that allows every value the app uses.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.conversations'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%outcome%'
  loop
    execute format('alter table public.conversations drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.conversations
  add constraint conversations_outcome_check
  check (outcome in ('active', 'booked', 'resolved', 'unresolved', 'abandoned', 'appointment_booked')) not valid;

-- The backend uses the service key, so it needs these rights (same fix as Phase 3).
grant select, insert, update on public.conversations to service_role;
grant select, insert, update on public.appointments to service_role;

create index if not exists conversations_created_at_idx on public.conversations (created_at desc);
