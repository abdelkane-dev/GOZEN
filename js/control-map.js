/* GOZEN maquette — carte en direct pour l'Agent (vue réduite, limitée à son agence) et l'Admin (Flotte en temps réel).
   Plein écran (API Fullscreen, avec repli CSS qui couvre l'écran), recherche flottante façon grande appli de cartes,
   filtres en pastilles, fiche riche avec actions. Positions « GPS simulé ». Périmètre : inScope / canAccess (js/sec.js). */
'use strict';

const MX = () => { const k = K(); if (!k.mx) k.mx = { q: '', sel: null, fst: 'all', veh: 'all', ag: 'all', track: '', fs: false }; return k.mx; };
const MX_SVG = {
  open: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" class="mx-fsic"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" class="mx-fsic"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
const mxAdmin = () => K().role === 'admin';
const mxDigits = s => String(s || '').replace(/\D/g, '');
/* pilotes visibles : l'agent ne voit que ceux de son agence */
const mxPool = () => fleetPool().filter(p => inScope(p.agency));
const mxMisOk = m => mxAdmin() || ticketInScope({ missionId: m.id });
const mxAgencies = () => S.agencies.filter(a => inScope(a.id));
function mxPos(t, id) {
  if (t === 'partner') { const p = byId(S.partners, id); if (!p) return null; const m = activeOf(p.id); return m ? posOf(m) : p.pos; }
  if (t === 'mission') { const m = byId(S.missions, id); if (!m) return null; return ACTIVE.includes(m.status) ? posOf(m) : ZONES[m.from]; }
  if (t === 'client') { const c = byId(S.clients, id); if (!c) return null; const m = S.missions.find(x => x.clientId === c.id && ACTIVE.includes(x.status)); return m ? posOf(m) : ZONES[c.zone]; }
  if (t === 'agency') { const a = byId(S.agencies, id); return a ? ZONES[a.zone] : null; }
  return null;
}
function mxFiltered() {
  const x = MX();
  return mxPool().filter(p => (x.fst === 'all' || fleetState(p) === x.fst) && (x.veh === 'all' || p.vehicle.type === x.veh) && (!mxAdmin() || x.ag === 'all' || p.agency === x.ag));
}
function mxCounts() { const c = { all: 0, free: 0, mission: 0, off: 0, alert: 0 }; const x = MX(); mxPool().filter(p => (x.veh === 'all' || p.vehicle.type === x.veh) && (!mxAdmin() || x.ag === 'all' || p.agency === x.ag)).forEach(p => { c.all++; c[fleetState(p)]++; }); return c; }
const MX_ORDER = { alert: 0, mission: 1, free: 2, off: 3 };

/* ---------- recherche : pilotes (nom, téléphone, plaque), clients (nom, téléphone), missions (référence), agences ---------- */
function mxSearch(q) {
  const s = q.trim().toLowerCase(); const d = mxDigits(s); if (!s) return [];
  const hit = (txt) => String(txt || '').toLowerCase().includes(s);
  const ph = (v) => d.length >= 2 && mxDigits(v).includes(d);
  const ps = mxPool().filter(p => hit(p.name) || ph(p.phone) || hit(p.vehicle.plate)).slice(0, 6).map(p => ({ t: 'partner', id: p.id }));
  const cs = S.clients.filter(c => hit(c.name) || ph(c.phone)).slice(0, 4).map(c => ({ t: 'client', id: c.id }));
  const ms = S.missions.filter(m => hit(m.id) && mxMisOk(m)).slice(0, 4).map(m => ({ t: 'mission', id: m.id }));
  const as = mxAgencies().filter(a => hit(a.name) || hit(zoneName(a.zone))).slice(0, 3).map(a => ({ t: 'agency', id: a.id }));
  return [...ps, ...cs, ...ms, ...as];
}
function mxStChip(p) { const s = fleetState(p); const tone = { mission: 'ok', free: 'warn', off: '', alert: 'bad' }[s]; return `<span class="chip ${tone} mx-chip-st"><i class="mx-dot is-${s}"></i>${FLEET_LBL[s]}</span>`; }
function mxRow(r) {
  let av = '', name = '', sub = '', chip = '';
  if (r.t === 'partner') { const p = byId(S.partners, r.id); const m = activeOf(p.id); av = initials(p.name); name = p.name; sub = `Pilote · ${p.vehicle.plate !== '—' ? p.vehicle.plate + ' · ' : ''}${m ? m.id : zoneName(p.zone)}`; chip = mxStChip(p); }
  else if (r.t === 'client') { const c = byId(S.clients, r.id); av = initials(c.name); name = c.name; sub = `Client · ${c.phone} · ${zoneName(c.zone)}`; const m = S.missions.find(x => x.clientId === c.id && ACTIVE.includes(x.status)); chip = m ? `<span class="chip ok">${m.id}</span>` : '<span class="chip">Client</span>'; }
  else if (r.t === 'mission') { const m = byId(S.missions, r.id); av = ic('box', 'sm'); name = m.id; sub = `${SERVICES[m.service] ? SERVICES[m.service].short + ' · ' : ''}${zoneName(m.from)} vers ${zoneName(m.to)}`; chip = mChip(m.status); }
  else if (r.t === 'agency') { const a = byId(S.agencies, r.id); av = ic('building', 'sm'); name = a.name; sub = `Agence · ${zoneName(a.zone)}`; chip = `<span class="chip">${S.partners.filter(p => p.agency === a.id && p.status === 'active').length} pilotes</span>`; }
  const sel = MX().sel && MX().sel.t === r.t && MX().sel.id === r.id;
  return `<button class="mx-row${sel ? ' is-sel' : ''}" data-a="k_mxSel" data-t="${r.t}" data-id="${r.id}"><span class="mx-av is-${r.t}" aria-hidden="true">${av}</span><span class="mx-row-t"><b>${esc(name)}</b><small>${esc(sub)}</small></span>${chip}</button>`;
}

/* ---------- fiche riche ---------- */
const mxBtn = (a, icon, label, attrs = '', cls = '') => `<button class="mx-act ${cls}" data-a="${a}" ${attrs}>${ic(icon, 'sm')}<span>${label}</span></button>`;
function mxKV(rows) { return `<dl class="mx-kv">${rows.filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`; }
function mxCard() {
  const x = MX(); const s = x.sel; if (!s) return '';
  const head = (av, t, sub, extra = '') => `<div class="mx-card-h"><button class="mx-back" data-a="k_mxBack" aria-label="Retour aux résultats">${ic('back', 'sm')}</button><span class="mx-av lg is-${s.t}" aria-hidden="true">${av}</span><div class="mx-card-t"><b>${esc(t)}</b><small>${esc(sub)}</small>${extra ? `<span class="mx-card-tag">${extra}</span>` : ''}</div></div>`;
  if (s.t === 'partner') {
    const p = byId(S.partners, s.id); if (!p) return ''; const m = activeOf(p.id); const tracking = x.track === (m ? m.id : p.id);
    return `<div class="mx-card">${head(initials(p.name), p.name, [p.vehicle.model, p.vehicle.plate].filter(v => v && v !== '—').join(' · '), mxStChip(p))}
      ${m ? `<button class="mx-mis" data-a="k_mxSel" data-t="mission" data-id="${m.id}"><span><small>Mission en cours · ${m.id}</small><b>${esc(zoneName(m.from))} vers ${esc(zoneName(m.to))}</b></span><span class="mx-mis-r"><b class="num" data-eta="${m.id}">${etaMin(remainingKm(m))} min</b><small class="num" data-km="${m.id}">${km(remainingKm(m))}</small></span><i class="mx-bar"><i data-prog="${m.id}" style="width:${Math.round((m.progress || 0) * 100)}%"></i></i></button>` : ''}
      ${mxKV([['Agence', esc(agencyName(p.agency))], ['Téléphone', `<span class="num">${esc(p.phone || '—')}</span>`], ['Note', p.rating ? `★ ${String(p.rating).replace('.', ',')} <span class="muted">(${p.reviews || 0})</span>` : '—'], ['Missions', `<span class="num">${p.missions}</span>`], ['Zen', `<span class="num">${fmt(zenAvail(p))}</span>`], ['Position', 'il y a 2 s · GPS simulé']])}
      <div class="mx-acts">${mxBtn('k_mxCall', 'phone', 'Appeler', `data-t="partner" data-id="${p.id}"`)}${mxBtn('k_mxMsg', 'chat', 'Message', `data-id="${p.id}"`)}${mxBtn('k_open', 'idcard', 'Fiche', `data-t="partner" data-id="${p.id}"`)}${m ? mxBtn('k_mxSel', 'box', 'Mission', `data-t="mission" data-id="${m.id}"`) : ''}${mxBtn('k_mxFollow', 'navi', tracking ? 'Suivi actif' : 'Suivre', `data-id="${m ? m.id : p.id}" aria-pressed="${tracking}"`, tracking ? 'is-on' : '')}${mxAdmin() && p.status === 'active' ? mxBtn('k_suspend', 'ban', 'Suspendre', `data-t="partner" data-id="${p.id}" data-v="suspended"`, 'is-danger') : ''}</div></div>`;
  }
  if (s.t === 'mission') {
    const m = byId(S.missions, s.id); if (!m) return ''; const p = m.partnerId && byId(S.partners, m.partnerId); const c = byId(S.clients, m.clientId); const live = ACTIVE.includes(m.status);
    return `<div class="mx-card">${head(ic('box', 'sm'), 'Mission ' + m.id, (SERVICES[m.service] ? SERVICES[m.service].short + ' · ' : '') + zoneName(m.from) + ' vers ' + zoneName(m.to), mChip(m.status))}
      ${live ? `<div class="mx-prog"><i class="mx-bar"><i data-prog="${m.id}" style="width:${Math.round((m.progress || 0) * 100)}%"></i></i><span><b class="num" data-eta="${m.id}">${etaMin(remainingKm(m))} min</b> · <span class="num" data-km="${m.id}">${km(remainingKm(m))}</span> restants</span></div>` : ''}
      ${mxKV([['Étape', esc(STAGE_LABEL[m.status] || m.status)], ['Pilote', p ? `<button class="mx-link" data-a="k_mxSel" data-t="partner" data-id="${p.id}">${esc(p.name)}</button>` : 'Pas encore attribué'], ['Client', c ? esc(c.name) : '—'], ['Prix', `<span class="num">${fcfa(m.price || 0)}</span>`]])}
      <div class="mx-acts">${mxBtn('k_mxFit', 'route', 'Itinéraire', `data-id="${m.id}"`)}${c ? mxBtn('k_mxCall', 'phone', 'Client', `data-t="client" data-id="${c.id}"`) : ''}${p ? mxBtn('k_mxCall', 'phone', 'Pilote', `data-t="partner" data-id="${p.id}"`) : ''}${mxBtn('k_open', 'doc', mxAdmin() && live ? 'Réassigner' : 'Détail', `data-t="mission" data-id="${m.id}"`)}</div></div>`;
  }
  if (s.t === 'client') {
    const c = byId(S.clients, s.id); if (!c) return ''; const m = S.missions.find(v => v.clientId === c.id && ACTIVE.includes(v.status) && mxMisOk(v));
    return `<div class="mx-card">${head(initials(c.name), c.name, 'Client · ' + zoneName(c.zone), '<span class="chip">Client</span>')}
      ${mxKV([['Téléphone', `<span class="num">${esc(c.phone)}</span>`], ['Quartier', esc(zoneName(c.zone))], ['Commandes', `<span class="num">${c.orders || 0}</span>`], ['Course en cours', m ? `<button class="mx-link" data-a="k_mxSel" data-t="mission" data-id="${m.id}">${m.id}</button>` : 'Aucune']])}
      <div class="mx-acts">${mxBtn('k_mxCall', 'phone', 'Appeler', `data-t="client" data-id="${c.id}"`)}${mxBtn('k_open', 'user', 'Fiche', `data-t="client" data-id="${c.id}"`)}${m ? mxBtn('k_mxSel', 'box', 'Course', `data-t="mission" data-id="${m.id}"`) : ''}</div></div>`;
  }
  if (s.t === 'agency') {
    const a = byId(S.agencies, s.id); if (!a) return ''; const ps = S.partners.filter(p => p.agency === a.id && p.status === 'active');
    const busy = ps.filter(p => activeOf(p.id)).length, on = ps.filter(p => p.online || activeOf(p.id)).length; const load = on ? Math.round(busy / on * 100) : 0;
    return `<div class="mx-card">${head(ic('building', 'sm'), a.name, 'Agence · ' + zoneName(a.zone) + ' · ' + (a.hours || ''), '')}
      <div class="mx-prog"><i class="mx-bar"><i style="width:${load}%"></i></i><span>Charge <b class="num">${load} %</b> · ${busy} en mission sur ${on} en ligne</span></div>
      ${mxKV([['Responsable', esc(a.manager || '—')], ['Téléphone', `<span class="num">${esc(a.phone || '—')}</span>`]])}
      <p class="mx-sub">Pilotes de l’agence <span class="muted num">${ps.length}</span></p><div class="mx-list sm">${ps.sort((u, v) => MX_ORDER[fleetState(u)] - MX_ORDER[fleetState(v)]).map(p => mxRow({ t: 'partner', id: p.id })).join('')}</div>
      <div class="mx-acts">${mxBtn('k_mxCall', 'phone', 'Appeler l’agence', `data-t="agency" data-id="${a.id}"`)}</div></div>`;
  }
  return '';
}

/* ---------- panneau flottant : recherche, pastilles de filtre, résultats ou fiche ---------- */
function mxPanel() {
  const x = MX(); const c = mxCounts(); const q = (x.q || '').trim();
  const chip = (k, v, label, n, dot) => `<button class="mx-fchip" data-a="k_mxChip" data-k="${k}" data-v="${v}" aria-pressed="${x[k] === v}">${dot ? `<i class="mx-dot is-${dot}"></i>` : ''}${label}${n != null ? ` <b class="num">${n}</b>` : ''}</button>`;
  const chips = `<div class="mx-chips" role="group" aria-label="Filtrer par statut">${chip('fst', 'all', 'Tous', c.all)}${chip('fst', 'free', 'Libres', c.free, 'free')}${chip('fst', 'mission', 'En mission', c.mission, 'mission')}${chip('fst', 'off', 'Hors ligne', c.off, 'off')}${c.alert ? chip('fst', 'alert', 'Alertes', c.alert, 'alert') : ''}</div>
    <div class="mx-chips" role="group" aria-label="Filtrer par véhicule">${chip('veh', 'all', 'Tous véhicules')}${chip('veh', 'perso', 'Moto perso')}${chip('veh', 'location', 'Moto GOZEN')}${mxAdmin() ? `<select class="mx-fsel" aria-label="Agence" data-bind="ui.control.mx.ag"><option value="all">Toutes les agences</option>${S.agencies.map(a => `<option value="${a.id}" ${x.ag === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>` : ''}</div>`;
  let body;
  if (x.sel) body = mxCard();
  else if (q) { const r = mxSearch(q); body = `<p class="mx-sub">Résultats <span class="muted num">${r.length}</span></p><div class="mx-list" data-key="mx-res">${r.map(mxRow).join('') || `<p class="mx-none">Aucun résultat pour « ${esc(q)} ».${mxAdmin() ? '' : ' La recherche couvre les pilotes de votre agence.'}</p>`}</div>`; }
  else { const ps = mxFiltered().sort((u, v) => MX_ORDER[fleetState(u)] - MX_ORDER[fleetState(v)]); body = `<p class="mx-sub">${mxAdmin() ? 'Pilotes du réseau' : 'Pilotes de votre agence'} <span class="muted num">${ps.length}</span></p><div class="mx-list" data-key="mx-list">${ps.map(p => mxRow({ t: 'partner', id: p.id })).join('') || '<p class="mx-none">Aucun pilote pour ces filtres.</p>'}</div>`; }
  return `<section class="mx-panel${x.sel ? ' has-card' : ''}" aria-label="Recherche sur la carte">
    <div class="mx-search">${ic('search', 'sm')}<input type="search" data-bind="ui.control.mx.q" data-live value="${esc(x.q || '')}" placeholder="Pilote, plaque, client, mission…" title="${mxAdmin() ? 'Pilote (nom, téléphone, plaque), client, mission, agence' : 'Pilote de votre agence (nom, téléphone, plaque), client, mission'}" aria-label="Rechercher sur la carte" autocomplete="off">${x.q ? `<button class="mx-clr" data-a="k_mxChip" data-k="q" data-v="" aria-label="Effacer la recherche">${ic('x', 'sm')}</button>` : ''}</div>
    ${x.sel ? '' : chips}
    <div class="mx-body" data-key="mx-body">${body}</div></section>`;
}

/* ---------- carte ---------- */
function mxPad(fs) {
  const w = window.innerWidth; const sel = !!MX().sel;
  if (w <= 860) return fs ? [150, 16, sel ? 360 : 120, 16] : [140, 12, sel ? 330 : 100, 12];
  return [28, 70, 44, 430];
}
function mxMap(fs) {
  const x = MX(); const dk = isDark(); const col = FLEET_COL[dk ? 'dark' : 'light'];
  const s = x.sel; let selP = null, selM = null;
  if (s && s.t === 'partner') { selP = byId(S.partners, s.id); selM = selP && activeOf(selP.id); }
  if (s && s.t === 'mission') { selM = byId(S.missions, s.id); selP = selM && selM.partnerId && byId(S.partners, selM.partnerId); }
  if (s && s.t === 'client') { selM = S.missions.find(v => v.clientId === s.id && ACTIVE.includes(v.status) && mxMisOk(v)) || null; }
  const fleet = mxFiltered().map(p => { const m = activeOf(p.id); const pos = m ? posOf(m) : p.pos; return { id: m ? m.id : p.id, x: pos.x, y: pos.y, color: col[fleetState(p)], action: 'k_mxSel', label: p.name, selected: !!selP && selP.id === p.id }; });
  const live = S.missions.filter(m => ACTIVE.includes(m.status) && mxMisOk(m) && m !== selM);
  const pos = s ? mxPos(s.t, s.id) : null;
  return mapSVG({ key: 'mx', theme: dk ? 'dark' : 'light', fleet, routes: live, mission: selM || undefined, keepView: true, agencies: true, geofence: mxAdmin(), pad: mxPad(fs), ctlTop: window.innerWidth <= 860 ? (fs ? 150 : 140) : 64, follow: pos || undefined, followId: s ? s.t + ':' + s.id + (x.fly || '') : '', trackId: x.track || '' });
}
function mxLegend() {
  const col = FLEET_COL[isDark() ? 'dark' : 'light'];
  return `<div class="mx-legend" aria-label="Légende">${['free', 'mission', 'off', 'alert'].map(s => `<span><i style="background:${col[s]}"></i>${FLEET_LBL[s]}</span>`).join('')}<span><i class="sq"></i>Agence</span><span class="mx-gps">GPS simulé</span></div>`;
}
function mxFsBtn(fs) { return `<button class="mx-fsbtn" data-a="k_mxFs" aria-pressed="${fs}" aria-label="${fs ? 'Quitter le plein écran (Échap)' : 'Afficher la carte en plein écran'}" title="${fs ? 'Quitter le plein écran (Échap)' : 'Plein écran'}">${fs ? MX_SVG.close : MX_SVG.open}<span>${fs ? 'Quitter' : 'Plein écran'}</span></button>`; }
function mxView(fs) {
  return `<div class="mx${fs ? ' is-fs' : ''}" data-theme-map="${isDark() ? 'dark' : 'light'}"><div class="mx-map">${mxMap(fs)}</div>${mxPanel()}${mxFsBtn(fs)}${mxLegend()}</div>`;
}
const mxHold = () => `<div class="mx-hold">${ic('map', 'lg')}<p>La carte est ouverte en plein écran.</p><button class="btn light sm" data-a="k_mxFs">Revenir à la page</button></div>`;

/* ---------- pages ---------- */
PAGES.a_map = () => {
  const ag = byId(S.agencies, K().agency); const c = mxCounts();
  return `<div class="cx-hello"><div><h1>Carte en direct</h1><p>${esc(ag ? ag.name : 'Votre agence')} · vos pilotes uniquement · GPS simulé</p></div><div class="cx-head-r"><span class="cx-live"><i></i>${c.mission} en mission · ${c.free} libres · ${c.off} hors ligne</span></div></div>
    <div class="mx-frame">${MX().fs ? mxHold() : mxView(false)}</div>
    <p class="cx-fl-note">Maquette · données simulées. Positions visibles uniquement pendant le service, avec consentement du pilote.</p>`;
};
const MX_FLEET_BASE = PAGES.d_fleet;
PAGES.d_fleet = () => {
  if (MX().fs) return mxHold();
  const h = MX_FLEET_BASE();
  const btn = mxFsBtn(false).replace('class="mx-fsbtn"', 'class="mx-fsbtn on-fleet"');
  if (h.includes('<div class="cx-fl-filters">')) return h.replace('<div class="cx-fl-filters">', '<div class="cx-fl-filters">' + btn.replace('mx-fsbtn on-fleet', 'mx-fsbtn is-inline'));
  return h.includes('<div class="cx-fleet">') ? h.replace('<div class="cx-fleet">', '<div class="cx-fleet">' + btn) : btn + h;
};
/* le plein écran se pose au-dessus de toute la console, sous les tiroirs et les messages */
const MX_RC = R.control;
R.control = function () {
  const h = MX_RC.apply(this, arguments); const k = K(); const x = k.mx;
  if (!x || !x.fs) return h;
  if (!k.authed || k.locked || !['a_map', 'd_fleet'].includes(k.page) || !canAccess(k.page)) { x.fs = false; mxExitApi(); return h; }
  const i = h.lastIndexOf('</div>');
  return h.slice(0, i) + `<div class="mx-fsl" role="dialog" aria-modal="false" aria-label="Carte en plein écran">${mxView(true)}</div>` + h.slice(i);
};

/* ---------- plein écran : API Fullscreen si possible, sinon repli CSS ---------- */
function mxExitApi() { try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { }); } catch (e) { } }
document.addEventListener('fullscreenchange', () => { const x = S.ui.control && S.ui.control.mx; if (x && x.fs && !document.fullscreenElement && x.api) { x.fs = false; x.api = false; commit(); } });
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return; const k = S.ui.control; const x = k && k.mx;
  if (!x || !x.fs || k.sheet) return;
  if (x.sel) { x.sel = null; x.track = ''; commit(); e.stopPropagation(); return; }
  x.fs = false; mxExitApi(); commit();
}, true);

Object.assign(A, {
  k_mxFs: () => {
    const x = MX(); x.fs = !x.fs;
    if (x.fs) { const el = document.documentElement; x.api = false; try { if (el.requestFullscreen && !document.fullscreenElement) { const r = el.requestFullscreen({ navigationUI: 'hide' }); x.api = true; if (r && r.catch) r.catch(() => { x.api = false; }); } } catch (e) { x.api = false; } }
    else { x.api = false; mxExitApi(); }
    commit();
  },
  k_mxSel: d => {
    const x = MX(); let t = d.t, id = d.id;
    if (!t) { const m = byId(S.missions, id); if (m) { t = 'partner'; id = m.partnerId; } else t = 'partner'; }
    if (t === 'partner') { const p = byId(S.partners, id); if (!p || !inScope(p.agency)) { denyAccess('Position d’un pilote hors agence'); commit(); return toast('control', 'Accès refusé : pilote hors de votre agence.', 'bad'); } audit('Consultation de la position GPS', p.name); }
    if (t === 'mission') { const m = byId(S.missions, id); if (!m || !mxMisOk(m)) { denyAccess('Mission hors agence'); commit(); return toast('control', 'Accès refusé : mission hors de votre agence.', 'bad'); } }
    if (t === 'agency' && !inScope(id)) return toast('control', 'Accès refusé : agence hors de votre périmètre.', 'bad');
    x.sel = { t, id }; x.fly = (x.fly || 0) + 1; if (x.track && t !== 'partner') x.track = '';
    commit();
  },
  k_mxBack: () => { const x = MX(); x.sel = null; x.track = ''; commit(); },
  k_mxChip: d => { const x = MX(); x[d.k] = d.v; if (d.k === 'q') x.sel = null; commit(); },
  k_mxFollow: d => { const x = MX(); x.track = x.track === d.id ? '' : d.id; toast('control', x.track ? 'Suivi activé : la carte suit le pilote.' : 'Suivi désactivé.', 'info'); commit(); },
  k_mxFit: () => { mapAction('mx', 'fit'); },
  k_mxCall: d => {
    const o = d.t === 'client' ? byId(S.clients, d.id) : d.t === 'agency' ? byId(S.agencies, d.id) : byId(S.partners, d.id); if (!o) return;
    audit('Appel depuis la carte (simulé)', o.name); toast('control', `Appel simulé vers ${o.name} · ${o.phone || ''}`, 'info');
  },
  k_mxMsg: d => {
    const p = byId(S.partners, d.id); if (!p || !inScope(p.agency)) return toast('control', 'Accès refusé : pilote hors de votre agence.', 'bad');
    audit('Message au pilote depuis la carte', p.name); toast('control', `Message envoyé à ${p.name} : « Merci de rappeler l’agence dès que possible. » (simulé)`);
  }
});

/* ---------- vue réseau : des millions de pilotes sur la carte ----------
   On n'affiche jamais un marqueur par pilote au-delà de quelques centaines.
   Le serveur agrège les positions par cellule (≈ 650 m, grille ou H3) selon le zoom
   et renvoie des cellules { lat, lng, total, occupés } : GET /admin/v1/fleet/cells?z=&bbox=.
   La carte dessine une densité (zoom ville) puis des pastilles chiffrées (zoom quartier).
   Ici les cellules sont calculées pour un réseau simulé de 1 000 000 pilotes. */
const NET_TOTAL = 1000000;
let NET_CACHE = null;
function netCells() {
  if (NET_CACHE) return NET_CACHE;
  const rnd = mapRng(2026); const zs = Object.values(ZONES); const raw = [];
  for (let lat = 12.566; lat <= 12.684; lat += 0.006) for (let lng = -8.096; lng <= -7.904; lng += 0.006) {
    let w = 0; for (const z of zs) { const d2 = ((lat - z.lat) * 110.6) ** 2 + ((lng - z.lng) * 108.6) ** 2; w += Math.exp(-d2 / 4.5); }
    w = w * (0.75 + rnd() * 0.5) + rnd() * 0.04;
    const nearRiver = RIVER_LL.some(([a, o], i) => { const q = RIVER_LL[i + 1]; if (!q) return false; const t = Math.max(0, Math.min(1, ((lng - o) * (q[1] - o) + (lat - a) * (q[0] - a)) / ((q[1] - o) ** 2 + (q[0] - a) ** 2))); return ((lat - a - t * (q[0] - a)) * 110.6) ** 2 + ((lng - o - t * (q[1] - o)) * 108.6) ** 2 < 0.25; });
    if (w > 0.06 && !nearRiver) raw.push({ lat: +lat.toFixed(4), lng: +lng.toFixed(4), w, b: Math.min(0.92, 0.15 + w * 0.25 + rnd() * 0.2) });
  }
  const sum = raw.reduce((a, c) => a + c.w, 0); const max = Math.max(...raw.map(c => c.w));
  const kfmt = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace('.', ',') + ' k' : String(n);
  const cells = raw.map(c => { const n = Math.round(c.w / sum * NET_TOTAL); return { lat: c.lat, lng: c.lng, n, busy: Math.round(n * c.b), w: +(c.w / max).toFixed(3), b: +c.b.toFixed(2), t: kfmt(n) }; });
  const gap = NET_TOTAL - cells.reduce((a, c) => a + c.n, 0); const top = cells.reduce((a, c) => c.n > a.n ? c : a, cells[0]); top.n += gap; top.t = kfmt(top.n);
  const tot = cells.reduce((a, c) => a + c.n, 0); const busy = cells.reduce((a, c) => a + c.busy, 0);
  const byZone = zs.map(z => ({ name: z.name, n: cells.filter(c => ((c.lat - z.lat) * 110.6) ** 2 + ((c.lng - z.lng) * 108.6) ** 2 < 2.2).reduce((a, c) => a + c.n, 0) })).sort((a, b) => b.n - a.n);
  return (NET_CACHE = { cells, tot, busy, byZone, sig: 'net-' + cells.length });
}
const NET_MAPSVG = mapSVG;
mapSVG = function (o = {}) {
  const k = S.ui && S.ui.control;
  if (o.key === 'fleet' && k && k.net && k.page === 'd_fleet') o = Object.assign({}, o, { density: netCells(), fleet: [], routes: [], mission: undefined, follow: null, followId: '' });
  return NET_MAPSVG(o);
};
const NET_FLEET = PAGES.d_fleet;
PAGES.d_fleet = () => {
  const k = K(); let h = NET_FLEET();
  const btn = `<button class="cx-net-b${k.net ? ' on' : ''}" data-a="k_net" aria-pressed="${k.net ? 'true' : 'false'}">${ic('grid', 'sm')}<span>${k.net ? 'Vue réseau' : 'Vue réseau · 1 M'}</span></button>`;
  if (h.includes('<div class="cx-fl-filters">')) h = h.replace('<div class="cx-fl-filters">', '<div class="cx-fl-filters">' + btn);
  if (!k.net || MX().fs) return h;
  const n = netCells(); const nf = x => x.toLocaleString('fr-FR');
  const panel = `<section class="cx-glass cx-net-p"><h2>Vue réseau <span class="chip num">simulé</span></h2>
    <div class="cx-fl-stats"><div><span>Pilotes</span><b class="num">${nf(n.tot)}</b></div><div><span>En mission</span><b class="num">${nf(n.busy)}</b></div><div><span>Cellules</span><b class="num">${nf(n.cells.length)}</b></div><div><span>Taille cellule</span><b class="num">≈ 650 m</b></div></div>
    <ol class="cx-net-z">${n.byZone.slice(0, 6).map(z => `<li><span>${esc(z.name)}</span><b class="num">${nf(z.n)}</b></li>`).join('')}</ol>
    <p class="cx-fl-note">La carte reçoit des cellules agrégées par le serveur, jamais un point par pilote. Zoomez pour passer de la densité aux pastilles chiffrées ; le vert indique de la disponibilité, le rouge une zone saturée. Maquette · données simulées.</p></section>`;
  h = h.replace(/<div class="cx-fl-sel empty">[\s\S]*?<\/div><\/div>/, `<div class="cx-fl-sel empty">${ic('info', 'sm')}<span>Vue réseau : densité à l’échelle de la ville, pastilles chiffrées au zoom quartier.</span><div class="cx-legend"><span><i style="background:#2E9E6B"></i>Pilotes disponibles</span><span><i style="background:#E8A33D"></i>Charge moyenne</span><span><i style="background:#C8102E"></i>Zone saturée</span></div></div>`);
  return h.replace('<div class="cx-fl-right">', '<div class="cx-fl-right">' + panel);
};
A.k_net = () => { const k = K(); k.net = !k.net; k.fleetSel = null; audit(k.net ? 'Vue réseau de la flotte ouverte' : 'Vue réseau de la flotte fermée', 'Carte'); commit(); };
