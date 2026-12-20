import { supabase } from './supabase';

export const BARANGAYS = ['Apopong', 'Baluan', 'Batomelong', 'Buayan', 'Bula', 'Calumpang', 'City Heights', 'Conel', 'Dadiangas East', 'Dadiangas North', 'Dadiangas South', 'Dadiangas West', 'Fatima', 'Katangawan', 'Labangal', 'Lagao', 'Ligaya', 'Mabuhay', 'Olympog', 'San Isidro', 'San Jose', 'Siguel', 'Sinawal', 'Tambler', 'Tinagacan', 'Upper Labay'];
export const GENSAN = [6.1164, 125.1716];
export const PET_STATUSES = ['Not Yet Ready', 'In Rehabilitation', 'Ready for Adoption', 'Adopted'];
export const CONDITIONS = ['Healthy', 'Injured', 'Distressed', 'Unknown'];
export const PIN_COLORS = { Reported: '#e0a021', Verified: '#1a6bb5', Dispatched: '#7a4fd1', Pending: '#e07a21', Ongoing: '#16a7c5', Rescued: '#2e9e5c', Cancelled: '#8a97a6' };

export const code = (id) => 'SR-' + String(id).slice(0, 4).toUpperCase();
export const fmtDate = (d) => (d ? new Date(d).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) : '');
export const initials = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join('') || '?';

export async function audit(profile, action) {
  if (!profile) return;
  await supabase.from('audit_log').insert({ actor_id: profile.id, actor_name: profile.full_name || 'Admin', action });
}

export async function uploadPhoto(file) {
  if (!file) return null;
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('photos').upload(path, file, { contentType: file.type });
  if (error) throw error;
  return supabase.storage.from('photos').getPublicUrl(path).data.publicUrl;
}

export function toCsv(rows) {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
}
export function downloadCsv(name, rows) {
  const blob = new Blob([toCsv(rows)], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------- adoption matching ----------
export const DEFAULT_WEIGHTS = { activity: 20, living: 15, experience: 15, kids: 15, pets: 15, time: 10, care: 10 };

// Seven matching criteria from the paper (Table 3.2), plus the species choice that filters the list first.
export const QUIZ = [
  { key: 'species', short: 'Looking for', label: 'What would you like to adopt?', hint: 'Choose the kind of companion you have in mind; you can pick either',
    why: 'This only filters the list. It is not part of the match score.',
    options: [['Dog', 'A dog', 'Walks, play and a loyal shadow at home'], ['Cat', 'A cat', 'Independent, cuddly and happy indoors'], ['Either', 'Either is fine', 'Show me both dogs and cats']] },
  { key: 'living', short: 'Home', label: 'Where do you live?', hint: 'Space matters most for larger and more energetic pets',
    options: [['small', 'Apartment or condo', 'Best for small pets and calm cats'], ['medium', 'House with a small yard', 'Room for most medium-sized pets'], ['large', 'House with a large yard', 'Space for big, active dogs']] },
  { key: 'activity', short: 'Activity', label: 'How active are you?', hint: 'Pick the answer that is true most days, not on your best day',
    options: [['1', 'Mostly relaxed', 'Better for calm, low-energy pets'], ['2', 'Moderately active', 'Room for walks, play and some training'], ['3', 'Very active, daily exercise', 'Good for young or high-energy pets']] },
  { key: 'experience', short: 'Pet experience', label: 'Have you cared for a pet before?', hint: 'First-time adopters are welcome; some pets just need more patience',
    options: [['none', 'Never', 'This would be my first pet'], ['some', 'A little', 'I have helped care for a family pet'], ['lots', 'Yes, for years', 'I have raised or trained pets myself']] },
  { key: 'kids', short: 'Children', label: 'Are there children in your home?', hint: 'Some pets are shy or rough-and-tumble, so this helps us choose gentle matches',
    options: [['none', 'No children', 'Adults only, or children visit rarely'], ['older', 'Older children', 'Children aged 6 and up'], ['young', 'Young children', 'Children under 6 live or visit often']] },
  { key: 'pets', short: 'Other pets', label: 'Do you have other pets at home?', hint: 'We check which pets get along with dogs and cats',
    options: [['no', 'No other pets', 'This pet would be the only one'], ['yes', 'Yes, I have pets', 'The new pet must get along with them']] },
  { key: 'time', short: 'Time alone', label: 'How long would a pet be alone on a typical day?', hint: 'Count the hours when nobody is home',
    options: [['high', 'Less than 4 hours', 'Someone is usually home'], ['mid', '4 to 8 hours', 'A normal work or school day'], ['low', 'More than 8 hours', 'The pet would spend long days alone']] },
  { key: 'care', short: 'Care budget', label: 'What can you set aside for food, grooming and vet care?', hint: 'Roughly per month; vaccines and check-ups are part of caring for a pet',
    options: [['1', 'Basic care', 'Up to about PHP 1,500 a month'], ['2', 'Steady care', 'About PHP 1,500 to 3,500 a month'], ['3', 'Extra care', 'More than PHP 3,500, for grooming or medical needs']] },
];

// Each part returns 0..1. Weights come from the settings table and are normalised.
export function scorePet(answers, pet, weights = DEFAULT_WEIGHTS) {
  const sizeIdx = { Small: 0, Medium: 1, Large: 2 }[pet.size] ?? 1;
  const livingIdx = { small: 0, medium: 1, large: 2 }[answers.living] ?? 1;
  const living = sizeIdx <= livingIdx ? 1 : sizeIdx - livingIdx === 1 ? 0.5 : 0.1;
  const activity = 1 - Math.abs((Number(answers.activity) || 2) - (pet.energy || 2)) / 2;
  const exp = { none: 0, some: 1, lots: 2 }[answers.experience] ?? 1;
  const need = pet.energy >= 3 || pet.size === 'Large' ? 2 : pet.energy === 2 ? 1 : 0;
  const experience = exp >= need ? 1 : 0.5;
  const timeIdx = { low: 0, mid: 1, high: 2 }[answers.time] ?? 1;
  const time = pet.species === 'Dog' ? [0.3, 0.7, 1][timeIdx] : [0.7, 0.9, 1][timeIdx];
  const pets = answers.pets === 'yes' ? (pet.good_with_pets ? 1 : 0.2) : 1;
  const kidsOk = pet.good_with_kids !== false;
  const kids = answers.kids === 'young' ? (kidsOk ? 1 : 0.1) : answers.kids === 'older' ? (kidsOk ? 1 : 0.6) : 1;
  const care = 1 - Math.abs((Number(answers.care) || 2) - (pet.care_level || 2)) / 2;
  const parts = { activity, living, experience, kids, pets, time, care };
  const w = { ...DEFAULT_WEIGHTS, ...weights };
  const total = Object.values(w).reduce((a, b) => a + Number(b), 0) || 1;
  const score = Math.round(100 * Object.keys(parts).reduce((s, k) => s + parts[k] * Number(w[k] ?? 0), 0) / total);
  return { score, breakdown: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, Math.round(v * 100)])) };
}


export const CRITERIA = { activity: 'Activity level', living: 'Living space', experience: 'Pet-care experience', kids: 'Children', pets: 'Other pets', time: 'Time alone', care: 'Care needs' };

// Plain-words reason for a score: the strongest matches and anything worth checking.
const GOOD = { activity: 'its energy suits how active you are', living: 'it fits the space at home', experience: 'it suits your pet experience', kids: 'it is comfortable around children', pets: 'it gets along with other pets', time: 'it copes with your routine', care: 'its care needs fit your budget' };
const WARN = { activity: 'its energy level is different from yours', living: 'it may need more space than your home has', experience: 'it may need a more experienced owner', kids: 'it may not be comfortable around young children', pets: 'it may not get along with your other pets', time: 'it may not like being alone that long', care: 'its care needs differ from your budget' };
export function explain(answers, breakdown) {
  const skip = (k) => (k === 'kids' && answers.kids === 'none') || (k === 'pets' && answers.pets === 'no');
  const keys = Object.keys(breakdown).filter((k) => !skip(k));
  const strong = keys.filter((k) => breakdown[k] >= 90).sort((a, b) => DEFAULT_WEIGHTS[b] - DEFAULT_WEIGHTS[a]).slice(0, 2);
  const weak = keys.filter((k) => breakdown[k] < 70).sort((a, b) => breakdown[a] - breakdown[b]).slice(0, 2);
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const parts = [];
  if (strong.length) parts.push(`${cap(strong.map((k) => GOOD[k]).join(' and '))}.`);
  if (weak.length) parts.push(`Worth checking: ${weak.map((k) => WARN[k]).join(' and ')}.`);
  return parts.join(' ') || 'A fair match on most points.';
}

export async function getWeights() {
  const { data } = await supabase.from('settings').select('value').eq('key', 'matching_weights').maybeSingle();
  return { ...DEFAULT_WEIGHTS, ...(data?.value || {}) };
}
