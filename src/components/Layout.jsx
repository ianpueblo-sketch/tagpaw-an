import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../auth';
import { configured } from '../supabase';
import { initials } from '../lib';

export function Nav() {
  const { profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const close = () => setOpen(false);
  return (
    <header className="nav">
      <div className="wrap">
        <Link to="/" className="logo"><i />TagPaw-an</Link>
        <button className="btn sm burger" onClick={() => setOpen(!open)} aria-label="Menu">☰ Menu</button>
        <nav className={`links ${open ? 'open' : ''}`} onClick={close}>
          <NavLink className="l" to="/" end>Find pets</NavLink>
          <NavLink className="l" to="/about">About us</NavLink>
          <NavLink className="l" to="/volunteer">Be a volunteer</NavLink>
          {profile ? (
            <>
              <NavLink className="l" to={homeFor(profile.role)}>My dashboard</NavLink>
              <span className="avatar" title={profile.full_name}>{initials(profile.full_name)}</span>
              <button className="btn sm" onClick={async () => { await signOut(); nav('/'); }}>Sign out</button>
            </>
          ) : (
            <>
              <Link className="btn sm" to="/signin">Sign in</Link>
              <Link className="btn sm primary" to="/signup">Create account</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function Shell() {
  return (
    <>
      <Nav />
      {!configured && <div className="wrap" style={{ paddingTop: 16 }}><div className="err">Supabase is not configured. Copy .env.example to .env and add your project URL and anon key.</div></div>}
      <Outlet />
      <footer className="ft"><div className="wrap">TagPaw-an · A Heart for Paws Gensan Inc. · Capstone project</div></footer>
    </>
  );
}
