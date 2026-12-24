import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { addCode, drop, noSignal, sendReport, waiting } from '../outbox';
import Icon from './Icon';

// Sends the reports that were saved on this device as soon as there is a signal again.
export default function ReportSender() {
  const { profile, loading } = useAuth();
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const [sent, setSent] = useState(null);
  const [problem, setProblem] = useState(null);
  const busy = useRef(false);
  const uid = profile?.id || null;
  const work = useCallback(async () => {
    const all = await waiting();
    setItems(all);
    if (busy.current || loading || !navigator.onLine) return;
    busy.current = true;
    try {
      for (const x of all) {
        if (x.uid && x.uid !== uid) continue; // sent only from the account that wrote it
        try {
          const code = await sendReport(x);
          addCode({ code, animal: x.fields.animal_type, barangay: x.fields.barangay, at: x.at });
          await drop(x.ref);
          setSent({ code, uid: x.uid }); setProblem(null);
        } catch (e) { if (!noSignal(e)) setProblem({ ref: x.ref, text: e.message || String(e) }); }
      }
    } finally { busy.current = false; }
    setItems(await waiting());
  }, [uid, loading]);
  useEffect(() => {
    work();
    const t = setInterval(work, 30000);
    window.addEventListener('online', work); window.addEventListener('tagpaw-outbox', work);
    return () => { clearInterval(t); window.removeEventListener('online', work); window.removeEventListener('tagpaw-outbox', work); };
  }, [work]);

  if (sent) return (
    <div className="alertbar ok" role="status"><span className="ic"><Icon name="pin" size={18} /></span>
      <div className="grow"><b>Your saved report was sent</b><p className="small">Tracking code: <b>{sent.code}</b></p></div>
      <button className="btn sm primary" onClick={() => { setSent(null); nav(sent.uid ? '/dashboard/reports' : `/track/${sent.code}`); }}>See status</button><button className="btn sm" onClick={() => setSent(null)}>Close</button></div>);
  if (!items.length) return null;
  const locked = items.every((x) => x.uid && x.uid !== uid);
  return (
    <div className="waitbar" role="status"><Icon name="pin" size={16} />
      {problem ? <><span>A saved report could not be sent. {problem.text}</span><button className="linkbtn" onClick={() => { if (window.confirm('Delete this saved report?')) { drop(problem.ref); setProblem(null); } }}>Delete it</button></>
        : <span>{items.length === 1 ? '1 report is' : `${items.length} reports are`} saved on this device. {locked ? <>Please <Link to="/signin"><b>sign in</b></Link> to send it.</> : 'We will send it when you are online. Keep this page open.'}</span>}</div>);
}
