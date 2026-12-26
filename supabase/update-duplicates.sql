-- Possible duplicate reports, and removing the email setting that was never used.
-- Safe to run more than once.

-- 1) The rule: same kind of animal, close together on the map, and close in time.
--    The administrator can change both numbers in Users and settings.
insert into public.settings (key, value) values ('duplicate_rule', '{"meters": 200, "hours": 24}') on conflict (key) do nothing;
delete from public.settings where key = 'notifications';

alter table public.stray_reports add column if not exists duplicate_of uuid references public.stray_reports(id) on delete set null;
create index if not exists stray_reports_duplicate_of_idx on public.stray_reports (duplicate_of);

-- 2) Haversine distance in meters (mean Earth radius of 6,371 km)
create or replace function public.distance_m(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) returns double precision
language sql immutable set search_path = '' as $$
  select 2 * 6371000 * asin(least(1, sqrt(power(sin(radians(lat2 - lat1) / 2), 2) + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2))));
$$;

-- 3) A new report is only flagged. It is never rejected, and the administrator decides.
create or replace function public.flag_duplicate() returns trigger
language plpgsql security definer set search_path = public as $$
declare rule jsonb; m double precision; h double precision;
begin
  new.duplicate_of := null;  -- the sender cannot set this
  if new.lat is null or new.lng is null then return new; end if;
  select value into rule from settings where key = 'duplicate_rule';
  m := case when jsonb_typeof(rule->'meters') = 'number' then (rule->>'meters')::double precision else 200 end;
  h := case when jsonb_typeof(rule->'hours') = 'number' then (rule->>'hours')::double precision else 24 end;
  select coalesce(r.duplicate_of, r.id) into new.duplicate_of from stray_reports r
   where r.archived_at is null and r.status in ('Reported', 'Verified', 'Dispatched', 'Pending', 'Ongoing')
     and r.animal_type = new.animal_type and r.lat is not null and r.lng is not null
     and r.created_at >= now() - make_interval(secs => h * 3600)
     and distance_m(r.lat, r.lng, new.lat, new.lng) <= m
   order by distance_m(r.lat, r.lng, new.lat, new.lng), r.created_at limit 1;
  return new;
end $$;
revoke execute on function public.flag_duplicate() from public, anon, authenticated;
drop trigger if exists report_duplicate on public.stray_reports;
create trigger report_duplicate before insert on public.stray_reports for each row execute function public.flag_duplicate();

-- 4) The tracking page can say "someone already reported this animal"
drop function if exists public.track_report(text);
create function public.track_report(code text)
returns table (animal_type text, barangay text, status text, sent_at timestamptz, updated_at timestamptz, duplicate boolean)
language sql stable security definer set search_path = public as $$
  select r.animal_type, r.barangay, r.status::text, r.created_at, r.updated_at, r.status = 'Cancelled' and r.duplicate_of is not null from stray_reports r
   where r.tracking_code = upper(regexp_replace(code, '[^A-Za-z0-9]', '', 'g'));
$$;
revoke execute on function public.track_report(text) from public;
grant execute on function public.track_report(text) to anon, authenticated;
