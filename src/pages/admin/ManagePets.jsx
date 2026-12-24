import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { PET_STATUSES, audit, uploadPhoto } from '../../lib';
import { Chips, Err, Field, Group, PetPhoto, Pill, Seg, Thumb, Toast, statusKind } from '../../components/ui';
import PhotoCropper from '../../components/PhotoCropper';

const TABS = ['Details', 'Characteristics', 'Medical record'];
const U = [null, 'Unknown'];
const num = (v) => (v == null ? null : Number(v));
const BLANK = { name: '', species: 'Dog', age_years: '', sex: 'Female', size: 'Medium', temperament: '', energy: null, good_with_pets: null, good_with_kids: null, care_level: null, photo_url: null, story: '', status: 'Not Yet Ready' };

export default function ManagePets() {
  const { profile } = useAuth();
  const [pets, setPets] = useState([]);
  const [filter, setFilter] = useState('All');
  const [q, setQ] = useState('');
  const [sp, setSp] = useState('All');
  const [tab, setTab] = useState(TABS[0]);
  const formRef = useRef(null);
  const [edit, setEdit] = useState(null);
  const [med, setMed] = useState({ vaccination: '', notes: '' });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [crop, setCrop] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState(null);
  const say = (t) => { setToast(t); setTimeout(() => setToast(''), 2600); };
  const load = useCallback(async () => { const { data } = await supabase.from('pets').select('*').is('archived_at', null).order('created_at', { ascending: false }); setPets(data || []); }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => { load(); }, [load]);

  async function pick(p) {
    setError(null); setFile(null); setPreview(null); setEdit(p);
    if (!p.id) setTab(TABS[0]); // for a saved pet the tab stays, so one part can be checked for many pets
    // bring the form into view on a phone, or when the list was scrolled past it
    setTimeout(() => { const f = formRef.current; if (f && (window.innerWidth <= 1000 || f.getBoundingClientRect().top < 84)) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    if (p.id) { const { data } = await supabase.from('pet_medical_records').select('*').eq('pet_id', p.id).maybeSingle(); setMed(data || { vaccination: '', notes: '' }); } else setMed({ vaccination: '', notes: '' });
  }
  async function save(e) {
    e.preventDefault(); setError(null);
    if (!edit.name.trim()) { setTab(TABS[0]); return setError(new Error('Please enter the name of the pet.')); }
    setBusy(true);
    try {
      const photo_url = file ? await uploadPhoto(file) : edit.photo_url;
      const row = { name: edit.name.trim(), species: edit.species, age_years: edit.age_years === '' ? null : Number(edit.age_years), sex: edit.sex, size: edit.size, temperament: edit.temperament, energy: num(edit.energy), good_with_pets: edit.good_with_pets ?? null, good_with_kids: edit.good_with_kids ?? null, care_level: num(edit.care_level), story: edit.story, status: edit.status, photo_url, adopted_at: edit.status === 'Adopted' ? (edit.adopted_at || new Date().toISOString()) : null };
      const query = edit.id ? supabase.from('pets').update(row).eq('id', edit.id) : supabase.from('pets').insert(row);
      const { data: saved, error } = await query.select().single();
      if (error) throw error;
      const id = saved.id;
      const { error: me } = await supabase.from('pet_medical_records').upsert({ pet_id: id, vaccination: med.vaccination, notes: med.notes, updated_at: new Date().toISOString() });
      if (me) throw me;
      await audit(profile, `${edit.id ? 'Updated' : 'Added'} pet ${edit.name} (${edit.status})`);
      // show what was really saved, in the form and in the list
      setEdit(saved); setFile(null); setPreview(null);
      say(`${saved.name} is saved`); load();
    } catch (er) { setError(er); } finally { setBusy(false); }
  }
  async function archive() {
    if (!window.confirm(`Move ${edit.name} to the archive? Visitors will no longer see this pet. You can restore it later.`)) return;
    const { error } = await supabase.from('pets').update({ archived_at: new Date().toISOString() }).eq('id', edit.id);
    if (error) return setError(error);
    await audit(profile, `Archived pet ${edit.name}`); say(`${edit.name} is in the archive`); setEdit(null); load();
  }
  const usePhoto = (cropped) => { setFile(cropped); setPreview(URL.createObjectURL(cropped)); setCrop(null); };
  const found = pets.filter((p) => (sp === 'All' || p.species === sp.slice(0, -1)) && p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const shown = found.filter((p) => filter === 'All' || p.status === filter);
  const set = (k) => (v) => setEdit({ ...edit, [k]: v });
  return (
    <>
      <div className="row between"><div><span className="eyebrow">Manage pet information</span><h1>Pets and medical records</h1></div><button className="btn primary" onClick={() => pick({ ...BLANK })}>Add pet +</button></div>
      <div className="row"><input className="petsearch" type="search" aria-label="Search pets by name" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} /><Seg items={['All', 'Dogs', 'Cats']} value={sp} onChange={setSp} /></div>
      <Chips items={['All', ...PET_STATUSES].map((s) => [s, `${s} ${s === 'All' ? found.length : found.filter((p) => p.status === s).length}`])} value={filter} onChange={setFilter} />
      <div className="split">
        <div className="card"><h3>Pet records ({shown.length})</h3>
          <div>{shown.map((p) => <button className={`item ${edit?.id === p.id ? 'on' : ''}`} key={p.id} onClick={() => pick(p)}><Thumb pet={p} /><span className="grow"><b>{p.name}</b><p className="small">{p.species} · {p.age_years ?? '?'} yr · {p.sex || 'Unknown sex'}{!p.photo_url && ' · no photo yet'}</p></span><Pill kind={statusKind(p.status)}>{p.status}</Pill></button>)}</div>
          {!shown.length && <p>{q || sp !== 'All' || filter !== 'All' ? 'No pet matches your search.' : 'No pets yet. Select Add pet to start.'}</p>}</div>
        {edit && (
          <form className="card petform" onSubmit={save} noValidate ref={formRef}>
            <h3>{edit.id ? `Edit · ${edit.name}` : 'New pet'}</h3>
            <div className="tabs" role="tablist">{TABS.map((x) => <button type="button" role="tab" key={x} aria-selected={tab === x} className={tab === x ? 'on' : ''} onClick={() => setTab(x)}>{x}</button>)}</div>
            <div className="petbody" key={tab}>
            {tab === 'Details' && <>
            <Group label="Photo" hint="This is how visitors see it."><div className="photobox"><PetPhoto big pet={{ ...edit, photo_url: preview || edit.photo_url }} /></div>
              <div className="row" style={{ gap: 8 }}>
                <label className="btn sm primary filebtn">{preview || edit.photo_url ? 'Change photo' : 'Add photo'}<input type="file" accept="image/*" onChange={(e) => { if (e.target.files[0]) setCrop(e.target.files[0]); e.target.value = ''; }} /></label>
                {(file || edit.photo_url) && <button type="button" className="btn sm" onClick={() => setCrop(file || edit.photo_url)}>Crop photo</button>}
                {(file || edit.photo_url) && <button type="button" className="btn sm danger" onClick={() => { setFile(null); setPreview(null); set('photo_url')(null); }}>Remove</button>}
              </div>{file && <small className="hint">New photo ready. Select Save changes to publish it.</small>}</Group>
            <Field label="Name"><input required value={edit.name} onChange={(e) => set('name')(e.target.value)} /></Field>
            <Group label="Species (cat or dog only)"><Chips items={['Dog', 'Cat']} value={edit.species} onChange={set('species')} /></Group>
            <Field label="Age in years"><input type="number" step="0.5" value={edit.age_years ?? ''} onChange={(e) => set('age_years')(e.target.value)} /></Field>
            <Group label="Sex"><Chips items={['Female', 'Male']} value={edit.sex} onChange={set('sex')} /></Group>
            <Group label="Size"><Chips items={['Small', 'Medium', 'Large']} value={edit.size} onChange={set('size')} /></Group>
            <Group label="Status"><Chips items={PET_STATUSES} value={edit.status} onChange={set('status')} /></Group>
            <Field label="Story"><textarea value={edit.story || ''} onChange={(e) => set('story')(e.target.value)} /></Field>
            {edit.id && <button type="button" className="btn sm danger" style={{ alignSelf: 'flex-start' }} onClick={archive}>Move to archive</button>}
            </>}
            {tab === 'Characteristics' && <>
            <p className="small">These answers decide how well this pet matches in the quiz. Choose Unknown if you are not sure yet.</p>
            <Group label="Energy"><Chips items={[[1, 'Calm'], [2, 'Moderate'], [3, 'Very active'], U]} value={edit.energy ?? null} onChange={set('energy')} /></Group>
            <Group label="Good with other pets"><Chips items={[[true, 'Yes'], [false, 'No'], U]} value={edit.good_with_pets ?? null} onChange={set('good_with_pets')} /></Group>
            <Group label="Good with young children"><Chips items={[[true, 'Yes'], [false, 'No'], U]} value={edit.good_with_kids ?? null} onChange={set('good_with_kids')} /></Group>
            <Group label="Care needs (food, grooming, vet)"><Chips items={[[1, 'Basic'], [2, 'Steady'], [3, 'Extra'], U]} value={edit.care_level ?? null} onChange={set('care_level')} /></Group>
            <Field label="Temperament and care notes"><textarea value={edit.temperament || ''} onChange={(e) => set('temperament')(e.target.value)} /></Field>
            </>}
            {tab === 'Medical record' && <>
            <p className="small">Only shelter administrators can see this.</p>
            <Field label="Last vaccination"><input value={med.vaccination || ''} onChange={(e) => setMed({ ...med, vaccination: e.target.value })} /></Field>
            <Field label="Medical notes"><textarea value={med.notes || ''} onChange={(e) => setMed({ ...med, notes: e.target.value })} /></Field>
            </>}
            </div>
            <div className="petfoot">
            <Err error={error} />
            <div className="row"><button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button><button type="button" className="btn" onClick={() => setEdit(null)}>Close</button></div>
            </div>
          </form>
        )}
      </div>
      {crop && <PhotoCropper source={crop} onDone={usePhoto} onClose={() => setCrop(null)} />}
      <Toast text={toast} />
    </>
  );
}
