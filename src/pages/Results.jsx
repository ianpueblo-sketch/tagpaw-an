import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { getWeights, scorePet } from '../lib';
import { Bar, PetPhoto, Pill } from '../components/ui';

export default function Results() {
  const { profile } = useAuth();
  const [rows, setRows] = useState(null);
  useEffect(() => {
    (async () => {
      const [{ data: t }, { data: pets }, w] = await Promise.all([
        supabase.from('compatibility_tests').select('answers').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(1),
        supabase.from('pets').select('*').eq('status', 'Ready for Adoption'),
        getWeights(),
      ]);
      if (!t?.length) return setRows([]);
      const want = t[0].answers.species;
      setRows((pets || []).filter((p) => !want || want === 'Either' || p.species === want).map((p) => ({ pet: p, ...scorePet(t[0].answers, p, w) })).sort((x, y) => y.score - x.score));
    })();
  }, [profile.id]);
  if (!rows) return <div className="wrap" style={{ padding: 40 }}>Loading…</div>;
  if (!rows.length) return <div className="wrap" style={{ padding: 40 }}><div className="card"><h2>No results yet</h2><Link className="btn primary" to="/quiz">Take the quiz</Link></div></div>;
  return (
    <div className="wrap stack" style={{ paddingTop: 40 }}>
      <span className="eyebrow">Your results</span><h1>Pets that match you</h1>
      <div className="grid g3">
        {rows.map(({ pet, score, breakdown }, i) => (
          <div className="card sm" key={pet.id}>
            <PetPhoto pet={pet} />
            <div className="row between"><h3>{pet.name}</h3><Pill kind={i === 0 ? 'green' : i < 3 ? 'blue' : 'gray'}>{i === 0 ? 'Best match' : i < 3 ? 'Good match' : 'Possible match'}</Pill></div>
            <div className="kv"><span>Match</span><b>{score}%</b></div><Bar value={score} />
            <p className="small">Activity {breakdown.activity}% · Home {breakdown.living}% · Children {breakdown.kids}% · Care {breakdown.care}%</p>
            <Link className="btn sm" to={`/pets/${pet.id}`}>View profile</Link>
          </div>
        ))}
      </div>
      <Link className="btn" to="/quiz" style={{ alignSelf: 'flex-start' }}>Retake the quiz</Link>
    </div>
  );
}
