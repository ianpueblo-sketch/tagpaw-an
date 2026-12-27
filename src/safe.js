// Text typed by people is never trusted. React already shows it as plain text; these two cover what React does not.

// A photo opens in a new tab only when it is a real web address, never a "javascript:" link.
export const webLink = (url) => (/^https:\/\//i.test(url || '') ? url : undefined);

// A cell that starts with = + - @ would run as a formula in Excel, so a ' is put in front of it.
const cell = (v) => { const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v ?? ''); return `"${s.replace(/"/g, '""')}"`; };
export function toCsv(rows) {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  return [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n');
}
