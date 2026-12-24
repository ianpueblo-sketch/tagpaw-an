import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../supabase';
import { APPLY_LABELS, CRITERIA, appStage, cap, fmtDate, fmtDay, labelFor } from '../../lib';
import { Answers, Chips, Err, Modal, Pill, Thumb, statusKind } from '../../components/ui';
import { useMine } from './data';

const STEPS = ['Submitted', 'In review', 'Meet and greet', 'Confirmation', 'Adopted'];
export const stepOf = (a) => (a.outcome === 'Adopted' ? 6 : a.meet_greet_done_at ? 4 : a.status === 'Approved' ? 3 : 2);
export const Steps = ({ a }) => (a.status === 'Rejected' || (a.outcome && a.outcome !== 'Adopted') ? null : <div className="steps">{STEPS.map((l, i) => <div key={l} className={i + 1 < stepOf(a) ? 'done' : i + 1 === stepOf(a) ? 'now' : ''}>{l}</div>)}</div>);

export function nextStep(a) {
  const pet = a.pets?.name || 'the pet';
  if (a.outcome === 'Adopted') return [`${pet} is home with you.`, `The adoption was confirmed on ${fmtDay(a.outcome_at)}. Thank you for adopting.`];
  if (a.outcome === 'Withdrawn') return ['You withdrew this application.', `It was closed on ${fmtDay(a.outcome_at)}. You are welcome to apply again.`];
  if (a.outcome) return ['This adoption did not go ahead.', `It was closed on ${fmtDay(a.outcome_at)}. You are welcome to apply for another pet.`];
  if (a.status === 'Rejected') return ['This application was not approved.', a.admin_notes || 'Contact the shelter if you want to know more.'];
  if (a.meet_greet_done_at) return a.adopter_answer ? [`You answered: ${a.adopter_answer === 'Yes' ? `yes, you want to adopt ${pet}.` : 'no, you will not continue.'}`, 'The shelter will make the final confirmation.'] : [`Do you want to adopt ${pet}?`, 'You have met each other. Tell the shelter what you decided.'];
  if (a.status === 'Approved') return a.meet_greet_at ? [`Meet ${pet} on ${fmtDate(a.meet_greet_at)}.`, 'Go to the shelter at this time. You decide after you meet.'] : ['You are approved for a meet and greet.', 'The shelter will set a date with you.'];
  return a.home_visit_date ? [`Home visit on ${fmtDay(a.home_visit_date)}.`, 'The shelter will visit your home before it decides.'] : ['Your application is waiting for review.', 'You do not need to do anything yet. Keep your phone nearby.'];
}

function Card({ a, onAnswer, onWithdraw }) {
  const [more, setMore] = useState(false);
  const [title, text] = nextStep(a);
  const canAnswer = a.status === 'Approved' && a.meet_greet_done_at && !a.outcome;
  return (
    <div className="card">
      <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}><Thumb pet={a.pets} size={84} />
        <div className="stack" style={{ gap: 6, flex: 1 }}><div className="row"><h2>{a.pets?.name}</h2><Pill kind={statusKind(appStage(a))}>{appStage(a)}</Pill></div>
          <p className="small">{a.pets?.species} · {a.pets?.age_years ?? '?'} yr · {a.pets?.sex} · {a.pets?.size}</p><p className="small">Sent {fmtDate(a.created_at)}{a.match_score != null ? ` · ${a.match_score}% match` : ''}</p>
          {a.pets?.id && <Link className="small" to={`/pets/${a.pets.id}`}><b>View pet ↗</b></Link>}</div></div>
      <Steps a={a} />
      <div className="card tint sm" style={{ gap: 6 }}><b>{title}</b><p>{text}</p>
        {canAnswer && <div className="row" style={{ marginTop: 6 }}><button className="btn sm primary" onClick={() => onAnswer(a, 'Yes')}>Yes, I will adopt {a.pets?.name}</button><button className="btn sm" onClick={() => onAnswer(a, 'No')}>No, I will not continue</button></div>}</div>
      <div className="row" style={{ gap: 18 }}><button className="linkbtn" onClick={() => setMore(!more)} aria-expanded={more}>{more ? 'Hide details' : 'See full details'}</button>
        {!a.outcome && a.status !== 'Rejected' && <button className="linkbtn red" onClick={() => onWithdraw(a)}>Withdraw application</button>}</div>
      {more && <>
        <Answers rows={[['Home visit', a.home_visit_date ? fmtDay(a.home_visit_date) : 'Not scheduled'], ['Meet and greet', a.meet_greet_at ? fmtDate(a.meet_greet_at) : 'Not scheduled'], ['Reviewed on', a.reviewed_at ? fmtDate(a.reviewed_at) : 'Not reviewed yet'], ['Note from the shelter', a.admin_notes || 'None']]} />
        {a.breakdown && <div className="bdown"><b className="small">Match breakdown</b>{Object.keys(CRITERIA).filter((k) => a.breakdown[k] != null).map((k) => <div className="bd" key={k}><span>{CRITERIA[k]}</span><i><b style={{ width: `${a.breakdown[k]}%` }} /></i><em>{a.breakdown[k]}%</em></div>)}</div>}
        <hr /><h3>What you answered</h3><Answers rows={Object.entries(a.answers || {}).map(([k, v]) => [labelFor(APPLY_LABELS, k), cap(v)])} />
      </>}
    </div>
  );
}

const GROUPS = { All: () => true, 'In progress': (a) => !a.outcome && a.status !== 'Rejected', Adopted: (a) => a.outcome === 'Adopted', Closed: (a) => a.status === 'Rejected' || (a.outcome && a.outcome !== 'Adopted') };

export default function Applications() {
  const { d, load, error } = useMine('apps');
  const [tab, setTab] = useState('All');
  const [ask, setAsk] = useState(null);
  const [err, setErr] = useState(null);
  const [out, setOut] = useState(null);
  const [why, setWhy] = useState('');
  async function withdraw() {
    const { data, error } = await supabase.rpc('withdraw_adoption', { app: out.id, reason: why });
    if (error || !data) return setErr(error || new Error('This application can no longer be withdrawn. Refresh the page.'));
    setOut(null); load();
  }
  async function answer() {
    const { data, error } = await supabase.rpc('answer_adoption', { app: ask.a.id, answer: ask.answer });
    if (error || !data) return setErr(error || new Error('This application can no longer be answered. Refresh the page.'));
    setAsk(null); load();
  }
  const apps = d?.apps || [];
  const shown = apps.filter(GROUPS[tab]);
  return (
    <div className="page">
      <div className="pagehead"><div><span className="eyebrow">Your adoption journey</span><h1>My applications</h1><p className="sub">Follow each application from the first review to the day your pet comes home.</p></div><Link className="btn primary" to="/">Find a pet</Link></div>
      <Err error={error} />
      <Chips items={Object.keys(GROUPS).map((g) => [g, `${g} ${apps.filter(GROUPS[g]).length}`])} value={tab} onChange={setTab} />
      {!d ? <p>Loading…</p> : shown.map((a) => <Card key={a.id} a={a} onAnswer={(x, v) => { setErr(null); setAsk({ a: x, answer: v }); }} onWithdraw={(x) => { setErr(null); setWhy(''); setOut(x); }} />)}
      {d && !shown.length && <div className="card"><h3>{apps.length ? 'Nothing in this group' : 'No applications yet'}</h3><p>Pick a pet you love and tap <b>Apply to adopt</b>. Its progress will show here.</p></div>}
      {out && <Modal onClose={() => setOut(null)}><h2>Withdraw your application for {out.pets?.name}?</h2><p>The shelter will stop reviewing it. You cannot undo this, but you can apply again while {out.pets?.name} is still waiting for a home.</p><label className="f">Reason (optional)<textarea value={why} maxLength={300} onChange={(e) => setWhy(e.target.value)} /></label><Err error={err} /><div className="row"><button className="btn danger" onClick={withdraw}>Yes, withdraw</button><button className="btn" onClick={() => setOut(null)}>Keep my application</button></div></Modal>}
      {ask && <Modal onClose={() => setAsk(null)}><h2>{ask.answer === 'Yes' ? `Adopt ${ask.a.pets?.name}?` : 'Stop this adoption?'}</h2><p>{ask.answer === 'Yes' ? 'You are telling the shelter you want to take this pet home. The shelter makes the final confirmation.' : `${ask.a.pets?.name} will stay at the shelter and can meet other families.`} You can change your answer until the shelter confirms.</p><Err error={err} /><div className="row"><button className="btn primary" onClick={answer}>{ask.answer === 'Yes' ? 'Yes, I will adopt' : 'Yes, stop this adoption'}</button><button className="btn" onClick={() => setAsk(null)}>Go back</button></div></Modal>}
    </div>
  );
}
