-- Run once in Supabase > SQL Editor. Adds the two new matching criteria from the paper.
alter table public.pets add column if not exists good_with_kids boolean not null default true;
alter table public.pets add column if not exists care_level int not null default 2 check (care_level between 1 and 3);
insert into public.settings (key, value) values
  ('matching_weights', '{"activity": 20, "living": 15, "experience": 15, "kids": 15, "pets": 15, "time": 10, "care": 10}')
on conflict (key) do update set value = excluded.value;
