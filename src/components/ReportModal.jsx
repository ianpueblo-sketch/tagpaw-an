import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { BARANGAYS, CONDITIONS, uploadPhoto } from '../lib';
import { Modal, Field, Chips, Err } from './ui';
import { PointPicker } from './MapView';

export default function ReportModal({ onClose, onDone }) {
  const { profile } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ animal_type: 'Dog', condition: 'Unknown', barangay: BARANGAYS[0], address: '', description: '' });
  const [point, setPoint] = useState(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));

  if (!profile) return (
    <Modal onClose={onClose}>
      <h2>Report a stray</h2><p>Please sign in so the shelter can follow up on your report.</p>
      <div className="row"><button className="btn primary" onClick={() => nav('/signin')}>Sign in</button><button className="btn" onClick={onClose}>Close</button></div>
    </Modal>
  );

  const locate = () => navigator.geolocation?.getCurrentPosition((p) => setPoint({ lat: p.coords.latitude, lng: p.coords.longitude }), () => setError(new Error('Could not get your location. Tap the map instead.')));

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      const photo_url = await uploadPhoto(file);
      const { error } = await supabase.from('stray_reports').insert({ ...f, photo_url, lat: point?.lat ?? null, lng: point?.lng ?? null, reporter_id: profile.id });
      if (error) throw error;
      setSent(true); onDone?.();
    } catch (er) { setError(er); } finally { setBusy(false); }
  }

  if (sent) return (
    <Modal onClose={onClose}><h2>Report sent</h2><p>Thank you. The shelter will review it. You can follow its status in your dashboard under My stray reports.</p><button className="btn primary" onClick={onClose}>Done</button></Modal>
  );

  return (
    <Modal onClose={onClose}>
      <h2>Report a stray</h2>
      <form className="stack" style={{ gap: 14 }} onSubmit={submit}>
        <Field label="Animal">{<Chips items={['Dog', 'Cat']} value={f.animal_type} onChange={set('animal_type')} />}</Field>
        <Field label="Condition"><Chips items={CONDITIONS} value={f.condition} onChange={set('condition')} /></Field>
        <Field label="Barangay"><select value={f.barangay} onChange={(e) => set('barangay')(e.target.value)}>{BARANGAYS.map((b) => <option key={b}>{b}</option>)}</select></Field>
        <Field label="Landmark or address"><input value={f.address} onChange={(e) => set('address')(e.target.value)} placeholder="Near the public market" /></Field>
        <Field label="Pin the location"><PointPicker value={point} onChange={setPoint} /></Field>
        <button type="button" className="btn sm" onClick={locate}>Use my location</button>
        <Field label="What did you see?"><textarea value={f.description} onChange={(e) => set('description')(e.target.value)} /></Field>
        <Field label="Photo"><input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} /></Field>
        <Err error={error} />
        <div className="row"><button className="btn primary" disabled={busy}>{busy ? 'Sending…' : 'Send report'}</button><button type="button" className="btn" onClick={onClose}>Cancel</button></div>
      </form>
    </Modal>
  );
}
