// A small stand-in for Supabase. Each test gets its own copy of the data.
const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
const now = new Date().toISOString();
export const PASSWORD = 'correct-password';
const IDS = { member: 'member', rescuer: 'rescuer', admin: 'admin', off: 'off' };
const session = (id) => ({ access_token: 'a.b.c', refresh_token: 'r', token_type: 'bearer', expires_in: 99999, expires_at: Math.floor(Date.now() / 1000) + 99999, user: { id, email: `${id}@test.ph`, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: now } });

export async function mock(page, { as, reports = [], donations = [], rejectReset = false } = {}) {
  const calls = [];
  const db = {
    profiles: Object.values(IDS).map((id) => ({ id, full_name: `Test ${id}`, role: { rescuer: 'rescuer', admin: 'admin' }[id] || 'user', active: id !== 'off', created_at: now })),
    pets: [{ id: 'p1', name: 'Bantay', species: 'Dog', age_years: 2, sex: 'Male', size: 'Medium', status: 'Ready for Adoption', temperament: '', story: '', photo_url: null, created_at: now, archived_at: null }],
    donations: donations.map((d, i) => ({ id: `d${i}`, user_id: 'member', donor_name: 'Test', method: 'GCash', note: null, created_at: now, ...d })),
    stray_reports: reports.map((r, i) => ({ id: `report${i}`, animal_type: 'Dog', condition: 'Injured', barangay: 'Lagao', address: 'KCC Mall', description: '', photo_url: null, lat: 6.12, lng: 125.18, status: 'Reported', rescuer_id: null, reporter_id: 'member', created_at: now, updated_at: now, archived_at: null, duplicate_of: null, ...r })),
  };
  if (as) await page.addInitScript((s) => localStorage.setItem('sb-mock-auth-token', JSON.stringify(s)), session(IDS[as]));
  await page.route(/^https?:\/\/(?!localhost)/, async (route) => {
    const q = route.request(), u = new URL(q.url()), m = q.method();
    const reply = (json, status = 200) => route.fulfill({ status, headers: { ...H, 'content-range': '0-0/1' }, json });
    if (u.host !== 'mock.supabase.co') return route.abort();
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: H });
    let body = null; try { body = q.postDataJSON(); } catch { /* not JSON */ }
    calls.push({ method: m, path: u.pathname, query: u.search, body });
    if (u.pathname === '/auth/v1/token') {
      const id = body.email?.split('@')[0];
      return IDS[id] && body.password === PASSWORD ? reply(session(id)) : reply({ code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400);
    }
    if (u.pathname === '/auth/v1/signup') return reply({ id: 'new', email: body.email, aud: 'authenticated', role: 'authenticated', confirmation_sent_at: now });
    if (u.pathname === '/auth/v1/recover') return rejectReset ? reply({ code: 500, msg: 'Error sending' }, 500) : reply({});
    if (u.pathname === '/auth/v1/logout') return route.fulfill({ status: 204, headers: H });
    if (u.pathname.startsWith('/auth/')) return as ? reply(session(IDS[as]).user) : reply({}, 401);
    if (m !== 'GET' && m !== 'HEAD') return reply([], 201);
    const rows = (db[u.pathname.split('/').pop()] || []).filter((x) => [...u.searchParams].every(([k, v]) => !(v.startsWith('eq.') && k in x) || String(x[k]) === v.slice(3)));
    if (!(q.headers().accept || '').includes('object+json')) return reply(rows);
    return rows.length ? reply(rows[0]) : reply({ code: 'PGRST116', details: '0 rows', message: 'none' }, 406);
  });
  return calls;
}
