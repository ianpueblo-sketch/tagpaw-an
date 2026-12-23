import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { BARANGAYS, CONDITIONS, findAddress, uploadPhoto } from '../lib';
import { Modal, Field, Group, Chips, Err } from './ui';
import { PointPicker } from './MapView';

export default function ReportModal({ onClose, onDone }) {
  const { profile } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ animal_type: '', condition: '', barangay: '', address: '', description: '' });
  const [point, setPoint] = useState(null);
  const [center, setCenter] = useState(null);
  const [places, setPlaces] = useState([]);
  const [mapNote, setMapNote] = useState('');
  const [finding, setFinding] = useState(false);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);
  const [tried, setTried] = useState(false);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));

  if (!profile) return (
    <Modal onClose={onClose}>
      <h2>Report a stray</h2><p>Please sign in so the shelter can follow up on your report.</p>
      <div className="row"><button className="btn primary" onClick={() => nav('/signin')}>Sign in</button><button className="btn" onClick={onClose}>Close</button></div>
    </Modal>
  );

  const locate = () => {
    if (!navigator.geolocation) return setMapNote('This device cannot share its location. Tap the map instead.');
    navigator.geolocation.getCurrentPosition((p) => { setPoint({ lat: p.coords.latitude, lng: p.coords.longitude }); setPlaces([]); setMapNote('Pin placed at your location. Drag it if the animal is somewhere else.'); }, () => setMapNote('Could not get your location. Tap the map instead.'));
  };
  async function find() {
    if (!f.address.trim()) return setMapNote('Type the address or landmark first.');
    setFinding(true); setMapNote(''); setPlaces([]);
    try {
      const { exact, places: got } = await findAddress(f.address.trim(), f.barangay);
      if (exact) { setPoint(got[0]); setPlaces(got.length > 1 ? got : []); setMapNote('Pin placed. Check that it is right, and drag it if needed.'); }
      else if (got.length) { setCenter(got[0]); setMapNote(`That address is not on the map. We moved to Barangay ${f.barangay}, so tap the exact spot.`); }
      else setMapNote('That address is not on the map. Tap the exact spot instead.');
    } catch { setMapNote('The map search is not available right now. Tap the map to place the pin.'); }
    setFinding(false);
  }

  const missing = [!f.animal_type && 'animal', !f.condition && 'condition', !f.barangay && 'barangay', !f.address.trim() && 'address', !point && 'map pin', !f.description.trim() && 'description', !file && 'photo'].filter(Boolean);

  async function submit(e) {
    e.preventDefault(); setTried(true); setError(null);
    if (missing.length) return;
    setBusy(true);
    try {
      const photo_url = await uploadPhoto(file);
      const { error } = await supabase.from('stray_reports').insert({ ...f, address: f.address.trim(), description: f.description.trim(), photo_url, lat: point.lat, lng: point.lng, reporter_id: profile.id });
      if (error) throw error;
      setSent(true); onDone?.();
    } catch (er) { setError(er); } finally { setBusy(false); }
  }

  if (sent) return (
    <Modal onClose={onClose}><h2>Report sent</h2><p>Thank you. The shelter will review it. You can follow its status in your dashboard under My stray reports.</p><button className="btn primary" onClick={onClose}>Done</button></Modal>
  );

  return (
    <Modal onClose={onClose}>
      <h2>Report a stray</h2><p>Please answer everything, so a rescuer can find the animal.</p>
      <form className="stack" style={{ gap: 14 }} onSubmit={submit} noValidate>
        <Group label="Animal"><Chips items={['Dog', 'Cat']} value={f.animal_type} onChange={set('animal_type')} /></Group>
        <Group label="Condition"><Chips items={CONDITIONS} value={f.condition} onChange={set('condition')} /></Group>
        <Field label="Barangay"><select value={f.barangay} onChange={(e) => set('barangay')(e.target.value)}><option value="">Choose a barangay</option>{BARANGAYS.map((b) => <option key={b}>{b}</option>)}</select></Field>
        <Field label="Landmark or address"><input value={f.address} onChange={(e) => set('address')(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); find(); } }} placeholder="Street, school, market or store name" /></Field>
        <div className="row"><button type="button" className="btn sm primary" disabled={finding} onClick={find}>{finding ? 'Finding…' : 'Find on map'}</button><button type="button" className="btn sm" onClick={locate}>Use my location</button></div>
        <Group label="Pin the location"><PointPicker value={point} center={center} onChange={(p) => { setPoint(p); setPlaces([]); setMapNote('Pin placed. Drag it to adjust.'); }} /></Group>
        {mapNote && <p className="small" role="status">{mapNote}</p>}
        {places.length > 0 && <Group label="Did you mean one of these?"><div className="stack" style={{ gap: 6 }}>{places.map((p) => <button type="button" key={`${p.lat},${p.lng}`} className={`chip ${point === p ? 'on' : ''}`} style={{ textAlign: 'left' }} onClick={() => setPoint(p)}>{p.label}</button>)}</div></Group>}
        <Field label="What did you see?"><textarea value={f.description} onChange={(e) => set('description')(e.target.value)} placeholder="Size, color, injuries, and if it is still there" /></Field>
        <Field label="Photo"><input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} /></Field>
        {tried && missing.length > 0 && <div className="err" role="alert">Still needed: {missing.join(', ')}.</div>}
        <Err error={error} />
        <div className="row"><button className="btn primary" disabled={busy}>{busy ? 'Sending…' : 'Send report'}</button><button type="button" className="btn" onClick={onClose}>Cancel</button></div>
      </form>
    </Modal>
  );
}
