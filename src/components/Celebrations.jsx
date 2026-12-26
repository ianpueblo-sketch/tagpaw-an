import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { tr, trLine } from '../i18n';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { cap, fmtDate, isFieldRole } from '../lib';
import { Modal } from './ui';
import { GreetPet } from './Art';

function celebrate() {
  const base = { zIndex: 70, disableForReducedMotion: true, colors: ['#16a7c5', '#0f4c81', '#f6b73c', '#e0457b', '#2e9e5c'] };
  confetti({ ...base, particleCount: 120, spread: 90, startVelocity: 45, origin: { y: 0.55 } });
  const sides = () => { confetti({ ...base, particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } }); confetti({ ...base, particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } }); };
  return [setTimeout(sides, 350), setTimeout(sides, 1100)];
}

const PET = 'pets(name,species,photo_url)';

// The newest good news this person has not seen yet, most important first.
async function findNews(uid) {
  const adoptions = () => supabase.from('adoption_applications').select(`id,meet_greet_at,${PET}`).eq('user_id', uid).eq('status', 'Approved');
  const last = (q) => q.order('created_at', { ascending: false }).limit(1);
  const [home, meet, vol] = await Promise.all([
    last(adoptions().eq('outcome', 'Adopted').is('adopted_seen_at', null)),
    last(adoptions().is('outcome', null).is('meet_greet_done_at', null).is('approved_seen_at', null)),
    last(supabase.from('volunteer_applications').select('id,answers').eq('user_id', uid).eq('status', 'Approved').is('congrats_seen_at', null)),
  ]);
  if (home.data?.[0]) return { kind: 'home', ...home.data[0] };
  if (vol.data?.[0]) return { kind: 'volunteer', ...vol.data[0] };
  if (meet.data?.[0]) return { kind: 'meet', ...meet.data[0] };
  return null;
}

function content(n) {
  const pet = n.pets?.name || 'your pet';
  if (n.kind === 'home') return { party: true, eyebrow: 'Adoption confirmed', title: (me) => `Congratulations, ${me}!`, text: `${pet} is coming home with you!`, thanks: 'Thank you for giving a rescue a forever home.', button: 'See my adoption', to: '/dashboard/applications' };
  if (n.kind === 'meet') return { eyebrow: 'Good news', title: (me) => `You are approved to meet ${pet}, ${me}!`, text: n.meet_greet_at ? `Your meet and greet is on ${fmtDate(n.meet_greet_at)}.` : 'The shelter will set a date for your meet and greet. You can see it in My applications.', thanks: 'After you meet, you can decide if you want to adopt.', button: 'View my application', to: '/dashboard/applications' };
  if (isFieldRole(n.answers)) return { party: true, eyebrow: 'You are approved', title: (me) => `Congratulations, ${me}!`, text: 'You are now a field rescuer of A Heart for Paws Gensan. You can take dispatches and help bring strays to safety.', thanks: 'Thank you for giving our rescues a helping hand.', button: 'See my dispatches', to: '/rescuer' };
  return { party: true, eyebrow: 'You are approved', title: (me) => `Congratulations, ${me}!`, text: 'You are now a shelter care volunteer of A Heart for Paws Gensan. The shelter will contact you about your first day.', thanks: 'Thank you for giving our rescues a helping hand.', button: 'View my application', to: '/dashboard/volunteer' };
}

// Shows good news once, on any page and while the site stays open.
export default function Celebrations() {
  const { profile, refresh } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [news, setNews] = useState(null);
  const uid = profile?.id;
  const check = useCallback(async () => {
    if (!uid || document.hidden) return;
    const n = await findNews(uid);
    if (n) setNews((old) => old || n);
  }, [uid]);
  useEffect(() => { check(); }, [check, pathname]);
  useEffect(() => {
    const t = setInterval(check, 30000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); };
  }, [check]);
  useEffect(() => { if (!uid) setNews(null); }, [uid]);
  useEffect(() => {
    if (!news) return undefined;
    if (news.kind === 'volunteer') refresh(); // picks up the new rescuer role without signing in again
    if (!content(news).party) return undefined;
    const timers = celebrate();
    return () => { timers.forEach(clearTimeout); confetti.reset(); };
  }, [news]); // eslint-disable-line
  if (!news || !profile) return null;
  const c = content(news);
  async function close(to) {
    await supabase.rpc(news.kind === 'volunteer' ? 'mark_congrats_seen' : 'mark_adoption_seen', { app: news.id });
    if (news.kind === 'volunteer') await refresh(); // the role may have been saved a moment after the approval
    setNews(null);
    if (to) nav(to); else check(); // there may be more good news
  }
  return (
    <Modal onClose={() => close()}>
      <div className="congrats">
        {news.pets?.photo_url ? <img className="congratsph" src={news.pets.photo_url} alt={news.pets.name} /> : <GreetPet />}
        <span className="eyebrow">{trLine(c.eyebrow)}</span>
        <h2>{trLine(c.title(cap(profile.full_name).split(' ')[0] || 'friend'))}</h2>
        <p>{trLine(c.text)}</p>
        <p><b>{trLine(c.thanks)}</b></p>
        <div className="row"><button className="btn primary" onClick={() => close(c.to)}>{trLine(c.button)}</button><button className="btn" onClick={() => close()}>{tr('Close')}</button></div>
      </div>
    </Modal>
  );
}
