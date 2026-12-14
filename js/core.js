/* GOZEN maquette — noyau : état partagé (« backend simulé »), actions, icônes, carte, graphiques.
   Tout est simulé dans le navigateur : aucun paiement, SMS ni GPS réel. */
'use strict';

const STORE_KEY = 'gozen-maquette-v1';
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
const byId = (arr, id) => arr.find(x => x.id === id);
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

/* ---------- logo GOZEN : un G tracé comme une route, le point champagne marque la destination ---------- */
function logoMark(size = 36, bg = '#941F32') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" role="img" aria-label="GOZEN"><rect width="48" height="48" rx="14" fill="${bg}"/><path d="M33.6 15.2A12.6 12.6 0 1 0 36.6 26H25" fill="none" stroke="#fff" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="35.4" cy="14" r="3.1" fill="#C6A56B"/></svg>`;
}
function wordmark(color = 'currentColor', size = 22) {
  return `<span style="font-family:var(--f-display);font-weight:800;font-size:${size}px;letter-spacing:-.03em;color:${color}">GOZEN</span>`;
}

/* ---------- état ---------- */
function load() { try { const raw = localStorage.getItem(STORE_KEY); if (raw) { const s = JSON.parse(raw); if (s && s.v === 1) return s; } } catch (e) { } return null; }
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { } }
let renderQueued = false;
function commit() { save(); if (!renderQueued) { renderQueued = true; requestAnimationFrame(() => { renderQueued = false; renderApps(); }); } }

function audit(action, target, who) {
  const actor = who || currentActor();
  S.audit.unshift({ id: seq('AU'), ts: now(), who: actor.name, role: actor.role, action, target });
}
function currentActor() {
  const c = S.ui.control;
  return c.role === 'admin' ? { name: 'Kadiatou Keïta', role: 'Administratrice centrale' } : { name: 'Awa Traoré', role: 'Agente · Agence ACI 2000' };
}
function notify(to, title, body, kind = 'info', channel = 'push') {
  S.notifs.unshift({ id: seq('NT'), to, title, body, kind, channel, ts: now(), read: false });
}

/* ---------- toasts ---------- */
function toast(app, msg, kind = 'ok') {
  const wrap = document.querySelector(`[data-toasts="${app}"]`) || document.querySelector('[data-toasts="control"]');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.setAttribute('role', 'status');
  el.innerHTML = ic(kind === 'bad' ? 'alert' : kind === 'info' ? 'info' : 'check') + `<div>${msg}</div>`;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

/* ---------- géographie de Bamako (schématique, simulée) ---------- */
const MAP_W = 1000, MAP_H = 700, KM_PER_UNIT = 0.02;
const ZONES = {
  lafiabougou: { name: 'Lafiabougou', x: 140, y: 205, bank: 'N' },
  hamdallaye: { name: 'Hamdallaye', x: 275, y: 150, bank: 'N' },
  aci: { name: 'ACI 2000', x: 365, y: 255, bank: 'N' },
  centre: { name: 'Centre-ville', x: 545, y: 215, bank: 'N' },
  badalabougou: { name: 'Badalabougou', x: 455, y: 470, bank: 'S' },
  kalaban: { name: 'Kalaban-Coura', x: 300, y: 590, bank: 'S' },
  sogoniko: { name: 'Sogoniko', x: 610, y: 565, bank: 'S' },
  faladie: { name: 'Faladié', x: 715, y: 480, bank: 'S' },
  magnambougou: { name: 'Magnambougou', x: 860, y: 520, bank: 'S' },
};
const BRIDGES = [{ name: 'Pont des Martyrs', x: 470, y: 372 }, { name: 'Pont Roi Fahd', x: 585, y: 362 }, { name: 'Pont de l’Amitié', x: 800, y: 398 }];
const ROADS = [['lafiabougou', 'hamdallaye'], ['hamdallaye', 'aci'], ['aci', 'centre'], ['hamdallaye', 'centre'], ['lafiabougou', 'aci'], ['badalabougou', 'kalaban'], ['badalabougou', 'faladie'], ['faladie', 'magnambougou'], ['sogoniko', 'faladie'], ['kalaban', 'sogoniko'], ['badalabougou', 'sogoniko']];
const zoneName = id => ZONES[id]?.name || id;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function bankOf(p) { return p.bank || (p.y < 370 ? 'N' : 'S'); }
function route(a, b) {
  if (bankOf(a) === bankOf(b)) return [{ x: a.x, y: a.y }, { x: b.x, y: b.y }];
  let best = BRIDGES[0], bd = Infinity;
  for (const br of BRIDGES) { const d = dist(a, br) + dist(br, b); if (d < bd) { bd = d; best = br; } }
  const n = bankOf(a) === 'N';
  return [{ x: a.x, y: a.y }, { x: best.x, y: best.y + (n ? -22 : 22) }, { x: best.x, y: best.y + (n ? 22 : -22) }, { x: b.x, y: b.y }];
}
const polyLen = pts => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);
function along(pts, t) {
  const L = polyLen(pts) * clamp(t, 0, 1); let acc = 0;
  for (let i = 1; i < pts.length; i++) { const d = dist(pts[i - 1], pts[i]); if (acc + d >= L) { const f = d ? (L - acc) / d : 0; return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f }; } acc += d; }
  return { ...pts[pts.length - 1] };
}
const routeKm = (from, to) => Math.max(1.2, polyLen(route(ZONES[from], ZONES[to])) * KM_PER_UNIT);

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
function remainingKm(m) {
  const { l1, l2 } = legs(m); const k = KM_PER_UNIT;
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

/* ---------- rendu de carte SVG (Bamako schématique, simulée) ----------
   Deux thèmes : clair par défaut (beige/ivoire), o.theme:'dark' (salle de commande).
   Trame de rues générée de façon déterministe ; le fleuve masque les rues. */
const MAP_T = {
  light: { bg: '#EEE9E0', grid: '#FBF9F5', gridOp: .55, qFill: 'rgba(148,31,50,.035)', qLine: 'rgba(32,42,57,.13)', street: '#FFFFFF', streetOp: .9, art: '#FFFFFF', artCase: '#D9D0C1', hw: '#F4E7CC', hwCase: '#D6BF93', shore: '#D3DEE6', water: '#B9CCDB', core: '#C6D7E4', sheen: 'rgba(255,255,255,.7)', park: '#DCE2CC', label: '#5F6878', river: '#6F88A0', bridge: '#FFFFFF', bridgeCase: '#BFB5A5', route: '#941F32', lead: '#202A39', flow: '#2F7A56', ring: '#FFFFFF', agency: '#C6A56B', agencyInk: '#202A39' },
  dark: { bg: '#0A0F17', grid: '#141C28', gridOp: 1, qFill: 'rgba(198,165,107,.035)', qLine: 'rgba(198,165,107,.24)', street: '#1A2432', streetOp: 1, art: '#273244', artCase: '#0A0F17', hw: '#4A4130', hwCase: '#0A0F17', shore: '#0F1C2B', water: '#0E2234', core: '#11293F', sheen: 'rgba(140,190,235,.22)', park: '#0D1915', label: '#8592A6', river: '#4F7397', bridge: '#3A4659', bridgeCase: '#0A0F17', route: '#E5484D', lead: '#C6A56B', flow: '#3DBE8B', ring: '#0B1018', agency: '#C6A56B', agencyInk: '#0B1018' },
};
const RIVER_D = 'M-300,312 C120,330 250,385 470,372 S650,352 800,398 S940,432 1300,425';
const ARTERIALS = [
  'M-300,150 C0,165 80,190 140,205', 'M140,205 C200,150 240,130 275,150', 'M275,150 C380,110 470,140 545,215',
  'M545,215 C640,190 760,215 1300,200', 'M545,215 C560,140 590,40 620,-200', 'M275,150 C290,60 300,0 300,-200',
  'M-300,300 C60,300 250,338 430,330 S640,318 780,360 S960,392 1300,385',
  'M-300,560 C80,560 200,600 300,590', 'M300,590 C420,585 520,590 610,565', 'M610,565 C700,620 780,700 820,900',
  'M455,470 C470,560 500,700 520,900', 'M860,520 C960,515 1080,505 1300,500', 'M715,480 C760,430 820,430 860,520',
];
function mapRng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const QUARTERS = Object.entries(ZONES).map(([id, z], i) => {
  const r = mapRng(97 + i * 31), n = 12, pts = [];
  for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2 + (r() - .5) * .25, rad = 70 + r() * 20; pts.push([+(z.x + Math.cos(a) * rad * 1.15).toFixed(1), +(z.y + Math.sin(a) * rad * .92).toFixed(1)]); }
  return { id, z, i, pts, ang: (r() - .5) * 0.9, gap: 12 + r() * 5 };
});
function gridLines(cx, cy, R, ang, gap) {
  let d = ''; const c = Math.cos(ang), s = Math.sin(ang);
  for (let t = -R; t <= R; t += gap) for (const [ux, uy, vx, vy] of [[c, s, -s, c], [-s, c, c, s]]) {
    const ax = cx + vx * t - ux * R, ay = cy + vy * t - uy * R, bx = cx + vx * t + ux * R, by = cy + vy * t + uy * R;
    d += `M${ax.toFixed(1)},${ay.toFixed(1)}L${bx.toFixed(1)},${by.toFixed(1)}`;
  }
  return d;
}
const MAP_CACHE = {};
function mapBase(theme, k) {
  const key = theme + '|' + k.toFixed(3); if (MAP_CACHE[key]) return MAP_CACHE[key];
  if (Object.keys(MAP_CACHE).length > 40) for (const x in MAP_CACHE) delete MAP_CACHE[x];
  const T = MAP_T[theme];
  const defs = `<defs><mask id="gzm-riv" maskUnits="userSpaceOnUse" x="-600" y="-600" width="2400" height="2000"><rect x="-600" y="-600" width="2400" height="2000" fill="#fff"/><path d="${RIVER_D}" fill="none" stroke="#000" stroke-width="88"/></mask>
  ${QUARTERS.map(q => `<clipPath id="gzm-q${q.i}"><polygon points="${q.pts.map(p => p.join(',')).join(' ')}"/></clipPath>`).join('')}
  <path id="gzm-rivpath" d="${RIVER_D}"/></defs>`;
  const global = gridLines(500, 350, 1100, -0.1, 26);
  const quarters = QUARTERS.map(q => `<g clip-path="url(#gzm-q${q.i})"><path d="${gridLines(q.z.x, q.z.y, 130, q.ang, q.gap)}" stroke="${T.street}" stroke-width="${(.9 * k).toFixed(2)}" opacity="${T.streetOp}"/><path d="${gridLines(q.z.x, q.z.y, 130, q.ang, q.gap * 4)}" stroke="${T.street}" stroke-width="${(2 * k).toFixed(2)}"/></g>`).join('');
  const roads = ROADS.map(([a, b]) => `M${ZONES[a].x},${ZONES[a].y}L${ZONES[b].x},${ZONES[b].y}`).join('')
    + BRIDGES.map(b => { const n = Object.values(ZONES).filter(z => z.bank === 'N').sort((p, q) => dist(p, b) - dist(q, b))[0]; const s = Object.values(ZONES).filter(z => z.bank === 'S').sort((p, q) => dist(p, b) - dist(q, b))[0]; return `M${n.x},${n.y}L${b.x},${b.y - 40}M${b.x},${b.y + 40}L${s.x},${s.y}`; }).join('');
  const art = ARTERIALS.join('');
  const svg = `${defs}<rect x="-600" y="-600" width="2400" height="2000" fill="${T.bg}"/>
  <path d="M360,60 C420,30 520,40 560,80 C590,115 520,140 450,130 C390,122 330,95 360,60Z M880,250 C930,230 990,250 1000,290 C960,310 900,300 880,250Z M150,470 C200,455 240,470 235,500 C200,515 160,505 150,470Z" fill="${T.park}"/>
  <g mask="url(#gzm-riv)" fill="none" stroke-linecap="round">
    <path d="${global}" stroke="${T.grid}" stroke-width="${(.8 * k).toFixed(2)}" opacity="${T.gridOp}"/>
    ${QUARTERS.map(q => `<polygon points="${q.pts.map(p => p.join(',')).join(' ')}" fill="${T.qFill}"/>`).join('')}
    ${quarters}
    <path d="${art}${roads}" stroke="${T.artCase}" stroke-width="${(5.2 * k).toFixed(2)}" stroke-linejoin="round"/>
    <path d="${art}" stroke="${T.art}" stroke-width="${(3.4 * k).toFixed(2)}" stroke-linejoin="round"/>
    <path d="${roads}" stroke="${T.hw}" stroke-width="${(3.6 * k).toFixed(2)}" stroke-linejoin="round"/>
  </g>
  <path d="${RIVER_D}" fill="none" stroke="${T.shore}" stroke-width="80" stroke-linecap="round"/>
  <path d="${RIVER_D}" fill="none" stroke="${T.water}" stroke-width="64" stroke-linecap="round"/>
  <path d="${RIVER_D}" fill="none" stroke="${T.core}" stroke-width="30" stroke-linecap="round"/>
  <g fill="none" stroke="${T.sheen}" stroke-width="${(1.1 * k).toFixed(2)}" stroke-linecap="round"><path d="${RIVER_D}" transform="translate(0 -14)" stroke-dasharray="${60 * k} ${90 * k}"/><path d="${RIVER_D}" transform="translate(30 9)" stroke-dasharray="${30 * k} ${120 * k}"/><path d="${RIVER_D}" transform="translate(-40 20)" stroke-dasharray="${18 * k} ${70 * k}" opacity=".6"/></g>
  <text font-size="${(12 * k).toFixed(2)}" fill="${T.river}" font-style="italic" letter-spacing="${(1.5 * k).toFixed(2)}" style="font-family:var(--f-body)" dy="4"><textPath href="#gzm-rivpath" startOffset="20%">Fleuve Niger</textPath></text>
  <g stroke-linecap="butt">${BRIDGES.map(b => `<line x1="${b.x}" y1="${b.y - 44}" x2="${b.x}" y2="${b.y + 44}" stroke="${T.bridgeCase}" stroke-width="${(7.5 * k).toFixed(2)}"/><line x1="${b.x}" y1="${b.y - 44}" x2="${b.x}" y2="${b.y + 44}" stroke="${T.bridge}" stroke-width="${(5 * k).toFixed(2)}"/>`).join('')}</g>
  <g font-size="${(8.5 * k).toFixed(2)}" fill="${T.river}" style="font-family:var(--f-body)" font-style="italic">${BRIDGES.map(b => `<text x="${b.x + 7 * k}" y="${b.y + 3 * k}">${esc(b.name)}</text>`).join('')}</g>
  <g fill="none" stroke="${T.qLine}" stroke-width="${(1 * k).toFixed(2)}" stroke-dasharray="${4 * k} ${3 * k}">${QUARTERS.map(q => `<polygon points="${q.pts.map(p => p.join(',')).join(' ')}"/>`).join('')}</g>`;
  MAP_CACHE[key] = svg; return svg;
}
function mapSVG(o = {}) {
  // o: { mission, routes:[missions], fleet:[{id,x,y,color,label}], focus:[points], aspect, pxWidth, agencies, theme:'dark', zoom, center, geofence }
  const theme = o.theme === 'dark' ? 'dark' : 'light', T = MAP_T[theme];
  const aspect = o.aspect || 1.2;
  let pts = o.focus || [];
  if (o.mission) { const m = o.mission; pts = pts.concat([ZONES[m.from], ZONES[m.to]]); if (m.start) pts.push(m.start); }
  let vx = 0, vy = 0, vw = MAP_W, vh = MAP_H;
  if (o.zoom) {
    vw = MAP_W / o.zoom; vh = vw / aspect; const c = o.center || { x: 500, y: 370 }; vx = c.x - vw / 2; vy = c.y - vh / 2;
  } else if (pts.length) {
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    let x0 = Math.min(...xs) - 110, x1 = Math.max(...xs) + 110, y0 = Math.min(...ys) - 110, y1 = Math.max(...ys) + 110;
    let w = x1 - x0, h = y1 - y0;
    if (w / h > aspect) { const nh = w / aspect; y0 -= (nh - h) / 2; h = nh; } else { const nw = h * aspect; x0 -= (nw - w) / 2; w = nw; }
    vx = x0; vy = y0; vw = w; vh = h;
  } else { const h = MAP_W / aspect; vy = (MAP_H - h) / 2; vh = h; }
  const k = Math.round(vw / (o.pxWidth || 360) * 1000) / 1000;
  let svg = `<svg class="map map-${theme}" viewBox="${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Carte simulée de Bamako">${mapBase(theme, k)}`;
  if (o.geofence) svg += `<g fill="none" stroke="${theme === 'dark' ? 'rgba(198,165,107,.5)' : 'rgba(148,31,50,.35)'}" stroke-width="${1.4 * k}">${QUARTERS.filter(q => S.settings.served[q.id] !== false).map(q => `<polygon points="${q.pts.map(p => p.join(',')).join(' ')}"/>`).join('')}</g>`;
  svg += `<g font-size="${(10.5 * k).toFixed(2)}" fill="${T.label}" font-weight="600" letter-spacing="${(.3 * k).toFixed(2)}" text-anchor="middle" style="font-family:var(--f-body);paint-order:stroke" stroke="${T.bg}" stroke-width="${3 * k}" stroke-linejoin="round">${Object.values(ZONES).map(z => `<text x="${z.x}" y="${(z.y - 36 * k).toFixed(1)}">${esc(z.name)}</text>`).join('')}</g>`;
  const pl = p => p.map(q => q.x.toFixed(1) + ',' + q.y.toFixed(1)).join(' ');
  if (o.routes) for (const m of o.routes) {
    const { l1, l2 } = legs(m); const p = posOf(m);
    const rest = ['accepted', 'to_pickup'].includes(m.status) && l1 ? [p, ...l1.slice(1), ...l2.slice(1)] : [p, ...l2.slice(1)];
    if (['delivering', 'at_dest'].includes(m.status)) { const L = polyLen(l2) * (m.progress || 0); let acc = 0, i = 1; for (; i < l2.length; i++) { acc += dist(l2[i - 1], l2[i]); if (acc >= L) break; } rest.splice(0, rest.length, p, ...l2.slice(i)); }
    svg += `<polyline points="${pl(rest)}" fill="none" stroke="${T.flow}" stroke-width="${2 * k}" stroke-opacity=".75" stroke-dasharray="${2 * k} ${5 * k}" stroke-linecap="round" class="gz-flow"/>`;
    const D = ZONES[m.to]; svg += `<circle cx="${D.x}" cy="${D.y}" r="${4 * k}" fill="${T.bg}" stroke="${T.flow}" stroke-width="${1.6 * k}"/>`;
  }
  if (o.mission) {
    const m = o.mission; const { l1, l2 } = legs(m);
    if (l1 && ['accepted', 'to_pickup'].includes(m.status)) svg += `<polyline points="${pl(l1)}" fill="none" stroke="${T.lead}" stroke-width="${2.6 * k}" stroke-dasharray="${5 * k} ${5 * k}" stroke-linecap="round" class="gz-flow"/>`;
    svg += `<polyline points="${pl(l2)}" fill="none" stroke="${T.route}" stroke-width="${9 * k}" stroke-opacity=".18" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pl(l2)}" fill="none" stroke="${T.route}" stroke-width="${3.6 * k}" stroke-linecap="round" stroke-linejoin="round" opacity="${m.status === 'done' ? .5 : 1}"/>`;
    const P = ZONES[m.from], D = ZONES[m.to];
    svg += pinSVG(P.x, P.y, theme === 'dark' ? '#C6A56B' : '#202A39', k, T.ring) + pinSVG(D.x, D.y, theme === 'dark' ? '#E5484D' : '#D83B48', k, T.ring);
    if (m.status !== 'open' && m.status !== 'cancelled') { const p = posOf(m); svg += motoMarker(m.id, p.x, p.y, k, theme === 'dark' ? '#3DBE8B' : '#202A39', null, false, theme); }
  }
  if (o.agencies) for (const a of S.agencies) { const z = ZONES[a.zone]; svg += `<g transform="translate(${z.x + 38} ${z.y + 26}) scale(${k})"><title>${esc(a.name)}</title>${theme === 'dark' ? '<rect x="-17" y="-17" width="34" height="34" rx="10" fill="rgba(198,165,107,.14)"/>' : ''}<rect x="-11" y="-11" width="22" height="22" rx="6" fill="${T.agency}" stroke="${T.ring}" stroke-width="2"/><path d="M-6 6V-1l6-4 6 4v7" fill="none" stroke="${T.agencyInk}" stroke-width="1.8"/></g>`; }
  if (o.fleet) for (const f of o.fleet) svg += motoMarker(f.id, f.x, f.y, k, f.color, f.action, f.selected, theme);
  return svg + '</svg>';
}
function pinSVG(x, y, c, k, ring = '#fff') { return `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cy="1" rx="6" ry="2.2" fill="rgba(0,0,0,.25)"/><path d="M0 0c-5-7-10-11-10-17a10 10 0 0 1 20 0c0 6-5 10-10 17z" fill="${c}" stroke="${ring}" stroke-width="2.2"/><circle cy="-17" r="3.6" fill="${ring}"/></g>`; }
function motoMarker(id, x, y, k, c, action, selected, theme) {
  const a = action ? ` data-a="${action}" data-id="${id}" style="cursor:pointer" tabindex="0" role="button" aria-label="Ouvrir la fiche ${id}"` : '';
  const ring = theme === 'dark' ? '#0B1018' : '#fff';
  const delay = ` style="animation-delay:-${(Date.now() % 2400) / 1000}s"`;
  return `<g data-mk="${id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"${a}><g transform="scale(${k})"><circle r="19" fill="${c}" opacity="${theme === 'dark' ? .18 : .14}"/>${selected ? `<circle class="gz-pulse" r="13" fill="none" stroke="${c}" stroke-width="2"${delay}/><circle r="25" fill="none" stroke="${c}" stroke-width="1.4" stroke-dasharray="3 3"/>` : ''}<circle r="11.5" fill="${c}" stroke="${ring}" stroke-width="2.5"/><g transform="translate(-6.6 -7) scale(.55)" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ICONS.moto}</g></g></g>`;
}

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

/* ---------- délégation d'événements ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  if (el.dataset.a === 'noop') return;
  const fn = A[el.dataset.a]; if (!fn) return;
  e.preventDefault(); fn(el.dataset, el, e);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('svg [data-a], g[data-a]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  if (e.key === 'Escape') { for (const k of ['client', 'partner', 'control']) if (S.ui[k].sheet) { S.ui[k].sheet = null; commit(); break; } }
});
document.addEventListener('input', e => {
  const el = e.target; if (!el.dataset.bind) return;
  setPath(S, el.dataset.bind, el.type === 'checkbox' ? el.checked : el.value);
  if (el.dataset.live !== undefined) commit(); else save();
});
document.addEventListener('change', e => {
  const el = e.target; if (!el.dataset.bind || el.tagName !== 'SELECT') return;
  setPath(S, el.dataset.bind, el.value); commit();
});

/* rendu en conservant défilement et focus */
function paint(container, html) {
  if (!container) return;
  if (SIG_DRAWING && container.querySelector('#sigpad')) return; // ne pas effacer une signature en cours
  const scrolls = {}; $$('[data-key]', container).forEach(el => scrolls[el.dataset.key] = el.scrollTop);
  const ae = document.activeElement; const focusBind = ae && container.contains(ae) ? (ae.dataset.bind || null) : null;
  const sel = focusBind && 'selectionStart' in ae ? [ae.selectionStart, ae.selectionEnd] : null;
  container.innerHTML = html;
  $$('[data-key]', container).forEach(el => { if (scrolls[el.dataset.key] != null) el.scrollTop = scrolls[el.dataset.key]; });
  if (focusBind) { const f = container.querySelector(`[data-bind="${focusBind}"]`); if (f) { f.focus(); if (sel) try { f.setSelectionRange(...sel); } catch (e) { } } }
}
