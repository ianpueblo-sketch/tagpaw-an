import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { useT } from '../i18n';
import { CRITERIA, explain, getWeights, matchPet } from '../lib';
import { Bar, PetPhoto, Pill, Thumb } from '../components/ui';

export default function Results() {
  const { profile } = useAuth();
  const tr = useT();
  const [rows, setRows] = useState(null);
  const [test, setTest] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    (async () => {
      const [{ data: t }, { data: pets }, w] = await Promise.all([
        supabase.from('compatibility_tests').select('answers').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(1),
        supabase.from('pets').select('*').eq('status', 'Ready for Adoption').is('archived_at', null),
        getWeights(),
      ]);
      if (!t?.length) return setRows([]);
      const want = t[0].answers.species;
      setRows((pets || []).filter((p) => !want || want === 'Either' || p.species === want).map((p) => { const r = matchPet(t[0].answers, p, w); return { pet: p, ...r }; }).sort((x, y) => y.score - x.score));
      setTest(t[0].answers);
    })();
  }, [profile.id]);
  if (!rows) return <div className="wrap" style={{ padding: 40 }}>{tr('Loading…')}</div>;
  if (!test) return <div className="wrap" style={{ padding: 40 }}><div className="card"><h2>{tr('No results yet')}</h2><Link className="btn primary" to="/quiz">{tr('Take the quiz')}</Link></div></div>;
  const shown = rows.filter((r) => !r.excluded), hidden = rows.filter((r) => r.excluded);
  const noPets = test.homePets === 'no';
  return (
    <div className="wrap stack" style={{ paddingTop: 40 }}>
      <span className="eyebrow">{tr('Your results')}</span><h1>{tr(shown.length ? 'Pets that match you' : 'No matches right now')}</h1>
      {!(test.homePets && test.allergy) && <div className="notice">{tr('We added 2 short questions about your home, so your matches are safe for everyone.')} <Link to="/quiz?edit=1"><b>{tr('Answer them')}</b></Link></div>}
      {test.homePets === 'unsure' && <div className="notice">{tr('Please ask if pets are allowed in your home before you apply. The shelter will ask you about it.')}</div>}
      {noPets && <div className="card"><h3>{tr('Pets are not allowed where you live')}</h3><p>{tr('We cannot match you with a pet for now, because the pet may have to be given up later. If the rule changes or you move, update your answer.')}</p><p>{tr('You can still help:')} <Link to="/volunteer"><b>{tr('Be a volunteer')}</b></Link> · <Link to="/dashboard/support"><b>{tr('Support the shelter')}</b></Link></p></div>}
      {!rows.length && <div className="card"><p>{tr('There are no pets of this kind ready for adoption right now. Please check again soon.')}</p></div>}
      <div className="grid g3 few">
        {shown.map(({ pet, score, breakdown }, i) => (
          <div className="card sm" key={pet.id}>
            <PetPhoto pet={pet} />
            <div className="row between"><h3>{pet.name}</h3><Pill kind={i === 0 ? 'green' : i < 3 ? 'blue' : 'gray'}>{tr(i === 0 ? 'Best match' : i < 3 ? 'Good match' : 'Possible match')}</Pill></div>
            <div className="kv"><span>{tr('Match')}</span><b>{score}%</b></div><Bar value={score} />
            <p className="small">{explain(test, breakdown, pet, tr)}</p>
            <button type="button" className="linkbtn" onClick={() => setOpen(open === pet.id ? null : pet.id)}>{tr(open === pet.id ? 'Hide breakdown' : 'See the breakdown')}</button>
            {open === pet.id && <div className="bdown">{Object.keys(CRITERIA).map((k) => <div className="bd" key={k}><span>{tr(CRITERIA[k])}</span><i><b style={{ width: `${breakdown[k]}%` }} /></i><em>{breakdown[k]}%</em></div>)}</div>}
            <Link className="btn sm" to={`/pets/${pet.id}`}>{tr('View profile')}</Link>
          </div>
        ))}
      </div>
      {!noPets && hidden.length > 0 && <div className="card tint"><h3>{tr('Not shown for your safety')}</h3><p className="small">{tr('These pets were left out because of your answers. They have no score.')}</p>{hidden.map(({ pet, excluded }) => <div className="qrow" key={pet.id}><Thumb pet={pet} size={44} /><div className="grow"><b>{pet.name}</b><p className="small">{tr(excluded)}</p></div><Pill kind="red">{tr('Excluded')}</Pill></div>)}</div>}
      <div className="row" style={{ gap: 10 }}><Link className="btn primary" to="/quiz?edit=1">{tr('Change my answers')}</Link><Link className="btn" to="/quiz?fresh=1">{tr('Start over')}</Link></div>
    </div>
  );
}
