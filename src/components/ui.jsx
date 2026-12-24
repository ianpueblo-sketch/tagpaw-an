import { useEffect, useState } from 'react';
import Icon from './Icon';

export const Pill = ({ children, kind }) => <span className={`pill ${kind || ''}`}>{children}</span>;

export const statusKind = (s) => ({ 'Ready for Adoption': 'green', Approved: 'green', Rescued: 'green', Ongoing: 'green', Verified: 'green', 'In Rehabilitation': 'warn', Reported: 'warn', Submitted: 'warn', Pending: 'warn', 'Not Yet Ready': 'red', Rejected: 'red', Cancelled: 'gray', Adopted: 'blue', Dispatched: 'blue', 'Meet and greet set': 'blue', 'Waiting for confirmation': 'warn', 'Did not proceed': 'gray', Withdrawn: 'gray' }[s] || 'blue');

export function Modal({ onClose, children, wide }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true">{children}</div></div>;
}

export const Field = ({ label, children }) => <label className="f">{label}{children}</label>;

// Same look as Field, for groups of buttons, maps and other things a <label> should not wrap
export const Group = ({ label, hint, children, ...p }) => <div className="f" role="group" aria-label={label} {...p}><span>{label}</span>{hint && <small className="hint">{hint}</small>}{children}</div>;

export function PasswordInput(p) {
  const [show, setShow] = useState(false);
  return <span className="inwrap pw"><input {...p} type={show ? 'text' : 'password'} /><button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}><Icon name={show ? 'eyeoff' : 'eye'} size={16} /></button></span>;
}

export const Answers = ({ rows }) => <div className="answers">{rows.map(([l, v]) => <div key={l}><span>{l}</span><b>{v}</b></div>)}</div>;

export function Chips({ items, value, onChange }) {
  return <div className="chips">{items.map((i) => { const [v, l] = Array.isArray(i) ? i : [i, i]; return <button type="button" key={String(v)} className={`chip ${value === v ? 'on' : ''}`} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>; })}</div>;
}

export const Bar = ({ value }) => <div className="bar"><i style={{ width: `${Math.max(4, value)}%` }} /></div>;

export const PetPhoto = ({ pet, big, children }) => (
  <div className={big ? 'petph' : 'ph'}>{pet.photo_url ? <img src={pet.photo_url} alt={pet.name} /> : <Icon name={pet.species === 'Cat' ? 'cat' : 'paw'} size={big ? 96 : 64} />}{children}</div>
);

export function Seg({ items, value, onChange }) {
  return <div className="seg">{items.map((i) => { const [v, l] = Array.isArray(i) ? i : [i, i]; return <button key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>; })}</div>;
}

export const Toggle = ({ on, onChange }) => <button type="button" className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)} aria-pressed={on}><i /></button>;

export const Err = ({ error }) => (error ? <div className="err">{error.message || String(error)}</div> : null);

export function Toast({ text }) { return text ? <div className="toast">{text}</div> : null; }

export const Thumb = ({ pet, size = 52 }) => <span className="thumb" style={{ width: size, height: size }}>{pet?.photo_url ? <img src={pet.photo_url} alt="" /> : <Icon name={pet?.species === 'Cat' ? 'cat' : 'paw'} size={size * 0.45} />}</span>;
