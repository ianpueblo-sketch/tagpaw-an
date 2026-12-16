import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { getWeights, scorePet } from '../lib';
import { Chips, Err, Field, Modal } from '../components/ui';

export default function Apply() {
  const { id } = useParams();
  const { profile } = useAuth();
  const nav = useNavigate();
  const [pet, setPet] = useState(null);
  const [test, setTest] = useState(null);
  const [f, setF] = useState({ phone: '', address: '', housing: 'Apartment', ownership: 'I own', otherPets: 'None', reason: '' });
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase.from('pets').select('*').eq('id', id).maybeSingle().then(({ data }) => setPet(data));
    supabase.from('compatibility_tests').select('answers').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(1).then(({ data }) => setTest(data?.[0]?.answers || null));
  }, [id, profile.id]);

  async function submit(e) {
    e.preventDefault(); setError(null);
    const m = test ? scorePet(test, pet, await getWeights()) : { score: null, breakdown: null };
    const { error } = await supabase.from('adoption_applications').insert({ user_id: profile.id, pet_id: id, answers: f, match_score: m.score, breakdown: m.breakdown });
    if (error) setError(error); else setSent(true);
  }
  if (!pet) return <div className="wrap" style={{ padding: 40 }}>Loading…</div>;
  return (
    <div className="wrap" style={{ paddingTop: 32, maxWidth: 720 }}>
      <Link to={`/pets/${id}`} className="small">← Back to {pet.name}</Link>
      <form className="card" style={{ marginTop: 16 }} onSubmit={submit}>
        <span className="eyebrow">Adoption application</span><h2>Apply to adopt {pet.name}</h2>
        {!test && <div className="notice">You have not taken the compatibility test yet. <Link to="/quiz">Take it first</Link> so the shelter can see your match score.</div>}
        <Field label="Phone"><input required value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Home address"><input required value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
        <Field label="Home type"><Chips items={['House', 'Apartment', 'Condo']} value={f.housing} onChange={(v) => setF({ ...f, housing: v })} /></Field>
        <Field label="Ownership"><Chips items={['I own', 'I rent']} value={f.ownership} onChange={(v) => setF({ ...f, ownership: v })} /></Field>
        <Field label="Other pets at home"><Chips items={['None', 'Dog', 'Cat', 'Both']} value={f.otherPets} onChange={(v) => setF({ ...f, otherPets: v })} /></Field>
        <Field label="Why do you want to adopt?"><textarea required value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
        <Err error={error} /><button className="btn primary">Submit application</button>
      </form>
      {sent && <Modal onClose={() => nav('/dashboard')}><h2>Application submitted</h2><p>Status: Submitted. The shelter will review it and may schedule a home visit.</p><div className="row"><button className="btn primary" onClick={() => nav('/dashboard')}>View my applications</button><button className="btn" onClick={() => nav('/')}>Back to pets</button></div></Modal>}
    </div>
  );
}
