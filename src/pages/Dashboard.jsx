import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { tr } from '../i18n';
import { appStage, cap, code, fmtDate } from '../lib';
import { Pill, PetPhoto, Seg, Thumb, statusKind } from '../components/ui';
import Icon from '../components/Icon';
import { GreetPet } from '../components/Art';
import ReportModal from '../components/ReportModal';
import { useMine } from './my/data';
import { Steps, nextStep } from './my/Applications';

const EMPTY = { apps: [], reports: [], saved: [], vol: [], test: [], donations: [] };

export default function Dashboard() {
  const nav = useNavigate();
  const { d: mine, load, profile } = useMine('apps', 'reports', 'saved', 'vol', 'test');
  const d = mine || EMPTY;
  const [modal, setModal] = useState(null);
  const [sf, setSf] = useState('All');
  const first = cap(profile.full_name || 'friend').split(' ')[0];
  const latest = d.apps[0];
  const active = d.apps.filter((a) => a.status !== 'Rejected' && !a.outcome).length;
  const awaiting = d.reports.filter((r) => r.status === 'Reported').length;
  const v = d.vol[0];
  // a row with nothing in it says what to do next
  const counts = [
    ['/dashboard/applications', 'clipboard', 'Active applications', active, active ? `${latest.pets?.name} · ${tr(appStage(latest))}` : tr(latest ? 'None right now. See your past applications.' : 'None yet. Browse pets and apply for one you like.')],
    ['/dashboard/saved', 'heart', 'Saved pets', d.saved.length, d.saved.slice(0, 3).map((p) => p.name).join(', ') || tr('None yet. Tap the heart on a pet to save it.')],
    ['/dashboard/reports', 'pin', 'Stray reports', d.reports.length, d.reports.length ? tr('{a} awaiting review · {b} reviewed', { a: awaiting, b: d.reports.length - awaiting }) : tr('None yet. If you see a stray that needs help, report it.')],
  ];
  const activity = [
    ...d.apps.map((a) => ({ t: a.created_at, icon: 'clipboard', title: tr('You applied to adopt {a}', { a: a.pets?.name }), sub: appStage(a) })),
    ...d.reports.map((r) => ({ t: r.created_at, icon: 'pin', title: 'Your stray report was received', sub: `${code(r.id)} · ${tr(r.animal_type)} · ${r.barangay} · ${tr(r.status === 'Reported' ? 'Awaiting review' : r.status)}` })),
  ].sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 3);

  return (
    <div className="page">
      <div className="pagehead">
        <div className="greetrow"><div><h1>{tr('Welcome back, {a}.', { a: first })}</h1><p className="sub">{tr('A future best friend, a little care, and your next steps, all in one place.')}</p></div><GreetPet /></div>
        <div className="row"><Link className="btn primary" to="/">{tr('Browse pets')} <Icon name="arrow" size={16} /></Link><Link className="btn" to="/volunteer">{tr('Be a Volunteer')} <Icon name="arrow" size={16} /></Link></div>
      </div>
      {profile.role === 'rescuer' && <div className="card tint"><div className="row between"><div><h3>{tr('You are a field rescuer')}</h3><p>{tr('See the strays that need a rescuer and the cases you took.')}</p></div><Link className="btn primary" to="/rescuer">{tr('Open dispatches')}</Link></div></div>}
      <div className="card counts-card">{counts.map(([to, icon, label, n, detail]) => (
        <Link key={to} className="qrow countrow" to={to}><span className="ic"><Icon name={icon} size={18} /></span><span className="grow"><b>{tr(label)}</b><small>{detail}</small></span>{n > 0 && <span className="num">{n}</span>}</Link>
      ))}</div>

      <div className="main2">
        <div className="stack" style={{ gap: 22 }}>
          <div className="card">
            <div className="row between"><h3>{tr('Your adoption journey')}</h3><Link className="small" to="/dashboard/applications"><b>{tr('See all applications')} ↗</b></Link></div>
            {latest ? <>
              <div className="row" style={{ flexWrap: 'nowrap' }}><Thumb pet={latest.pets} size={72} /><div className="stack" style={{ gap: 4, flex: 1 }}><div className="row"><h2>{latest.pets?.name}</h2><Pill kind={statusKind(appStage(latest))}>{tr(appStage(latest))}</Pill></div><p className="small">{tr('Sent {a}', { a: fmtDate(latest.created_at) })}</p></div></div>
              <Steps a={latest} />
              <Link className="card tint sm" style={{ gap: 4, color: 'inherit' }} to="/dashboard/applications"><b>{nextStep(latest)[0]}</b><p className="small">{nextStep(latest)[1]}</p></Link>
            </> : <p>{tr('No applications yet. Pick a pet you love and tap')} <b>{tr('Apply to adopt')}</b>.</p>}
          </div>

          <div className="stack">
            <div className="row between"><h2>{tr('A few familiar faces')}</h2><Link className="small" to="/dashboard/saved"><b>{tr('See all saved pets')} ↗</b></Link></div>
            <div><Seg items={['All', 'Dogs', 'Cats']} value={sf} onChange={setSf} /></div>
            <div className="grid g3">{d.saved.filter((p) => sf === 'All' || p.species === sf.slice(0, -1)).slice(0, 3).map((p) => (
              <Link key={p.id} to={`/pets/${p.id}`} className="petcard"><PetPhoto pet={p} />
                <div className="body"><div className="name"><h3>{p.name}</h3><span>{tr(p.species)}</span></div><p className="small">{tr('{a} yr · {b} · {c}', { a: p.age_years ?? '?', b: tr(p.sex), c: tr(p.size) })}</p><div className="more"><span>{tr('Meet {a}', { a: p.name })}</span><Icon name="arrow" size={16} /></div></div></Link>))}
              {d.saved.length > 0 && !d.saved.some((p) => sf === 'All' || p.species === sf.slice(0, -1)) && <p>{tr('Nothing in this group')}</p>}
              {!d.saved.length && <p>{tr('Nothing saved yet. Tap the heart on a pet to keep it here.')}</p>}</div>
          </div>

          <div className="card">
            <div className="row between"><div><h3>{tr('Your kindness, on record')}</h3><p className="small">{tr('Reports you sent: {a}', { a: d.reports.length })}</p></div><button className="btn sm" onClick={() => setModal('report')}>{tr('Report a stray')} +</button></div>
            {d.reports.slice(0, 3).map((r) => <div className="qrow" key={r.id}><span className="ic"><Icon name={r.animal_type === 'Cat' ? 'cat' : 'paw'} size={18} /></span><div className="grow"><b>{tr(r.animal_type)} · {r.barangay}</b><p className="small">{tr('{a} · Submitted {b}', { a: code(r.id), b: fmtDate(r.created_at) })}</p></div><Pill kind={statusKind(r.status)}>{r.status === 'Reported' ? tr('Awaiting review') : tr(r.status)}</Pill></div>)}
            {!d.reports.length ? <p>{tr('No reports yet.')}</p> : <Link className="small" to="/dashboard/reports"><b>{tr('See all reports')} ↗</b></Link>}
          </div>
        </div>

        <div className="stack" style={{ gap: 22 }}>
          <div className="card tint"><h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="pin" size={18} /> {tr('See a stray that needs help?')}</h3><p>{tr('Share a location and description so the shelter can review your report.')}</p><button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setModal('report')}>{tr('Report a Stray')} +</button></div>
          <div className="card tint"><h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="clipboard" size={18} /> {tr('Not sure which pet fits you?')}</h3><p>{d.test.length ? tr('You have taken the test. See which pets match your home.') : tr('Answer a few lifestyle questions and TagPaw-an will show pets that suit your home and routine.')}</p>
            <div className="row"><button className="btn sm" onClick={() => nav('/quiz')}>{d.test.length ? tr('Retake the test') : tr('Take the compatibility test')}</button>{d.test.length > 0 && <Link className="btn sm" to="/results">{tr('View matches')}</Link>}</div></div>
          <div className="card tint"><h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="users" size={18} /> {tr('Your volunteer application')}</h3>
            {v ? <><p>{tr('Submitted {a}.', { a: fmtDate(v.created_at) })}{' '}<Pill kind={statusKind(v.status)}>{tr(v.status)}</Pill></p>{v.reject_reason && <p className="small">{v.reject_reason}</p>}</> : <p>{tr('You have not applied yet.')}</p>}
            <Link className="btn sm" style={{ alignSelf: 'flex-start' }} to={v ? '/dashboard/volunteer' : '/volunteer'}>{v ? tr('View application status') : tr('Be a volunteer')}</Link></div>
          <div className="card"><h3>{tr('Your recent activity')}</h3>
            {activity.map((a, i) => <div className="qrow" key={i}><span className="ic"><Icon name={a.icon} size={16} /></span><div className="grow"><b>{tr(a.title)}</b><p className="small">{tr(a.sub)}</p><p className="small">{fmtDate(a.t)}</p></div></div>)}
            {!activity.length && <p>{tr('Nothing yet.')}</p>}</div>
          <div className="card"><span className="eyebrow"><Icon name="heart" size={12} /> {tr('A little extra love')}</span><h3>{tr('Help care for the paws still waiting.')}</h3><p>{tr('Record a donation and see when the shelter receives it.')}</p><Link className="btn sm" style={{ alignSelf: 'flex-start' }} to="/dashboard/support">{tr('Open shelter support')}</Link></div>
        </div>
      </div>
      {modal === 'report' && <ReportModal onClose={() => setModal(null)} onDone={load} />}
    </div>
  );
}
