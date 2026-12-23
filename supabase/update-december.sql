-- December update. Run once after schema.sql and update-quiz.sql.
-- 1) "Unknown" is allowed for energy, other pets, children and care needs (stored as null)
alter table public.pets alter column energy drop not null, alter column energy drop default;
alter table public.pets alter column good_with_pets drop not null, alter column good_with_pets drop default;
alter table public.pets alter column good_with_kids drop not null, alter column good_with_kids drop default;
alter table public.pets alter column care_level drop not null, alter column care_level drop default;

-- 2) Archive: records are hidden, never deleted
alter table public.pets add column if not exists archived_at timestamptz;
alter table public.stray_reports add column if not exists archived_at timestamptz;
alter table public.adoption_applications add column if not exists archived_at timestamptz;
alter table public.volunteer_applications add column if not exists archived_at timestamptz;

-- 3) Adoption: approve -> meet and greet -> adopter's answer -> final confirmation
alter table public.adoption_applications
  add column if not exists meet_greet_at timestamptz,
  add column if not exists meet_greet_done_at timestamptz,
  add column if not exists adopter_answer text check (adopter_answer in ('Yes', 'No')),
  add column if not exists outcome text check (outcome in ('Adopted', 'Did not proceed')),
  add column if not exists outcome_at timestamptz;

-- applications approved under the old flow already marked the pet Adopted
update public.adoption_applications a set outcome = 'Adopted', outcome_at = coalesce(a.reviewed_at, now())
  from public.pets p where p.id = a.pet_id and a.status = 'Approved' and a.outcome is null and p.status = 'Adopted';

-- the adopter answers on their own application, only after the meet and greet
create or replace function public.answer_adoption(app uuid, answer text) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if answer not in ('Yes', 'No') then raise exception 'Answer must be Yes or No'; end if;
  update adoption_applications set adopter_answer = answer
   where id = app and user_id = auth.uid() and status = 'Approved' and meet_greet_done_at is not null and outcome is null;
  get diagnostics n = row_count;
  return n = 1;
end $$;

-- the shelter's final confirmation; the application and the pet change together
create or replace function public.complete_adoption(app uuid, proceed boolean) returns void
language plpgsql security invoker set search_path = public as $$
declare a adoption_applications;
begin
  if not is_admin() then raise exception 'Only an administrator can confirm an adoption'; end if;
  select * into a from adoption_applications where id = app for update;
  if a.id is null or a.status <> 'Approved' or a.outcome is not null then raise exception 'This application is not waiting for a final confirmation'; end if;
  if a.meet_greet_done_at is null then raise exception 'Record the meet and greet first'; end if;
  if proceed then
    update pets set status = 'Adopted', adopted_at = now() where id = a.pet_id and status <> 'Adopted';
    if not found then raise exception 'This pet is already adopted'; end if;
  end if;
  update adoption_applications set outcome = case when proceed then 'Adopted' else 'Did not proceed' end, outcome_at = now() where id = app;
end $$;
revoke execute on function public.answer_adoption(uuid, text), public.complete_adoption(uuid, boolean) from public, anon;
grant execute on function public.answer_adoption(uuid, text), public.complete_adoption(uuid, boolean) to authenticated;

-- 4) A stray report must be complete
create or replace function public.require_full_report() returns trigger
language plpgsql set search_path = public as $$
begin
  if coalesce(trim(new.photo_url), '') = '' or coalesce(trim(new.description), '') = '' or coalesce(trim(new.barangay), '') = ''
     or coalesce(trim(new.address), '') = '' or new.lat is null or new.lng is null then
    raise exception 'Please complete every part of the report, including the photo and the map pin';
  end if;
  return new;
end $$;
drop trigger if exists report_complete on public.stray_reports;
create trigger report_complete before insert on public.stray_reports for each row execute function public.require_full_report();

-- 5) New entries always start at the first step (people cannot send one that is already approved)
alter policy "adoptions own insert" on public.adoption_applications with check
  (user_id = auth.uid() and status = 'Submitted' and outcome is null and adopter_answer is null and meet_greet_done_at is null);
alter policy "volunteer own insert" on public.volunteer_applications with check (user_id = auth.uid() and status = 'Submitted');
alter policy "reports insert" on public.stray_reports with check (reporter_id = auth.uid() and status = 'Reported' and rescuer_id is null);

-- 6) The congratulations pop-up for approved volunteers shows once per application
alter table public.volunteer_applications add column if not exists congrats_seen_at timestamptz;
create or replace function public.mark_congrats_seen(app uuid) returns void
language sql security definer set search_path = public as $$
  update volunteer_applications set congrats_seen_at = now()
   where id = app and user_id = auth.uid() and status = 'Approved' and congrats_seen_at is null;
$$;
revoke execute on function public.mark_congrats_seen(uuid) from public, anon;
grant execute on function public.mark_congrats_seen(uuid) to authenticated;

-- 7) Adopters see one pop-up when approved for the meet and greet, and one when the adoption is confirmed
alter table public.adoption_applications
  add column if not exists approved_seen_at timestamptz,
  add column if not exists adopted_seen_at timestamptz;
create or replace function public.mark_adoption_seen(app uuid) returns void
language sql security definer set search_path = public as $$
  update adoption_applications
     set approved_seen_at = coalesce(approved_seen_at, now()),
         adopted_seen_at = case when outcome = 'Adopted' then coalesce(adopted_seen_at, now()) else adopted_seen_at end
   where id = app and user_id = auth.uid() and status = 'Approved';
$$;
revoke execute on function public.mark_adoption_seen(uuid) from public, anon;
grant execute on function public.mark_adoption_seen(uuid) to authenticated;
