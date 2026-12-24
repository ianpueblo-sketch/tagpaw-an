import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { addCode, drop, noSignal, sendReport, waiting } from '../outbox';
import { useView } from '../i18n';
import Icon from './Icon';

// Sends the reports that were saved on this device as soon as there is a signal again.
export default function ReportSender() {
  const { profile, loading } = useAuth();
  const nav = useNavigate();
  const { tr, lang } = useView();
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
      <div className="grow"><b>{tr('Your saved report was sent')}</b><p className="small">{tr('Tracking code')}: <b>{sent.code}</b></p></div>
      <button className="btn sm primary" onClick={() => { setSent(null); nav(sent.uid ? '/dashboard/reports' : `/track/${sent.code}`); }}>{tr('See status')}</button><button className="btn sm" onClick={() => setSent(null)}>{tr('Close')}</button></div>);
  if (!items.length) return null;
  const locked = items.every((x) => x.uid && x.uid !== uid);
  return (
    <div className="waitbar" role="status"><Icon name="pin" size={16} />
      {problem ? <><span>{tr('A saved report could not be sent.')} {problem.text}</span><button className="linkbtn" onClick={() => { if (window.confirm(tr('Delete this saved report?'))) { drop(problem.ref); setProblem(null); } }}>{tr('Delete it')}</button></>
        : <span>{items.length === 1 && lang === 'en' ? '1 report is saved on this device.' : lang === 'en' ? `${items.length} reports are saved on this device.` : tr('{n} saved on this device, not sent yet.', { n: items.length })} {locked ? <Link to="/signin"><b>{tr('Sign in to send it.')}</b></Link> : tr('We will send it when you are online. Keep this page open.')}</span>}</div>);
}
