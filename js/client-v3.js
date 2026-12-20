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

/* ---------- mode sombre par défaut (une fois, même pour les anciennes données) ---------- */
const RclientV2 = R.client;
R.client = function () {
  const u = C(); if (u.v3 !== 1) { u.v3 = 1; u.theme = 'dark'; if (u.voice === undefined) u.voice = true; }
  return RclientV2();
};

/* ---------- 3 onglets : Accueil, Mes courses, Moi ---------- */
cTabbar = function (cur) {
  const on = cur === 'addresses' ? 'profile' : cur;
  const t = [['home', 'home', 'Accueil'], ['orders', 'list', 'Mes courses'], ['profile', 'user', 'Moi']];
  return `<nav class="tabbar gz-tabbar gz-tabbar2 v3-tabs" data-key="c-tabbar" aria-label="Navigation GOZEN Client">${t.map(([k, i, l]) => `<button data-a="c_go" data-s="${k}" ${on === k ? 'aria-current="page"' : ''}><span class="gz-tab-ic" aria-hidden="true">${ic(i)}</span><span class="gz-tab-l">${l}</span></button>`).join('')}</nav>`;
};
/* « Mes adresses » passe dans Moi, puisqu'il n'a plus d'onglet */
const cProfileV2 = cProfile;
cProfile = function () {
  return cProfileV2().replace('<h1 class="gz-title">Profil</h1>', '<h1 class="gz-title">Moi</h1>')
    .replace('<h3 class="gz-h3 s">Mon compte</h3><div class="gz-list">', `<h3 class="gz-h3 s">Mon compte</h3><div class="gz-list">${cprow('pin', 'Mes adresses', 'Maison, travail, lieux favoris', 'c_go', 'data-s="addresses"')}${voiceRow()}`);
};
const voiceRow = () => `<button class="gz-row" role="switch" aria-checked="${gzVoiceOn()}" data-a="c_voice"><span class="gz-row-ic">${ic('speaker')}</span><span class="grow"><b>Lecture à voix haute</b><span>Le statut de la course est lu automatiquement</span></span><span class="toggle" aria-hidden="true" aria-checked="${gzVoiceOn()}"></span></button>`;

/* ---------- accueil : 3 grandes tuiles ---------- */
cHome = function () {
  const me = client(); const n = unread('client:' + cid());
  const act = S.missions.find(m => m.clientId === cid() && (ACTIVE.includes(m.status) || m.status === 'open'));
  const online = S.partners.filter(x => x.online && x.status === 'active').length;
  const rideFrom = fcfa(quote('moto', 'aci', 'hamdallaye').total);
  const first = esc(me.name.split(' ')[0]);
  const live = act ? `<button class="v3-live" data-a="c_track" data-id="${act.id}"><span class="v3-live-ic">${ic(SERVICES[act.service].icon)}</span><span class="grow"><small><i class="v3-dot ${act.status === 'open' ? 'warn' : 'ok'}" aria-hidden="true"></i>${act.status === 'open' ? 'Recherche d’un pilote' : 'Course en cours'}</small><b>Vers ${esc(zoneName(act.to))}</b></span><span class="v3-live-go">Voir ${ic('chev', 'sm')}</span></button>` : '';
  const tile = (a, attrs, icon, title, sub, cls) => `<button class="v3-tile ${cls}" data-a="${a}" ${attrs}><span class="v3-tile-ic" aria-hidden="true">${icon}</span><span class="v3-tile-t"><b>${title}</b><span>${sub}</span></span><span class="v3-tile-go" aria-hidden="true">${ic('chev')}</span></button>`;
  return statusBar() + `<main class="gz-view v3-home" data-key="c-home">
  <header class="v3-top"><img src="assets/logo.svg" alt="GOZEN" width="92" height="20"><span class="grow"></span>${bell('c_go', n)}<button class="gz-hav" data-a="c_go" data-s="profile" aria-label="Moi : mon profil">${cAvatar(me, profOf())}</button></header>
  <section class="v3-hello"><h1>Bonjour ${first}</h1>${sayBtn(`Bonjour ${me.name.split(' ')[0]}. Où voulez-vous aller ? Touchez Aller quelque part, Envoyer un colis, ou Mes courses.`)}</section>
  ${live}
  <div class="v3-search"><button class="v3-search-b" data-a="c_quickRide">${ic('search')}<span>Où allez-vous ?</span></button><button class="v3-mic" data-a="c_mic" aria-label="Dire où je vais (micro)">${ic('mic')}</button></div>
  <section class="v3-tiles" aria-label="Que voulez-vous faire ?">
    ${tile('c_quickRide', '', `${ic('moto')}${ic('car')}`, 'Aller quelque part', `Moto ou voiture · dès <span class="num">${rideFrom}</span>`, 'ride')}
    ${tile('c_start', 'data-svc="colis"', ic('box'), 'Envoyer un colis', 'Livré par moto, remis en main propre', 'parcel')}
    ${tile('c_go', 'data-s="orders"', ic('list'), 'Mes courses', 'Suivre, revoir, refaire', 'mine')}
  </section>
  <p class="v3-near"><i class="v3-dot ok" aria-hidden="true"></i><b class="num">${online}</b> pilotes en ligne autour de vous</p>
  <h2 class="v3-h2">Lieux connus</h2>
  <div class="v3-lands">${LANDMARKS.map(([name, z]) => `<button class="v3-land" data-a="c_land" data-z="${z}">${ic('pin', 'sm')}<span><b>${name}</b><small>${esc(zoneName(z))}</small></span></button>`).join('')}</div>
  <button class="v3-more" data-a="c_go" data-s="services">${ic('grid', 'sm')}<span>Autres services : documents, courses, express</span>${ic('chev', 'sm')}</button>
  <div class="v3-trust">${ic('shield', 'sm')}<span>Prix fixe affiché avant de valider. Payez par Mobile Money ou en espèces.</span></div>
  ${simNote()}<div class="gz-end"></div></main>`;
};

/* ---------- commande : moins d'étapes ---------- */
const flowOf = d => SERVICES[d.service].person ? [2, 3, 5, 7, 8] : [2, 3, 4, 5, 7, 8];
const STEP_TITLE = { 2: 'D’où partez-vous ?', 3: 'Où allez-vous ?', 4: 'Pour le destinataire', 5: 'Choisissez votre véhicule', 7: 'Comment payer ?', 8: 'Vérifiez et confirmez' };
const cOrderV2 = cOrder;
function v3Head(d) {
  const f = flowOf(d); const i = Math.max(0, f.indexOf(d.step)) + 1;
  return `<header class="gz-bar"><button class="gz-icbtn" data-a="c_back" aria-label="Étape précédente">${ic('back')}</button><div class="gz-bar-t col0"><small class="num">Étape ${i} sur ${f.length}</small><span>${STEP_TITLE[d.step]}</span></div><span class="gz-icbtn ghost"></span></header>
  <div class="gz-progress" aria-hidden="true"><i style="transform:scaleX(${i / f.length})"></i></div>`;
}
const v3Order = (d, body, cta, dis) => statusBar() + v3Head(d) + `<main class="gz-view pad gz-order v3-order" data-key="c-order-${d.step}">${body}<div class="gz-end s"></div></main><div class="cta-bar gz-cta"><button class="btn gz-btn v3-go block" data-a="${d.step === 8 ? 'c_confirm' : 'c_next'}" ${dis ? 'disabled' : ''}>${cta}</button></div>`;
cOrder = function () {
  const d = C().draft; if (!d) return cHome();
  if (!flowOf(d).includes(d.step)) d.step = flowOf(d).find(s => s > d.step) || 8;
  if (d.step === 5) return v3Vehicle(d);
  if (d.step === 7) return v3Pay(d);
  if (d.step === 8) return v3Confirm(d);
  /* étapes 2, 3 et 4 : écrans existants, avec le nouveau compteur d'étapes */
  const f = flowOf(d); const i = f.indexOf(d.step) + 1;
  return cOrderV2().replace(/Étape \d sur 8 · [^<]*/, `Étape ${i} sur ${f.length}`).replace(/scaleX\([\d.]+\)/, `scaleX(${i / f.length})`);
};
const tripLine = d => `<div class="v3-trip"><span><i class="a" aria-hidden="true"></i>${esc(zoneName(d.from))}</span><span aria-hidden="true">${ic('chev', 'sm')}</span><span><i class="b" aria-hidden="true"></i>${esc(zoneName(d.to))}</span><b class="num">${km(routeKm(d.from, d.to))}</b></div>`;
function v3Vehicle(d) {
  const person = SERVICES[d.service].person;
  const list = person ? RIDES : vehiclesFor(d.service).map(v => [d.service, v]);
  const eta = etaMin(routeKm(d.from, d.to));
  const card = ([svc, v]) => {
    const on = d.service === svc && d.veh === v; const q = quote(svc, d.from, d.to, v); const ph = vehPhoto(svc, v);
    return `<button class="v3-veh${on ? ' on' : ''}" role="radio" aria-checked="${on}" data-a="c_ride" data-svc="${svc}" data-v="${v}">
      <span class="v3-veh-ph">${ph ? `<img src="${ph}" alt="" width="140" height="88" loading="lazy" decoding="async">` : ic(vehIcon(v), 'lg')}</span>
      <span class="v3-veh-t"><b>${VEHICLES[v].name}</b><span class="v3-veh-cap">${ic(vehIcon(v) === 'box' ? 'box' : 'users', 'sm')}${capOf(svc, v)}</span><span class="v3-veh-eta">${ic('clock', 'sm')}<span class="num">${eta + (svc === 'auto' ? 2 : 0)} min</span></span></span>
      <span class="v3-veh-p"><b class="num">${fmt(q.total)}</b><small>FCFA</small></span><span class="v3-veh-ck" aria-hidden="true">${on ? ic('check', 'sm') : ''}</span></button>`;
  };
  const sel = quote(d.service, d.from, d.to, d.veh);
  const body = `<div class="mapbox v3-map">${mapSVG({ theme: cTheme(), mission: { from: d.from, to: d.to, status: 'open', id: 'preview' }, aspect: 350 / 120, pxWidth: 350 })}</div>${tripLine(d)}
  <div class="v3-vehs" role="radiogroup" aria-label="Véhicule">${list.map(card).join('')}</div>
  <p class="v3-fixed">${ic('tag', 'sm')}<span><b>Prix fixe.</b> Il ne change pas, même dans les embouteillages.</span></p>${simNote()}`;
  return v3Order(d, body, `Choisir ${VEHICLES[d.veh].name} · ${fcfa(sel.total)}`, !VEHICLES[d.veh] || !vehiclesFor(d.service).includes(d.veh));
}
const PAY_TILES = ['orange', 'moov', 'wave', 'cash'];
function v3Pay(d) {
  const q = quote(d.service, d.from, d.to, d.veh, d.promo || '');
  const tile = k => `<button class="v3-pay${d.pay === k ? ' on' : ''}" role="radio" aria-checked="${d.pay === k}" data-a="c_set" data-k="pay" data-v="${k}">${payLogo(k)}<b>${k === 'cash' ? 'Espèces' : PAYMENTS[k].name}</b><span class="v3-pay-ck" aria-hidden="true">${d.pay === k ? ic('check', 'sm') : ''}</span></button>`;
  const info = d.pay === 'cash'
    ? `<div class="v3-info ok">${ic('cash')}<span><b>Vous payez le pilote à l’arrivée.</b> Préparez <span class="num">${fcfa(q.total)}</span>, si possible en petite monnaie.</span></div>`
    : escrowBox(null, true) + `<p class="gz-fine c">Paiement par LigdiCash · Maquette : aucun paiement réel.</p>`;
  const body = `<div class="v3-total"><span>À payer</span><b class="num">${fmt(q.total)}</b><small>FCFA</small></div>
  <div class="v3-pays" role="radiogroup" aria-label="Moyen de paiement">${PAY_TILES.map(tile).join('')}</div>
  <button class="v3-payrow${d.pay === 'card' ? ' on' : ''}" role="radio" aria-checked="${d.pay === 'card'}" data-a="c_set" data-k="pay" data-v="card">${payLogo('card')}<span class="grow">Carte bancaire</span><span class="v3-pay-ck" aria-hidden="true">${d.pay === 'card' ? ic('check', 'sm') : ''}</span></button>
  ${info}`;
  return v3Order(d, body, 'Continuer', !PAYMENTS[d.pay]);
}
function v3Confirm(d) {
  const q = quote(d.service, d.from, d.to, d.veh, d.promo || ''); const svc = SERVICES[d.service]; const ph = vehPhoto(d.service, d.veh);
  const cash = d.pay === 'cash';
  const body = `<div class="v3-ticket">
    <div class="v3-ticket-h"><span class="v3-veh-ph sm">${ph ? `<img src="${ph}" alt="" width="96" height="60">` : ic(vehIcon(d.veh))}</span><span class="grow"><b>${svc.person ? VEHICLES[d.veh].name : svc.name}</b><span>${svc.person ? capOf(d.service, d.veh) : VEHICLES[d.veh].name}</span></span></div>
    <div class="gz-route"><div><i class="a"></i><span><small>Départ</small><b>${esc(zoneName(d.from))}</b></span></div><div><i class="b"></i><span><small>Arrivée</small><b>${esc(zoneName(d.to))}</b></span></div></div>
    <div class="v3-ticket-p"><span>Prix fixe · <span class="num">${km(q.km)}</span></span><b class="num">${fmt(q.total)}<small>FCFA</small></b></div>
    ${q.disc ? `<div class="kv"><span>Code ${esc(q.promo)}</span><b class="ok num">−${fcfa(q.disc)}</b></div>` : ''}
    <div class="kv"><span>Paiement</span><b class="gz-kvpay">${payLogo(d.pay)}${payName(d.pay)}</b></div>
    ${!svc.person && d.recName ? `<div class="kv"><span>Destinataire</span><b>${esc(d.recName)}</b></div>` : ''}</div>
  <details class="v3-promo"${C().promoInput || d.err ? ' open' : ''}><summary>${ic('tag', 'sm')}J’ai un code promo</summary><div class="gz-inline"><input id="promo" class="input" style="text-transform:uppercase" data-bind="ui.client.promoInput" value="${esc(C().promoInput)}" placeholder="Ex. BIENVENUE" aria-label="Code promo"><button class="btn gz-btn dark sm" data-a="c_promo">Appliquer</button></div></details>
  ${fieldErr(d.err)}
  ${sayBtn(`${svc.person ? VEHICLES[d.veh].name : svc.name}, de ${zoneName(d.from)} à ${zoneName(d.to)}. Prix fixe : ${fmt(q.total)} francs CFA. Paiement : ${payName(d.pay)}.`, 'Écouter le résumé')}
  <p class="gz-fine">${cash ? 'Vous payez en espèces au pilote, à l’arrivée. Annulation gratuite tant qu’aucun pilote n’a accepté.' : `Annulation sans frais GOZEN tant qu’aucun pilote n’a accepté. Seuls les frais LigdiCash (${fcfa(dcashFee(q.total))}) ne sont pas remboursés.`}</p>${simNote()}`;
  return v3Order(d, body, cash ? `Confirmer la course · ${fcfa(q.total)}` : `Payer ${fcfa(q.total)}`, false);
}

/* ---------- suivi : SOS visible, gros boutons Appeler et WhatsApp, statut lu à voix haute ---------- */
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
  const big = `<div class="v3-trk-acts" role="group" aria-label="Contacter ${esc(p.first)}">
    <button class="v3-act ok" data-a="c_call" aria-label="Appeler ${esc(p.first)} (numéro masqué)">${ic('phone')}<span>Appeler</span></button>
    <button class="v3-act wa" data-a="c_wa" aria-label="Écrire à ${esc(p.first)} sur WhatsApp">${ic('wa')}<span>WhatsApp</span></button>
    <button class="v3-act" data-a="c_say" data-v="${esc(speech)}" aria-label="Écouter le statut">${ic('speaker')}<span>Écouter</span></button></div>`;
  return out.replace('<div class="gz-trk-map">', `<div class="gz-trk-map"><button class="v3-sos" data-a="c_sos" aria-label="SOS : urgence">${ic('sos')}<span>SOS</span></button>`)
    .replace('<div class="gz-dsheet-in" data-key="c-track-in">', `<div class="gz-dsheet-in" data-key="c-track-in">${big}`);
};
const cDoneV2 = cDone;
cDone = function (m) { announce(m, statusSpeech(m)); return cDoneV2(m); };

/* ---------- feuilles : micro (simulé) et SOS ---------- */
const cSheetV2 = cSheet;
cSheet = function (t) {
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
const startV2 = A.c_start;
Object.assign(A, {
  c_start: d => { startV2(d); const dr = C().draft; dr.veh = vehiclesFor(dr.service)[0]; commit(); },
  c_ride: d => { const dr = C().draft; if (!dr || !SERVICES[d.svc] || !vehiclesFor(d.svc).includes(d.v)) return; dr.service = d.svc; dr.veh = d.v; dr.err = ''; commit(); },
  c_land: d => { if (!ZONES[d.z]) return; A.c_start({ svc: 'moto' }); const dr = C().draft; if (dr.from === d.z) dr.from = 'centre'; dr.to = d.z; dr.step = 5; commit(); },
  c_mic: () => {
    C().sheet = { type: 'mic' }; commit();
    setTimeout(() => { if (C().sheet?.type !== 'mic') return; C().sheet = null; A.c_land({ z: 'centre' }); toast('client', 'Compris : « Grand Marché » (dictée simulée)'); if (gzVoiceOn()) gzSay('Grand Marché. Choisissez votre véhicule.'); }, 2200);
  },
  c_say: d => gzSay(d.v),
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
  c_back: () => { const dr = C().draft; const f = flowOf(dr); const i = f.indexOf(dr.step); if (i <= 0) C().screen = 'home'; else dr.step = f[i - 1]; dr.err = ''; commit(); },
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
