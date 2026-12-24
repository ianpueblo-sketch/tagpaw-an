import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { APPLY_LABELS, CRITERIA, appStage, applicationFlags, audit, cap, downloadCsv, fmtDate, fmtDay, initials, labelFor } from '../../lib';
import { Answers, Bar, Chips, Err, Field, Modal, Pill, Thumb, Toast, statusKind } from '../../components/ui';

const TABS = { Submitted: (r) => r.status === 'Submitted' && !r.outcome, Approved: (r) => r.status === 'Approved' && !r.outcome, Adopted: (r) => r.outcome === 'Adopted', 'Did not proceed': (r) => r.outcome === 'Did not proceed', Withdrawn: (r) => r.outcome === 'Withdrawn', Rejected: (r) => r.status === 'Rejected' };
// a saved time shown in the admin's own time zone, in the form a date field needs
const local = (d) => { if (!d) return ''; const t = new Date(d); return new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };

// still waiting for a decision
const open = (r) => !r.outcome && r.status !== 'Rejected';
const Flag = ({ list }) => <span className={`flagcount ${list[0].strict ? 'strict' : ''}`}>⚠ {list.length} {list.length === 1 ? 'warning' : 'warnings'}</span>;

export default function AdoptionReview() {
  const { profile } = useAuth();
  const [tab, setTab] = useState('Submitted');
  const [rows, setRows] = useState([]);
  const [sel, setSel] = useState(null);
  const [notes, setNotes] = useState('');
  const [visit, setVisit] = useState('');
  const [meet, setMeet] = useState('');
  const [check, setCheck] = useState('');
  const [checkNote, setCheckNote] = useState('');
  const [ask, setAsk] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState('');
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('adoption_applications').select('*, pets(id,name,species,photo_url,status,good_with_pets,good_with_kids), profiles(full_name)').is('archived_at', null).order('created_at', { ascending: false });
    if (error) setError(error); setRows(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);
  const [params, setParams] = useSearchParams();
  useEffect(() => { // opened from a reminder on the Overview page
    const r = rows.find((x) => x.id === params.get('open'));
    if (r) { setTab(Object.keys(TABS).find((t) => TABS[t](r))); setSel(r.id); setParams({}, { replace: true }); }
  }, [rows]); // eslint-disable-line
  const shown = rows.filter(TABS[tab]);
  const cur = rows.find((r) => r.id === sel);
  useEffect(() => { setNotes(cur?.admin_notes || ''); setVisit(cur?.home_visit_date || ''); setMeet(local(cur?.meet_greet_at)); setCheck(cur?.follow_up_at || ''); setCheckNote(cur?.follow_up_note || ''); setError(null); }, [sel]); // eslint-disable-line
  const who = cap(cur?.profiles?.full_name), pet = cur?.pets?.name;
  const flags = cur ? applicationFlags(cur.answers, cur.pets) : [];
  const strict = flags.filter((x) => x.strict);
  const waiting = !!cur?.follow_up_at && !cur.follow_up_done_at; // a reminder is still open
  const rival = cur && !cur.outcome && rows.find((r) => r.id !== cur.id && r.pets?.id === cur.pets?.id && TABS.Approved(r));

  async function run(work, note, { close, go } = {}) {
    setBusy(true); setError(null);
    const { error } = await work();
    setBusy(false); setAsk(null);
    if (error) return setError(error);
    await audit(profile, note);
    setToast(note); setTimeout(() => setToast(''), 2600);
    if (close) setSel(null);
    if (go) setTab(go);
    load();
  }
  const save = (patch) => () => supabase.from('adoption_applications').update({ admin_notes: notes, ...patch }).eq('id', cur.id);
  const now = () => new Date().toISOString();

  const asks = {
    approve: { title: `Approve ${who}?`, text: `This approves ${who} for a meet and greet with ${pet}. ${pet} is not marked Adopted until you confirm the adoption.`, warn: strict, yes: strict.length ? 'Approve anyway' : 'Approve', act: () => run(save({ status: 'Approved', home_visit_date: visit || null, reviewed_at: now() }), `Approved adoption application: ${who} for ${pet}`, { go: 'Approved' }) },
    reject: { title: `Reject ${who}?`, text: 'The applicant will see the decision and your notes.', yes: 'Reject', danger: true, act: () => run(save({ status: 'Rejected', home_visit_date: visit || null, reviewed_at: now() }), `Rejected adoption application: ${who} for ${pet}`, { close: true }) },
    adopt: { title: `Confirm that ${who} adopts ${pet}?`, text: `${pet} will be marked Adopted and will leave the list of pets waiting for a home.`, yes: 'Confirm adoption', act: () => run(() => supabase.rpc('complete_adoption', { app: cur.id, proceed: true }), `Confirmed adoption: ${who} adopted ${pet}`, { go: 'Adopted' }) },
    stop: { title: `${who} will not adopt ${pet}?`, text: `This closes the application. ${pet} stays available for other families.`, yes: 'Close application', danger: true, act: () => run(() => supabase.rpc('complete_adoption', { app: cur.id, proceed: false }), `Adoption did not proceed: ${who} for ${pet}`, { go: 'Did not proceed' }) },
  };
  const q = ask && asks[ask];
  // only what the shelter needs for its records: no phone, address or other private answers
  const day = (v) => (v ? new Date(v).toLocaleDateString('en-CA') : '');
  const exportCsv = () => { downloadCsv('adoptions.csv', rows.map((r) => ({ applicant: cap(r.profiles?.full_name), pet: r.pets?.name, species: r.pets?.species, status: appStage(r), match_score: r.match_score ?? '', sent: day(r.created_at), reviewed: day(r.reviewed_at), home_visit: r.home_visit_date || '', meet_and_greet: day(r.meet_greet_done_at), closed: day(r.outcome_at), follow_up_due: r.follow_up_at || '', follow_up_done: day(r.follow_up_done_at) }))); audit(profile, 'Exported adoption records'); };

  return (
    <>
      <div className="pagehead"><div><span className="eyebrow">Review pet adoption application</span><h1>Adoption review</h1><p>Approve the applicant, hold the meet and greet, then confirm if the adoption goes ahead.</p></div>
        <button className="btn" disabled={!rows.length} onClick={exportCsv}>Export CSV</button></div>
      <Chips items={Object.keys(TABS).map((s) => [s, `${s} ${rows.filter(TABS[s]).length}`])} value={tab} onChange={(v) => { setTab(v); setSel(null); }} />
      <div className="split">
        <div className="card"><h3>Queue</h3>
          <div>{shown.map((r) => <button className={`item ${sel === r.id ? 'on' : ''}`} key={r.id} onClick={() => setSel(r.id)}><span className="avatar">{initials(r.profiles?.full_name)}</span><span className="grow"><b>{cap(r.profiles?.full_name) || 'No name'}</b><p className="small">For {r.pets?.name} · {fmtDate(r.created_at)}{r.match_score != null ? ` · ${r.match_score}% match` : ''}</p>{open(r) && applicationFlags(r.answers, r.pets).length > 0 && <Flag list={applicationFlags(r.answers, r.pets)} />}</span><Pill kind={statusKind(appStage(r))}>{appStage(r)}</Pill></button>)}</div>
          {!shown.length && <p>Nothing here.</p>}</div>
        {!cur ? <div className="card"><p>Select an application to review it.</p></div> : (
          <div className="card" key={cur.id}>
            <div className="row" style={{ flexWrap: 'nowrap' }}><Thumb pet={cur.pets} size={64} /><div className="stack" style={{ gap: 6 }}><h3>{who} · applying for {pet}</h3><div><Pill kind={statusKind(appStage(cur))}>{appStage(cur)}</Pill></div></div></div>

            {open(cur) && flags.length > 0 && <div className={`flags ${strict.length ? 'strict' : ''}`} role="note"><b>⚠ Check before you decide</b><ul>{flags.map((x) => <li key={x.text} className={x.strict ? 'strict' : ''}>{x.text}</li>)}</ul>{strict.length > 0 && <p className="small">The shelter's rules do not allow an adoption in this case. Talk to the applicant first if you think the answer is wrong.</p>}</div>}

            {cur.status === 'Submitted' && !cur.outcome && <>
              <Field label="Notes (the applicant can read these)"><textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
              <Field label="Home visit date"><input type="date" value={visit} onChange={(e) => setVisit(e.target.value)} /></Field>
              <Err error={error} />
              <div className="row"><button className="btn primary" disabled={busy} onClick={() => setAsk('approve')}>Approve</button><button className="btn danger" disabled={busy} onClick={() => setAsk('reject')}>Reject</button><button className="btn" disabled={!visit || busy} onClick={() => run(save({ home_visit_date: visit }), `Scheduled home visit for ${who} (${pet}) on ${visit}`)}>Save home visit</button></div>
            </>}

            {cur.status === 'Approved' && !cur.outcome && <>
              {rival && <div className="notice">{cap(rival.profiles?.full_name)} is also approved for {pet}. Only one adoption can be confirmed.</div>}
              <div className="card tint sm"><b>Step 1. Meet and greet</b>
                {cur.meet_greet_done_at ? <p>Done on {fmtDate(cur.meet_greet_done_at)}.</p> : <>
                  <Field label="Date and time"><input type="datetime-local" value={meet} onChange={(e) => setMeet(e.target.value)} /></Field>
                  <div className="row"><button className="btn sm primary" disabled={!meet || busy} onClick={() => run(save({ meet_greet_at: new Date(meet).toISOString() }), `Set meet and greet for ${who} and ${pet}`)}>{cur.meet_greet_at ? 'Change date' : 'Set date'}</button>
                    <button className="btn sm" disabled={!cur.meet_greet_at || busy} onClick={() => run(save({ meet_greet_done_at: now() }), `Meet and greet done: ${who} and ${pet}`)}>Mark as done</button></div></>}</div>
              <div className="card tint sm"><b>Step 2. Final confirmation</b>
                {!cur.meet_greet_done_at ? <p>Finish the meet and greet first.</p> : <>
                  <p>{cur.adopter_answer === 'Yes' ? `${who} said yes, they will adopt ${pet}.` : cur.adopter_answer === 'No' ? `${who} said they will not continue.` : `${who} has not answered on the site yet. You can confirm for them if they told you in person.`}</p>
                  <p><b>Will the adopter proceed to adopt {pet}?</b></p>
                  <div className="row"><button className="btn sm primary" disabled={busy} onClick={() => setAsk('adopt')}>Yes, confirm adoption</button><button className="btn sm danger" disabled={busy} onClick={() => setAsk('stop')}>No, will not proceed</button></div></>}</div>
              <Field label="Notes (the applicant can read these)"><textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
              <button className="btn sm" style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={() => run(save({}), `Updated notes for ${who} (${pet})`)}>Save notes</button>
              <Err error={error} />
            </>}

            {(cur.outcome || cur.status === 'Rejected') && <>
              <Answers rows={[['Reviewed', cur.reviewed_at ? fmtDate(cur.reviewed_at) : 'Not reviewed'], ...(cur.outcome ? [['Meet and greet', cur.meet_greet_done_at ? fmtDay(cur.meet_greet_done_at) : 'Not recorded'], [cur.outcome, fmtDate(cur.outcome_at)]] : []), ...(cur.outcome === 'Withdrawn' ? [['Reason given', cur.withdraw_reason || 'None']] : []), ['Notes', cur.admin_notes || 'None']]} />
              {cur.outcome === 'Adopted' && <div className="card tint sm"><b>Follow-up check</b>
                {cur.follow_up_done_at ? <><p>Done on {fmtDate(cur.follow_up_done_at)}.</p>{cur.follow_up_note && <p>{cur.follow_up_note}</p>}</> : <>
                  <p className="small">See how {pet} is doing in the new home. The Overview page reminds you on this date.</p>
                  <Field label="Date of the check"><input type="date" value={check} onChange={(e) => setCheck(e.target.value)} /></Field>
                  <Field label="How is the pet doing? (the adopter can read this)"><textarea value={checkNote} onChange={(e) => setCheckNote(e.target.value)} /></Field>
                  <div className="row"><button className="btn sm primary" disabled={busy || !checkNote.trim()} onClick={() => run(() => supabase.from('adoption_applications').update({ follow_up_done_at: now(), follow_up_note: checkNote.trim() }).eq('id', cur.id), `Follow-up check done: ${who} and ${pet}`)}>Mark as done</button>
                    <button className="btn sm" disabled={busy || !check || check === cur.follow_up_at} onClick={() => run(() => supabase.from('adoption_applications').update({ follow_up_at: check }).eq('id', cur.id), `Set follow-up check for ${who} and ${pet} on ${check}`)}>Save date</button></div></>}</div>}
              <Err error={error} />
              {waiting && <p className="small">Finish the follow-up check before you move this to the archive.</p>}
              <button className="btn sm" style={{ alignSelf: 'flex-start' }} disabled={busy || waiting} onClick={() => run(save({ archived_at: now() }), `Archived application: ${who} for ${pet}`, { close: true })}>Move to archive</button>
            </>}

            <hr />
            {cur.breakdown ? <><span className="eyebrow">Match score · {cur.match_score}%</span>{Object.entries(cur.breakdown).map(([k, v]) => <div key={k} className="stack" style={{ gap: 4 }}><div className="kv"><span>{labelFor(CRITERIA, k)}</span><b>{v}%</b></div><Bar value={v} /></div>)}</> : <p>No compatibility test on file.</p>}
            <hr /><h3>Applicant answers</h3>
            <Answers rows={Object.entries(cur.answers).map(([k, v]) => [labelFor(APPLY_LABELS, k), cap(v)])} />
          </div>
        )}
      </div>
      {q && <Modal onClose={() => setAsk(null)}><h2>{q.title}</h2><p>{q.text}</p>{q.warn?.length > 0 && <div className="flags strict"><b>⚠ This application breaks a rule</b><ul>{q.warn.map((x) => <li key={x.text} className="strict">{x.text}</li>)}</ul></div>}<div className="row"><button className={`btn ${q.danger ? 'danger' : 'primary'}`} disabled={busy} onClick={q.act}>{q.yes}</button><button className="btn" onClick={() => setAsk(null)}>Go back</button></div></Modal>}
      <Toast text={toast} />
    </>
  );
}
