import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { BARANGAYS } from '../lib';
import { Field, Chips, Err } from '../components/ui';

export default function Volunteer() {
  const { profile } = useAuth();
  const [f, setF] = useState({ roles: 'Field rescue', availability: 'Weekends', barangay: BARANGAYS[0], transport: '', experience: '', reason: '' });
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);
  async function submit(e) {
    e.preventDefault(); setError(null);
    const { error } = await supabase.from('volunteer_applications').insert({ user_id: profile.id, answers: f });
    if (error) setError(error); else setDone(true);
  }
  return (
    <div className="wrap stack" style={{ paddingTop: 40, maxWidth: 680 }}>
      <span className="eyebrow">Be a volunteer</span><h1>Help animals in your barangay</h1>
      <p>Approved volunteers become field rescuers and can claim dispatches from the shelter.</p>
      {!profile ? <div className="card"><p>Please sign in to apply.</p><Link className="btn primary" to="/signin">Sign in</Link></div>
        : done ? <div className="card"><h2>Application sent</h2><p>The shelter will review it. Track it in your dashboard under Volunteer application.</p><Link className="btn primary" to="/dashboard">Go to dashboard</Link></div>
        : <form className="card" onSubmit={submit}>
          <Field label="How would you like to help?"><Chips items={['Field rescue', 'Shelter care', 'Events']} value={f.roles} onChange={(v) => setF({ ...f, roles: v })} /></Field>
          <Field label="Availability"><Chips items={['Weekdays', 'Weekends', 'Evenings', 'Off-hours']} value={f.availability} onChange={(v) => setF({ ...f, availability: v })} /></Field>
          <Field label="Barangay"><select value={f.barangay} onChange={(e) => setF({ ...f, barangay: e.target.value })}>{BARANGAYS.map((b) => <option key={b}>{b}</option>)}</select></Field>
          <Field label="Transport"><input value={f.transport} onChange={(e) => setF({ ...f, transport: e.target.value })} placeholder="Motorcycle, car, none" /></Field>
          <Field label="Experience"><textarea value={f.experience} onChange={(e) => setF({ ...f, experience: e.target.value })} /></Field>
          <Field label="Why do you want to volunteer?"><textarea required value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
          <Err error={error} /><button className="btn primary">Apply to volunteer</button>
        </form>}
    </div>
  );
}
