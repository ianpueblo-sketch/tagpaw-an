import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth, homeFor } from './auth';
import { Shell } from './components/Layout';
import AppFrame from './components/AppFrame';
import Home from './pages/Home';
import { SignIn, SignUp } from './pages/Auth';
import About from './pages/About';
import Volunteer from './pages/Volunteer';
import PetProfile from './pages/PetProfile';
import Quiz from './pages/Quiz';
import Results from './pages/Results';
import Apply from './pages/Apply';
import Dashboard from './pages/Dashboard';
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
  if (loading) return <div className="wrap" style={{ padding: 40 }}>Loading…</div>;
  if (!session) return <Navigate to="/signin" replace />;
  if (!profile) return <div className="wrap" style={{ padding: 40 }}>Loading profile…</div>;
  if (!profile.active) return <div className="wrap" style={{ padding: 40 }}><div className="err">This account is deactivated. Contact the shelter.</div></div>;
  if (roles && !roles.includes(profile.role)) return <Navigate to={homeFor(profile.role)} replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/volunteer" element={<Volunteer />} />
        <Route path="/pets/:id" element={<PetProfile />} />
        <Route path="/quiz" element={<Guard roles={['user']}><Quiz /></Guard>} />
        <Route path="/results" element={<Guard roles={['user']}><Results /></Guard>} />
        <Route path="/apply/:id" element={<Guard roles={['user']}><Apply /></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
      <Route element={<Guard><AppFrame /></Guard>}>
        <Route path="/dashboard" element={<Guard roles={['user']}><Dashboard /></Guard>} />
        <Route path="/rescuer" element={<Guard roles={['rescuer']}><Rescuer /></Guard>} />
        <Route path="/admin" element={<Guard roles={['admin']}><AdminLayout /></Guard>}>
          <Route index element={<Overview />} />
          <Route path="map" element={<HotspotMap />} />
          <Route path="pets" element={<ManagePets />} />
          <Route path="adoptions" element={<AdoptionReview />} />
          <Route path="volunteers" element={<VolunteerReview />} />
          <Route path="donations" element={<Donations />} />
          <Route path="users" element={<UsersSettings />} />
          <Route path="audit" element={<AuditLog />} />
        </Route>
      </Route>
    </Routes>
  );
}
