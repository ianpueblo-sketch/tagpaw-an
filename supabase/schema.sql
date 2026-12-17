-- TagPaw-an database schema for Supabase (Postgres).
-- Run this whole file once in Supabase > SQL Editor.

create extension if not exists pgcrypto;

create type user_role as enum ('user', 'rescuer', 'admin');
create type pet_status as enum ('Not Yet Ready', 'In Rehabilitation', 'Ready for Adoption', 'Adopted');
create type incident_status as enum ('Reported', 'Verified', 'Cancelled', 'Dispatched', 'Pending', 'Ongoing', 'Rescued');
create type review_status as enum ('Submitted', 'Approved', 'Rejected');

-- ---------- tables ----------
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '',
  phone text,
  role user_role not null default 'user',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table pets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  species text not null check (species in ('Dog', 'Cat')),
  age_years numeric(4,1),
  sex text check (sex in ('Male', 'Female')),
  size text check (size in ('Small', 'Medium', 'Large')),
  temperament text,
  energy int not null default 2 check (energy between 1 and 3),   -- 1 calm, 3 very active
  good_with_pets boolean not null default true,
  good_with_kids boolean not null default true,
  care_level int not null default 2 check (care_level between 1 and 3),
  photo_url text,
  story text,
  status pet_status not null default 'Not Yet Ready',
  source_report uuid,
  adopted_at timestamptz,
  created_at timestamptz not null default now()
);

create table pet_medical_records (
  pet_id uuid primary key references pets on delete cascade,
  vaccination text,
  notes text,
  updated_at timestamptz not null default now()
);

create table saved_pets (
  user_id uuid references profiles on delete cascade,
  pet_id uuid references pets on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, pet_id)
);

create table compatibility_tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  answers jsonb not null,
  created_at timestamptz not null default now()
);

create table adoption_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  pet_id uuid not null references pets on delete cascade,
  answers jsonb not null,
  match_score int,
  breakdown jsonb,
  status review_status not null default 'Submitted',
  admin_notes text,
  home_visit_date date,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table stray_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references profiles on delete set null,
  photo_url text,
  description text,
  animal_type text not null check (animal_type in ('Dog', 'Cat')),
  condition text not null default 'Unknown' check (condition in ('Healthy', 'Injured', 'Distressed', 'Unknown')),
  barangay text,
  address text,
  lat double precision,
  lng double precision,
  status incident_status not null default 'Reported',
  rescuer_id uuid references profiles on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table volunteer_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  answers jsonb not null,
  status review_status not null default 'Submitted',
  reject_reason text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- Donations are kept even though the adviser has not finalised them.
create table donations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles on delete set null,
  donor_name text,
  amount numeric(10,2) not null check (amount > 0),
  method text,
  note text,
  status text not null default 'Pending' check (status in ('Pending', 'Verified', 'Rejected')),
  created_at timestamptz not null default now()
);

create table audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references profiles on delete set null,
  actor_name text,
  action text not null,
  created_at timestamptz not null default now()
);

create table settings (
  key text primary key,
  value jsonb not null
);

-- ---------- helpers ----------
create or replace function current_role_name() returns user_role
language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() $$;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select role = 'admin' and active from profiles where id = auth.uid()), false) $$;

create or replace function is_rescuer() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select role = 'rescuer' and active from profiles where id = auth.uid()), false) $$;

-- new auth user -> profile row (always role 'user'; admins promote people later)
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- stop people changing their own role / active flag
create or replace function protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() is null in the SQL Editor / service role, which is allowed to change roles
  if auth.uid() is not null and not is_admin() then
    new.role := old.role;
    new.active := old.active;
  end if;
  return new;
end $$;
create trigger profiles_protect before update on profiles
  for each row execute function protect_profile_fields();

-- first rescuer to claim wins
create or replace function claim_dispatch(report uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not is_rescuer() then return false; end if;
  update stray_reports
     set rescuer_id = auth.uid(), status = 'Pending', updated_at = now()
   where id = report and status = 'Dispatched' and rescuer_id is null;
  get diagnostics n = row_count;
  return n = 1;
end $$;

-- a Rescued case adds the animal to the pets list as In Rehabilitation
create or replace function pet_from_rescued_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'Rescued' and old.status <> 'Rescued' then
    insert into pets (name, species, photo_url, status, story, source_report)
    values ('Rescued ' || lower(new.animal_type) || ' SR-' || upper(substr(new.id::text, 1, 4)), new.animal_type, new.photo_url,
            'In Rehabilitation', new.description, new.id);
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger report_rescued before update on stray_reports
  for each row execute function pet_from_rescued_report();

-- ---------- row level security ----------
alter table profiles enable row level security;
alter table pets enable row level security;
alter table pet_medical_records enable row level security;
alter table saved_pets enable row level security;
alter table compatibility_tests enable row level security;
alter table adoption_applications enable row level security;
alter table stray_reports enable row level security;
alter table volunteer_applications enable row level security;
alter table donations enable row level security;
alter table audit_log enable row level security;
alter table settings enable row level security;

create policy "profiles read own or admin" on profiles for select using (id = auth.uid() or is_admin());
create policy "profiles update own" on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles admin update" on profiles for update using (is_admin());

create policy "pets public read" on pets for select using (true);
create policy "pets admin write" on pets for all using (is_admin()) with check (is_admin());

create policy "medical admin" on pet_medical_records for all using (is_admin()) with check (is_admin());

create policy "saved own" on saved_pets for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "tests own" on compatibility_tests for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "adoptions own read" on adoption_applications for select using (user_id = auth.uid() or is_admin());
create policy "adoptions own insert" on adoption_applications for insert with check (user_id = auth.uid());
create policy "adoptions admin update" on adoption_applications for update using (is_admin());

create policy "reports insert" on stray_reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "reports read" on stray_reports for select using (
  reporter_id = auth.uid() or is_admin()
  or (is_rescuer() and status in ('Dispatched', 'Pending', 'Ongoing', 'Rescued') and (rescuer_id is null or rescuer_id = auth.uid()))
);
create policy "reports admin update" on stray_reports for update using (is_admin());
create policy "reports rescuer update" on stray_reports for update
  using (is_rescuer() and rescuer_id = auth.uid()) with check (rescuer_id = auth.uid());

create policy "volunteer own read" on volunteer_applications for select using (user_id = auth.uid() or is_admin());
create policy "volunteer own insert" on volunteer_applications for insert with check (user_id = auth.uid());
create policy "volunteer admin update" on volunteer_applications for update using (is_admin());

create policy "donations insert" on donations for insert with check (user_id is null or user_id = auth.uid());
create policy "donations read" on donations for select using (user_id = auth.uid() or is_admin());
create policy "donations admin update" on donations for update using (is_admin());

create policy "audit admin read" on audit_log for select using (is_admin());
create policy "audit insert" on audit_log for insert to authenticated with check (is_admin() and actor_id = auth.uid());

create policy "settings read" on settings for select using (true);
create policy "settings admin write" on settings for all using (is_admin()) with check (is_admin());

-- ---------- storage for report and pet photos ----------
insert into storage.buckets (id, name, public) values ('photos', 'photos', true) on conflict do nothing;
create policy "photos public read" on storage.objects for select using (bucket_id = 'photos');
create policy "photos upload" on storage.objects for insert to authenticated with check (bucket_id = 'photos');

-- ---------- seed data ----------
insert into settings (key, value) values
  ('matching_weights', '{"activity": 20, "living": 15, "experience": 15, "kids": 15, "pets": 15, "time": 10, "care": 10}'),
  ('notifications', '{"email": true}'),
  ('donations_enabled', 'true')
on conflict do nothing;

insert into pets (name, species, age_years, sex, size, temperament, energy, good_with_pets, status, story) values
  ('Luna',   'Cat', 1, 'Female', 'Small',  'Curious, playful, quiet', 1, true,  'Ready for Adoption', 'Found near a market as a kitten and raised at the shelter.'),
  ('Milo',   'Dog', 2, 'Male',   'Medium', 'Friendly and energetic',  3, true,  'Ready for Adoption', 'Surrendered by a family that moved away.'),
  ('Buddy',  'Dog', 4, 'Male',   'Large',  'Calm and loyal',          2, false, 'Ready for Adoption', 'A gentle giant who loves walks.'),
  ('Coco',   'Cat', 3, 'Female', 'Small',  'Affectionate, quiet',     1, true,  'In Rehabilitation', 'Recovering from a leg injury.'),
  ('Pepper', 'Dog', 1, 'Female', 'Medium', 'Bright, energetic',       3, true,  'Not Yet Ready', 'Awaiting a vet check.'),
  ('Sunny',  'Cat', 2, 'Male',   'Small',  'Sweet, cuddle buddy',     1, true,  'Adopted', 'Now living happily with his new family.'),
  ('Kimchi', 'Dog', 3, 'Female', 'Medium', 'Gentle',                  2, true,  'Adopted', 'Rescued after a report from a neighbour.'),
  ('Choychoy','Dog', 5, 'Male',  'Small',  'Loyal',                   2, true,  'Adopted', 'Reported to us by his owner and later rehomed.'),
  ('Pino',   'Dog', 2, 'Male',   'Medium', 'Brave',                   2, true,  'Adopted', 'A hit and run survivor who made a full recovery.');

insert into pet_medical_records (pet_id, vaccination, notes)
select id, 'Anti-rabies', 'No open treatment.' from pets where status = 'Ready for Adoption';

-- To make yourself an admin: sign up in the app, then run
--   update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
