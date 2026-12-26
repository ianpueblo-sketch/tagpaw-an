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

const SAFETY = 'This is a safety rule and not part of the match score. Pets that would not be safe in your home are left out of your matches.';
// Seven matching criteria from the paper (Table 3.2), the species choice that filters the list, and two safety rules.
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
  { key: 'homePets', short: 'Pets allowed', label: 'Are pets allowed where you live?', hint: 'Check with your landlord, condo or subdivision if you are not the owner', why: SAFETY,
    options: [['yes', 'Yes', 'The home is mine, or the owner allows pets'], ['unsure', 'Not sure yet', 'I still need to ask'], ['no', 'No', 'Pets are not allowed in this home']] },
  { key: 'allergy', short: 'Allergies', label: 'Is anyone at home allergic to dogs or cats?', hint: 'Think of everyone who lives with you', why: SAFETY,
    options: [['none', 'No allergies', 'Nobody that we know of'], ['Dog', 'Allergic to dogs', 'Dogs will not be shown'], ['Cat', 'Allergic to cats', 'Cats will not be shown'], ['both', 'Allergic to both', 'Dogs and cats will not be shown']] },
];

// The rules that come before any score (FR-10). Returns the reason a pet cannot be matched, or null.
export function exclusion(answers = {}, pet = {}) {
  if (answers.homePets === 'no') return 'Pets are not allowed where you live';
  if (answers.allergy === 'both' || (answers.allergy && answers.allergy === pet.species)) return `Someone at home is allergic to ${pet.species === 'Cat' ? 'cats' : 'dogs'}`;
  return null;
}
// Rules first, then the score. An excluded pet has a reason and no score.
export function matchPet(answers, pet, weights) {
  const reason = exclusion(answers, pet);
  return reason ? { excluded: reason, score: null, breakdown: null } : { excluded: null, ...scorePet(answers, pet, weights) };
}

// Each part returns 0..1. Weights come from the settings table and are normalised.
// A detail the shelter marked Unknown (null) counts as half, so it neither helps nor hides the pet.
export function scorePet(answers, pet, weights = DEFAULT_WEIGHTS) {
  const sizeIdx = { Small: 0, Medium: 1, Large: 2 }[pet.size] ?? 1;
  const livingIdx = { small: 0, medium: 1, large: 2 }[answers.living] ?? 1;
  const living = sizeIdx <= livingIdx ? 1 : sizeIdx - livingIdx === 1 ? 0.5 : 0.1;
  const activity = pet.energy == null ? 0.5 : 1 - Math.abs((Number(answers.activity) || 2) - pet.energy) / 2;
  const exp = { none: 0, some: 1, lots: 2 }[answers.experience] ?? 1;
  const need = pet.energy >= 3 || pet.size === 'Large' ? 2 : (pet.energy ?? 2) === 2 ? 1 : 0;
  const experience = exp >= need ? 1 : 0.5;
  const timeIdx = { low: 0, mid: 1, high: 2 }[answers.time] ?? 1;
  const time = pet.species === 'Dog' ? [0.3, 0.7, 1][timeIdx] : [0.7, 0.9, 1][timeIdx];
  const pets = answers.pets === 'yes' ? (pet.good_with_pets == null ? 0.5 : pet.good_with_pets ? 1 : 0.2) : 1;
  const kidsOk = pet.good_with_kids;
  const kids = answers.kids === 'young' ? (kidsOk == null ? 0.5 : kidsOk ? 1 : 0.1) : answers.kids === 'older' ? (kidsOk == null ? 0.8 : kidsOk ? 1 : 0.6) : 1;
  const care = pet.care_level == null ? 0.5 : 1 - Math.abs((Number(answers.care) || 2) - pet.care_level) / 2;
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
const UNKNOWN = { activity: ['energy', 'its energy level is not known yet'], kids: ['good_with_kids', 'the shelter does not know yet how it is with children'], pets: ['good_with_pets', 'the shelter does not know yet how it is with other pets'], care: ['care_level', 'its care needs are not known yet'] };
export function explain(answers, breakdown, pet = {}, tr = (s) => s) {
  const warn = (k) => (UNKNOWN[k] && pet[UNKNOWN[k][0]] === null ? UNKNOWN[k][1] : WARN[k]);
  const skip = (k) => (k === 'kids' && answers.kids === 'none') || (k === 'pets' && answers.pets === 'no');
  const keys = Object.keys(breakdown).filter((k) => !skip(k));
  const strong = keys.filter((k) => breakdown[k] >= 90).sort((a, b) => DEFAULT_WEIGHTS[b] - DEFAULT_WEIGHTS[a]).slice(0, 2);
  const weak = keys.filter((k) => breakdown[k] < 70).sort((a, b) => breakdown[a] - breakdown[b]).slice(0, 2);
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const parts = [];
  if (strong.length) parts.push(`${cap(strong.map((k) => tr(GOOD[k])).join(` ${tr('and')} `))}.`);
  if (weak.length) parts.push(`${tr('Worth checking')}: ${weak.map((k) => tr(warn(k))).join(` ${tr('and')} `)}.`);
  return parts.join(' ') || tr('A fair match on most points.');
}

export const ENERGY = { 1: 'Calm', 2: 'Moderate', 3: 'Very active' };
export const CARE = { 1: 'Basic', 2: 'Steady', 3: 'Extra' };
export const yesNo = (v) => (v == null ? 'Unknown' : v ? 'Yes' : 'No');

export async function getWeights() {
  const { data } = await supabase.from('settings').select('value').eq('key', 'matching_weights').maybeSingle();
  return { ...DEFAULT_WEIGHTS, ...(data?.value || {}) };
}

// ---------- finding an address on the map (OpenStreetMap Nominatim, no key needed) ----------
const VIEWBOX = '125.02,6.27,125.33,5.93'; // General Santos City
async function lookup(q) {
  const p = new URLSearchParams({ q, format: 'jsonv2', limit: '4', countrycodes: 'ph', viewbox: VIEWBOX, bounded: '1' });
  const r = await fetch(`https://nominatim.openstreetmap.org/search?${p}`);
  if (!r.ok) throw new Error('The map search is not available right now. Tap the map to place the pin.');
  return (await r.json()).map((x) => ({ lat: Number(x.lat), lng: Number(x.lon), label: x.display_name.split(',').slice(0, 3).join(',') }));
}
// Returns { exact, places }. exact is false when only the barangay was found.
export async function findAddress(address, barangay) {
  const city = 'General Santos City';
  let places = address ? await lookup([address, barangay, city].filter(Boolean).join(', ')) : [];
  if (!places.length && address) places = await lookup(`${address}, ${city}`);
  if (places.length) return { exact: true, places };
  return { exact: false, places: barangay ? await lookup(`${barangay}, ${city}`) : [] };
}

// ---------- form questions, shared by the form and by everyone who reads the answers ----------
export const VOLUNTEER_ROLES = {
  'Field rescue': { about: 'Go to reported strays and bring them to safety.', experience: ['No experience yet', 'I have helped strays on my own', 'I have worked with a rescue group', 'I have animal first aid or vet training'] },
  'Shelter care': { about: 'Feed, clean, walk and look after the animals at the shelter.', experience: ['No experience yet', 'I take care of my own pets', 'I have fed, bathed or groomed other animals', 'I have worked in a shelter or vet clinic'] },
};
// Only field rescue volunteers get the rescuer role and dispatches
export const isFieldRole = (answers) => !['Shelter care', 'Events'].includes(answers?.roles);
export const VOLUNTEER_LABELS = { roles: 'Role', experience: 'Experience', experienceDetails: 'More about the experience', availability: 'Availability', phone: 'Phone', barangay: 'Barangay', transport: 'Transport', reason: 'Reason for volunteering' };

export const APPLY_SECTIONS = [
  { title: 'About you', fields: [
    { k: 'fullName', label: 'Full name' }, { k: 'age', label: 'Age', type: 'number' },
    { k: 'phone', label: 'Phone', type: 'tel', ph: '0917 000 0000' }, { k: 'email', label: 'Email address', type: 'email' },
    { k: 'occupation', label: 'Occupation', ph: 'Teacher, student, business owner' },
    { k: 'social', label: 'Facebook or other social account', optional: true },
  ] },
  { title: 'Your home', fields: [
    { k: 'address', label: 'Home address', wide: true },
    { k: 'housing', label: 'Home type', items: ['House', 'Apartment', 'Condo'] },
    { k: 'ownership', label: 'Ownership', items: ['I own', 'I rent', 'I live with family'] },
    { k: 'petsAllowed', label: 'Are pets allowed where you live?', items: ['Yes', 'No', 'Not sure'] },
    { k: 'yard', label: 'Do you have a fenced yard or safe outdoor space?', items: ['Yes', 'No'] },
    { k: 'sleeps', label: 'Where will the pet sleep?', items: ['Inside the house', 'Garage or porch', 'Outside'] },
  ] },
  { title: 'People and pets at home', fields: [
    { k: 'adults', label: 'Number of adults', type: 'number' }, { k: 'children', label: 'Number of children', type: 'number' },
    { k: 'householdAgrees', label: 'Does everyone at home agree to adopt?', items: ['Yes', 'Not yet'] },
    { k: 'allergies', label: 'Is anyone at home allergic to animals?', items: ['No', 'Yes', 'Not sure'] },
    { k: 'otherPets', label: 'Other pets at home', items: ['None', 'Dog', 'Cat', 'Both'] },
    { k: 'otherPetsHealth', label: 'Are your other pets vaccinated?', items: ['Yes', 'Some of them', 'No'], when: (f) => f.otherPets && f.otherPets !== 'None' },
  ] },
  { title: 'Caring for the pet', fields: [
    { k: 'caretaker', label: 'Who will take care of the pet most of the time?' },
    { k: 'hoursAlone', label: 'Hours the pet will be alone each day', items: ['Less than 4', '4 to 8', 'More than 8'] },
    { k: 'budget', label: 'Monthly budget for food and vet care', items: ['Up to ₱1,500', '₱1,500 to ₱3,500', 'More than ₱3,500'] },
    { k: 'experience', label: 'Have you cared for a pet before?', items: ['Never', 'A little', 'Yes, for years'] },
    { k: 'vet', label: 'Vet clinic you use or plan to use', optional: true },
    { k: 'movingPlan', label: 'What happens to the pet if you move or can no longer keep it?', type: 'textarea', wide: true },
    { k: 'reason', label: 'Why do you want to adopt this pet?', type: 'textarea', wide: true },
  ] },
  { title: 'Emergency contact', fields: [
    { k: 'emergencyName', label: 'Name' }, { k: 'emergencyPhone', label: 'Phone', type: 'tel' },
  ] },
];
export const APPLY_LABELS = Object.fromEntries(APPLY_SECTIONS.flatMap((s) => s.fields.map((x) => [x.k, s.title === 'Emergency contact' ? `Emergency contact ${x.label.toLowerCase()}` : x.label])));

export const cap = (v) => { const t = String(v ?? '').trim(); if (/@|^https?:/.test(t)) return t; return t.charAt(0).toUpperCase() + t.slice(1); };
// "homeType" -> "Home type", for any answer that has no label of its own
export const labelFor = (labels, k) => labels[k] || cap(k.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').toLowerCase());

// ---------- where an adoption application stands ----------
export const appStage = (a) => (a.outcome ? a.outcome : a.status !== 'Approved' ? a.status : a.meet_greet_done_at ? 'Waiting for confirmation' : a.meet_greet_at ? 'Meet and greet set' : 'Approved');
export const fmtDay = (d) => (d ? new Date(d).toLocaleDateString('en-PH', { dateStyle: 'medium' }) : '');

// Things in an application the shelter must not miss. 'strict' ones are the paper's exclusion rules:
// pets not allowed at home, or an allergy at home. The administrator still makes the decision.
export function applicationFlags(a = {}, pet = {}) {
  const f = [], add = (strict, text) => f.push({ strict, text });
  const name = pet?.name || 'This pet';
  if (a.petsAllowed === 'No') add(true, 'Pets are not allowed at home');
  if (a.petsAllowed === 'Not sure') add(false, 'Not sure if pets are allowed at home');
  if (a.allergies === 'Yes') add(true, 'Someone at home is allergic to animals');
  if (a.allergies === 'Not sure') add(false, 'Not sure if someone at home is allergic');
  if (a.householdAgrees === 'Not yet') add(false, 'Not everyone at home agrees yet');
  if (a.otherPets && a.otherPets !== 'None' && pet?.good_with_pets === false) add(false, `Has other pets, and ${name} is not good with other pets`);
  if (Number(a.children) > 0 && pet?.good_with_kids === false) add(false, `Has children, and ${name} is not good with young children`);
  return f.sort((x, y) => y.strict - x.strict);
}

// ---------- what a stray report's status means ----------
export const REPORT_STEPS = ['Reported', 'Dispatched', 'Rescuer on the case', 'Rescued'];
export const REPORT_AT = { Reported: 1, Verified: 1, Dispatched: 2, Pending: 3, Ongoing: 3, Rescued: 5 };
export const REPORT_MEANS = { Reported: 'The shelter has not reviewed this yet.', Verified: 'The shelter checked your report and is planning a rescue.', Dispatched: 'The shelter sent this to its rescuers. One of them will take it.', Pending: 'A rescuer has this case and will head out soon.', Ongoing: 'A rescuer is working on this now.', Rescued: 'The animal is safe and in the care of the shelter. Thank you.', Cancelled: 'The shelter closed this report without a rescue.' };
export const DUPLICATE_MEANS = 'Someone already reported this animal. The shelter is handling the earlier report. Thank you.';
export const isDuplicate = (r) => r.status === 'Cancelled' && Boolean(r.duplicate_of);
export const reportMeans = (r) => (isDuplicate(r) || r.duplicate ? DUPLICATE_MEANS : REPORT_MEANS[r.status]);
// Still waiting for the administrator to compare it with the earlier report
export const maybeDuplicate = (r) => Boolean(r.duplicate_of) && ['Reported', 'Verified'].includes(r.status);
