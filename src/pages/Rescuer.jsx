import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { code, fmtDate } from '../lib';
import { Pill, statusKind, Toast } from '../components/ui';
import { IncidentMap } from '../components/MapView';

export default function Rescuer() {
  const { profile } = useAuth();
  const [rows, setRows] = useState([]);
  const [sel, setSel] = useState(null);
  const [toast, setToast] = useState('');
  const load = useCallback(async () => {
    const { data } = await supabase.from('stray_reports').select('*, contact:report_contacts(name,phone)').is('archived_at', null).in('status', ['Dispatched', 'Pending', 'Ongoing', 'Rescued']).order('created_at', { ascending: false });
    setRows(data || []);
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);
  const say = (t) => { setToast(t); setTimeout(() => setToast(''), 2500); };

  async function claim(r) {
    const { data, error } = await supabase.rpc('claim_dispatch', { report: r.id });
    if (error) return say(error.message);
    say(data ? 'Dispatch claimed' : 'Another rescuer claimed it first');
    await load(); setSel(null);
  }
  async function setStatus(r, status) {
    const { error } = await supabase.from('stray_reports').update({ status }).eq('id', r.id);
    if (error) return say(error.message);
    say(`Marked ${status}`); await load(); setSel((s) => s && { ...s, status });
  }
  const open = rows.filter((r) => r.status === 'Dispatched' && !r.rescuer_id);
  const mine = rows.filter((r) => r.rescuer_id === profile.id);
  const Item = ({ r }) => (
    <div className="item" onClick={() => setSel(r)}>
      <div className="grow"><b>{code(r.id)} · {r.animal_type}</b><p className="small">{r.condition} · {r.barangay} · {fmtDate(r.created_at)}</p></div>
      <Pill kind={statusKind(r.status)}>{r.status}</Pill>
    </div>
  );

  if (sel) {
    const r = rows.find((x) => x.id === sel.id) || sel;
    const mineNow = r.rescuer_id === profile.id;
    return (
      <div className="wrap stack" style={{ paddingTop: 24, maxWidth: 720 }}>
        <button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setSel(null)}>← Dispatches</button>
        <div className="card">
          <div className="row between"><h2>{code(r.id)} · {r.animal_type}</h2><Pill kind={statusKind(r.status)}>{r.status}</Pill></div>
          {r.photo_url && <img src={r.photo_url} alt="Reported animal" style={{ width: '100%', borderRadius: 20 }} />}
          <div className="kv"><span>Condition</span><b>{r.condition}</b></div>
          <div className="kv"><span>Barangay</span><b>{r.barangay}</b></div>
          <div className="kv"><span>Address</span><b>{r.address || '—'}</b></div>
          <div className="kv"><span>Reported</span><b>{fmtDate(r.created_at)}</b></div>
          {r.contact && <div className="kv"><span>Reporter</span><b>{r.contact.name} · <a href={`tel:${r.contact.phone}`}>{r.contact.phone}</a></b></div>}
          {r.description && <p>{r.description}</p>}
          <IncidentMap reports={[r]} height={240} />
          {r.lat != null && <a className="btn" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}`}>Open route in Maps</a>}
          {r.status === 'Dispatched' && !r.rescuer_id && <button className="btn primary" onClick={() => claim(r)}>Claim dispatch</button>}
          {mineNow && r.status === 'Pending' && <button className="btn primary" onClick={() => setStatus(r, 'Ongoing')}>Mark ongoing</button>}
          {mineNow && r.status === 'Ongoing' && <button className="btn primary" onClick={() => setStatus(r, 'Rescued')}>Mark rescued</button>}
        </div>
        <Toast text={toast} />
      </div>
    );
  }
  return (
    <div className="wrap stack" style={{ paddingTop: 32 }}>
      <div><span className="eyebrow">Field rescuer</span><h1>Dispatches</h1><p>First rescuer to claim a dispatch gets the case.</p></div>
      <div className="card"><h3>Open dispatches ({open.length})</h3>{open.map((r) => <Item key={r.id} r={r} />)}{!open.length && <p>Nothing open right now.</p>}</div>
      <div className="card"><h3>My cases ({mine.length})</h3>{mine.map((r) => <Item key={r.id} r={r} />)}{!mine.length && <p>You have not claimed any dispatch yet.</p>}</div>
      <IncidentMap reports={[...open, ...mine]} />
      <Toast text={toast} />
    </div>
  );
}
