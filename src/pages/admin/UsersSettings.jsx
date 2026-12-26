import { useCallback, useEffect, useState } from 'react';
import { tr } from '../../i18n';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';
import { DEFAULT_WEIGHTS, audit, downloadCsv, fmtDate, initials } from '../../lib';
import { Chips, Field, Pill, Toast, Toggle } from '../../components/ui';

const ROLES = ['user', 'rescuer', 'admin'];
const WLABEL = { activity: 'Activity level', living: 'Living space', experience: 'Pet-care experience', kids: 'Children in household', pets: 'Other pets', time: 'Time left alone', care: 'Care capacity' };

export default function UsersSettings() {
  const { profile } = useAuth();
  const [users, setUsers] = useState([]);
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [flags, setFlags] = useState({ donations: true });
  const [rule, setRule] = useState(null);
  const [toast, setToast] = useState('');
  const load = useCallback(async () => {
    const [u, s] = await Promise.all([supabase.from('profiles').select('*').order('created_at'), supabase.from('settings').select('*')]);
    setUsers(u.data || []);
    const m = Object.fromEntries((s.data || []).map((r) => [r.key, r.value]));
    if (m.matching_weights) setWeights({ ...DEFAULT_WEIGHTS, ...m.matching_weights });
    setFlags({ donations: m.donations_enabled ?? true });
    setRule(m.duplicate_rule || null);
  }, []);
  useEffect(() => { load(); }, [load]);
  const say = (t) => { setToast(t); setTimeout(() => setToast(''), 2200); };

  async function setRole(u, role) {
    if (u.id === profile.id) return say('You cannot change your own role');
    await supabase.from('profiles').update({ role }).eq('id', u.id); await audit(profile, `Changed ${u.full_name} to ${role}`); load();
  }
  async function toggleActive(u) {
    if (u.id === profile.id) return say('You cannot deactivate yourself');
    await supabase.from('profiles').update({ active: !u.active }).eq('id', u.id); await audit(profile, `${u.active ? 'Deactivated' : 'Reactivated'} ${u.full_name}`); load();
  }
  async function saveSettings() {
    if (rule && !(Number(rule.meters) > 0 && Number(rule.hours) > 0)) return say('Distance and time must be more than 0');
    await supabase.from('settings').upsert([{ key: 'matching_weights', value: weights }, { key: 'donations_enabled', value: flags.donations }, ...(rule ? [{ key: 'duplicate_rule', value: { meters: Number(rule.meters), hours: Number(rule.hours) } }] : [])]);
    await audit(profile, 'Updated system settings and matching weights'); say('Settings saved');
  }
  return (
    <>
      <div className="row between"><div><span className="eyebrow">{tr('Manage user accounts and system settings')}</span><h1>{tr('Users and settings')}</h1></div>
        <button className="btn" onClick={() => downloadCsv('users.csv', users.map((u) => ({ name: u.full_name, role: u.role, active: u.active, joined: u.created_at })))}>{tr('Export reports')}</button></div>
      <div className="split">
        <div className="card scroll"><h3>{tr('User accounts')}</h3><table className="table"><tbody>
          {users.map((u) => <tr key={u.id}><td><span className="avatar">{initials(u.full_name)}</span></td><td><b>{u.full_name || tr('(no name)')}</b><p className="small">{fmtDate(u.created_at)}</p></td>
            <td><Chips items={ROLES} value={u.role} onChange={(r) => setRole(u, r)} /></td>
            <td><Pill kind={u.active ? 'green' : 'gray'}>{u.active ? tr('Active') : tr('Deactivated')}</Pill></td><td><button className="btn sm" onClick={() => toggleActive(u)}>{u.active ? tr('Deactivate') : tr('Reactivate')}</button></td></tr>)}
        </tbody></table></div>
        <div className="card"><h3>{tr('System settings')}</h3>
          <div className="row between"><span>{tr('Donations module')}</span><Toggle on={flags.donations} onChange={(v) => setFlags({ ...flags, donations: v })} /></div>
          {rule && <><hr /><span className="eyebrow">{tr('Possible duplicate reports')}</span><p className="small">{tr('A new report is flagged when it is for the same kind of animal as an open report, within this distance and time. You decide if it really is the same animal.')}</p>
            <div className="formgrid"><Field label={tr('Distance (meters)')}><input type="number" min="1" value={rule.meters} onChange={(e) => setRule({ ...rule, meters: e.target.value })} /></Field><Field label={tr('Time (hours)')}><input type="number" min="1" value={rule.hours} onChange={(e) => setRule({ ...rule, hours: e.target.value })} /></Field></div></>}
          <hr /><span className="eyebrow">{tr('Matching weights')}</span><p className="small">{tr('Relative importance when scoring a pet against a quiz. They are normalised, so they do not have to total 100.')}</p>
          {Object.keys(WLABEL).map((k) => <Field key={k} label={`${tr(WLABEL[k])}: ${weights[k]}`}><input type="range" min="0" max="50" value={weights[k] ?? 0} onChange={(e) => setWeights({ ...weights, [k]: Number(e.target.value) })} /></Field>)}
          <button className="btn primary" onClick={saveSettings}>{tr('Save settings')}</button>
        </div>
      </div>
      <Toast text={toast} />
    </>
  );
}
