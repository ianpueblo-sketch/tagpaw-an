import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { APPLY_SECTIONS, exclusion, getWeights, matchPet } from '../lib';
import { Chips, Err, Field, Group, Modal, Thumb } from '../components/ui';

export default function Apply() {
  const { id } = useParams();
  const { profile, session } = useAuth();
  const nav = useNavigate();
  const form = useRef(null);
  const [pet, setPet] = useState(null);
  const [test, setTest] = useState(null);
  const [dup, setDup] = useState(false);
  const [f, setF] = useState({ fullName: profile.full_name || '', phone: profile.phone || '', email: session?.user?.email || '' });
  const [agree, setAgree] = useState({ visit: false, truth: false });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase.from('pets').select('*').eq('id', id).maybeSingle().then(({ data }) => setPet(data || false));
    supabase.from('compatibility_tests').select('answers').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(1).then(({ data }) => setTest(data?.[0]?.answers || null));
    supabase.from('adoption_applications').select('id,status,outcome').eq('user_id', profile.id).eq('pet_id', id).then(({ data }) => setDup((data || []).some((a) => a.status !== 'Rejected' && !a.outcome)));
  }, [id, profile.id]);

  const shown = (q) => !q.when || q.when(f);
  const bad = (q) => {
    const v = String(f[q.k] ?? '').trim();
    if (!shown(q)) return false;
    if (!v) return !q.optional;
    if (q.type === 'tel') return v.replace(/\D/g, '').length < 7;
    if (q.type === 'email') return !/^\S+@\S+\.\S+$/.test(v);
    if (q.type === 'number') return !(Number(v) >= (q.k === 'children' ? 0 : 1) && Number(v) <= 120);
    return false;
  };
  const missing = APPLY_SECTIONS.flatMap((s) => s.fields).filter(bad);
  const blocked = missing.length || !agree.visit || !agree.truth;

  async function submit(e) {
    e.preventDefault(); setTried(true); setError(null);
    if (blocked) { setTimeout(() => form.current?.querySelector('.need')?.scrollIntoView({ behavior: 'smooth', block: 'center' })); return; }
    setBusy(true);
    const answers = Object.fromEntries(APPLY_SECTIONS.flatMap((s) => s.fields).filter((q) => shown(q) && String(f[q.k] ?? '').trim()).map((q) => [q.k, String(f[q.k]).trim()]));
    const m = test ? matchPet(test, pet, await getWeights()) : { score: null, breakdown: null };
    const { error } = await supabase.from('adoption_applications').insert({ user_id: profile.id, pet_id: id, answers, match_score: m.score, breakdown: m.breakdown });
    setBusy(false);
    if (error) setError(error); else setSent(true);
  }
  if (pet === null) return <div className="wrap" style={{ padding: 40 }}>Loading…</div>;
  if (!pet || pet.archived_at || pet.status !== 'Ready for Adoption') return <div className="wrap" style={{ padding: 40 }}><div className="card"><h2>This pet is not open for adoption right now</h2><Link className="btn primary" to="/">See pets waiting for a home</Link></div></div>;
  if (dup && !sent) return <div className="wrap" style={{ padding: 40 }}><div className="card"><h2>You already applied for {pet.name}</h2><p>The shelter is working on your application.</p><Link className="btn primary" to="/dashboard/applications">View my applications</Link></div></div>;
  return (
    <div className="wrap" style={{ paddingTop: 32, maxWidth: 860 }}>
      <Link to={`/pets/${id}`} className="small">← Back to {pet.name}</Link>
      <form className="card" style={{ marginTop: 16, gap: 24 }} onSubmit={submit} noValidate ref={form}>
        <div className="row" style={{ flexWrap: 'nowrap' }}><Thumb pet={pet} size={72} /><div><span className="eyebrow">Adoption application</span><h2>Apply to adopt {pet.name}</h2><p className="small">{pet.species} · {pet.age_years ?? '?'} yr · {pet.sex} · {pet.size}</p></div></div>
        <p>Your answers help the shelter check that {pet.name} will be safe and happy with you. Only shelter administrators can read them.</p>
        {!test && <div className="notice">You have not taken the compatibility test yet. <Link to="/quiz"><b>Take it first</b></Link> so the shelter can see your match score.</div>}
        {test && exclusion(test, pet) && <div className="flags strict"><b>⚠ Please read this first</b><p>{exclusion(test, pet)}. The shelter's rules do not allow an adoption in this case. If your answer has changed, <Link to="/quiz?edit=1"><b>update your test</b></Link>.</p></div>}
        {APPLY_SECTIONS.map((s) => (
          <section className="formsec" key={s.title}><h3>{s.title}</h3>
            <div className="formgrid">{s.fields.filter(shown).map((q) => {
              const cls = `${q.wide ? 'wide' : ''} ${tried && bad(q) ? 'need' : ''}`;
              const label = q.optional ? `${q.label} (optional)` : q.label;
              const set = (v) => setF((o) => ({ ...o, [q.k]: v }));
              return <div className={cls} key={q.k}>{q.items
                ? <Group label={label}><Chips items={q.items} value={f[q.k]} onChange={set} /></Group>
                : <Field label={label}>{q.type === 'textarea' ? <textarea value={f[q.k] || ''} onChange={(e) => set(e.target.value)} /> : <input type={q.type || 'text'} min={q.type === 'number' ? 0 : undefined} placeholder={q.ph} value={f[q.k] || ''} onChange={(e) => set(e.target.value)} />}</Field>}</div>;
            })}</div>
          </section>
        ))}
        <section className="formsec"><h3>Your agreement</h3>
          <label className={`check ${tried && !agree.visit ? 'need' : ''}`}><input type="checkbox" checked={agree.visit} onChange={(e) => setAgree({ ...agree, visit: e.target.checked })} />I agree to a home visit and a meet and greet before the adoption is confirmed.</label>
          <label className={`check ${tried && !agree.truth ? 'need' : ''}`}><input type="checkbox" checked={agree.truth} onChange={(e) => setAgree({ ...agree, truth: e.target.checked })} />My answers are true, and the shelter may contact me about them.</label>
        </section>
        {tried && blocked && <div className="err" role="alert">{missing.length ? `Please check: ${missing.map((q) => q.label).join(', ')}.` : 'Please tick both agreements to continue.'}</div>}
        <Err error={error} /><button className="btn primary" disabled={busy}>{busy ? 'Sending…' : 'Submit application'}</button>
      </form>
      {sent && <Modal onClose={() => nav('/dashboard/applications')}><h2>Application submitted</h2><p>The shelter will review it and may schedule a home visit. If it is approved, you will meet {pet.name} before anything is final.</p><div className="row"><button className="btn primary" onClick={() => nav('/dashboard/applications')}>View my applications</button><button className="btn" onClick={() => nav('/')}>Back to pets</button></div></Modal>}
    </div>
  );
}
