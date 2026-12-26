import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../supabase';
import { BARANGAYS, CONDITIONS, PIN_COLORS, code, downloadCsv, fmtDate, maybeDuplicate } from '../../lib';
import { Err, Field, Pill, Thumb, Toast, statusKind } from '../../components/ui';
import { IncidentMap } from '../../components/MapView';
import IncidentModal, { REPORT_SELECT } from '../../components/IncidentModal';

const STATUSES = ['Reported', 'Verified', 'Dispatched', 'Pending', 'Ongoing', 'Rescued', 'Cancelled'];
const DAYS = [['0', 'All time'], ['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days']];
const CLEAR = { status: '', barangay: '', condition: '', animal: '', days: '0' };

export default function HotspotMap() {
  const [all, setAll] = useState([]);
  const [f, setF] = useState(CLEAR);
  const [open, setOpen] = useState(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState(null);
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('stray_reports').select(REPORT_SELECT).is('archived_at', null).order('created_at', { ascending: false });
    setError(error); setAll(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);
  const rows = useMemo(() => all.filter((r) =>
    (!f.status || r.status === f.status) && (!f.barangay || r.barangay === f.barangay) && (!f.condition || r.condition === f.condition) && (!f.animal || r.animal_type === f.animal) &&
    (f.days === '0' || new Date(r.created_at) >= new Date(Date.now() - Number(f.days) * 864e5))), [all, f]);
  const sel = (k, opts, label) => <Field label={label}><select value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}><option value="">All</option>{opts.map((o) => <option key={o}>{o}</option>)}</select></Field>;
  const changed = (t) => { setToast(t); setTimeout(() => setToast(''), 2600); load(); };
  return (
    <>
      <div className="row between"><div><span className="eyebrow">Rescue hotspot map</span><h1>Where animals need help</h1><p>Select a pin or a report to see its photo and details, then dispatch a field rescuer.</p></div>
        <button className="btn" onClick={() => downloadCsv('stray-reports.csv', rows.map((r) => ({ code: code(r.id), animal: r.animal_type, condition: r.condition, barangay: r.barangay, address: r.address, status: r.status, possible_duplicate_of: r.duplicate_of ? code(r.duplicate_of) : '', rescuer: r.rescuer?.full_name, reported: r.created_at })))}>Export CSV</button></div>
      <Err error={error} />
      <div className="split">
        <div className="stack" style={{ gap: 12 }}><IncidentMap reports={rows} onPick={setOpen} height={560} />
          <div className="legend">{STATUSES.map((s) => <span key={s}><i style={{ background: PIN_COLORS[s] }} />{s}</span>)}</div></div>
        <div className="stack">
          <div className="card sm"><div className="row between"><h3>Filter</h3><button className="linkbtn" onClick={() => setF(CLEAR)}>Clear filters</button></div>
            <div className="filters">
              {sel('status', STATUSES, 'Status')}{sel('barangay', BARANGAYS, 'Barangay')}{sel('condition', CONDITIONS, 'Condition')}{sel('animal', ['Dog', 'Cat'], 'Animal type')}
              <Field label="Date reported"><select value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })}>{DAYS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            </div></div>
          <div className="card"><div className="row between"><h3>Incident list</h3><span className="small muted">{rows.length} of {all.length} shown</span></div>
            <div>{rows.map((r) => <button key={r.id} className="item" onClick={() => setOpen(r)}><Thumb pet={{ photo_url: r.photo_url, species: r.animal_type }} /><span className="grow"><b>{r.animal_type} · {r.barangay}</b><p className="small">{code(r.id)} · {r.condition} · {fmtDate(r.created_at)}</p>{maybeDuplicate(r) && <Pill kind="warn">Possible duplicate</Pill>}</span><Pill kind={statusKind(r.status)}>{r.status}</Pill></button>)}</div>
            {!rows.length && <p>{all.length ? 'No incident matches these filters.' : 'No stray reports yet.'}</p>}</div>
        </div>
      </div>
      {open && <IncidentModal report={open} onClose={() => setOpen(null)} onChanged={changed} />}
      <Toast text={toast} />
    </>
  );
}
