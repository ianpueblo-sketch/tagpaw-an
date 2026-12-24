-- Reports without an account, tracking codes, safe re-sending, and withdrawing an application.
-- Safe to run more than once.

-- 1) Tracking code: 8 random letters and numbers, without look-alikes (0/O, 1/I/L)
create or replace function public.new_tracking_code() returns text
language plpgsql volatile set search_path = public, extensions as $$
declare abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; c text;
begin
  loop
    b := gen_random_bytes(8);
    c := (select string_agg(substr(abc, get_byte(b, i) % length(abc) + 1, 1), '' order by i) from generate_series(0, 7) i);
    exit when not exists (select 1 from stray_reports where tracking_code = c);
  end loop;
  return c;
end $$;
revoke execute on function public.new_tracking_code() from public, anon, authenticated;

alter table public.stray_reports
  add column if not exists tracking_code text,
  add column if not exists client_ref uuid;
update public.stray_reports set tracking_code = public.new_tracking_code() where tracking_code is null;
create unique index if not exists stray_reports_tracking_code_key on public.stray_reports (tracking_code);
create unique index if not exists stray_reports_client_ref_key on public.stray_reports (client_ref);

-- The database always chooses the code, so nobody can pick or guess one
create or replace function public.set_tracking_code() returns trigger
language plpgsql security definer set search_path = public as $$
begin new.tracking_code := new_tracking_code(); return new; end $$;
revoke execute on function public.set_tracking_code() from public, anon, authenticated;
drop trigger if exists report_tracking_code on public.stray_reports;
create trigger report_tracking_code before insert on public.stray_reports for each row execute function public.set_tracking_code();

-- 2) Contact details of guests: administrators, and the rescuer who took the case
create table if not exists public.report_contacts (
  report_id uuid primary key references public.stray_reports(id) on delete cascade,
  name text not null, phone text not null, created_at timestamptz not null default now()
);
alter table public.report_contacts enable row level security;
revoke all on public.report_contacts from anon, authenticated;
grant select on public.report_contacts to authenticated;
drop policy if exists "contacts read" on public.report_contacts;
create policy "contacts read" on public.report_contacts for select to authenticated using
  (is_admin() or (is_rescuer() and exists (select 1 from public.stray_reports s where s.id = report_id and s.rescuer_id = auth.uid())));

-- 3) Guests send a report through this function only. They cannot read or change the tables.
create or replace function public.submit_guest_report(ref uuid, guest_name text, guest_phone text, animal text, state text,
  brgy text, addr text, details text, photo text, latitude double precision, longitude double precision) returns text
language plpgsql security definer set search_path = public as $$
declare rid uuid; c text; ph text := regexp_replace(coalesce(guest_phone, ''), '[^0-9+]', '', 'g');
begin
  if ref is null then raise exception 'The report has no reference'; end if;
  select tracking_code into c from stray_reports where client_ref = ref and reporter_id is null;
  if c is not null then return c; end if;  -- this report already arrived
  if length(trim(coalesce(guest_name, ''))) not between 2 and 80 then raise exception 'Please enter your name'; end if;
  if ph !~ '^(\+639|639|09)[0-9]{9}$' then raise exception 'Please enter a Philippine mobile number, like 0917 000 0000'; end if;
  ph := '0' || right(ph, 10);
  if length(coalesce(details, '')) > 1000 or length(coalesce(addr, '')) > 200 or length(coalesce(brgy, '')) > 60 then raise exception 'The report is too long'; end if;
  if latitude not between 5.8 and 6.4 or longitude not between 124.9 and 125.5 then raise exception 'The pin must be in or near General Santos City'; end if;
  if photo !~ ('/storage/v1/object/public/photos/guest/' || ref::text || '\.jpg$') then raise exception 'Please add a photo'; end if;
  if (select count(*) from report_contacts where phone = ph and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'You sent several reports already. Please wait a while, or call the shelter if it is urgent'; end if;
  if (select count(*) from report_contacts where created_at > now() - interval '1 hour') >= 40 then
    raise exception 'The shelter is receiving many reports right now. Please try again later'; end if;
  insert into stray_reports (client_ref, animal_type, condition, barangay, address, description, photo_url, lat, lng)
    values (ref, animal, state, trim(brgy), trim(addr), trim(details), photo, latitude, longitude) returning id, tracking_code into rid, c;
  insert into report_contacts (report_id, name, phone) values (rid, trim(guest_name), ph);
  return c;
end $$;
revoke execute on function public.submit_guest_report(uuid, text, text, text, text, text, text, text, text, double precision, double precision) from public;
grant execute on function public.submit_guest_report(uuid, text, text, text, text, text, text, text, text, double precision, double precision) to anon, authenticated;

-- 4) Anyone with the code sees the status only: no photo, exact place, name or phone
create or replace function public.track_report(code text)
returns table (animal_type text, barangay text, status text, sent_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.animal_type, r.barangay, r.status::text, r.created_at, r.updated_at from stray_reports r
   where r.tracking_code = upper(regexp_replace(code, '[^A-Za-z0-9]', '', 'g'));
$$;
revoke execute on function public.track_report(text) from public;
grant execute on function public.track_report(text) to anon, authenticated;

-- 5) Guest photos: images only, up to 10 MB, in the guest folder, with an hourly limit
update storage.buckets set file_size_limit = 10485760, allowed_mime_types = array['image/*'] where id = 'photos';
create or replace function public.guest_photo_ok(path text) returns boolean
language sql stable security definer set search_path = public, storage as $$
  select path ~ '^guest/[0-9a-f-]{36}\.jpg$'
     and (select count(*) from storage.objects where bucket_id = 'photos' and name like 'guest/%' and created_at > now() - interval '1 hour') < 60;
$$;
revoke execute on function public.guest_photo_ok(text) from public;
grant execute on function public.guest_photo_ok(text) to anon;
drop policy if exists "photos guest upload" on storage.objects;
create policy "photos guest upload" on storage.objects for insert to anon with check (bucket_id = 'photos' and public.guest_photo_ok(name));

-- 6) An adopter may withdraw until the shelter gives the final confirmation
alter table public.adoption_applications add column if not exists withdraw_reason text;
alter table public.adoption_applications drop constraint if exists adoption_applications_outcome_check;
alter table public.adoption_applications add constraint adoption_applications_outcome_check check (outcome in ('Adopted', 'Did not proceed', 'Withdrawn'));
alter policy "adoptions own insert" on public.adoption_applications with check
  (user_id = auth.uid() and status = 'Submitted' and outcome is null and adopter_answer is null and meet_greet_done_at is null
   and follow_up_at is null and follow_up_done_at is null and follow_up_note is null and withdraw_reason is null);
create or replace function public.withdraw_adoption(app uuid, reason text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare a adoption_applications;
begin
  update adoption_applications set outcome = 'Withdrawn', outcome_at = now(), withdraw_reason = nullif(left(trim(coalesce(reason, '')), 300), '')
   where id = app and user_id = auth.uid() and outcome is null and status in ('Submitted', 'Approved') returning * into a;
  if a.id is null then return false; end if;
  insert into audit_log (actor_id, actor_name, action)
    select p.id, coalesce(p.full_name, 'Adopter'), 'Withdrew the adoption application for ' || coalesce((select name from pets where id = a.pet_id), 'a pet') from profiles p where p.id = a.user_id;
  return true;
end $$;
revoke execute on function public.withdraw_adoption(uuid, text) from public, anon;
grant execute on function public.withdraw_adoption(uuid, text) to authenticated;
