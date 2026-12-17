import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { PIN_COLORS, audit, code, downloadCsv, fmtDate, initials } from '../../lib';
import { Modal, Pill, statusKind } from '../../components/ui';
import Icon from '../../components/Icon';
import { GreetPet } from '../../components/Art';
import { IncidentMap } from '../../components/MapView';

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

export default function Overview() {
  const { profile } = useAuth();
  const [d, setD] = useState({ reports: [], pets: [], apps: [], vols: [], rescuers: [], donations: [], audit: [] });
  const [verify, setVerify] = useState(null);
  const load = useCallback(async () => {
    const [reports, pets, apps, vols, rescuers, donations, log] = await Promise.all([
      supabase.from('stray_reports').select('*').order('created_at', { ascending: false }),
      supabase.from('pets').select('id,species,status'),
      supabase.from('adoption_applications').select('id,match_score,status,created_at,pets(name),profiles(full_name)').eq('status', 'Submitted').order('created_at', { ascending: false }),
      supabase.from('volunteer_applications').select('id,created_at,answers,profiles(full_name)').eq('status', 'Submitted').order('created_at'),
      supabase.from('profiles').select('id,full_name').eq('role', 'rescuer').eq('active', true),
      supabase.from('donations').select('*').eq('status', 'Pending').order('created_at', { ascending: false }),
      supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(4),
    ]);
    setD({ reports: reports.data || [], pets: pets.data || [], apps: apps.data || [], vols: vols.data || [], rescuers: rescuers.data || [], donations: donations.data || [], audit: log.data || [] });
  }, []);
  useEffect(() => { load(); }, [load]);

  const open = d.reports.filter((r) => ['Reported', 'Dispatched', 'Pending', 'Ongoing'].includes(r.status));
  const awaiting = open.filter((r) => r.status === 'Reported');
  const inCare = d.pets.filter((p) => p.status !== 'Adopted');
  const dogs = inCare.filter((p) => p.species === 'Dog').length, cats = inCare.filter((p) => p.species === 'Cat').length;
  const first = (profile.full_name || '').split(' ')[0];

  async function cancel(r) { await supabase.from('stray_reports').update({ status: 'Cancelled' }).eq('id', r.id); await audit(profile, `Cancelled stray report ${code(r.id)}`); load(); }
  async function dispatch(r, rescuerId) {
    const patch = rescuerId ? { status: 'Pending', rescuer_id: rescuerId } : { status: 'Dispatched', rescuer_id: null };
    await supabase.from('stray_reports').update(patch).eq('id', r.id);
    await audit(profile, rescuerId ? `Verified ${code(r.id)} and assigned a rescuer` : `Verified ${code(r.id)} and broadcast dispatch`);
    setVerify(null); load();
  }
  async function markDonation(x, status) { await supabase.from('donations').update({ status }).eq('id', x.id); await audit(profile, `${status} donation of ₱${x.amount} from ${x.donor_name || 'anonymous'}`); load(); }
  const Stat = ({ icon, n, l, s }) => <div className="statcard"><span className="ic"><Icon name={icon} size={18} /></span><div className="n">{n}</div><div><div className="l">{l}</div><small>{s}</small></div></div>;
  const Pop = ({ label, n, max }) => <div className="stack" style={{ gap: 6 }}><div className="kv"><span>{label}</span><b>{n}</b></div><div className="bar"><i style={{ width: `${max ? Math.max(3, n / max * 100) : 0}%` }} /></div></div>;

  return (
    <>
      <div className="pagehead">
        <div className="greetrow"><div><span className="eyebrow">Shelter operations</span><h1>{greet()}, {first}.</h1><p className="sub">The map and your pending-work queue come first. Here is what needs attention today.</p></div><GreetPet /></div>
        <div className="row"><button className="btn" onClick={() => downloadCsv('open-incidents.csv', open.map((r) => ({ code: code(r.id), animal: r.animal_type, condition: r.condition, barangay: r.barangay, status: r.status, reported: r.created_at })))}>Export CSV <Icon name="download" size={14} /></button>
          <Link className="btn primary" to="/admin/pets">Add intake record <Icon name="plus" size={14} /></Link></div>
      </div>
      <div className="grid g4">
        <Stat icon="pin" n={open.length} l="Open incidents" s={`${awaiting.length} to verify`} />
        <Stat icon="paw" n={inCare.length} l="Pets in care" s={`${dogs} dogs · ${cats} cats`} />
        <Stat icon="clipboard" n={d.apps.length} l="Adoption reviews" s="awaiting a decision" />
        <Stat icon="wallet" n={d.donations.length} l="Donations to verify" s="pending entries" />
      </div>

      <div className="main2">
        <div className="stack" style={{ gap: 22 }}>
          <div className="card">
            <div className="row between"><div><h3>Rescue hotspot map</h3><p className="small">{open.length} open incidents · General Santos City</p></div><Link className="small" to="/admin/map"><b>Open full map ↗</b></Link></div>
            <IncidentMap reports={open} height={340} />
            <div className="legend"><b style={{ fontSize: 10, letterSpacing: '.1em' }}>PIN KEY</b>{['Reported', 'Verified', 'Dispatched', 'Pending', 'Ongoing', 'Rescued'].map((s) => <span key={s}><i style={{ background: PIN_COLORS[s] }} />{s}</span>)}</div>
          </div>
          <div className="card">
            <div className="row between"><div><h3>Pending-work queue</h3><p className="small">Every pin has a text row here, so the list works without the map.</p></div><Link className="small" to="/admin/map"><b>View all {open.length} incidents ↗</b></Link></div>
            {open.slice(0, 6).map((r) => (
              <div className="qrow" key={r.id}><span className="ic"><Icon name={r.animal_type === 'Cat' ? 'cat' : 'paw'} size={18} /></span>
                <div className="grow"><b>{r.animal_type} · Brgy. {r.barangay}</b><p className="small">{code(r.id)} · Reported {fmtDate(r.created_at)}</p></div>
                <Pill kind={r.condition === 'Injured' ? 'red' : r.condition === 'Distressed' ? 'warn' : 'gray'}>{r.condition}</Pill>
                <Pill kind={statusKind(r.status)}>{r.status}</Pill>
                {r.status === 'Reported' ? <div className="row" style={{ gap: 6 }}><button className="btn sm primary" onClick={() => setVerify(r)}>Verify</button><button className="btn sm danger" onClick={() => cancel(r)}>Reject</button></div> : <Link className="btn sm" to="/admin/map">View</Link>}
              </div>))}
            {!open.length && <p>No open incidents.</p>}
          </div>
          <div className="card">
            <div className="row between"><div><h3>Adoption review queue</h3><p className="small">Match scores support the decision. Approval stays with AHFPG staff.</p></div><Link className="small" to="/admin/adoptions"><b>Open all applications ↗</b></Link></div>
            {d.apps.slice(0, 3).map((a) => <div className="qrow" key={a.id}><span className="avatar">{initials(a.profiles?.full_name)}</span><div className="grow"><b>{a.pets?.name} · {a.profiles?.full_name}</b><p className="small">Submitted {fmtDate(a.created_at)}</p></div>{a.match_score != null && <div style={{ textAlign: 'right' }}><b style={{ color: 'var(--blue)', fontSize: 18 }}>{a.match_score}%</b><p className="small">match</p></div>}<Link className="btn sm" to="/admin/adoptions">Review</Link></div>)}
            {!d.apps.length && <p>No applications waiting.</p>}
          </div>
          <div className="card">
            <div className="row between"><div><h3>Volunteer application queue</h3><p className="small">Approving an application creates the rescuer login.</p></div><Link className="small" to="/admin/volunteers"><b>Open all volunteers ↗</b></Link></div>
            {d.vols.slice(0, 3).map((v) => <div className="qrow" key={v.id}><span className="avatar">{initials(v.profiles?.full_name)}</span><div className="grow"><b>{v.profiles?.full_name}</b><p className="small">Submitted {fmtDate(v.created_at)} · {v.answers?.roles}</p></div><Link className="btn sm" to="/admin/volunteers">Review</Link></div>)}
            {!d.vols.length && <p>No volunteer applications waiting.</p>}
          </div>
        </div>

        <div className="stack" style={{ gap: 22 }}>
          <div className="card"><h3>Shelter population</h3><p className="small">{inCare.length} animals in care</p><Pop label="Dogs" n={dogs} max={Math.max(dogs, cats, 1)} /><Pop label="Cats" n={cats} max={Math.max(dogs, cats, 1)} /></div>
          <div className="card"><h3>Donation ledger</h3><p className="small">{d.donations.length} entries waiting for verification</p>
            {d.donations.slice(0, 3).map((x) => <div className="card tint sm" key={x.id} style={{ gap: 8 }}><div className="row between"><b>₱{x.amount} · {x.method}</b><Pill kind="warn">Pending</Pill></div><p className="small">{x.donor_name || 'Anonymous'} · {fmtDate(x.created_at)}</p><div className="row" style={{ gap: 8 }}><button className="btn sm primary" style={{ flex: 1 }} onClick={() => markDonation(x, 'Verified')}>Verify</button><button className="btn sm" style={{ flex: 1 }} onClick={() => markDonation(x, 'Rejected')}>Reject</button></div></div>)}
            {!d.donations.length && <p>Nothing to verify.</p>}</div>
          <div className="card"><div className="row between"><h3>Audit trail</h3><Link className="small" to="/admin/audit"><b>Open log ↗</b></Link></div><p className="small">Every action is logged</p>
            {d.audit.map((a) => <div className="qrow" key={a.id}><span className="ic"><Icon name="shield" size={16} /></span><div className="grow"><b>{a.action}</b><p className="small">{a.actor_name} · {fmtDate(a.created_at)}</p></div></div>)}
            {!d.audit.length && <p>No entries yet.</p>}</div>
        </div>
      </div>

      {verify && (
        <Modal onClose={() => setVerify(null)}>
          <h2>Verify and dispatch {code(verify.id)}</h2>
          {verify.photo_url && <img src={verify.photo_url} alt="" style={{ width: '100%', borderRadius: 16 }} />}
          <p>{verify.animal_type} · {verify.condition} · {verify.barangay}. {verify.description}</p>
          <button className="btn primary" onClick={() => dispatch(verify, null)}>Broadcast to all rescuers</button>
          <hr /><p className="small">Or assign directly:</p>
          {d.rescuers.map((x) => <button className="btn" key={x.id} onClick={() => dispatch(verify, x.id)}>Assign {x.full_name}</button>)}
          {!d.rescuers.length && <p className="small">No approved rescuers yet. Approve a volunteer first.</p>}
        </Modal>
      )}
    </>
  );
}
