import { useT } from '../i18n';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth, homeFor } from '../auth';
import { Err, PasswordInput } from '../components/ui';
import Icon from '../components/Icon';
import { HeroArt } from '../components/Art';
import logoUrl from '../assets/logo.webp';

function AuthArt() {
  const tr = useT();
  return (
    <div className="authart">
      <span className="chip2"><Icon name="heart" size={14} /> {tr('A little love. A whole new life.')}</span>
      <HeroArt />
      <div><h2>{tr('A new best friend.')}<br />{tr('A fresh beginning.')}</h2><p className="authtext">{tr('Find a companion, lend a hand, and be part of a community that puts paws first.')}</p>
        <p className="authtext" style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 18, fontSize: 'calc(14px*var(--fs))' }}><Icon name="pin" size={14} /> {tr('Rooted in General Santos. United by care.')}</p></div>
    </div>
  );
}

function Field2({ label, icon, ...p }) {
  return <label className="f">{label}{p.type === 'password' ? <PasswordInput {...p} /> : <span className="inwrap"><input {...p} />{icon && <Icon name={icon} size={16} />}</span>}</label>;
}

export function SignIn() {
  const { signIn } = useAuth();
  const nav = useNavigate();
  const tr = useT();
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
    <div className="authpage">
      <AuthArt />
      <form className="authform" onSubmit={submit}>
        <img className="authlogo" src={logoUrl} alt="TagPaw-an" />
        <span className="eyebrow">{tr('Good to see you again')}</span>
        <h1>{tr('Welcome to TagPaw-an')}</h1>
        <p>{tr('Sign in to track your adoption applications or stray reports. Rescuers and administrators sign in here too.')}</p>
        <Field2 label={tr('Email address')} icon="mail" type="email" required placeholder="you@example.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Field2 label={tr('Password')} type="password" required placeholder={tr('Enter your password')} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <Err error={error} />
        <button className="btn primary block">{tr('Sign in to portal')} <Icon name="arrow" size={16} /></button>
        <p style={{ textAlign: 'center' }}>{tr('New to our community?')} <Link to="/signup"><b>{tr('Create an account')}</b></Link></p>
        <p style={{ textAlign: 'center' }}><Link to="/">← {tr('Back to pets')}</Link></p>
      </form>
    </div>
  );
}

export function SignUp() {
  const { signUp } = useAuth();
  const nav = useNavigate();
  const tr = useT();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  async function submit(e) {
    e.preventDefault(); setError(null);
    const { data, error } = await signUp(f.email, f.password, f.name);
    if (error) return setError(error);
    if (data.session) nav('/dashboard'); else setInfo(tr('Check your email to confirm your account, then sign in.'));
  }
  return (
    <div className="authpage">
      <AuthArt />
      <form className="authform" onSubmit={submit}>
        <span className="eyebrow">{tr('Join TagPaw-an')}</span>
        <h1>{tr('Create your account')}</h1>
        <p>{tr('Report strays, save pets and apply to adopt.')}</p>
        <Field2 label={tr('Full name')} required placeholder="Alex Reyes" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Field2 label={tr('Email address')} icon="mail" type="email" required placeholder="you@example.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Field2 label={tr('Password (6+ characters)')} type="password" minLength={6} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <Err error={error} />{info && <div className="notice">{info}</div>}
        <button className="btn primary block">{tr('Create account')} <Icon name="arrow" size={16} /></button>
        <p style={{ textAlign: 'center' }}>{tr('Already have one?')} <Link to="/signin"><b>{tr('Sign in')}</b></Link></p>
      </form>
    </div>
  );
}
