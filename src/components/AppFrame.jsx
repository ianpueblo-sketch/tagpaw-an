import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BigText, LanguageMenu, tr } from '../i18n';
import { useAuth } from '../auth';
import { supabase } from '../supabase';
import { initials } from '../lib';
import Icon, { Logo } from './Icon';

const ROLE_LABEL = { user: 'Community member', rescuer: 'Field rescuer', admin: 'Shelter administrator' };

function useAdminCounts(enabled, path) {
  const [c, setC] = useState({});
  useEffect(() => {
    if (!enabled) return undefined;
    const n = (q) => q.then(({ count }) => count || 0);
    const load = () => Promise.all([

      n(supabase.from('stray_reports').select('id', { count: 'exact', head: true }).is('archived_at', null).in('status', ['Reported', 'Dispatched', 'Pending', 'Ongoing'])),
      n(supabase.from('adoption_applications').select('id', { count: 'exact', head: true }).eq('status', 'Submitted').is('outcome', null).is('archived_at', null)),
      n(supabase.from('volunteer_applications').select('id', { count: 'exact', head: true }).eq('status', 'Submitted').is('archived_at', null)),
      n(supabase.from('donations').select('id', { count: 'exact', head: true }).eq('status', 'Pending')),
    ]).then(([map, adopt, vol, don]) => setC({ map, adopt, vol, don }));
    load();
    const t = setInterval(load, 30000); // new reports and applications show without a reload
    return () => clearInterval(t);
  }, [enabled, path]);
  return c;
}

export default function AppFrame() {
  const { profile, signOut } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const counts = useAdminCounts(profile?.role === 'admin', useLocation().pathname);
  const role = profile?.role;
  const first = (profile?.full_name || '').split(' ')[0];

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
      { to: '/admin/archive', icon: 'archive', label: 'Archive' },
      { to: '/admin/audit', icon: 'doc', label: 'Audit log' },
    ] },
  ] : [
    { title: 'Your TagPaw-an', items: [
      { to: '/dashboard', icon: 'overview', label: 'Overview', end: true },
      { to: '/dashboard/applications', icon: 'clipboard', label: 'My applications' },
      { to: '/dashboard/saved', icon: 'heart', label: 'Saved pets' },
      { to: '/dashboard/reports', icon: 'pin', label: 'My stray reports' },
      { to: '/dashboard/volunteer', icon: 'users', label: 'Volunteer application' },
      { to: '/dashboard/support', icon: 'wallet', label: 'Shelter support' },
    ] },
    ...(role === 'rescuer' ? [{ title: 'Field rescue', items: [{ to: '/rescuer', icon: 'map', label: 'Dispatches', end: true }] }] : []),
  ];

  return (
    <div className="appframe">
      <header className="topbar">
        <button className="iconbtn burger2" onClick={() => setOpen(!open)} aria-label={tr('Menu')}><Icon name="menu" /></button>
        <Link to="/"><Logo /></Link>
        <div className="loc"><Icon name="pin" size={14} />{tr('A Heart for Paws Gensan')}</div>
        <LanguageMenu />
        <div className="who">
          <span className="avatar round">{initials(profile?.full_name)}</span>
          <div className="whotext"><b>{profile?.full_name || tr('Account')}</b><span>{tr(ROLE_LABEL[role])}</span></div>
          <button className="btn sm" aria-label={tr('Log Out')} onClick={async () => { await signOut(); nav('/'); }}><Icon name="logout" size={14} /><span className="hide-sm">{tr('Log Out')}</span></button>
        </div>
      </header>
      <div className="shell2">
        <aside className={`sidenav ${open ? 'open' : ''}`}>
          <LanguageMenu />
          {groups.map((g) => (
            <div key={g.title} className="navgroup">
              <div className="navtitle">{tr(g.title)}</div>
              {g.items.map((i) => (
                <NavLink key={i.label} to={i.to} end={i.end} className="navitem" onClick={() => setOpen(false)}>
                  <Icon name={i.icon} size={16} /><span>{tr(i.label)}</span>{i.count > 0 && <em>{i.count}</em>}
                </NavLink>
              ))}
            </div>
          ))}
          <div className="navgroup"><hr />
            <Link to="/" className="navitem"><Icon name="paw" size={16} /><span>{role === 'admin' ? tr('Public site') : tr('Find a pet')}</span><Icon name="up" size={12} /></Link>
            <BigText />
          </div>
          {role !== 'admin' && <div className="helpbox"><Icon name="heart" size={18} /><b>{tr('We\'re here to help.')}</b><p>{tr('Questions about adopting or a report you shared? Reach out to the shelter.')}</p></div>}
        </aside>
        {open && <div className="scrim" role="presentation" onClick={() => setOpen(false)} />}
        <main className="app-main"><Outlet context={{ first }} /></main>
      </div>
      <footer className="appfoot"><span>{tr('For the love of paws. For a kinder community.')}</span><span>{tr('Privacy & terms')}</span></footer>
    </div>
  );
}
