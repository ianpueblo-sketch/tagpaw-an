import { useState } from 'react';
import { Link } from 'react-router-dom';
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
      <div className="pagehead"><div><span className="eyebrow">A few familiar faces</span><h1>Saved pets</h1><p className="sub">Compare the pets you like, side by side, before you apply.</p></div><Link className="btn primary" to="/">Find more pets</Link></div>
      <Err error={error} />
      <div className="row"><Seg items={['All', 'Dogs', 'Cats']} value={sp} onChange={setSp} /><label className="check"><input type="checkbox" checked={ready} onChange={(e) => setReady(e.target.checked)} />Ready for adoption only</label></div>
      {!d ? <p>Loading…</p> : <div className="grid g3">{shown.map((p) => (
        <div className="petcard" key={p.id}><PetPhoto pet={p} /><div className="body">
          <div className="name"><h3>{p.name}</h3><span>{p.species}</span></div><div><Pill kind={statusKind(p.status)}>{p.status}</Pill></div>
          <p className="small">{p.age_years ?? '?'} yr · {p.sex} · {p.size}</p>
          {test && w && <div className="kv"><span>Your match</span><b>{matchPet(test, p, w).excluded ? 'Not a safe match' : `${matchPet(test, p, w).score}%`}</b></div>}
          <div className="kv"><span>Energy</span><b>{ENERGY[p.energy] || 'Unknown'}</b></div><div className="kv"><span>Good with other pets</span><b>{yesNo(p.good_with_pets)}</b></div><div className="kv"><span>Good with children</span><b>{yesNo(p.good_with_kids)}</b></div><div className="kv"><span>Care needs</span><b>{CARE[p.care_level] || 'Unknown'}</b></div>
          <div className="row" style={{ gap: 8, marginTop: 6 }}><Link className="btn sm" to={`/pets/${p.id}`}>View profile</Link>{applied(p) ? <Link className="btn sm" to="/dashboard/applications">Applied</Link> : p.status === 'Ready for Adoption' && <Link className="btn sm primary" to={`/apply/${p.id}`}>Apply</Link>}<button className="btn sm danger" onClick={() => remove(p)} aria-label={`Remove ${p.name} from saved pets`}>Remove</button></div>
        </div></div>))}</div>}
      {d && !shown.length && <div className="card"><h3>{saved.length ? 'No saved pets match this filter' : 'Nothing saved yet'}</h3><p>Tap the heart on a pet to keep it here.</p></div>}
      {d && !test && saved.length > 0 && <div className="notice">Take the <Link to="/quiz"><b>compatibility test</b></Link> to see how well each saved pet fits you.</div>}
    </div>
  );
}
