import { useCallback, useEffect, useState } from 'react';
import { tr } from '../../i18n';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { appStage, audit, cap, code, fmtDate } from '../../lib';
import { Chips, Err, Pill, Thumb, Toast, statusKind } from '../../components/ui';

// One entry per kind of record: where it lives and how a row reads
const KINDS = {
  Pets: { table: 'pets', cols: '*', row: (r) => ({ name: r.name, sub: `${r.species} · ${r.age_years ?? '?'} yr · ${r.sex || 'Unknown sex'}`, status: r.status, thumb: r }) },
  'Stray reports': { table: 'stray_reports', cols: '*', row: (r) => ({ name: `${code(r.id)} · ${r.animal_type}`, sub: `${r.barangay} · ${r.condition} · reported ${fmtDate(r.created_at)}`, status: r.status, thumb: { photo_url: r.photo_url, species: r.animal_type } }) },
  'Adoption applications': { table: 'adoption_applications', cols: '*, pets(name,species,photo_url), profiles(full_name)', row: (r) => ({ name: `${cap(r.profiles?.full_name)} for ${r.pets?.name}`, sub: `Sent ${fmtDate(r.created_at)}`, status: appStage(r), thumb: r.pets }) },
  'Volunteer applications': { table: 'volunteer_applications', cols: '*, profiles(full_name)', row: (r) => ({ name: cap(r.profiles?.full_name), sub: `${r.answers?.roles || 'Volunteer'} · sent ${fmtDate(r.created_at)}`, status: r.status }) },
};

export default function Archive() {
  const { profile } = useAuth();
  const [kind, setKind] = useState('Pets');
  const [data, setData] = useState({});
  const [q, setQ] = useState('');
  const [error, setError] = useState(null);
  const [toast, setToast] = useState('');
  const load = useCallback(async () => {
    const res = await Promise.all(Object.values(KINDS).map((k) => supabase.from(k.table).select(k.cols).not('archived_at', 'is', null).order('archived_at', { ascending: false })));
    setError(res.find((r) => r.error)?.error || null);
    setData(Object.fromEntries(Object.keys(KINDS).map((k, i) => [k, res[i].data || []])));
  }, []);
  useEffect(() => { load(); }, [load]);
  async function restore(r) {
    const { name } = KINDS[kind].row(r);
    const { error } = await supabase.from(KINDS[kind].table).update({ archived_at: null }).eq('id', r.id);
    if (error) return setError(error);
    await audit(profile, `Restored from archive: ${name}`);
    setToast(`${name} is back`); setTimeout(() => setToast(''), 2600); load();
  }
  const rows = (data[kind] || []).map((r) => ({ r, ...KINDS[kind].row(r) })).filter((x) => `${x.name} ${x.sub}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div><span className="eyebrow">{tr('Archive')}</span><h1>{tr('Archived records')}</h1><p>{tr('Finished or old records are kept here. Nothing is deleted, and you can bring a record back any time.')}</p></div>
      <Chips items={Object.keys(KINDS).map((k) => [k, `${k} ${data[k]?.length ?? 0}`])} value={kind} onChange={setKind} />
      <Err error={error} />
      <div className="card"><input aria-label={tr('Search the archive')} placeholder={tr('Search this list')} value={q} onChange={(e) => setQ(e.target.value)} />
        <div>{rows.map(({ r, name, sub, status, thumb }) => <div className="qrow" key={r.id} style={{ flexWrap: 'wrap' }}>{thumb && <Thumb pet={thumb} />}<div className="grow"><b>{name}</b><p className="small">{tr(sub)}</p><p className="small">{tr('Archived {a}', { a: fmtDate(r.archived_at) })}</p></div><Pill kind={statusKind(status)}>{tr(status)}</Pill><button className="btn sm" onClick={() => restore(r)}>{tr('Restore')}</button></div>)}</div>
        {!rows.length && <p>{q ? tr('Nothing matches your search.') : tr('Nothing is archived here yet.')}</p>}</div>
      <Toast text={toast} />
    </>
  );
}
