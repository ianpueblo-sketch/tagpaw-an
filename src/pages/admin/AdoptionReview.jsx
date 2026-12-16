import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { audit, fmtDate, initials } from '../../lib';
import { Bar, Chips, Field, Pill, statusKind } from '../../components/ui';

const LABELS = { living: 'Living space', activity: 'Activity level', experience: 'Experience', time: 'Time at home', pets: 'Other pets' };

export default function AdoptionReview() {
  const { profile } = useAuth();
  const [tab, setTab] = useState('Submitted');
  const [rows, setRows] = useState([]);
  const [sel, setSel] = useState(null);
  const [notes, setNotes] = useState('');
  const [visit, setVisit] = useState('');
  const load = useCallback(async () => {
    const { data } = await supabase.from('adoption_applications').select('*, pets(id,name), profiles(full_name)').order('created_at', { ascending: false });
    setRows(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);
  const shown = rows.filter((r) => r.status === tab);
  const cur = rows.find((r) => r.id === sel);
  useEffect(() => { setNotes(cur?.admin_notes || ''); setVisit(cur?.home_visit_date || ''); }, [sel]); // eslint-disable-line

  async function decide(status) {
    await supabase.from('adoption_applications').update({ status, admin_notes: notes, home_visit_date: visit || null, reviewed_at: new Date().toISOString() }).eq('id', cur.id);
    if (status === 'Approved') await supabase.from('pets').update({ status: 'Adopted', adopted_at: new Date().toISOString() }).eq('id', cur.pets.id);
    await audit(profile, `${status} adoption application: ${cur.profiles?.full_name} for ${cur.pets?.name}`);
    setSel(null); load();
  }
  async function schedule() {
    await supabase.from('adoption_applications').update({ home_visit_date: visit || null, admin_notes: notes }).eq('id', cur.id);
    await audit(profile, `Scheduled home visit for ${cur.profiles?.full_name} (${cur.pets?.name}) on ${visit}`);
    load();
  }
  const counts = (s) => rows.filter((r) => r.status === s).length;
  return (
    <>
      <div><span className="eyebrow">Review pet adoption application</span><h1>Adoption review</h1><p>Submitted applications are Approved or Rejected. Approving marks the pet Adopted.</p></div>
      <Chips items={['Submitted', 'Approved', 'Rejected'].map((s) => [s, `${s} ${counts(s)}`])} value={tab} onChange={(v) => { setTab(v); setSel(null); }} />
      <div className="split">
        <div className="card"><h3>Queue</h3>
          {shown.map((r) => <div className={`item ${sel === r.id ? 'on' : ''}`} key={r.id} onClick={() => setSel(r.id)}><span className="avatar">{initials(r.profiles?.full_name)}</span><div className="grow"><b>{r.profiles?.full_name}</b><p className="small">For {r.pets?.name} · {fmtDate(r.created_at)}</p></div><Pill kind={statusKind(r.status)}>{r.match_score != null ? `${r.match_score}%` : r.status}</Pill></div>)}
          {!shown.length && <p>Nothing here.</p>}</div>
        {cur && (
          <div className="card">
            <h3>{cur.profiles?.full_name} · applying for {cur.pets?.name}</h3>
            {cur.breakdown ? <><span className="eyebrow">Match score · {cur.match_score}%</span>{Object.entries(cur.breakdown).map(([k, v]) => <div key={k} className="stack" style={{ gap: 4 }}><div className="kv"><span>{LABELS[k]}</span><b>{v}%</b></div><Bar value={v} /></div>)}</> : <p>No compatibility test on file.</p>}
            <hr /><span className="eyebrow">Applicant answers</span>
            {Object.entries(cur.answers).map(([k, v]) => <div className="kv" key={k}><span>{k}</span><b style={{ textAlign: 'right' }}>{String(v)}</b></div>)}
            <hr />
            <Field label="Admin notes"><textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
            <Field label="Home visit date"><input type="date" value={visit} onChange={(e) => setVisit(e.target.value)} /></Field>
            {cur.status === 'Submitted' ? (
              <div className="row"><button className="btn primary" onClick={() => decide('Approved')}>Approve</button><button className="btn danger" onClick={() => decide('Rejected')}>Reject</button><button className="btn" disabled={!visit} onClick={schedule}>Schedule home visit</button></div>
            ) : <p className="small">Reviewed {fmtDate(cur.reviewed_at)}.</p>}
          </div>
        )}
      </div>
    </>
  );
}
