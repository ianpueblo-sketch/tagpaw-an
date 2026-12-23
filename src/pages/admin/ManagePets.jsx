import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { PET_STATUSES, audit, uploadPhoto } from '../../lib';
import { Chips, Err, Field, Group, PetPhoto, Pill, Thumb, Toast, statusKind } from '../../components/ui';
import PhotoCropper from '../../components/PhotoCropper';

const U = [null, 'Unknown'];
const num = (v) => (v == null ? null : Number(v));
const BLANK = { name: '', species: 'Dog', age_years: '', sex: 'Female', size: 'Medium', temperament: '', energy: null, good_with_pets: null, good_with_kids: null, care_level: null, photo_url: null, story: '', status: 'Not Yet Ready' };

export default function ManagePets() {
  const { profile } = useAuth();
  const [pets, setPets] = useState([]);
  const [filter, setFilter] = useState('All');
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
    if (p.id) { const { data } = await supabase.from('pet_medical_records').select('*').eq('pet_id', p.id).maybeSingle(); setMed(data || { vaccination: '', notes: '' }); } else setMed({ vaccination: '', notes: '' });
  }
  async function save(e) {
    e.preventDefault(); setError(null); setBusy(true);
    try {
      const photo_url = file ? await uploadPhoto(file) : edit.photo_url;
      const row = { name: edit.name, species: edit.species, age_years: edit.age_years === '' ? null : Number(edit.age_years), sex: edit.sex, size: edit.size, temperament: edit.temperament, energy: num(edit.energy), good_with_pets: edit.good_with_pets ?? null, good_with_kids: edit.good_with_kids ?? null, care_level: num(edit.care_level), story: edit.story, status: edit.status, photo_url, adopted_at: edit.status === 'Adopted' ? (edit.adopted_at || new Date().toISOString()) : null };
      const q = edit.id ? supabase.from('pets').update(row).eq('id', edit.id) : supabase.from('pets').insert(row);
      const { data: saved, error } = await q.select().single();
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
  const shown = pets.filter((p) => filter === 'All' || p.status === filter);
  const set = (k) => (v) => setEdit({ ...edit, [k]: v });
  return (
    <>
      <div className="row between"><div><span className="eyebrow">Manage pet information</span><h1>Pets and medical records</h1></div><button className="btn primary" onClick={() => pick({ ...BLANK })}>Add pet +</button></div>
      <Chips items={['All', ...PET_STATUSES]} value={filter} onChange={setFilter} />
      <div className="split">
        <div className="card"><h3>Pet records ({shown.length})</h3>
          <div>{shown.map((p) => <button className={`item ${edit?.id === p.id ? 'on' : ''}`} key={p.id} onClick={() => pick(p)}><Thumb pet={p} /><span className="grow"><b>{p.name}</b><p className="small">{p.species} · {p.age_years ?? '?'} yr · {p.sex || 'Unknown sex'}{!p.photo_url && ' · no photo yet'}</p></span><Pill kind={statusKind(p.status)}>{p.status}</Pill></button>)}</div>
          {!shown.length && <p>No pets with this status.</p>}</div>
        {edit && (
          <form className="card" onSubmit={save}>
            <h3>{edit.id ? `Edit · ${edit.name}` : 'New pet'}</h3>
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
            <Group label="Energy"><Chips items={[[1, 'Calm'], [2, 'Moderate'], [3, 'Very active'], U]} value={edit.energy ?? null} onChange={set('energy')} /></Group>
            <Group label="Good with other pets"><Chips items={[[true, 'Yes'], [false, 'No'], U]} value={edit.good_with_pets ?? null} onChange={set('good_with_pets')} /></Group>
            <Group label="Good with young children"><Chips items={[[true, 'Yes'], [false, 'No'], U]} value={edit.good_with_kids ?? null} onChange={set('good_with_kids')} /></Group>
            <Group label="Care needs (food, grooming, vet)"><Chips items={[[1, 'Basic'], [2, 'Steady'], [3, 'Extra'], U]} value={edit.care_level ?? null} onChange={set('care_level')} /></Group>
            <Field label="Temperament and care notes"><textarea value={edit.temperament || ''} onChange={(e) => set('temperament')(e.target.value)} /></Field>
            <Field label="Story"><textarea value={edit.story || ''} onChange={(e) => set('story')(e.target.value)} /></Field>
            <hr /><span className="eyebrow">Medical record</span>
            <Field label="Last vaccination"><input value={med.vaccination || ''} onChange={(e) => setMed({ ...med, vaccination: e.target.value })} /></Field>
            <Field label="Medical notes"><textarea value={med.notes || ''} onChange={(e) => setMed({ ...med, notes: e.target.value })} /></Field>
            <hr /><span className="eyebrow">Status</span>
            <Chips items={PET_STATUSES} value={edit.status} onChange={set('status')} />
            <Err error={error} />
            <div className="row"><button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button><button type="button" className="btn" onClick={() => setEdit(null)}>Close</button>{edit.id && <button type="button" className="btn danger" onClick={archive}>Move to archive</button>}</div>
          </form>
        )}
      </div>
      {crop && <PhotoCropper source={crop} onDone={usePhoto} onClose={() => setCrop(null)} />}
      <Toast text={toast} />
    </>
  );
}
