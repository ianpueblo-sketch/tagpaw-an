import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { tr, trLine } from '../../i18n';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { PIN_COLORS, audit, cap, code, downloadCsv, fmtDate, fmtDay, initials, maybeDuplicate } from '../../lib';
import { Pill, Thumb, Toast, statusKind } from '../../components/ui';
import Icon from '../../components/Icon';
import { GreetPet } from '../../components/Art';
import { IncidentMap } from '../../components/MapView';
import IncidentModal, { REPORT_SELECT } from '../../components/IncidentModal';

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

export default function Overview() {
  const { profile } = useAuth();
  const [d, setD] = useState({ reports: [], pets: [], apps: [], vols: [], donations: [], audit: [], checks: [] });
  const [open1, setOpen1] = useState(null);
  const [toast, setToast] = useState('');
  const load = useCallback(async () => {
    const [reports, pets, apps, vols, donations, log, checks] = await Promise.all([
      supabase.from('stray_reports').select(REPORT_SELECT).is('archived_at', null).order('created_at', { ascending: false }),
      supabase.from('pets').select('id,species,status').is('archived_at', null),
      supabase.from('adoption_applications').select('id,match_score,status,created_at,pets(name),profiles(full_name)').eq('status', 'Submitted').is('outcome', null).is('archived_at', null).order('created_at', { ascending: false }),
      supabase.from('volunteer_applications').select('id,created_at,answers,profiles(full_name)').eq('status', 'Submitted').is('archived_at', null).order('created_at'),
      supabase.from('donations').select('*').eq('status', 'Pending').order('created_at', { ascending: false }),
      supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(4),
      supabase.from('adoption_applications').select('id,follow_up_at,pets(name,species,photo_url),profiles(full_name)').eq('outcome', 'Adopted').is('follow_up_done_at', null).order('follow_up_at'),
    ]);
    setD({ reports: reports.data || [], pets: pets.data || [], apps: apps.data || [], vols: vols.data || [], donations: donations.data || [], audit: log.data || [], checks: (checks.data || []).filter((x) => x.follow_up_at) });
  }, []);
  useEffect(() => { load(); }, [load]);

  const open = d.reports.filter((r) => ['Reported', 'Dispatched', 'Pending', 'Ongoing'].includes(r.status));
  const awaiting = open.filter((r) => r.status === 'Reported');
  const inCare = d.pets.filter((p) => p.status !== 'Adopted');
  const dogs = inCare.filter((p) => p.species === 'Dog').length, cats = inCare.filter((p) => p.species === 'Cat').length;
  const first = (profile.full_name || '').split(' ')[0];

  const changed = (t) => { setToast(t); setTimeout(() => setToast(''), 2600); load(); };
  async function markDonation(x, status) { await supabase.from('donations').update({ status }).eq('id', x.id); await audit(profile, `${status} donation of ₱${x.amount} from ${x.donor_name || 'anonymous'}`); load(); }
  const today = new Date().toLocaleDateString('en-CA'), due = d.checks.filter((x) => x.follow_up_at <= today);
  const Stat = ({ icon, n, l, s }) => <div className="statcard"><span className="ic"><Icon name={icon} size={18} /></span><div className="n">{n}</div><div><div className="l">{tr(l)}</div><small>{tr(s)}</small></div></div>;
  const Pop = ({ label, n, max }) => <div className="stack" style={{ gap: 6 }}><div className="kv"><span>{tr(label)}</span><b>{n}</b></div><div className="bar"><i style={{ width: `${max ? Math.max(3, n / max * 100) : 0}%` }} /></div></div>;

  return (
    <>
      <div className="pagehead">
        <div className="greetrow"><div><span className="eyebrow">{tr('Shelter operations')}</span><h1>{tr(greet())}, {first}.</h1><p className="sub">{tr('The map and your pending-work queue come first. Here is what needs attention today.')}</p></div><GreetPet /></div>
        <div className="row"><button className="btn" onClick={() => downloadCsv('open-incidents.csv', open.map((r) => ({ code: code(r.id), animal: r.animal_type, condition: r.condition, barangay: r.barangay, status: r.status, reported: r.created_at })))}>{tr('Export CSV')} <Icon name="download" size={14} /></button>
          <Link className="btn primary" to="/admin/pets">{tr('Add intake record')} <Icon name="plus" size={14} /></Link></div>
      </div>
      <div className="grid g4">
        <Stat icon="pin" n={open.length} l={tr('Open incidents')} s={tr('{a} to verify', { a: awaiting.length })} />
        <Stat icon="paw" n={inCare.length} l={tr('Pets in care')} s={tr('{a} dogs · {b} cats', { a: dogs, b: cats })} />
        <Stat icon="clipboard" n={d.apps.length} l={tr('Adoption reviews')} s={tr('awaiting a decision')} />
        <Stat icon="wallet" n={d.donations.length} l={tr('Donations to verify')} s={tr('pending entries')} />
      </div>

      <div className="main2">
        <div className="stack" style={{ gap: 22 }}>
          <div className="card">
            <div className="row between"><div><h3>{tr('Rescue hotspot map')}</h3><p className="small">{tr('{a} open incidents · General Santos City', { a: open.length })}</p></div><Link className="small" to="/admin/map"><b>{tr('Open full map')} ↗</b></Link></div>
            <IncidentMap reports={open} onPick={setOpen1} height={340} />
            <div className="legend"><b style={{ fontSize: 'calc(12.5px*var(--fs))', letterSpacing: '.1em' }}>{tr('PIN KEY')}</b>{['Reported', 'Verified', 'Dispatched', 'Pending', 'Ongoing', 'Rescued'].map((s) => <span key={s}><i style={{ background: PIN_COLORS[s] }} />{tr(s)}</span>)}</div>
          </div>
          <div className="card">
            <div className="row between"><div><h3>{tr('Pending-work queue')}</h3><p className="small">{tr('Every pin has a text row here, so the list works without the map.')}</p></div><Link className="small" to="/admin/map"><b>{tr('View all {a} incidents ↗', { a: open.length })}</b></Link></div>
            {open.slice(0, 6).map((r) => (
              <div className="qrow" key={r.id}><Thumb pet={{ photo_url: r.photo_url, species: r.animal_type }} size={44} />
                <div className="grow"><b>{tr('{a} · Brgy. {b}', { a: tr(r.animal_type), b: r.barangay })}</b><p className="small">{tr('{a} · Reported {b}', { a: code(r.id), b: fmtDate(r.created_at) })}</p></div>
                {maybeDuplicate(r) && <Pill kind="warn">{tr('Possible duplicate')}</Pill>}
                <Pill kind={r.condition === 'Injured' ? 'red' : r.condition === 'Distressed' ? 'warn' : 'gray'}>{tr(r.condition)}</Pill>
                <Pill kind={statusKind(r.status)}>{tr(r.status)}</Pill>
                <button className="btn sm primary" onClick={() => setOpen1(r)}>{r.status === 'Reported' ? tr('Review') : tr('View')}</button>
              </div>))}
            {!open.length && <p>{tr('No open incidents.')}</p>}
          </div>
          <div className="card">
            <div className="row between"><div><h3>{tr('Adoption review queue')}</h3><p className="small">{tr('Match scores support the decision. Approval stays with AHFPG staff.')}</p></div><Link className="small" to="/admin/adoptions"><b>{tr('Open all applications')} ↗</b></Link></div>
            {d.apps.slice(0, 3).map((a) => <div className="qrow" key={a.id}><span className="avatar">{initials(a.profiles?.full_name)}</span><div className="grow"><b>{a.pets?.name} · {a.profiles?.full_name}</b><p className="small">{tr('Submitted {a}', { a: fmtDate(a.created_at) })}</p></div>{a.match_score != null && <div style={{ textAlign: 'right' }}><b style={{ color: 'var(--blue)', fontSize: 18 }}>{a.match_score}%</b><p className="small">{tr('match')}</p></div>}<Link className="btn sm" to="/admin/adoptions">{tr('Review')}</Link></div>)}
            {!d.apps.length && <p>{tr('No applications waiting.')}</p>}
          </div>
          <div className="card">
            <div className="row between"><div><h3>{tr('Volunteer application queue')}</h3><p className="small">{tr('Field rescue volunteers get dispatches once approved.')}</p></div><Link className="small" to="/admin/volunteers"><b>{tr('Open all volunteers')} ↗</b></Link></div>
            {d.vols.slice(0, 3).map((v) => <div className="qrow" key={v.id}><span className="avatar">{initials(v.profiles?.full_name)}</span><div className="grow"><b>{v.profiles?.full_name}</b><p className="small">{tr('Submitted {a} · {b}', { a: fmtDate(v.created_at), b: tr(v.answers?.roles) })}</p></div><Link className="btn sm" to="/admin/volunteers">{tr('Review')}</Link></div>)}
            {!d.vols.length && <p>{tr('No volunteer applications waiting.')}</p>}
          </div>
        </div>

        <div className="stack" style={{ gap: 22 }}>
          <div className="card"><h3>{tr('Shelter population')}</h3><p className="small">{tr('{a} animals in care', { a: inCare.length })}</p><Pop label={tr('Dogs')} n={dogs} max={Math.max(dogs, cats, 1)} /><Pop label={tr('Cats')} n={cats} max={Math.max(dogs, cats, 1)} /></div>
          <div className="card"><h3>{tr('Follow-up checks')}</h3><p className="small">{due.length ? tr('{a} due now. Ask how the adopted pet is doing.', { a: due.length }) : tr('Nothing is due today.')}</p>
            {d.checks.slice(0, 4).map((x) => <Link className="qrow" key={x.id} to={`/admin/adoptions?open=${x.id}`} style={{ color: 'inherit' }}><Thumb pet={x.pets} size={44} /><div className="grow"><b>{x.pets?.name} · {cap(x.profiles?.full_name)}</b><p className="small">{fmtDay(x.follow_up_at)}</p></div><Pill kind={x.follow_up_at <= today ? 'red' : 'gray'}>{x.follow_up_at < today ? tr('Overdue') : x.follow_up_at === today ? tr('Due today') : tr('Coming up')}</Pill></Link>)}</div>
          <div className="card"><h3>{tr('Donation ledger')}</h3><p className="small">{tr('{a} entries waiting for verification', { a: d.donations.length })}</p>
            {d.donations.slice(0, 3).map((x) => <div className="card tint sm" key={x.id} style={{ gap: 8 }}><div className="row between"><b>₱{x.amount} · {tr(x.method)}</b><Pill kind="warn">{tr('Pending')}</Pill></div><p className="small">{x.donor_name || tr('Anonymous')} · {fmtDate(x.created_at)}</p><div className="row" style={{ gap: 8 }}><button className="btn sm primary" style={{ flex: 1 }} onClick={() => markDonation(x, 'Verified')}>{tr('Verify')}</button><button className="btn sm" style={{ flex: 1 }} onClick={() => markDonation(x, 'Rejected')}>{tr('Reject')}</button></div></div>)}
            {!d.donations.length && <p>{tr('Nothing to verify.')}</p>}</div>
          <div className="card"><div className="row between"><h3>{tr('Audit trail')}</h3><Link className="small" to="/admin/audit"><b>{tr('Open log')} ↗</b></Link></div><p className="small">{tr('Every action is logged')}</p>
            {d.audit.map((a) => <div className="qrow" key={a.id}><span className="ic"><Icon name="shield" size={16} /></span><div className="grow"><b>{trLine(a.action)}</b><p className="small">{a.actor_name} · {fmtDate(a.created_at)}</p></div></div>)}
            {!d.audit.length && <p>{tr('No entries yet.')}</p>}</div>
        </div>
      </div>

      {open1 && <IncidentModal report={open1} onClose={() => setOpen1(null)} onChanged={changed} />}
      <Toast text={toast} />
    </>
  );
}
