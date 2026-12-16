import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { audit, fmtDate, initials } from '../../lib';
import { Chips, Field, Pill, statusKind } from '../../components/ui';

export default function VolunteerReview() {
  const { profile } = useAuth();
  const [tab, setTab] = useState('Submitted');
  const [rows, setRows] = useState([]);
  const [sel, setSel] = useState(null);
  const [reason, setReason] = useState('');
  const load = useCallback(async () => {
    const { data } = await supabase.from('volunteer_applications').select('*, profiles(id,full_name,role)').order('created_at', { ascending: true });
    setRows(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);
  const cur = rows.find((r) => r.id === sel);
  const shown = rows.filter((r) => r.status === tab);

  async function approve() {
    await supabase.from('volunteer_applications').update({ status: 'Approved', reviewed_at: new Date().toISOString() }).eq('id', cur.id);
    await supabase.from('profiles').update({ role: 'rescuer' }).eq('id', cur.user_id); // approving creates the Field Rescuer login
    await audit(profile, `Approved volunteer application: ${cur.profiles?.full_name}`);
    setSel(null); load();
  }
  async function reject() {
    await supabase.from('volunteer_applications').update({ status: 'Rejected', reject_reason: reason, reviewed_at: new Date().toISOString() }).eq('id', cur.id);
    await audit(profile, `Rejected volunteer application: ${cur.profiles?.full_name}`);
    setReason(''); setSel(null); load();
  }
  return (
    <>
      <div><span className="eyebrow">Review volunteer application</span><h1>Volunteer review</h1><p>Approving gives the person the Field Rescuer role, so they see the rescuer dashboard next time they sign in.</p></div>
      <Chips items={['Submitted', 'Approved', 'Rejected'].map((s) => [s, `${s} ${rows.filter((r) => r.status === s).length}`])} value={tab} onChange={(v) => { setTab(v); setSel(null); }} />
      <div className="split">
        <div className="card"><h3>Queue</h3>
          {shown.map((r) => <div className={`item ${sel === r.id ? 'on' : ''}`} key={r.id} onClick={() => setSel(r.id)}><span className="avatar">{initials(r.profiles?.full_name)}</span><div className="grow"><b>{r.profiles?.full_name}</b><p className="small">{r.answers.barangay} · {fmtDate(r.created_at)}</p></div><Pill kind={statusKind(r.status)}>{r.status}</Pill></div>)}
          {!shown.length && <p>Nothing here.</p>}</div>
        {cur && (
          <div className="card"><h3>{cur.profiles?.full_name}</h3>
            {Object.entries(cur.answers).map(([k, v]) => <div className="kv" key={k}><span>{k}</span><b style={{ textAlign: 'right' }}>{String(v)}</b></div>)}
            {cur.status === 'Submitted' ? <>
              <Field label="Rejection reason (only if rejecting)"><input value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
              <div className="row"><button className="btn primary" onClick={approve}>Approve and create rescuer login</button><button className="btn danger" onClick={reject}>Reject</button></div>
            </> : <p className="small">Reviewed {fmtDate(cur.reviewed_at)}. {cur.reject_reason}</p>}
          </div>
        )}
      </div>
    </>
  );
}
