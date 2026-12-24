import { useT } from '../i18n';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../supabase';
import { REPORT_AT, REPORT_MEANS, REPORT_STEPS, fmtDate } from '../lib';
import { myCodes, noSignal } from '../outbox';
import { Err, Field, Pill, statusKind } from '../components/ui';

export default function Track() {
  const { code } = useParams();
  const nav = useNavigate();
  const tr = useT();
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
      <div><span className="eyebrow">{tr('Stray reports')}</span><h1>{tr('Track a report')}</h1><p>{tr('Type the code you got after you sent the report.')}</p></div>
      <form className="card" onSubmit={go}><Field label={tr('Tracking code')}><input className="codein" value={v} maxLength={12} autoCapitalize="characters" autoComplete="off" placeholder={tr('8 letters and numbers')} onChange={(e) => setV(e.target.value)} /></Field>
        <button className="btn primary" style={{ alignSelf: 'flex-start' }} disabled={!v.trim()}>{tr('See the status')}</button></form>
      <Err error={error && tr(error.message || String(error))} />
      {code && r === false && <div className="card"><h3>{tr('We could not find that code')}</h3><p>{tr('Check each letter and number, then try again. Codes never have the letters I, L or O, or the numbers 0 and 1.')}</p></div>}
      {r && <div className="card"><div className="row between"><h2>{tr(r.animal_type)} · {r.barangay}</h2><Pill kind={statusKind(r.status)}>{tr(r.status)}</Pill></div>
        <p>{tr(REPORT_MEANS[r.status])}</p>
        {r.status !== 'Cancelled' && <div className="steps">{REPORT_STEPS.map((l, i) => <div key={l} className={i + 1 < REPORT_AT[r.status] ? 'done' : i + 1 === REPORT_AT[r.status] ? 'now' : ''}>{tr(l)}</div>)}</div>}
        <p className="small">{tr('Sent {date}', { date: fmtDate(r.sent_at) })} · {tr('Last update {date}', { date: fmtDate(r.updated_at) })}</p></div>}
      {mine.length > 0 && <div className="card tint"><h3>{tr('Sent from this device')}</h3>{mine.map((x) => <Link className="qrow" key={x.code} to={`/track/${x.code}`} style={{ color: 'inherit' }}><div className="grow"><b>{tr(x.animal)} · {x.barangay}</b><p className="small">{x.code} · {fmtDate(x.at)}</p></div><b className="small">{tr('See status')}</b></Link>)}</div>}
      <p className="small">{tr('Saw another animal?')} <Link to="/report"><b>{tr('Report a stray')}</b></Link></p>
    </div>
  );
}
