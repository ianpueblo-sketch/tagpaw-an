import { useNavigate } from 'react-router-dom';
import ReportForm from '../components/ReportForm';

// A page of its own, so the link can be shared with people who have no account
export default function Report() {
  const nav = useNavigate();
  return <div className="wrap" style={{ paddingTop: 32, maxWidth: 720 }}><div className="card"><ReportForm onClose={() => nav('/')} /></div></div>;
}
