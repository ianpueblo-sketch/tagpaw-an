import { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { audit, code, fmtDate } from '../lib';
import { Answers, Err, Field, Modal, Pill, statusKind } from './ui';
import { IncidentMap } from './MapView';

export const REPORT_SELECT = '*, contact:report_contacts(name,phone), reporter:profiles!stray_reports_reporter_id_fkey(full_name), rescuer:profiles!stray_reports_rescuer_id_fkey(full_name)';

// Everything the admin needs to review one stray report: photo, details, map and dispatch.
export default function IncidentModal({ report: r, onClose, onChanged }) {
  const { profile } = useAuth();
  const [rescuers, setRescuers] = useState([]);
  const [who, setWho] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => { supabase.from('profiles').select('id,full_name').eq('role', 'rescuer').eq('active', true).order('full_name').then(({ data }) => setRescuers(data || [])); }, []);

  async function change(patch, note) {
    setBusy(true); setError(null);
    const { error } = await supabase.from('stray_reports').update(patch).eq('id', r.id);
    if (error) { setError(error); setBusy(false); return; }
    await audit(profile, note);
    onChanged(note); onClose();
  }
  const canDispatch = ['Reported', 'Verified', 'Dispatched', 'Pending'].includes(r.status);
  const closed = ['Rescued', 'Cancelled'].includes(r.status);
  const name = rescuers.find((x) => x.id === who)?.full_name;
  return (
    <Modal onClose={onClose} wide>
      <div className="row between"><div><span className="eyebrow">Stray report {code(r.id)}</span><h2>{r.animal_type} · {r.barangay || 'No barangay'}</h2></div><Pill kind={statusKind(r.status)}>{r.status}</Pill></div>
      <div className="grid g2">
        {r.photo_url ? <a href={r.photo_url} target="_blank" rel="noreferrer" title="Open the full photo"><img className="reportph" src={r.photo_url} alt={`Reported ${r.animal_type.toLowerCase()}`} /></a> : <div className="reportph none">No photo was sent with this report.</div>}
        {r.lat != null ? <IncidentMap reports={[r]} height={260} /> : <div className="reportph none">No map pin was sent with this report.</div>}
      </div>
      <Answers rows={[['Condition', r.condition], ['Address or landmark', r.address || 'Not given'], ['Reported by', r.reporter?.full_name || (r.contact ? `${r.contact.name} (guest)` : 'Unknown')], ...(r.contact ? [['Mobile number', r.contact.phone]] : []), ['Tracking code', r.tracking_code || 'None'], ['Reported on', fmtDate(r.created_at)], ['Field rescuer', r.rescuer?.full_name || 'Not assigned yet'], ['Last update', fmtDate(r.updated_at)]]} />
      <div className="card tint sm" style={{ gap: 4 }}><b>What the reporter saw</b><p>{r.description || 'No description was given.'}</p></div>
      {canDispatch && (
        <div className="card sm">
          <h3>Dispatch a field rescuer</h3>
          <Field label="Assign to one rescuer"><select value={who} onChange={(e) => setWho(e.target.value)}><option value="">Choose a rescuer</option>{rescuers.map((x) => <option key={x.id} value={x.id}>{x.full_name || 'No name'}</option>)}</select></Field>
          {!rescuers.length && <p className="small">No approved rescuers yet. Approve a volunteer first.</p>}
          <div className="row">
            <button className="btn primary" disabled={!who || busy} onClick={() => change({ status: 'Pending', rescuer_id: who }, `Dispatched ${code(r.id)} to ${name}`)}>Assign and dispatch</button>
            {r.status !== 'Dispatched' && <button className="btn" disabled={busy} onClick={() => change({ status: 'Dispatched', rescuer_id: null }, `Sent ${code(r.id)} to all rescuers`)}>Send to all rescuers</button>}
          </div>
        </div>
      )}
      <Err error={error} />
      <div className="row between">
        <button className="btn" onClick={onClose}>Close</button>
        {canDispatch && <button className="btn danger" disabled={busy} onClick={() => window.confirm(`Reject report ${code(r.id)}? It will be marked Cancelled.`) && change({ status: 'Cancelled' }, `Cancelled stray report ${code(r.id)}`)}>Reject report</button>}
        {closed && <button className="btn" disabled={busy} onClick={() => change({ archived_at: new Date().toISOString() }, `Archived stray report ${code(r.id)}`)}>Move to archive</button>}
      </div>
    </Modal>
  );
}
