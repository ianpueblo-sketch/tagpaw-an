import { useT } from '../i18n';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { PetPhoto, Seg } from '../components/ui';
import { HeroArt } from '../components/Art';
import Icon from '../components/Icon';
import ReportModal from '../components/ReportModal';
import InstallCard from '../components/InstallCard';
import DonateModal from '../components/DonateModal';

function PetCard({ pet, badge, saved, onSave }) {
  const tr = useT();
  const traits = (pet.temperament || '').split(/,| and /).map((t) => t.trim()).filter(Boolean).slice(0, 3);
  return (
    <Link to={`/pets/${pet.id}`} className="petcard">
      <PetPhoto pet={pet}>
        <span className="badge">{tr(badge)}</span>
        <button className={`heart ${saved ? 'on' : ''}`} aria-label={tr('Save pet')} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onSave(pet); }}><Icon name="heart" size={16} /></button>
      </PetPhoto>
      <div className="body">
        <div className="name"><h3>{pet.name}</h3><span>{tr(pet.species)}</span></div>
        <p className="small">{pet.age_years ?? '?'} {tr(pet.age_years === 1 ? 'year' : 'years')} · {tr(pet.sex)} · {tr(pet.size)}</p>
        {traits.length > 0 && <div className="traits">{traits.map((t) => <span key={t}>{t}</span>)}</div>}
        {pet.story && <p className="small" style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{pet.story}</p>}
        <div className="more"><span>{badge === 'Ready' ? tr('Meet {name}', { name: pet.name }) : tr('Read the story')}</span><Icon name="arrow" size={16} /></div>
      </div>
    </Link>
  );
}

function Section({ eyebrow, title, pets, badge, saved, onSave, extra, speciesFilter, onFilter, id }) {
  const tr = useT();
  const [sp, setSp] = useState('All');
  const f = speciesFilter ?? sp;
  const shown = pets.filter((p) => f === 'All' || p.species === f.slice(0, -1));
  return (
    <section className="stack" id={id}>
      <div className="sechead"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>
        <div className="row">{extra}<Seg items={['All', 'Dogs', 'Cats'].map((x) => [x, tr(x)])} value={f} onChange={onFilter || setSp} /></div></div>
      <div className="grid g3">{shown.map((p) => <PetCard key={p.id} pet={p} badge={badge} saved={saved.has(p.id)} onSave={onSave} />)}{!shown.length && <p>{tr(navigator.onLine ? 'No pets to show yet.' : 'Pets will show here when you are online.')}</p>}</div>
    </section>
  );
}

const Tile = ({ icon, title, sub, onClick }) => <button className="tile" onClick={onClick}><span className="ic"><Icon name={icon} size={20} /></span><span><b>{title}</b><small>{sub}</small></span><span className="go"><Icon name="up" size={14} /></span></button>;

export default function Home() {
  const tr = useT();
  const { profile } = useAuth();
  const nav = useNavigate();
  const [pets, setPets] = useState([]);
  const [saved, setSaved] = useState(new Set());
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null);
  const readyRef = useRef(null);
  useEffect(() => { supabase.from('pets').select('*').is('archived_at', null).order('created_at', { ascending: false }).then(({ data }) => setPets(data || [])); }, []);
  useEffect(() => { if (profile) supabase.from('saved_pets').select('pet_id').eq('user_id', profile.id).then(({ data }) => setSaved(new Set((data || []).map((r) => r.pet_id)))); }, [profile]);

  async function toggleSave(pet) {
    if (!profile) return nav('/signin');
    const s = new Set(saved);
    if (s.has(pet.id)) { s.delete(pet.id); await supabase.from('saved_pets').delete().eq('user_id', profile.id).eq('pet_id', pet.id); }
    else { s.add(pet.id); await supabase.from('saved_pets').insert({ user_id: profile.id, pet_id: pet.id }); }
    setSaved(s);
  }
  const ready = pets.filter((p) => p.status === 'Ready for Adoption' && p.name.toLowerCase().includes(q.toLowerCase()));
  const waiting = pets.filter((p) => p.status === 'Ready for Adoption').length;
  const adopted = pets.filter((p) => p.status === 'Adopted');
  const rescued = pets.filter((p) => p.source_report && p.status !== 'Adopted');
  const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const thisMonth = adopted.filter((p) => p.adopted_at && new Date(p.adopted_at) >= month).length;
  const [filter, setFilter] = useState('All');
  const goFilter = (f) => { setFilter(f); readyRef.current?.scrollIntoView({ behavior: 'smooth' }); };

  return (
    <div className="wrap stack" style={{ gap: 44 }}>
      <div>
        <div className="hero">
          <div className="copy">
            <span className="eyebrow"><Icon name="paw" size={14} /> {tr('Small paws. Big possibilities.')}</span>
            <h1>{tr('Find your new best friend with')} <span>TagPaw-an</span></h1>
            <p>{tr('Meet loving pets looking for a safe home and a second chance.')}</p>
            {pets.length > 0 && <p className="counts"><button type="button" className="linkbtn" onClick={() => goFilter('All')}>{tr(waiting === 1 ? '1 pet is waiting for a home' : '{n} pets are waiting for a home', { n: waiting })}</button>
              {adopted.length > 0 && <span>{tr(adopted.length === 1 ? '1 pet has been adopted' : '{n} pets have been adopted', { n: adopted.length })}{thisMonth > 0 && `, ${tr('{n} this month', { n: thisMonth })}`}.</span>}</p>}
          </div>
          <div className="art"><HeroArt /><span className="badge">{tr('Every pet deserves a place to belong.')}</span></div>
        </div>
        <div className="tiles">
          <Tile icon="paw" title={tr('Dogs')} sub={tr('Find your loyal companion')} onClick={() => goFilter('Dogs')} />
          <Tile icon="cat" title={tr('Cats')} sub={tr('Meet your purrfect match')} onClick={() => goFilter('Cats')} />
          <Tile icon="clipboard" title={tr('Match quiz')} sub={tr('Find your best fit')} onClick={() => nav('/quiz')} />
          <Tile icon="pin" title={tr('Report')} sub={tr('Help a stray get to safety')} onClick={() => setModal('report')} />
          <Tile icon="heart" title={tr('Donate')} sub={tr('Give a little. Care a lot.')} onClick={() => setModal('donate')} />
        </div>
      </div>

      <InstallCard />
      <div ref={readyRef} />
      <Section id="ready" eyebrow={tr('Ready for adoption')} title={tr('Pets waiting for a home')} pets={ready} badge="Ready" saved={saved} onSave={toggleSave} speciesFilter={filter} onFilter={setFilter}
        extra={<input style={{ width: 200, padding: '9px 14px' }} placeholder={tr('Search by name')} value={q} onChange={(e) => setQ(e.target.value)} />} />
      <Section eyebrow={tr('Adopted pets')} title={tr('Meet our adopted pets')} pets={adopted} badge="Adopted" saved={saved} onSave={toggleSave} />
      {rescued.length > 0 && <Section eyebrow={tr('Rescued pets')} title={tr('Rescued pets from abuse and neglect')} pets={rescued} badge="Rescued" saved={saved} onSave={toggleSave} />}
      {modal === 'report' && <ReportModal onClose={() => setModal(null)} />}
      {modal === 'donate' && <DonateModal onClose={() => setModal(null)} />}
    </div>
  );
}
