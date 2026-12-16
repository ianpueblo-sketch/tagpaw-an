import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth, homeFor } from '../auth';
import { Field, Err } from '../components/ui';

export function SignIn() {
  const { signIn } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  async function submit(e) {
    e.preventDefault(); setError(null);
    const { data, error } = await signIn(f.email, f.password);
    if (error) return setError(error);
    const { data: p } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
    nav(homeFor(p?.role));
  }
  return (
    <div className="wrap" style={{ maxWidth: 460, paddingTop: 48 }}>
      <form className="card" onSubmit={submit}>
        <span className="eyebrow">Welcome back</span><h2>Sign in</h2>
        <p>Adopters, field rescuers and shelter administrators all sign in here. You land on the right dashboard for your role.</p>
        <Field label="Email"><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password"><input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <Err error={error} />
        <button className="btn primary block">Sign in</button>
        <p className="small">New here? <Link to="/signup">Create an account</Link></p>
      </form>
    </div>
  );
}

export function SignUp() {
  const { signUp } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  async function submit(e) {
    e.preventDefault(); setError(null);
    const { data, error } = await signUp(f.email, f.password, f.name);
    if (error) return setError(error);
    if (data.session) nav('/dashboard'); else setInfo('Check your email to confirm your account, then sign in.');
  }
  return (
    <div className="wrap" style={{ maxWidth: 460, paddingTop: 48 }}>
      <form className="card" onSubmit={submit}>
        <span className="eyebrow">Join TagPaw-an</span><h2>Create account</h2>
        <Field label="Full name"><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Email"><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password (6+ characters)"><input type="password" minLength={6} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <Err error={error} />{info && <div className="notice">{info}</div>}
        <button className="btn primary block">Create account</button>
        <p className="small">Already have one? <Link to="/signin">Sign in</Link></p>
      </form>
    </div>
  );
}
