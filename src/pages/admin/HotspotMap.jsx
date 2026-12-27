import { useCallback, useEffect, useMemo, useState } from 'react';
import { tr } from '../../i18n';
import { supabase } from '../../supabase';
import { BARANGAYS, CONDITIONS, PIN_COLORS, code, downloadCsv, fmtDate, maybeDuplicate } from '../../lib';
import { Err, Field, Pill, Thumb, Toast, statusKind } from '../../components/ui';
import { IncidentMap } from '../../components/MapView';
import IncidentModal, { REPORT_SELECT } from '../../components/IncidentModal';

const STATUSES = ['Reported', 'Verified', 'Dispatched', 'Pending', 'Ongoing', 'Rescued', 'Cancelled'];
const DAYS = [['0', 'All time'], ['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days']];
const CLEAR = { status: '', barangay: '', condition: '', animal: '', days: '0', since: 0 };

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
    new Date(r.created_at) >= f.since), [all, f]);
  const sel = (k, opts, label) => <Field label={tr(label)}><select value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}><option value="">{tr('All')}</option>{opts.map((o) => <option key={o} value={o}>{tr(o)}</option>)}</select></Field>;
  const changed = (t) => { setToast(t); setTimeout(() => setToast(''), 2600); load(); };
  return (
    <>
      <div className="hot">
        <div className="row between"><div><span className="eyebrow">{tr('Rescue hotspot map')}</span><h1>{tr('Where animals need help')}</h1><p>{tr('Select a pin or a report to see its photo and details, then dispatch a field rescuer.')}</p></div>
          <button className="btn" onClick={() => downloadCsv('stray-reports.csv', rows.map((r) => ({ code: code(r.id), animal: r.animal_type, condition: r.condition, barangay: r.barangay, address: r.address, status: r.status, possible_duplicate_of: r.duplicate_of ? code(r.duplicate_of) : '', rescuer: r.rescuer?.full_name, reported: r.created_at })))}>{tr('Export CSV')}</button></div>
        <Err error={error} />
        <section className="card hotbar" aria-label={tr('Filter')}>
          {sel('status', STATUSES, 'Status')}{sel('barangay', BARANGAYS, 'Barangay')}{sel('condition', CONDITIONS, 'Condition')}{sel('animal', ['Dog', 'Cat'], 'Animal type')}
          <Field label={tr('Date reported')}><select value={f.days} onChange={(e) => setF({ ...f, days: e.target.value, since: e.target.value === '0' ? 0 : Date.now() - Number(e.target.value) * 864e5 })}>{DAYS.map(([v, l]) => <option key={v} value={v}>{tr(l)}</option>)}</select></Field>
          <button type="button" className="linkbtn" onClick={() => setF(CLEAR)}>{tr('Clear filters')}</button>
        </section>
        <div className="hotbody">
          <IncidentMap reports={rows} onPick={setOpen} fill />
          <div className="legend">{STATUSES.map((s) => <span key={s}><i style={{ background: PIN_COLORS[s] }} />{tr(s)}</span>)}</div>
          <div className="hotlist"><div className="card">
            <div className="row between"><h2>{tr('Incident list')}</h2><span className="small muted">{tr('{a} of {b} shown', { a: rows.length, b: all.length })}</span></div>
            <div className="hotrows">{rows.map((r) => <button key={r.id} className="item" onClick={() => setOpen(r)}><Thumb pet={{ photo_url: r.photo_url, species: r.animal_type }} /><span className="grow"><span className="hottop"><b>{tr(r.animal_type)} · {r.barangay}</b><Pill kind={statusKind(r.status)}>{tr(r.status)}</Pill></span><p className="small">{code(r.id)} · {tr(r.condition)} · {fmtDate(r.created_at)}</p>{maybeDuplicate(r) && <Pill kind="warn">{tr('Possible duplicate')}</Pill>}</span></button>)}
              {!rows.length && <p>{all.length ? tr('No incident matches these filters.') : tr('No stray reports yet.')}</p>}</div>
          </div></div>
        </div>
      </div>
      {open && <IncidentModal report={open} onClose={() => setOpen(null)} onChanged={changed} />}
      <Toast text={toast} />
    </>
  );
}
