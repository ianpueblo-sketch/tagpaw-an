import { useEffect, useRef, useState } from 'react';
import { tr, trLine } from '../i18n';
import Icon from './Icon';

// "Adopted 3" -> the word is translated, the number stays
const lab = (l) => { const m = typeof l === 'string' && l.match(/^(.+) (\d+)$/); return m ? `${tr(m[1])} ${m[2]}` : tr(l); };

export const Pill = ({ children, kind }) => <span className={`pill ${kind || ''}`}>{tr(children)}</span>;

export const statusKind = (s) => ({ 'Ready for Adoption': 'green', Approved: 'green', Rescued: 'green', Ongoing: 'green', Verified: 'green', 'In Rehabilitation': 'warn', Reported: 'warn', Submitted: 'warn', Pending: 'warn', 'Not Yet Ready': 'red', Rejected: 'red', Cancelled: 'gray', Adopted: 'blue', Dispatched: 'blue', 'Meet and greet set': 'blue', 'Waiting for confirmation': 'warn', 'Did not proceed': 'gray', Withdrawn: 'gray' }[s] || 'blue');

export function Modal({ onClose, children, wide }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  // the keyboard and screen readers go into the pop-up when it opens, and back to the button when it closes
  const box = useRef(null);
  useEffect(() => {
    const from = document.activeElement, el = box.current, title = el.querySelector('h1,h2,h3');
    if (title) el.setAttribute('aria-label', title.textContent);
    if (!el.contains(from)) el.focus({ preventScroll: true });
    return () => { if (from?.isConnected) from.focus({ preventScroll: true }); };
  }, []);
  return <div className="modal-bg" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" tabIndex={-1} ref={box}>{children}</div></div>;
}

export const Field = ({ label, children }) => <label className="f">{tr(label)}{children}</label>;

// Same look as Field, for groups of buttons, maps and other things a <label> should not wrap
export const Group = ({ label, hint, children, ...p }) => <div className="f" role="group" aria-label={tr(label)} {...p}><span>{tr(label)}</span>{hint && <small className="hint">{tr(hint)}</small>}{children}</div>;

export function PasswordInput(p) {
  const [show, setShow] = useState(false);
  return <span className="inwrap pw"><input {...p} type={show ? 'text' : 'password'} /><button type="button" onClick={() => setShow(!show)} aria-label={tr(show ? 'Hide password' : 'Show password')} aria-pressed={show}><Icon name={show ? 'eyeoff' : 'eye'} size={16} /></button></span>;
}

export const Answers = ({ rows }) => <div className="answers">{rows.map(([l, v]) => <div key={l}><span>{tr(l)}</span><b>{trLine(v)}</b></div>)}</div>;

export function Chips({ items, value, onChange }) {
  return <div className="chips">{items.map((i) => { const [v, l] = Array.isArray(i) ? i : [i, i]; return <button type="button" key={String(v)} className={`chip ${value === v ? 'on' : ''}`} aria-pressed={value === v} onClick={() => onChange(v)}>{lab(l)}</button>; })}</div>;
}

export const Bar = ({ value }) => <div className="bar"><i style={{ width: `${Math.max(4, value)}%` }} /></div>;

export const PetPhoto = ({ pet, big, children }) => (
  <div className={big ? 'petph' : 'ph'}>{pet.photo_url ? <img src={pet.photo_url} alt={pet.name} /> : <span className="nophoto"><Icon name={pet.species === 'Cat' ? 'cat' : 'paw'} size={big ? 96 : 64} /><small>{tr('Photo coming soon')}</small></span>}{children}</div>
);

export function Seg({ items, value, onChange }) {
  return <div className="seg">{items.map((i) => { const [v, l] = Array.isArray(i) ? i : [i, i]; return <button key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{lab(l)}</button>; })}</div>;
}

export const Toggle = ({ on, onChange, label }) => <button type="button" aria-label={tr(label)} className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)} aria-pressed={on}><i /></button>;

export const Err = ({ error }) => (error ? <div className="err">{trLine(error.message || String(error))}</div> : null);

export function Toast({ text }) { return text ? <div className="toast">{trLine(text)}</div> : null; }

export const Thumb = ({ pet, size = 52 }) => <span className="thumb" style={{ width: size, height: size }}>{pet?.photo_url ? <img src={pet.photo_url} alt="" /> : <Icon name={pet?.species === 'Cat' ? 'cat' : 'paw'} size={size * 0.45} />}</span>;

export const Stat = ({ icon, n, l, s }) => <div className="statcard"><span className="ic"><Icon name={icon} size={18} /></span><div className="n">{n}</div><div><div className="l">{tr(l)}</div><small>{tr(s)}</small></div></div>;
