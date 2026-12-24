import { useT } from '../i18n';
import { useState } from 'react';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { Modal, Field, Group, Chips, Err } from './ui';

export default function DonateModal({ onClose }) {
  const { profile } = useAuth();
  const tr = useT();
  const [f, setF] = useState({ amount: 500, method: 'GCash', note: '', donor_name: profile?.full_name || '' });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);
  async function submit(e) {
    e.preventDefault(); setError(null);
    const { error } = await supabase.from('donations').insert({ ...f, amount: Number(f.amount), user_id: profile?.id ?? null });
    if (error) setError(error); else setSent(true);
  }
  if (sent) return <Modal onClose={onClose}><h2>{tr('Thank you')}</h2><p>{tr('Your donation is recorded as Pending. The shelter verifies it once they receive it.')}</p><button className="btn primary" onClick={onClose}>{tr('Done')}</button></Modal>;
  return (
    <Modal onClose={onClose}>
      <h2>{tr('Support our shelter')}</h2>
      <p>{tr('Send your gift to the shelter by GCash or bank transfer, then record it here so the shelter can verify it.')}</p>
      <form className="stack" style={{ gap: 14 }} onSubmit={submit}>
        <Field label={tr('Amount (PHP)')}><input type="number" min="1" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Chips items={[100, 500, 1000, 2500].map((n) => [n, `₱${n}`])} value={Number(f.amount)} onChange={(n) => setF({ ...f, amount: n })} />
        <Group label={tr('Method')}><Chips items={['GCash', 'Bank transfer', 'Cash at shelter'].map((x) => [x, tr(x)])} value={f.method} onChange={(m) => setF({ ...f, method: m })} /></Group>
        <Field label={tr('Your name')}><input value={f.donor_name} onChange={(e) => setF({ ...f, donor_name: e.target.value })} /></Field>
        <Field label={tr('Note (optional)')}><textarea value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        <Err error={error} />
        <div className="row"><button className="btn primary">{tr('Record donation')}</button><button type="button" className="btn" onClick={onClose}>{tr('Cancel')}</button></div>
      </form>
    </Modal>
  );
}
