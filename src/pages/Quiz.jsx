import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { QUIZ } from '../lib';
import { Chips, Err } from '../components/ui';

export default function Quiz() {
  const { profile } = useAuth();
  const nav = useNavigate();
  const [a, setA] = useState({});
  const [error, setError] = useState(null);
  const done = QUIZ.every((q) => a[q.key]);
  async function submit() {
    const { error } = await supabase.from('compatibility_tests').insert({ user_id: profile.id, answers: a });
    if (error) setError(error); else nav('/results');
  }
  return (
    <div className="wrap stack" style={{ paddingTop: 40, maxWidth: 680 }}>
      <span className="eyebrow">Match quiz</span><h1>Find pets that fit your life</h1>
      <p>Five quick questions. Your answers rank the animals that are ready for adoption.</p>
      {QUIZ.map((q) => <div className="card sm" key={q.key}><h3>{q.label}</h3><Chips items={q.options} value={a[q.key]} onChange={(v) => setA({ ...a, [q.key]: v })} /></div>)}
      <Err error={error} />
      <button className="btn primary" disabled={!done} onClick={submit}>See my matches</button>
    </div>
  );
}
