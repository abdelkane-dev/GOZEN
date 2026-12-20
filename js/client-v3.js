/* GOZEN Client — refonte « façon MOUV » (décembre 2026).
   Pensée pour tous, y compris les personnes qui lisent peu : grosses tuiles, une icône et un mot sur chaque bouton,
   couleurs qui ont un sens (vert = c'est bon, orange = attente, rouge = arrêt ou urgence), prix en FCFA en gros,
   et lecture à voix haute du statut. Mode sombre par défaut.
   Ce fichier remplace certains écrans de client.js (accueil, choix du véhicule, paiement, confirmation, suivi)
   et garde tout le reste : comptes, opérations (ops.js), données. Maquette : rien de réel (paiement, appel, GPS, micro). */
'use strict';

ICONS.car = '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="16.5" r="1.5"/><circle cx="16.5" cy="16.5" r="1.5"/><path d="M5 11h14"/>';
ICONS.mic = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>';
ICONS.speaker = '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>';
ICONS.sos = '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>';
ICONS.wa = '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-1-1 .8a4 4 0 0 1-2.1-2.1l.8-1-1-2z"/>';

/* ---------- voix : lecture à voix haute en français (synthèse vocale du téléphone) ---------- */
const gzVoiceOn = () => C().voice !== false;
function gzSay(text) {
  try {
    const ss = window.speechSynthesis; if (!ss || !text) return;
    ss.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'fr-FR'; u.rate = 0.95;
    const v = ss.getVoices().find(x => /^fr/i.test(x.lang)); if (v) u.voice = v;
    ss.speak(u);
  } catch (e) { /* pas de synthèse vocale sur cet appareil : l'écran suffit */ }
}
const sayBtn = (text, label = 'Écouter') => `<button class="v3-say" data-a="c_say" data-v="${esc(text)}" aria-label="${label} : ${esc(text)}">${ic('speaker')}<span>${label}</span></button>`;
/* annonce automatique quand le statut change (une seule fois par statut) */
const SAID = {};
function announce(m, text) {
  const k = m.id + ':' + m.status; if (SAID[k]) return; SAID[k] = 1;
  if (gzVoiceOn()) setTimeout(() => gzSay(text), 250);
}
function statusSpeech(m) {
  const p = m.partnerId && byId(S.partners, m.partnerId); const n = p ? p.first : 'Le pilote'; const person = SERVICES[m.service].person;
  const eta = ACTIVE.includes(m.status) ? etaMin(remainingKm(m)) : 0;
  return {
    open: 'Nous cherchons un pilote près de vous.',
    accepted: `${n} a accepté votre commande.`,
    to_pickup: person ? `${n} arrive vers vous. Environ ${eta} minutes.` : `${n} va chercher votre colis. Environ ${eta} minutes.`,
    at_pickup: person ? `${n} est arrivé. Allez à sa rencontre.` : `${n} est arrivé au point de collecte.`,
    picked: person ? 'La course a commencé. Bon trajet.' : 'Votre colis est récupéré.',
    delivering: person ? `En route vers votre destination. Environ ${eta} minutes.` : `Votre colis est en route. Environ ${eta} minutes.`,
    at_dest: person ? 'Vous êtes arrivé à destination.' : 'Le pilote est arrivé. Donnez-lui le code de réception.',
    done: person ? 'Vous êtes arrivé. Merci d’avoir choisi GOZEN.' : 'Colis livré. Merci d’avoir choisi GOZEN.',
    cancelled: 'La commande est annulée.',
  }[m.status] || '';
}

/* icône lune (tarif du soir) */
if (!ICONS.moon) ICONS.moon = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>';

/* ---------- lieux connus de Bamako (raccourcis) ---------- */
const LANDMARKS = [
  ['Grand Marché', 'centre'], ['ACI 2000', 'aci'], ['Route de Sénou', 'faladie'],
  ['Pont des Martyrs', 'badalabougou'], ['Kalaban Coura', 'kalaban'], ['Marché de Lafiabougou', 'lafiabougou'],
];
/* offres de trajet, de la moins chère à la plus confortable (prix fixe calculé par quote()) */
const RIDES = [['moto', 'std'], ['moto', 'confort'], ['auto', 'eco'], ['auto', 'premium'], ['auto', 'vip']];
const vehPhoto = (svc, v) => VEHICLES[v]?.photo || (svc === 'moto' || v === 'std' || v === 'confort' ? 'assets/rider.jpg' : '');
const vehIcon = v => v === 'tri' ? 'box' : ['eco', 'premium', 'vip'].includes(v) ? 'car' : 'moto';
const capOf = (svc, v) => VEHICLES[v]?.seats ? `${VEHICLES[v].seats} places` : SERVICES[svc]?.person ? '1 passager' : v === 'tri' ? 'Gros objets' : v === 'cargo' ? 'Coffre fermé' : 'Jusqu’à 20 kg';

/* ---------- mode clair par défaut (une fois, même pour les anciennes données) ; le sombre reste au choix dans Paramètres ---------- */
const RclientV2 = R.client;
R.client = function () {
  const u = C(); if (u.v4 !== 1) { u.v4 = 1; u.theme = 'light'; if (u.voice === undefined) u.voice = true; }
  return RclientV2();
};

/* ---------- 3 onglets : Accueil, Mes courses, Moi ---------- */
cTabbar = function (cur) {
  const on = cur === 'addresses' ? 'profile' : cur;
  const t = [['home', 'home', 'Accueil'], ['orders', 'list', 'Mes courses'], ['profile', 'user', 'Moi']];
  return `<nav class="tabbar gz-tabbar gz-tabbar2 v3-tabs" data-key="c-tabbar" aria-label="Navigation GOZEN Client">${t.map(([k, i, l]) => `<button data-a="c_go" data-s="${k}" ${on === k ? 'aria-current="page"' : ''}><span class="gz-tab-ic" aria-hidden="true">${ic(i)}</span><span class="gz-tab-l">${l}</span></button>`).join('')}</nav>`;
};
/* « Moi » : l'essentiel en une liste courte ; tout le reste est rangé dans Paramètres */
const v4row = (i, l, sub, a, attrs = '', val = '') => `<button class="v4-row" data-a="${a}" ${attrs}><span class="v4-row-ic" aria-hidden="true">${ic(i, 'sm')}</span><span class="grow"><b>${l}</b>${sub ? `<small>${sub}</small>` : ''}</span>${val}${ic('chev', 'sm')}</button>`;
cProfile = function () {
  const me = client(); const p = profOf(); const t = tierOf(me.points);
  if (C().psub === 'settings') {
    const grp = (title, rows) => `<h2 class="v4-gh">${title}</h2><div class="v4-group">${rows.join('')}</div>`;
    return statusBar() + `<main class="gz-view v4-prof" data-key="c-settings"><header class="v4-bar"><button class="v4-ib" data-a="c_psub" data-v="" aria-label="Retour">${ic('back')}</button><h1>Paramètres</h1><span class="v4-step"></span></header><div class="pad">
    ${grp('Affichage', [themeSeg('client'), voiceRow()])}
    ${grp('Compte', [v4row('user', 'Informations personnelles', 'Nom, téléphone, e-mail, langue', 'c_pOpen'), v4row('idcard', 'Vérification d’identité', p.idStatus === 'verified' ? 'Vérifiée' : 'À faire', 'c_sheet', 'data-t="pid"'), v4row('phone', 'Contacts d’urgence', '', 'c_sheet', 'data-t="pemerg"'), v4row('building', 'Compte entreprise', p.biz.on ? esc(p.biz.name) : 'Facultatif', 'c_sheet', 'data-t="pbiz"'), v4row('chart', 'Mes statistiques', '', 'c_sheet', 'data-t="pstats"')])}
    ${grp('Sécurité', [v4row('shield', 'Sécurité', 'Face ID, code PIN, appareils', 'c_sheet', 'data-t="psec"'), v4row('eye', 'Confidentialité et données', '', 'c_sheet', 'data-t="privacy"'), v4row('lock', 'Verrouiller l’application', '', 'lockApp', 'data-app="client"'), v4row('gear', 'Langue, notifications, sons', '', 'c_sheet', 'data-t="settings"')])}
    ${grp('Informations', [v4row('doc', 'Mentions légales', '', 'c_sheet', 'data-t="plegal"')])}
    ${simNote()}<div class="gz-end"></div></div></main>`;
  }
  return statusBar() + `<main class="gz-view v4-prof" data-key="c-prof"><div class="pad">
  <section class="v4-me"><button class="v4-me-av" data-a="c_sheet" data-t="pphoto" aria-label="Changer ma photo">${cAvatar(me, p, 'lg')}</button>
    <div class="grow"><h1>${esc(me.name)}</h1><span class="num">${esc(me.phone)}</span>${p.idStatus === 'verified' ? `<small class="ok">${ic('check', 'sm')}Compte vérifié</small>` : `<button class="v4-link" data-a="c_sheet" data-t="pid">Vérifier mon compte</button>`}</div></section>
  ${p.delAt ? `<div class="gz-pwarn" role="alert">${ic('alert', 'sm')}<span>Suppression du compte prévue le ${new Date(p.delAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}. <button class="gz-link" data-a="c_delCancel">Annuler</button></span></div>` : ''}
  <div class="v4-group">
    ${v4row('pin', 'Mes adresses', 'Maison, travail, favoris', 'c_go', 'data-s="addresses"')}
    ${v4row('clock', 'Historique', 'Tous mes trajets et paiements', 'c_hist')}
    ${v4row('receipt', 'Moyens de paiement', '', 'c_wallet', 'data-from="profile"')}
    ${v4row('gift', 'Fidélité', `${t.n} · <span class="num">${fmt(me.points)}</span> points`, 'c_go', 'data-s="loyalty"')}
    ${v4row('help', 'Aide', 'Questions et réclamations', 'c_sheet', 'data-t="support"')}
  </div>
  <div class="v4-group">${v4row('gear', 'Paramètres', 'Thème, compte, sécurité', 'c_psub', 'data-v="settings"')}</div>
  <button class="v4-out" data-a="c_logout">Se déconnecter</button>
  ${simNote()}${akenCredit()}<div class="gz-end"></div></div></main>`;
};
const voiceRow = () => `<button class="v4-row" role="switch" aria-checked="${gzVoiceOn()}" data-a="c_voice"><span class="v4-row-ic" aria-hidden="true">${ic('speaker', 'sm')}</span><span class="grow"><b>Lecture à voix haute</b><small>Le statut de la course est lu</small></span><span class="toggle" aria-hidden="true" aria-checked="${gzVoiceOn()}"></span></button>`;

/* ---------- accueil façon Heetch : la carte en plein écran, un seul panneau en bas ---------- */
const nearFleet = () => S.partners.filter(x => x.online && x.status === 'active' && x.pos).slice(0, 14).map(x => ({ id: x.id, x: x.pos.x, y: x.pos.y, color: '#E5202E' }));
cHome = function () {
  const me = client(); const n = unread('client:' + cid());
  const act = S.missions.find(m => m.clientId === cid() && (ACTIVE.includes(m.status) || m.status === 'open'));
  const first = esc(me.name.split(' ')[0]);
  const zone = ZONES[me.zone] || ZONES.aci;
  const live = act ? `<button class="v4-live" data-a="c_track" data-id="${act.id}"><i class="v4-dot ${act.status === 'open' ? 'warn' : 'ok'}" aria-hidden="true"></i><span class="grow"><b>${act.status === 'open' ? 'Recherche d’un pilote' : 'Course en cours'}</b><small>Vers ${esc(zoneName(act.to))}</small></span>${ic('chev', 'sm')}</button>` : '';
  const place = ([name, z]) => `<button class="v4-spot" data-a="c_land" data-z="${z}" aria-label="Aller à ${name}, ${esc(zoneName(z))}">${ic('pin', 'sm')}<span>${name}</span></button>`;
  return statusBar() + `<main class="gz-view v4-home" data-key="c-home">
  <div class="v4-map"><div class="mapbox">${mapSVG({ theme: cTheme(), fleet: nearFleet(), me: { x: zone.x + 6, y: zone.y + 4, label: 'Vous êtes ici (position simulée)' }, focus: [zone], aspect: 390 / 520, pxWidth: 390, pad: [70, 16, 290, 16], ctlTop: adFor('client') ? 124 : 70 })}</div></div>
  <header class="v4-float"><button class="v4-fab" data-a="c_go" data-s="profile" aria-label="Moi : mon profil">${cAvatar(me, profOf())}</button>${bell('c_go', n)}</header>
  <section class="v4-sheet" aria-label="Commander">
    <div class="v4-hello"><span>Bonjour ${first}</span><button class="v4-ib" data-a="c_say" data-v="${esc(`Bonjour ${me.name.split(' ')[0]}. Où voulez-vous aller ? Touchez la barre de recherche, ou le micro pour le dire.`)}" aria-label="Écouter l’aide">${ic('speaker', 'sm')}</button></div>
    ${live}
    <div class="v4-search"><button class="v4-search-b" data-a="c_quickRide">${ic('search')}<span>Où allez-vous ?</span></button><button class="v4-mic" data-a="c_mic" aria-label="Dire où je vais (micro)">${ic('mic', 'sm')}</button></div>
    <div class="v4-chips" role="group" aria-label="Services">
      <button class="v4-chip" data-a="c_quickRide">${ic('moto', 'sm')}<span>Course</span></button>
      <button class="v4-chip" data-a="c_start" data-svc="colis">${ic('box', 'sm')}<span>Colis</span></button>
      <button class="v4-chip" data-a="c_go" data-s="services">${ic('grid', 'sm')}<span>Plus</span></button>
    </div>
    <div class="v4-spots" role="group" aria-label="Lieux connus">${LANDMARKS.slice(0, 3).map(place).join('')}</div>
    ${simNote()}
  </section></main>`;
};

/* ---------- commande : moins d'étapes ---------- */
const flowOf = d => SERVICES[d.service].person ? [3, 5] : [3, 4, 5];
const STEP_TITLE = { 2: 'Point de départ', 3: 'Où allez-vous ?', 4: 'Pour le destinataire', 5: 'Choisissez votre course' };
const cOrderV2 = cOrder;
function v3Head(d) {
  return `<header class="v4-bar"><button class="v4-ib" data-a="c_back" aria-label="Retour">${ic('back')}</button><h1>${STEP_TITLE[d.step]}</h1><span class="v4-step"></span></header>`;
}
cOrder = function () {
  const d = C().draft; if (!d) return cHome();
  if (d.step !== 2 && !flowOf(d).includes(d.step)) d.step = flowOf(d).find(x => x > d.step) || 5;
  if (d.step === 2 || d.step === 3) return v4Pick(d);
  if (d.step === 5) return v3Vehicle(d);
  /* étape 4 (destinataire d'un colis) : écran existant */
  return cOrderV2().replace(/Étape \d sur 8 · [^<]*/, SERVICES[d.service].name).replace(/scaleX\([\d.]+\)/, 'scaleX(.66)');
};
/* départ / arrivée : deux champs, une recherche, une liste ; toucher un lieu suffit (pas de bouton Continuer) */
function v4Pick(d) {
  const st = d.step; const key = st === 2 ? 'from' : 'to'; const qk = st === 2 ? 'searchF' : 'search';
  const q = (C()[qk] || '').trim().toLowerCase(); const ref = st === 2 ? 'aci' : d.from;
  const served = Object.entries(ZONES).filter(([k]) => S.settings.served[k] && !(st === 3 && k === d.from));
  const sub = k => COMMUNES[k] || (ZONES[k].bank === 'N' ? 'Rive gauche' : 'Rive droite');
  const row = (k, icon, title, small) => `<button class="v4-place" data-a="c_pick" data-k="${key}" data-v="${k}"><span class="v4-place-ic" aria-hidden="true">${ic(icon, 'sm')}</span><span class="grow"><b>${title}</b><small>${small}</small></span>${k === ref ? '' : `<span class="v4-km num">${km(routeKm(ref, k))}</span>`}</button>`;
  const saved = addrList().filter(a => served.some(([k]) => k === a.z));
  const used = new Set(saved.map(a => a.z));
  const recent = [...new Set(S.missions.filter(m => m.clientId === cid()).sort((x, y) => y.createdAt - x.createdAt).map(m => st === 3 ? m.to : m.from))].filter(k => served.some(([z]) => z === k) && !used.has(k)).slice(0, 3);
  recent.forEach(k => used.add(k));
  const h = t => `<h2 class="v4-gh">${t}</h2>`;
  let list = '';
  if (q) {
    const res = served.filter(([k, z]) => z.name.toLowerCase().includes(q) || sub(k).toLowerCase().includes(q));
    list = res.length ? res.map(([k, z]) => row(k, 'pin', z.name, sub(k))).join('') : `<p class="v4-fine">Aucun quartier desservi ne correspond à « ${esc(C()[qk])} ».</p>`;
  } else {
    if (st === 2) list += row('aci', 'navi', 'Ma position', 'ACI 2000 · position simulée');
    if (saved.length) list += h('Enregistrés') + saved.map(a => row(a.z, a.i, esc(a.name), zoneName(a.z))).join('');
    if (recent.length) list += h('Récents') + recent.map(k => row(k, 'clock', zoneName(k), sub(k))).join('');
    list += h('Quartiers') + served.filter(([k]) => !used.has(k) && !(st === 2 && k === 'aci')).map(([k, z]) => row(k, 'pin', z.name, sub(k))).join('');
  }
  return statusBar() + v3Head(d) + `<main class="gz-view pad v4-order v4-pick" data-key="c-order-${st}">
  <div class="v4-fields"><span class="v4-fline" aria-hidden="true"><i class="a"></i><i class="b"></i></span><div class="grow">
    <button class="v4-field${st === 2 ? ' on' : ''}" data-a="c_pickEdit" data-s="2"><small>Départ</small><b>${d.from ? (d.from === 'aci' ? 'Ma position' : esc(zoneName(d.from))) : 'Choisir'}</b></button>
    <button class="v4-field${st === 3 ? ' on' : ''}" data-a="c_pickEdit" data-s="3"${d.from ? '' : ' disabled'}><small>Arrivée</small><b>${d.to ? esc(zoneName(d.to)) : 'Où allez-vous ?'}</b></button></div></div>
  <div class="v4-search sm">${ic('search')}<input class="v4-input" placeholder="${st === 2 ? 'Rechercher un point de départ' : 'Rechercher un quartier'}" aria-label="Rechercher un lieu" autocomplete="off" data-bind="ui.client.${qk}" data-live value="${esc(C()[qk] || '')}">${q ? `<button class="v4-ib" data-a="c_clrSearch" data-k="${qk}" aria-label="Effacer la recherche">${ic('x', 'sm')}</button>` : `<button class="v4-ib" data-a="c_mic" aria-label="Dire le lieu (micro)">${ic('mic', 'sm')}</button>`}</div>
  <div class="v4-places">${list}</div>${simNote()}<div class="gz-end s"></div></main>`;
}
const tripLine = d => `<div class="v4-trip"><span><i class="a" aria-hidden="true"></i>${esc(zoneName(d.from))}</span><span><i class="b" aria-hidden="true"></i>${esc(zoneName(d.to))}</span><b class="num">${km(routeKm(d.from, d.to))}</b></div>`;
/* choix de la course : carte du trajet, liste des véhicules, paiement et prix ; « Commander » directement */
const PAY_LIST = ['orange', 'moov', 'wave', 'cash', 'card'];
const PAY_SUB = { orange: 'GOZEN garde l’argent jusqu’à l’arrivée', moov: 'GOZEN garde l’argent jusqu’à l’arrivée', wave: 'GOZEN garde l’argent jusqu’à l’arrivée', cash: 'Vous payez le pilote à l’arrivée', card: 'GOZEN garde l’argent jusqu’à l’arrivée' };
const payLabel = k => k === 'cash' ? 'Espèces' : k === 'card' ? 'Carte bancaire' : PAYMENTS[k].name;
function v3Vehicle(d) {
  if (!PAYMENTS[d.pay] || d.pay === 'zen') d.pay = 'orange';
  const person = SERVICES[d.service].person;
  const list = person ? RIDES : vehiclesFor(d.service).map(v => [d.service, v]);
  const eta = etaMin(routeKm(d.from, d.to));
  const row = ([svc, v]) => {
    const on = d.service === svc && d.veh === v; const q = quote(svc, d.from, d.to, v, d.promo || ''); const ph = vehPhoto(svc, v);
    return `<button class="v4-veh${on ? ' on' : ''}" role="radio" aria-checked="${on}" data-a="c_ride" data-svc="${svc}" data-v="${v}">
      <span class="v4-veh-ph">${ph ? `<img src="${ph}" alt="" width="72" height="48" loading="lazy" decoding="async">` : ic(vehIcon(v))}</span>
      <span class="grow"><b>${VEHICLES[v].name}</b><small><span class="num">${eta + (svc === 'auto' ? 2 : 0)} min</span> · ${capOf(svc, v)}</small></span>
      <span class="v4-price num">${fmt(q.total)}<small> F</small></span></button>`;
  };
  const ok = VEHICLES[d.veh] && vehiclesFor(d.service).includes(d.veh);
  const sel = quote(d.service, d.from, d.to, d.veh, d.promo || '');
  const cash = d.pay === 'cash';
  return statusBar() + v3Head(d) + `<main class="gz-view pad gz-order v4-order" data-key="c-order-5">
  <div class="v4-ordmap mapbox">${mapSVG({ theme: cTheme(), mission: { from: d.from, to: d.to, status: 'open', id: 'preview' }, aspect: 390 / 170, pxWidth: 390, labels: false })}</div>${tripLine(d)}
  ${sel.night ? `<p class="v4-night">${ic('moon', 'sm')}<span><b>Tarif du soir : +${fmt(sel.night)} F</b> ${sel.nightRisk ? 'zone à risque la nuit' : 'de ' + nightCfg().from + ' h à ' + nightCfg().to + ' h'}, déjà compris dans le prix</span></p>` : ''}
  <div class="v4-list" role="radiogroup" aria-label="Véhicule">${list.map(row).join('')}</div>
  <p class="v4-fine">Prix fixe : il ne change pas pendant le trajet. ${cash ? 'Annulation gratuite tant qu’aucun pilote n’a accepté.' : `Paiement protégé : versé au pilote à la fin. Annulation gratuite avant acceptation (hors frais LigdiCash : ${fcfa(dcashFee(sel.total))}).`}</p>${simNote()}<div class="gz-end s"></div></main>
  <div class="cta-bar gz-cta v4-cta-bar">
    <button class="v4-payrow" data-a="c_sheet" data-t="v4pay">${payLogo(d.pay)}<span class="grow"><b>${payLabel(d.pay)}</b>${sel.disc ? `<small>Code ${esc(sel.promo)} : −${fcfa(sel.disc)}</small>` : '<small>Changer · code promo</small>'}</span>${ic('chev', 'sm')}</button>
    <button class="btn gz-btn v4-cta block" data-a="c_confirm" ${ok ? '' : 'disabled'}>Commander · ${fcfa(sel.total)}</button></div>`;
}
/* feuille de paiement : liste, code promo */
function v4PaySheet() {
  const d = C().draft; if (!d) return '';
  const row = k => `<button class="v4-pay${d.pay === k ? ' on' : ''}" role="radio" aria-checked="${d.pay === k}" data-a="c_payPick" data-v="${k}">${payLogo(k)}<span class="grow"><b>${payLabel(k)}</b><small>${PAY_SUB[k]}</small></span><span class="v4-radio" aria-hidden="true"></span></button>`;
  return sheetWrap(`<h2 class="v4-sh">Paiement</h2><div class="v4-list" role="radiogroup" aria-label="Moyen de paiement">${PAY_LIST.map(row).join('')}</div>
    <div class="v4-promo-in"><input class="v4-input" style="text-transform:uppercase" data-bind="ui.client.promoInput" value="${esc(C().promoInput || '')}" placeholder="Code promo" aria-label="Code promo"><button class="v4-chip" data-a="c_promo">Appliquer</button></div>
    ${fieldErr(d.err)}<p class="v4-fine">${d.pay === 'cash' ? 'Espèces : vous payez le pilote. Sa part GOZEN est déjà payée avec ses Zen.' : 'Mobile Money : vous payez maintenant, GOZEN garde l’argent et paie le pilote quand le QR est scanné à l’arrivée. Course annulée : vous êtes remboursé.'} Maquette : aucun paiement réel.</p>`, 'c_closeSheet');
}

/* ---------- suivi : bouton SOS discret sur la carte, statut lu à voix haute ---------- */
const cTrackV2 = cTrack;
cTrack = function () {
  const html = cTrackV2(); const m = byId(S.missions, C().active);
  if (!m || m.clientId !== cid()) return html;
  const speech = statusSpeech(m); announce(m, speech);
  if (m.status === 'open') return html.replace('<h1 class="gz-h1 c">Recherche d’un pilote</h1>', `<h1 class="gz-h1 c">Recherche d’un pilote</h1><div class="v3-c">${sayBtn(speech)}</div>`);
  if (!ACTIVE.includes(m.status)) return html;
  const p = byId(S.partners, m.partnerId);
  let out = html;
  if (m.service === 'auto' && VEHICLES[m.vehicle]) out = out.replace(`<small>${esc(p.vehicle.model || 'Moto')}</small>`, `<small>Voiture ${VEHICLES[m.vehicle].name}</small>`).replace(`<i>${ic('moto', 'sm')}</i>`, `<i>${ic('car', 'sm')}</i>`);
  return out.replace('<div class="gz-trk-map">', `<div class="gz-trk-map"><button class="v4-sos" data-a="c_sos" aria-label="SOS : urgence">${ic('sos', 'sm')}<span>SOS</span></button>`)
    .replace('<div class="gz-tk-arr">', `<button class="v4-ib v4-say-tk" data-a="c_say" data-v="${esc(speech)}" aria-label="Écouter le statut">${ic('speaker', 'sm')}</button><div class="gz-tk-arr">`);
};
const cDoneV2 = cDone;
cDone = function (m) { announce(m, statusSpeech(m)); return cDoneV2(m); };

/* ---------- feuilles : micro (simulé) et SOS ---------- */
const cSheetV2 = cSheet;
cSheet = function (t) {
  if (t.type === 'v4pay') return v4PaySheet();
  if (t.type === 'mic') return sheetWrap(`<div class="v3-mic-big" aria-hidden="true">${ic('mic', 'lg')}<i></i><i></i></div><h2 class="gz-h2 c">Je vous écoute…</h2><p class="gz-sub c">Dites le nom du lieu, par exemple « Grand Marché ».</p>
    <p class="gz-fine c">Maquette : la dictée est simulée, aucun micro n’est utilisé.</p><button class="btn gz-btn outline block" data-a="c_closeSheet">Annuler</button>`, 'c_closeSheet');
  if (t.type === 'sos') return sheetWrap(`${sheetHead('alert', 'Urgence')}<p class="gz-sub">Choisissez une action. Votre position est jointe automatiquement.</p>
    <button class="v3-sosbtn bad" data-a="c_sosCall" data-v="police">${ic('phone')}<span><b>Appeler la police</b><small>Numéro 17</small></span></button>
    <button class="v3-sosbtn" data-a="c_sosShare">${ic('share')}<span><b>Prévenir un proche</b><small>Envoie ma position et le trajet</small></span></button>
    <button class="v3-sosbtn" data-a="c_sosCall" data-v="gozen">${ic('help')}<span><b>Assistance GOZEN</b><small>24 h sur 24</small></span></button>
    <p class="gz-fine c">Maquette : aucun appel ni message réel n’est envoyé.</p><button class="btn gz-btn outline block" data-a="c_closeSheet">Fermer</button>`, 'c_closeSheet');
  return cSheetV2(t);
};

/* ---------- actions ---------- */
const startV2 = A.c_start; const goV2 = A.c_go;
Object.assign(A, {
  c_start: d => { startV2(d); const dr = C().draft; dr.veh = vehiclesFor(dr.service)[0]; commit(); },
  c_ride: d => { const dr = C().draft; if (!dr || !SERVICES[d.svc] || !vehiclesFor(d.svc).includes(d.v)) return; dr.service = d.svc; dr.veh = d.v; dr.err = ''; commit(); },
  c_land: d => { if (!ZONES[d.z]) return; A.c_start({ svc: 'moto' }); const dr = C().draft; if (dr.from === d.z) dr.from = 'centre'; dr.to = d.z; dr.step = 5; commit(); },
  c_mic: () => {
    C().sheet = { type: 'mic' }; commit();
    setTimeout(() => { if (C().sheet?.type !== 'mic') return; C().sheet = null; const dr = C().draft; if (C().screen === 'order' && dr && (dr.step === 2 || dr.step === 3)) A.c_pick({ k: dr.step === 2 ? 'from' : 'to', v: dr.step === 2 || dr.from !== 'centre' ? 'centre' : 'aci' }); else A.c_land({ z: 'centre' }); toast('client', 'Compris : « Grand Marché » (dictée simulée)'); if (gzVoiceOn()) gzSay('Grand Marché. Choisissez votre véhicule.'); }, 2200);
  },
  c_say: d => gzSay(d.v),
  c_go: d => { C().psub = ''; goV2(d); },
  c_pick: d => { const dr = C().draft; if (!dr || !ZONES[d.v] || !['from', 'to'].includes(d.k)) return; dr[d.k] = d.v; C().search = ''; C().searchF = '';
    if (d.k === 'from') { if (dr.to === d.v) dr.to = ''; dr.step = 3; } else dr.step = flowOf(dr)[1]; dr.err = ''; commit(); },
  c_payPick: d => { const dr = C().draft; if (!dr || !PAYMENTS[d.v]) return; dr.pay = d.v; C().sheet = null; commit(); },
  c_psub: d => { C().psub = d.v === 'settings' ? 'settings' : ''; commit(); },
  c_voice: () => { C().voice = !gzVoiceOn(); commit(); toast('client', C().voice ? 'Lecture à voix haute activée' : 'Lecture à voix haute désactivée'); if (C().voice) gzSay('Lecture à voix haute activée.'); },
  c_wa: () => toast('client', 'WhatsApp simulé : discussion ouverte avec le pilote (numéro masqué)', 'info'),
  c_sos: () => { C().sheet = { type: 'sos' }; commit(); },
  c_sosCall: d => { C().sheet = null; commit(); toast('client', d.v === 'police' ? 'Appel simulé vers la police (17)' : 'Appel simulé vers l’assistance GOZEN', 'bad'); },
  c_sosShare: () => { C().sheet = null; commit(); toast('client', 'Position et trajet envoyés à votre proche (simulé)', 'info'); },
  c_next: () => {
    const dr = C().draft; dr.err = '';
    if (dr.step === 4 && !SERVICES[dr.service].person && (!dr.recName.trim() || phone8(dr.recPhone).length < 8)) { dr.err = 'Indiquez le nom et le numéro à 8 chiffres du destinataire : le pilote l’appelle à l’arrivée.'; return commit(); }
    if (dr.step === 4 && dr.service === 'courses' && !dr.note.trim()) { dr.err = 'Ajoutez votre liste d’achats pour que le pilote sache quoi acheter.'; return commit(); }
    const f = flowOf(dr); dr.step = f[Math.min(f.length - 1, f.indexOf(dr.step) + 1)] || 8; C().search = ''; commit();
  },
  c_back: () => { const dr = C().draft; if (dr.step === 2) { dr.step = 3; return commit(); } const f = flowOf(dr); const i = f.indexOf(dr.step); if (i <= 0) C().screen = 'home'; else dr.step = f[i - 1]; dr.err = ''; commit(); },
  c_confirm: () => {
    const dr = C().draft; if (!PAYMENTS[dr.pay] || dr.pay === 'zen') dr.pay = 'orange';
    const total = quote(dr.service, dr.from, dr.to, dr.veh, dr.promo || '').total;
    const go = () => {
      const m = createOrder(dr); C().active = m.id; C().draft = null; C().sheet = null; C().screen = 'track'; C().trkOpen = false; commit();
      toast('client', m.cash ? 'Commande confirmée : vous paierez en espèces au pilote' : 'Paiement reçu : conservé par GOZEN jusqu’à la fin de la course');
    };
    if (dr.pay === 'cash') return go();
    requireBio('client', `Autoriser le paiement de ${fcfa(total)} par ${PAYMENTS[dr.pay].name}`, () => { C().sheet = { type: 'paying' }; commit(); setTimeout(go, 1600); });
  },
  c_cancel: d => { const m = byId(S.missions, d.id); if (!m || m.clientId !== cid()) return; cancelMission(m, 'client', 'Annulée par le client'); commit(); toast('client', m.cash ? 'Commande annulée : rien n’a été payé' : `Commande annulée : ${fcfa(m.refund || 0)} remboursés`); },
});
