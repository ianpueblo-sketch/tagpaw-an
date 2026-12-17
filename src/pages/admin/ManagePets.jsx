import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { PET_STATUSES, audit, uploadPhoto } from '../../lib';
import { Chips, Err, Field, Pill, statusKind } from '../../components/ui';

const BLANK = { name: '', species: 'Dog', age_years: '', sex: 'Female', size: 'Medium', temperament: '', energy: 2, good_with_pets: true, good_with_kids: true, care_level: 2, story: '', status: 'Not Yet Ready' };

export default function ManagePets() {
  const { profile } = useAuth();
  const [pets, setPets] = useState([]);
  const [filter, setFilter] = useState('All');
  const [edit, setEdit] = useState(null);
  const [med, setMed] = useState({ vaccination: '', notes: '' });
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(async () => { const { data } = await supabase.from('pets').select('*').order('created_at', { ascending: false }); setPets(data || []); }, []);
  useEffect(() => { load(); }, [load]);

  async function pick(p) {
    setError(null); setFile(null); setEdit(p);
    if (p.id) { const { data } = await supabase.from('pet_medical_records').select('*').eq('pet_id', p.id).maybeSingle(); setMed(data || { vaccination: '', notes: '' }); } else setMed({ vaccination: '', notes: '' });
  }
  async function save(e) {
    e.preventDefault(); setError(null);
    try {
      const photo_url = file ? await uploadPhoto(file) : edit.photo_url;
      const row = { name: edit.name, species: edit.species, age_years: edit.age_years === '' ? null : Number(edit.age_years), sex: edit.sex, size: edit.size, temperament: edit.temperament, energy: Number(edit.energy), good_with_pets: edit.good_with_pets, good_with_kids: edit.good_with_kids !== false, care_level: Number(edit.care_level) || 2, story: edit.story, status: edit.status, photo_url, adopted_at: edit.status === 'Adopted' ? (edit.adopted_at || new Date().toISOString()) : null };
      let id = edit.id;
      if (id) { const { error } = await supabase.from('pets').update(row).eq('id', id); if (error) throw error; }
      else { const { data, error } = await supabase.from('pets').insert(row).select().single(); if (error) throw error; id = data.id; }
      const { error: me } = await supabase.from('pet_medical_records').upsert({ pet_id: id, vaccination: med.vaccination, notes: med.notes, updated_at: new Date().toISOString() });
      if (me) throw me;
      await audit(profile, `${edit.id ? 'Updated' : 'Added'} pet ${edit.name} (${edit.status})`);
      setEdit(null); load();
    } catch (er) { setError(er); }
  }
  const shown = pets.filter((p) => filter === 'All' || p.status === filter);
  const set = (k) => (v) => setEdit({ ...edit, [k]: v });
  return (
    <>
      <div className="row between"><div><span className="eyebrow">Manage pet information</span><h1>Pets and medical records</h1></div><button className="btn primary" onClick={() => pick({ ...BLANK })}>Add pet +</button></div>
      <Chips items={['All', ...PET_STATUSES]} value={filter} onChange={setFilter} />
      <div className="split">
        <div className="card"><h3>Pet records ({shown.length})</h3>
          {shown.map((p) => <div className={`item ${edit?.id === p.id ? 'on' : ''}`} key={p.id} onClick={() => pick(p)}><span className="avatar">{p.name.slice(0, 2).toUpperCase()}</span><div className="grow"><b>{p.name}</b><p className="small">{p.species} · {p.age_years ?? '?'} yr · {p.sex}</p></div><Pill kind={statusKind(p.status)}>{p.status}</Pill></div>)}
          {!shown.length && <p>No pets with this status.</p>}</div>
        {edit && (
          <form className="card" onSubmit={save}>
            <h3>{edit.id ? `Edit · ${edit.name}` : 'New pet'}</h3>
            <Field label="Name"><input required value={edit.name} onChange={(e) => set('name')(e.target.value)} /></Field>
            <Field label="Species (cat or dog only)"><Chips items={['Dog', 'Cat']} value={edit.species} onChange={set('species')} /></Field>
            <Field label="Age in years"><input type="number" step="0.5" value={edit.age_years ?? ''} onChange={(e) => set('age_years')(e.target.value)} /></Field>
            <Field label="Sex"><Chips items={['Female', 'Male']} value={edit.sex} onChange={set('sex')} /></Field>
            <Field label="Size"><Chips items={['Small', 'Medium', 'Large']} value={edit.size} onChange={set('size')} /></Field>
            <Field label="Energy"><Chips items={[[1, 'Calm'], [2, 'Moderate'], [3, 'Very active']]} value={Number(edit.energy)} onChange={set('energy')} /></Field>
            <Field label="Good with other pets"><Chips items={[[true, 'Yes'], [false, 'No']]} value={edit.good_with_pets} onChange={set('good_with_pets')} /></Field>
            <Field label="Good with young children"><Chips items={[[true, 'Yes'], [false, 'No']]} value={edit.good_with_kids !== false} onChange={set('good_with_kids')} /></Field>
            <Field label="Care needs (food, grooming, vet)"><Chips items={[[1, 'Basic'], [2, 'Steady'], [3, 'Extra']]} value={Number(edit.care_level) || 2} onChange={set('care_level')} /></Field>
            <Field label="Temperament and care notes"><textarea value={edit.temperament || ''} onChange={(e) => set('temperament')(e.target.value)} /></Field>
            <Field label="Story"><textarea value={edit.story || ''} onChange={(e) => set('story')(e.target.value)} /></Field>
            <Field label="Photo"><input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} /></Field>
            <hr /><span className="eyebrow">Medical record</span>
            <Field label="Last vaccination"><input value={med.vaccination || ''} onChange={(e) => setMed({ ...med, vaccination: e.target.value })} /></Field>
            <Field label="Medical notes"><textarea value={med.notes || ''} onChange={(e) => setMed({ ...med, notes: e.target.value })} /></Field>
            <hr /><span className="eyebrow">Status</span>
            <Chips items={PET_STATUSES} value={edit.status} onChange={set('status')} />
            <Err error={error} />
            <div className="row"><button className="btn primary">Save changes</button><button type="button" className="btn" onClick={() => setEdit(null)}>Cancel</button></div>
          </form>
        )}
      </div>
    </>
  );
}
