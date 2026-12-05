-- RIQXA database schema (run once in the Supabase SQL Editor)

create table services (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null,
  duration_minutes int not null check (duration_minutes > 0)
);

create table slots (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references services(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_booked boolean not null default false,
  check (ends_at > starts_at),
  unique (service_id, starts_at)
);

create index slots_open_idx on slots (starts_at) where is_booked = false;

create table conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  mode text not null default 'text' check (mode in ('voice', 'text')),
  outcome text not null default 'active'
    check (outcome in ('active', 'booked', 'resolved', 'unresolved')),
  topic text check (topic in ('hours', 'pricing', 'booking', 'location', 'other')),
  summary text,
   customer_name text,
  session_token_hash text
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index messages_conversation_idx on messages (conversation_id, created_at);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid not null unique references slots(id),
  conversation_id uuid references conversations(id),
  customer_name text not null,
  contact text not null,
  created_at timestamptz not null default now()
);

-- Safe booking: locks the slot row so two people cannot take the same slot.
create or replace function book_slot(
  p_slot_id uuid,
  p_conversation_id uuid,
  p_name text,
  p_contact text
) returns jsonb
language plpgsql
as $$
declare
  v_slot slots%rowtype;
  v_service text;
  v_appointment_id uuid;
begin
  select * into v_slot from slots where id = p_slot_id for update;

  if not found or v_slot.is_booked or v_slot.starts_at <= now() then
    raise exception 'SLOT_UNAVAILABLE';
  end if;

  insert into appointments (slot_id, conversation_id, customer_name, contact)
  values (p_slot_id, p_conversation_id, p_name, p_contact)
  returning id into v_appointment_id;

  update slots set is_booked = true where id = p_slot_id;

  update conversations
  set outcome = 'booked', customer_name = p_name
  where id = p_conversation_id;

  select name into v_service from services where id = v_slot.service_id;

  return jsonb_build_object(
    'appointment_id', v_appointment_id,
    'starts_at', v_slot.starts_at,
    'ends_at', v_slot.ends_at,
    'service', v_service,
    'customer_name', p_name
  );
end;
$$;

-- Only the backend (service key) may call it.
revoke execute on function book_slot(uuid, uuid, text, text) from public, anon, authenticated;

-- Row Level Security ON with no policies = no public access at all.
alter table services enable row level security;
alter table slots enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table appointments enable row level security;
-- The backend connects as service_role, so it needs explicit privileges.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on function book_slot(uuid, uuid, text, text) to service_role;