import { createContext, useContext, useEffect, useState } from 'react';
import { linkReady, supabase } from './supabase';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile(s) {
    if (!s) { setProfile(null); return; }
    const { data } = await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle();
    setProfile(data);
  }

  useEffect(() => {
    linkReady.then(() => supabase.auth.getSession()).then(async ({ data }) => { setSession(data.session); await loadProfile(data.session); setLoading(false); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); loadProfile(s); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const value = {
    session, profile, loading,
    refresh: () => loadProfile(session),
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signUp: (email, password, full_name) => supabase.auth.signUp({ email, password, options: { data: { full_name }, emailRedirectTo: window.location.origin + import.meta.env.BASE_URL } }),
    sendReset: (email) => supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + import.meta.env.BASE_URL }),
    setPassword: (password) => supabase.auth.updateUser({ password }),
    signOut: () => supabase.auth.signOut(),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const homeFor = (role) => (role === 'admin' ? '/admin' : '/dashboard');
