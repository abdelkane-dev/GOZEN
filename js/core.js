/* GOZEN maquette — noyau : état partagé (« backend simulé »), actions, icônes, carte, graphiques.
   Tout est simulé dans le navigateur : aucun paiement, SMS ni GPS réel. */
'use strict';

const STORE_KEY = 'gozen-maquette-v1';
const DATA_GEN = '2026-12-20c'; // changer cette valeur remet les données de démo à neuf chez tout le monde
let S = null;                 // état global partagé par les 3 applications
const A = {};                 // registre des actions (data-a="nom")
const R = {};                 // registre des rendus d'applications

/* ---------- utilitaires ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const fcfa = n => fmt(n) + ' FCFA';
const zen = n => fmt(n) + ' Zen';
const km = n => (Math.round(n * 10) / 10).toString().replace('.', ',') + ' km';
const pct = n => Math.round(n * 100) + ' %';
const r50 = n => Math.max(50, Math.round(n / 50) * 50);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const now = () => Date.now();
const hhmm = ts => new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const dmy = ts => new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const when = ts => { const d = (now() - ts) / 60000; if (d < 1) return "à l'instant"; if (d < 60) return 'il y a ' + Math.floor(d) + ' min'; if (d < 1440) return 'il y a ' + Math.floor(d / 60) + ' h'; return dmy(ts); };
const initials = n => String(n).split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const seq = p => p + '-' + (++S.seq);
const code4 = () => String(1000 + Math.floor(Math.random() * 9000));
/* recherche par identifiant : index en mémoire pour les grandes listes (des dizaines de milliers d'éléments), recherche simple sinon */
const BYID = new WeakMap();
const byId = (arr, id) => { if (!arr) return undefined; if (arr.length < 300) return arr.find(x => x.id === id);
  let c = BYID.get(arr); const hit = c && c.m.get(id); if (hit && hit.id === id) return hit;
  if (!c) BYID.set(arr, c = { m: new Map(), len: 0 });
  /* éléments ajoutés depuis la dernière indexation : en tête (unshift) ou en fin (push) */
  const dl = arr.length - c.len; if (dl > 0 && dl < arr.length / 4) { for (let i = 0; i < dl; i++) { c.m.set(arr[i].id, arr[i]); c.m.set(arr[arr.length - 1 - i].id, arr[arr.length - 1 - i]); } c.len = arr.length; const o = c.m.get(id); if (o && o.id === id) return o; }
  if (dl === 0 && c.full) return undefined;
  c.m = new Map(); for (const x of arr) c.m.set(x.id, x); c.len = arr.length; c.full = true; return c.m.get(id); };
function getPath(o, p) { return p.split('.').reduce((a, k) => a == null ? a : a[k], o); }
function setPath(o, p, v) { const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => (a[k] ??= {}), o); t[last] = v; }

/* ---------- icônes (trait 1,8 px, grille 24) ---------- */
const ICONS = {
  moto: '<circle cx="5.5" cy="16.5" r="3"/><circle cx="18.5" cy="16.5" r="3"/><path d="M8.5 16.5h6.5l-2.5-6h-4M14.5 5.5h2.5l2.5 8M12 10.5h5"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.5L21 8H6"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  bag: '<path d="M6 7h12l1 13H5z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.6-5.5 6.5-5.5s5.5 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .6 3.3 2.6 3.8 5.5"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  help: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.6M8.2 13.2l7.6 4.6"/>',
  wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.3"/>',
  gift: '<path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14"/><path d="M12 7C10 3 6.5 4 7.5 6.5 8 7 12 7 12 7zM12 7c2-4 5.5-3 4.5-.5C16 7 12 7 12 7z"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  idcard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.7-1.6 1.8-2.3 3.2-2.3s2.5.7 3.2 2.3M14 10h4M14 13.5h3"/>',
  building: '<path d="M4 21V8l8-5 8 5v13M9 21v-5h6v5M3 21h18"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  logout: '<path d="M15 4h4v16h-4M10 17l5-5-5-5M15 12H4"/>',
  navi: '<path d="M3 11l18-8-8 18-2-8z"/>',
  tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6"/>',
  helmet: '<path d="M4 15a8 8 0 0 1 16 0v2H4z"/><path d="M12 7v4h8M4 17h16"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>',
  send: '<path d="M4 12l16-8-6 16-3-6z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M17 20h4M20 17v3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v.01M18 15v.01"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  sms: '<path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* ---------- logo officiel GOZEN (assets/logo*.svg) : G rouge italique avec traits de vitesse ---------- */
const WORDMARK_D = 'M37.7 73.9C57.9 73.9 71.3 61.6 71.3 42.6V32.1H38.3V46.6H51.5C51.3 52.5 46.7 56.3 38.4 56.3C27.9 56.3 22.5 49.4 22.5 36.4C22.5 23.5 27.8 16.4 38.1 16.4C45.1 16.4 49 19.7 50 25.1H70.8C69.4 9.3 55 -1.2 37.3 -1.2C17.4 -1.2 2 12.1 2 36.4C2 59.4 16 73.9 37.7 73.9Z M109.3 73.9C129.1 73.9 144.7 60.7 144.7 36.4C144.7 12.1 129.1 -1.2 109.3 -1.2C89.5 -1.2 74 12.1 74 36.4C74 60.5 89.5 73.9 109.3 73.9ZM109.3 56.3C99.8 56.3 94.5 49 94.5 36.4C94.5 23.8 99.8 16.4 109.3 16.4C118.9 16.4 124.2 23.8 124.2 36.4C124.2 49 118.9 56.3 109.3 56.3Z M147.1 72.8H207.4V55.6H172.7C175.3 52.7 177.8 49.9 180.3 47L207.1 15.2V0H147.8V17.2H182.1C179.4 20.1 176.8 23 174.3 25.9L147.1 57.5Z M211.8 72.8H268.1V55.6H232.1V44.7H265.3V28.1H232.1V17.2H268.1V0H211.8Z M273 72.8H293.3V46.2C293.3 43.3 293.3 37.5 293 31C296.4 37.3 299.7 42.9 301.7 46.2L318.3 72.8H339V0H318.7V26.7C318.7 30.1 318.7 36 318.9 41.9C316.1 36.7 313.1 31.3 311.4 28.6L293.7 0H273Z';
/* logoMark(taille) : le G rouge seul. logoMark(taille, fond) : G blanc sur une tuile de couleur (pour fonds rouges ou sombres). */
function logoMark(size = 36, bg) {
  if (!bg) return `<img class="gz-logo-mark" src="assets/logo-mark.svg" width="${Math.round(size * 1.36)}" height="${size}" alt="GOZEN" decoding="async">`;
  return `<span class="gz-logo-tile" style="display:inline-grid;place-items:center;flex:none;width:${size}px;height:${size}px;border-radius:${Math.round(size * .3)}px;background:${bg}"><img src="assets/logo-mark-white.svg" width="${Math.round(size * .74)}" height="${Math.round(size * .74 / 1.36)}" alt="GOZEN" decoding="async"></span>`;
}
/* logo complet (G + GOZEN) ; variante 'white' pour fonds sombres */
function logoFull(height = 32, variant = '') {
  return `<img class="gz-logo" src="assets/logo${variant === 'white' ? '-white' : ''}.svg" width="${Math.round(height * 4.506)}" height="${height}" alt="GOZEN" decoding="async">`;
}
/* mot « GOZEN » dessiné avec les vraies lettres du logo (couleur au choix) */
function wordmark(color = 'currentColor', size = 22) {
  const h = Math.round(size * .74 * 10) / 10;
  return `<svg class="gz-wordmark" viewBox="0 -1.5 343 76" width="${Math.round(h * 4.51)}" height="${h}" role="img" aria-label="GOZEN" style="display:inline-block;vertical-align:middle;color:${color}"><path fill="currentColor" d="${WORDMARK_D}"/></svg>`;
}

/* ---------- état ---------- */
function load() { try { const raw = localStorage.getItem(STORE_KEY); if (raw) { const s = JSON.parse(raw); if (s && s.v === 1 && s.gen === DATA_GEN) return migrateGeo(s); } } catch (e) { } return null; }
/* données sauvegardées avant la carte réelle : replacer les motos près de leur quartier */
function migrateGeo(s) {
  if (s.geo2) return s;
  for (const p of s.partners || []) { const z = ZONES[p.zone]; if (z) p.pos = { x: z.x + (Math.random() - .5) * 50, y: z.y + (Math.random() - .5) * 40 }; }
  for (const m of s.missions || []) if (m.start) { const p = (s.partners || []).find(x => x.id === m.partnerId); m.start = p ? { ...p.pos } : { x: ZONES[m.from].x, y: ZONES[m.from].y }; }
  s.geo2 = true; return s;
}
/* les secrets tapés (mots de passe) ne quittent jamais la mémoire de la page, même si un conteneur devenait énumérable */
const SECRET_KEYS = new Set(['lgSecret', 'gzsSecret']);
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S, (k, v) => SECRET_KEYS.has(k) ? undefined : v)); } catch (e) { } }
let renderQueued = false;
function commit() { save(); if (!renderQueued) { renderQueued = true; requestAnimationFrame(() => { renderQueued = false; renderApps(); }); } }

function audit(action, target, who) {
  const actor = who || currentActor();
  S.audit.unshift({ id: seq('AU'), ts: now(), who: actor.name, role: actor.role, action, target });
}
function currentActor() {
  const c = S.ui.control;
  if (c.role === 'admin') { const a = typeof ACCOUNTS !== 'undefined' && ACCOUNTS[c.email]; const L = a && typeof ADM_LEVELS !== 'undefined' && ADM_LEVELS[a.level]; return { name: a ? a.name : 'Kadiatou Keïta', role: L ? 'Admin · ' + L.n : 'Administratrice centrale' }; }
  const staff = (S.staff || []).find(x => x.email === c.email);
  if (staff) return { name: staff.name, role: staff.post + ' · ' + ((S.agencies || []).find(a => a.id === staff.agency)?.name || 'Agence') };
  return { name: 'Awa Traoré', role: 'Agente · Agence ACI 2000' };
}
function notify(to, title, body, kind = 'info', channel = 'push') {
  S.notifs.unshift({ id: seq('NT'), to, title, body, kind, channel, ts: now(), read: false });
}

/* ---------- toasts ---------- */
function toast(app, msg, kind = 'ok') {
  const wrap = document.querySelector(`[data-toasts="${app}"]`) || document.querySelector('[data-toasts="control"]');
  if (!wrap) return;
  if (app === 'partner') wrap.classList.add('partner-toast');
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.setAttribute('role', 'status');
  /* le message est toujours du texte (noms d'agence, de personne… saisis par des utilisateurs) : jamais interprété comme du HTML */
  el.innerHTML = ic(kind === 'bad' ? 'alert' : kind === 'info' ? 'info' : 'check') + '<div></div>';
  /* messages déjà passés par esc() : on retrouve le texte lisible (posé en textContent, donc sans danger) */
  el.lastChild.textContent = String(msg ?? '').replace(/&(amp|lt|gt|quot|#39);/g, (m, x) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[x]));
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

/* ---------- géographie réelle de Bamako ----------
   Les quartiers ont de vraies coordonnées (lat/lng, approximatives). La logique métier
   (trajets, distances, ETA) calcule dans un repère plan en « unités » : 1 unité = 15 m.
   toLL()/fromLL() convertissent entre ce repère et la carte réelle (Leaflet, js/map.js). */
const KM_PER_UNIT = 0.015;
/* générateur pseudo-aléatoire déterministe (séries de démo stables) */
function mapRng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const GEO = { lat0: 12.6643, lng0: -8.0613, kx: 108.63 / KM_PER_UNIT, ky: 110.6 / KM_PER_UNIT };
const fromLL = (lat, lng) => ({ x: +((lng - GEO.lng0) * GEO.kx).toFixed(1), y: +((GEO.lat0 - lat) * GEO.ky).toFixed(1) });
const toLL = p => [GEO.lat0 - p.y / GEO.ky, GEO.lng0 + p.x / GEO.kx];
const zoneAt = (name, lat, lng, bank) => Object.assign({ name, lat, lng, bank }, fromLL(lat, lng));
const ZONES = {
  lafiabougou: zoneAt('Lafiabougou', 12.6450, -8.0420, 'N'),
  hamdallaye: zoneAt('Hamdallaye', 12.6440, -8.0230, 'N'),
  aci: zoneAt('ACI 2000', 12.6385, -8.0240, 'N'),
  centre: zoneAt('Dabanani', 12.6520, -7.9990, 'N'),
  badalabougou: zoneAt('Badalabougou', 12.6250, -7.9930, 'S'),
  kalaban: zoneAt('Kalaban-Coura', 12.5880, -7.9990, 'S'),
  sogoniko: zoneAt('Sogoniko', 12.5960, -7.9640, 'S'),
  faladie: zoneAt('Faladié', 12.6080, -7.9580, 'S'),
  magnambougou: zoneAt('Magnambougou', 12.6130, -7.9430, 'S'),
  /* quartiers ajoutés le 20/12/2026 (positions approximatives) */
  djicoroni: zoneAt('Djicoroni Para', 12.6400, -8.0500, 'N'),
  sebenikoro: zoneAt('Sébénikoro', 12.6420, -8.0700, 'N'),
  lassa: zoneAt('Lassa', 12.6600, -8.0450, 'N'),
  darsalam: zoneAt('Dar Salam', 12.6550, -8.0110, 'N'),
  pointg: zoneAt('Point G', 12.6690, -8.0090, 'N'),
  bamakocoura: zoneAt('Bamako-Coura', 12.6490, -8.0060, 'N'),
  missira: zoneAt('Missira', 12.6610, -7.9980, 'N'),
  medina: zoneAt('Médina Coura', 12.6570, -7.9870, 'N'),
  bagadadji: zoneAt('Bagadadji', 12.6500, -7.9890, 'N'),
  hippodrome: zoneAt('Hippodrome', 12.6610, -7.9880, 'N'),
  quinzambougou: zoneAt('Quinzambougou', 12.6560, -7.9790, 'N'),
  niarela: zoneAt('Niaréla', 12.6470, -7.9760, 'N'),
  korofina: zoneAt('Korofina', 12.6680, -7.9790, 'N'),
  djelibougou: zoneAt('Djélibougou', 12.6720, -7.9650, 'N'),
  banconi: zoneAt('Banconi', 12.6830, -7.9880, 'N'),
  boulkassou: zoneAt('Boulkassoumbougou', 12.6800, -7.9550, 'N'),
  torokoro: zoneAt('Torokorobougou', 12.6180, -7.9900, 'S'),
  daoudabougou: zoneAt('Daoudabougou', 12.6060, -7.9790, 'S'),
  sabalibougou: zoneAt('Sabalibougou', 12.5920, -7.9850, 'S'),
  bacodjicoroni: zoneAt('Baco Djicoroni', 12.6100, -8.0150, 'S'),
  banankabougou: zoneAt('Banankabougou', 12.6050, -7.9350, 'S'),
  niamakoro: zoneAt('Niamakoro', 12.5900, -7.9450, 'S'),
  yirimadio: zoneAt('Yirimadio', 12.5960, -7.9150, 'S'),
  missabougou: zoneAt('Missabougou', 12.6250, -7.9200, 'S'),
  senou: zoneAt('Sénou', 12.5620, -7.9500, 'S'),
  kalabancoro: zoneAt('Kalaban Coro', 12.5560, -8.0000, 'S'),
};
/* fleuve Niger (axe approximatif, d'ouest en est) et ponts : extrémité nord / sud */
const RIVER_LL = [[12.6262, -8.0700], [12.6300, -8.0400], [12.6322, -8.0150], [12.6330, -8.0000], [12.6328, -7.9850], [12.6345, -7.9700], [12.6390, -7.9500], [12.6440, -7.9300]];
const RIVER = RIVER_LL.map(([a, b]) => fromLL(a, b));
const bridgeAt = (name, nLat, nLng, sLat, sLng) => { const n = fromLL(nLat, nLng), s = fromLL(sLat, sLng); return { name, n, s, x: (n.x + s.x) / 2, y: (n.y + s.y) / 2 }; };
const BRIDGES = [
  bridgeAt('Pont Roi Fahd', 12.6372, -8.0040, 12.6290, -8.0020),
  bridgeAt('Pont des Martyrs', 12.6378, -7.9930, 12.6292, -7.9905),
  bridgeAt('Pont de l’Amitié', 12.6420, -7.9555, 12.6330, -7.9575),
];
const zoneName = id => ZONES[id]?.name || id;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function riverY(x) {
  if (x <= RIVER[0].x) return RIVER[0].y;
  for (let i = 1; i < RIVER.length; i++) if (x <= RIVER[i].x) { const a = RIVER[i - 1], b = RIVER[i]; return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x); }
  return RIVER[RIVER.length - 1].y;
}
function bankOf(p) { return p.bank || (p.y < riverY(p.x) ? 'N' : 'S'); }
/* trajet par les rues entre deux quartiers (js/roads.js), sinon tracé simplifié par le pont le plus proche */
function zoneKeyAt(p) { for (const k in ZONES) if (Math.abs(ZONES[k].x - p.x) < 1e-6 && Math.abs(ZONES[k].y - p.y) < 1e-6) return k; return null; }
function roadPath(a, b) {
  if (typeof ROADS_LL === 'undefined') return null;
  const ka = zoneKeyAt(a), kb = zoneKeyAt(b); if (!ka || !kb || ka === kb) return null;
  let ll = ROADS_LL[ka + '>' + kb], rev = false; if (!ll) { ll = ROADS_LL[kb + '>' + ka]; rev = true; } if (!ll) return null;
  const pts = (rev ? ll.slice().reverse() : ll).map(([la, ln]) => fromLL(la, ln));
  pts[0] = { x: a.x, y: a.y }; pts[pts.length - 1] = { x: b.x, y: b.y }; return pts;
}
function route(a, b) { return roadPath(a, b) || routeStraight(a, b); }
function routeStraight(a, b) {
  if (bankOf(a) === bankOf(b)) return [{ x: a.x, y: a.y }, { x: b.x, y: b.y }];
  const n = bankOf(a) === 'N';
  let best = BRIDGES[0], bd = Infinity;
  for (const br of BRIDGES) { const d = dist(a, n ? br.n : br.s) + dist(n ? br.s : br.n, b) + dist(br.n, br.s); if (d < bd) { bd = d; best = br; } }
  const e1 = n ? best.n : best.s, e2 = n ? best.s : best.n;
  return [{ x: a.x, y: a.y }, { x: e1.x, y: e1.y }, { x: e2.x, y: e2.y }, { x: b.x, y: b.y }];
}
const polyLen = pts => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);
function along(pts, t) {
  const L = polyLen(pts) * clamp(t, 0, 1); let acc = 0;
  for (let i = 1; i < pts.length; i++) { const d = dist(pts[i - 1], pts[i]); if (acc + d >= L) { const f = d ? (L - acc) / d : 0; return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f }; } acc += d; }
  return { ...pts[pts.length - 1] };
}
/* distance routière ≈ distance à vol d'oiseau × 1,3 (détours des rues) */
const routeKm = (from, to) => Math.max(1.2, polyLen(routeStraight(ZONES[from], ZONES[to])) * KM_PER_UNIT * 1.3); // tarif inchangé : base à vol d'oiseau × 1,3

/* positions et distances d'une mission */
function legs(m) {
  const P = ZONES[m.from], D = ZONES[m.to];
  return { l1: m.start ? route(m.start, P) : null, l2: route(P, D) };
}
function posOf(m) {
  const { l1, l2 } = legs(m); const P = ZONES[m.from], D = ZONES[m.to];
  switch (m.status) {
    case 'accepted': return m.start || P;
    case 'to_pickup': return along(l1, m.progress);
    case 'at_pickup': case 'picked': return { x: P.x, y: P.y };
    case 'delivering': return along(l2, m.progress);
    default: return { x: D.x, y: D.y };
  }
}
/* trajet restant d'une mission (pour l'itinéraire tracé sur la carte) */
function restPath(m) {
  const { l1, l2 } = legs(m); const p = posOf(m);
  const cut = (pts, t) => { const L = polyLen(pts) * clamp(t || 0, 0, 1); let acc = 0, i = 1; for (; i < pts.length; i++) { acc += dist(pts[i - 1], pts[i]); if (acc >= L) break; } return [p, ...pts.slice(i)]; };
  if (m.status === 'accepted' && l1) return [p, ...l1.slice(1), ...l2.slice(1)];
  if (m.status === 'to_pickup' && l1) return [...cut(l1, m.progress), ...l2.slice(1)];
  if (m.status === 'delivering') return cut(l2, m.progress);
  if (m.status === 'at_dest' || m.status === 'done') return [];
  return [p, ...l2.slice(1)];
}
function remainingKm(m) {
  const { l1, l2 } = legs(m); const k = KM_PER_UNIT * (typeof ROADS_LL !== 'undefined' ? 1.05 : 1.3); // trajets par les rues : déjà la vraie longueur
  switch (m.status) {
    case 'open': return polyLen(l2) * k;
    case 'accepted': return (polyLen(l1) + polyLen(l2)) * k;
    case 'to_pickup': return (polyLen(l1) * (1 - m.progress) + polyLen(l2)) * k;
    case 'at_pickup': case 'picked': return polyLen(l2) * k;
    case 'delivering': return polyLen(l2) * (1 - m.progress) * k;
    default: return 0;
  }
}
const etaMin = kmv => Math.max(1, Math.ceil(kmv / 22 * 60)); // 22 km/h : vitesse moyenne prudente en ville

/* La carte réelle (Leaflet + tuiles CARTO/OpenStreetMap) est dans js/map.js.
   mapSVG() est conservé pour compatibilité : il renvoie le conteneur de carte réelle. */
function mapSVG(o = {}) { return typeof mapHTML === 'function' ? mapHTML(o) : '<div class="gmap gmap-off" role="img" aria-label="Carte de Bamako"></div>'; }
/* ---------- graphiques SVG (couleurs via variables CSS --ch-*, valeurs claires par défaut) ---------- */
let CHART_UID = 0;
function barChart(vals, labels, o = {}) {
  const w = o.w || 320, h = o.h || 140, pb = 20, pt = 18, n = vals.length, max = Math.max(...vals, 1) * 1.1;
  const bw = (w / n) * .5, gap = w / n;
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(o.label || 'Graphique')}">`;
  [.33, .66].forEach(f => s += `<line x1="0" x2="${w}" y1="${pt + (h - pb - pt) * f}" y2="${pt + (h - pb - pt) * f}" style="stroke:var(--ch-grid,#EEEAE3)" stroke-dasharray="2 4"/>`);
  s += `<line x1="0" x2="${w}" y1="${h - pb}" y2="${h - pb}" style="stroke:var(--ch-axis,#E5E0D7)"/>`;
  vals.forEach((v, i) => {
    const bh = (h - pb - pt) * v / max, x = i * gap + (gap - bw) / 2, y = h - pb - bh, hi = o.hi === i || (o.hi == null && i === n - 1);
    s += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="3" style="fill:${hi ? (o.color || 'var(--ch-accent,#941F32)') : (o.soft || 'var(--ch-soft,#E8D2D6)')}"><title>${esc(labels[i])} : ${esc(o.fmt ? o.fmt(v) : fmt(v))}</title></rect>`;
    s += `<text x="${x + bw / 2}" y="${h - 5}" text-anchor="middle">${esc(labels[i])}</text>`;
    if (hi) s += `<text x="${x + bw / 2}" y="${y - 5}" text-anchor="middle" class="lbl" font-weight="700">${esc(o.fmt ? o.fmt(v) : fmt(v))}</text>`;
  });
  return s + '</svg>';
}
function areaChart(vals, labels, o = {}) {
  const w = o.w || 600, h = o.h || 200, pb = 22, pt = 14, pl = 4, n = vals.length, max = Math.max(...vals) * 1.15, min = 0;
  const X = i => pl + i * (w - pl * 2) / (n - 1), Y = v => pt + (h - pb - pt) * (1 - (v - min) / (max - min));
  const line = vals.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join('');
  const c = o.color || 'var(--ch-accent,#941F32)', gid = 'gzg' + (++CHART_UID);
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(o.label || 'Évolution')}"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${c};stop-opacity:.22"/><stop offset="1" style="stop-color:${c};stop-opacity:0"/></linearGradient></defs>`;
  [0.25, .5, .75].forEach(f => s += `<line x1="0" x2="${w}" y1="${pt + (h - pb - pt) * f}" y2="${pt + (h - pb - pt) * f}" style="stroke:var(--ch-grid,#EEEAE3)" stroke-dasharray="2 4"/>`);
  s += `<path d="${line}L${X(n - 1)},${h - pb}L${X(0)},${h - pb}Z" fill="url(#${gid})"/><path d="${line}" fill="none" style="stroke:${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  if (o.vals2) { const l2 = o.vals2.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(''); s += `<path d="${l2}" fill="none" style="stroke:var(--ch-ink,#202A39)" stroke-opacity=".55" stroke-width="1.6" stroke-dasharray="4 4"/>`; }
  const step = Math.ceil(n / 8);
  labels.forEach((l, i) => { if (i % step === 0 || i === n - 1) s += `<text x="${X(i)}" y="${h - 5}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${esc(l)}</text>`; });
  s += `<line x1="${X(n - 1)}" x2="${X(n - 1)}" y1="${pt}" y2="${h - pb}" style="stroke:${c}" stroke-opacity=".3" stroke-dasharray="2 3"/><circle cx="${X(n - 1)}" cy="${Y(vals[n - 1])}" r="4" style="fill:${c};stroke:var(--ch-bg,#fff)" stroke-width="2"/>`;
  return s + '</svg>';
}
function donut(parts, o = {}) {
  const sz = o.size || 150, th = o.thick || 16, r = sz / 2 - th / 2 - 2, C = 2 * Math.PI * r, tot = parts.reduce((a, p) => a + p.v, 0) || 1;
  let off = 0, s = `<svg viewBox="0 0 ${sz} ${sz}" width="${sz}" height="${sz}" role="img" aria-label="${esc(o.label || 'Répartition')}"><circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" fill="none" style="stroke:var(--ch-track,#F1EEE8)" stroke-width="${th}"/><g transform="rotate(-90 ${sz / 2} ${sz / 2})">`;
  for (const p of parts) { const L = C * p.v / tot; s += `<circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" fill="none" stroke="${p.c}" stroke-width="${th}" stroke-dasharray="${Math.max(0, L - 2)} ${C}" stroke-dashoffset="${-off}"><title>${esc(p.l)} : ${pct(p.v / tot)}</title></circle>`; off += L; }
  s += `</g><text x="50%" y="${o.sub ? '49%' : '55%'}" text-anchor="middle" font-family="var(--f-display)" font-weight="700" font-size="${Math.round(sz / 6.5)}" style="fill:var(--ch-ink,#202A39)" class="num">${esc(o.center || fmt(tot))}</text><text x="50%" y="63%" text-anchor="middle" font-size="10.5" style="fill:var(--ch-sub,#8A909B)">${esc(o.sub || '')}</text></svg>`;
  return s;
}
const legendHTML = parts => `<div class="col legend-list" style="gap:7px">${parts.map(p => `<div class="row small"><i class="dot" style="color:${p.c}"></i><span class="grow">${esc(p.l)}</span><b class="num">${p.show || fmt(p.v)}</b></div>`).join('')}</div>`;

/* ---------- photos et signature simulées ---------- */
function fakePhoto(kind, m) {
  const label = kind === 'pickup' ? 'Photo de collecte' : 'Photo de livraison';
  const z = kind === 'pickup' ? ZONES[m.from] : ZONES[m.to];
  return `<div class="photo-ph"><svg viewBox="0 0 320 150" width="100%" height="150" preserveAspectRatio="xMidYMid slice"><rect width="320" height="150" fill="#CFC6B8"/><rect y="98" width="320" height="52" fill="#B8AD9C"/><rect x="0" y="20" width="110" height="80" fill="#DCD4C8"/><g transform="translate(150 50)"><path d="M0 18L44 0l44 18v42L44 78 0 60z" fill="#B98B57"/><path d="M0 18l44 18 44-18M44 36v42" stroke="#8E6538" stroke-width="2" fill="none"/><rect x="30" y="44" width="28" height="12" fill="#F7F5F1" transform="skewY(-22)"/></g></svg><div class="stamp">${label} simulée · ${esc(z.name)} · ${hhmm(m.log?.slice(-1)[0]?.ts || now())} · GPS ${(12.6 + z.y / 10000).toFixed(4)}, ${(-8.0 + z.x / 10000).toFixed(4)}</div></div>`;
}
let SIG_DRAWING = false;
function bindSignature(canvas, onDone) {
  const ctx = canvas.getContext('2d'); const r = canvas.getBoundingClientRect();
  canvas.width = r.width * 2; canvas.height = r.height * 2; ctx.scale(2, 2);
  ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.strokeStyle = '#202A39';
  let down = false, drawn = 0;
  const pos = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.onpointerdown = e => { down = true; SIG_DRAWING = true; canvas.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(...pos(e)); };
  canvas.onpointermove = e => { if (!down) return; ctx.lineTo(...pos(e)); ctx.stroke(); drawn++; };
  canvas.onpointerup = canvas.onpointercancel = () => { down = false; SIG_DRAWING = false; if (drawn > 8) onDone(canvas.toDataURL('image/png')); };
}

/* ---------- feuille de suivi : ouverture/fermeture au glissement ---------- */
let TRACK_SHEET_DRAG = null;
let TRACK_SHEET_SUPPRESS_CLICK = false;
document.addEventListener('click', e => {
  if (!TRACK_SHEET_SUPPRESS_CLICK) return;
  TRACK_SHEET_SUPPRESS_CLICK = false;
  if (e.target.closest('.gz-dsheet-grab[data-a="c_trk"]')) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
document.addEventListener('pointerdown', e => {
  TRACK_SHEET_SUPPRESS_CLICK = false;
  const grip = e.target.closest('.gz-dsheet-grab[data-a="c_trk"]');
  if (!grip || e.button > 0) return;
  const sheet = grip.closest('.gz-dsheet');
  if (!sheet) return;
  TRACK_SHEET_DRAG = { sheet, y: e.clientY, state: sheet.dataset.state || 'closed', moved: false };
  sheet.classList.add('dragging');
  try { grip.setPointerCapture(e.pointerId); } catch (_) {}
});
document.addEventListener('pointermove', e => {
  const drag = TRACK_SHEET_DRAG;
  if (!drag) return;
  const dy = e.clientY - drag.y;
  if (Math.abs(dy) > 4) drag.moved = true;
  if (!drag.moved) return;
  const offset = drag.state === 'open' ? Math.max(0, dy) : Math.min(0, dy);
  drag.sheet.style.setProperty('--drag', offset + 'px');
});
function finishTrackSheetDrag(e) {
  const drag = TRACK_SHEET_DRAG;
  if (!drag) return;
  TRACK_SHEET_DRAG = null;
  const dy = e.clientY - drag.y;
  drag.sheet.classList.remove('dragging');
  drag.sheet.style.removeProperty('--drag');
  if (drag.moved && Math.abs(dy) > 48 && typeof A.c_trk === 'function') { TRACK_SHEET_SUPPRESS_CLICK = true; A.c_trk(); }
}
document.addEventListener('pointerup', finishTrackSheetDrag);
document.addEventListener('pointercancel', finishTrackSheetDrag);

/* ---------- délégation d'événements ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  if (el.dataset.a === 'noop') return;
  const fn = A[el.dataset.a]; if (!fn) return;
  e.preventDefault();
  /* anti double-clic : la même action sur le même bouton est ignorée pendant 700 ms (argent, validations) */
  const now = Date.now(); if (el.__gzT && now - el.__gzT < 700 && el.getAttribute('role') !== 'switch') return; /* anti double envoi, sauf interrupteurs */ el.__gzT = now;
  fn(el.dataset, el, e);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('svg [data-a], g[data-a]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  if (e.key === 'Escape') { for (const k of ['client', 'partner', 'control']) if (S.ui[k].sheet) { S.ui[k].sheet = null; commit(); break; } }
});
document.addEventListener('input', e => {
  const el = e.target; if (!el.dataset.bind) return;
  setPath(S, el.dataset.bind, el.type === 'checkbox' ? el.checked : el.value);
  if (el.dataset.secret !== undefined) return; /* mot de passe : rien à sauvegarder */
  if (el.dataset.live !== undefined) commit(); else save();
});
document.addEventListener('change', e => {
  const el = e.target; if (!el.dataset.bind || el.tagName !== 'SELECT') return;
  setPath(S, el.dataset.bind, el.value); commit();
});

/* après un rendu : rattacher les cartes réelles persistantes (js/map.js) dans leurs nouveaux conteneurs */
let hydrateQueued = false;
function scheduleHydrate() {
  if (hydrateQueued || typeof hydrateMaps !== 'function') return; hydrateQueued = true;
  requestAnimationFrame(() => { hydrateQueued = false; try { hydrateMaps(); } catch (e) { console.warn('Carte :', e); } });
}

/* rendu en conservant défilement et focus */
function paint(container, html) {
  if (!container) return;
  if (SIG_DRAWING && container.querySelector('#sigpad')) return; // ne pas effacer une signature en cours
  const scrolls = {}; $$('[data-key]', container).forEach(el => scrolls[el.dataset.key] = el.scrollTop);
  const ae = document.activeElement; const focusBind = ae && container.contains(ae) ? (ae.dataset.bind || null) : null;
  const sel = focusBind && 'selectionStart' in ae ? [ae.selectionStart, ae.selectionEnd] : null;
  container.innerHTML = html;
  scheduleHydrate();
  $$('[data-key]', container).forEach(el => { if (scrolls[el.dataset.key] != null) el.scrollTop = scrolls[el.dataset.key]; });
  if (focusBind) { const f = container.querySelector(`[data-bind="${focusBind}"]`); if (f) { f.focus(); if (sel) try { f.setSelectionRange(...sel); } catch (e) { } } }
}
