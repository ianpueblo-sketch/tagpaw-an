-- Photos for the sample pets, only where a pet has none yet. The files are in public/pets.
update public.pets set photo_url = 'https://ianpueblo-sketch.github.io/tagpaw-an/pets/' || lower(name) || '.webp'
 where photo_url is null and name in ('Luna','Milo','Buddy','Coco','Pepper','Sunny','Kimchi','Choychoy','Pino');
