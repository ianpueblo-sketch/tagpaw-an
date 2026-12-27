-- Tests the access rules as a visitor, a member, a rescuer, a deactivated member and the administrator.
-- Run in Supabase > SQL Editor. Every row should say ok = true. Everything it does is undone at the end.
begin;
create temp table t_out (n serial, test text, ok boolean) on commit drop;
grant all on t_out, t_out_n_seq to anon, authenticated;
create temp table t_who on commit drop as select
  (select id from profiles where role = 'admin' and active limit 1) admin_id,
  (select id from profiles where role = 'user' and active order by id limit 1) member_id,
  (select id from profiles where role = 'user' and active order by id desc limit 1) other_id,
  (select id from profiles where role = 'rescuer' and active limit 1) rescuer_id;
grant select on t_who to anon, authenticated;
create function pg_temp.be(who uuid) returns void language sql as $$
  select set_config('request.jwt.claims', case when who is null then '{"role":"anon"}' else json_build_object('sub', who, 'role', 'authenticated')::text end, true),
         set_config('role', case when who is null then 'anon' else 'authenticated' end, true) $$;
-- does the statement change at least one row?
create function pg_temp.can(q text) returns boolean language plpgsql as $$ declare n int; begin execute q; get diagnostics n = row_count; return n > 0; exception when others then return false; end $$;
create function pg_temp.report(photo text) returns text language sql as $$ select format('insert into stray_reports (reporter_id, animal_type, condition, barangay, address, description, photo_url, lat, lng) values (auth.uid(), ''Dog'', ''Injured'', ''Lagao'', ''Access test'', ''Access test'', %L, 6.12, 125.18)', photo) $$;

do $$
declare w record; pic text := 'https://tahciphrryuhwfwfrwvv.supabase.co/storage/v1/object/public/photos/test.jpg'; rid uuid;
begin
  select * into w from t_who;
  -- visitor
  perform pg_temp.be(null);
  insert into t_out (test, ok) select 'visitor cannot read ' || t, not pg_temp.can(format('select 1 from %I', t)) from unnest(array['profiles','stray_reports','report_contacts','adoption_applications','volunteer_applications','donations','audit_log','pet_medical_records','compatibility_tests','saved_pets']) t;
  insert into t_out (test, ok) values ('visitor can see the pets', pg_temp.can('select 1 from pets')), ('visitor cannot change a pet', not pg_temp.can('update pets set name = name')), ('visitor cannot change settings', not pg_temp.can('update settings set value = value')),
    ('visitor cannot add a donation that is already Verified', not pg_temp.can('insert into donations (amount, method, status) values (1, ''GCash'', ''Verified'')'));
  -- member
  perform pg_temp.be(w.member_id);
  insert into t_out (test, ok) values
    ('member sees only their own profile', (select count(*) from profiles) = 1),
    ('member cannot make themselves an administrator', not (pg_temp.can('update profiles set role = ''admin'' where id = auth.uid()') and is_admin())),
    ('member cannot change a pet', not pg_temp.can('update pets set name = name')),
    ('member cannot read medical records', not pg_temp.can('select 1 from pet_medical_records')),
    ('member cannot read the audit log', not pg_temp.can('select 1 from audit_log')),
    ('member cannot read reporter contacts', not pg_temp.can('select 1 from report_contacts')),
    ('member can send a report', pg_temp.can(pg_temp.report(pic))),
    ('member cannot send a report with a javascript link', not pg_temp.can(pg_temp.report('javascript:alert(1)//storage/v1/object/public/photos/test.jpg'))),
    ('member cannot send a report with a photo from another site', not pg_temp.can(pg_temp.report('https://example.com/a.jpg'))),
    ('member cannot change a report', not pg_temp.can('update stray_reports set status = ''Rescued''')),
    ('member cannot send an approved volunteer application', not pg_temp.can('insert into volunteer_applications (user_id, answers, status) values (auth.uid(), ''{}'', ''Approved'')')),
    ('member cannot add a donation that is already Verified', not pg_temp.can('insert into donations (user_id, amount, method, status) values (auth.uid(), 1, ''GCash'', ''Verified'')')),
    ('member can record a donation', pg_temp.can('insert into donations (user_id, amount, method) values (auth.uid(), 1, ''GCash'')')),
    ('member can send a volunteer application', pg_temp.can('insert into volunteer_applications (user_id, answers) values (auth.uid(), ''{}'')'));
  if w.other_id <> w.member_id then
    perform pg_temp.be(w.other_id);
    insert into t_out (test, ok) values ('another member cannot see that report', not pg_temp.can('select 1 from stray_reports where address = ''Access test'''));
  end if;
  -- administrator gives the case to the rescuer
  perform pg_temp.be(w.admin_id);
  select id into rid from stray_reports where address = 'Access test' limit 1;
  insert into t_out (test, ok) values ('administrator sees the report', rid is not null), ('administrator can give it to a rescuer', pg_temp.can(format('update stray_reports set status = ''Pending'', rescuer_id = %L where id = %L', w.rescuer_id, rid)));
  -- rescuer
  perform pg_temp.be(w.rescuer_id);
  insert into t_out (test, ok) values
    ('rescuer sees their case', pg_temp.can(format('select 1 from stray_reports where id = %L', rid))),
    ('rescuer can mark it Ongoing', pg_temp.can(format('update stray_reports set status = ''Ongoing'' where id = %L', rid))),
    ('rescuer cannot cancel it', not pg_temp.can(format('update stray_reports set status = ''Cancelled'' where id = %L', rid)));
  perform pg_temp.can(format('update stray_reports set address = ''Changed'' where id = %L', rid));
  insert into t_out (test, ok) values
    ('rescuer cannot change the address', (select address from stray_reports where id = rid) = 'Access test'),
    ('rescuer cannot approve an adoption', not pg_temp.can('update adoption_applications set status = ''Approved''')),
    ('rescuer cannot read medical records', not pg_temp.can('select 1 from pet_medical_records'));
  perform set_config('role', 'postgres', true); perform set_config('request.jwt.claims', '', true);
  update stray_reports set status = 'Dispatched', rescuer_id = null where id = rid;
  perform pg_temp.be(w.rescuer_id);
  insert into t_out (test, ok) values ('rescuer can claim an open dispatch', claim_dispatch(rid)), ('rescuer can finish it', pg_temp.can(format('update stray_reports set status = ''Rescued'' where id = %L', rid)));
  -- deactivated member
  perform set_config('role', 'postgres', true); perform set_config('request.jwt.claims', '', true);
  update profiles set active = false where id in (w.member_id, w.rescuer_id);
  perform pg_temp.be(w.member_id);
  insert into t_out (test, ok) values ('deactivated member cannot send a report', not pg_temp.can(pg_temp.report(pic))), ('deactivated member cannot volunteer', not pg_temp.can('insert into volunteer_applications (user_id, answers) values (auth.uid(), ''{}'')'));
  perform pg_temp.be(w.rescuer_id);
  insert into t_out (test, ok) values ('deactivated rescuer cannot change a case', not pg_temp.can(format('update stray_reports set status = ''Ongoing'' where id = %L', rid)));
  perform set_config('role', 'postgres', true);
end $$;
select test, coalesce(ok, false) as ok from t_out order by 2, n;
rollback;
