import { Link } from 'react-router-dom';
import { tr } from '../../i18n';
import { VOLUNTEER_LABELS, cap, fmtDate, labelFor } from '../../lib';
import { Answers, Err, Pill, statusKind } from '../../components/ui';
import { useMine } from './data';

export default function VolunteerStatus() {
  const { d, error, profile } = useMine('vol');
  const v = d?.vol[0];
  const at = v ? (v.status === 'Submitted' ? 2 : 4) : 0;
  return (
    <div className="page">
      <div className="pagehead"><div><span className="eyebrow">{tr('Be a volunteer')}</span><h1>{tr('Volunteer application')}</h1><p className="sub">{tr('Check where your application stands and what happens next.')}</p></div></div>
      <Err error={error} />
      {!d ? <p>{tr('Loading…')}</p> : !v ? <div className="card"><h3>{tr('You have not applied yet')}</h3><p>{tr('Volunteers rescue strays in the field or care for the animals at the shelter.')}</p><Link className="btn primary" style={{ alignSelf: 'flex-start' }} to="/volunteer">{tr('Apply to volunteer')}</Link></div> : <>
        <div className="card">
          <div className="row between"><h2>{tr(v.answers?.roles) || tr('Volunteer')}</h2><Pill kind={statusKind(v.status)}>{tr(v.status)}</Pill></div>
          {v.status !== 'Rejected' && <div className="steps">{['Submitted', 'In review', 'Approved'].map((l, i) => <div key={l} className={i + 1 < at ? 'done' : i + 1 === at ? 'now' : ''}>{tr(l)}</div>)}</div>}
          <div className="card tint sm" style={{ gap: 6 }}>
            {v.status === 'Submitted' && <><b>{tr('The shelter is reviewing your application.')}</b><p>{tr('You do not need to do anything. Keep your phone nearby in case the shelter calls.')}</p></>}
            {v.status === 'Approved' && <><b>{tr('Welcome to the team.')}</b><p>{profile.role === 'rescuer' ? tr('You can now take dispatches. Look for Field rescue in the menu.') : tr('The shelter will contact you about your first day.')}</p></>}
            {v.status === 'Rejected' && <><b>{tr('Your application was not accepted.')}</b><p>{v.reject_reason || tr('The shelter did not leave a reason. You can contact them to ask.')}</p></>}
          </div>
          <Answers rows={[['Sent', fmtDate(v.created_at)], ['Reviewed', v.reviewed_at ? fmtDate(v.reviewed_at) : 'Not reviewed yet']]} />
          {profile.role === 'rescuer' && <Link className="btn primary" style={{ alignSelf: 'flex-start' }} to="/rescuer">{tr('Go to dispatches')}</Link>}
          {v.status === 'Rejected' && <Link className="btn primary" style={{ alignSelf: 'flex-start' }} to="/volunteer">{tr('Apply again')}</Link>}
        </div>
        <div className="card"><h3>{tr('What you answered')}</h3><Answers rows={Object.entries(v.answers || {}).filter(([, x]) => x).map(([k, x]) => [labelFor(VOLUNTEER_LABELS, k), cap(x)])} /></div>
        {d.vol.length > 1 && <div className="card"><h3>{tr('Earlier applications')}</h3>{d.vol.slice(1).map((o) => <div className="kv" key={o.id}><span>{tr(o.answers?.roles)} · {fmtDate(o.created_at)}</span><Pill kind={statusKind(o.status)}>{tr(o.status)}</Pill></div>)}</div>}
      </>}
    </div>
  );
}
