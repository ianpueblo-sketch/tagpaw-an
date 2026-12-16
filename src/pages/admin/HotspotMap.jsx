import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../supabase';
import { BARANGAYS, CONDITIONS, code, downloadCsv, fmtDate } from '../../lib';
import { Field, Pill, statusKind } from '../../components/ui';
import { IncidentMap } from '../../components/MapView';

const STATUSES = ['Reported', 'Verified', 'Cancelled', 'Dispatched', 'Pending', 'Ongoing', 'Rescued'];
const DAYS = [['0', 'All time'], ['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days']];

export default function HotspotMap() {
  const [all, setAll] = useState([]);
  const [f, setF] = useState({ status: '', barangay: '', condition: '', animal: '', days: '0' });
  useEffect(() => { supabase.from('stray_reports').select('*').order('created_at', { ascending: false }).then(({ data }) => setAll(data || [])); }, []);
  const rows = useMemo(() => all.filter((r) =>
    (!f.status || r.status === f.status) && (!f.barangay || r.barangay === f.barangay) && (!f.condition || r.condition === f.condition) && (!f.animal || r.animal_type === f.animal) &&
    (f.days === '0' || new Date(r.created_at) >= new Date(Date.now() - Number(f.days) * 864e5))), [all, f]);
  const sel = (k, opts, any) => <Field label={any}><select value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}><option value="">{`All`}</option>{opts.map((o) => <option key={o}>{o}</option>)}</select></Field>;
  return (
    <>
      <div className="row between"><div><span className="eyebrow">Rescue hotspot map</span><h1>Where animals need help</h1></div>
        <button className="btn" onClick={() => downloadCsv('stray-reports.csv', rows.map((r) => ({ code: code(r.id), animal: r.animal_type, condition: r.condition, barangay: r.barangay, status: r.status, reported: r.created_at })))}>Export CSV</button></div>
      <div className="card sm"><div className="grid g3">
        {sel('status', STATUSES, 'Status')}{sel('barangay', BARANGAYS, 'Barangay')}{sel('condition', CONDITIONS, 'Condition')}{sel('animal', ['Dog', 'Cat'], 'Animal type')}
        <Field label="Date reported"><select value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })}>{DAYS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
      </div><div className="row"><button className="btn sm" onClick={() => setF({ status: '', barangay: '', condition: '', animal: '', days: '0' })}>Clear filters</button><span className="small muted">{rows.length} of {all.length} incidents shown</span></div></div>
      <div className="split">
        <IncidentMap reports={rows} />
        <div className="card"><h3>Incident list</h3>
          {rows.map((r) => <div key={r.id} className="stack" style={{ gap: 4 }}><div className="row between"><b>{r.animal_type} · {r.barangay}</b><Pill kind={statusKind(r.status)}>{r.status}</Pill></div><p className="small">{code(r.id)} · {r.condition} · {fmtDate(r.created_at)}</p><hr /></div>)}
          {!rows.length && <p>No incident matches these filters.</p>}</div>
      </div>
    </>
  );
}
