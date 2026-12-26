import { useState } from 'react';
import { tr } from '../../i18n';
import { REPORT_AT, REPORT_STEPS, code, fmtDate, reportMeans } from '../../lib';
import { Answers, Chips, Err, Modal, Pill, Thumb, statusKind } from '../../components/ui';
import { IncidentMap } from '../../components/MapView';
import ReportModal from '../../components/ReportModal';
import { useMine } from './data';

const GROUPS = { All: () => true, 'In progress': (r) => !['Rescued', 'Cancelled'].includes(r.status), Rescued: (r) => r.status === 'Rescued', Cancelled: (r) => r.status === 'Cancelled' };

export default function Reports() {
  const { d, load, error } = useMine('reports');
  const [tab, setTab] = useState('All');
  const [form, setForm] = useState(false);
  const [open, setOpen] = useState(null);
  const all = d?.reports || [];
  const shown = all.filter(GROUPS[tab]);
  return (
    <div className="page">
      <div className="pagehead"><div><span className="eyebrow">{tr('Your kindness, on record')}</span><h1>{tr('My stray reports')}</h1><p className="sub">{tr('See what happened to every animal you reported.')}</p></div><button className="btn primary" onClick={() => setForm(true)}>{tr('Report a stray')} +</button></div>
      <Err error={error} />
      <Chips items={Object.keys(GROUPS).map((g) => [g, `${g} ${all.filter(GROUPS[g]).length}`])} value={tab} onChange={setTab} />
      {!d ? <p>{tr('Loading…')}</p> : shown.map((r) => (
        <div className="card" key={r.id}>
          <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}><Thumb pet={{ photo_url: r.photo_url, species: r.animal_type }} size={84} />
            <div className="stack" style={{ gap: 6, flex: 1 }}><div className="row"><h3>{tr(r.animal_type)} · {r.barangay}</h3><Pill kind={statusKind(r.status)}>{tr(r.status)}</Pill></div><p className="small">{tr('{a} · Sent {b}', { a: code(r.id), b: fmtDate(r.created_at) })}</p><p>{tr(reportMeans(r))}</p></div></div>
          {r.status !== 'Cancelled' && <div className="steps">{REPORT_STEPS.map((l, i) => <div key={l} className={i + 1 < REPORT_AT[r.status] ? 'done' : i + 1 === REPORT_AT[r.status] ? 'now' : ''}>{tr(l)}</div>)}</div>}
          <button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setOpen(r)}>{tr('View report')}</button>
        </div>))}
      {d && !shown.length && <div className="card"><h3>{all.length ? tr('Nothing in this group') : tr('No reports yet')}</h3><p>{tr('If you see a stray that needs help, send its photo and location.')}</p></div>}
      {all.some((r) => r.lat != null) && <div className="card"><h3>{tr('Where you reported')}</h3><IncidentMap reports={all} onPick={setOpen} height={320} /></div>}
      {open && <Modal onClose={() => setOpen(null)} wide><div className="row between"><h2>{code(open.id)} · {tr(open.animal_type)}</h2><Pill kind={statusKind(open.status)}>{tr(open.status)}</Pill></div>
        <div className="grid g2">{open.photo_url ? <img className="reportph" src={open.photo_url} alt={tr('The animal you reported')} /> : <div className="reportph none">{tr('No photo')}</div>}{open.lat != null ? <IncidentMap reports={[open]} height={260} /> : <div className="reportph none">{tr('No map pin')}</div>}</div>
        <Answers rows={[['Tracking code', open.tracking_code || 'None'], ['Condition', open.condition], ['Barangay', open.barangay], ['Address or landmark', open.address || 'Not given'], ['Sent', fmtDate(open.created_at)], ['Last update', fmtDate(open.updated_at)]]} />
        <p>{open.description}</p><button className="btn" onClick={() => setOpen(null)}>{tr('Close')}</button></Modal>}
      {form && <ReportModal onClose={() => setForm(false)} onDone={load} />}
    </div>
  );
}
