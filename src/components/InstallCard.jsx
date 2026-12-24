import { useEffect, useState } from 'react';
import { install, installKind } from '../pwa';
import { useT } from '../i18n';
import { Modal } from './ui';

export default function InstallCard() {
  const tr = useT();
  const [kind, setKind] = useState(installKind);
  const [open, setOpen] = useState(false);
  useEffect(() => { const f = () => setKind(installKind()); window.addEventListener('tagpaw-install', f); f(); return () => window.removeEventListener('tagpaw-install', f); }, []);
  if (kind === 'no') return null;
  const steps = kind === 'inapp'
    ? ['Tap the menu (the three dots), then choose Open in browser.', 'Then tap Install on this page again.']
    : ['Tap the Share button (the square with an arrow pointing up).', 'Scroll down and tap Add to Home Screen.', 'Tap Add. The TagPaw-an icon will show on your home screen.'];
  return (
    <div className="card tint installcard">
      <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" />
      <div className="grow"><h3>{tr('Put TagPaw-an on your phone')}</h3><p>{tr('Open it from your home screen like an app. It is free, and you do not need an app store.')}</p></div>
      <button className="btn primary" onClick={() => (kind === 'prompt' ? install() : setOpen(true))}>{tr(kind === 'prompt' ? 'Install' : 'Show me how')}</button>
      {open && <Modal onClose={() => setOpen(false)}><h2>{tr('Put TagPaw-an on your phone')}</h2>{kind === 'inapp' && <p>{tr('You opened this inside another app, so it cannot be installed from here.')}</p>}<ol className="howto">{steps.map((s) => <li key={s}>{tr(s)}</li>)}</ol><button className="btn primary" onClick={() => setOpen(false)}>{tr('Done')}</button></Modal>}
    </div>
  );
}
