import { useEffect, useState } from 'react';
import { supabase } from '../../supabase';
import { downloadCsv, fmtDate } from '../../lib';

export default function AuditLog() {
  const [rows, setRows] = useState([]);
  useEffect(() => { supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(500).then(({ data }) => setRows(data || [])); }, []);
  return (
    <>
      <div className="row between"><div><span className="eyebrow">Audit log</span><h1>Who changed what</h1></div>
        <button className="btn" onClick={() => downloadCsv('audit-log.csv', rows.map((r) => ({ when: r.created_at, who: r.actor_name, action: r.action })))}>Export CSV</button></div>
      <div className="card scroll"><table className="table"><thead><tr><th>When</th><th>Who</th><th>Action</th></tr></thead><tbody>
        {rows.map((r) => <tr key={r.id}><td>{fmtDate(r.created_at)}</td><td>{r.actor_name}</td><td>{r.action}</td></tr>)}
        {!rows.length && <tr><td colSpan="3">No entries yet.</td></tr>}</tbody></table></div>
    </>
  );
}
