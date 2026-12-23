import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  const activity = [
    ...d.apps.map((a) => ({ t: a.created_at, icon: 'clipboard', title: `You applied to adopt ${a.pets?.name}`, sub: `${appStage(a)}.` })),
    ...d.reports.map((r) => ({ t: r.created_at, icon: 'pin', title: 'Your stray report was received', sub: `${code(r.id)} · ${r.animal_type} in ${r.barangay}. ${r.status === 'Reported' ? 'Awaiting review.' : r.status}` })),
  ].sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 3);
  const Stat = ({ icon, n, l, s }) => <div className="statcard"><span className="ic"><Icon name={icon} size={18} /></span><div className="n">{n}</div><div><div className="l">{l}</div><small>{s}</small></div></div>;

  return (
    <div className="page">
      <div className="pagehead">
        <div className="greetrow"><div><span className="eyebrow">Your little corner of kindness</span><h1>Welcome back, {first}.</h1><p className="sub">A future best friend, a little care, and your next steps, all in one place.</p></div><GreetPet /></div>
        <div className="row"><Link className="btn primary" to="/">Browse pets <Icon name="arrow" size={16} /></Link><Link className="btn" to="/volunteer">Be a Volunteer <Icon name="arrow" size={16} /></Link></div>
      </div>
      {profile.role === 'rescuer' && <div className="card tint"><div className="row between"><div><h3>You are a field rescuer</h3><p>See the strays that need a rescuer and the cases you took.</p></div><Link className="btn primary" to="/rescuer">Open dispatches</Link></div></div>}
      <div className="grid g3">
        <Stat icon="clipboard" n={active} l="Active applications" s={latest ? `${latest.pets?.name} · ${appStage(latest)}` : 'None yet'} />
        <Stat icon="heart" n={d.saved.length} l="Saved pets" s={d.saved.slice(0, 3).map((p) => p.name).join(', ') || 'Tap a heart to save'} />
        <Stat icon="pin" n={d.reports.length} l="Stray reports" s={`${awaiting} awaiting review · ${d.reports.length - awaiting} reviewed`} />
      </div>

      <div className="main2">
        <div className="stack" style={{ gap: 22 }}>
          <div className="card">
            <div className="row between"><h3>Your adoption journey</h3><Link className="small" to="/dashboard/applications"><b>See all applications ↗</b></Link></div>
            {latest ? <>
              <div className="row" style={{ flexWrap: 'nowrap' }}><Thumb pet={latest.pets} size={72} /><div className="stack" style={{ gap: 4, flex: 1 }}><div className="row"><h2>{latest.pets?.name}</h2><Pill kind={statusKind(appStage(latest))}>{appStage(latest)}</Pill></div><p className="small">Sent {fmtDate(latest.created_at)}</p></div></div>
              <Steps a={latest} />
              <Link className="card tint sm" style={{ gap: 4, color: 'inherit' }} to="/dashboard/applications"><b>{nextStep(latest)[0]}</b><p className="small">{nextStep(latest)[1]}</p></Link>
            </> : <p>No applications yet. Pick a pet you love and tap <b>Apply to adopt</b>.</p>}
          </div>

          <div className="stack">
            <div className="row between"><h2>A few familiar faces</h2><Link className="small" to="/dashboard/saved"><b>See all saved pets ↗</b></Link></div>
            <div><Seg items={['All', 'Dogs', 'Cats']} value={sf} onChange={setSf} /></div>
            <div className="grid g3">{d.saved.filter((p) => sf === 'All' || p.species === sf.slice(0, -1)).slice(0, 3).map((p) => (
              <Link key={p.id} to={`/pets/${p.id}`} className="petcard"><PetPhoto pet={p} />
                <div className="body"><div className="name"><h3>{p.name}</h3><span>{p.species}</span></div><p className="small">{p.age_years ?? '?'} yr · {p.sex} · {p.size}</p><div className="more"><span>Meet {p.name}</span><Icon name="arrow" size={16} /></div></div></Link>))}
              {d.saved.length > 0 && !d.saved.some((p) => sf === 'All' || p.species === sf.slice(0, -1)) && <p>No saved {sf.toLowerCase()} yet.</p>}
              {!d.saved.length && <p>Nothing saved yet. Tap the heart on a pet to keep it here.</p>}</div>
          </div>

          <div className="card">
            <div className="row between"><div><h3>Your kindness, on record</h3><p className="small">Track the {d.reports.length} stray report{d.reports.length === 1 ? '' : 's'} you’ve shared.</p></div><button className="btn sm" onClick={() => setModal('report')}>Report a stray +</button></div>
            {d.reports.slice(0, 3).map((r) => <div className="qrow" key={r.id}><span className="ic"><Icon name={r.animal_type === 'Cat' ? 'cat' : 'paw'} size={18} /></span><div className="grow"><b>{r.animal_type} · {r.barangay}</b><p className="small">{code(r.id)} · Submitted {fmtDate(r.created_at)}</p></div><Pill kind={statusKind(r.status)}>{r.status === 'Reported' ? 'Awaiting review' : r.status}</Pill></div>)}
            {!d.reports.length ? <p>No reports yet.</p> : <Link className="small" to="/dashboard/reports"><b>See all reports ↗</b></Link>}
          </div>
        </div>

        <div className="stack" style={{ gap: 22 }}>
          <div className="card tint"><h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="pin" size={18} /> See a stray that needs help?</h3><p>Share a location and description so the shelter can review your report.</p><button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setModal('report')}>Report a Stray +</button></div>
          <div className="card tint"><h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="clipboard" size={18} /> Not sure which pet fits you?</h3><p>{d.test.length ? 'You have taken the test. See which pets match your home.' : 'Answer a few lifestyle questions and TagPaw-an will show pets that suit your home and routine.'}</p>
            <div className="row"><button className="btn sm" onClick={() => nav('/quiz')}>{d.test.length ? 'Retake the test' : 'Take the compatibility test'}</button>{d.test.length > 0 && <Link className="btn sm" to="/results">View matches</Link>}</div></div>
          <div className="card tint"><h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="users" size={18} /> Your volunteer application</h3>
            {v ? <><p>Submitted {fmtDate(v.created_at)}. <Pill kind={statusKind(v.status)}>{v.status}</Pill></p>{v.reject_reason && <p className="small">{v.reject_reason}</p>}</> : <p>You have not applied yet.</p>}
            <Link className="btn sm" style={{ alignSelf: 'flex-start' }} to={v ? '/dashboard/volunteer' : '/volunteer'}>{v ? 'View application status' : 'Be a volunteer'}</Link></div>
          <div className="card"><h3>Your recent activity</h3>
            {activity.map((a, i) => <div className="qrow" key={i}><span className="ic"><Icon name={a.icon} size={16} /></span><div className="grow"><b>{a.title}</b><p className="small">{a.sub}</p><p className="small">{fmtDate(a.t)}</p></div></div>)}
            {!activity.length && <p>Nothing yet.</p>}</div>
          <div className="card"><span className="eyebrow"><Icon name="heart" size={12} /> A little extra love</span><h3>Help care for the paws still waiting.</h3><p>Record a donation and see when the shelter receives it.</p><Link className="btn sm" style={{ alignSelf: 'flex-start' }} to="/dashboard/support">Open shelter support</Link></div>
        </div>
      </div>
      {modal === 'report' && <ReportModal onClose={() => setModal(null)} onDone={load} />}
    </div>
  );
}
