import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useT } from '../i18n';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { BARANGAYS, VOLUNTEER_ROLES, fmtDay } from '../lib';
import { Field, Group, Chips, Err, Pill, statusKind } from '../components/ui';

export default function Volunteer() {
  const { profile } = useAuth();
  const tr = useT();
  const [f, setF] = useState({ roles: '', experience: '', experienceDetails: '', availability: '', phone: '', barangay: '', transport: '', reason: '' });
  const [last, setLast] = useState(undefined); // undefined while loading
  const [done, setDone] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  useEffect(() => {
    if (!profile) return;
    supabase.from('volunteer_applications').select('id,status,created_at').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(1).then(({ data }) => setLast(data?.[0] || null));
  }, [profile]);
  const missing = [!f.roles && 'role', !f.experience && 'experience', !f.availability && 'availability', !f.phone.trim() && 'phone', !f.barangay && 'barangay', !f.transport && 'transport', !f.reason.trim() && 'reason'].filter(Boolean);
  async function submit(e) {
    e.preventDefault(); setTried(true); setError(null);
    if (missing.length) return;
    const answers = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
    const { error } = await supabase.from('volunteer_applications').insert({ user_id: profile.id, answers });
    if (error) setError(error); else setDone(true);
  }
  const opts = (a) => a.map((x) => [x, tr(x)]);
  const role = VOLUNTEER_ROLES[f.roles];
  return (
    <div className="wrap stack" style={{ paddingTop: 40, maxWidth: 720 }}>
      <span className="eyebrow">{tr('Be a volunteer')}</span><h1>{tr('Help animals in your barangay')}</h1>
      <p>{tr('Tell us how you want to help. The shelter reviews every application, and you can follow yours in your dashboard.')}</p>
      {!profile ? <div className="card"><p>{tr('Please sign in to apply.')}</p><Link className="btn primary" to="/signin">{tr('Sign in')}</Link></div>
        : done ? <div className="card"><h2>{tr('Application sent')}</h2><p>{tr('The shelter will review it. You can check its status any time.')}</p><Link className="btn primary" to="/dashboard/volunteer">{tr('View application status')}</Link></div>
        : last === undefined ? <p>{tr('Loading…')}</p>
        : last && last.status !== 'Rejected' ? <div className="card"><div className="row"><h2>{tr('You already applied')}</h2><Pill kind={statusKind(last.status)}>{tr(last.status)}</Pill></div><p>{tr('You sent your application on {date}.', { date: fmtDay(last.created_at) })}</p>{profile.role !== 'admin' && <Link className="btn primary" to="/dashboard/volunteer">{tr('View application status')}</Link>}</div>
        : <form className="card" onSubmit={submit} noValidate>
          {last && <div className="notice">{tr('Your last application was not accepted. You can send a new one.')}</div>}
          <Group label={tr('How would you like to help?')} hint={role && tr(role.about)}><Chips items={opts(Object.keys(VOLUNTEER_ROLES))} value={f.roles} onChange={(v) => setF((o) => ({ ...o, roles: v, experience: '' }))} /></Group>
          <Group label={tr('Experience')} hint={tr(role ? 'Choose what fits you best.' : 'Choose how you would like to help first.')}>{role && <Chips items={opts(role.experience)} value={f.experience} onChange={set('experience')} />}</Group>
          {f.experience && f.experience !== 'No experience yet' && <Field label={tr('Tell us more about it (optional)')}><textarea value={f.experienceDetails} onChange={(e) => set('experienceDetails')(e.target.value)} /></Field>}
          <Group label={tr('Availability')}><Chips items={opts(['Weekdays', 'Weekends', 'Evenings', 'Any time'])} value={f.availability} onChange={set('availability')} /></Group>
          <div className="formgrid">
            <Field label={tr('Phone')}><input type="tel" value={f.phone} onChange={(e) => set('phone')(e.target.value)} placeholder="0917 000 0000" /></Field>
            <Field label={tr('Barangay')}><select value={f.barangay} onChange={(e) => set('barangay')(e.target.value)}><option value="">{tr('Choose a barangay')}</option>{BARANGAYS.map((b) => <option key={b}>{b}</option>)}</select></Field>
          </div>
          <Group label={tr('Transport')}><Chips items={opts(['Motorcycle', 'Car', 'Bicycle', 'None'])} value={f.transport} onChange={set('transport')} /></Group>
          <Field label={tr('Why do you want to volunteer?')}><textarea value={f.reason} onChange={(e) => set('reason')(e.target.value)} /></Field>
          {tried && missing.length > 0 && <div className="err" role="alert">{tr('Still needed: {list}.', { list: missing.map((x) => tr(x)).join(', ') })}</div>}
          <Err error={error} /><button className="btn primary">{tr('Apply to volunteer')}</button>
        </form>}
    </div>
  );
}
