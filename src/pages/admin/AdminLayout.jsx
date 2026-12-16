import { NavLink, Outlet } from 'react-router-dom';

const LINKS = [['/admin', 'Overview', true], ['/admin/map', 'Hotspot map'], ['/admin/pets', 'Manage pets'], ['/admin/adoptions', 'Adoption review'], ['/admin/volunteers', 'Volunteer review'], ['/admin/donations', 'Donations'], ['/admin/users', 'Users & settings'], ['/admin/audit', 'Audit log']];

export default function AdminLayout() {
  return (
    <div className="admin">
      <aside className="side">{LINKS.map(([to, l, end]) => <NavLink key={to} to={to} end={end}>{l}</NavLink>)}</aside>
      <main><Outlet /></main>
      <nav className="tabbar">{LINKS.slice(0, 5).map(([to, l, end]) => <NavLink key={to} to={to} end={end}>{l.split(' ')[0]}</NavLink>)}<NavLink to="/admin/users">More</NavLink></nav>
    </div>
  );
}
