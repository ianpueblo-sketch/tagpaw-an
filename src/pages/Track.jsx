import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../supabase';
import { REPORT_AT, REPORT_MEANS, REPORT_STEPS, fmtDate } from '../lib';
import { myCodes, noSignal } from '../outbox';
import { Err, Field, Pill, statusKind } from '../components/ui';

export default function Track() {
  const { code } = useParams();
  const nav = useNavigate();
  const [v, setV] = useState(code || '');
  const [r, setR] = useState(null);
  const [error, setError] = useState(null);
  const mine = myCodes().filter((x) => x.code !== code);
  const load = useCallback(async () => {
    if (!code) return;
    const { data, error } = await supabase.rpc('track_report', { code });
    if (error) return setError(noSignal(error) ? new Error('There is no signal. Please try again when you are online.') : error);
    setError(null); setR(data?.[0] || false);
  }, [code]);
  useEffect(() => { setR(null); setV(code || ''); load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load, code]);
  const go = (e) => { e.preventDefault(); const c = v.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c) nav(`/track/${c}`); };
  return (
    <div className="wrap stack" style={{ paddingTop: 40, maxWidth: 760 }}>
      <div><span className="eyebrow">Stray reports</span><h1>Track a report</h1><p>Type the code you got after you sent the report.</p></div>
      <form className="card" onSubmit={go}><Field label="Tracking code"><input className="codein" value={v} maxLength={12} autoCapitalize="characters" autoComplete="off" placeholder="8 letters and numbers" onChange={(e) => setV(e.target.value)} /></Field>
        <button className="btn primary" style={{ alignSelf: 'flex-start' }} disabled={!v.trim()}>See the status</button></form>
      <Err error={error} />
      {code && r === false && <div className="card"><h3>We could not find that code</h3><p>Check each letter and number, then try again. Codes never have the letters I, L or O, or the numbers 0 and 1.</p></div>}
      {r && <div className="card"><div className="row between"><h2>{r.animal_type} · {r.barangay}</h2><Pill kind={statusKind(r.status)}>{r.status}</Pill></div>
        <p>{REPORT_MEANS[r.status]}</p>
        {r.status !== 'Cancelled' && <div className="steps">{REPORT_STEPS.map((l, i) => <div key={l} className={i + 1 < REPORT_AT[r.status] ? 'done' : i + 1 === REPORT_AT[r.status] ? 'now' : ''}>{l}</div>)}</div>}
        <p className="small">Sent {fmtDate(r.sent_at)} · Last update {fmtDate(r.updated_at)}</p></div>}
      {mine.length > 0 && <div className="card tint"><h3>Sent from this device</h3>{mine.map((x) => <Link className="qrow" key={x.code} to={`/track/${x.code}`} style={{ color: 'inherit' }}><div className="grow"><b>{x.animal} · {x.barangay}</b><p className="small">{x.code} · {fmtDate(x.at)}</p></div><b className="small">See status</b></Link>)}</div>}
      <p className="small">Saw another animal? <Link to="/report"><b>Report a stray</b></Link></p>
    </div>
  );
}
