import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth, homeFor } from './auth';
import { tr, useView } from './i18n';
import { Shell } from './components/Layout';
import Celebrations from './components/Celebrations';
import ReportSender from './components/ReportSender';
import Report from './pages/Report';
import Track from './pages/Track';
import DispatchAlert from './components/DispatchAlert';
import AppFrame from './components/AppFrame';
import Home from './pages/Home';
import { Forgot, Reset, SignIn, SignUp } from './pages/Auth';
import About from './pages/About';
import Volunteer from './pages/Volunteer';
import PetProfile from './pages/PetProfile';
import Quiz from './pages/Quiz';
import Results from './pages/Results';
import Apply from './pages/Apply';
import Dashboard from './pages/Dashboard';
import Applications from './pages/my/Applications';
import Saved from './pages/my/Saved';
import Reports from './pages/my/Reports';
import VolunteerStatus from './pages/my/VolunteerStatus';
import Support from './pages/my/Support';
import Archive from './pages/admin/Archive';
import Rescuer from './pages/Rescuer';
import AdminLayout from './pages/admin/AdminLayout';
import Overview from './pages/admin/Overview';
import HotspotMap from './pages/admin/HotspotMap';
import ManagePets from './pages/admin/ManagePets';
import AdoptionReview from './pages/admin/AdoptionReview';
import VolunteerReview from './pages/admin/VolunteerReview';
import Donations from './pages/admin/Donations';
import UsersSettings from './pages/admin/UsersSettings';
import AuditLog from './pages/admin/AuditLog';

function Guard({ roles, children }) {
  const { profile, session, loading } = useAuth();
  if (loading) return <div className="wrap" style={{ padding: 40 }}>{tr('Loading…')}</div>;
  if (!session) return <Navigate to="/signin" replace />;
  if (!profile) return <div className="wrap" style={{ padding: 40 }}>{navigator.onLine ? 'Loading profile…' : <div className="card"><h2>{tr('You are offline')}</h2><p>{tr('Your dashboard opens again when you are online. You can still write a stray report now.')}</p><Link className="btn primary" to="/report">{tr('Report a stray')}</Link></div>}</div>;
  if (!profile.active) return <div className="wrap" style={{ padding: 40 }}><div className="err">{tr('This account is deactivated. Contact the shelter.')}</div></div>;
  if (roles && !roles.includes(profile.role)) return <Navigate to={homeFor(profile.role)} replace />;
  return children;
}

export default function App() {
  useView(); // redraw every page when the language or text size changes
  return (
    <>
    <Celebrations />
    <DispatchAlert />
    <ReportSender />
    <Routes>
      <Route element={<Shell />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/forgot" element={<Forgot />} />
        <Route path="/reset" element={<Reset />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/volunteer" element={<Volunteer />} />
        <Route path="/report" element={<Report />} />
        <Route path="/track" element={<Track />} />
        <Route path="/track/:code" element={<Track />} />
        <Route path="/pets/:id" element={<PetProfile />} />
        <Route path="/quiz" element={<Guard roles={['user', 'rescuer']}><Quiz /></Guard>} />
        <Route path="/results" element={<Guard roles={['user', 'rescuer']}><Results /></Guard>} />
        <Route path="/apply/:id" element={<Guard roles={['user', 'rescuer']}><Apply /></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
      <Route element={<Guard><AppFrame /></Guard>}>
        <Route path="/dashboard" element={<Guard roles={['user', 'rescuer']}><Dashboard /></Guard>} />
        <Route path="/dashboard/applications" element={<Guard roles={['user', 'rescuer']}><Applications /></Guard>} />
        <Route path="/dashboard/saved" element={<Guard roles={['user', 'rescuer']}><Saved /></Guard>} />
        <Route path="/dashboard/reports" element={<Guard roles={['user', 'rescuer']}><Reports /></Guard>} />
        <Route path="/dashboard/volunteer" element={<Guard roles={['user', 'rescuer']}><VolunteerStatus /></Guard>} />
        <Route path="/dashboard/support" element={<Guard roles={['user', 'rescuer']}><Support /></Guard>} />
        <Route path="/rescuer" element={<Guard roles={['rescuer']}><Rescuer /></Guard>} />
        <Route path="/admin" element={<Guard roles={['admin']}><AdminLayout /></Guard>}>
          <Route index element={<Overview />} />
          <Route path="map" element={<HotspotMap />} />
          <Route path="pets" element={<ManagePets />} />
          <Route path="adoptions" element={<AdoptionReview />} />
          <Route path="volunteers" element={<VolunteerReview />} />
          <Route path="donations" element={<Donations />} />
          <Route path="users" element={<UsersSettings />} />
          <Route path="archive" element={<Archive />} />
          <Route path="audit" element={<AuditLog />} />
        </Route>
      </Route>
    </Routes>
    </>
  );
}
