-- Run in Supabase > SQL Editor. Every row should say ok = true.
select 'pets.good_with_kids exists' as check_name,
  exists (select 1 from information_schema.columns where table_name = 'pets' and column_name = 'good_with_kids') as ok
union all select 'pets.care_level exists',
  exists (select 1 from information_schema.columns where table_name = 'pets' and column_name = 'care_level')
union all select 'matching weights have the 7 criteria',
  exists (select 1 from public.settings where key = 'matching_weights' and value ? 'kids' and value ? 'care')
union all select 'profile-protect trigger exists (admin fix)',
  exists (select 1 from pg_trigger where tgname = 'profiles_protect')
union all select 'at least one admin account',
  exists (select 1 from public.profiles where role = 'admin' and active)
union all select 'at least 8 pets ready for adoption',
  (select count(*) from public.pets where status = 'Ready for Adoption') >= 8;
