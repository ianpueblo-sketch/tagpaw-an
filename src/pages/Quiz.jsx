import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { QUIZ } from '../lib';
import { Chips, Err } from '../components/ui';
import { QuizLoader, preloadLoaders } from '../components/Art';

export default function Quiz() {
  const { profile } = useAuth();
  const nav = useNavigate();
  const [a, setA] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(null);
  const timer = useRef();
  useEffect(() => { preloadLoaders(); return () => clearTimeout(timer.current); }, []);
  const done = QUIZ.every((q) => a[q.key]);
  async function submit() {
    const { error } = await supabase.from('compatibility_tests').insert({ user_id: profile.id, answers: a });
    if (error) return setError(error);
    // cat people see the cat, dog people see the dog; "either" gets one of them at random
    window.scrollTo(0, 0);
    setLoading(a.species === 'Either' ? (Math.random() < 0.5 ? 'Cat' : 'Dog') : a.species);
    timer.current = setTimeout(() => nav('/results'), 2800);
  }
  if (loading) return <QuizLoader species={loading} />;
  return (
    <div className="wrap stack" style={{ paddingTop: 40, maxWidth: 680 }}>
      <span className="eyebrow">Match quiz</span><h1>Find pets that fit your life</h1>
      <p>Six quick questions. Your answers rank the animals that are ready for adoption.</p>
      {QUIZ.map((q) => <div className="card sm" key={q.key}><h3>{q.label}</h3><Chips items={q.options} value={a[q.key]} onChange={(v) => setA({ ...a, [q.key]: v })} /></div>)}
      <Err error={error} />
      <button className="btn primary" disabled={!done} onClick={submit}>See my matches</button>
    </div>
  );
}
