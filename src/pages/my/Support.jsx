import { useState } from 'react';
import { tr } from '../../i18n';
import { fmtDate } from '../../lib';
import { Err, Pill, statusKind } from '../../components/ui';
import DonateModal from '../../components/DonateModal';
import { useMine } from './data';

const peso = (n) => `₱${Number(n).toLocaleString()}`;

export default function Support() {
  const { d, load, error } = useMine('donations');
  const [open, setOpen] = useState(false);
  const all = d?.donations || [];
  const sum = (s) => all.filter((x) => x.status === s).reduce((t, x) => t + Number(x.amount), 0);
  return (
    <div className="page">
      <div className="pagehead"><div><span className="eyebrow">{tr('A little extra love')}</span><h1>{tr('Shelter support')}</h1><p className="sub">{tr('Help pay for food and everyday care at A Heart for Paws Gensan.')}</p></div><button className="btn primary" onClick={() => setOpen(true)}>{tr('Record a donation')}</button></div>
      <Err error={error} />
      <div className="grid g3">{[[peso(sum('Verified')), 'Received by the shelter'], [peso(sum('Pending')), 'Waiting to be checked'], [all.length, 'Donations recorded']].map(([n, l]) => <div className="card sm" key={l} style={{ gap: 4 }}><div className="stat">{n}</div><p>{tr(l)}</p></div>)}</div>
      <div className="card"><h3>{tr('How it works')}</h3><ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8 }}><li>{tr('Send your gift to the shelter by GCash or bank transfer, or bring cash.')}</li><li>{tr('Record it here with the amount and how you sent it.')}</li><li>{tr('The shelter checks that it arrived, then marks it Verified.')}</li></ol><div className="notice"><b>{tr('No payment is taken on this site.')}</b> {tr('Ask the shelter for its GCash or bank details before you send anything.')}</div></div>
      <div className="card scroll"><h3>{tr('Your donations')}</h3>{!d ? <p>{tr('Loading…')}</p> : all.length ? <table className="table"><thead><tr><th>{tr('Date')}</th><th>{tr('Amount')}</th><th>{tr('Method')}</th><th>{tr('Note')}</th><th>{tr('Status')}</th></tr></thead><tbody>{all.map((x) => <tr key={x.id}><td>{fmtDate(x.created_at)}</td><td>{peso(x.amount)}</td><td>{tr(x.method)}</td><td>{x.note || tr('None')}</td><td><Pill kind={statusKind(x.status)}>{tr(x.status)}</Pill></td></tr>)}</tbody></table> : <p>{tr('You have not recorded a donation yet.')}</p>}</div>
      {open && <DonateModal onClose={() => { setOpen(false); load(); }} />}
    </div>
  );
}
