import { useCallback, useEffect, useState } from 'react';
import { tr } from '../../i18n';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { VOLUNTEER_LABELS, audit, cap, fmtDate, initials, isFieldRole, labelFor } from '../../lib';
import { Answers, Chips, Err, Field, Pill, statusKind } from '../../components/ui';

export default function VolunteerReview() {
  const { profile } = useAuth();
  const [tab, setTab] = useState('Submitted');
  const [rows, setRows] = useState([]);
  const [sel, setSel] = useState(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);
  const load = useCallback(async () => {
    const { data } = await supabase.from('volunteer_applications').select('*, profiles(id,full_name,role)').is('archived_at', null).order('created_at', { ascending: true });
    setRows(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);
  const cur = rows.find((r) => r.id === sel);
  const shown = rows.filter((r) => r.status === tab);

  const name = cap(cur?.profiles?.full_name);
  async function change(patch, note) {
    setError(null);
    const { error } = await supabase.from('volunteer_applications').update(patch).eq('id', cur.id);
    if (error) return setError(error);
    // field rescue volunteers get the rescuer role; shelter care volunteers and administrators keep theirs
    if (patch.status === 'Approved' && isFieldRole(cur.answers) && cur.profiles?.role === 'user') {
      const { error: e2 } = await supabase.from('profiles').update({ role: 'rescuer' }).eq('id', cur.user_id);
      if (e2) return setError(e2);
    }
    await audit(profile, note); setReason(''); setSel(null); load();
  }
  const now = () => new Date().toISOString();
  const approve = () => change({ status: 'Approved', reviewed_at: now() }, `Approved volunteer application: ${name} (${isFieldRole(cur.answers) ? 'field rescuer' : 'shelter care'})`);
  const reject = () => change({ status: 'Rejected', reject_reason: reason, reviewed_at: now() }, `Rejected volunteer application: ${name}`);
  const archive = () => change({ archived_at: now() }, `Archived volunteer application: ${name}`);
  return (
    <>
      <div><span className="eyebrow">{tr('Review volunteer application')}</span><h1>{tr('Volunteer review')}</h1><p>{tr('Field rescue volunteers get dispatches once approved. Shelter care volunteers keep a normal account, so contact them about their first day.')}</p></div>
      <Chips items={['Submitted', 'Approved', 'Rejected'].map((s) => [s, `${s} ${rows.filter((r) => r.status === s).length}`])} value={tab} onChange={(v) => { setTab(v); setSel(null); }} />
      <div className="split">
        <div className="card"><h3>{tr('Queue')}</h3>
          {shown.map((r) => <button className={`item ${sel === r.id ? 'on' : ''}`} key={r.id} onClick={() => setSel(r.id)}><span className="avatar">{initials(r.profiles?.full_name)}</span><span className="grow"><b>{cap(r.profiles?.full_name) || tr('No name')}</b><p className="small">{r.answers.roles ? `${cap(r.answers.roles)} · ` : ''}{cap(r.answers.barangay)} · {fmtDate(r.created_at)}</p></span><Pill kind={statusKind(r.status)}>{tr(r.status)}</Pill></button>)}
          {!shown.length && <p>{tr('Nothing here.')}</p>}</div>
        {cur && (
          <div className="card"><h3>{cap(cur.profiles?.full_name) || tr('No name')}</h3>
            <Answers rows={Object.entries(cur.answers).filter(([, v]) => v).map(([k, v]) => [labelFor(VOLUNTEER_LABELS, k), cap(v)])} />
            {cur.status === 'Submitted' ? <>
              <Field label={tr('Rejection reason (only if rejecting)')}><input value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
              <div className="row"><button className="btn primary" onClick={approve}>{isFieldRole(cur.answers) ? tr('Approve as field rescuer') : tr('Approve for shelter care')}</button><button className="btn danger" onClick={reject}>{tr('Reject')}</button></div>
            </> : <><p className="small">{tr('Reviewed {a}. {b}', { a: fmtDate(cur.reviewed_at), b: cap(cur.reject_reason) })}</p><button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={archive}>{tr('Move to archive')}</button></>}
            <Err error={error} />
          </div>
        )}
      </div>
    </>
  );
}
