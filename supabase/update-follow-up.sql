-- Follow-up checks after an adoption (FR-22). Safe to run more than once.
alter table public.adoption_applications
  add column if not exists follow_up_at date,
  add column if not exists follow_up_done_at timestamptz,
  add column if not exists follow_up_note text;

-- New applications cannot arrive with a follow-up already filled in
alter policy "adoptions own insert" on public.adoption_applications with check
  (user_id = auth.uid() and status = 'Submitted' and outcome is null and adopter_answer is null and meet_greet_done_at is null
   and follow_up_at is null and follow_up_done_at is null and follow_up_note is null);

-- A confirmed adoption gets a follow-up check two weeks later. The administrator can move the date.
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
  update adoption_applications
     set outcome = case when proceed then 'Adopted' else 'Did not proceed' end, outcome_at = now(),
         follow_up_at = case when proceed then (now() at time zone 'Asia/Manila')::date + 14 end
   where id = app;
end $$;
revoke execute on function public.complete_adoption(uuid, boolean) from public, anon;
grant execute on function public.complete_adoption(uuid, boolean) to authenticated;
