import { useState } from 'react';
import { Link } from 'react-router-dom';
import { tr } from '../../i18n';
import { supabase } from '../../supabase';
import { CARE, ENERGY, getWeights, matchPet, yesNo } from '../../lib';
import { useEffect } from 'react';
import { Err, PetPhoto, Pill, Seg, statusKind } from '../../components/ui';
import { useMine } from './data';

export default function Saved() {
  const { d, load, error, profile } = useMine('saved', 'test', 'apps');
  const [sp, setSp] = useState('All');
  const [ready, setReady] = useState(false);
  const [w, setW] = useState(null);
  useEffect(() => { getWeights().then(setW); }, []);
  const test = d?.test[0]?.answers;
  const saved = d?.saved || [];
  const shown = saved.filter((p) => (sp === 'All' || p.species === sp.slice(0, -1)) && (!ready || p.status === 'Ready for Adoption'));
  const applied = (p) => d.apps.some((a) => a.pets?.id === p.id && a.status !== 'Rejected' && !a.outcome);
  async function remove(p) { await supabase.from('saved_pets').delete().eq('user_id', profile.id).eq('pet_id', p.id); load(); }
  return (
    <div className="page">
      <div className="pagehead"><div><span className="eyebrow">{tr('A few familiar faces')}</span><h1>{tr('Saved pets')}</h1><p className="sub">{tr('Compare the pets you like, side by side, before you apply.')}</p></div><Link className="btn primary" to="/">{tr('Find more pets')}</Link></div>
      <Err error={error} />
      <div className="row"><Seg items={['All', 'Dogs', 'Cats']} value={sp} onChange={setSp} /><label className="check"><input type="checkbox" checked={ready} onChange={(e) => setReady(e.target.checked)} />{tr('Ready for adoption only')}</label></div>
      {!d ? <p>{tr('Loading…')}</p> : <div className="grid g3">{shown.map((p) => (
        <div className="petcard" key={p.id}><PetPhoto pet={p} /><div className="body">
          <div className="name"><h3>{p.name}</h3><span>{tr(p.species)}</span></div><div><Pill kind={statusKind(p.status)}>{tr(p.status)}</Pill></div>
          <p className="small">{tr('{a} yr · {b} · {c}', { a: p.age_years ?? '?', b: tr(p.sex), c: tr(p.size) })}</p>
          {test && w && <div className="kv"><span>{tr('Your match')}</span><b>{matchPet(test, p, w).excluded ? tr('Not a safe match') : `${matchPet(test, p, w).score}%`}</b></div>}
          <div className="kv"><span>{tr('Energy')}</span><b>{tr(ENERGY[p.energy]) || tr('Unknown')}</b></div><div className="kv"><span>{tr('Good with other pets')}</span><b>{tr(yesNo(p.good_with_pets))}</b></div><div className="kv"><span>{tr('Good with children')}</span><b>{tr(yesNo(p.good_with_kids))}</b></div><div className="kv"><span>{tr('Care needs')}</span><b>{tr(CARE[p.care_level]) || tr('Unknown')}</b></div>
          <div className="row" style={{ gap: 8, marginTop: 6 }}><Link className="btn sm" to={`/pets/${p.id}`}>{tr('View profile')}</Link>{applied(p) ? <Link className="btn sm" to="/dashboard/applications">{tr('Applied')}</Link> : p.status === 'Ready for Adoption' && <Link className="btn sm primary" to={`/apply/${p.id}`}>{tr('Apply')}</Link>}<button className="btn sm danger" onClick={() => remove(p)} aria-label={tr('Remove {a} from saved pets', { a: p.name })}>{tr('Remove')}</button></div>
        </div></div>))}</div>}
      {d && !shown.length && <div className="card"><h3>{saved.length ? tr('No saved pets match this filter') : tr('Nothing saved yet')}</h3><p>{tr('Tap the heart on a pet to keep it here.')}</p></div>}
      {d && !test && saved.length > 0 && <div className="notice">{tr('Take the')} <Link to="/quiz"><b>{tr('compatibility test')}</b></Link> {tr('to see how well each saved pet fits you.')}</div>}
    </div>
  );
}
