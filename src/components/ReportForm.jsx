import { useT } from '../i18n';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { BARANGAYS, CONDITIONS, findAddress } from '../lib';
import { addCode, clearDraft, keep, noSignal, readDraft, saveDraft, sendReport, shrink } from '../outbox';
import { Field, Group, Chips, Err } from './ui';
import { PointPicker } from './MapView';

const BLANK = { animal_type: '', condition: '', barangay: '', address: '', description: '' };
const phoneOk = (v) => /^(\+?639|09)\d{9}$/.test(v.replace(/[^\d+]/g, ''));

// The report form for members and for guests. What is typed stays on the device until it is sent.
export default function ReportForm({ onClose, onDone }) {
  const { profile } = useAuth();
  const tr = useT();
  const [f, setF] = useState(BLANK);
  const [guest, setGuest] = useState({ name: '', phone: '' });
  const [agree, setAgree] = useState(false);
  const [point, setPoint] = useState(null);
  const [center, setCenter] = useState(null);
  const [places, setPlaces] = useState([]);
  const [mapNote, setMapNote] = useState('');
  const [finding, setFinding] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  const [tried, setTried] = useState(false);
  const [restored, setRestored] = useState(false);
  const ready = useRef(false), ref = useRef(crypto.randomUUID());
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));

  useEffect(() => { readDraft().then((d) => {
    if (d) { setF({ ...BLANK, ...d.f }); setGuest(d.guest || { name: '', phone: '' }); setPoint(d.point || null); setPhoto(d.photo || null); setRestored(true); }
    ready.current = true;
  }); }, []);
  useEffect(() => {
    if (!ready.current || done) return undefined;
    if (!photo && !point && !Object.values(f).some(Boolean) && !guest.name && !guest.phone) return undefined;
    const t = setTimeout(() => saveDraft({ f, guest, point: point && { lat: point.lat, lng: point.lng }, photo }), 400);
    return () => clearTimeout(t);
  }, [f, guest, point, photo, done]);
  useEffect(() => { if (!photo) { setPreview(''); return undefined; } const u = URL.createObjectURL(photo); setPreview(u); return () => URL.revokeObjectURL(u); }, [photo]);

  const locate = () => {
    if (!navigator.geolocation) return setMapNote(tr('This device cannot share its location. Tap the map instead.'));
    navigator.geolocation.getCurrentPosition((p) => { setPoint({ lat: p.coords.latitude, lng: p.coords.longitude }); setPlaces([]); setMapNote(tr('Pin placed at your location. Drag it if the animal is somewhere else.')); }, () => setMapNote(tr('Could not get your location. Tap the map instead.')), { enableHighAccuracy: true, timeout: 15000 });
  };
  async function find() {
    if (!f.address.trim()) return setMapNote(tr('Type the address or landmark first.'));
    setFinding(true); setMapNote(''); setPlaces([]);
    try {
      const { exact, places: got } = await findAddress(f.address.trim(), f.barangay);
      if (exact) { setPoint(got[0]); setPlaces(got.length > 1 ? got : []); setMapNote(tr('Pin placed. Check that it is right, and drag it if needed.')); }
      else if (got.length) { setCenter(got[0]); setMapNote(tr('That address is not on the map. We moved to Barangay {name}, so tap the exact spot.', { name: f.barangay })); }
      else setMapNote(tr('That address is not on the map. Tap the exact spot instead.'));
    } catch { setMapNote(tr(navigator.onLine ? 'The map search is not available right now. Tap the map to place the pin.' : 'You are offline. Tap Use my location, or tap the map to place the pin.')); }
    setFinding(false);
  }
  async function pick(file) {
    if (!file) return;
    setError(null);
    try { setPhoto(await shrink(file)); } catch (e) { setError(new Error(tr(e.message))); }
  }
  function restart() { clearDraft(); setF(BLANK); setGuest({ name: '', phone: '' }); setPoint(null); setPhoto(null); setMapNote(''); setRestored(false); }

  const missing = [!f.animal_type && 'animal', !f.condition && 'condition', !f.barangay && 'barangay', !f.address.trim() && 'address', !point && 'map pin', !f.description.trim() && 'description', !photo && 'photo',
    !profile && guest.name.trim().length < 2 && 'your name', !profile && !phoneOk(guest.phone) && 'your mobile number', !agree && 'your agreement'].filter(Boolean);

  async function submit(e) {
    e.preventDefault(); setTried(true); setError(null);
    if (missing.length) return;
    setBusy(true);
    const item = { ref: ref.current, uid: profile?.id || null, guest: profile ? null : { name: guest.name.trim(), phone: guest.phone.trim() }, fields: { ...f, address: f.address.trim(), description: f.description.trim() }, point: { lat: point.lat, lng: point.lng }, photo, at: new Date().toISOString() };
    try {
      if (!navigator.onLine) throw new Error('Failed to fetch');
      const code = await sendReport(item);
      addCode({ code, animal: f.animal_type, barangay: f.barangay, at: item.at });
      await clearDraft(); setDone({ code }); onDone?.();
    } catch (er) {
      if (!noSignal(er)) setError(er);
      else try { await keep(item); await clearDraft(); setDone({ saved: true }); } catch { setError(new Error(tr('There is no signal, and this browser cannot save the report. Please keep this page open and try again.'))); }
    } finally { setBusy(false); }
  }

  if (done?.saved) return <><h2>{tr('Saved on this device')}</h2><p>{tr('There is no signal right now. We will send your report when you are online again. Please keep this page open, or open TagPaw-an again later on this device.')}</p><p>{tr('If the animal is badly hurt, call the shelter or a vet.')}</p><button className="btn primary" onClick={onClose}>{tr('Done')}</button></>;
  if (done) return <><h2>{tr('Report sent')}</h2><p>{tr('Thank you. The shelter will review it.')}</p>
    <div className="codebox"><span>{tr('Your tracking code')}</span><b>{done.code}</b><button type="button" className="btn sm" onClick={() => navigator.clipboard?.writeText(done.code)}>{tr('Copy')}</button></div>
    <p>{tr(profile ? 'You can also follow it in your dashboard under My stray reports.' : 'Save this code or take a screenshot. You need it to see what happens to your report.')}</p>
    <div className="row"><Link className="btn primary" to={`/track/${done.code}`} onClick={onClose}>{tr('See the status')}</Link><button className="btn" onClick={onClose}>{tr('Done')}</button></div></>;

  return (
    <>
      <h2>{tr('Report a stray')}</h2><p>{tr('Please answer everything, so a rescuer can find the animal.')}</p>
      {!profile && <div className="notice"><b>{tr('You do not need an account.')}</b> <Link to="/signin">{tr('Sign in only if you want this report in your dashboard.')}</Link></div>}
      {restored && <p className="small">{tr('We kept what you typed before.')} <button type="button" className="linkbtn" onClick={restart}>{tr('Start over')}</button></p>}
      <form className="stack" style={{ gap: 14 }} onSubmit={submit} noValidate>
        <Group label={tr('Animal')}><Chips items={['Dog', 'Cat'].map((x) => [x, tr(x)])} value={f.animal_type} onChange={set('animal_type')} /></Group>
        <Group label={tr('Condition')}><Chips items={CONDITIONS.map((x) => [x, tr(x)])} value={f.condition} onChange={set('condition')} /></Group>
        <Field label={tr('Barangay')}><select value={f.barangay} onChange={(e) => set('barangay')(e.target.value)}><option value="">{tr('Choose a barangay')}</option>{BARANGAYS.map((b) => <option key={b}>{b}</option>)}</select></Field>
        <Field label={tr('Landmark or address')}><input value={f.address} maxLength={200} onChange={(e) => set('address')(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); find(); } }} placeholder={tr('Street, school, market or store name')} /></Field>
        <div className="row"><button type="button" className="btn sm primary" disabled={finding} onClick={find}>{tr(finding ? 'Finding…' : 'Find on map')}</button><button type="button" className="btn sm" onClick={locate}>{tr('Use my location')}</button></div>
        <Group label={tr('Pin the location')}><PointPicker value={point} center={center} onChange={(p) => { setPoint(p); setPlaces([]); setMapNote(tr('Pin placed. Drag it to adjust.')); }} /></Group>
        {mapNote && <p className="small" role="status">{mapNote}</p>}
        {places.length > 0 && <Group label={tr('Did you mean one of these?')}><div className="stack" style={{ gap: 6 }}>{places.map((p) => <button type="button" key={`${p.lat},${p.lng}`} className={`chip ${point === p ? 'on' : ''}`} style={{ textAlign: 'left' }} onClick={() => setPoint(p)}>{p.label}</button>)}</div></Group>}
        <Field label={tr('What did you see?')}><textarea value={f.description} maxLength={1000} onChange={(e) => set('description')(e.target.value)} placeholder={tr('Size, color, injuries, and if it is still there')} /></Field>
        <Field label={tr('Photo')}><input type="file" accept="image/*" onChange={(e) => pick(e.target.files[0])} /></Field>
        {preview && <img className="shot" src={preview} alt={tr('The photo you chose')} />}
        {!profile && <div className="formgrid"><Field label={tr('Your name')}><input value={guest.name} maxLength={80} autoComplete="name" onChange={(e) => setGuest({ ...guest, name: e.target.value })} /></Field>
          <Field label={tr('Mobile number')}><input type="tel" value={guest.phone} maxLength={20} autoComplete="tel" placeholder="0917 000 0000" onChange={(e) => setGuest({ ...guest, phone: e.target.value })} /></Field></div>}
        <label className="check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>{tr(profile ? 'I agree that A Heart for Paws Gensan may use this report to help the animal.' : 'I agree that A Heart for Paws Gensan may use this report and my contact details to help the animal. Only shelter staff and the rescuer who takes the case can see my name and number.')}</span></label>
        {tried && missing.length > 0 && <div className="err" role="alert">{tr('Still needed: {list}.', { list: missing.map((x) => tr(x)).join(', ') })}</div>}
        <Err error={error} />
        <div className="row"><button className="btn primary" disabled={busy}>{tr(busy ? 'Sending…' : 'Send report')}</button>{onClose && <button type="button" className="btn" onClick={onClose}>{tr('Cancel')}</button>}</div>
      </form>
    </>
  );
}
