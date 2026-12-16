import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { supabase } from '../supabase';
import { initials } from '../lib';
import Icon, { Logo } from './Icon';

const ROLE_LABEL = { user: 'Community member', rescuer: 'Field rescuer', admin: 'Shelter administrator' };

function useAdminCounts(enabled) {
  const [c, setC] = useState({});
  useEffect(() => {
    if (!enabled) return;
    const n = (q) => q.then(({ count }) => count || 0);
    Promise.all([
      n(supabase.from('stray_reports').select('id', { count: 'exact', head: true }).in('status', ['Reported', 'Dispatched', 'Pending', 'Ongoing'])),
      n(supabase.from('adoption_applications').select('id', { count: 'exact', head: true }).eq('status', 'Submitted')),
      n(supabase.from('volunteer_applications').select('id', { count: 'exact', head: true }).eq('status', 'Submitted')),
      n(supabase.from('donations').select('id', { count: 'exact', head: true }).eq('status', 'Pending')),
    ]).then(([map, adopt, vol, don]) => setC({ map, adopt, vol, don }));
  }, [enabled]);
  return c;
}

export default function AppFrame() {
  const { profile, signOut } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const counts = useAdminCounts(profile?.role === 'admin');
  const role = profile?.role;
  const first = (profile?.full_name || '').split(' ')[0];

  const scrollTo = (id) => () => { setOpen(false); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const groups = role === 'admin' ? [
    { title: 'Shelter operations', items: [
      { to: '/admin', icon: 'overview', label: 'Overview', end: true },
      { to: '/admin/map', icon: 'map', label: 'Hotspot map', count: counts.map },
      { to: '/admin/pets', icon: 'paw', label: 'Manage pets' },
      { to: '/admin/adoptions', icon: 'clipboard', label: 'Adoption review', count: counts.adopt },
      { to: '/admin/volunteers', icon: 'users', label: 'Volunteer review', count: counts.vol },
      { to: '/admin/donations', icon: 'wallet', label: 'Donation ledger', count: counts.don },
    ] },
    { title: 'Administration', items: [
      { to: '/admin/users', icon: 'sliders', label: 'Users & settings' },
      { to: '/admin/audit', icon: 'doc', label: 'Audit log' },
    ] },
  ] : role === 'rescuer' ? [
    { title: 'Field rescue', items: [{ to: '/rescuer', icon: 'pin', label: 'Dispatches', end: true }] },
  ] : [
    { title: 'Your TagPaw-an', items: [
      { to: '/dashboard', icon: 'overview', label: 'Overview', end: true },
      { on: scrollTo('applications'), icon: 'clipboard', label: 'My applications' },
      { on: scrollTo('saved'), icon: 'heart', label: 'Saved pets' },
      { on: scrollTo('reports'), icon: 'pin', label: 'My stray reports' },
      { on: scrollTo('support'), icon: 'wallet', label: 'Shelter support' },
    ] },
  ];

  return (
    <div className="appframe">
      <header className="topbar">
        <button className="iconbtn burger2" onClick={() => setOpen(!open)} aria-label="Menu"><Icon name="menu" /></button>
        <Link to="/"><Logo /></Link>
        <div className="loc"><Icon name="pin" size={14} />A Heart for Paws Gensan Inc.</div>
        <div className="who">
          <span className="avatar round">{initials(profile?.full_name)}</span>
          <div className="whotext"><b>{profile?.full_name || 'Account'}</b><span>{ROLE_LABEL[role]}</span></div>
          <button className="btn sm" onClick={async () => { await signOut(); nav('/'); }}><Icon name="logout" size={14} /><span className="hide-sm">Log Out</span></button>
        </div>
      </header>
      <div className="shell2">
        <aside className={`sidenav ${open ? 'open' : ''}`}>
          {groups.map((g) => (
            <div key={g.title} className="navgroup">
              <div className="navtitle">{g.title}</div>
              {g.items.map((i) => i.to ? (
                <NavLink key={i.label} to={i.to} end={i.end} className="navitem" onClick={() => setOpen(false)}>
                  <Icon name={i.icon} size={16} /><span>{i.label}</span>{i.count > 0 && <em>{i.count}</em>}
                </NavLink>
              ) : (
                <button key={i.label} className="navitem" onClick={i.on}><Icon name={i.icon} size={16} /><span>{i.label}</span></button>
              ))}
            </div>
          ))}
          <div className="navgroup"><hr />
            <Link to="/" className="navitem"><Icon name="paw" size={16} /><span>{role === 'admin' ? 'Public site' : 'Find a pet'}</span><Icon name="up" size={12} /></Link>
          </div>
          {role === 'user' && <div className="helpbox"><Icon name="heart" size={18} /><b>We're here to help.</b><p>Questions about adopting or a report you shared? Reach out to the shelter.</p></div>}
        </aside>
        {open && <div className="scrim" onClick={() => setOpen(false)} />}
        <main className="app-main"><Outlet context={{ first }} /></main>
      </div>
      <footer className="appfoot"><span>For the love of paws. For a kinder community.</span><span>Privacy &amp; terms</span></footer>
    </div>
  );
}
