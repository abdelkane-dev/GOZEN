/* GOZEN maquette — carte réelle de Bamako. Moteur principal : MapLibre GL (js/map-gl.js).
   Ce fichier garde l'API commune (mapHTML, mapAction, mountMaps, updateMapMarkers) et le REPLI Leaflet
   (vendor/leaflet + tuiles OpenStreetMap), utilisé si WebGL ou MapLibre est indisponible.
   Le rendu des applications remplace innerHTML à chaque commit : chaque carte vit donc dans un
   élément DOM persistant (un par clé), déplacé dans le nouveau conteneur après chaque rendu.
   Résultat : pas de rechargement des tuiles, pas de clignotement, le zoom de l'utilisateur est gardé.
   Les positions des motos restent simulées (aucun GPS réel). */
'use strict';

const GMAP = { cache: {}, used: {}, pending: {}, clock: 0 };
const GMAP_REDUCED = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Tuiles OpenStreetMap (CARTO exige désormais une clé d'API). Le style sobre clair / sombre
// est obtenu par un filtre CSS (css/finish.css, .gmap-inner et .gmap-inner.is-dark).
const TILE_URL = { light: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', dark: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' };
const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
const BAMAKO = [12.6235, -7.9930];
const ZONE_BOUNDS = () => Object.values(ZONES).map(z => [z.lat, z.lng]);

/* clé stable d'une carte : ce qui définit son cadrage (pas les positions qui bougent) */
function mapKeyOf(o) {
  const parts = [viewSig(o), o.fleet ? 'f' : '', o.routes ? 'r' : '', o.geofence ? 'g' : '', o.agencies ? 'a' : '', o.lite ? 'l' : ''];
  return 'k' + hashMap(parts.join('|')).toString(36);
}
/* ce qui impose un recadrage (mission affichée, points à montrer) */
function viewSig(o) { if (o.keepView) return ''; return [o.mission ? 'm:' + (o.mission.id || o.mission.from + '>' + o.mission.to) : '', (o.focus || []).map(p => Math.round(p.x) + ',' + Math.round(p.y)).join(';')].join('|'); }
function hashMap(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/* conteneur renvoyé par les fonctions de rendu (mapSVG redirige ici) */
function mapHTML(o = {}) {
  let key = o.key || mapKeyOf(o);
  GMAP.used[key] = (GMAP.used[key] || 0) + 1;
  if (GMAP.used[key] > 1) key += '-' + GMAP.used[key];
  GMAP.pending[key] = o;
  const label = o.mission ? `Carte de Bamako : trajet ${esc(zoneName(o.mission.from))} vers ${esc(zoneName(o.mission.to))}` : 'Carte de Bamako en temps réel (positions simulées)';
  return `<div class="gmap${o.theme === 'dark' ? ' gmap-dark' : ''}" data-mapkey="${key}" data-keep="map-${key}" role="region" aria-label="${label}"></div>`;
}

/* ---------- icônes ---------- */
const MOTO_TOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6c1 0 1.7.7 1.7 1.6v1.3h1.6c.5 0 .8.5.6 1l-.5 1.1h-1.7v3.1l1 1.2v4.9c0 .8-.4 1.5-1.1 1.9v1.6c0 .9-.7 1.6-1.6 1.6s-1.6-.7-1.6-1.6v-1.6c-.7-.4-1.1-1.1-1.1-1.9v-4.9l1-1.2V7.6H8.6l-.5-1.1c-.2-.5.1-1 .6-1h1.6V4.2c0-.9.7-1.6 1.7-1.6z" fill="#fff"/><circle cx="12" cy="13.6" r="1.6" fill="currentColor"/></svg>';
/* moto : pastille, silhouette tournée selon le cap ; la moto d'une mission suivie (hero) a un faisceau de cap et un anneau */
function motoIcon(c, sel, action, id, label, hero) {
  const a = action ? ` data-a="${action}" data-id="${id}" role="button" tabindex="0" aria-label="Ouvrir la fiche ${esc(label || id)}"` : ` aria-hidden="true"`;
  return L.divIcon({ className: 'gz-mk-wrap', iconSize: [44, 44], iconAnchor: [22, 22], html: `<div class="gz-moto${sel ? ' is-sel' : ''}${hero ? ' is-hero' : ''}" style="--c:${c}"${a}><i class="gz-halo"></i>${hero ? '<span class="gz-head"><i></i></span>' : ''}<span class="gz-moto-body"><span class="gz-moto-rot">${MOTO_TOP}</span></span></div>` });
}
/* départ (rond) et arrivée (carré), avec étiquette en pastille placée du côté opposé à l'autre point */
const stopIcon = (kind, cap, name, side, lite, only) => L.divIcon({ className: 'gz-mk-wrap', iconSize: [22, 22], iconAnchor: [11, 11], html: `<div class="gz-stop gz-stop-${kind} side-${side}${only ? ' is-lbl' : ''}" ${only ? 'aria-hidden="true"' : `title="${esc(cap + ' : ' + name)}"`}>${only ? '' : '<i class="gz-stop-dot"></i>'}${lite ? '' : `<span class="gz-stop-lbl"><small>${cap}</small><b>${esc(name)}</b></span>`}</div>` });
const pinIcon = (kind, label) => stopIcon(kind, kind === 'from' ? 'Départ' : 'Arrivée', label.replace(/^[^:]*:\s*/, ''), kind === 'from' ? 'l' : 'r', true);
const agencyIcon = name => L.divIcon({ className: 'gz-mk-wrap', iconSize: [30, 30], iconAnchor: [15, 15], html: `<div class="gz-agency" title="${esc(name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 5l8 5.5V19H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 19v-5h4v5" fill="none" stroke="currentColor" stroke-width="2"/></svg></div>` });

/* ---------- boutons flottants : recentrer, zoomer, dézoomer (remplacent le zoom Leaflet) ---------- */
const CTL_SVG = {
  fit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>',
  in: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>'
};
const GzCtl = typeof L !== 'undefined' && L.Control ? L.Control.extend({
  options: { position: 'topright', key: '' },
  onAdd() {
    const d = L.DomUtil.create('div', 'gz-ctl');
    d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Commandes de la carte');
    d.innerHTML = `<button type="button" class="gz-ctl-b fit" data-map="fit" aria-label="Recentrer la carte" title="Recentrer">${CTL_SVG.fit}</button><span class="gz-ctl-z"><button type="button" class="gz-ctl-b" data-map="in" aria-label="Zoomer" title="Zoomer">${CTL_SVG.in}</button><button type="button" class="gz-ctl-b" data-map="out" aria-label="Dézoomer" title="Dézoomer">${CTL_SVG.out}</button></span>`;
    L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d);
    L.DomEvent.on(d, 'click', ev => { const b = ev.target.closest('[data-map]'); if (b) mapAction(this.options.key, b.dataset.map); });
    return d;
  }
}) : null;

/* ---------- création d'une carte persistante ---------- */
function createMap(key, o) {
  const el = document.createElement('div');
  el.className = 'gmap-inner';
  el.style.cssText = 'position:absolute;inset:0'; // Leaflet forcerait position:relative sur un élément encore détaché
  const lite = !!o.lite; // vignette : pas de déplacement ni de boutons
  const map = L.map(el, { zoomControl: false, attributionControl: true, zoomSnap: 0.25, zoomDelta: 0.5, scrollWheelZoom: lite ? false : 'center', dragging: !lite, doubleClickZoom: !lite, touchZoom: !lite, boxZoom: !lite, keyboard: !lite, minZoom: 11, maxZoom: 18, maxBounds: [[12.45, -8.25], [12.80, -7.75]], worldCopyJump: false, preferCanvas: false });
  map.attributionControl.setPrefix(false);
  if (!lite && !o.noZoomUI && GzCtl) new GzCtl({ key }).addTo(map);
  if (lite) el.classList.add('is-lite');
  const theme = o.theme === 'dark' ? 'dark' : 'light';
  el.classList.toggle('is-dark', theme === 'dark');
  const tiles = L.tileLayer(TILE_URL[theme], { attribution: lite ? '© OpenStreetMap' : TILE_ATTR, maxZoom: 19 }).addTo(map);
  const e = { key, el, map, tiles, theme, view: '', layers: { static: L.layerGroup().addTo(map), routes: L.layerGroup().addTo(map), marks: L.layerGroup().addTo(map) }, motos: {}, o, seen: ++GMAP.clock };
  map.on('zoomstart', () => el.classList.add('is-zooming'));
  const far = () => { el.classList.toggle('is-far', map.getZoom() < 13.25); el.classList.toggle('is-city', map.getZoom() < 11.9); };
  map.on('zoomend', () => { el.classList.remove('is-zooming'); far(); });
  map.setView(BAMAKO, 12.5, { animate: false });
  // le conteneur change de taille (tiroir, panneaux, rotation) : recalculer sans recharger les tuiles
  if (window.ResizeObserver) new ResizeObserver(() => { if (el.isConnected && el.clientWidth) { el.classList.toggle('is-small', el.clientHeight < 230); map.invalidateSize({ animate: false, pan: false }); if (e.reframe) { e.reframe = false; frame(e, e.o, true); } } }).observe(el);
  GMAP.cache[key] = e;
  return e;
}

/* cadrage : n'est refait que si la « signature de vue » change (sinon le zoom de l'utilisateur est gardé).
   o.pad = [haut, droite, bas, gauche] : marges pour les panneaux flottants posés sur la carte. */
function padOpts(o, e) {
  // petites cartes (fiche mission, vignettes) : marges réduites pour cadrer le trajet sans le rapetisser
  const h = (e && e.el.clientHeight) || 320, w = (e && e.el.clientWidth) || 400; const small = h < 260 || w < 340;
  const d = small ? 14 : 34; const p = (o.pad || [d, d, d, d]).slice();
  // étiquettes « Départ / Arrivée » au-dessus ou au-dessous des points : on garde leur place, si la carte est assez grande
  const lbl = !!o.mission && !o.lite && o.labels !== false && h >= 185 && w >= 280;
  if (e) e.labelsOn = lbl;
  if (lbl) { const v = small ? 38 : 44, s = small ? 26 : 36; p[0] += v; p[2] += v + 20; // +20 : la mention OSM en bas
    p[1] += s; p[3] += s; }
  return { paddingTopLeft: [p[3], p[0]], paddingBottomRight: [p[1], p[2]] };
}
function frame(e, o, force, anim) {
  const sig = viewSig(o);
  if (!force && e.view === sig) return;
  e.view = sig;
  const map = e.map;
  let pts = (o.focus || []).map(toLL);
  if (o.mission) { const m = o.mission; pts.push([ZONES[m.from].lat, ZONES[m.from].lng], [ZONES[m.to].lat, ZONES[m.to].lng]); if (m.start) pts.push(toLL(m.start)); }
  if (o.mission && o.mission.id && ACTIVE.includes(o.mission.status)) pts.push(toLL(posOf(S.missions.find(x => x.id === o.mission.id) || o.mission)));
  if (pts.length === 1) { map.setView(pts[0], o.lite ? 14 : 14.25, { animate: !!anim }); return; }
  if (!pts.length) pts = ZONE_BOUNDS();
  map.fitBounds(L.latLngBounds(pts), Object.assign({ animate: !!anim, maxZoom: 15.5 }, padOpts(o, e)));
}
/* suivre un point (pilote sélectionné) : recentre en douceur quand la sélection change */
function follow(e, o) {
  const id = o.followId || '';
  if (id === (e.followed || '')) return;
  e.followed = id;
  if (!o.follow) { if (!id) { const pts = ZONE_BOUNDS(); e.map.flyToBounds(L.latLngBounds(pts), Object.assign({ duration: GMAP_REDUCED() ? 0 : .6, maxZoom: 15.5 }, padOpts(o))); } return; }
  const map = e.map, z = Math.max(map.getZoom(), 13.75), p = o.pad || [0, 0, 0, 0];
  const pt = map.project(toLL(o.follow), z).add([(p[1] - p[3]) / 2, (p[2] - p[0]) / 2]);
  const c = map.unproject(pt, z);
  if (GMAP_REDUCED()) map.setView(c, z, { animate: false }); else map.flyTo(c, z, { duration: .7 });
}
/* actions de carte depuis l'interface (boutons de zoom maison) */
function mapAction(key, act) {
  if (typeof GZGL !== 'undefined' && GZGL.has(key)) return GZGL.action(key, act); // carte vectorielle (js/map-gl.js)
  const e = GMAP.cache[key]; if (!e) return;
  const anim = !GMAP_REDUCED();
  if (act === 'in') e.map.zoomIn(.75, { animate: anim });
  else if (act === 'out') e.map.zoomOut(.75, { animate: anim });
  else if (act === 'fit' && (e.o.mission || e.o.focus)) frame(e, e.o, true, anim);
  else { e.followed = '__'; e.map.fitBounds(L.latLngBounds(ZONE_BOUNDS()), Object.assign({ animate: anim, maxZoom: 15.5 }, padOpts(e.o))); }
}

/* position courante d'un marqueur de flotte (mission en cours ou pilote libre) */
function livePos(id) {
  const m = S.missions.find(x => x.id === id);
  if (m) return posOf(m);
  const p = S.partners.find(x => x.id === id);
  if (!p) return null;
  const am = typeof activeOf === 'function' ? activeOf(p.id) : null;
  return am ? posOf(am) : p.pos;
}

const ROUTE_C = { light: { line: '#941F32', casing: '#FFFFFF', halo: '#941F32', done: '#9AA1AD', flow: '#B3263D', dash: '#FFFFFF' }, dark: { line: '#F0566C', casing: '#0D1526', halo: '#F0566C', done: '#56627A', flow: '#F27384', dash: '#0D1526' } };
/* partie déjà parcourue d'une mission (grisée sur la carte) */
function coveredPath(m) {
  const { l1, l2 } = legs(m); const p = posOf(m);
  const upTo = (pts, t) => { const Lg = polyLen(pts) * clamp(t || 0, 0, 1); let acc = 0, i = 1; for (; i < pts.length; i++) { acc += dist(pts[i - 1], pts[i]); if (acc >= Lg) break; } return [...pts.slice(0, i), p]; };
  const both = () => l1 ? [...l1, ...l2.slice(1)] : l2;
  switch (m.status) {
    case 'to_pickup': return l1 ? upTo(l1, m.progress) : [];
    case 'at_pickup': case 'picked': return l1 || [];
    case 'delivering': return l1 ? [...l1, ...upTo(l2, m.progress).slice(1)] : upTo(l2, m.progress);
    case 'at_dest': case 'done': return both();
    default: return [];
  }
}

function drawStatic(e, o) {
  const g = e.layers.static; g.clearLayers();
  for (const q of o.people || []) { const a = toLL(q); L.marker(a, { icon: L.divIcon({ className: '', html: '<div class="gl-person" role="img" aria-label="Client"></div>', iconSize: [14, 14] }), keyboard: false, zIndexOffset: 200 }).addTo(g); }
  for (const q of o.places || []) { const a = toLL(q); L.marker(a, { icon: L.divIcon({ className: '', html: `<div class="gl-place${q.sel ? ' on' : ''}${q.dot ? ' dot' : ''}" data-a="${q.action || 'noop'}" data-id="${esc(q.id)}" role="button" tabindex="0" aria-label="Choisir ${esc(q.label)}"><i></i><span>${esc(q.label)}</span></div>`, iconSize: [0, 0] }), keyboard: false, zIndexOffset: q.sel ? 800 : 400 }).addTo(g); }
  if (o.me) { const a = toLL(o.me); L.marker(a, { icon: L.divIcon({ className: '', html: '<div class="gl-me" role="img" aria-label="Ma position"><i></i></div>', iconSize: [22, 22] }), keyboard: false, zIndexOffset: 900 }).addTo(g); }
  if (o.geofence) for (const [k, z] of Object.entries(ZONES)) if (S.settings.served[k] !== false) L.circle([z.lat, z.lng], { radius: 800, color: e.theme === 'dark' ? '#E0566A' : '#941F32', weight: 1.2, opacity: e.theme === 'dark' ? .35 : .28, dashArray: '2 5', fillColor: e.theme === 'dark' ? '#E0566A' : '#941F32', fillOpacity: e.theme === 'dark' ? .06 : .035, interactive: false }).addTo(g);
  if (o.mission) {
    const P = ZONES[o.mission.from], D = ZONES[o.mission.to]; const lite = !!o.lite || o.labels === false || e.labelsOn === false;
    const fromL = P.lat >= D.lat ? 't' : 'b', toL = fromL === 't' ? 'b' : 't';
    L.marker([P.lat, P.lng], { icon: stopIcon('from', 'Départ', P.name, fromL, true), keyboard: false, zIndexOffset: 300 }).addTo(g);
    L.marker([D.lat, D.lng], { icon: stopIcon('to', 'Arrivée', D.name, toL, true), keyboard: false, zIndexOffset: 320 }).addTo(g);
    // étiquettes posées au-dessus de la moto (marqueurs à part, sans point) pour rester lisibles quand le pilote est sur place
    if (!lite) {
      L.marker([P.lat, P.lng], { icon: stopIcon('from', 'Départ', P.name, fromL, false, true), keyboard: false, interactive: false, zIndexOffset: 1200 }).addTo(g);
      L.marker([D.lat, D.lng], { icon: stopIcon('to', 'Arrivée', D.name, toL, false, true), keyboard: false, interactive: false, zIndexOffset: 1200 }).addTo(g);
    }
  }
  if (o.agencies) for (const a of S.agencies) { const z = ZONES[a.zone]; if (z) L.marker([z.lat + (o.lite ? 0 : .0035), z.lng + (o.lite ? 0 : .0045)], { icon: agencyIcon(a.name), keyboard: false, zIndexOffset: 200 }).addTo(g); }
}
/* itinéraires : les tracés sont gardés et mis à jour (setLatLngs) pour ne pas relancer l'animation des pointillés */
function drawRoutes(e, o) {
  const g = e.layers.routes; const C = ROUTE_C[e.theme];
  if (e.lineTheme !== e.theme || !e.lines) { g.clearLayers(); e.lines = {}; e.lineTheme = e.theme; }
  const keep = {}; const order = []; let added = false;
  const base = { lineCap: 'round', lineJoin: 'round', interactive: false };
  const put = (k, pts, opt) => {
    if (!pts || pts.length < 2) return;
    keep[k] = 1; order.push(k); const ll = pts.map(toLL); const l = e.lines[k];
    if (l) l.setLatLngs(ll); else { e.lines[k] = L.polyline(ll, Object.assign({}, base, opt)).addTo(g); added = true; }
  };
  if (o.routes) for (const m of o.routes) put('r:' + m.id, restPath(m), { color: C.flow, weight: 2.4, opacity: .6, dashArray: '1 7', className: 'gz-flow' });
  if (o.mission) {
    const m0 = o.mission; const m = (m0.id && S.missions.find(x => x.id === m0.id)) || m0;
    const live = ACTIVE.includes(m.status) && m.id; const done = m.status === 'done';
    const cov = live ? coveredPath(m) : [];
    const rest = live ? restPath(m) : (() => { const { l1, l2 } = legs(m); return done && l1 ? [...l1, ...l2.slice(1)] : l2; })();
    const w = o.lite ? .7 : 1;
    put('cov-c', cov, { color: C.casing, weight: 8 * w, opacity: .9 });
    put('cov', cov, { color: C.done, weight: 4.5 * w, opacity: .9 });
    if (!done) put('halo', rest, { color: C.halo, weight: 18 * w, opacity: e.theme === 'dark' ? .2 : .13 });
    put('case', rest, { color: C.casing, weight: 9.5 * w, opacity: 1 });
    put('line', rest, { color: C.line, weight: 5.5 * w, opacity: done ? .6 : 1 });
    if (live && !o.lite) put('flow', rest, { color: C.dash, weight: 2, opacity: .8, dashArray: '1 11', className: 'gz-flow gz-flow-hero' });
  }
  for (const k in e.lines) if (!keep[k]) { g.removeLayer(e.lines[k]); delete e.lines[k]; }
  if (added) for (const k of order) e.lines[k].bringToFront();
}

/* liste des motos à afficher pour une carte, avec leur position actuelle */
function motoList(o) {
  const out = [];
  if (o.fleet) for (const f of o.fleet) { const p = livePos(f.id) || { x: f.x, y: f.y }; out.push({ id: f.id, p, c: f.color || '#C8102E', sel: !!f.selected, action: f.action, label: f.label }); }
  if (o.mission && !['open', 'cancelled', 'done'].includes(o.mission.status) && o.mission.id) {
    const m = S.missions.find(x => x.id === o.mission.id) || o.mission;
    if (!out.some(x => x.id === m.id)) out.push({ id: m.id, p: posOf(m), c: 'var(--mk-brand)', sel: true, mission: true, hero: !o.lite });
  }
  return out;
}
const iconSig = x => [x.c, x.sel, x.action, x.label, x.hero].join('|');

function syncMotos(e, o, animate) {
  const list = motoList(o); const keep = {};
  for (const x of list) {
    keep[x.id] = 1;
    const ll = toLL(x.p); let mk = e.motos[x.id];
    if (!mk) {
      const marker = L.marker(ll, { icon: motoIcon(x.c, x.sel, x.action, x.id, x.label, x.hero), keyboard: false, zIndexOffset: x.sel ? 900 : 500 }).addTo(e.layers.marks);
      mk = e.motos[x.id] = { marker, sig: iconSig(x), cur: ll, from: ll, to: ll, t0: 0, head: 0 };
    } else {
      if (mk.sig !== iconSig(x)) { mk.marker.setIcon(motoIcon(x.c, x.sel, x.action, x.id, x.label, x.hero)); mk.marker.setZIndexOffset(x.sel ? 900 : 500); mk.sig = iconSig(x); applyHead(mk); }
      moveTo(mk, ll, animate);
    }
  }
  for (const id in e.motos) if (!keep[id]) { e.layers.marks.removeLayer(e.motos[id].marker); delete e.motos[id]; }
}
function applyHead(mk) { const el = mk.marker.getElement(); if (!el) return; for (const r of el.querySelectorAll('.gz-moto-rot,.gz-head')) r.style.transform = `rotate(${mk.head}deg)`; }
function moveTo(mk, ll, animate) {
  const [la, lo] = mk.to;
  if (Math.abs(la - ll[0]) < 1e-7 && Math.abs(lo - ll[1]) < 1e-7) return;
  const dy = ll[0] - mk.cur[0], dx = (ll[1] - mk.cur[1]) * Math.cos(ll[0] * Math.PI / 180);
  if (Math.hypot(dx, dy) > 2e-6) { mk.head = Math.atan2(dx, dy) * 180 / Math.PI; applyHead(mk); }
  if (!animate || GMAP_REDUCED()) { mk.cur = mk.from = mk.to = ll; mk.marker.setLatLng(ll); return; }
  mk.from = mk.cur; mk.to = ll; mk.t0 = performance.now(); startAnim();
}
let ANIM_ON = false;
function startAnim() {
  if (ANIM_ON) return; ANIM_ON = true;
  const step = t => {
    let busy = false;
    for (const k in GMAP.cache) {
      const e = GMAP.cache[k]; if (!e.el.isConnected) continue;
      for (const id in e.motos) {
        const mk = e.motos[id]; if (mk.cur === mk.to) continue;
        const f = Math.min(1, (t - mk.t0) / 320);
        mk.cur = f >= 1 ? mk.to : [mk.from[0] + (mk.to[0] - mk.from[0]) * f, mk.from[1] + (mk.to[1] - mk.from[1]) * f];
        mk.marker.setLatLng(mk.cur); if (f < 1) busy = true;
      }
    }
    if (busy) requestAnimationFrame(step); else ANIM_ON = false;
  };
  requestAnimationFrame(step);
}

/* ---------- après chaque rendu : rattacher les cartes persistantes ---------- */
function hydrateMaps() {
  const pending = GMAP.pending; GMAP.pending = {}; GMAP.used = {};
  if (typeof GZGL !== 'undefined' && GZGL.on()) return GZGL.hydrate(pending); // MapLibre d'abord, Leaflet en repli
  if (typeof L === 'undefined') return;
  for (const box of document.querySelectorAll('.gmap[data-mapkey]')) {
    const key = box.dataset.mapkey; const o = pending[key] || (GMAP.cache[key] && GMAP.cache[key].o);
    if (!o) continue;
    let e = GMAP.cache[key]; const fresh = !e;
    if (!e) e = createMap(key, o);
    if (e.el.parentNode !== box) box.appendChild(e.el);
    const theme = o.theme === 'dark' ? 'dark' : 'light';
    if (theme !== e.theme) { e.theme = theme; e.tiles.setUrl(TILE_URL[theme]); }
    e.el.classList.toggle('is-dark', theme === 'dark'); box.classList.toggle('gmap-dark', theme === 'dark');
    e.o = o; e.seen = ++GMAP.clock;
    e.map.invalidateSize({ animate: false, pan: false });
    if (fresh && !e.el.clientHeight) e.reframe = true;
    frame(e, o, fresh);
    if (!fresh || o.followId) follow(e, o); else e.followed = o.followId || '';
    drawStatic(e, o); drawRoutes(e, o); syncMotos(e, o, !fresh);
  }
  // libérer les cartes qui ne sont plus affichées depuis longtemps
  const idle = Object.values(GMAP.cache).filter(e => !e.el.isConnected).sort((a, b) => a.seen - b.seen);
  while (idle.length > 10) { const e = idle.shift(); e.map.remove(); delete GMAP.cache[e.key]; }
}

/* appelé par liveUpdate (js/ops.js) à chaque tick : déplace les motos et l'itinéraire, sans re-rendu */
function updateMapMarkers() {
  if (typeof GZGL !== 'undefined' && GZGL.on()) return GZGL.update();
  if (typeof L === 'undefined') return;
  for (const k in GMAP.cache) {
    const e = GMAP.cache[k]; if (!e.el.isConnected) continue;
    syncMotos(e, e.o, true);
    if ((e.o.routes || e.o.mission) && (++e.rt || (e.rt = 1)) % 4 === 0) drawRoutes(e, e.o);
  }
}

/* point d'entrée attendu par renderApps (js/main.js) après chaque rendu */
function mountMaps() { hydrateMaps(); }
