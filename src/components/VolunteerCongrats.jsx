import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { cap, isFieldRole } from '../lib';
import { Modal } from './ui';
import { GreetPet } from './Art';

function celebrate() {
  const base = { zIndex: 70, disableForReducedMotion: true, colors: ['#16a7c5', '#0f4c81', '#f6b73c', '#e0457b', '#2e9e5c'] };
  confetti({ ...base, particleCount: 120, spread: 90, startVelocity: 45, origin: { y: 0.55 } });
  const sides = () => { confetti({ ...base, particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } }); confetti({ ...base, particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } }); };
  return [setTimeout(sides, 350), setTimeout(sides, 1100)];
}

// Looks for a newly approved volunteer application, on every page and while the site stays open.
export default function VolunteerCongrats() {
  const { profile, refresh } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [app, setApp] = useState(null);
  const uid = profile?.id;
  const check = useCallback(async () => {
    if (!uid || document.hidden) return;
    const { data } = await supabase.from('volunteer_applications').select('id,answers').eq('user_id', uid).eq('status', 'Approved').is('congrats_seen_at', null).order('created_at', { ascending: false }).limit(1);
    if (data?.[0]) setApp((old) => (old?.id === data[0].id ? old : data[0]));
  }, [uid]);
  useEffect(() => { check(); }, [check, pathname]);
  useEffect(() => {
    const t = setInterval(check, 30000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); };
  }, [check]);
  useEffect(() => { if (!uid) setApp(null); }, [uid]);
  useEffect(() => {
    if (!app) return undefined;
    refresh(); // picks up the new rescuer role without signing in again
    const timers = celebrate();
    return () => { timers.forEach(clearTimeout); confetti.reset(); };
  }, [app]); // eslint-disable-line
  if (!app || !profile) return null;
  const field = isFieldRole(app.answers);
  async function close(to) {
    const id = app.id;
    await supabase.rpc('mark_congrats_seen', { app: id });
    await refresh(); // the role may have been saved a moment after the approval
    setApp(null);
    if (to) nav(to);
  }
  return (
    <Modal onClose={() => close()}>
      <div className="congrats">
        <GreetPet />
        <span className="eyebrow">You are approved</span>
        <h2>Congratulations, {cap(profile.full_name).split(' ')[0] || 'friend'}!</h2>
        <p>{field ? 'You are now a field rescuer of A Heart for Paws Gensan. You can take dispatches and help bring strays to safety.' : 'You are now a shelter care volunteer of A Heart for Paws Gensan. The shelter will contact you about your first day.'}</p>
        <p><b>Thank you for giving our rescues a helping hand.</b></p>
        <div className="row"><button className="btn primary" onClick={() => close(field ? '/rescuer' : '/dashboard/volunteer')}>{field ? 'See my dispatches' : 'View my application'}</button><button className="btn" onClick={() => close()}>Close</button></div>
      </div>
    </Modal>
  );
}
