import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { code, fmtDate } from '../lib';
import { Pill, statusKind } from '../components/ui';
import ReportModal from '../components/ReportModal';
import DonateModal from '../components/DonateModal';

export default function Dashboard() {
  const { profile } = useAuth();
  const [d, setD] = useState({ apps: [], reports: [], saved: [], vol: [], test: [], donations: [] });
  const [modal, setModal] = useState(null);
  const load = useCallback(async () => {
    const uid = profile.id;
    const [apps, reports, saved, vol, test, donations] = await Promise.all([
      supabase.from('adoption_applications').select('*, pets(name)').eq('user_id', uid).order('created_at', { ascending: false }),
      supabase.from('stray_reports').select('*').eq('reporter_id', uid).order('created_at', { ascending: false }),
      supabase.from('saved_pets').select('pets(*)').eq('user_id', uid),
      supabase.from('volunteer_applications').select('*').eq('user_id', uid).order('created_at', { ascending: false }),
      supabase.from('compatibility_tests').select('id').eq('user_id', uid).limit(1),
      supabase.from('donations').select('*').eq('user_id', uid).order('created_at', { ascending: false }),
    ]);
    setD({ apps: apps.data || [], reports: reports.data || [], saved: (saved.data || []).map((s) => s.pets).filter(Boolean), vol: vol.data || [], test: test.data || [], donations: donations.data || [] });
  }, [profile.id]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="wrap stack" style={{ paddingTop: 32 }}>
      <div className="row between">
        <div><span className="eyebrow">My dashboard</span><h1>Hello, {profile.full_name || 'friend'}</h1></div>
        <div className="row"><button className="btn primary" onClick={() => setModal('report')}>Report a stray</button><button className="btn" onClick={() => setModal('donate')}>Support our shelter</button></div>
      </div>
      {!d.test.length && <div className="notice row between"><span>Take the 2 minute compatibility test to see which pets match your home.</span><Link className="btn sm primary" to="/quiz">Take the test</Link></div>}
      {d.test.length > 0 && <div className="notice row between"><span>You have taken the test.</span><Link className="btn sm" to="/results">View my matches</Link></div>}
      <div className="grid g2">
        <div className="card"><h3>Adoption applications</h3>
          {d.apps.map((a) => <div className="kv" key={a.id}><span>{a.pets?.name} · {fmtDate(a.created_at)}{a.home_visit_date ? ` · home visit ${a.home_visit_date}` : ''}</span><Pill kind={statusKind(a.status)}>{a.status}</Pill></div>)}
          {!d.apps.length && <p>No applications yet. <Link to="/">Find a pet</Link></p>}</div>
        <div className="card"><h3>Volunteer application</h3>
          {d.vol.map((v) => <div className="kv" key={v.id}><span>{fmtDate(v.created_at)}{v.reject_reason ? ` · ${v.reject_reason}` : ''}</span><Pill kind={statusKind(v.status)}>{v.status}</Pill></div>)}
          {!d.vol.length && <p>You have not applied. <Link to="/volunteer">Be a volunteer</Link></p>}</div>
        <div className="card"><h3>My stray reports</h3>
          {d.reports.map((r) => <div className="kv" key={r.id}><span>{code(r.id)} · {r.animal_type} · {r.barangay}</span><Pill kind={statusKind(r.status)}>{r.status === 'Reported' ? 'Awaiting review' : r.status}</Pill></div>)}
          {!d.reports.length && <p>No reports yet.</p>}</div>
        <div className="card"><h3>Saved pets</h3>
          {d.saved.map((p) => <Link key={p.id} to={`/pets/${p.id}`} className="kv"><span>{p.name} · {p.species}</span><Pill kind={statusKind(p.status)}>{p.status}</Pill></Link>)}
          {!d.saved.length && <p>Nothing saved yet.</p>}</div>
        <div className="card"><h3>Shelter support</h3>
          {d.donations.map((x) => <div className="kv" key={x.id}><span>₱{x.amount} · {x.method}</span><Pill kind={statusKind(x.status)}>{x.status}</Pill></div>)}
          {!d.donations.length && <p>No donations recorded.</p>}</div>
      </div>
      {modal === 'report' && <ReportModal onClose={() => setModal(null)} onDone={load} />}
      {modal === 'donate' && <DonateModal onClose={() => { setModal(null); load(); }} />}
    </div>
  );
}
