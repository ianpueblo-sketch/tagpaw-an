import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { code, fmtDate } from '../lib';
import { Pill, PetPhoto, Seg, statusKind } from '../components/ui';
import Icon from '../components/Icon';
import { GreetPet } from '../components/Art';
import ReportModal from '../components/ReportModal';
import DonateModal from '../components/DonateModal';

const stepOf = (a) => (a.status !== 'Submitted' ? 4 : a.home_visit_date ? 3 : 2);

export default function Dashboard() {
  const { profile } = useAuth();
  const nav = useNavigate();
  const [d, setD] = useState({ apps: [], reports: [], saved: [], vol: [], test: [], donations: [] });
  const [modal, setModal] = useState(null);
  const [sf, setSf] = useState('All');
  const load = useCallback(async () => {
    const uid = profile.id;
    const [apps, reports, saved, vol, test, donations] = await Promise.all([
      supabase.from('adoption_applications').select('*, pets(id,name,species,age_years,sex,size,photo_url)').eq('user_id', uid).order('created_at', { ascending: false }),
      supabase.from('stray_reports').select('*').eq('reporter_id', uid).order('created_at', { ascending: false }),
      supabase.from('saved_pets').select('pets(*)').eq('user_id', uid),
      supabase.from('volunteer_applications').select('*').eq('user_id', uid).order('created_at', { ascending: false }),
      supabase.from('compatibility_tests').select('id').eq('user_id', uid).limit(1),
      supabase.from('donations').select('*').eq('user_id', uid).order('created_at', { ascending: false }),
    ]);
    setD({ apps: apps.data || [], reports: reports.data || [], saved: (saved.data || []).map((s) => s.pets).filter(Boolean), vol: vol.data || [], test: test.data || [], donations: donations.data || [] });
  }, [profile.id]);
  useEffect(() => { load(); }, [load]);

  const first = (profile.full_name || 'friend').split(' ')[0];
  const latest = d.apps[0];
  const active = d.apps.filter((a) => a.status === 'Submitted').length;
  const awaiting = d.reports.filter((r) => r.status === 'Reported').length;
  const v = d.vol[0];
  const activity = [
    ...d.apps.map((a) => ({ t: a.created_at, icon: 'clipboard', title: `You applied to adopt ${a.pets?.name}`, sub: `Application is ${a.status.toLowerCase()}.` })),
    ...d.reports.map((r) => ({ t: r.created_at, icon: 'pin', title: 'Your stray report was received', sub: `${code(r.id)} · ${r.animal_type} in ${r.barangay}. ${r.status === 'Reported' ? 'Awaiting review.' : r.status}` })),
  ].sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 3);
  const Stat = ({ icon, n, l, s }) => <div className="statcard"><span className="ic"><Icon name={icon} size={18} /></span><div className="n">{n}</div><div><div className="l">{l}</div><small>{s}</small></div></div>;

  return (
    <div className="page">
      <div className="pagehead">
        <div className="greetrow"><div><span className="eyebrow">Your little corner of kindness</span><h1>Welcome back, {first}.</h1><p className="sub">A future best friend, a little care, and your next steps, all in one place.</p></div><GreetPet /></div>
        <div className="row"><Link className="btn primary" to="/">Browse pets <Icon name="arrow" size={16} /></Link><Link className="btn" to="/volunteer">Be a Volunteer <Icon name="arrow" size={16} /></Link></div>
      </div>
      <div className="grid g3">
        <Stat icon="clipboard" n={active} l="Active application" s={latest ? `${latest.pets?.name} · ${latest.status}` : 'None yet'} />
        <Stat icon="heart" n={d.saved.length} l="Saved pets" s={d.saved.slice(0, 3).map((p) => p.name).join(', ') || 'Tap a heart to save'} />
        <Stat icon="pin" n={d.reports.length} l="Stray reports" s={`${awaiting} awaiting review · ${d.reports.length - awaiting} reviewed`} />
      </div>

      <div className="main2">
        <div className="stack" style={{ gap: 22 }}>
          <div className="card" id="applications">
            <div className="row between"><h3>Your adoption journey</h3><span className="small muted">{d.apps.length} application{d.apps.length === 1 ? '' : 's'}</span></div>
            {latest ? <>
              <div className="row" style={{ gap: 16, alignItems: 'flex-start' }}>
                <div style={{ width: 84, borderRadius: 16, overflow: 'hidden', flex: 'none' }}><PetPhoto pet={latest.pets || {}} /></div>
                <div className="stack" style={{ gap: 6, flex: 1 }}>
                  <div className="row"><h2>{latest.pets?.name}</h2><Pill kind={statusKind(latest.status)}>{latest.status === 'Submitted' ? 'In review' : latest.status}</Pill></div>
                  <p className="small">{latest.pets?.species} · {latest.pets?.age_years} yr · {latest.pets?.sex} · {latest.pets?.size}</p>
                  <p className="small">Submitted {fmtDate(latest.created_at)}{latest.home_visit_date ? ` · home visit ${latest.home_visit_date}` : ''}</p>
                </div>
                {latest.pets?.id && <Link className="small" to={`/pets/${latest.pets.id}`}><b>View pet ↗</b></Link>}
              </div>
              {(() => { const s = stepOf(latest); return <div className="steps">{['Submitted', 'In review', 'Meet & greet', 'Decision'].map((l, i) => <div key={l} className={i + 1 < s ? 'done' : i + 1 === s ? 'now' : ''}>{l}</div>)}</div>; })()}
              <div className="card tint sm" style={{ gap: 6 }}><span className="eyebrow" style={{ color: 'var(--ink)' }}>While you wait</span><b>{latest.status === 'Submitted' ? 'Get ready for a shelter conversation.' : `Your application was ${latest.status.toLowerCase()}.`}</b>
                <p className="small">{latest.status === 'Submitted' ? 'Your application is awaiting the shelter’s review. No action is needed yet.' : latest.admin_notes || 'Contact the shelter for next steps.'}</p></div>
              {d.apps.slice(1).map((a) => <div className="kv" key={a.id}><span>{a.pets?.name} · {fmtDate(a.created_at)}</span><Pill kind={statusKind(a.status)}>{a.status}</Pill></div>)}
            </> : <p>No applications yet. Pick a pet you love and tap <b>Apply to adopt</b>.</p>}
          </div>

          <div className="stack" id="saved">
            <div className="row between"><h2>A few familiar faces</h2><Link className="small" to="/"><b>Find more pets ↗</b></Link></div>
            <Seg items={['All', 'Dogs', 'Cats']} value={sf} onChange={setSf} />
            <div className="grid g3">{d.saved.filter((p) => sf === 'All' || p.species === sf.slice(0, -1)).slice(0, 6).map((p) => (
              <Link key={p.id} to={`/pets/${p.id}`} className="petcard"><PetPhoto pet={p} />
                <div className="body"><div className="name"><h3>{p.name}</h3><span>{p.species}</span></div><p className="small">{p.age_years} yr · {p.sex} · {p.size}</p><div className="more"><span>Meet {p.name}</span><Icon name="arrow" size={16} /></div></div></Link>))}
              {d.saved.length > 0 && !d.saved.some((p) => sf === 'All' || p.species === sf.slice(0, -1)) && <p>No saved {sf.toLowerCase()} yet.</p>}
              {!d.saved.length && <p>Nothing saved yet. Tap the heart on a pet to keep it here.</p>}</div>
          </div>

          <div className="card" id="reports">
            <div className="row between"><div><h3>Your kindness, on record</h3><p className="small">Track the {d.reports.length} stray report{d.reports.length === 1 ? '' : 's'} you’ve shared.</p></div><button className="btn sm" onClick={() => setModal('report')}>Report a stray +</button></div>
            {d.reports.map((r) => <div className="qrow" key={r.id}><span className="ic"><Icon name={r.animal_type === 'Cat' ? 'cat' : 'paw'} size={18} /></span><div className="grow"><b>{r.animal_type} · {r.barangay}</b><p className="small">{code(r.id)} · Submitted {fmtDate(r.created_at)}</p></div><Pill kind={statusKind(r.status)}>{r.status === 'Reported' ? 'Awaiting review' : r.status}</Pill></div>)}
            {!d.reports.length && <p>No reports yet.</p>}
            <p className="small">“Reviewed” means the shelter has read your report, not that a rescue is confirmed.</p>
          </div>
        </div>

        <div className="stack" style={{ gap: 22 }}>
          <div className="card tint"><h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="pin" size={18} /> See a stray that needs help?</h3><p>Share a location and description so the shelter can review your report.</p><button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setModal('report')}>Report a Stray +</button></div>
          <div className="card tint"><h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="clipboard" size={18} /> Not sure which pet fits you?</h3><p>{d.test.length ? 'You have taken the test. See which pets match your home.' : 'Answer a few lifestyle questions and TagPaw-an will show pets that suit your home and routine.'}</p>
            <div className="row"><button className="btn sm" onClick={() => nav('/quiz')}>{d.test.length ? 'Retake the test' : 'Take the compatibility test'}</button>{d.test.length > 0 && <Link className="btn sm" to="/results">View matches</Link>}</div></div>
          <div className="card tint"><h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="users" size={18} /> Your volunteer application</h3>
            {v ? <><p>Submitted {fmtDate(v.created_at)}. <Pill kind={statusKind(v.status)}>{v.status}</Pill></p>{v.reject_reason && <p className="small">{v.reject_reason}</p>}</> : <p>You have not applied yet.</p>}
            <Link className="btn sm" style={{ alignSelf: 'flex-start' }} to="/volunteer">{v ? 'View application status' : 'Be a volunteer'}</Link></div>
          <div className="card"><h3>Your recent activity</h3>
            {activity.map((a, i) => <div className="qrow" key={i}><span className="ic"><Icon name={a.icon} size={16} /></span><div className="grow"><b>{a.title}</b><p className="small">{a.sub}</p><p className="small">{fmtDate(a.t)}</p></div></div>)}
            {!activity.length && <p>Nothing yet.</p>}</div>
          <div className="card" id="support"><span className="eyebrow"><Icon name="heart" size={12} /> A little extra love</span><h2>Help care for the paws still waiting.</h2><p>Pledge toward food and everyday care at A Heart for Paws Gensan.</p>
            {d.donations.map((x) => <div className="kv" key={x.id}><span>₱{x.amount} · {x.method}</span><Pill kind={statusKind(x.status)}>{x.status}</Pill></div>)}
            <button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setModal('donate')}>Make a pledge <Icon name="heart" size={14} /></button>
            <div className="notice" style={{ fontSize: 11 }}><b>Pledges only. No payment is taken here.</b> Send payment separately by GCash or bank transfer, then confirm the details with the shelter.</div></div>
        </div>
      </div>
      {modal === 'report' && <ReportModal onClose={() => setModal(null)} onDone={load} />}
      {modal === 'donate' && <DonateModal onClose={() => { setModal(null); load(); }} />}
    </div>
  );
}
