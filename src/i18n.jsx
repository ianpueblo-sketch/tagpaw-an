import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { WORDS } from './words';

export const LANGS = [['en', 'English'], ['fil', 'Filipino'], ['ceb', 'Bisaya']];
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* works for this visit only */ } };
const Ctx = createContext(null);
export const useView = () => useContext(Ctx);
export const useT = () => useContext(Ctx).tr;

// Language and text size. Both are remembered on this device.
export function ViewProvider({ children }) {
  const [lang, setLang] = useState(() => (LANGS.some(([v]) => v === read('tagpaw-lang')) ? read('tagpaw-lang') : 'en'));
  const [big, setBig] = useState(() => read('tagpaw-big') === '1');
  useEffect(() => { document.documentElement.lang = lang; write('tagpaw-lang', lang); }, [lang]);
  useEffect(() => { document.documentElement.classList.toggle('big', big); write('tagpaw-big', big ? '1' : '0'); }, [big]);
  const value = useMemo(() => {
    const i = lang === 'fil' ? 0 : lang === 'ceb' ? 1 : -1;
    const tr = (s, vars) => { let out = (i >= 0 && WORDS[s]?.[i]) || s; if (vars) for (const [k, v] of Object.entries(vars)) out = out.replace(`{${k}}`, () => v); return out; };
    return { lang, setLang, big, setBig, tr };
  }, [lang, big]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function BigText() {
  const { big, setBig, tr } = useView();
  return <button type="button" className={`bigbtn ${big ? 'on' : ''}`} aria-pressed={big} onClick={() => setBig(!big)}><b>A+</b><span>{tr('Larger text')}</span></button>;
}

export function ViewBar() {
  const { lang, setLang, tr } = useView();
  return (
    <div className="viewbar"><div className="wrap">
      <div className="langs" role="group" aria-label={tr('Language')}>{LANGS.map(([v, l]) => <button type="button" key={v} lang={v} className={lang === v ? 'on' : ''} aria-pressed={lang === v} onClick={() => setLang(v)}>{l}</button>)}</div>
      <BigText />
    </div></div>
  );
}
