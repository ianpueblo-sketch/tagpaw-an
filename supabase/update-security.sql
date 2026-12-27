-- Security update. Safe to run more than once. It deletes nothing.
-- 1. An account that was deactivated cannot send anything (the app already blocks it).
create or replace function public.is_active() returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select active from profiles where id = auth.uid()), false) $$;

alter policy "reports insert" on public.stray_reports
  with check (is_active() and reporter_id = auth.uid() and status = 'Reported' and rescuer_id is null and archived_at is null);
alter policy "volunteer own insert" on public.volunteer_applications
  with check (is_active() and user_id = auth.uid() and status = 'Submitted' and reject_reason is null and reviewed_at is null and archived_at is null);
alter policy "adoptions own insert" on public.adoption_applications
  with check (is_active() and user_id = auth.uid() and status = 'Submitted' and outcome is null and adopter_answer is null
    and admin_notes is null and home_visit_date is null and meet_greet_at is null and meet_greet_done_at is null
    and follow_up_at is null and follow_up_done_at is null and follow_up_note is null and withdraw_reason is null);

-- 2. A rescuer can change only the status of a case that is theirs.
create or replace function public.protect_report_fields() returns trigger language plpgsql security definer set search_path = public
as $$
declare s incident_status := new.status;
begin
  if auth.uid() is not null and old.rescuer_id = auth.uid() and not is_admin() then
    if s not in ('Pending', 'Ongoing', 'Rescued') then raise exception 'A rescuer can only mark a case Ongoing or Rescued'; end if;
    new := old; new.status := s; new.updated_at := now();
  end if;
  return new;
end $$;
revoke execute on function public.protect_report_fields() from public, anon, authenticated;
drop trigger if exists report_protect on public.stray_reports;
create trigger report_protect before update on public.stray_reports for each row execute function public.protect_report_fields();

-- 3. A report photo must be a file in the shelter's own photo storage (or a sample photo of this site), not any link.
alter table public.stray_reports drop constraint if exists stray_reports_photo_link;
alter table public.stray_reports add constraint stray_reports_photo_link check (
  photo_url ~ '^https://(tahciphrryuhwfwfrwvv\.supabase\.co/storage/v1/object/public/photos|ianpueblo-sketch\.github\.io/tagpaw-an)/[A-Za-z0-9/_.-]+$') not valid;

-- 4. Only ordinary photo files. SVG can hold scripts, so it is not accepted.
update storage.buckets set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'] where id = 'photos';

-- 5. A new donation always starts as Pending. Only the administrator can mark it Verified.
alter policy "donations insert" on public.donations
  with check ((user_id is null or user_id = auth.uid()) and status = 'Pending');
