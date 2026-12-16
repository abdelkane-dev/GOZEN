/* GOZEN : service worker de la maquette.
   - Navigation : réseau d'abord ; sans réseau, l'écran « Pas de connexion » GOZEN (jamais une page à moitié chargée).
   - Fichiers du site (même origine, GET) : réseau d'abord avec copie en cache, cache si hors ligne.
   - Jamais intercepté : autres origines (tuiles de carte, polices), futures routes /api/, paiements LigdiCash.
   Changer VERSION à chaque mise en ligne. */
const VERSION = 'gozen-v1';
const SHELL = ['/site.webmanifest', '/icons/icon-192.png', '/icons/icon.svg', '/assets/logo-white.svg'];

const OFFLINE_HTML = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#5E1220"><meta name="robots" content="noindex">
<title>GOZEN · Pas de connexion</title>
<style>
  * { box-sizing: border-box; } html, body { margin: 0; height: 100%; }
  body { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: max(24px, env(safe-area-inset-top)) 24px max(24px, env(safe-area-inset-bottom));
    background: radial-gradient(110% 60% at 90% 0%, rgba(255,255,255,.10), transparent 60%), linear-gradient(165deg, #941F32 0%, #5E1220 70%);
    color: #fff; font: 16px/1.5 'Instrument Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; text-align: center; }
  img { width: 132px; height: auto; margin-bottom: 40px; filter: brightness(0) invert(1); }
  .sig { display: grid; place-items: center; width: 68px; height: 68px; border-radius: 20px; background: rgba(255,255,255,.10); border: 1px solid rgba(255,255,255,.18); margin-bottom: 20px; }
  h1 { margin: 0 0 8px; font: 700 26px/1.2 'Bricolage Grotesque', system-ui, sans-serif; letter-spacing: -.015em; }
  p { margin: 0 auto; max-width: 30ch; color: #F6DCE0; }
  a { margin-top: 28px; display: inline-flex; align-items: center; min-height: 46px; padding: 0 26px; border-radius: 12px; background: #fff; color: #5E1220; font-weight: 700; text-decoration: none; }
  a:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
  small { display: block; margin-top: 18px; color: #EBC3CA; font-size: 13px; max-width: 34ch; }
</style></head>
<body>
  <img src="/assets/logo-white.svg" alt="GOZEN">
  <div class="sig" aria-hidden="true"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8.5a15 15 0 0 1 20 0"/><path d="M5.5 12a10 10 0 0 1 13 0"/><path d="M9 15.5a5 5 0 0 1 6 0"/><path d="M12 19h.01"/><path d="M3 3l18 18"/></svg></div>
  <h1>Pas de connexion</h1>
  <p>Vérifiez vos données mobiles ou le Wi-Fi, puis réessayez.</p>
  <a href="">Réessayer</a>
  <small>Votre course en cours n’est pas perdue. Aucun paiement n’est lancé sans connexion.</small>
</body></html>`;

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const offline = () => new Response(OFFLINE_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/.well-known/')) return;
  if (req.mode === 'navigate') { ev.respondWith(fetch(req).catch(offline)); return; }
  ev.respondWith(fetch(req).then(res => {
    if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then(r => r || Response.error())));
});
