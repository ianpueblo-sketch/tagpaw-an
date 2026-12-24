import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../supabase';
import { useAuth } from '../../auth';

const Q = {
  apps: (uid) => supabase.from('adoption_applications').select('*, pets(id,name,species,age_years,sex,size,photo_url,status)').eq('user_id', uid).order('created_at', { ascending: false }),
  reports: (uid) => supabase.from('stray_reports').select('*').eq('reporter_id', uid).order('created_at', { ascending: false }),
  saved: (uid) => supabase.from('saved_pets').select('created_at, pets(*)').eq('user_id', uid).order('created_at', { ascending: false }),
  vol: (uid) => supabase.from('volunteer_applications').select('*').eq('user_id', uid).order('created_at', { ascending: false }),
  test: (uid) => supabase.from('compatibility_tests').select('id,answers').eq('user_id', uid).order('created_at', { ascending: false }).limit(1),
  donations: (uid) => supabase.from('donations').select('*').eq('user_id', uid).order('created_at', { ascending: false }),
};

// Loads only the signed-in person's own records. d is null until everything has arrived.
export function useMine(...keys) {
  const { profile } = useAuth();
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const list = keys.join();
  const load = useCallback(async () => {
    const names = list.split(',');
    const res = await Promise.all(names.map((k) => Q[k](profile.id)));
    setError(res.find((r) => r.error)?.error || null);
    setD(Object.fromEntries(names.map((k, i) => [k, k === 'saved' ? (res[i].data || []).map((s) => s.pets).filter((p) => p && !p.archived_at) : res[i].data || []])));
  }, [profile.id, list]);
  useEffect(() => {
    load();
    const back = () => { if (!document.hidden) load(); }; // fresh status when they return to the page
    const t = setInterval(back, 30000); // and while the page stays open
    document.addEventListener('visibilitychange', back);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', back); };
  }, [load]);
  return { d, load, error, profile };
}
