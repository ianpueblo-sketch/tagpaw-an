import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { PetPhoto, Pill, Chips, statusKind } from '../components/ui';
import ReportModal from '../components/ReportModal';
import DonateModal from '../components/DonateModal';

function PetCard({ pet, story }) {
  return (
    <Link to={`/pets/${pet.id}`} className="petcard">
      <PetPhoto pet={pet} />
      <div className="body">
        <div className="row between"><h3>{pet.name}</h3><Pill kind={statusKind(pet.status)}>{story ? (pet.source_report ? 'Rescued' : 'Adopted') : pet.status}</Pill></div>
        <p className="small">{pet.species} · {pet.age_years ?? '?'} yr · {pet.sex || ''} · {pet.size || ''}</p>
        {pet.temperament && <p className="small">{pet.temperament}</p>}
      </div>
    </Link>
  );
}

function Section({ title, pets, story }) {
  const [sp, setSp] = useState('All');
  const shown = pets.filter((p) => sp === 'All' || p.species === sp.slice(0, -1));
  return (
    <section className="stack">
      <div className="row between">{title ? <h2>{title}</h2> : <span />}<Chips items={['All', 'Dogs', 'Cats']} value={sp} onChange={setSp} /></div>
      <div className="grid g3">{shown.map((p) => <PetCard key={p.id} pet={p} story={story} />)}{!shown.length && <p>No pets to show yet.</p>}</div>
    </section>
  );
}

export default function Home() {
  const [pets, setPets] = useState([]);
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null);
  useEffect(() => { supabase.from('pets').select('*').order('created_at', { ascending: false }).then(({ data }) => setPets(data || [])); }, []);
  const ready = pets.filter((p) => p.status === 'Ready for Adoption' && p.name.toLowerCase().includes(q.toLowerCase()));
  const adopted = pets.filter((p) => p.status === 'Adopted');
  const rescued = pets.filter((p) => p.source_report && p.status !== 'Adopted');
  const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const adoptedThisMonth = adopted.filter((p) => p.adopted_at && new Date(p.adopted_at) >= month).length;

  return (
    <div className="wrap stack" style={{ gap: 40 }}>
      <div className="hero">
        <span className="eyebrow">A Heart for Paws Gensan</span>
        <h1>Every pet deserves a place to call home.</h1>
        <p>Browse animals looking for a family, report a stray that needs help, or support the shelter. Sign in when you are ready to adopt.</p>
        <div className="row">
          <button className="btn primary" onClick={() => setModal('report')}>Report a stray</button>
          <button className="btn" onClick={() => setModal('donate')}>Support our shelter</button>
          <Link className="btn" to="/quiz">Take the match quiz</Link>
        </div>
        <div className="row" style={{ gap: 28, marginTop: 8 }}>
          <div><div className="stat">{adopted.length}</div><p className="small">pets adopted</p></div>
          <div><div className="stat">{adoptedThisMonth}</div><p className="small">adopted this month</p></div>
          <div><div className="stat">{ready.length}</div><p className="small">ready for adoption</p></div>
        </div>
      </div>

      <section className="stack">
        <div className="row between"><h2>Ready for adoption</h2><input style={{ maxWidth: 260 }} placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Section title="" pets={ready} />
      </section>
      <Section title="Adopted pets" pets={adopted} story />
      {rescued.length > 0 && <Section title="Recently rescued" pets={rescued} story />}
      {modal === 'report' && <ReportModal onClose={() => setModal(null)} />}
      {modal === 'donate' && <DonateModal onClose={() => setModal(null)} />}
    </div>
  );
}
