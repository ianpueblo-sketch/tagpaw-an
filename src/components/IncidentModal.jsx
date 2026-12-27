import { webLink } from '../safe';
import { useEffect, useState } from 'react';
import { tr } from '../i18n';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { audit, code, fmtDate, isDuplicate, maybeDuplicate } from '../lib';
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
  const [twin, setTwin] = useState(null);
  useEffect(() => { supabase.from('profiles').select('id,full_name').eq('role', 'rescuer').eq('active', true).order('full_name').then(({ data }) => setRescuers(data || [])); }, []);

  // the earlier report that this one looks like
  useEffect(() => { if (r.duplicate_of) supabase.from('stray_reports').select(REPORT_SELECT).eq('id', r.duplicate_of).maybeSingle().then(({ data }) => setTwin(data)); }, [r.duplicate_of]);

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
      <div className="row between"><div><span className="eyebrow">{tr('Stray report {a}', { a: code(r.id) })}</span><h2>{tr(r.animal_type)} · {r.barangay || tr('No barangay')}</h2></div><Pill kind={statusKind(r.status)}>{tr(r.status)}</Pill></div>
      {isDuplicate(r) && <div className="notice">{tr('Closed as a duplicate of {a}.', { a: code(r.duplicate_of) })}</div>}
      {maybeDuplicate(r) && (
        <div className="flags dupe" role="note"><b>{tr('⚠ This may be the same animal as {a}', { a: code(r.duplicate_of) })}</b>
          <p className="small">{tr('Same kind of animal, close in place and time. Compare the photos and details before you decide.')}</p>
          {twin && <div className="grid g2">{[['This report', r], [tr('Earlier report {a}', { a: code(twin.id) }), twin]].map(([l, x]) => <div className="card sm" key={x.id} style={{ gap: 6 }}><span className="eyebrow">{tr(l)}</span>{x.photo_url && <img className="reportph" style={{ height: 160 }} src={x.photo_url} alt="" />}<b>{tr(x.condition)} · {x.address || x.barangay}</b><p className="small">{fmtDate(x.created_at)} · {tr(x.status)}</p><p className="small">{x.description}</p></div>)}</div>}
          <div className="row"><button className="btn sm primary" disabled={busy} onClick={() => window.confirm(tr('Close {a} as a duplicate? The reporter will see that the animal was already reported.', { a: code(r.id) })) && change({ status: 'Cancelled' }, `Closed ${code(r.id)} as a duplicate of ${code(r.duplicate_of)}`)}>{tr('Same animal, close this one')}</button>
            <button className="btn sm" disabled={busy} onClick={() => change({ duplicate_of: null }, `Marked ${code(r.id)} as a different animal`)}>{tr('Different animal, keep it')}</button></div>
        </div>
      )}
      <div className="grid g2">
        {r.photo_url ? <a href={webLink(r.photo_url)} target="_blank" rel="noreferrer" title={tr('Open the full photo')}><img className="reportph" src={r.photo_url} alt={tr('Reported {a}', { a: r.animal_type.toLowerCase() })} /></a> : <div className="reportph none">{tr('No photo was sent with this report.')}</div>}
        {r.lat != null ? <IncidentMap reports={[r]} height={260} /> : <div className="reportph none">{tr('No map pin was sent with this report.')}</div>}
      </div>
      <Answers rows={[['Condition', r.condition], ['Address or landmark', r.address || 'Not given'], ['Reported by', r.reporter?.full_name || (r.contact ? `${r.contact.name} (guest)` : 'Unknown')], ...(r.contact ? [['Mobile number', r.contact.phone]] : []), ['Tracking code', r.tracking_code || 'None'], ['Reported on', fmtDate(r.created_at)], ['Field rescuer', r.rescuer?.full_name || 'Not assigned yet'], ['Last update', fmtDate(r.updated_at)]]} />
      <div className="card tint sm" style={{ gap: 4 }}><b>{tr('What the reporter saw')}</b><p>{r.description || tr('No description was given.')}</p></div>
      {canDispatch && (
        <div className="card sm">
          <h3>{tr('Dispatch a field rescuer')}</h3>
          <Field label={tr('Assign to one rescuer')}><select value={who} onChange={(e) => setWho(e.target.value)}><option value="">{tr('Choose a rescuer')}</option>{rescuers.map((x) => <option key={x.id} value={x.id}>{x.full_name || tr('No name')}</option>)}</select></Field>
          {!rescuers.length && <p className="small">{tr('No approved rescuers yet. Approve a volunteer first.')}</p>}
          <div className="row">
            <button className="btn primary" disabled={!who || busy} onClick={() => change({ status: 'Pending', rescuer_id: who }, `Dispatched ${code(r.id)} to ${name}`)}>{tr('Assign and dispatch')}</button>
            {r.status !== 'Dispatched' && <button className="btn" disabled={busy} onClick={() => change({ status: 'Dispatched', rescuer_id: null }, `Sent ${code(r.id)} to all rescuers`)}>{tr('Send to all rescuers')}</button>}
          </div>
        </div>
      )}
      <Err error={error} />
      <div className="row between">
        <button className="btn" onClick={onClose}>{tr('Close')}</button>
        {canDispatch && <button className="btn danger" disabled={busy} onClick={() => window.confirm(tr('Reject report {a}? It will be marked Cancelled.', { a: code(r.id) })) && change({ status: 'Cancelled', ...(r.duplicate_of ? { duplicate_of: null } : {}) }, `Cancelled stray report ${code(r.id)}`)}>{tr('Reject report')}</button>}
        {closed && <button className="btn" disabled={busy} onClick={() => change({ archived_at: new Date().toISOString() }, `Archived stray report ${code(r.id)}`)}>{tr('Move to archive')}</button>}
      </div>
    </Modal>
  );
}
