import { useCallback, useEffect, useState } from 'react';
import { tr } from '../../i18n';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { audit, downloadCsv, fmtDate } from '../../lib';
import { Pill, statusKind } from '../../components/ui';

export default function Donations() {
  const { profile } = useAuth();
  const [rows, setRows] = useState([]);
  const load = useCallback(async () => { const { data } = await supabase.from('donations').select('*').order('created_at', { ascending: false }); setRows(data || []); }, []);
  useEffect(() => { load(); }, [load]);
  async function mark(d, status) {
    await supabase.from('donations').update({ status }).eq('id', d.id);
    await audit(profile, `${status} donation of ₱${d.amount} from ${d.donor_name || 'anonymous'}`); load();
  }
  const total = rows.filter((r) => r.status === 'Verified').reduce((s, r) => s + Number(r.amount), 0);
  return (
    <>
      <div className="row between"><div><span className="eyebrow">{tr('Donation ledger')}</span><h1>{tr('Donations')}</h1><p>{tr('Kept for now. The adviser has not finalised donations, so this is not part of the use case diagrams.')}</p></div>
        <button className="btn" onClick={() => downloadCsv('donations.csv', rows.map((r) => ({ donor: r.donor_name, amount: r.amount, method: r.method, status: r.status, date: r.created_at })))}>{tr('Export CSV')}</button></div>
      <div className="card sm"><div className="stat">₱{total.toLocaleString()}</div><p>{tr('Verified total')}</p></div>
      <div className="card scroll"><table className="table"><thead><tr><th>{tr('Donor')}</th><th>{tr('Amount')}</th><th>{tr('Method')}</th><th>{tr('Date')}</th><th>{tr('Status')}</th><th /></tr></thead><tbody>
        {rows.map((d) => <tr key={d.id}><td>{d.donor_name || tr('Anonymous')}</td><td>₱{d.amount}</td><td>{tr(d.method)}</td><td>{fmtDate(d.created_at)}</td><td><Pill kind={statusKind(d.status)}>{tr(d.status)}</Pill></td>
          <td>{d.status === 'Pending' && <div className="row"><button className="btn sm primary" onClick={() => mark(d, 'Verified')}>{tr('Verify')}</button><button className="btn sm danger" onClick={() => mark(d, 'Rejected')}>{tr('Reject')}</button></div>}</td></tr>)}
        {!rows.length && <tr><td colSpan="6">{tr('No donations yet.')}</td></tr>}</tbody></table></div>
    </>
  );
}
