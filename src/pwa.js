// Install support. The browser's install offer can arrive before the page is drawn, so it is kept here.
let offer = null;
const tell = () => window.dispatchEvent(new Event('tagpaw-install'));
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; tell(); });
window.addEventListener('appinstalled', () => { offer = null; tell(); });
if ('serviceWorker' in navigator && import.meta.env.PROD) window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));

const ua = navigator.userAgent;
const ios = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
const inApp = /FBAN|FBAV|FB_IAB|Messenger|Instagram|TikTok|; wv\)/i.test(ua);
const installed = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// 'no' hides the card: it is installed already, or this browser cannot install it
export const installKind = () => (installed() ? 'no' : inApp ? 'inapp' : offer ? 'prompt' : ios ? 'ios' : 'no');
export async function install() { const e = offer; if (!e) return; offer = null; await e.prompt(); await e.userChoice; tell(); }
