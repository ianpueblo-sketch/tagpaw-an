import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth, homeFor } from '../auth';
import { configured } from '../supabase';
import Icon, { Logo } from './Icon';

export function Nav() {
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <header className="nav">
      <div className="wrap">
        <Link to="/"><Logo /></Link>
        <button className="iconbtn burger" onClick={() => setOpen(!open)} aria-label="Menu"><Icon name="menu" /></button>
        <nav className={`links ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
          <NavLink className="l" to="/" end>Find a pet</NavLink>
          <NavLink className="l" to="/about">About us</NavLink>
          <NavLink className="l" to="/volunteer">Be a volunteer</NavLink>
          <NavLink className="l" to="/track">Track a report</NavLink>
          {profile
            ? <Link className="btn dark" to={homeFor(profile.role)}>My dashboard <Icon name="up" size={14} /></Link>
            : <Link className="btn dark" to="/signin">Sign In <Icon name="up" size={14} /></Link>}
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="ft"><div className="wrap">
      <Link to="/"><Logo /></Link><span>For the love of paws. For a kinder community.</span><Link to="/about">Contact the shelter</Link>
    </div></footer>
  );
}

export function Shell() {
  return (
    <>
      <Nav />
      {!configured && <div className="wrap" style={{ paddingTop: 16 }}><div className="err">Supabase is not configured. Copy .env.example to .env and add your project URL and key.</div></div>}
      <Outlet />
      <PublicFooter />
    </>
  );
}
