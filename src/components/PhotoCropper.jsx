import { useCallback, useEffect, useState } from 'react';
import Cropper from 'react-easy-crop';
import { tr } from '../i18n';
import { Err, Modal } from './ui';

const MAX = 1200;

function cut(img, a) {
  const w = Math.min(MAX, Math.round(a.width));
  const c = document.createElement('canvas');
  c.width = w; c.height = Math.round(w * a.height / a.width);
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(img, a.x, a.y, a.width, a.height, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(new File([b], 'pet.jpg', { type: 'image/jpeg' })) : no(new Error('Could not crop this photo.'))), 'image/jpeg', 0.9));
}

// source is a File the admin just chose, or the web address of the pet's current photo.
export default function PhotoCropper({ source, onDone, onClose }) {
  const [url, setUrl] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    let made = null, live = true;
    (async () => {
      try {
        const blob = typeof source === 'string' ? await fetch(source).then((r) => { if (!r.ok) throw new Error(); return r.blob(); }) : source;
        made = URL.createObjectURL(blob);
        await new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = no; i.src = made; });
        if (live) setUrl(made);
      } catch { if (live) setError(new Error('This photo cannot be opened. Please use a JPG, PNG or WebP photo.')); }
    })();
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [source]);
  const complete = useCallback((_p, px) => setArea(px), []);
  async function done() {
    setBusy(true);
    try { const i = new Image(); i.src = url; await i.decode(); onDone(await cut(i, area)); } catch (e) { setError(e); setBusy(false); }
  }
  return (
    <Modal onClose={onClose}>
      <h2>{tr('Crop photo')}</h2><p>{tr('Drag the photo to move it. Use the slider, or pinch, to zoom.')}</p>
      {url && <div className="cropbox"><Cropper image={url} crop={crop} zoom={zoom} aspect={4 / 3} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={complete} /></div>}
      {url && <label className="f">{tr('Zoom')}<input type="range" min="1" max="3" step="0.05" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>}
      <Err error={error} />
      <div className="row">{url && <button type="button" className="btn primary" disabled={!area || busy} onClick={done}>{tr('Use this photo')}</button>}<button type="button" className="btn" onClick={onClose}>{tr('Cancel')}</button></div>
    </Modal>
  );
}
