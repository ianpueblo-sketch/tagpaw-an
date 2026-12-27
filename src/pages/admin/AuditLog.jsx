import { useEffect, useState } from 'react';
import { tr, trLine } from '../../i18n';
import { supabase } from '../../supabase';
import { downloadCsv, fmtDate } from '../../lib';

export default function AuditLog() {
  const [rows, setRows] = useState([]);
  useEffect(() => { supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(500).then(({ data }) => setRows(data || [])); }, []);
  return (
    <>
      <div className="row between"><div><h1>{tr('Audit log')}</h1><p>{tr('Who changed what')}</p></div>
        <button className="btn" onClick={() => downloadCsv('audit-log.csv', rows.map((r) => ({ when: r.created_at, who: r.actor_name, action: r.action })))}>{tr('Export CSV')}</button></div>
      <div className="card scroll"><table className="table"><thead><tr><th>{tr('When')}</th><th>{tr('Who')}</th><th>{tr('Action')}</th></tr></thead><tbody>
        {rows.map((r) => <tr key={r.id}><td>{fmtDate(r.created_at)}</td><td>{r.actor_name}</td><td>{trLine(r.action)}</td></tr>)}
        {!rows.length && <tr><td colSpan="3">{tr('No entries yet.')}</td></tr>}</tbody></table></div>
    </>
  );
}
