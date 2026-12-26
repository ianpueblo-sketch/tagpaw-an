import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { useT } from '../i18n';
import { QUIZ } from '../lib';
import { Err } from '../components/ui';
import { QuizLoader, preloadLoaders } from '../components/Art';

export default function Quiz() {
  const { profile } = useAuth();
  const nav = useNavigate();
  const tr = useT();
  const [params] = useSearchParams();
  const key = `tagpaw-quiz-${profile.id}`;
  const saved = (() => { try { return params.get('fresh') || params.get('edit') ? null : JSON.parse(localStorage.getItem(key)); } catch { return null; } })();
  const [a, setA] = useState(saved?.a || {});
  const [step, setStep] = useState(Math.min(saved?.step || 0, QUIZ.length - 1));
  const [resumed] = useState(!!saved && Object.keys(saved.a || {}).length > 0);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(null);
  const timer = useRef();
  useEffect(() => { preloadLoaders(); return () => clearTimeout(timer.current); }, []);
  // editing: start from the answers of the last test
  useEffect(() => {
    if (params.get('fresh')) { try { localStorage.removeItem(key); } catch {} return; }
    if (!params.get('edit')) return;
    supabase.from('compatibility_tests').select('answers').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(1).then(({ data }) => { if (data?.length) { setA(data[0].answers); setStep(0); } });
  }, []);
  // remember progress so people can leave and come back to the same question
  useEffect(() => { try { if (Object.keys(a).length) localStorage.setItem(key, JSON.stringify({ a, step })); } catch {} }, [a, step]);
  const total = QUIZ.length;
  const q = QUIZ[step];
  const last = step === total - 1;
  const answered = QUIZ.filter((x) => a[x.key]).length;
  const label = (x) => x.options.find((o) => o[0] === a[x.key])?.[1];
  async function submit() {
    const { error } = await supabase.from('compatibility_tests').insert({ user_id: profile.id, answers: a });
    if (error) return setError(error);
    try { localStorage.removeItem(key); } catch {}
    // cat people see the cat, dog people see the dog; "either" gets one of them at random
    window.scrollTo(0, 0);
    setLoading(a.species === 'Either' ? (Math.random() < 0.5 ? 'Cat' : 'Dog') : a.species);
    timer.current = setTimeout(() => nav('/results'), 2800);
  }
  if (loading) return <QuizLoader species={loading} />;
  return (
    <div className="wrap stack" style={{ paddingTop: 40 }}>
      <div><span className="eyebrow">{tr('Pet compatibility test')}</span><h1>{tr('Find the pets that fit your life.')}</h1>
        <p className="small">{tr('{n} quick questions about your home and routine. Your answers help match you with pets; the shelter makes the final decision.', { n: total })}</p>
        {resumed && <p className="small"><b>{tr('Welcome back.')}</b> {tr('We saved your answers, so you can carry on from question {n}.', { n: step + 1 })} <button type="button" className="linkbtn" onClick={() => { setA({}); setStep(0); try { localStorage.removeItem(key); } catch {} }}>{tr('Start over')}</button></p>}</div>
      <div className="quizcols">
        <div className="qcard">
          <div className="qprog">
            <div className="between row small"><b>{tr('Question {n} of {t}', { n: step + 1, t: total })}</b><b>{tr('{n}% done', { n: Math.round((answered / total) * 100) })}</b></div>
            <div className="qbar">{QUIZ.map((x, i) => <i key={x.key} className={a[x.key] ? 'done' : i === step ? 'cur' : ''} />)}</div>
          </div>
          <div className="stack" style={{ gap: 4 }}><h2 className="qtitle">{tr(q.label)}</h2><p className="small">{tr(q.hint)}</p></div>
          <div className="qopts" role="radiogroup" aria-label={tr(q.label)}>
            {q.options.map(([v, title, desc]) => (
              <button type="button" role="radio" aria-checked={a[q.key] === v} key={v} className={`qopt ${a[q.key] === v ? 'on' : ''}`} onClick={() => setA({ ...a, [q.key]: v })}>
                <span className="radio" /><span><b>{tr(title)}</b><small>{tr(desc)}</small></span>
              </button>
            ))}
          </div>
          <Err error={error} />
          <div className="qactions">
            <button type="button" className="btn" disabled={step === 0} onClick={() => setStep(step - 1)}>← {tr('Back')}</button>
            {!last && answered === total && <button type="button" className="btn" onClick={submit}>{tr('See my matches')}</button>}
            {last
              ? <button type="button" className="btn primary" disabled={answered < total} onClick={submit}>{tr('See my matches')}</button>
              : <button type="button" className="btn primary" disabled={!a[q.key]} onClick={() => setStep(step + 1)}>{tr('Next question')} →</button>}
          </div>
        </div>
        <div className="stack qside">
          <div className="qsum">
            <h3>{tr('Your answers so far')}</h3>
            {QUIZ.map((x, i) => <div className="kv" key={x.key} onClick={() => a[x.key] && setStep(i)} style={{ cursor: a[x.key] ? 'pointer' : 'default' }}><span>{tr(x.short)}</span><b>{label(x) ? tr(label(x)) : i === step ? tr('Answering now') : '–'}</b></div>)}
          </div>
          <div className="qnote"><span className="eyebrow">{tr('How matching works')}</span><p className="small">{tr(q.why || 'Your answers give each pet a match score. The score supports the decision of the shelter. It never approves an adoption by itself.')}</p></div>
        </div>
      </div>
    </div>
  );
}
