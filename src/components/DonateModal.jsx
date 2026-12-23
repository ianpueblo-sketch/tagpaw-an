import { useState } from 'react';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { Modal, Field, Group, Chips, Err } from './ui';

export default function DonateModal({ onClose }) {
  const { profile } = useAuth();
  const [f, setF] = useState({ amount: 500, method: 'GCash', note: '', donor_name: profile?.full_name || '' });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);
  async function submit(e) {
    e.preventDefault(); setError(null);
    const { error } = await supabase.from('donations').insert({ ...f, amount: Number(f.amount), user_id: profile?.id ?? null });
    if (error) setError(error); else setSent(true);
  }
  if (sent) return <Modal onClose={onClose}><h2>Thank you</h2><p>Your donation is recorded as Pending. The shelter verifies it once they receive it.</p><button className="btn primary" onClick={onClose}>Done</button></Modal>;
  return (
    <Modal onClose={onClose}>
      <h2>Support our shelter</h2>
      <p>Send your gift to the shelter by GCash or bank transfer, then record it here so the shelter can verify it.</p>
      <form className="stack" style={{ gap: 14 }} onSubmit={submit}>
        <Field label="Amount (PHP)"><input type="number" min="1" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Chips items={[100, 500, 1000, 2500].map((n) => [n, `₱${n}`])} value={Number(f.amount)} onChange={(n) => setF({ ...f, amount: n })} />
        <Group label="Method"><Chips items={['GCash', 'Bank transfer', 'Cash at shelter']} value={f.method} onChange={(m) => setF({ ...f, method: m })} /></Group>
        <Field label="Your name"><input value={f.donor_name} onChange={(e) => setF({ ...f, donor_name: e.target.value })} /></Field>
        <Field label="Note (optional)"><textarea value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        <Err error={error} />
        <div className="row"><button className="btn primary">Record donation</button><button type="button" className="btn" onClick={onClose}>Cancel</button></div>
      </form>
    </Modal>
  );
}
