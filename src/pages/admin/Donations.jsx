import { useCallback, useEffect, useState } from 'react';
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
      <div className="row between"><div><span className="eyebrow">Donation ledger</span><h1>Donations</h1><p>Kept for now. The adviser has not finalised donations, so this is not part of the use case diagrams.</p></div>
        <button className="btn" onClick={() => downloadCsv('donations.csv', rows.map((r) => ({ donor: r.donor_name, amount: r.amount, method: r.method, status: r.status, date: r.created_at })))}>Export CSV</button></div>
      <div className="card sm"><div className="stat">₱{total.toLocaleString()}</div><p>Verified total</p></div>
      <div className="card scroll"><table className="table"><thead><tr><th>Donor</th><th>Amount</th><th>Method</th><th>Date</th><th>Status</th><th /></tr></thead><tbody>
        {rows.map((d) => <tr key={d.id}><td>{d.donor_name || 'Anonymous'}</td><td>₱{d.amount}</td><td>{d.method}</td><td>{fmtDate(d.created_at)}</td><td><Pill kind={statusKind(d.status)}>{d.status}</Pill></td>
          <td>{d.status === 'Pending' && <div className="row"><button className="btn sm primary" onClick={() => mark(d, 'Verified')}>Verify</button><button className="btn sm danger" onClick={() => mark(d, 'Rejected')}>Reject</button></div>}</td></tr>)}
        {!rows.length && <tr><td colSpan="6">No donations yet.</td></tr>}</tbody></table></div>
    </>
  );
}
