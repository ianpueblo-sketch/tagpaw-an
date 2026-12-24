import { useT } from '../i18n';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { CARE, ENERGY, getWeights, matchPet, yesNo } from '../lib';
import { Bar, PetPhoto, Pill, statusKind } from '../components/ui';

export default function PetProfile() {
  const { id } = useParams();
  const { profile } = useAuth();
  const nav = useNavigate();
  const tr = useT();
  const [pet, setPet] = useState(null);
  const [saved, setSaved] = useState(false);
  const [match, setMatch] = useState(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('pets').select('*').eq('id', id).maybeSingle();
      setPet(data || false);
      if (profile && data) {
        const { data: s } = await supabase.from('saved_pets').select('pet_id').eq('user_id', profile.id).eq('pet_id', id);
        setSaved(!!s?.length);
        const { data: t } = await supabase.from('compatibility_tests').select('answers').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(1);
        if (t?.length) setMatch(matchPet(t[0].answers, data, await getWeights()));
      }
    })();
  }, [id, profile]);

  if (pet === false) return <div className="wrap" style={{ padding: 40 }}><div className="card"><h2>{tr('This pet is no longer listed')}</h2><Link className="btn primary" to="/">{tr('See all pets')}</Link></div></div>;
  if (!pet) return <div className="wrap" style={{ padding: 40 }}>{tr('Loading…')}</div>;
  const needLogin = (go) => (profile ? go() : nav('/signin'));
  const toggleSave = () => needLogin(async () => {
    if (saved) await supabase.from('saved_pets').delete().eq('user_id', profile.id).eq('pet_id', id);
    else await supabase.from('saved_pets').insert({ user_id: profile.id, pet_id: id });
    setSaved(!saved);
  });
  const adoptable = pet.status === 'Ready for Adoption' && !pet.archived_at;
  const isUser = !profile || profile.role !== 'admin';

  return (
    <div className="wrap" style={{ paddingTop: 32 }}>
      <Link to="/" className="small">← {tr('All pets')}</Link>
      <div className="grid g2" style={{ marginTop: 16 }}>
        <PetPhoto pet={pet} big />
        <div className="stack">
          <div className="row"><h1>{pet.name}</h1><Pill kind={statusKind(pet.status)}>{tr(pet.status)}</Pill></div>
          <p>{tr(pet.species)} · {pet.age_years ?? '?'} {tr('yr')} · {tr(pet.sex)} · {tr(pet.size)}</p>
          {pet.temperament && <div className="chips">{pet.temperament.split(/,| and /).map((t) => <Pill key={t}>{t.trim()}</Pill>)}</div>}
          {pet.story && <p>{pet.story}</p>}
          <div className="card sm">
            <div className="kv"><span>{tr('Energy')}</span><b>{tr(ENERGY[pet.energy] || 'Unknown')}</b></div>
            <div className="kv"><span>{tr('Good with other pets')}</span><b>{tr(yesNo(pet.good_with_pets))}</b></div>
            <div className="kv"><span>{tr('Good with young children')}</span><b>{tr(yesNo(pet.good_with_kids))}</b></div>
            <div className="kv"><span>{tr('Care needs')}</span><b>{tr(CARE[pet.care_level] || 'Unknown')}</b></div>
          </div>
          {match?.excluded && <div className="flags strict"><b>⚠ {tr('Not a safe match for your home')}</b><p>{match.excluded}. You can change this in the <Link to="/quiz?edit=1"><b>compatibility test</b></Link>.</p></div>}
          {match && !match.excluded && <div className="card sm"><div className="kv"><span>{tr('Your match')}</span><b>{match.score}%</b></div><Bar value={match.score} /></div>}
          {isUser && (
            <div className="row">
              {adoptable && <button className="btn primary" onClick={() => needLogin(() => nav(`/apply/${pet.id}`))}>{tr('Apply to adopt')} →</button>}
              <button className="btn" onClick={() => needLogin(() => nav('/quiz'))}>{tr('Take the compatibility test')}</button>
              <button className="btn" onClick={toggleSave}>{saved ? `♥ ${tr('Saved')}` : `♡ ${tr('Save pet')}`}</button>
            </div>
          )}
          {!profile && adoptable && <p className="small">{tr('You can browse freely. Sign in to apply, save pets or take the test.')}</p>}
        </div>
      </div>
    </div>
  );
}
