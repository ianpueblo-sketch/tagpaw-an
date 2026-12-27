import { useT } from '../i18n';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { emailLink, supabase } from '../supabase';
import { noSignal } from '../outbox';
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
        <h1>{tr('Welcome to TagPaw-an').replace('w-an', 'w-\u2060an')}</h1>
        <p>{tr('Sign in to track your adoption applications or stray reports. Rescuers and administrators sign in here too.')}</p>
        <Field2 label={tr('Email address')} icon="mail" type="email" required placeholder="you@example.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Field2 label={tr('Password')} type="password" required placeholder={tr('Enter your password')} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <p style={{ textAlign: 'right' }}><Link to="/forgot"><b>{tr('Forgot password?')}</b></Link></p>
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

// Step 1: ask for the link. The answer is the same whether or not the email has an account.
export function Forgot() {
  const { sendReset } = useAuth();
  const tr = useT();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);
  async function submit(e) {
    e.preventDefault(); setError(null); setBusy(true);
    const { error } = await sendReset(email.trim());
    setBusy(false);
    if (!error) return setSent(true);
    setError(new Error(tr(noSignal(error) ? 'There is no signal. Please try again when you are online.' : error.status === 429 ? 'Too many tries. Please wait a while, then try again.' : 'We could not send the email. Please try again later, or contact the shelter.')));
  }
  return (
    <div className="authpage">
      <AuthArt />
      <form className="authform" onSubmit={submit}>
        <img className="authlogo" src={logoUrl} alt="TagPaw-an" />
        {sent ? <><h1>{tr('Check your email')}</h1><p role="status">{tr('If {email} has an account, we sent a link to it. Open the link to make a new password. If you do not see it, look in Spam.', { email: email.trim() })}</p>
          <button type="button" className="btn block" onClick={() => setSent(false)}>{tr('Use a different email')}</button></>
          : <><h1>{tr('Forgot your password?')}</h1><p>{tr('Type the email you used for your account. We will send you a link to make a new password.')}</p>
            <Field2 label={tr('Email address')} icon="mail" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Err error={error} /><button className="btn primary block" disabled={busy}>{tr(busy ? 'Sending…' : 'Send the link')}</button></>}
        <p style={{ textAlign: 'center' }}><Link to="/signin">← {tr('Back to sign in')}</Link></p>
      </form>
    </div>
  );
}

// Step 2: the email link opens this page. It works only right after opening a valid link.
export function Reset() {
  const { loading, session, profile, setPassword } = useAuth();
  const nav = useNavigate();
  const tr = useT();
  const [f, setF] = useState({ a: '', b: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);
  async function submit(e) {
    e.preventDefault(); setError(null);
    if (f.a !== f.b) return setError(new Error(tr('The two passwords are not the same.')));
    setBusy(true);
    const { error } = await setPassword(f.a);
    setBusy(false);
    if (error) return setError(new Error(noSignal(error) ? tr('There is no signal. Please try again when you are online.') : error.code === 'same_password' ? tr('Please choose a password you have not used before.') : error.message));
    emailLink.recovery = false; setDone(true);
  }
  return (
    <div className="authpage">
      <AuthArt />
      <form className="authform" onSubmit={submit}>
        <img className="authlogo" src={logoUrl} alt="TagPaw-an" />
        {loading ? <p>{tr('Loading…')}</p>
          : done ? <><h1>{tr('Your password is changed')}</h1><p role="status">{tr('Use the new password the next time you sign in.')}</p><button type="button" className="btn primary block" onClick={() => nav(homeFor(profile?.role))}>{tr('Go to my dashboard')}</button></>
            : emailLink.recovery && session ? <><h1>{tr('Make a new password')}</h1><p>{session.user?.email}</p>
              <Field2 label={tr('New password (6+ characters)')} type="password" minLength={6} required autoComplete="new-password" value={f.a} onChange={(e) => setF({ ...f, a: e.target.value })} />
              <Field2 label={tr('Type it again')} type="password" minLength={6} required autoComplete="new-password" value={f.b} onChange={(e) => setF({ ...f, b: e.target.value })} />
              <Err error={error} /><button className="btn primary block" disabled={busy}>{tr('Save new password')}</button></>
              : <><h1>{tr('This link does not work anymore')}</h1><p>{tr('It may be old, or it was used already. Ask for a new link and open the newest email.')}</p><Link className="btn primary block" to="/forgot">{tr('Send a new link')}</Link><p style={{ textAlign: 'center' }}><Link to="/signin">← {tr('Back to sign in')}</Link></p></>}
      </form>
    </div>
  );
}
