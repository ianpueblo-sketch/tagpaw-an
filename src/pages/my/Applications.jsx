import { useState } from 'react';
import { Link } from 'react-router-dom';
import { tr } from '../../i18n';
import { supabase } from '../../supabase';
import { APPLY_LABELS, CRITERIA, appStage, cap, fmtDate, fmtDay, labelFor } from '../../lib';
import { Answers, Chips, Err, Modal, Pill, Thumb, statusKind } from '../../components/ui';
import { useMine } from './data';

const STEPS = ['Submitted', 'In review', 'Meet and greet', 'Confirmation', 'Adopted'];
export const stepOf = (a) => (a.outcome === 'Adopted' ? 6 : a.meet_greet_done_at ? 4 : a.status === 'Approved' ? 3 : 2);
export const Steps = ({ a }) => (a.status === 'Rejected' || (a.outcome && a.outcome !== 'Adopted') ? null : <div className="steps">{STEPS.map((l, i) => <div key={l} className={i + 1 < stepOf(a) ? 'done' : i + 1 === stepOf(a) ? 'now' : ''}>{tr(l)}</div>)}</div>);

export function nextStep(a) {
  const pet = a.pets?.name || 'the pet';
  if (a.outcome === 'Adopted') return [tr('{a} is home with you.', { a: pet }), tr('The adoption was confirmed on {a}. Thank you for adopting.', { a: fmtDay(a.outcome_at) })];
  if (a.outcome === 'Withdrawn') return [tr('You withdrew this application.'), tr('It was closed on {a}. You are welcome to apply again.', { a: fmtDay(a.outcome_at) })];
  if (a.outcome) return [tr('This adoption did not go ahead.'), tr('It was closed on {a}. You are welcome to apply for another pet.', { a: fmtDay(a.outcome_at) })];
  if (a.status === 'Rejected') return [tr('This application was not approved.'), a.admin_notes || tr('Contact the shelter if you want to know more.')];
  if (a.meet_greet_done_at) return a.adopter_answer ? [tr('You answered: {a}', { a: a.adopter_answer === 'Yes' ? tr('yes, you want to adopt {a}.', { a: pet }) : tr('no, you will not continue.') }), tr('The shelter will make the final confirmation.')] : [tr('Do you want to adopt {a}?', { a: pet }), tr('You have met each other. Tell the shelter what you decided.')];
  if (a.status === 'Approved') return a.meet_greet_at ? [tr('Meet {a} on {b}.', { a: pet, b: fmtDate(a.meet_greet_at) }), tr('Go to the shelter at this time. You decide after you meet.')] : [tr('You are approved for a meet and greet.'), tr('The shelter will set a date with you.')];
  return a.home_visit_date ? [tr('Home visit on {a}.', { a: fmtDay(a.home_visit_date) }), tr('The shelter will visit your home before it decides.')] : [tr('Your application is waiting for review.'), tr('You do not need to do anything yet. Keep your phone nearby.')];
}

function Card({ a, onAnswer, onWithdraw }) {
  const [more, setMore] = useState(false);
  const [title, text] = nextStep(a);
  const canAnswer = a.status === 'Approved' && a.meet_greet_done_at && !a.outcome;
  return (
    <div className="card">
      <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}><Thumb pet={a.pets} size={84} />
        <div className="stack" style={{ gap: 6, flex: 1 }}><div className="row"><h2>{a.pets?.name}</h2><Pill kind={statusKind(appStage(a))}>{tr(appStage(a))}</Pill></div>
          <p className="small">{tr('{a} · {b} yr · {c} · {d}', { a: tr(a.pets?.species), b: a.pets?.age_years ?? '?', c: tr(a.pets?.sex), d: tr(a.pets?.size) })}</p><p className="small">{tr('Sent {a}{b}', { a: fmtDate(a.created_at), b: a.match_score != null ? tr(' · {a}% match', { a: a.match_score }) : '' })}</p>
          {a.pets?.id && <Link className="small" to={`/pets/${a.pets.id}`}><b>{tr('View pet')} ↗</b></Link>}</div></div>
      <Steps a={a} />
      <div className="card tint sm" style={{ gap: 6 }}><b>{tr(title)}</b><p>{tr(text)}</p>
        {canAnswer && <div className="row" style={{ marginTop: 6 }}><button className="btn sm primary" onClick={() => onAnswer(a, 'Yes')}>{tr('Yes, I will adopt {a}', { a: a.pets?.name })}</button><button className="btn sm" onClick={() => onAnswer(a, 'No')}>{tr('No, I will not continue')}</button></div>}</div>
      <div className="row" style={{ gap: 18 }}><button className="linkbtn" onClick={() => setMore(!more)} aria-expanded={more}>{more ? tr('Hide details') : tr('See full details')}</button>
        {!a.outcome && a.status !== 'Rejected' && <button className="linkbtn red" onClick={() => onWithdraw(a)}>{tr('Withdraw application')}</button>}</div>
      {more && <>
        <Answers rows={[['Home visit', a.home_visit_date ? fmtDay(a.home_visit_date) : 'Not scheduled'], ['Meet and greet', a.meet_greet_at ? fmtDate(a.meet_greet_at) : 'Not scheduled'], ['Reviewed on', a.reviewed_at ? fmtDate(a.reviewed_at) : 'Not reviewed yet'], ['Note from the shelter', a.admin_notes || 'None']]} />
        {a.breakdown && <div className="bdown"><b className="small">{tr('Match breakdown')}</b>{Object.keys(CRITERIA).filter((k) => a.breakdown[k] != null).map((k) => <div className="bd" key={k}><span>{tr(CRITERIA[k])}</span><i><b style={{ width: `${a.breakdown[k]}%` }} /></i><em>{a.breakdown[k]}%</em></div>)}</div>}
        <hr /><h3>{tr('What you answered')}</h3><Answers rows={Object.entries(a.answers || {}).map(([k, v]) => [labelFor(APPLY_LABELS, k), cap(v)])} />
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
      <div className="pagehead"><div><span className="eyebrow">{tr('Your adoption journey')}</span><h1>{tr('My applications')}</h1><p className="sub">{tr('Follow each application from the first review to the day your pet comes home.')}</p></div><Link className="btn primary" to="/">{tr('Find a pet')}</Link></div>
      <Err error={error} />
      <Chips items={Object.keys(GROUPS).map((g) => [g, `${g} ${apps.filter(GROUPS[g]).length}`])} value={tab} onChange={setTab} />
      {!d ? <p>{tr('Loading…')}</p> : shown.map((a) => <Card key={a.id} a={a} onAnswer={(x, v) => { setErr(null); setAsk({ a: x, answer: v }); }} onWithdraw={(x) => { setErr(null); setWhy(''); setOut(x); }} />)}
      {d && !shown.length && <div className="card"><h3>{apps.length ? tr('Nothing in this group') : tr('No applications yet')}</h3><p>{tr('Pick a pet you love and tap')} <b>{tr('Apply to adopt')}</b>{tr('. Its progress will show here.')}</p></div>}
      {out && <Modal onClose={() => setOut(null)}><h2>{tr('Withdraw your application for {a}?', { a: out.pets?.name })}</h2><p>{tr('The shelter will stop reviewing it. You cannot undo this, but you can apply again while {a} is still waiting for a home.', { a: out.pets?.name })}</p><label className="f">{tr('Reason (optional)')}<textarea value={why} maxLength={300} onChange={(e) => setWhy(e.target.value)} /></label><Err error={err} /><div className="row"><button className="btn danger" onClick={withdraw}>{tr('Yes, withdraw')}</button><button className="btn" onClick={() => setOut(null)}>{tr('Keep my application')}</button></div></Modal>}
      {ask && <Modal onClose={() => setAsk(null)}><h2>{ask.answer === 'Yes' ? tr('Adopt {a}?', { a: ask.a.pets?.name }) : tr('Stop this adoption?')}</h2><p>{tr('{a} You can change your answer until the shelter confirms.', { a: ask.answer === 'Yes' ? tr('You are telling the shelter you want to take this pet home. The shelter makes the final confirmation.') : tr('{a} will stay at the shelter and can meet other families.', { a: ask.a.pets?.name }) })}</p><Err error={err} /><div className="row"><button className="btn primary" onClick={answer}>{ask.answer === 'Yes' ? tr('Yes, I will adopt') : tr('Yes, stop this adoption')}</button><button className="btn" onClick={() => setAsk(null)}>{tr('Go back')}</button></div></Modal>}
    </div>
  );
}
