import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { audit, code, fmtDate } from '../../lib';
import { Modal, Pill, statusKind } from '../../components/ui';

export default function Overview() {
  const { profile } = useAuth();
  const [d, setD] = useState({ reports: [], pets: [], apps: [], vols: [], rescuers: [] });
  const [verify, setVerify] = useState(null);
  const load = useCallback(async () => {
    const [reports, pets, apps, vols, rescuers] = await Promise.all([
      supabase.from('stray_reports').select('*').order('created_at', { ascending: false }),
      supabase.from('pets').select('id,status'),
      supabase.from('adoption_applications').select('id').eq('status', 'Submitted'),
      supabase.from('volunteer_applications').select('id').eq('status', 'Submitted'),
      supabase.from('profiles').select('id,full_name').eq('role', 'rescuer').eq('active', true),
    ]);
    setD({ reports: reports.data || [], pets: pets.data || [], apps: apps.data || [], vols: vols.data || [], rescuers: rescuers.data || [] });
  }, []);
  useEffect(() => { load(); }, [load]);

  const pending = d.reports.filter((r) => r.status === 'Reported');
  const active = d.reports.filter((r) => ['Dispatched', 'Pending', 'Ongoing'].includes(r.status));

  async function cancel(r) {
    await supabase.from('stray_reports').update({ status: 'Cancelled' }).eq('id', r.id);
    await audit(profile, `Cancelled stray report ${code(r.id)}`); load();
  }
  async function dispatch(r, rescuerId) {
    const patch = rescuerId ? { status: 'Pending', rescuer_id: rescuerId } : { status: 'Dispatched', rescuer_id: null };
    await supabase.from('stray_reports').update(patch).eq('id', r.id);
    await audit(profile, rescuerId ? `Verified ${code(r.id)} and assigned a rescuer` : `Verified ${code(r.id)} and broadcast dispatch`);
    setVerify(null); load();
  }

  return (
    <>
      <div><span className="eyebrow">Overview</span><h1>Shelter dashboard</h1></div>
      <div className="grid g3">
        {[['Reports to verify', pending.length], ['Active rescues', active.length], ['Pets ready for adoption', d.pets.filter((p) => p.status === 'Ready for Adoption').length], ['Adoption applications', d.apps.length], ['Volunteer applications', d.vols.length]].map(([l, n]) => <div className="card sm" key={l}><div className="stat">{n}</div><p>{l}</p></div>)}
      </div>
      <div className="card">
        <h2>Verify stray reports</h2><p>Verify a report, then broadcast it to all rescuers or assign one.</p>
        <div className="scroll"><table className="table"><thead><tr><th>Report</th><th>Animal</th><th>Condition</th><th>Barangay</th><th>Reported</th><th /></tr></thead><tbody>
          {pending.map((r) => <tr key={r.id}><td><b>{code(r.id)}</b></td><td>{r.animal_type}</td><td>{r.condition}</td><td>{r.barangay}</td><td>{fmtDate(r.created_at)}</td>
            <td><div className="row"><button className="btn sm primary" onClick={() => setVerify(r)}>Verify</button><button className="btn sm danger" onClick={() => cancel(r)}>Reject</button></div></td></tr>)}
          {!pending.length && <tr><td colSpan="6">No reports awaiting review.</td></tr>}
        </tbody></table></div>
      </div>
      <div className="card"><h2>Active rescues</h2>
        {active.map((r) => <div className="kv" key={r.id}><span>{code(r.id)} · {r.animal_type} · {r.barangay}</span><Pill kind={statusKind(r.status)}>{r.status}</Pill></div>)}
        {!active.length && <p>No active rescues.</p>}</div>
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
