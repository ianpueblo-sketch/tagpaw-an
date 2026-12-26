import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const configured = Boolean(url && key);

// Links in Supabase emails come back as #access_token=... or #error=..., which would clash with the page addresses (#/...).
// Read them first, clean the address bar, then sign in with them.
const h = new URLSearchParams(window.location.hash.replace(/^#\/?/, ''));
const tokens = h.get('access_token') && h.get('refresh_token') ? { access_token: h.get('access_token'), refresh_token: h.get('refresh_token') } : null;
export const emailLink = { recovery: Boolean(tokens) && h.get('type') === 'recovery', failed: !tokens && (h.has('error') || h.has('error_code')) };
if (tokens || emailLink.failed) window.history.replaceState(null, '', `${window.location.pathname}#${emailLink.recovery || emailLink.failed ? '/reset' : '/dashboard'}`);

export const supabase = createClient(url || 'https://placeholder.supabase.co', key || 'placeholder', { auth: { detectSessionInUrl: false } });
export const linkReady = tokens ? supabase.auth.setSession(tokens).then(({ error }) => { if (error) { emailLink.recovery = false; emailLink.failed = true; } }).catch(() => { emailLink.recovery = false; emailLink.failed = true; }) : Promise.resolve();
