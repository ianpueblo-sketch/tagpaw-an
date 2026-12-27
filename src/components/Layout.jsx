import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth, homeFor } from '../auth';
import { ViewBar, useT } from '../i18n';
import { configured } from '../supabase';
import Icon, { Logo } from './Icon';

export function Nav() {
  const { profile } = useAuth();
  const tr = useT();
  const [open, setOpen] = useState(false);
  const { key } = useLocation();
  useEffect(() => setOpen(false), [key]); // the phone menu closes when a page opens
  return (
    <header className="nav">
      <div className="wrap">
        <Link to="/"><Logo /></Link>
        <button className="iconbtn burger" onClick={() => setOpen(!open)} aria-label={tr('Menu')}><Icon name="menu" /></button>
        <nav className={`links ${open ? 'open' : ''}`}>
          <NavLink className="l" to="/" end>{tr('Find a pet')}</NavLink>
          <NavLink className="l" to="/about">{tr('About us')}</NavLink>
          <NavLink className="l" to="/volunteer">{tr('Be a volunteer')}</NavLink>
          <NavLink className="l" to="/track">{tr('Track a report')}</NavLink>
          {profile
            ? <Link className="btn dark" to={homeFor(profile.role)}>{tr('My dashboard')} <Icon name="up" size={14} /></Link>
            : <Link className="btn dark" to="/signin">{tr('Sign In')} <Icon name="up" size={14} /></Link>}
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  const tr = useT();
  return (
    <footer className="ft"><div className="wrap">
      <Link to="/"><Logo /></Link><span>{tr('For the love of paws. For a kinder community.')}</span><Link to="/about">{tr('Contact the shelter')}</Link>
    </div></footer>
  );
}

function OfflineNote() {
  const tr = useT();
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => { const f = () => setOn(navigator.onLine); window.addEventListener('online', f); window.addEventListener('offline', f); return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); }; }, []);
  return on ? null : <div className="wrap" style={{ paddingTop: 16 }}><div className="notice" role="status">{tr('You are offline. You can still write a stray report, and we will send it when you are online.')}</div></div>;
}

export function Shell() {
  return (
    <>
      <ViewBar />
      <Nav />
      <OfflineNote />
      {!configured && <div className="wrap" style={{ paddingTop: 16 }}><div className="err">Supabase is not configured. Copy .env.example to .env and add your project URL and key.</div></div>}
      <Outlet />
      <PublicFooter />
    </>
  );
}
