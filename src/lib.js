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
export const DEFAULT_WEIGHTS = { living: 25, activity: 25, experience: 20, time: 20, pets: 10 };

export const QUIZ = [
  { key: 'species', label: 'What would you like to adopt?', options: [['Dog', 'A dog'], ['Cat', 'A cat'], ['Either', 'Either one']] },
  { key: 'living', label: 'Where do you live?', options: [['small', 'Apartment or condo'], ['medium', 'House with a small yard'], ['large', 'House with a large yard']] },
  { key: 'activity', label: 'How active are you?', options: [['1', 'Mostly relaxed'], ['2', 'Moderately active'], ['3', 'Very active, daily exercise']] },
  { key: 'experience', label: 'Have you cared for a pet before?', options: [['none', 'Never'], ['some', 'A little'], ['lots', 'Yes, for years']] },
  { key: 'time', label: 'How many hours are you home each day?', options: [['low', 'Under 4 hours'], ['mid', '4 to 8 hours'], ['high', 'More than 8 hours']] },
  { key: 'pets', label: 'Do you have other pets at home?', options: [['no', 'No'], ['yes', 'Yes']] },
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
  const parts = { living, activity, experience, time, pets };
  const total = Object.values(weights).reduce((a, b) => a + Number(b), 0) || 1;
  const score = Math.round(100 * Object.keys(parts).reduce((s, k) => s + parts[k] * Number(weights[k] ?? 0), 0) / total);
  return { score, breakdown: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, Math.round(v * 100)])) };
}

export async function getWeights() {
  const { data } = await supabase.from('settings').select('value').eq('key', 'matching_weights').maybeSingle();
  return data?.value || DEFAULT_WEIGHTS;
}
