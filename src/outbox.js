// Stray reports kept on this device: the unfinished draft, and finished reports waiting for a signal.
import { supabase } from './supabase';

const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('tagpaw-reports', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('waiting', { keyPath: 'ref' }); r.result.createObjectStore('draft'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function run(store, mode, work) {
  const db = await open();
  try {
    return await new Promise((ok, no) => { const t = db.transaction(store, mode); const q = work(t.objectStore(store)); t.oncomplete = () => ok(q?.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); });
  } finally { db.close(); }
}
const tell = () => window.dispatchEvent(new Event('tagpaw-outbox'));
export const waiting = () => run('waiting', 'readonly', (s) => s.getAll()).catch(() => []);
export const keep = async (item) => { await run('waiting', 'readwrite', (s) => s.put(item)); tell(); };
export const drop = async (ref) => { await run('waiting', 'readwrite', (s) => s.delete(ref)).catch(() => {}); tell(); };
export const readDraft = () => run('draft', 'readonly', (s) => s.get('draft')).catch(() => null);
export const saveDraft = (d) => run('draft', 'readwrite', (s) => s.put(d, 'draft')).catch(() => {});
export const clearDraft = () => run('draft', 'readwrite', (s) => s.delete('draft')).catch(() => {});

// Codes of the reports sent from this device, so a guest does not lose them
const KEY = 'tagpaw-codes';
export const myCodes = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
export const addCode = (c) => { try { localStorage.setItem(KEY, JSON.stringify([c, ...myCodes().filter((x) => x.code !== c.code)].slice(0, 10))); } catch { /* not kept */ } };

export const noSignal = (e) => !navigator.onLine || /failed to fetch|networkerror|network request failed|load failed|fetch failed|timed? ?out/i.test(String(e?.message || e));

// Makes a phone photo small enough for weak mobile data
export async function shrink(file, max = 1600) {
  try {
    const img = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    const out = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
    if (out) return out;
  } catch { /* handled below */ }
  throw new Error('This photo could not be opened. Please choose a JPG or PNG photo.');
}

// Sends one report. The same ref can be sent twice without making a second report.
export async function sendReport({ ref, uid, guest, fields: f, point, photo }) {
  const path = `${uid ? '' : 'guest/'}${ref}.jpg`;
  const up = await supabase.storage.from('photos').upload(path, photo, { contentType: 'image/jpeg' });
  if (up.error && !/exist|duplicate/i.test(up.error.message)) throw up.error;
  const photo_url = supabase.storage.from('photos').getPublicUrl(path).data.publicUrl;
  if (!uid) {
    const { data, error } = await supabase.rpc('submit_guest_report', { ref, guest_name: guest.name, guest_phone: guest.phone, animal: f.animal_type, state: f.condition, brgy: f.barangay, addr: f.address, details: f.description, photo: photo_url, latitude: point.lat, longitude: point.lng });
    if (error) throw error;
    return data;
  }
  const { error } = await supabase.from('stray_reports').insert({ ...f, photo_url, lat: point.lat, lng: point.lng, reporter_id: uid, client_ref: ref });
  if (error && error.code !== '23505') throw error;
  const { data } = await supabase.from('stray_reports').select('tracking_code').eq('client_ref', ref).maybeSingle();
  return data?.tracking_code || '';
}
