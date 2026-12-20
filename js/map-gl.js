/* GOZEN maquette — carte vectorielle « comme une vraie appli de cartes » (MapLibre GL JS, BSD-3).
   Fonds : OpenFreeMap (Plan, sans clé), Esri World Imagery (Satellite), Plan incliné avec bâtiments (3D).
   Les cartes vivent dans un élément persistant (data-keep) : pas de recréation à chaque rendu.
   Si WebGL ou le chargement échoue, js/map.js reprend la main avec Leaflet (repli).
   Les positions des pilotes sont simulées (« GPS simulé »), jamais réelles. */
'use strict';

const GZGL = (() => {
  const ST = { liberty: 'https://tiles.openfreemap.org/styles/liberty' };
  const SAT_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
  const SAT_ATTR = 'Imagerie : Esri, Maxar, Earthstar Geographics';
  const SAT_PREVIEW = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/13/3805/3913';
  const BOUNDS = [[-8.35, 12.42], [-7.65, 12.86]];
  const MODES = { plan: 'Plan', sat: 'Satellite', '3d': 'Relief 3D' };
  const G = { hold: {}, lib: '', ok: null, base: null, loading: false, cache: {}, clock: 0, failed: false };
  const reduced = () => typeof GMAP_REDUCED === 'function' && GMAP_REDUCED();
  const LL = p => { const a = toLL(p); return [a[1], a[0]]; }; // [lng, lat]
  const mode = () => { const m = S.ui && S.ui.mapLayer; return MODES[m] ? m : 'plan'; };

  /* ---------- disponibilité ---------- */
  function on() {
    if (G.ok !== null) return G.ok;
    try {
      if (/[?&]map=leaflet/.test(location.search)) return (G.ok = false);
      const c = document.createElement('canvas');
      G.ok = !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch (e) { G.ok = false; }
    return G.ok;
  }
  /* la bibliothèque (1 Mo) n'est chargée qu'au premier écran qui montre une carte, avec contrôle d'empreinte */
  const LIB = 'js/lib/maplibre/maplibre-gl.js';
  function loadLib() {
    if (G.lib) return; G.lib = 'loading';
    const s = document.createElement('script'); s.src = LIB; s.async = true;
    try { const hex = typeof GZ_MANIFEST !== 'undefined' && GZ_MANIFEST.files[LIB]; if (hex) { s.integrity = 'sha256-' + btoa(String.fromCharCode(...hex.match(/../g).map(h => parseInt(h, 16)))); s.crossOrigin = 'anonymous'; } } catch (e) { }
    s.onload = () => { G.lib = 'ok'; GMAP.pending = Object.assign(G.hold, GMAP.pending); G.hold = {}; if (typeof mountMaps === 'function') mountMaps(); };
    s.onerror = () => { G.lib = 'err'; Object.assign(GMAP.pending, G.hold); G.hold = {}; fail('bibliothèque non chargée'); };
    document.head.appendChild(s);
  }
  function fail(why) {
    if (G.failed) return; G.failed = true; G.ok = false;
    if (why) console.warn('Carte vectorielle indisponible, repli Leaflet :', why);
    for (const k in G.cache) { const e = G.cache[k]; if (e.el.isConnected) GMAP.pending[k] = e.o; try { e.map.remove(); } catch (x) { } e.el.remove(); }
    G.cache = {};
    if (typeof mountMaps === 'function') mountMaps();
  }
  function loadBase() {
    if (G.base || G.loading) return; G.loading = true;
    Promise.all([ST.liberty].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })))
      .then(([light]) => { G.base = { light }; for (const k in G.cache) applyStyle(G.cache[k], true); })
      .catch(err => fail('styles ' + err.message));
  }

  /* ---------- styles : Plan (couleurs proches des grandes applis de cartes), Satellite, 3D ---------- */
  const clone = o => JSON.parse(JSON.stringify(o));
  const NAME_FR = ['coalesce', ['get', 'name:fr'], ['get', 'name:latin'], ['get', 'name']];
  function frLabels(layers) {
    for (const l of layers) {
      const tf = l.layout && l.layout['text-field'];
      if (tf && /name/.test(JSON.stringify(tf)) && !/"ref"/.test(JSON.stringify(tf))) l.layout['text-field'] = NAME_FR;
    }
  }
  function paint(l, k, v) { l.paint = l.paint || {}; l.paint[k] = v; }
  function planLight() {
    const s = clone(G.base.light);
    s.layers = s.layers.filter(l => !/^(road_one_way|highway-shield|road_shield)/.test(l.id));
    for (const l of s.layers) {
      if (l.id === 'background') paint(l, 'background-color', '#F4F1EA');
      if (l.id === 'water') paint(l, 'fill-color', '#9FD3F2');
      if (l.id === 'waterway_river' || l.id === 'waterway_other') paint(l, 'line-color', '#9FD3F2');
      if (l.id === 'park') { paint(l, 'fill-color', '#CDEBC6'); paint(l, 'fill-opacity', .9); }
      if (l.id === 'landcover_grass' || l.id === 'landcover_wood') paint(l, 'fill-color', '#D6EDCB');
      if (l.id === 'landuse_residential') paint(l, 'fill-color', '#EFEBE3');
      if (l.id === 'building') { l.maxzoom = 13.5; paint(l, 'fill-color', '#E6E1D8'); }
      if (l.id === 'building-3d') { l.minzoom = 13.5; paint(l, 'fill-extrusion-color', ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 0, '#E9E4DB', 30, '#DCD5CA']); paint(l, 'fill-extrusion-opacity', .92); }
      if (/^road_(trunk_primary|motorway)$|^bridge_(trunk_primary|motorway)$/.test(l.id)) paint(l, 'line-color', '#FCD889');
      if (/^road_(trunk_primary|motorway)_casing$|^bridge_(trunk_primary|motorway)_casing$/.test(l.id)) paint(l, 'line-color', '#E5B35E');
      if (l.id === 'label_city' || l.id === 'label_city_capital') l.layout['text-size'] = ['interpolate', ['linear'], ['zoom'], 4, 11, 10, 15, 14, 16];
      if (/^(highway-name|label_)/.test(l.id)) { paint(l, 'text-color', /^label_/.test(l.id) ? '#3E4757' : '#5C6370'); paint(l, 'text-halo-color', 'rgba(255,255,255,.95)'); paint(l, 'text-halo-width', 1.4); }
    }
    frLabels(s.layers);
    return s;
  }
  /* sombre : la même carte détaillée (Plan) repeinte en marine, lisible comme les grands modes nuit */
  function planDark() {
    const s = clone(G.base.light);
    s.layers = s.layers.filter(l => !/^(road_one_way|highway-shield|road_shield|natural_earth)/.test(l.id));
    const D = { bg: '#1A2131', res: '#1D2537', park: '#1B3330', water: '#12304D', bld: '#262F42', ext: '#2B3549', other: '#202838', casing: '#131925', major: '#6A5B44', sec: '#3C475B', minor: '#2E3848', rail: '#394153' };
    for (const l of s.layers) {
      const id = l.id;
      if (l.type === 'background') paint(l, 'background-color', D.bg);
      else if (l.type === 'fill') {
        if (/pattern/.test(id)) { paint(l, 'fill-opacity', .12); continue; }
        const c = /water/.test(id) ? D.water : /park|grass|wood|wetland/.test(id) ? D.park : id === 'landuse_residential' ? D.res : id === 'building' ? D.bld : D.other;
        paint(l, 'fill-color', c); if (l.paint['fill-outline-color']) paint(l, 'fill-outline-color', D.casing);
        if (id === 'building') l.maxzoom = 13.5;
      } else if (l.type === 'fill-extrusion') { l.minzoom = 13.5; paint(l, 'fill-extrusion-color', D.ext); paint(l, 'fill-extrusion-opacity', .92); }
      else if (l.type === 'line') {
        const c = /waterway/.test(id) ? D.water : /park_outline/.test(id) ? 'rgba(0,0,0,0)' : /casing/.test(id) ? D.casing : /motorway|trunk_primary/.test(id) ? D.major : /secondary_tertiary/.test(id) ? D.sec : /rail|transit/.test(id) ? D.rail : /boundary/.test(id) ? '#4A5468' : D.minor;
        paint(l, 'line-color', c);
      } else if (l.type === 'symbol') {
        paint(l, 'text-color', /^label_/.test(id) ? '#CBD3E0' : /water/.test(id) ? '#6E95BF' : /^poi/.test(id) ? '#9AA5B8' : '#8E99AC');
        paint(l, 'text-halo-color', 'rgba(17,22,34,.92)'); paint(l, 'text-halo-width', 1.3);
        if (l.layout && l.layout['icon-image']) paint(l, 'icon-opacity', .78);
      } else if (l.type === 'raster') paint(l, 'raster-opacity', .15);
    }
    frLabels(s.layers);
    return s;
  }
  function satellite() {
    const b = G.base.light;
    const s = { version: 8, glyphs: b.glyphs, sprite: b.sprite, sources: { openmaptiles: clone(b.sources.openmaptiles), esri: { type: 'raster', tiles: [SAT_URL], tileSize: 256, maxzoom: 19, attribution: SAT_ATTR } }, layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#1A1F17' } }, { id: 'esri', type: 'raster', source: 'esri', paint: { 'raster-fade-duration': 150, 'raster-saturation': .05, 'raster-contrast': .06 } }] };
    for (const l0 of b.layers) {
      const l = clone(l0);
      if (/^road_(trunk_primary|motorway|secondary_tertiary)$|^bridge_(trunk_primary|motorway|secondary_tertiary)$/.test(l.id)) { paint(l, 'line-color', /secondary/.test(l.id) ? 'rgba(255,255,255,.55)' : 'rgba(252,216,137,.7)'); s.layers.push(l); continue; }
      if (l.type !== 'symbol' || /^(poi|road_one_way|highway-shield|road_shield|airport)/.test(l.id)) continue;
      paint(l, 'text-color', '#FFFFFF'); paint(l, 'text-halo-color', 'rgba(0,0,0,.78)'); paint(l, 'text-halo-width', 1.5); paint(l, 'text-halo-blur', .4);
      if (l.layout && l.layout['icon-image']) delete l.layout['icon-image'];
      s.layers.push(l);
    }
    frLabels(s.layers);
    return s;
  }
  function styleFor(e) {
    if (!G.base) return { version: 8, sources: {}, layers: [{ id: 'background', type: 'background', paint: { 'background-color': e.theme === 'dark' ? '#111A2B' : '#F4F1EA' } }] };
    if (e.mode === 'sat') return satellite();
    return e.theme === 'dark' ? planDark() : planLight();
  }
  function applyStyle(e, force) {
    const sig = (G.base ? 'b' : '-') + e.mode.replace('3d', 'plan') + e.theme;
    if (!force && e.styleSig === sig) return;
    e.styleSig = sig; e.ready = false;
    e.map.setStyle(styleFor(e), { diff: false });
  }

  /* ---------- couches GOZEN (itinéraires, zones) ajoutées après chaque chargement de style ---------- */
  const RC = { light: { line: '#941F32', casing: '#FFFFFF', halo: '#941F32', done: '#A3AAB6', other: '#B3263D', geo: '#941F32' }, dark: { line: '#F0566C', casing: '#0B1322', halo: '#F0566C', done: '#5A6680', other: '#F27384', geo: '#E0566A' } };
  const EMPTY = { type: 'FeatureCollection', features: [] };
  function arrowImage() {
    const r = 2, w = 18 * r, h = 18 * r, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 2.6 * r; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(6.5 * r, 4.5 * r); x.lineTo(11.5 * r, 9 * r); x.lineTo(6.5 * r, 13.5 * r); x.stroke();
    return { width: w, height: h, data: new Uint8Array(x.getImageData(0, 0, w, h).data.buffer) };
  }
  function addOwn(e) {
    const map = e.map, C = RC[e.theme === 'dark' || e.mode === 'sat' ? (e.theme === 'dark' ? 'dark' : 'light') : 'light'];
    const lite = !!e.o.lite;
    if (!map.hasImage('gz-arrow')) map.addImage('gz-arrow', arrowImage(), { pixelRatio: 2 });
    for (const id of ['gz-geo', 'gz-other', 'gz-done', 'gz-rest']) if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: EMPTY, lineMetrics: id === 'gz-rest' });
    const lbl = (map.getStyle().layers || []).find(l => /^(label_|place_)/.test(l.id));
    const before = lbl ? lbl.id : undefined;
    const W = (a, b) => ['interpolate', ['linear'], ['zoom'], 11, a * (lite ? .7 : 1), 16, b * (lite ? .7 : 1)];
    const add = l => { if (!map.getLayer(l.id)) map.addLayer(l, before); };
    add({ id: 'gz-geo-fill', type: 'fill', source: 'gz-geo', paint: { 'fill-color': C.geo, 'fill-opacity': e.theme === 'dark' ? .08 : .05 } });
    /* vue réseau : agrégats par cellule (le serveur envoie des cellules, jamais des millions de points) */
    if (!map.getSource('gz-dens')) map.addSource('gz-dens', { type: 'geojson', data: EMPTY });
    const dk = e.theme === 'dark';
    add({ id: 'gz-dens-heat', type: 'heatmap', source: 'gz-dens', maxzoom: 15, paint: { 'heatmap-weight': ['get', 'w'], 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 10, 1.4, 14, 2], 'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 10, 22, 12, 40, 14, 60], 'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 13, .95, 14.5, .3], 'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(200,16,46,0)', .2, 'rgba(242,166,90,.35)', .5, 'rgba(232,93,63,.6)', .8, 'rgba(200,16,46,.78)', 1, dk ? 'rgba(255,214,222,.9)' : 'rgba(122,8,28,.88)'] } });
    add({ id: 'gz-dens-dot', type: 'circle', source: 'gz-dens', minzoom: 12.5, paint: { 'circle-radius': ['interpolate', ['linear'], ['get', 'w'], 0, 9, 1, 24], 'circle-color': ['interpolate', ['linear'], ['get', 'b'], 0, '#2E9E6B', .5, '#E8A33D', .85, '#C8102E'], 'circle-opacity': ['interpolate', ['linear'], ['zoom'], 12.5, 0, 13.5, .82], 'circle-stroke-width': 1.2, 'circle-stroke-color': dk ? 'rgba(14,19,26,.9)' : 'rgba(255,255,255,.95)' } });
    const lf = (map.getStyle().layers || []).map(l => l.layout && l.layout['text-font']).find(Array.isArray);
    if (lf) add({ id: 'gz-dens-n', type: 'symbol', source: 'gz-dens', minzoom: 13.2, layout: { 'text-field': ['get', 't'], 'text-font': lf, 'text-size': 11, 'text-allow-overlap': true }, paint: { 'text-color': '#141B26', 'text-halo-color': 'rgba(255,255,255,.9)', 'text-halo-width': 1.4 } });
    add({ id: 'gz-geo-line', type: 'line', source: 'gz-geo', paint: { 'line-color': C.geo, 'line-width': 1.3, 'line-opacity': .45, 'line-dasharray': [2, 3] } });
    add({ id: 'gz-other', type: 'line', source: 'gz-other', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.other, 'line-width': W(2.2, 3.5), 'line-opacity': .62, 'line-dasharray': [0, 2] } });
    add({ id: 'gz-done-case', type: 'line', source: 'gz-done', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.casing, 'line-width': W(6, 10), 'line-opacity': .9 } });
    add({ id: 'gz-done', type: 'line', source: 'gz-done', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.done, 'line-width': W(3.4, 6) } });
    add({ id: 'gz-rest-halo', type: 'line', source: 'gz-rest', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.halo, 'line-width': W(14, 22), 'line-opacity': e.theme === 'dark' ? .22 : .14, 'line-blur': 4 } });
    add({ id: 'gz-rest-case', type: 'line', source: 'gz-rest', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.casing, 'line-width': W(8, 13) } });
    add({ id: 'gz-rest', type: 'line', source: 'gz-rest', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.line, 'line-width': W(5, 8.5) } });
    add({ id: 'gz-rest-flow', type: 'line', source: 'gz-rest', layout: { 'line-cap': 'round', 'line-join': 'round', visibility: 'none' }, paint: { 'line-width': W(5, 8.5), 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, 'rgba(255,255,255,0)', 1, 'rgba(255,255,255,0)'] } });
    if (!lite) add({ id: 'gz-rest-arrows', type: 'symbol', source: 'gz-rest', layout: { 'symbol-placement': 'line', 'symbol-spacing': ['interpolate', ['linear'], ['zoom'], 11, 46, 16, 80], 'icon-image': 'gz-arrow', 'icon-size': ['interpolate', ['linear'], ['zoom'], 11, .62, 16, .95], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map' }, paint: { 'icon-opacity': .95 } });
    e.ready = true; e.dataSig = '';
    drawData(e);
  }

  /* ---------- données : zones, itinéraires ---------- */
  function circle(lat, lng, m) { const out = []; const dLat = m / 110574, dLng = m / (111320 * Math.cos(lat * Math.PI / 180)); for (let i = 0; i <= 64; i++) { const a = i / 64 * 2 * Math.PI; out.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]); } return out; }
  const line = pts => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: pts.map(LL) } });
  const fc = feats => ({ type: 'FeatureCollection', features: feats });
  function liveMission(o) { if (!o.mission) return null; const m0 = o.mission; return (m0.id && S.missions.find(x => x.id === m0.id)) || m0; }
  function drawData(e) {
    if (!e.ready) return;
    const o = e.o, map = e.map; const set = (id, d) => { const s = map.getSource(id); if (s) s.setData(d); };
    const gsig = o.geofence ? JSON.stringify(S.settings.served) : '';
    if (gsig !== e.geoSig) { e.geoSig = gsig; set('gz-geo', fc(o.geofence ? Object.entries(ZONES).filter(([k]) => S.settings.served[k] !== false).map(([, z]) => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [circle(z.lat, z.lng, 800)] } })) : [])); }
    const dsig = o.density ? o.density.sig || o.density.cells.length : '';
    if (dsig !== e.densSig) { e.densSig = dsig; set('gz-dens', fc(o.density ? o.density.cells.map(c => ({ type: 'Feature', properties: { w: c.w, b: c.b, t: c.t }, geometry: { type: 'Point', coordinates: [c.lng, c.lat] } })) : [])); }
    set('gz-other', fc((o.routes || []).map(m => restPath(m)).filter(p => p.length > 1).map(line)));
    const m = liveMission(o); let rest = [], done = [];
    if (m) {
      const live = ACTIVE.includes(m.status) && m.id; const fin = m.status === 'done';
      done = live ? coveredPath(m) : [];
      rest = live ? restPath(m) : (() => { const { l1, l2 } = legs(m); return fin && l1 ? [...l1, ...l2.slice(1)] : l2; })();
      e.flow = !!live && !o.lite && rest.length > 1;
      // la tête de l'itinéraire suit la moto interpolée (mouvement continu)
      const hk = e.motos[m.id];
      if (live && hk && rest.length > 1) { const p = { x: hk.curP.x, y: hk.curP.y }; rest = [p, ...rest.slice(1)]; if (done.length > 1) done = [...done.slice(0, -1), p]; }
      if (map.getLayer('gz-rest')) map.setPaintProperty('gz-rest', 'line-opacity', fin ? .55 : 1);
    } else e.flow = false;
    set('gz-done', fc(done.length > 1 ? [line(done)] : []));
    set('gz-rest', fc(rest.length > 1 ? [line(rest)] : []));
    if (map.getLayer('gz-rest-flow')) map.setLayoutProperty('gz-rest-flow', 'visibility', e.flow && !reduced() ? 'visible' : 'none');
    if (map.getLayer('gz-rest-halo')) map.setLayoutProperty('gz-rest-halo', 'visibility', m && m.status !== 'done' ? 'visible' : 'none');
  }

  /* ---------- véhicules : vus de dessus, tournés selon le cap ---------- */
  const VEH_SVG = {
    moto: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="b" d="M12 2.4c1 0 1.7.7 1.7 1.6v1.4h1.7c.5 0 .8.5.6 1l-.5 1h-1.8v3l1 1.2v5c0 .8-.4 1.5-1.1 1.9v1.7c0 .9-.7 1.6-1.6 1.6s-1.6-.7-1.6-1.6v-1.7c-.7-.4-1.1-1.1-1.1-1.9v-5l1-1.2v-3H8.5l-.5-1c-.2-.5.1-1 .6-1h1.7V4c0-.9.7-1.6 1.7-1.6z"/><circle class="h" cx="12" cy="13.4" r="2"/></svg>',
    car: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="b" x="6.6" y="2.6" width="10.8" height="18.8" rx="3.4"/><path class="h" d="M8.3 8.6h7.4l-1 2.8H9.3zM8.8 17.4h6.4l.6 1.8H8.2z"/></svg>',
    tri: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="b" x="10.6" y="1.8" width="2.8" height="5" rx="1.2"/><rect class="b" x="8.4" y="5.4" width="7.2" height="5.4" rx="2.2"/><rect class="b" x="6" y="10.4" width="12" height="11.2" rx="2"/><path class="h" d="M8 12.6h8v6.8H8z"/></svg>'
  };
  const vehOf = id => { const m = S.missions.find(x => x.id === id); const v = m && (m.vehicle || m.veh); return v === 'tri' ? 'tri' : v === 'cargo' ? 'car' : 'moto'; };
  const ST_LBL = { accepted: 'Vers la collecte', to_pickup: 'Vers la collecte', at_pickup: 'À la collecte', picked: 'Colis récupéré', delivering: 'En livraison', at_dest: 'Arrivé à destination' };
  function motoList(o) {
    const out = [];
    if (o.fleet) for (const f of o.fleet) { const p = livePos(f.id) || { x: f.x, y: f.y }; out.push({ id: f.id, p, c: f.color || '#C8102E', sel: !!f.selected, action: f.action, label: f.label, busy: !!S.missions.find(x => x.id === f.id && ACTIVE.includes(x.status)) }); }
    if (o.mission && !['open', 'cancelled', 'done'].includes(o.mission.status) && o.mission.id) {
      const m = S.missions.find(x => x.id === o.mission.id) || o.mission;
      if (!out.some(x => x.id === m.id)) out.push({ id: m.id, p: posOf(m), c: 'var(--mk-brand)', sel: true, hero: !o.lite, busy: true });
    }
    return out;
  }
  function info(id) {
    const m = S.missions.find(x => x.id === id);
    const p = S.partners.find(x => x.id === (m ? m.partnerId : id));
    return { m, p };
  }
  function popHTML(id, compact) {
    const { m, p } = info(id); const live = m && ACTIVE.includes(m.status);
    const name = p ? p.name : 'Pilote GOZEN';
    const veh = p && p.vehicle ? [p.vehicle.model, p.vehicle.plate].filter(v => v && v !== '—').join(' · ') : '';
    const st = live ? ST_LBL[m.status] || 'En mission' : p && p.online ? 'Disponible' : 'Hors ligne';
    const eta = live && typeof remainingKm === 'function' ? etaMin(remainingKm(m)) : 0;
    const ini = name.split(' ').map(w => w[0]).slice(0, 2).join('');
    return `<div class="gl-card"><div class="gl-card-h"><span class="gl-av" aria-hidden="true">${esc(ini)}</span><span class="gl-card-t"><b>${esc(name)}</b>${veh ? `<small>${esc(veh)}</small>` : ''}</span>${p && p.rating ? `<span class="gl-rate">★ ${String(p.rating).replace('.', ',')}</span>` : ''}</div>
      <div class="gl-card-s"><span class="gl-st ${live ? 'is-on' : p && p.online ? 'is-free' : 'is-off'}"><i></i>${st}</span>${eta ? `<span class="gl-eta">${eta} min</span>` : ''}</div>
      ${live && !compact ? `<div class="gl-card-r"><span><small>Mission ${esc(m.id)}</small><b>${esc(zoneName(m.from))} → ${esc(zoneName(m.to))}</b></span></div>` : ''}
      <p class="gl-card-f">${live && compact ? `Mission ${esc(m.id)} · ` : ''}GPS simulé</p></div>`;
  }
  function motoEl(x) {
    const el = document.createElement('div');
    const a = x.action ? ` data-a="${x.action}" data-id="${x.id}" role="button" tabindex="0" aria-label="Ouvrir la fiche ${esc(x.label || x.id)}"` : ` role="img" aria-label="Pilote en route (position simulée)"`;
    el.className = 'gl-mk';
    el.innerHTML = `<div class="gl-veh${x.sel ? ' is-sel' : ''}${x.hero ? ' is-hero' : ''}${x.busy ? ' is-busy' : ''}" style="--c:${x.c}"${a}><i class="gl-pulse"></i><span class="gl-rot"><i class="gl-cone"></i><i class="gl-chev"></i></span><span class="gl-disc"><span class="gl-ico">${VEH_SVG[vehOf(x.id)]}</span></span></div>`;
    return el;
  }
  const sigOf = x => [x.c, x.sel, x.action, x.label, x.hero, x.busy, vehOf(x.id)].join('|');
  const hashA = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h) % 360; };
  function setRot(e, mk) {
    const r = mk.rot - (e.map.getBearing() || 0);
    for (const n of mk.rotEls) n.style.transform = `rotate(${r}deg)`;
  }
  function syncMotos(e, animate) {
    const list = motoList(e.o); const keep = {};
    for (const x of list) {
      keep[x.id] = 1; let mk = e.motos[x.id];
      if (mk && mk.sig !== sigOf(x)) { mk.marker.remove(); if (mk.pop) mk.pop.remove(); mk = null; delete e.motos[x.id]; }
      if (!mk) {
        const el = motoEl(x); const pos = { x: x.p.x, y: x.p.y };
        mk = e.motos[x.id] = { id: x.id, el, sig: sigOf(x), curP: pos, fromP: pos, toP: pos, t0: 0, dur: 300, rot: 0, rotEls: [...el.querySelectorAll('.gl-rot,.gl-ico')], hero: !!x.hero };
        mk.rot = initialHead(x) ;
        mk.marker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(LL(pos)).addTo(e.map);
        el.style.zIndex = x.hero ? 6 : x.sel ? 5 : x.busy ? 3 : 2;
        bindPopup(e, mk, x);
        setRot(e, mk);
      } else moveTo(e, mk, x.p, animate);
    }
    for (const id in e.motos) if (!keep[id]) { e.motos[id].marker.remove(); if (e.motos[id].pop) e.motos[id].pop.remove(); delete e.motos[id]; }
    if (e.o.fleet && e.o.fleet.length >= 8) declutter(e);
  }
  function initialHead(x) {
    const m = S.missions.find(v => v.id === x.id);
    if (m && ACTIVE.includes(m.status)) { const r = restPath(m); if (r.length > 1) { const a = r[0], b = r[1]; return Math.atan2(b.x - a.x, -(b.y - a.y)) * 180 / Math.PI; } }
    return hashA(x.id);
  }
  function bindPopup(e, mk, x) {
    if (e.o.lite) return;
    const show = () => {
      if (!mk.pop) mk.pop = new maplibregl.Popup({ closeButton: false, closeOnClick: true, offset: x.hero ? 30 : 24, className: 'gl-pop' + (e.theme === 'dark' ? ' is-dark' : ''), maxWidth: '280px', focusAfterOpen: false });
      const y = e.map.project(mk.marker.getLngLat()).y; const pd = e.o.pad || [0, 0, 0, 0];
      // fiche sous la moto quand elle est dans le haut de la carte (sinon elle passerait sous les bandeaux posés sur la carte)
      const above = y - (pd[0] || 0), below = e.el.clientHeight - (pd[2] || 0) - y; const need = e.el.clientWidth < 520 ? 150 : 240; const anchor = above >= need || below < need ? 'bottom' : 'top';
      if (mk.pop.options.anchor !== anchor) { mk.pop.remove(); mk.pop.options.anchor = anchor; }
      mk.pop.setHTML(popHTML(x.id, e.el.clientWidth < 520)).setLngLat(mk.marker.getLngLat());
      if (!mk.pop.isOpen()) mk.pop.addTo(e.map);
    };
    const hide = () => { if (mk.pop && !mk.pinned) mk.pop.remove(); };
    const fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fine) { mk.el.addEventListener('mouseenter', show); mk.el.addEventListener('mouseleave', hide); mk.el.addEventListener('focusin', show); mk.el.addEventListener('focusout', hide); }
    if (!x.action) mk.el.addEventListener('click', ev => { ev.stopPropagation(); if (mk.pop && mk.pop.isOpen() && mk.pinned) { mk.pinned = false; mk.pop.remove(); } else { mk.pinned = true; show(); } });
    mk.show = show;
  }
  function moveTo(e, mk, p, animate) {
    if (Math.abs(mk.toP.x - p.x) < .01 && Math.abs(mk.toP.y - p.y) < .01) return;
    const dx = p.x - mk.curP.x, dy = p.y - mk.curP.y;
    if (Math.hypot(dx, dy) > .3) { const h = Math.atan2(dx, -dy) * 180 / Math.PI; let d = ((h - mk.rot) % 360 + 540) % 360 - 180; mk.rot += d; setRot(e, mk); }
    const t = performance.now();
    if (!animate || reduced()) { mk.curP = mk.fromP = mk.toP = { x: p.x, y: p.y }; mk.marker.setLngLat(LL(p)); return; }
    mk.dur = Math.max(250, Math.min(1200, mk.t0 ? t - mk.t0 : 300));
    mk.fromP = { x: mk.curP.x, y: mk.curP.y }; mk.toP = { x: p.x, y: p.y }; mk.t0 = t; loop();
  }

  /* ---------- regroupement des pilotes en vue large (évite les chevauchements) ---------- */
  function declutter(e) {
    for (const c of e.clusters || []) c.remove();
    e.clusters = [];
    const z = e.map.getZoom(); const items = Object.values(e.motos);
    for (const mk of items) mk.el.classList.remove('is-grouped');
    if (z >= 14) return;
    const pts = items.map(mk => ({ mk, s: e.map.project(mk.marker.getLngLat()), keep: mk.hero || mk.el.querySelector('.is-sel') }));
    const used = new Set();
    for (const a of pts) {
      if (used.has(a) || a.keep) continue;
      const grp = pts.filter(b => !used.has(b) && !b.keep && Math.hypot(a.s.x - b.s.x, a.s.y - b.s.y) < 40);
      if (grp.length < 3 && !(grp.length === 2 && Math.hypot(grp[0].s.x - grp[1].s.x, grp[0].s.y - grp[1].s.y) < 26)) continue;
      grp.forEach(b => { used.add(b); b.mk.el.classList.add('is-grouped'); });
      const lng = grp.reduce((s, b) => s + b.mk.marker.getLngLat().lng, 0) / grp.length, lat = grp.reduce((s, b) => s + b.mk.marker.getLngLat().lat, 0) / grp.length;
      const busy = grp.filter(b => b.mk.el.querySelector('.is-busy')).length;
      const el = document.createElement('button'); el.type = 'button'; el.className = 'gl-cluster';
      el.setAttribute('aria-label', `${grp.length} pilotes ici, zoomer pour les voir`);
      el.style.setProperty('--p', Math.round(busy / grp.length * 100));
      el.innerHTML = `<span>${grp.length}</span>`;
      el.addEventListener('click', ev => { ev.stopPropagation(); e.map.easeTo({ center: [lng, lat], zoom: Math.min(z + 1.6, 14), duration: reduced() ? 0 : 500 }); });
      e.clusters.push(new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).addTo(e.map));
    }
  }

  /* ---------- départ, arrivée, agences ---------- */
  function pinEl(kind, name, side, lite, label) {
    const el = document.createElement('div');
    el.className = `gl-pin gl-pin-${kind} side-${side}${lite ? ' is-lite' : ''}`;
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', (kind === 'from' ? 'Départ : ' : 'Arrivée : ') + name);
    const head = kind === 'from' ? '<span class="gl-o" aria-hidden="true"></span>' : '<svg class="gl-drop" viewBox="0 0 30 40" aria-hidden="true"><path d="M15 39s12-13.2 12-23.6A12 12 0 0 0 3 15.4C3 25.8 15 39 15 39z"/><circle cx="15" cy="15.2" r="4.8"/></svg>';
    el.innerHTML = head + (label ? `<span class="gl-tag"><small>${kind === 'from' ? 'Départ' : 'Arrivée'}</small><b>${esc(name)}</b></span>` : '');
    return el;
  }
  function agencyEl(name) { const el = document.createElement('div'); el.className = 'gl-agency'; el.title = name; el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Agence ' + name); el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 5l8 5.5V19H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 19v-5h4v5" fill="none" stroke="currentColor" stroke-width="2"/></svg>'; return el; }
  /* « moi » (point bleu) et personnes autour (clients vus par un pilote) */
  function drawPeople(e) {
    const o = e.o; const sig = JSON.stringify([o.me ? [Math.round(o.me.x), Math.round(o.me.y), o.me.kind] : 0, (o.people || []).map(q => [q.id, Math.round(q.x), Math.round(q.y)]), (o.places || []).map(q => [q.id, q.sel ? 1 : 0, q.dot ? 1 : 0, q.label])]);
    if (sig === e.peopleSig) return; e.peopleSig = sig;
    for (const mk of e.people || []) mk.remove(); e.people = [];
    const put = (el, p) => e.people.push(new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(LL(p)).addTo(e.map));
    for (const q of o.people || []) { const el = document.createElement('div'); el.className = 'gl-person'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', q.label || 'Client'); el.title = q.label || 'Client'; put(el, q); }
    for (const q of o.places || []) { const el = document.createElement('div'); el.className = 'gl-place' + (q.sel ? ' on' : '') + (q.dot ? ' dot' : ''); el.dataset.a = q.action || 'noop'; el.dataset.id = q.id; el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', 'Choisir ' + q.label); el.innerHTML = '<i></i><span></span>'; el.querySelector('span').textContent = q.label; el.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); el.click(); } }); put(el, q); if (q.sel) el.style.zIndex = 6; }
    if (o.me) { const el = document.createElement('div'); el.className = 'gl-me'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', o.me.label || 'Ma position'); el.title = o.me.label || 'Ma position'; el.innerHTML = '<i></i>'; put(el, o.me); el.parentNode && (el.style.zIndex = 7); }
  }
  function drawStatic(e) {
    const o = e.o; const sig = [o.mission ? o.mission.from + '>' + o.mission.to : '', o.agencies ? S.agencies.map(a => a.zone).join() : '', o.lite, o.labels, e.labelsOn].join('|');
    if (sig === e.staticSig) return; e.staticSig = sig;
    for (const mk of e.statics || []) mk.remove(); e.statics = [];
    const put = (el, ll, anchor) => e.statics.push(new maplibregl.Marker({ element: el, anchor: anchor || 'center' }).setLngLat(ll).addTo(e.map));
    if (o.agencies) for (const a of S.agencies) { const z = ZONES[a.zone]; if (z) put(agencyEl(a.name), [z.lng + (o.lite ? 0 : .0045), z.lat + (o.lite ? 0 : .0035)]); }
    if (o.mission) {
      const P = ZONES[o.mission.from], D = ZONES[o.mission.to]; const label = !o.lite && o.labels !== false && e.labelsOn !== false;
      const fs = P.lat >= D.lat ? 't' : 'b', ts = fs === 't' ? 'b' : 't';
      put(pinEl('from', P.name, fs, !!o.lite, label), [P.lng, P.lat]);
      put(pinEl('to', D.name, ts, !!o.lite, label), [D.lng, D.lat], 'bottom');
      for (const mk of e.statics) mk.getElement().style.zIndex = 5;
      requestAnimationFrame(() => clampTags(e));
    }
  }

  /* étiquettes Départ / Arrivée : jamais coupées par le bord de la carte */
  function clampTags(e) {
    const tags = e.el.querySelectorAll('.gl-tag'); if (!tags.length) return;
    const box = e.el.getBoundingClientRect();
    for (const t of tags) {
      t.style.setProperty('--dx', '0px');
      const r = t.getBoundingClientRect(); let dx = 0;
      if (r.right > box.right - 8) dx = box.right - 8 - r.right;
      if (r.left + dx < box.left + 8) dx = box.left + 8 - r.left;
      if (dx) t.style.setProperty('--dx', Math.round(dx) + 'px');
    }
  }

  /* ---------- cadrage ---------- */
  function padOf(o, e) {
    const h = e.el.clientHeight || 320, w = e.el.clientWidth || 400; const small = h < 260 || w < 340;
    const d = small ? 16 : 36; const p = (o.pad || [d, d, d, d + 6]).slice();
    const lbl = !!o.mission && !o.lite && o.labels !== false && h >= 240 && w >= 280;
    e.labelsOn = lbl;
    if (lbl) { const v = small ? 40 : 48, s = small ? 26 : 36; p[0] += v; p[2] += v + 14; p[1] += s; p[3] += s; }
    if (o.mission) p[0] += h >= 240 ? 30 : 26; // la goutte d'arrivée dépasse au-dessus du point
    if (o.mission) for (let i = 0; i < 4; i++) p[i] = Math.max(p[i], 30); // place pour la moto et sa pulsation
    // ne jamais demander plus de marge que la carte n'en a
    const fx = Math.min(1, (w - 40) / Math.max(1, p[1] + p[3])), fy = Math.min(1, (h - 40) / Math.max(1, p[0] + p[2]));
    return { top: p[0] * fy, right: p[1] * fx, bottom: p[2] * fy, left: p[3] * fx };
  }
  const cam3d = e => e.mode === '3d' && !e.o.lite ? { pitch: 58, bearing: -20 } : { pitch: 0, bearing: 0 };
  function framePts(o) {
    let pts = (o.focus || []).map(LL);
    if (o.mission) { const m = o.mission; pts.push([ZONES[m.from].lng, ZONES[m.from].lat], [ZONES[m.to].lng, ZONES[m.to].lat]); if (m.start) pts.push(LL(m.start)); }
    if (o.mission && o.mission.id && ACTIVE.includes(o.mission.status)) pts.push(LL(posOf(S.missions.find(x => x.id === o.mission.id) || o.mission)));
    return pts;
  }
  function frame(e, force, anim) {
    const o = e.o; const sig = viewSig(o) + '|' + e.mode;
    if (!force && e.view === sig) return;
    if (e.view.split('|').slice(0, -1).join('|') !== sig.split('|').slice(0, -1).join('|')) e.userMoved = false;
    e.view = sig;
    if (!e.el.clientWidth || !e.el.clientHeight) { e.reframe = true; return; }
    let pts = framePts(o); const c3 = cam3d(e); const dur = anim && !reduced() ? 900 : 0;
    const padding = padOf(o, e);
    if (pts.length === 1) { e.map.easeTo(Object.assign({ center: pts[0], zoom: o.lite ? 13 : 13.4, padding, duration: dur }, c3)); return; }
    if (!pts.length) pts = Object.values(ZONES).map(z => [z.lng, z.lat]);
    const b = pts.reduce((bb, p) => bb.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0]));
    const cam = e.map.cameraForBounds(b, { padding, maxZoom: 14.6, bearing: c3.bearing });
    if (!cam) return;
    const lm = liveMission(o);
    if (c3.pitch && lm && lm.id && ACTIVE.includes(lm.status)) { // 3D : vue rapprochée derrière la moto, orientée vers la route
      const p = posOf(lm), r = restPath(lm); let brg = c3.bearing;
      if (r.length > 1) brg = Math.atan2(r[1].x - p.x, -(r[1].y - p.y)) * 180 / Math.PI;
      const o3 = { center: LL(p), zoom: 15.2, pitch: 60, bearing: brg, padding: { top: e.el.clientHeight * .28, bottom: Math.min(padding.bottom, e.el.clientHeight * .4), left: 0, right: 0 }, duration: dur };
      if (dur) e.map.flyTo(o3); else e.map.jumpTo(o3);
      return;
    }
    if (c3.pitch) cam.zoom = Math.min(cam.zoom + .3, 15);
    const opts = Object.assign({}, cam, { pitch: c3.pitch, bearing: c3.bearing, duration: dur, padding: { top: 0, right: 0, bottom: 0, left: 0 } });
    if (dur) e.map.flyTo(Object.assign(opts, { curve: 1.3 })); else e.map.jumpTo(opts);
  }
  function follow(e) {
    const o = e.o; const id = o.followId || '';
    if (id === (e.followed || '')) return;
    e.followed = id;
    const dur = reduced() ? 0 : 800;
    if (!o.follow) { if (!id) { e.view = ''; frame(e, true, true); } return; }
    e.map.flyTo({ center: LL(o.follow), zoom: Math.max(e.map.getZoom(), 13), padding: padOf(o, e), duration: dur });
  }
  /* mode navigation : la caméra suit la moto, inclinée, orientée vers la route */
  function navStep(e, jump) {
    const m = liveMission(e.o); if (!m || !ACTIVE.includes(m.status)) { setNav(e, false); return; }
    const mk = e.motos[m.id]; const p = mk ? mk.curP : posOf(m); const r = restPath(m);
    let brg = e.map.getBearing();
    if (r.length > 1) { const b = r[Math.min(1, r.length - 1)]; brg = Math.atan2(b.x - p.x, -(b.y - p.y)) * 180 / Math.PI; }
    const h = e.el.clientHeight, pd = e.o.pad || [0, 0, 0, 0]; const bot = Math.min(pd[2] || 0, h * .5);
    e.map.easeTo({ center: LL(p), zoom: 15.6, pitch: 60, bearing: brg, padding: { top: Math.max(0, (h - bot) * .45), bottom: bot + 24, left: 0, right: 0 }, duration: jump || reduced() ? 0 : 1000, easing: t => t });
  }
  function setNav(e, v) {
    e.nav = v; e.el.classList.toggle('is-nav', v);
    const b = e.el.querySelector('[data-map="nav"]'); if (b) { b.setAttribute('aria-pressed', String(v)); }
    if (v) navStep(e, false); else { e.view = ''; frame(e, true, true); }
  }

  /* ---------- commandes flottantes : calques, boussole, zoom, recentrer, suivre ---------- */
  const IC = {
    layers: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></svg>',
    in: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
    fit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>',
    nav: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 20l-7-3.6L5 20z" fill="currentColor" stroke-linejoin="round"/></svg>',
    compass: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 15 12H9z" fill="#E0394F" stroke="none"/><path d="M12 20.5 9 12h6z" fill="currentColor" stroke="none" opacity=".45"/></svg>'
  };
  function controls(e) {
    const o = e.o; if (o.lite || o.key === 'login') return;
    const box = document.createElement('div'); box.className = 'gl-ctl'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Commandes de la carte');
    const showZoom = !o.noZoomUI;
    box.innerHTML = `<button type="button" class="gl-b gl-lay" data-map="layers" aria-haspopup="true" aria-expanded="false" aria-label="Changer le type de carte" title="Type de carte">${IC.layers}</button>
      <button type="button" class="gl-b gl-compass" data-map="north" aria-label="Remettre le nord en haut" title="Nord en haut"><span class="gl-needle">${IC.compass}</span></button>
      ${showZoom ? `<span class="gl-zoom"><button type="button" class="gl-b" data-map="in" aria-label="Zoomer" title="Zoomer">${IC.in}</button><button type="button" class="gl-b" data-map="out" aria-label="Dézoomer" title="Dézoomer">${IC.out}</button></span>
      <button type="button" class="gl-b gl-fit" data-map="fit" aria-label="Recentrer la carte" title="Recentrer">${IC.fit}</button>` : ''}
      ${o.mission && o.mission.id ? `<button type="button" class="gl-b gl-nav" data-map="nav" aria-pressed="false" aria-label="Suivre la course" title="Suivre la course">${IC.nav}</button>` : ''}`;
    const menu = document.createElement('div'); menu.className = 'gl-menu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Type de carte'); menu.hidden = true;
    menu.innerHTML = `<p class="gl-menu-t">Type de carte</p><div class="gl-menu-g">${Object.entries(MODES).map(([k, n]) => `<button type="button" role="menuitemradio" class="gl-opt gl-opt-${k}" data-map="mode" data-v="${k}" aria-checked="false"><span class="gl-th">${k === 'sat' ? `<img src="${SAT_PREVIEW}" alt="" loading="lazy" decoding="async">` : '<i></i><i></i><i></i>'}</span><span class="gl-opt-n">${n}</span></button>`).join('')}</div>`;
    e.el.appendChild(box); e.el.appendChild(menu);
    const stop = ev => ev.stopPropagation();
    for (const n of [box, menu]) { n.addEventListener('pointerdown', stop); n.addEventListener('dblclick', stop); n.addEventListener('wheel', stop, { passive: true }); }
    const onClick = ev => {
      const b = ev.target.closest('[data-map]'); if (!b) return; ev.stopPropagation();
      const act = b.dataset.map;
      if (act === 'layers') { toggleMenu(e, menu.hidden); return; }
      if (act === 'mode') { setMode(b.dataset.v); toggleMenu(e, false); return; }
      action(e, act);
    };
    box.addEventListener('click', onClick); menu.addEventListener('click', onClick);
    e.el.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !menu.hidden) { toggleMenu(e, false); box.querySelector('.gl-lay').focus(); } });
    e.menu = menu; e.ctl = box; markMode(e);
  }
  function toggleMenu(e, open) {
    if (!e.menu) return; e.menu.hidden = !open;
    const b = e.ctl.querySelector('.gl-lay'); b.setAttribute('aria-expanded', String(open));
    if (open) { const c = e.menu.querySelector('[aria-checked="true"]'); if (c) c.focus(); }
  }
  function markMode(e) {
    e.el.dataset.mode = e.mode;
    if (e.menu) for (const b of e.menu.querySelectorAll('[data-v]')) b.setAttribute('aria-checked', String(b.dataset.v === e.mode));
  }
  function setMode(m) {
    if (!MODES[m]) return;
    S.ui.mapLayer = m; if (typeof save === 'function') save();
    for (const k in G.cache) { const e = G.cache[k]; if (e.o.lite) continue; const was = e.mode; e.mode = m; markMode(e); applyStyle(e); if (was !== m) { if (m === '3d') { const z = Math.max(e.map.getZoom(), 14.6); e.map.easeTo({ pitch: 60, bearing: -20, zoom: z, duration: reduced() ? 0 : 1100 }); e.view = viewSig(e.o) + '|' + m; } else if (was === '3d') e.map.easeTo({ pitch: 0, bearing: 0, duration: reduced() ? 0 : 700 }); } }
  }
  function action(e, act) {
    const map = e.map; const dur = reduced() ? 0 : 300;
    if (act === 'in') map.zoomIn({ duration: dur });
    else if (act === 'out') map.zoomOut({ duration: dur });
    else if (act === 'north') map.easeTo({ bearing: 0, pitch: e.mode === '3d' ? map.getPitch() : 0, duration: reduced() ? 0 : 500 });
    else if (act === 'nav') setNav(e, !e.nav);
    else if (act === 'fit' && (e.o.mission || e.o.focus)) { if (e.nav) setNav(e, false); frame(e, true, true); }
    else { e.followed = '__'; const pts = Object.values(ZONES).map(z => [z.lng, z.lat]); const b = pts.reduce((bb, p) => bb.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0])); map.fitBounds(b, Object.assign({ padding: padOf(e.o, e), maxZoom: 14.6, duration: reduced() ? 0 : 700 }, cam3d(e))); }
  }

  /* ---------- création ---------- */
  function create(key, o, box) {
    const el = document.createElement('div');
    el.className = 'gmap-inner gl-map'; el.style.cssText = 'position:absolute;inset:0';
    box.appendChild(el);
    const lite = !!o.lite; const theme = o.theme === 'dark' ? 'dark' : 'light';
    const e = { key, el, o, theme, mode: lite ? 'plan' : mode(), motos: {}, statics: [], clusters: [], view: '', seen: ++G.clock, gl: true };
    let map;
    try {
      map = new maplibregl.Map({ container: el, style: styleFor(e), center: [-7.9930, 12.6235], zoom: 11.5, minZoom: 10, maxZoom: 18.5, maxBounds: BOUNDS, maxPitch: 70, attributionControl: false, interactive: !lite, renderWorldCopies: false, fadeDuration: reduced() ? 0 : 180, canvasContextAttributes: { antialias: true }, cooperativeGestures: false, locale: { 'NavigationControl.ZoomIn': 'Zoomer', 'NavigationControl.ZoomOut': 'Dézoomer', 'AttributionControl.ToggleAttribution': 'Afficher les crédits de la carte' } });
    } catch (err) { el.remove(); fail(err && err.message); return null; }
    e.map = map; e.styleSig = (G.base ? 'b' : '-') + e.mode.replace('3d', 'plan') + e.theme;
    map.addControl(new maplibregl.AttributionControl({ compact: lite || el.clientWidth < 640 || !!(o.pad && o.pad[1] >= 100), customAttribution: 'GPS simulé' }), 'bottom-right');
    const fold = () => { const a = el.querySelector('.maplibregl-ctrl-attrib.maplibregl-compact'); if (a) { a.classList.remove('maplibregl-compact-show'); a.removeAttribute('open'); } }; // crédits repliés en « i » (MapLibre 5 : <details open>)
    map.once('idle', fold); map.on('resize', () => setTimeout(fold, 0));
    if (lite) el.classList.add('is-lite');
    el.classList.toggle('is-dark', theme === 'dark');
    map.on('style.load', () => addOwn(e));
    map.on('error', ev => { const m = ev && ev.error && ev.error.message || ''; if (/webgl/i.test(m)) fail(m); });
    map.on('rotate', () => { for (const id in e.motos) setRot(e, e.motos[id]); const n = el.querySelector('.gl-needle'); if (n) n.style.transform = `rotate(${-map.getBearing()}deg)`; });
    map.on('pitch', () => el.classList.toggle('is-tilted', map.getPitch() > 5));
    const tilt = () => el.classList.toggle('is-rotated', Math.abs(map.getBearing()) > 1 || map.getPitch() > 5);
    map.on('move', () => clampTags(e));
    map.on('moveend', () => { tilt(); if (e.o.fleet && e.o.fleet.length >= 8) declutter(e); });
    map.on('zoom', () => el.classList.toggle('is-far', map.getZoom() < 12.3));
    map.on('dragstart', ev => { if (ev.originalEvent && e.nav) setNav(e, false); });
        // la carte change de taille (tiroir qui s'ouvre, panneaux, rotation) : recadrer tant que l'utilisateur n'a pas bougé la carte
    const touched = ev => { if (ev && ev.originalEvent) e.userMoved = true; };
    map.on('dragstart', touched); map.on('zoomstart', touched); map.on('rotatestart', touched); map.on('pitchstart', touched);
    let rt = 0;
    if (window.ResizeObserver) new ResizeObserver(() => { if (!el.isConnected || !el.clientWidth) return; el.classList.toggle('is-small', el.clientHeight < 230); map.resize(); clearTimeout(rt); rt = setTimeout(() => { if (!el.isConnected) return; if (e.reframe || (!e.userMoved && !e.nav && !e.o.followId)) { e.reframe = false; e.view = ''; frame(e, true); } }, 120); }).observe(el);
    controls(e);
    G.cache[key] = e;
    return e;
  }

  /* ---------- boucle d'animation unique : motos interpolées, flux sur l'itinéraire ---------- */
  let RAF = 0, lastFlow = 0;
  function loop() { if (!RAF) RAF = requestAnimationFrame(step); }
  function step(t) {
    RAF = 0; let busy = false;
    for (const k in G.cache) {
      const e = G.cache[k]; if (!e.el.isConnected) continue;
      let moved = false;
      for (const id in e.motos) {
        const mk = e.motos[id]; if (mk.curP === mk.toP) continue;
        const f = Math.min(1, (t - mk.t0) / mk.dur);
        mk.curP = f >= 1 ? mk.toP : { x: mk.fromP.x + (mk.toP.x - mk.fromP.x) * f, y: mk.fromP.y + (mk.toP.y - mk.fromP.y) * f };
        mk.marker.setLngLat(LL(mk.curP)); if (mk.pop && mk.pop.isOpen()) mk.pop.setLngLat(mk.marker.getLngLat());
        if (f < 1) busy = true; if (mk.hero) moved = true;
      }
      if (moved && (!e.lastData || t - e.lastData > 90)) { e.lastData = t; drawData(e); }
      if (e.flow && e.ready && !reduced() && e.map.getLayer('gz-rest-flow')) {
        busy = true;
        if (t - lastFlow > 33) {
          const p = (t % 2600) / 2600, a = Math.max(.0001, p - .14), b = Math.max(a + .0001, p), c = Math.min(.9999, Math.max(b + .0001, p + .02));
          e.map.setPaintProperty('gz-rest-flow', 'line-gradient', ['interpolate', ['linear'], ['line-progress'], 0, 'rgba(255,255,255,0)', a, 'rgba(255,255,255,0)', b, 'rgba(255,255,255,.5)', c, 'rgba(255,255,255,0)', 1, 'rgba(255,255,255,0)']);
        }
      }
    }
    if (busy) { if (t - lastFlow > 33) lastFlow = t; loop(); }
  }

  /* ---------- après chaque rendu ---------- */
  function hydrate(pending) {
    if (typeof maplibregl === 'undefined') { Object.assign(G.hold, pending); if (document.querySelector('.gmap[data-mapkey]')) loadLib(); return; }
    loadBase();
    for (const box of document.querySelectorAll('.gmap[data-mapkey]')) {
      const key = box.dataset.mapkey; const o = pending[key] || (G.cache[key] && G.cache[key].o);
      if (!o) continue;
      let e = G.cache[key]; const fresh = !e;
      if (!e) { e = create(key, o, box); if (!e) return; }
      else if (e.el.parentNode !== box) box.appendChild(e.el);
      if (G.failed) return;
      const theme = o.theme === 'dark' ? 'dark' : 'light';
      e.o = o; e.seen = ++G.clock;
      if (theme !== e.theme) { e.theme = theme; e.el.classList.toggle('is-dark', theme === 'dark'); applyStyle(e); }
      box.classList.toggle('gmap-dark', theme === 'dark');
      // commandes hors des panneaux flottants posés sur la carte (o.pad = marges des panneaux)
      const pd = o.pad || [0, 0, 0, 0];
      e.el.style.setProperty('--gl-top', (o.ctlTop || (pd[0] >= 90 ? pd[0] : 12)) + 'px');
      e.el.style.setProperty('--gl-right', (pd[1] >= 100 ? pd[1] - 8 : 12) + 'px');
      e.el.classList.toggle('is-crowded', pd[1] >= 100);
      const lmv = liveMission(o); e.el.classList.toggle('has-live', !!(lmv && lmv.id && ACTIVE.includes(lmv.status)));
      if (!o.lite && e.mode !== mode()) { e.mode = mode(); markMode(e); applyStyle(e); }
      if (!fresh) e.map.resize();
      if (o.nav && fresh) e.nav = true;
      if (e.nav) navStep(e, fresh); else frame(e, fresh);
      if (!fresh || o.followId) follow(e); else e.followed = o.followId || '';
      drawStatic(e); drawPeople(e); syncMotos(e, !fresh); drawData(e);
      if (e.flow) loop();
    }
    // libérer les cartes masquées (chaque carte garde un contexte WebGL)
    const idle = Object.values(G.cache).filter(e => !e.el.isConnected).sort((a, b) => a.seen - b.seen);
    while (idle.length > 3) { const e = idle.shift(); try { e.map.remove(); } catch (x) { } delete G.cache[e.key]; }
  }
  function update() {
    for (const k in G.cache) {
      const e = G.cache[k]; if (!e.el.isConnected) continue;
      syncMotos(e, true);
      if (e.o.routes || e.o.mission) drawData(e);
      if (e.nav) navStep(e, false);
      else if (e.o.trackId && e.motos[e.o.trackId]) e.map.easeTo({ center: LL(e.motos[e.o.trackId].toP), duration: reduced() ? 0 : 900 }); // suivi continu d'un pilote (carte en direct)
    }
  }
  return { on, hydrate, update, has: k => !!G.cache[k], action: (k, a) => G.cache[k] && action(G.cache[k], a), setMode, mode, _cache: G.cache };
})();
