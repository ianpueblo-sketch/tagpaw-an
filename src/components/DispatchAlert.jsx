import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tr } from '../i18n';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import Icon from './Icon';

const EVERY = 20000; // checks every 20 seconds while the site is open

// Tells a field rescuer, on any page, that a new dispatch is open or was assigned to them.
export default function DispatchAlert() {
  const { profile } = useAuth();
  const nav = useNavigate();
  const [fresh, setFresh] = useState([]);
  const uid = profile?.role === 'rescuer' ? profile.id : null;
  const memory = useRef(null); // used when the browser does not allow storage
  const key = `tagpaw-dispatch-seen-${uid}`;
  const seen = useCallback(() => { try { return JSON.parse(localStorage.getItem(key)) || memory.current || []; } catch { return memory.current || []; } }, [key]);
  const check = useCallback(async () => {
    if (!uid) return;
    const { data } = await supabase.from('stray_reports').select('id,animal_type,condition,barangay,status,rescuer_id').is('archived_at', null).in('status', ['Dispatched', 'Pending']);
    if (!data) return;
    const old = seen();
    setFresh(data.filter((r) => !old.includes(r.id) && (r.rescuer_id === uid || (r.status === 'Dispatched' && !r.rescuer_id))));
  }, [uid, seen]);
  useEffect(() => {
    if (!uid) { setFresh([]); return undefined; }
    check();
    const t = setInterval(check, EVERY);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); };
  }, [uid, check]);
  if (!uid || !fresh.length) return null;
  function close(go) {
    const all = [...seen(), ...fresh.map((r) => r.id)].slice(-200);
    memory.current = all;
    try { localStorage.setItem(key, JSON.stringify(all)); } catch { /* kept in memory */ }
    setFresh([]);
    if (go) nav('/rescuer');
  }
  const r = fresh[0], mine = r.rescuer_id === uid;
  return (
    <div className="alertbar" role="alert">
      <span className="ic"><Icon name="pin" size={18} /></span>
      <div className="grow"><b>{fresh.length > 1 ? tr('{a} new dispatches', { a: fresh.length }) : mine ? tr('A dispatch was assigned to you') : tr('New dispatch')}</b>
        <p className="small">{fresh.length > 1 ? tr('Open the list to see them.') : `${tr(r.animal_type)} · ${tr(r.condition)} · ${r.barangay}`}</p></div>
      <button className="btn sm primary" onClick={() => close(true)}>{tr('View')}</button>
      <button className="btn sm" onClick={() => close(false)}>{tr('Close')}</button>
    </div>
  );
}
