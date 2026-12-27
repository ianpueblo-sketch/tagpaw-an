import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { WORDS } from './words';

export const LANGS = [['en', 'English'], ['fil', 'Filipino'], ['ceb', 'Bisaya']];
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* works for this visit only */ } };
const Ctx = createContext(null);

// ---- translating ----
const column = (v) => ({ fil: 0, ceb: 1 })[v] ?? -1;
let now = column(read('tagpaw-lang')); // which column of WORDS is in use; -1 is English
const word = (s) => (now >= 0 && Object.hasOwn(WORDS, s) && WORDS[s][now]) || s;
// tr('Sent {a}', { a: date }). App redraws everything when the language changes, so this works in any component.
export function tr(s, vars) {
  if (typeof s !== 'string') return s;
  let out = word(s);
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replace(`{${k}}`, () => (typeof v === 'string' ? word(v) : v ?? ''));
  return out;
}
// For sentences that are already filled in, like a line of the audit log: "Approved adoption application: Ana for Luna"
let patterns;
export function trLine(s) {
  if (typeof s !== 'string' || now < 0) return s;
  if (word(s) !== s) return word(s);
  patterns ??= Object.keys(WORDS).filter((k) => /\{\w+\}/.test(k) && k.replace(/\{\w+\}/g, '').trim().length > 5).map((k) => ({ k, names: [...k.matchAll(/\{(\w+)\}/g)].map((m) => m[1]), re: new RegExp(`^${k.split(/\{\w+\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)')}$`) })).sort((a, b) => b.k.length - a.k.length);
  for (const p of patterns) { const m = s.match(p.re); if (m) return tr(p.k, Object.fromEntries(p.names.map((n, i) => [n, m[i + 1]]))); }
  return s;
}
export const useView = () => useContext(Ctx);
export const useT = () => useContext(Ctx).tr;

// Language and text size. Both are remembered on this device.
export function ViewProvider({ children }) {
  const [lang, setLang] = useState(() => (LANGS.some(([v]) => v === read('tagpaw-lang')) ? read('tagpaw-lang') : 'en'));
  const [big, setBig] = useState(() => read('tagpaw-big') === '1');
  useEffect(() => { document.documentElement.lang = lang; write('tagpaw-lang', lang); }, [lang]);
  useEffect(() => { document.documentElement.classList.toggle('big', big); write('tagpaw-big', big ? '1' : '0'); }, [big]);
  // a new tr each time, so nothing keeps old words
  const value = useMemo(() => ({ lang, setLang: (v) => { now = column(v); setLang(v); }, big, setBig, tr: (...a) => tr(...a) }), [lang, big]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function BigText() {
  const { big, setBig, tr } = useView();
  return <button type="button" className={`bigbtn ${big ? 'on' : ''}`} aria-pressed={big} onClick={() => setBig(!big)}><b>A+</b><span>{tr('Larger text')}</span></button>;
}

// One "Language" button. The choices open under it. The word stays the same in every language, so it is easy to find again.
export function LanguageMenu() {
  const { lang, setLang } = useView();
  const [open, setOpen] = useState(false);
  const box = useRef(null), btn = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const pick = (v) => { setLang(v); setOpen(false); btn.current?.focus(); };
  return (
    <div className="langmenu" ref={box} onBlur={(e) => { if (e.relatedTarget && !box.current?.contains(e.relatedTarget)) setOpen(false); }}>
      <button type="button" ref={btn} className="langbtn" aria-expanded={open} aria-controls="lang-list" onClick={() => setOpen(!open)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3.6 6 3.6 9s-.6 6-3.6 9c-3-3-3.6-6-3.6-9S9 6 12 3Z" /></svg>
        Language
        <svg className="caret" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg>
      </button>
      {open && <div className="langlist" id="lang-list" role="group" aria-label="Language">{LANGS.map(([v, l]) => <button type="button" key={v} lang={v} className={lang === v ? 'on' : ''} aria-pressed={lang === v} onClick={() => pick(v)}><span>{l}</span>{lang === v && <b aria-hidden="true">✓</b>}</button>)}</div>}
    </div>
  );
}

export function ViewBar() {
  return <div className="viewbar"><div className="wrap"><LanguageMenu /><BigText /></div></div>;
}
