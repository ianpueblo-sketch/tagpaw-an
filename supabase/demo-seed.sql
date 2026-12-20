-- Demo pets for the defense: aspins (dogs) and puspins (cats). Run once in Supabase > SQL Editor
-- after update-quiz.sql. Photos are added later in Admin > Manage pets (upload a photo for each).
insert into public.pets (name, species, age_years, sex, size, temperament, energy, good_with_pets, good_with_kids, care_level, status, story)
select name, species, age_years, sex, size, temperament, energy, good_with_pets, good_with_kids, care_level, status::public.pet_status, story from (values
  ('Bantay',  'Dog', 2, 'Male',   'Medium', 'Aspin. Loyal, alert and quick to learn',        3, true,  true,  2, 'Ready for Adoption', 'An aspin found guarding a sari-sari store in Lagao. Loves fetch and long walks.'),
  ('Mocha',   'Dog', 1, 'Female', 'Small',  'Aspin. Playful and affectionate',               2, true,  true,  1, 'Ready for Adoption', 'A small aspin puppy surrendered with her siblings. Already knows how to sit.'),
  ('Kidlat',  'Dog', 3, 'Male',   'Medium', 'Aspin. Energetic and brave',                    3, false, true,  2, 'Ready for Adoption', 'Rescued from the highway in Calumpang. Needs an active owner and no other pets.'),
  ('Tala',    'Dog', 4, 'Female', 'Medium', 'Aspin. Calm and gentle',                        1, true,  true,  1, 'Ready for Adoption', 'A quiet aspin who has lived at the shelter for two years and loves being petted.'),
  ('Bruno',   'Dog', 5, 'Male',   'Large',  'Aspin. Protective but friendly',                2, true,  false, 3, 'Ready for Adoption', 'A big aspin with a thick coat. Best with older children and a yard.'),
  ('Mingming','Cat', 1, 'Female', 'Small',  'Puspin. Curious and playful',                   2, true,  true,  1, 'Ready for Adoption', 'A puspin kitten found in a drainage pipe in Dadiangas. Loves feather toys.'),
  ('Muning',  'Cat', 3, 'Female', 'Small',  'Puspin. Quiet lap cat',                         1, true,  true,  1, 'Ready for Adoption', 'A calm puspin who sleeps next to the volunteers and is happy in a small home.'),
  ('Tigre',   'Cat', 2, 'Male',   'Medium', 'Puspin. Independent and clever',                2, false, true,  2, 'Ready for Adoption', 'A striped puspin who prefers to be the only pet. Likes window seats.'),
  ('Oreo',    'Cat', 1, 'Male',   'Small',  'Puspin. Energetic and cuddly',                  3, true,  true,  1, 'Ready for Adoption', 'A black and white puspin with lots of energy. Needs room to climb and play.'),
  ('Lola',    'Cat', 7, 'Female', 'Small',  'Puspin. Senior, gentle and affectionate',       1, true,  true,  3, 'Ready for Adoption', 'A senior puspin who needs regular vet check-ups and a quiet home.')
) as v(name, species, age_years, sex, size, temperament, energy, good_with_pets, good_with_kids, care_level, status, story)
where not exists (select 1 from public.pets p where p.name = v.name);

insert into public.pet_medical_records (pet_id, vaccination, notes)
select id, 'Anti-rabies', 'Vaccinated and dewormed. No open treatment.' from public.pets
where name in ('Bantay','Mocha','Kidlat','Tala','Bruno','Mingming','Muning','Tigre','Oreo','Lola')
  and not exists (select 1 from public.pet_medical_records m where m.pet_id = pets.id);
