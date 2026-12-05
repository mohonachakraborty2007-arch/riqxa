-- RIQXA seed data (fictional business: BrightPath Consulting)

insert into services (name, description, duration_minutes) values
  ('Initial Consultation', 'A 30-minute introductory call to understand your business goals.', 30),
  ('Strategy Session', 'A 60-minute working session to build a growth plan.', 60),
  ('Quarterly Review', 'A 45-minute review of progress and next steps.', 45)
on conflict (name) do nothing;

with days as (
  select generate_series(current_date + 1, current_date + 14, interval '1 day')::date as day
),
times as (
  select unnest(array['10:00', '11:30', '14:00', '15:30']::time[]) as t
),
combos as (
  select (day + t) at time zone 'Asia/Kolkata' as start_ts,
         row_number() over (order by day, t) as n
  from days, times
  where extract(isodow from day) < 6
),
numbered as (
  select id, duration_minutes, row_number() over (order by name) - 1 as idx
  from services
)
insert into slots (service_id, starts_at, ends_at)
select s.id, c.start_ts, c.start_ts + make_interval(mins => s.duration_minutes)
from combos c
join numbered s on s.idx = c.n % 3
on conflict (service_id, starts_at) do nothing;