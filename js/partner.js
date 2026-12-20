/* GOZEN Pilote — application des Pilotes GOZEN (terrain). Thème clair, en-tête rouge GOZEN. */
'use strict';

const PU = () => S.ui.partner;
const pTheme = () => { const u = PU(); if (u.theme !== 'dark') u.theme = 'light'; return u.theme; };
const me = () => byId(S.partners, PU().current);
const pKey = () => 'partner:' + PU().current;
const EXEC = ['accepted', 'to_pickup', 'at_pickup', 'picked', 'delivering', 'at_dest', 'done'];
const EXEC_LABELS = ['Mission acceptée', 'Navigation vers la collecte', 'Arrivée à la collecte', 'Collecte confirmée', 'Livraison en cours', 'Arrivée à destination', 'Mission terminée'];
const P_TABS = ['home', 'missions', 'wallet', 'earnings', 'profile'];
const P_DEPTH = { welcome: 0, lang: 1, login: 2, otp: 3, unlock: 4, id: 4, veh: 5, docs: 6, agency: 7, terms: 8, pin: 9, bio: 10, review: 1, home: 0, missions: 0, wallet: 0, earnings: 0, profile: 0, availability: 1, notifs: 1, dossier: 1, vehicles: 1, progress: 1, pinfo: 1, ppay: 1, pperf: 1, ptrain: 1, psec: 1, ppriv: 1, phelp: 1, exec: 2 };

R.partner = function () {
  const u = PU();
  const wrap = (h, dir = 'fade') => `<div class="gzapp gz-partner" data-theme="${pTheme()}" data-nav="${dir}">${h}</div>`;
  if (splashOn('partner')) return wrap(splashHTML('partner'));
  if (u.authed && !me()) { u.authed = false; u.locked = false; u.sheet = null; u.screen = 'login'; } /* session sans compte : retour propre à la connexion */
  if (!u.authed) {
    if (PA_BOOT && u.screen === 'login' && !u.auth?.intent) u.screen = 'welcome'; PA_BOOT = false;
    let scr = paCur(); if (!PA_SCR.includes(scr)) scr = u.screen = 'welcome';
    const dir = navDir('partner', scr, P_DEPTH, P_TABS);
    const view = { welcome: pWelcome, lang: pLang, login: pLogin, otp: pOtp, unlock: () => pUnlock(false), id: pIdStep, veh: pVehStep, docs: pDocsStep, agency: pAgencyStep, terms: pTermsStep, pin: pPinStep, bio: pBioStep }[scr];
    return wrap(view() + (u.sheet ? pSheet(u.sheet) : ''), dir);
  }
  if (u.locked) return wrap(pUnlock(true) + (u.sheet ? pSheet(u.sheet) : ''));
  const scr = u.screen;
  const dir = navDir('partner', scr, P_DEPTH, P_TABS);
  const body = ({ home: pHome, missions: pMissions, exec: pExec, wallet: pWallet, earnings: pEarnings, progress: pProgress, vehicles: pVehicles, dossier: pDossier, profile: pProfile, pinfo: pInfo, ppay: pPay, pperf: pPerf, ptrain: pTrain, psec: pSec, ppriv: pPriv, phelp: pHelp, availability: pAvail, review: pReview, notifs: () => { const h = notifScreen('partner', 'p_go', 'home'); return h.includes('simnote') ? h : h.replace(/(<div class="gz-end[^"]*"><\/div>)(?![\s\S]*gz-end)/, simNote() + '$1'); } }[scr] || pHome)();
  const tabs = P_TABS.includes(scr) ? pTabbar(scr) : '';
  return wrap(body + tabs + (u.sheet ? pSheet(u.sheet) : ''), dir);
};
function pTabbar(cur) {
  const act = activeOf(me().id);
  const t = [['home', 'home', 'Accueil'], ['missions', 'list', 'Missions'], ['wallet', 'bolt', 'Zen'], ['earnings', 'chart', 'Revenus'], ['profile', 'user', 'Profil']];
  return `<nav class="tabbar gz-tabbar pv-tabs" data-key="p-tabbar" aria-label="Navigation GOZEN Pilote">${t.map(([k, i, l]) => `<button data-a="p_go" data-s="${k}" ${cur === k ? 'aria-current="page"' : ''} ${k === 'home' && act ? 'aria-label="Accueil, une mission en cours"' : ''}><span class="pv-tab-ic">${ic(i)}${k === 'home' && act ? '<i class="pv-tabdot" aria-hidden="true"></i>' : ''}</span><span class="pv-tab-l">${l}</span></button>`).join('')}</nav>`;
}
/* ---------- finition : héros d'écran, anneau, graphique, états vides illustrés ---------- */
const pHero = (art, kicker, title, sub = '', side = '', tone = '') => { const chip = side.includes('pv-chip');
  return `<section class="pv-shero ${tone}"><span class="pv-shero-art" aria-hidden="true">${art}</span><div class="pv-shero-t"><small>${kicker}</small><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}${chip ? `<span class="pv-shero-c">${side}</span>` : ''}</div>${chip ? '' : side}</section>`; };
const pRing = (f, t, sz = 64) => { const c = sz / 2, r = c - 5, L = 2 * Math.PI * r; return `<span class="pv-ring" style="width:${sz}px;height:${sz}px"><svg viewBox="0 0 ${sz} ${sz}" aria-hidden="true"><circle cx="${c}" cy="${c}" r="${r}" class="t"/><circle cx="${c}" cy="${c}" r="${r}" class="f" stroke-dasharray="${(L * Math.max(0, Math.min(1, f))).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 ${c} ${c})"/></svg><b class="num">${t}</b></span>`; };
/* barres d'une seule série : barre du jour pleine, autres atténuées, moyenne en pointillé, info-bulle par barre */
function pChart(vals, lbls, o = {}) {
  const w = 330, h = o.h || 176, pt = 28, pb = 24, n = vals.length, top = Math.max(...vals, 1), max = top * 1.12;
  const gap = w / n, bw = Math.min(24, gap * (n > 10 ? .6 : .5)), ih = h - pt - pb, hi = o.hi ?? n - 1;
  const tot = vals.reduce((a, b) => a + b, 0), avg = tot / n, best = vals.indexOf(top), ya = pt + ih * (1 - avg / max);
  let s = `<svg class="pv-chart" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(o.label || 'Revenus nets')} : total ${fmt(tot)} FCFA, meilleur ${esc(lbls[best])} avec ${fmt(top)} FCFA">`;
  if (avg) s += `<line class="avg" x1="0" x2="${w}" y1="${ya.toFixed(1)}" y2="${ya.toFixed(1)}"/>`;
  vals.forEach((v, i) => { const bh = v ? Math.max(6, ih * v / max) : 3, x = i * gap + (gap - bw) / 2, y = h - pb - bh;
    s += `<g class="${i === hi ? 'hi' : ''}"><rect class="hit" x="${(i * gap).toFixed(1)}" y="${pt}" width="${gap.toFixed(1)}" height="${ih}"/><rect class="bx" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="${Math.min(5, bw / 2)}"/><title>${esc(lbls[i])} : ${fmt(v)} FCFA</title>`;
    if (i === hi && v) s += `<text class="val" x="${(x + bw / 2).toFixed(1)}" y="${(y - 7).toFixed(1)}" text-anchor="${i === n - 1 ? 'end' : 'middle'}" dx="${i === n - 1 ? bw / 2 : 0}">${fmt(v)}</text>`;
    if (n <= 8 || i % 5 === 0 || i === n - 1) s += `<text class="lb" x="${(x + bw / 2).toFixed(1)}" y="${h - 6}" text-anchor="middle">${esc(lbls[i])}</text>`;
    s += '</g>'; });
  return s + `<line class="base" x1="0" x2="${w}" y1="${h - pb}" y2="${h - pb}"/></svg>`;
}
/* état vide illustré : décor de route et pastille, l'icône au centre */
const pEmpty = (icon, title, text, cta = '') => `<div class="pv-empty"><svg class="pv-empty-art" viewBox="0 0 220 120" aria-hidden="true"><ellipse class="e1" cx="110" cy="64" rx="96" ry="46"/><path class="road" d="M18 104 C70 84 150 92 202 70"/><circle class="e2" cx="38" cy="34" r="6"/><circle class="e2" cx="186" cy="28" r="4"/><circle class="e3" cx="172" cy="96" r="5"/><rect class="tile" x="80" y="26" width="60" height="60" rx="20"/></svg><span class="pv-empty-ic" aria-hidden="true">${ic(icon)}</span><h3>${title}</h3><p>${text}</p>${cta}</div>`;
/* point de départ et d'arrivée d'une mission, reliés */
const pRoute = (a, as, b, bs) => `<span class="pv-route"><span class="pv-route-p a"><i></i><span><b>${a}</b><small>${as}</small></span></span><span class="pv-route-p b"><i></i><span><b>${b}</b><small>${bs}</small></span></span></span>`;
const pBack = (t, s = 'home', extra = '') => backHead(t, 'p_go', s, extra);
const pZenPer = () => { const o = S.missions.filter(m => m.status === 'open'); return Math.max(1, Math.round(o.reduce((s, m) => s + m.zenCost, 0) / (o.length || 1))) || 7; };
const zenCard = p => { const z = zenAvail(p); const n = Math.floor(z / pZenPer()); const low = z < 10;
  return `<section class="pv-zhero"><div class="pv-zhero-top"><span class="pv-zhero-ic" aria-hidden="true">${ic('bolt')}</span><span>Solde Zen</span><img src="assets/logo-mark-white.svg" alt="" width="30" height="22"></div>
  <div class="pv-zhero-amt"><b class="num">${fmt(z)}</b><span>Zen disponibles</span></div>
  <div class="pv-zhero-g" role="progressbar" aria-label="Solde Zen" aria-valuemin="0" aria-valuemax="200" aria-valuenow="${Math.min(200, z)}"><i style="transform:scaleX(${Math.min(1, z / 200)})"></i></div>
  <dl class="pv-zhero-kv"><div><dt>Missions possibles</dt><dd class="num">≈ ${n}</dd></div><div><dt>Réservés</dt><dd class="num">${fmt(p.reserved || 0)}</dd></div><div><dt>Valeur</dt><dd class="num">${fmt(z * S.settings.zenValue)} FCFA</dd></div></dl>
  ${low ? `<p class="pv-zhero-low">${ic('alert', 'sm')}Solde bas : rechargez avant d’accepter une mission.</p>` : ''}</section>`; };

/* ---------- connexion et inscription du Pilote ----------
   Nouveau pilote : langue, numéro, code SMS, identité, véhicule, documents, agence et rendez-vous, charte, code PIN, biométrie, puis dossier en attente.
   Pilote inscrit : numéro, code SMS, puis code PIN ou biométrie. Tout est simulé : aucun SMS, appareil photo ni biométrie réels. */
const PA_NEW = ['lang', 'login', 'otp', 'id', 'veh', 'docs', 'agency', 'terms', 'pin', 'bio'];
const PA_OLD = ['login', 'otp', 'unlock'];
const PA_SCR = ['welcome', 'unlock', ...PA_NEW];
const PA_NAME = { lang: 'Langue', login: 'Numéro', otp: 'Code SMS', id: 'Identité', veh: 'Véhicule', docs: 'Documents', agency: 'Rendez-vous', terms: 'Charte', pin: 'Code PIN', bio: 'Biométrie', unlock: 'Connexion' };
const PA_BACK = { lang: 'welcome', otp: 'login', unlock: 'login', id: 'login', veh: 'id', docs: 'veh', agency: 'docs', terms: 'agency', pin: 'terms', bio: 'pin' };
const PA_DOCS = [['cni', 'Pièce d’identité', 'Carte d’identité ou passeport, recto'], ['permis', 'Permis de conduire', 'Catégorie A, en cours de validité'], ['carte_grise', 'Carte grise', 'Celle de la moto que vous utiliserez'], ['assurance', 'Assurance', 'Attestation en cours de validité']];
const PA_BRANDS = ['Jakarta', 'Haojue', 'Sanili', 'Yamaha', 'Honda', 'TVS', 'Bajaj', 'Autre marque'];
const PA_SLOTS = ['08:30', '10:00', '11:30', '14:30', '16:00'];
const PA_WAIT = 60, PA_LOCK = 60;
const pa = () => { const u = PU(); u.auth = u.auth || { phone: '', otp: '' }; return u.auth; };
const paCur = () => { const u = PU(); return u.screen === 'ob' ? PA_NEW[Math.min(9, Math.max(1, u.ob?.step || 1)) - 1] : u.screen; };
const paLeft = ts => Math.max(0, Math.ceil(((ts || 0) - Date.now()) / 1000));
const paMmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const paFmt = d => String(d || '').replace(/(\d{2})(?=\d)/g, '$1 ');
const paIOS = () => (S.ui.os || 'ios') !== 'android';
const paBioName = () => paIOS() ? 'Face ID' : 'l’empreinte';
const paDay = ts => new Date(ts).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const PA_FACE = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 16a4 4 0 0 0 5 0"/></svg>';
const PA_SOCIAL = {
  Apple: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.2 1-4 2.5-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.1-1.2 2.9-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.4-1-2.4-4zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z"/></svg>',
  Google: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9c-.3 1.4-1 2.5-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8C3.9 20.6 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.8 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V7H2.1C1.4 8.5 1 10.2 1 12s.4 3.5 1.1 5l3.7-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.5 2.1 15 1 12 1 7.7 1 3.9 3.4 2.1 7l3.7 2.8c.9-2.6 3.3-4.4 6.2-4.4z"/></svg>',
};
/* opérateur d'après le préfixe (indicatif, simulé) */
function paOp(v) {
  const d = phone8(v); if (d.length < 2) return null; const p = +d.slice(0, 2);
  if (d[0] === '2' || d[0] === '4') return { k: 'fixe', n: 'Ligne fixe', bad: 'Ce numéro est une ligne fixe : il ne reçoit pas de SMS. Saisissez un numéro de mobile.' };
  if ((p >= 70 && p <= 79) || (p >= 82 && p <= 84) || (p >= 90 && p <= 95)) return { k: 'orange', n: 'Orange Mali' };
  if ((p >= 60 && p <= 69) || (p >= 96 && p <= 99)) return { k: 'moov', n: 'Moov Africa Malitel' };
  if (p === 89 || (p >= 50 && p <= 54)) return { k: 'telecel', n: 'Telecel Mali' };
  return { k: '', n: 'Opérateur inconnu', bad: 'Ce numéro ne correspond à aucun opérateur mobile du Mali. Vérifiez les deux premiers chiffres.' };
}
const paErr = (id, e) => e ? `<div class="err" id="${id}" role="alert">${ic('alert', 'sm')}<span>${esc(e)}</span></div>` : '';
function paStep(scr) { const fl = pa().intent === 'login' ? PA_OLD : PA_NEW; const i = fl.indexOf(scr); return i < 0 ? null : { i: i + 1, n: fl.length, name: PA_NAME[scr] }; }
const paProg = (scr, light) => { const st = paStep(scr); if (!st) return '<span></span>'; return `<div class="pv-prog ${light ? 'light' : ''}"><small aria-hidden="true">Étape ${st.i} sur ${st.n} · ${st.name}</small><span class="pv-prog-bar" role="progressbar" aria-label="Étape ${st.i} sur ${st.n} : ${st.name}" aria-valuemin="1" aria-valuemax="${st.n}" aria-valuenow="${st.i}"><i style="transform:scaleX(${st.i / st.n})"></i></span></div>`; };
function paShell(scr, inner, cta = '', o = {}) {
  const back = o.noBack ? '<span class="gz-icbtn ghost"></span>' : `<button class="gz-icbtn" data-a="p_auGo" data-s="${o.back || PA_BACK[scr] || 'welcome'}" aria-label="Retour">${ic('back')}</button>`;
  return statusBar() + `<main class="gz-view pv-au" data-key="p-au-${scr}"><header class="pv-au-top">${back}${paProg(scr)}<span class="pv-au-lang" aria-label="Langue : français">FR</span></header>
  <div class="pv-au-in">${inner}</div>${o.foot ?? simNote()}<div class="gz-end s"></div></main>${cta ? `<div class="cta-bar gz-cta">${cta}</div>` : ''}`;
}
const paFld = (id, sect, k, label, extra = '', hint = '') => { const a = pa(); const e = (a.errs || {})[k]; const v = (a[sect] || {})[k] ?? '';
  return `<div class="field"><label for="${id}">${label}</label><input id="${id}" class="input ${e ? 'is-bad' : ''}" data-bind="ui.partner.auth.${sect}.${k}" value="${esc(v)}" ${extra} ${e ? `aria-invalid="true" aria-describedby="${id}-e"` : hint ? `aria-describedby="${id}-h"` : ''}>${hint && !e ? `<p class="pv-fhint" id="${id}-h">${hint}</p>` : ''}${paErr(id + '-e', e)}</div>`; };
const paDots = (v, bad) => `<div class="pv-dots4 ${bad ? 'bad' : ''}" role="img" aria-label="${v.length} chiffre${v.length > 1 ? 's' : ''} saisi${v.length > 1 ? 's' : ''} sur 4">${[0, 1, 2, 3].map(i => `<i class="${i < v.length ? 'on' : ''}"></i>`).join('')}</div>`;
const paPad = bioKey => { const k = n => `<button class="pv-key" data-a="p_key" data-v="${n}" aria-label="${n}"><b>${n}</b></button>`;
  return `<div class="pv-pad" role="group" aria-label="Pavé numérique">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k).join('')}${bioKey ? `<button class="pv-key fn" data-a="p_unlockBio" aria-label="Utiliser ${paBioName()}">${paIOS() ? PA_FACE : FP_SVG}</button>` : '<span class="pv-key ghost" aria-hidden="true"></span>'}${k(0)}<button class="pv-key fn" data-a="p_key" data-v="del" aria-label="Effacer le dernier chiffre">${ic('back')}</button></div>`; };
const paDocArt = k => `<span class="pv-docart ${k}" aria-hidden="true"><b></b><i></i><i></i><i></i><em></em></span>`;
/* jours ouvrés à venir et créneaux (certains complets, de façon déterministe) */
function paDays() { const out = []; const d = new Date(now()); d.setHours(0, 0, 0, 0); while (out.length < 5) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) out.push(d.getTime()); } return out; }
const paFull = (ag, di, si) => (String(ag).charCodeAt(3) + di * 3 + si * 7) % 5 === 0;
const paSlotTs = (day, s) => day + (+s.slice(0, 2)) * 3600000 + (+s.slice(3)) * 60000;
function paSlots(ag, selTs, dayIdx, act) {
  const days = paDays(); const di = Math.min(dayIdx || 0, days.length - 1);
  return `<div class="pv-days" role="group" aria-label="Jour du rendez-vous">${days.map((d, i) => { const dt = new Date(d); return `<button class="pv-day" data-a="p_apDay" data-v="${i}" aria-pressed="${i === di}"><small>${dt.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</small><b class="num">${dt.getDate()}</b><small>${dt.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</small></button>`; }).join('')}</div>
  <div class="pv-slots" role="radiogroup" aria-label="Heure du rendez-vous, ${paDay(days[di])}">${PA_SLOTS.map((s, si) => { const ts = paSlotTs(days[di], s); const full = paFull(ag, di, si); return `<button class="pv-slot" role="radio" aria-checked="${selTs === ts}" ${full ? 'disabled aria-disabled="true"' : `data-a="${act}" data-v="${ts}"`}><b class="num">${s.replace(':', ' h ')}</b><small>${full ? 'Complet' : 'Libre'}</small></button>`; }).join('')}</div>`;
}

function pWelcome() {
  const slides = [
    ['Gagnez votre vie avec votre moto', 'Livraisons, courses et moto-taxi autour de vous. Vous choisissez vos horaires et vos quartiers.', `<div class="pv-art rider"><img src="assets/rider-crop.jpg" alt="Pilote GOZEN sur sa moto" width="206" height="452"></div>`],
    ['Chaque mission est payée', 'Le client paie avant le départ. GOZEN garde l’argent et vous le verse à la fin de la mission.', `<ol class="pv-art flow" aria-label="Parcours de l’argent">${[['user', 'Le client paie', 'via LigdiCash'], ['shield', 'GOZEN garde', 'l’argent'], ['cash', 'Vous êtes payé', 'mission terminée']].map(([i, t, s]) => `<li><span>${ic(i)}</span><b>${t}</b><small>${s}</small></li>`).join('')}</ol>`],
    ['Vérifié en agence, respecté partout', 'Votre dossier est contrôlé dans une agence GOZEN. Les clients savent qui vient les chercher.', `<div class="pv-art badge"><span class="pv-art-ic">${ic('building', 'lg')}</span><ul>${['Pièce d’identité', 'Permis de conduire', 'Carte grise et assurance'].map(t => `<li>${ic('check', 'sm')}${t}</li>`).join('')}</ul></div>`],
  ];
  return statusBar('red') + `<main class="gz-view pv-wel" data-key="p-welcome">
  <div class="pv-wel-top"><div class="gz-brand light"><img src="assets/logo-white.svg" alt="GOZEN" width="104" height="23"><span>Pilote</span></div><button class="pv-skip" data-a="p_auStart" data-v="login">J’ai un compte</button></div>
  <div class="pv-wel-car"><div class="gz-carousel pv-car" aria-roledescription="carrousel" aria-label="Présentation de GOZEN Pilote, faites glisser pour voir la suite">${slides.map(([t, s, art], i) => `<section class="pv-slide" aria-roledescription="diapositive" aria-label="${i + 1} sur 3">${art}<h1>${t}</h1><p>${s}</p></section>`).join('')}</div>
  <div class="gz-dots pv-wdots" role="group" aria-label="Choisir une diapositive">${slides.map((_, i) => `<button class="${i ? '' : 'on'}" data-a="p_slide" data-i="${i}" aria-label="Diapositive ${i + 1} sur 3"></button>`).join('')}</div></div>
  <div class="pv-wel-cta"><button class="btn gz-btn pv-white block" data-a="p_auStart" data-v="new">Devenir Pilote GOZEN</button><button class="btn gz-btn pv-ghost block" data-a="p_auStart" data-v="login">Se connecter</button><p class="simnote light">Maquette · données simulées</p></div></main>`;
}
function pLang() {
  const cur = pa().lang || 'fr';
  const opt = (k, t, s, soon) => `<button class="gz-opt pv-lang" role="radio" aria-checked="${cur === k && !soon}" ${soon ? `aria-disabled="true" data-a="p_soon"` : `data-a="p_auSet" data-k="lang" data-v="${k}"`}><span class="pv-lang-ic" aria-hidden="true">${({ fr: 'Fr', bm: 'Bm', en: 'En' })[k]}</span><span class="grow"><b>${t}</b><span>${s}</span></span>${soon ? '<span class="gz-tag">Bientôt</span>' : '<span class="radio" aria-hidden="true"></span>'}</button>`;
  return paShell('lang', `<div class="pv-mark">${ic('chat', 'lg')}</div><h1 class="gz-h1">Choisissez votre langue</h1><p class="gz-sub">Vous pourrez la changer plus tard dans Profil, Informations personnelles.</p>
  <div class="pv-list" role="radiogroup" aria-label="Langue de l’application">${opt('fr', 'Français', 'Langue de l’application', false)}${opt('bm', 'Bamanankan', 'Traduction en préparation', true)}${opt('en', 'English', 'Translation in progress', true)}</div>`,
  `<button class="btn gz-btn red block" data-a="p_auNext">Continuer</button>`);
}
function pLogin() {
  const a = pa(); const d = phone8(a.phone); const op = d.length >= 2 ? paOp(d) : null; const nw = a.intent === 'new';
  const err = a.err || (op && op.bad ? op.bad : '');
  const soc = (paIOS() ? ['Apple', 'Google'] : ['Google', 'Apple']).map(p => `<button class="btn gz-btn outline block pv-soc ${p.toLowerCase()}" data-a="p_social" data-v="${p}">${PA_SOCIAL[p]}Continuer avec ${p}</button>`).join('');
  return statusBar('red') + `<main class="gz-view pv-login" data-key="p-login">
  <section class="pv-hero"><header class="pv-hero-top"><button class="gz-icbtn" data-a="p_auGo" data-s="${nw ? 'lang' : 'welcome'}" aria-label="Retour">${ic('back')}</button><div class="gz-brand light"><img src="assets/logo-white.svg" alt="GOZEN" width="92" height="20"><span>Pilote</span></div><span class="pv-au-lang light" aria-label="Langue : français">FR</span></header>
  ${paStep('login') ? paProg('login', true) : ''}
  <h1>${nw ? 'Votre numéro de mobile' : 'Bon retour, Pilote'}</h1><p>${nw ? 'Il sert à vous connecter et à recevoir les missions. Nous vous envoyons un code par SMS.' : 'Saisissez le numéro de votre compte Pilote. Nous vous envoyons un code par SMS.'}</p></section>
  <section class="pv-card">
  ${a.social ? `<div class="pv-linked">${PA_SOCIAL[a.social.p]}<span class="grow"><b>Compte ${a.social.p} relié</b><span>${esc(a.social.email)} · vérifiez maintenant votre numéro.</span></span><button class="gz-link" data-a="p_socialOff" aria-label="Retirer le compte ${a.social.p}">Retirer</button></div>` : ''}
  <div class="field"><label for="p-phone">Numéro de mobile</label><div class="gz-phone ${err ? 'is-bad' : ''}"><span class="gz-cc"><i class="flag-ml" aria-hidden="true"></i>+223</span><input id="p-phone" class="input num" type="tel" inputmode="numeric" maxlength="11" placeholder="76 45 12 08" data-pmask="phone" data-live data-bind="ui.partner.auth.phone" value="${esc(paFmt(d))}" autocomplete="tel-national" aria-describedby="p-phone-h${err ? ' p-phone-e' : ''}" ${err ? 'aria-invalid="true"' : ''}></div>
  <div class="pv-phone-h" id="p-phone-h">${op && !op.bad ? `<span class="pv-op">${op.k === 'orange' || op.k === 'moov' ? payLogo(op.k) : ic('phone', 'sm')}<span>${op.n}</span></span>` : '<span>8 chiffres, sans le +223</span>'}<span class="num" aria-hidden="true">${d.length}/8</span></div></div>
  ${paErr('p-phone-e', err)}
  <button class="btn gz-btn red block" data-a="p_sendOtp">Recevoir le code par SMS</button>
  ${a.social ? '' : `<div class="gz-auth2-or"><span>ou</span></div><div class="pv-socials">${soc}</div>`}
  <p class="pv-legal">${ic('shield', 'sm')}<span>Avec Google ou Apple aussi, votre numéro est vérifié par SMS. Les SMS de GOZEN sont gratuits.</span></p>
  ${nw ? '' : `<button class="btn gz-btn ghost block pv-new" data-a="p_auStart" data-v="new">Pas encore Pilote ? Créer mon dossier</button>`}
  <div class="gz-auth2-demo gz-demo1" role="group" aria-label="Comptes de démonstration"><p class="gz-demo1-h">${ic('info', 'sm')}Démo · un clic et vous êtes connecté</p><button class="gz-demo1-b" data-a="p_demoLogin" data-p="76451208"><span class="avatar sm">MD</span><span><b>Moussa Diarra</b><small>76 45 12 08 · compte vérifié</small></span>${ic('chev', 'sm')}</button><button class="gz-demo1-b" data-a="p_demoLogin" data-p="76901438"><span class="avatar sm">HT</span><span><b>Hawa Touré</b><small>76 90 14 38 · dossier en attente</small></span>${ic('chev', 'sm')}</button><p class="gz-demo1-n">Ou saisissez un autre numéro : le code SMS <b class="num">2580</b> est rempli pour vous.</p></div>
  ${simNote()}<div class="gz-end s"></div></section></main>`;
}
function pOtp() {
  const a = pa(); const v = digits4(a.otp); const wait = paLeft((a.sentAt || 0) + PA_WAIT * 1000); const lock = paLeft(a.lockUntil);
  const err = lock ? `Trop d’essais. Réessayez dans ${paMmss(lock)}.` : a.err; const g = a.gen || 0;
  return paShell('otp', `<div class="pv-mark">${ic('sms', 'lg')}</div><h1 class="gz-h1">Saisissez le code reçu</h1>
  <p class="gz-sub">Envoyé par SMS ${phone8(a.phone) ? `au <b class="num pv-nowrap">+223 ${esc(paFmt(phone8(a.phone)))}</b>` : 'à votre numéro'}. <button class="gz-link inline" data-a="p_auGo" data-s="login">Modifier le numéro</button></p>
  <label class="gz-otp pv-otp ${err ? 'is-bad' : ''}" data-key="p-otpf-${g}" for="p-otp${g}"><span class="sr">Code à 4 chiffres</span><input id="p-otp${g}" class="num" inputmode="numeric" maxlength="4" data-bind="ui.partner.auth.otp" data-live data-autosubmit="p_verifyOtp" value="${esc(v)}" autocomplete="one-time-code" aria-describedby="p-otp-h${err ? ' p-otp-e' : ''}" ${err ? 'aria-invalid="true"' : ''} ${lock ? 'disabled' : ''}>${otpBoxes(v)}</label>
  ${paErr('p-otp-e', err)}
  <div class="pv-resend" aria-live="polite">${wait ? `<p>${ic('clock', 'sm')}<span>Renvoyer le code dans <b class="num">${paMmss(wait)}</b></span></p>` : `<p>Vous n’avez rien reçu ?</p><button class="btn gz-btn outline sm" data-a="p_resend">${ic('refresh', 'sm')}Renvoyer le code</button>`}</div>
  <div class="hint" id="p-otp-h">${ic('info', 'sm')}<span>SMS simulé : votre code GOZEN est <b class="num">2580</b>. Il expire dans 5 minutes. 3 essais au maximum.</span></div>`,
  `<button class="btn gz-btn red block" data-a="p_verifyOtp" ${lock ? 'disabled' : ''}>Vérifier le code</button>`);
}
/* déverrouillage : pilote inscrit après le code SMS, ou session verrouillée */
function pUnlock(lockMode) {
  const a = pa(); const id = lockMode ? PU().current : a.pendingId; const p = byId(S.partners, id);
  if (!p) { PU().screen = 'login'; return pLogin(); }
  const f = pProfOf(p); const v = a.upin || ''; const bio = f.bio !== false; const first = esc(p.first || p.name.split(' ')[0]);
  const inner = `<div class="pv-unl-h"><div class="gz-avatar lg red" aria-hidden="true">${initials(p.name)}</div><h1 class="gz-h1 c">${lockMode ? 'Session verrouillée' : 'Bonjour ' + first}</h1><p class="gz-sub c">${lockMode ? first + ', saisissez' : 'Saisissez'} votre code PIN${bio ? ` ou utilisez ${paBioName()}` : ''}.</p></div>
  ${paDots(v, !!a.uerr)}<div class="pv-pin-msg" aria-live="polite">${a.uerr ? `<span class="bad">${ic('alert', 'sm')}${esc(a.uerr)}</span>` : `<span>${f.pin?.code ? 'Le code choisi à l’inscription.' : 'Code de démonstration : <b class="num">2580</b>'}</span>`}</div>
  ${paPad(bio)}<div class="pv-unl-f">${lockMode ? `<button class="gz-link" data-a="p_logout">Se déconnecter</button>` : `<button class="gz-link" data-a="p_pinForgot">Code PIN oublié ?</button>`}</div>`;
  if (lockMode) return statusBar() + `<main class="gz-view pv-au pv-unl" data-key="p-lock"><div class="pv-au-in">${inner}</div><p class="simnote">Maquette · verrouillage après 5 minutes d’inactivité</p><div class="gz-end s"></div></main>`;
  return paShell('unlock', inner);
}
function pIdStep() {
  const a = pa(); const f = a.f = Object.assign({ first: '', last: '', birth: '', selfie: false }, a.f); const e = a.errs || {};
  return paShell('id', `<h1 class="gz-h1">Qui êtes-vous ?</h1><p class="gz-sub">${phone8(a.phone).length === 8 ? `Numéro vérifié : <b class="num pv-nowrap">+223 ${esc(paFmt(phone8(a.phone)))}</b>. ` : ''}Écrivez vos noms comme sur votre pièce d’identité.</p>
  <div class="pv-selfie ${f.selfie ? 'has' : ''} ${e.selfie ? 'is-bad' : ''}"><div class="pv-selfie-av" aria-hidden="true">${f.selfie ? FACE_SVG : ic('camera', 'lg')}</div><div class="grow"><b>Selfie de vérification</b><span>${f.selfie ? 'Photo prise · présence vérifiée (simulé)' : 'Visage dégagé, sans casque ni lunettes de soleil'}</span><button class="btn gz-btn ${f.selfie ? 'outline' : 'dark'} sm" data-a="p_cam" data-k="selfie" ${e.selfie ? 'aria-describedby="id-s-e"' : ''}>${ic('camera', 'sm')}${f.selfie ? 'Reprendre' : 'Prendre le selfie'}</button></div></div>
  ${paErr('id-s-e', e.selfie)}
  ${paFld('id-f', 'f', 'first', 'Prénom', 'autocomplete="given-name" autocapitalize="words" maxlength="40"')}
  ${paFld('id-l', 'f', 'last', 'Nom', 'autocomplete="family-name" autocapitalize="words" maxlength="40"')}
  ${paFld('id-b', 'f', 'birth', 'Date de naissance', 'inputmode="numeric" data-pmask="date" maxlength="10" placeholder="JJ/MM/AAAA" autocomplete="bday"', 'Format JJ/MM/AAAA. Vous devez avoir au moins 18 ans.')}`,
  `<button class="btn gz-btn red block" data-a="p_auNext">Continuer</button>`);
}
function pVehStep() {
  const a = pa(); const v = a.v = Object.assign({ brand: '', model: '', plate: '', own: '' }, a.v); const e = Object.assign({}, a.errs); if (v.brand) e.brand = ''; if (v.own) e.own = '';
  const own = [['owner', 'Je suis propriétaire', 'La carte grise est à mon nom'], ['rent', 'Je loue cette moto', 'Accord écrit du propriétaire, à montrer en agence']];
  return paShell('veh', `<h1 class="gz-h1">Votre moto</h1><p class="gz-sub">GOZEN accepte les motos de 100 cm³ et plus, en bon état. L’agence la contrôle au rendez-vous.</p>
  <div class="pv-vtype"><span class="gz-row-ic">${ic('moto')}</span><span class="grow"><b>Moto</b><span>Deux-roues motorisé, avec casque passager</span></span><span class="gz-tag ok">Accepté</span></div>
  <div class="field"><label for="vh-b">Marque</label><select id="vh-b" class="input ${e.brand ? 'is-bad' : ''}" data-bind="ui.partner.auth.v.brand" ${e.brand ? 'aria-invalid="true" aria-describedby="vh-b-e"' : ''}><option value="" ${v.brand ? '' : 'selected'} disabled>Choisir la marque</option>${PA_BRANDS.map(b => `<option ${v.brand === b ? 'selected' : ''}>${b}</option>`).join('')}</select>${paErr('vh-b-e', e.brand)}</div>
  ${paFld('vh-m', 'v', 'model', 'Modèle <span class="pv-optl">facultatif</span>', 'maxlength="24" placeholder="Par exemple : JK125"')}
  ${paFld('vh-p', 'v', 'plate', 'Plaque d’immatriculation', 'maxlength="12" autocapitalize="characters" autocomplete="off" placeholder="AB 4512 MD"', 'Telle qu’elle est écrite sur la carte grise.')}
  <fieldset class="pv-fs"><legend>La moto vous appartient ?</legend><div class="pv-list" role="radiogroup" aria-label="Propriété de la moto" ${e.own ? 'aria-describedby="vh-o-e"' : ''}>${own.map(([k, t, s]) => `<button class="gz-opt" role="radio" aria-checked="${v.own === k}" data-a="p_vSet" data-k="own" data-v="${k}"><span class="gz-row-ic">${ic(k === 'owner' ? 'idcard' : 'doc')}</span><span class="grow"><b>${t}</b><span>${s}</span></span><span class="radio" aria-hidden="true"></span></button>`).join('')}</div>${paErr('vh-o-e', e.own)}</fieldset>
  <div class="hint">${ic('info', 'sm')}<span>Pas de moto ? Après l’activation, louez une moto GOZEN en agence, dès <b class="num">${fcfa(S.settings.rentDay)}</b> par jour.</span></div>`,
  `<button class="btn gz-btn red block" data-a="p_auNext">Continuer</button>`);
}
function pDocsStep() {
  const a = pa(); const dd = a.docs = a.docs || {}; const n = PA_DOCS.filter(([k]) => dd[k]).length; const e = a.errs || {};
  return paShell('docs', `<h1 class="gz-h1">Vos documents</h1><p class="gz-sub">Photographiez chaque original, à plat et bien éclairé. Vous les montrerez aussi en agence.</p>
  <div class="pv-count"><span class="num"><b>${n}</b> sur 4 ajoutés</span><span class="pv-count-bar" role="progressbar" aria-label="Documents ajoutés" aria-valuemin="0" aria-valuemax="4" aria-valuenow="${n}"><i style="transform:scaleX(${n / 4})"></i></span></div>
  <div class="pv-docs">${PA_DOCS.map(([k, t, s]) => `<div class="pv-doc ${dd[k] ? 'ok' : e.docs && !dd[k] ? 'miss' : ''}"><span class="pv-doc-th">${dd[k] ? paDocArt(k) : ic('camera')}</span><span class="grow"><b>${t}</b><span>${dd[k] ? `${ic('check', 'sm')}Photo ajoutée à ${hhmm(dd[k])}` : s}</span></span><button class="btn gz-btn sm ${dd[k] ? 'outline' : 'dark'}" data-a="p_cam" data-k="${k}" aria-label="${dd[k] ? 'Reprendre la photo' : 'Photographier'} : ${t}">${dd[k] ? 'Reprendre' : 'Photographier'}</button></div>`).join('')}</div>
  ${paErr('docs-e', e.docs)}
  <div class="hint">${ic('lock', 'sm')}<span>Photos chiffrées, vues seulement par l’agence qui vérifie votre dossier.</span></div>`,
  `<button class="btn gz-btn red block" data-a="p_auNext">Continuer</button>`);
}
function pAgencyStep() {
  const a = pa(); const e = a.errs || {};
  return paShell('agency', `<h1 class="gz-h1">Rendez-vous en agence</h1><p class="gz-sub">Un agent contrôle vos originaux et votre moto, puis active votre compte. Comptez 20 minutes.</p>
  <h2 class="pv-h">Agence GOZEN</h2><div class="pv-list" role="radiogroup" aria-label="Agence GOZEN">${S.agencies.map(g => `<button class="gz-opt" role="radio" aria-checked="${a.agency === g.id}" data-a="p_agency" data-v="${g.id}"><span class="gz-row-ic">${ic('building')}</span><span class="grow"><b>${esc(g.name)}</b><span>${zoneName(g.zone)} · ouvert ${esc(g.hours)}</span></span><span class="radio" aria-hidden="true"></span></button>`).join('')}</div>${paErr('ag-e', e.agency)}
  ${a.agency ? `<h2 class="pv-h">Créneau</h2>${paSlots(a.agency, a.slot, a.day, 'p_slot')}${paErr('sl-e', e.slot)}${a.slot ? `<p class="pv-chosen">${ic('check', 'sm')}<span>${esc(byId(S.agencies, a.agency).name)}, ${paDay(a.slot)} à ${hhmm(a.slot)}</span></p>` : ''}` : ''}`,
  `<button class="btn gz-btn red block" data-a="p_auNext">Continuer</button>`);
}
function pTermsStep() {
  const a = pa(); const t = a.terms || {}; const err = a.err;
  const box = (k, label, req) => `<button class="pv-check" role="checkbox" aria-checked="${!!t[k]}" data-a="p_term" data-k="${k}" ${req && err && !t[k] ? 'aria-invalid="true" aria-describedby="tm-e"' : ''}><span class="pv-cbox" aria-hidden="true">${t[k] ? ic('check', 'sm') : ''}</span><span class="grow">${label}</span></button>`;
  const pts = [['shield', 'La sécurité d’abord', 'Casque attaché pour vous et le passager. Code de la route respecté. GOZEN ne récompense jamais la vitesse.'], ['user', 'Le respect du client', 'Politesse, numéro masqué. Jamais d’argent demandé en plus du prix affiché.'], ['cash', 'Un argent clair', `Le client paie par LigdiCash avant la mission. GOZEN garde l’argent et vous le verse à la fin. La commission GOZEN n’est prise que si la mission est faite. Frais LigdiCash affichés à chaque opération.`], ['bolt', 'Les Zen', 'Un Zen est réservé quand vous acceptez une mission, consommé à la fin, rendu si le client annule.'], ['alert', 'Faute ou annulation', `Le client est remboursé. Vous remboursez GOZEN, frais compris, par une retenue de ${Math.round(PENALTY_HOLD * 100)} % sur vos gains.`]];
  return paShell('terms', `<h1 class="gz-h1">La charte du Pilote</h1><p class="gz-sub">Cinq engagements, en clair. Le texte complet est dans les conditions.</p>
  <ul class="pv-tpoints">${pts.map(([i, h, s]) => `<li><span class="gz-row-ic">${ic(i)}</span><span><b>${h}</b><span>${s}</span></span></li>`).join('')}</ul>
  <div class="pv-tlinks"><a class="gz-link" href="/legal/conditions.html" target="_blank" rel="noopener">${ic('doc', 'sm')}Lire les Conditions d’utilisation</a><a class="gz-link" href="/legal/confidentialite.html" target="_blank" rel="noopener">${ic('shield', 'sm')}Lire la Politique de confidentialité</a></div>
  <div class="pv-checks">${box('charte', 'Je m’engage à respecter la <b>charte du Pilote GOZEN</b>.', true)}${box('cgu', 'J’accepte les <b>Conditions d’utilisation</b> et la <b>Politique de confidentialité</b>.', true)}${box('offers', 'Je veux recevoir les conseils et offres GOZEN par SMS. <span class="pv-optl">facultatif</span>', false)}</div>
  ${paErr('tm-e', err)}`,
  `<button class="btn gz-btn red block" data-a="p_auNext">Accepter et continuer</button>`);
}
function pPinStep() {
  const a = pa(); const pn = a.pin = Object.assign({ a: '', b: '', phase: 'a' }, a.pin); const v = pn.phase === 'a' ? pn.a : pn.b;
  return paShell('pin', `<div class="pv-pin-h"><div class="pv-mark">${ic('lock', 'lg')}</div><h1 class="gz-h1 c">${pn.phase === 'a' ? 'Créez votre code PIN' : 'Confirmez votre code PIN'}</h1><p class="gz-sub c">${pn.phase === 'a' ? '4 chiffres pour ouvrir l’application et confirmer un retrait.' : 'Saisissez les mêmes 4 chiffres une seconde fois.'}</p></div>
  ${paDots(v, !!a.err)}<div class="pv-pin-msg" aria-live="polite">${a.err ? `<span class="bad">${ic('alert', 'sm')}${esc(a.err)}</span>` : '<span>Évitez 1234, 0000 et votre année de naissance.</span>'}</div>${paPad(false)}`, '', { foot: '<p class="simnote">Maquette · code gardé dans ce navigateur</p>' });
}
function pBioStep() {
  const ios = paIOS();
  return paShell('bio', `<div class="pv-bio-art" aria-hidden="true">${ios ? PA_FACE : FP_SVG}</div>
  <h1 class="gz-h1 c">${ios ? 'Activer Face ID ?' : 'Activer l’empreinte ?'}</h1><p class="gz-sub c">Facultatif. Plus rapide que le code PIN, tout aussi sûr.</p>
  <ul class="pv-tpoints">${[['lock', 'Ouvrez l’application en un instant', ios ? 'Un regard suffit.' : 'Posez le doigt, c’est tout.'], ['wallet', 'Confirmez vos retraits et achats de Zen', 'Personne d’autre ne peut le faire à votre place.'], ['phone', 'Reste dans votre téléphone', 'Vos données biométriques ne quittent jamais l’appareil.']].map(([i, t, s]) => `<li><span class="gz-row-ic">${ic(i)}</span><span><b>${t}</b><span>${s}</span></span></li>`).join('')}</ul>`,
  `<button class="btn gz-btn red block" data-a="p_bioSetup" data-v="on">Activer ${ios ? 'Face ID' : 'l’empreinte'}</button><button class="btn gz-btn ghost block pv-later" data-a="p_bioSetup" data-v="off">Plus tard</button>`);
}
/* dossier en attente : étapes et leur état, rendez-vous, ce qu'il faut apporter */
function pReview() {
  const p = me(); const ag = byId(S.agencies, p.agency); const ap = p.appt; const f = pProfOf(p);
  const sent = PA_DOCS.filter(([k]) => ['pending', 'valid'].includes(f.docs[k]?.st)).length;
  const bad = Object.entries(p.docs || {}).filter(([, s]) => s === 'refused');
  const on = p.status === 'active';
  const steps = [
    ['Compte créé', `Numéro ${esc(p.phone)} vérifié par SMS`, 'done'],
    ['Documents envoyés', `${sent} photo${sent > 1 ? 's' : ''} sur 4 reçue${sent > 1 ? 's' : ''}`, sent >= 4 ? 'done' : 'cur'],
    ['Rendez-vous en agence', ap ? `${esc(ag.name)} · ${paDay(ap.ts)} à ${hhmm(ap.ts)}` : 'Aucun créneau choisi', on ? 'done' : (ap || sent >= 4) ? 'cur' : 'wait'],
    ['Contrôle des originaux et de la moto', bad.length ? `${bad.length} document refusé : à refaire` : 'Par un agent GOZEN, le jour du rendez-vous', on ? 'done' : bad.length ? 'bad' : 'wait'],
    ['Activation du compte', 'Les missions s’ouvrent aussitôt', on ? 'done' : 'wait'],
  ];
  const lbl = { done: 'Fait', cur: 'En cours', wait: 'À venir', bad: 'À corriger' };
  const bring = ['Pièce d’identité originale', 'Permis de conduire', 'Carte grise et assurance', 'La moto, avec un casque passager', ...(p.vehicle?.type === 'location' ? ['L’accord écrit du propriétaire de la moto'] : [])];
  return statusBar() + `<main class="gz-view" data-key="p-review">${pBack('Mon dossier', 'home')}<div class="pad">
  <div class="pv-rev-hero ${on ? 'ok' : ''}"><span class="pv-rev-ic">${ic(on ? 'check' : 'clock', 'lg')}</span><div class="grow"><span class="gz-tag ${on ? 'ok' : 'warn'}">${on ? 'Compte actif' : 'En attente de vérification'}</span><h1>${on ? 'Dossier vérifié' : 'Dossier en attente de vérification en agence'}</h1><p>${on ? 'Vous pouvez passer en ligne et accepter des missions.' : 'Vous ne pouvez pas encore prendre de missions. Elles s’ouvrent dès qu’un agent a vérifié vos originaux.'}</p></div></div>
  <ol class="pv-steps" aria-label="Étapes de votre dossier">${steps.map(([t, s, st]) => `<li class="${st}"><span class="dot" aria-hidden="true">${st === 'done' ? ic('check', 'sm') : st === 'bad' ? ic('alert', 'sm') : ''}</span><span class="grow"><b>${t}</b><span>${s}</span></span><span class="gz-tag ${{ done: 'ok', cur: 'info', wait: '', bad: 'bad' }[st]}">${lbl[st]}</span></li>`).join('')}</ol>
  ${bad.map(([k]) => `<div class="err" role="alert">${ic('alert', 'sm')}<span>${esc((DOC_TYPES[k] || { name: PDOCS[k] || k }).name)} refusé${p.docNotes?.[k] ? ' : ' + esc(p.docNotes[k]) : ''}. Reprenez la photo dans Mes documents.</span></div>`).join('')}
  ${on ? '' : `<h2 class="gz-h3">Votre rendez-vous</h2><div class="gz-card pv-appt">${ap ? `<div class="pv-appt-d"><span class="pv-cal" aria-hidden="true"><small>${new Date(ap.ts).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</small><b class="num">${new Date(ap.ts).getDate()}</b></span><span class="grow"><b>${paDay(ap.ts)}</b><span class="num">à ${hhmm(ap.ts)} · environ 20 minutes</span></span></div>` : `<p class="gz-fine">Choisissez un créneau pour faire vérifier votre dossier.</p>`}
  ${ap ? secureQR('V', p.id, 0, ap.ts, { px: 96, compact: true, title: 'Rendez-vous ' + p.id, note: 'Montrez ce QR à l’accueil de l’agence' }) : ''}<div class="kv"><span>Agence</span><b>${esc(ag.name)}</b></div><div class="kv"><span>Quartier</span><b>${zoneName(ag.zone)}</b></div><div class="kv"><span>Horaires</span><b>${esc(ag.hours)}</b></div><div class="kv"><span>Téléphone</span><b class="num">${esc(ag.phone)}</b></div>
  <div class="gz-act2"><button class="btn gz-btn outline" data-a="p_call">${ic('phone', 'sm')}Appeler</button><button class="btn gz-btn dark" data-a="p_sheet" data-t="appt">${ap ? 'Changer le créneau' : 'Choisir un créneau'}</button></div></div>
  <h2 class="gz-h3">À apporter</h2><ul class="pv-bring">${bring.map(t => `<li>${ic('check', 'sm')}<span>${t}</span></li>`).join('')}</ul>`}
  <div class="gz-list">${pLink('dossier', 'idcard', 'Mes documents', 'Voir l’état de chaque document')}</div>
  ${simNote()}<div class="gz-end"></div></div></main>`;
}

/* ---------- tableau de bord ---------- */
function pHome() {
  const p = me(); const act = activeOf(p.id); const open = S.missions.filter(m => m.status === 'open' && S.settings.served[m.from]);
  const n = unread(pKey()); const verified = p.status === 'active'; const first = esc(p.first || p.name.split(' ')[0]);
  const docIssue = Object.entries(p.docs).find(([, s]) => ['renew', 'refused', 'pending'].includes(s));
  const dFrom = m => dist(p.pos, ZONES[m.from]) * KM_PER_UNIT;
  const top = open.slice().sort((a, b) => (b.priority === 'urgent') - (a.priority === 'urgent') || dFrom(a) - dFrom(b)).slice(0, 3);
  const today = p.earn.filter(e => new Date(e.ts).toDateString() === new Date(now()).toDateString()); const tNet = today.reduce((s, e) => s + e.net, 0);
  const av = availOf(p); const paused = av.pauseUntil > now(); const nz = av.zones.length;
  const sw = verified ? `<button class="pv-go ${p.online ? 'on' : ''}" data-a="p_online" role="switch" aria-checked="${p.online}" aria-label="Disponible pour les missions"><i aria-hidden="true"></i><span>${p.online ? 'En ligne' : 'Hors ligne'}</span></button>`
    : `<button class="pv-go pend" data-a="p_go" data-s="${p.status === 'suspended' ? 'phelp' : 'review'}">${ic(p.status === 'suspended' ? 'ban' : 'clock', 'sm')}<span>${p.status === 'suspended' ? 'Compte suspendu' : 'Dossier en vérification'}</span></button>`;
  const kpi = (i, v, l, tone = '') => `<div class="pv-kpi ${tone}"><span aria-hidden="true">${ic(i, 'sm')}</span><b class="num">${v}</b><small>${l}</small></div>`;
  return statusBar('red') + `<main class="gz-view gz-phome pv-home" data-key="p-home">
  <div class="gz-phead pv-hhead">
    <header class="pv-htop"><button class="pv-me" data-a="p_go" data-s="profile" aria-label="Mon profil, ${esc(p.name)}"><span class="gz-avatar">${initials(p.name)}</span></button>${sw}<button class="gz-icbtn pv-theme-b" data-a="p_theme" aria-label="${pTheme() === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}">${ic(pTheme() === 'dark' ? 'sun' : 'moon')}</button>${bell('p_go', n)}</header>
    <div class="pv-hhero"><small>Bonjour ${first} · aujourd’hui</small><b class="pv-hamt num">${fmt(tNet)}<span>FCFA</span></b><span class="pv-hsub num">Revenu net · ${today.length} mission${today.length > 1 ? 's' : ''} terminée${today.length > 1 ? 's' : ''}${verified ? ` · ${paused ? 'en pause jusqu’à ' + hhmm(av.pauseUntil) : nz === Object.keys(ZONES).length ? 'toutes les zones' : nz + ' zone' + (nz > 1 ? 's' : '')}` : ''}</span>
    <div class="pv-kpis">${kpi('bolt', fmt(zenAvail(p)), 'Zen', zenAvail(p) < 10 ? 'low' : '')}${kpi('star', String(p.rating || 0).replace('.', ','), 'Note')}${kpi('check', fmt(p.missions), 'Terminées')}</div></div>
  </div>
  <div class="pad gz-phome-b pv-home-b">
  ${!verified ? lockCard(p, true) : ''}
  ${docIssue && verified ? `<button class="pv-note warn" data-a="p_go" data-s="dossier"><span class="pv-note-ic">${ic('alert', 'sm')}</span><span class="grow"><b>Dossier à vérifier en agence</b><span>${DOC_TYPES[docIssue[0]].name} : ${DOC_STATUS[docIssue[1]][0].toLowerCase()}</span></span>${ic('chev', 'sm')}</button>` : ''}
  ${zenAvail(p) < 10 && verified ? `<div class="pv-note bad" role="alert"><span class="pv-note-ic">${ic('alert', 'sm')}</span><span class="grow"><b>Solde Zen bas</b><span>Sans Zen, vous ne pouvez plus accepter de mission. Rechargez dans l’onglet Zen.</span></span></div>` : ''}
  ${vrCard('partner', p.id, 'p')}
  ${act ? pLive(act) : ''}
  ${verified ? `<div class="pv-sec"><h2>Missions près de vous</h2>${p.online ? `<span class="pv-count-t num">${open.length} libre${open.length > 1 ? 's' : ''}</span>` : ''}</div>
  ${!p.online ? pEmpty('moto', 'Vous êtes hors ligne', 'Touchez « Hors ligne » en haut de l’écran pour recevoir les missions autour de vous.') : top.map(m => missionCard(m, dFrom(m))).join('') || pEmpty('search', 'Aucune mission pour l’instant', 'De nouvelles missions arrivent toutes les minutes. Restez en ligne.')}` : ''}
  ${festCard('partner')}
  ${simNote()}<div class="gz-end"></div></div></main>`;
}
/* mission en cours : carte vivante, trajet et étape */
function pLive(m) {
  const r = remainingKm(m); const idx = EXEC.indexOf(m.status); const toDest = ['picked', 'delivering', 'at_dest'].includes(m.status);
  return `<button class="pv-live" data-a="p_go" data-s="exec" aria-label="Reprendre la mission ${m.id}, ${STAGE_LABEL[m.status]}"><span class="pv-live-h"><span class="pv-live-t"><i class="live" aria-hidden="true"></i>Mission en cours</span><span class="num">${m.id}</span></span>
  <span class="pv-live-b"><span class="grow"><b>${STAGE_LABEL[m.status]}</b><span>Vers ${zoneName(toDest ? m.to : m.from)} · ${fcfa(pilotNet(m))} net</span></span><span class="pv-live-eta"><b class="num">${etaMin(r)}</b><small>min</small></span></span>
  <span class="pv-live-bar" aria-hidden="true">${EXEC.slice(0, 6).map((_, i) => `<i class="${i < idx ? 'd' : i === idx ? 'c' : ''}"></i>`).join('')}</span></button>`;
}
function lockCard(p, home) {
  if (p.status === 'suspended') return `<div class="gz-card gz-lock"><b class="gz-h2">Compte suspendu</b><p class="small">${esc(p.note || 'Contactez votre agence.')}</p></div>`;
  const ag = byId(S.agencies, p.agency); const ap = p.appt;
  return `<div class="gz-card gz-lock pv-lock"><div class="row">${ic('lock')}<b class="gz-h2">Missions verrouillées</b></div><p class="small">Votre dossier attend la vérification en agence. Les missions s’ouvrent dès qu’un agent a contrôlé vos originaux.</p>
  <div class="pv-lock-ap">${ic('clock', 'sm')}<span>${ap ? `Rendez-vous ${paDay(ap.ts)} à ${hhmm(ap.ts)}, ${esc(ag.name)}` : `Aucun rendez-vous : choisissez un créneau à ${esc(ag.name)}`}</span></div>
  ${home ? '' : `<button class="btn gz-btn dark block" data-a="p_go" data-s="review">Suivre mon dossier</button>`}</div>`;
}

/* ---------- marketplace des missions ---------- */
function pMissions() {
  const p = me(); const f = PU().filters; const act = activeOf(p.id);
  const decl = (p.declined || []).map(x => x.id); const showDecl = f.type === 'declined';
  let list = S.missions.filter(m => S.settings.served[m.from] && (showDecl ? decl.includes(m.id) : m.status === 'open' && !decl.includes(m.id) && availOf(p).zones.includes(m.from)));
  if (f.type !== 'all' && !showDecl) list = list.filter(m => m.service === f.type);
  if (f.urgent) list = list.filter(m => m.priority === 'urgent');
  if (f.zone !== 'all') list = list.filter(m => m.from === f.zone);
  const dFrom = m => dist(p.pos, ZONES[m.from]) * KM_PER_UNIT;
  list.sort({ dist: (a, b) => dFrom(a) - dFrom(b), pay: (a, b) => pilotNet(b) - pilotNet(a), zen: (a, b) => a.zenCost - b.zenCost }[f.sort]);
  const locked = p.status !== 'active';
  let body;
  if (locked) body = lockCard(p);
  else if (!p.online && !showDecl) body = pEmpty('moto', 'Vous êtes hors ligne', 'Passez en ligne avec l’interrupteur de l’Accueil pour voir les missions autour de vous.');
  else if (skel('p-missions')) body = skelRows(4);
  else if (showDecl) body = list.map(m => missionCard(m, dFrom(m), p)).join('') || pEmpty('check', 'Aucune mission refusée', 'Les missions que vous refusez apparaissent ici. Vous pouvez les reprendre tant qu’elles sont libres.');
  else if (!list.length) body = pEmpty('search', 'Aucune mission avec ces filtres', 'De nouvelles missions arrivent toutes les minutes.', `<button class="btn gz-btn outline sm" data-a="p_resetFilters">Effacer les filtres</button>`);
  else body = list.map(m => missionCard(m, dFrom(m))).join('');
  const best = list.length && !showDecl ? Math.max(...list.map(pilotNet)) : 0; const near = list.length && !showDecl ? Math.min(...list.map(dFrom)) : 0;
  const band = !locked && p.online && !showDecl ? `<div class="pv-mband" role="group" aria-label="Résumé des missions"><div><b class="num">${list.length}</b><small>libre${list.length > 1 ? 's' : ''}</small></div><div><b class="num">${best ? fmt(best) : '–'}</b><small>FCFA, la mieux payée</small></div><div><b class="num">${list.length ? km(near) : '–'}</b><small>la plus proche</small></div></div>` : '';
  return statusBar() + `<main class="gz-view pv-mis" data-key="p-missions"><header class="gz-top plain"><h1 class="gz-title">Missions</h1><span class="gz-tag red num">${fmt(zenAvail(p))} Zen</span></header>${band}
  ${locked ? '' : `<div class="gz-filters" role="group" aria-label="Type de mission">${[['all', 'Toutes'], ...Object.entries(SERVICES).map(([k, s]) => [k, s.short]), ['declined', 'Refusées' + (decl.length ? ' (' + decl.length + ')' : '')]].map(([k, l]) => `<button data-a="p_filter" data-k="type" data-v="${k}" aria-pressed="${f.type === k}">${l}</button>`).join('')}<button class="pv-urg" data-a="p_filter" data-k="urgent" aria-pressed="${f.urgent}">${ic('bolt', 'sm')}Urgent</button></div>`}
  <div class="pad">${locked ? '' : `<div class="gz-inline gz-fsel"><select class="input sm" aria-label="Trier" data-bind="ui.partner.filters.sort"><option value="dist" ${f.sort === 'dist' ? 'selected' : ''}>Plus proches</option><option value="pay" ${f.sort === 'pay' ? 'selected' : ''}>Mieux payées</option><option value="zen" ${f.sort === 'zen' ? 'selected' : ''}>Moins de Zen</option></select>
  <select class="input sm" aria-label="Zone" data-bind="ui.partner.filters.zone"><option value="all">Toutes zones</option>${Object.entries(ZONES).map(([k, z]) => `<option value="${k}" ${f.zone === k ? 'selected' : ''}>${z.name}</option>`).join('')}</select></div>`}
  ${act && !locked ? `<div class="pv-note info"><span class="pv-note-ic">${ic('navi', 'sm')}</span><span class="grow"><b>Mission ${act.id} en cours</b><span>Terminez-la avant d’en accepter une autre. Elle se reprend depuis l’Accueil.</span></span></div>` : ''}${body}${simNote()}<div class="gz-end"></div></div></main>`;
}
function missionCard(m, dk, p) {
  const s = SERVICES[m.service]; const dc = p && (p.declined || []).find(x => x.id === m.id); const urg = m.priority === 'urgent';
  return `<article class="pv-mc ${urg ? 'urgent' : ''}" data-key="mc-${m.id}">
  <button class="pv-mc-main" data-a="p_detail" data-id="${m.id}" aria-label="Voir la mission ${m.id} : ${s.short}, ${zoneName(m.from)} vers ${zoneName(m.to)}, ${fcfa(pilotNet(m))} net">
  <span class="pv-mc-h"><span class="pv-mc-svc"><span class="pv-mc-ic" aria-hidden="true">${ic(s.icon || 'box', 'sm')}</span>${s.short}</span>${urg ? `<span class="pv-mc-urg">${ic('bolt', 'sm')}Urgent</span>` : ''}<span class="grow"></span><span class="pv-mc-pay"><b class="num">${fmt(pilotNet(m))}</b><small>FCFA net</small></span></span>
  ${pRoute(zoneName(m.from), `Collecte · à ${km(dk)} de vous`, zoneName(m.to), `Livraison · publiée ${when(m.createdAt)}`)}
  <span class="pv-mc-k num"><span>${ic('route', 'sm')}${km(m.km)}</span><span>${ic('clock', 'sm')}${etaMin(m.km)} min</span><span class="z">${ic('bolt', 'sm')}${zen(m.zenCost)}</span></span></button>
  ${dc ? `<div class="pv-mc-f dc"><span class="gz-fine">Refusée : ${esc(dc.reason)}${m.status === 'open' ? '' : ' · plus disponible'}</span>${m.status === 'open' ? `<button class="btn gz-btn outline sm" data-a="p_undecline" data-id="${m.id}">Reprendre</button>` : ''}</div>` : `<div class="pv-mc-f"><button class="btn gz-btn red block pv-mc-go" data-a="p_quickAccept" data-id="${m.id}">Accepter · ${zen(m.zenCost)}</button></div>`}</article>`;
}

/* ---------- exécution de mission ---------- */
const EXEC_SHORT = ['Prise', 'Départ', 'Collecte', 'Chargé', 'Trajet', 'Arrivée', 'Fin'];
function pTimeline(m) {
  const idx = EXEC.indexOf(m.status); const fin = idx === 6;
  return `<div class="pv-tl"><ol style="--p:${idx / 6}" aria-label="Étape ${idx + 1} sur 7 : ${EXEC_LABELS[idx]}">${EXEC_SHORT.map((l, i) => `<li class="${i < idx || fin ? 'done' : i === idx ? 'cur' : ''}" ${i === idx ? 'aria-current="step"' : ''}><span class="dot" aria-hidden="true">${i < idx || fin ? ic('check', 'sm') : i === idx ? '<i></i>' : ''}</span><span class="lbl">${l}</span></li>`).join('')}</ol>${idx < 6 ? `<p class="pv-tl-next">${ic('chev', 'sm')}<span>Ensuite : <b>${EXEC_LABELS[idx + 1]}</b></span></p>` : ''}</div>`;
}
function pExec() {
  const p = me(); const m = activeOf(p.id) || byId(S.missions, PU().lastDone);
  if (!m) return statusBar() + `<main class="gz-view" data-key="p-exec-empty">${pBack('Mission en cours', 'missions')}${pEmpty('navi', 'Aucune mission en cours', 'Acceptez une mission pour lancer la navigation.', `<button class="btn gz-btn red" data-a="p_go" data-s="missions">Voir les missions</button>`)}</main>`;
  const s = SERVICES[m.service]; const idx = EXEC.indexOf(m.status); const pr = PU().proof[m.id] || {};
  const c = byId(S.clients, m.clientId); const r = remainingKm(m);
  let panel = '';
  const skip = `<button class="btn gz-btn outline sm block" style="margin-top:10px" data-a="p_skip" data-id="${m.id}">Simuler l’arrivée (démo)</button>`;
  if (m.status === 'accepted') panel = `<p class="gz-fine">Collecte à <b>${zoneName(m.from)}</b>${m.note ? ` · « ${esc(m.note)} »` : ''}</p><button class="btn gz-btn red block" data-a="p_stage" data-id="${m.id}" data-s="to_pickup">${ic('navi', 'sm')}Démarrer la navigation</button>`;
  if (m.status === 'to_pickup') panel = `<div class="bar gz-bar-prog"><i data-prog="${m.id}" style="width:${Math.round(m.progress * 100)}%"></i></div><p class="gz-fine">Navigation GPS simulée vers ${zoneName(m.from)}. L’arrivée est détectée automatiquement.</p>${skip}`;
  if (m.status === 'at_pickup') panel = `<p class="gz-fine">${s.person ? 'Accueillez le client et vérifiez son prénom.' : 'Vérifiez l’envoi puis photographiez-le avant de partir.'}</p>${s.person ? '' : (pr.pickup ? `<div class="ph-wrap">${fakePhoto('pickup', m)}</div>` : `<button class="btn gz-btn outline block" data-a="p_photo" data-id="${m.id}" data-k="pickup">${ic('camera', 'sm')}Photo de collecte</button>`)}<button class="btn gz-btn red block" style="margin-top:12px" data-a="p_stage" data-id="${m.id}" data-s="picked" ${s.person || pr.pickup ? '' : 'disabled'}>${s.person ? 'Client à bord' : 'Confirmer la collecte'}</button>`;
  if (m.status === 'picked') panel = `<p class="gz-fine">Destination : <b>${zoneName(m.to)}</b>${m.recipient.name ? ` · ${esc(m.recipient.name)}` : ''}</p><button class="btn gz-btn red block" data-a="p_stage" data-id="${m.id}" data-s="delivering">${ic('navi', 'sm')}Démarrer la livraison</button>`;
  if (m.status === 'delivering') panel = `<div class="bar gz-bar-prog"><i data-prog="${m.id}" style="width:${Math.round(m.progress * 100)}%"></i></div><p class="gz-fine">En route vers ${zoneName(m.to)}. GOZEN ne récompense jamais la vitesse : respectez le code de la route.</p>${skip}`;
  if (m.status === 'at_dest') {
    if (s.person) panel = `<button class="btn gz-btn red block" data-a="p_finish" data-id="${m.id}">Terminer la course</button>`;
    else panel = `<p class="gz-fine">Preuve de livraison requise : photo, code du destinataire et signature.</p>
    <div class="pv-scan ${pr.scan ? 'ok' : ''}"><span class="pv-scan-ic" aria-hidden="true">${ic(pr.scan ? 'check' : 'qr')}</span><span class="grow"><b>${pr.scan ? 'QR du client vérifié' : 'Scanner le QR du client'}</b><span>${pr.scan ? 'Signature GOZEN valide, code de réception rempli.' : 'Le destinataire le montre dans GOZEN Client. Sinon, saisissez son code.'}</span><small>Maquette · scan simulé</small></span>${pr.scan ? '' : `<button class="btn gz-btn red sm" data-a="p_scanQR" data-id="${m.id}">${ic('qr', 'sm')}Scanner</button>`}</div>
    <div class="gz-proof">
      <div class="field"><label>Photo</label>${pr.drop ? `<div class="ph-wrap">${fakePhoto('drop', m)}</div>` : `<button class="btn gz-btn outline block" data-a="p_photo" data-id="${m.id}" data-k="drop" aria-label="Photo de livraison">${ic('camera', 'sm')}Prendre</button>`}</div>
      <div class="field"><label for="p-code">${pr.scan ? 'Code de réception' : 'Ou code de réception'}</label><input id="p-code" class="input num gz-code-in" inputmode="numeric" maxlength="4" data-bind="ui.partner.code" value="${esc(PU().code || '')}" autocomplete="off" placeholder="••••" aria-describedby="p-code-h"><p class="pv-fhint" id="p-code-h">Le destinataire le voit dans GOZEN Client.</p></div></div>
    <div class="field"><label>Signature du destinataire</label><canvas class="sigpad" id="sigpad" aria-label="Zone de signature"></canvas><div class="row between tiny muted"><span>${pr.sig ? '<span class="ok">Signature enregistrée</span>' : 'Signez avec le doigt'}</span><button class="gz-link" data-a="p_clearSig" data-id="${m.id}">Effacer</button></div></div>
    <div class="field"><label for="p-com">Commentaire (facultatif)</label><input id="p-com" class="input sm" data-bind="ui.partner.comment" value="${esc(PU().comment || '')}"></div>
    ${fieldErr(PU().execErr)}
    <button class="btn gz-btn red block" data-a="p_finish" data-id="${m.id}">Valider la livraison</button>`;
  }
  if (m.status === 'done') panel = `<div class="gz-pdone">${confetti()}${checkDraw()}<h2 class="gz-h2 c">Mission terminée</h2><p class="pv-done-amt num">+${fmt(pilotNet(m))}<span>FCFA net</span></p><p class="gz-fine c">Merci ${esc(p.first)}, le client a été prévenu. ${km(m.km)} · ${zoneName(m.from)} → ${zoneName(m.to)}.</p><div class="gz-card flat"><div class="kv"><span>Rémunération brute</span><b>${fcfa(m.price)}</b></div><div class="kv"><span>Commission GOZEN (${pct(S.settings.commission)})</span><b>−${fcfa(m.commission)}</b></div><div class="kv"><span>Frais LigdiCash (${pct(dcashRate('in'))})</span><b>−${fcfa(m.feeIn ?? dcashFee(m.price))}</b></div><div class="kv total"><span>Revenu net</span><b class="ok num">+<span data-count="${pilotNet(m)}">${fmt(pilotNet(m))}</span> FCFA</b></div><div class="kv"><span>Zen consommés</span><b>${zen(m.zenCost)}</b></div></div>${secureQR('P', m.id, pilotNet(m), m.doneAt || now(), { px: 96, compact: true, title: 'Versement pilote · ' + m.id })}<p class="pv-fee">${ic('shield', 'sm')}<span>Mission faite : GOZEN prend sa commission maintenant et ajoute le revenu net à votre solde de retrait.</span></p><button class="btn gz-btn red block" data-a="p_go" data-s="missions">Voir d’autres missions</button></div>`;
  const big = m.status === 'at_dest' && !s.person;
  return statusBar('red') + redHead('Mission ' + m.id, 'p_go', 'home', `<span class="gz-idchip">${s.short}</span>`) + `<main class="gz-view gz-exec ${big ? 'big' : ''}" data-key="p-exec">
  <div class="gz-trk-steps">${pTimeline(m)}</div>
  ${m.status !== 'done' ? `<div class="gz-exec-map"><div class="mapbox">${mapSVG({ theme: pTheme(), mission: m, aspect: 390 / (big ? 180 : 260), pxWidth: 390, labels: !big, pad: big ? [16, 56, 16, 16] : [40, 40, 18, 12] })}</div><div class="pv-xpill" role="status"><i aria-hidden="true"></i><span>${idx < 3 ? 'Vers la collecte' : 'Vers la livraison'} · <b>${esc(zoneName(idx < 3 ? m.from : m.to))}</b></span></div></div>` : ''}
  <section class="gz-exec-card">
  ${m.status === 'done' ? '' : `<div class="gz-exec-h"><div><small class="num">Étape ${idx + 1} sur 7</small><h2>${EXEC_LABELS[idx]}</h2></div>${m.status !== 'done' ? `<div class="gz-eta r"><b class="num" data-eta="${m.id}">${etaMin(r)} min</b><span class="num" data-km="${m.id}">${km(r)}</span></div>` : ''}</div><div class="pv-xroute">${pRoute(zoneName(m.from), idx >= 3 ? 'Collecte faite' : 'Collecte', zoneName(m.to), 'Livraison · ' + km(m.km))}<span class="pv-xgain"><b class="num">${fmt(pilotNet(m))}</b><small>FCFA net</small></span></div>`}
  <div>${panel}</div>
  ${m.status !== 'done' ? `<div class="gz-drv small"><div class="gz-avatar sm">${initials(c?.name || 'Client')}</div><div class="grow"><b>${esc(c?.name || 'Client')}</b><span class="gz-rt">${s.name} · ${fcfa(m.price)} · ${payName(m.payment)}</span></div><button class="gz-round" data-a="p_call" aria-label="Appeler le client">${ic('phone', 'sm')}</button><button class="gz-round" data-a="p_sheet" data-t="chat" data-id="${m.id}" aria-label="Messages">${ic('chat', 'sm')}</button></div>
  <button class="gz-link c" data-a="p_sheet" data-t="incident" data-id="${m.id}">${ic('alert', 'sm')}Signaler un incident</button>` : ''}
  ${simNote()}<div class="gz-end s"></div></section></main>`;
}

/* ---------- portefeuille Zen ---------- */
function pWallet() {
  const p = me(); const w = PU().wallet; const packs = S.settings.packs;
  const tx = S.tx.filter(t => t.partnerId === p.id && t.type.startsWith('zen_'));
  const histMap = { buy: tx.filter(t => t.type === 'zen_buy'), use: tx.filter(t => t.type === 'zen_consume' || t.type === 'zen_reserve'), refund: tx.filter(t => t.type === 'zen_release') };
  const req = S.rechargeReq.filter(r => r.partnerId === p.id && r.status === 'pending');
  const lbl = { zen_buy: 'Recharge', zen_consume: 'Consommation', zen_reserve: 'Réservation', zen_release: 'Remboursement' };
  const plus = t => t.type === 'zen_buy' || t.type === 'zen_release';
  return statusBar() + `<main class="gz-view" data-key="p-wallet"><header class="gz-top plain"><h1 class="gz-title">Mes Zen</h1></header><div class="pad pv-wal">
  ${zenCard(p)}
  <p class="pv-fee">${ic('info', 'sm')}<span>Les Zen donnent accès aux missions. Ils sont distincts de vos revenus en FCFA.</span></p>
  ${req.map(r => `<div class="pv-note info pv-rq"><span class="pv-note-ic">${ic('clock', 'sm')}</span><span class="grow"><b>Recharge en agence en attente</b><span>Référence ${r.id} · ${byId(S.settings.packs, r.packId).zen} Zen. Présentez ce QR au guichet.</span></span></div>${secureQR('Z', r.id, byId(S.settings.packs, r.packId).price, r.ts, { px: 96, compact: true, title: 'Recharge ' + r.id, note: 'À présenter au guichet · usage unique' })}`).join('')}
  <div class="pv-sec"><h2>Recharger</h2><span class="pv-count-t">Paiement via LigdiCash</span></div>
  <div class="gz-packs">${packs.map(k => `<button class="gz-pack" role="radio" aria-checked="${w.pack === k.id}" data-a="p_pack" data-id="${k.id}"><span class="gz-pack-n"><b class="num">${k.zen}</b><span>Zen</span></span>${k.bonus ? `<span class="gz-pack-bonus">+${k.bonus} offerts</span>` : '<span class="gz-pack-bonus none">Sans bonus</span>'}${k.id === packs[packs.length - 1].id ? '<span class="pv-pack-best">Meilleur prix</span>' : ''}<strong class="num">${fcfa(k.price)}</strong><small class="num">${Math.round(k.price / (k.zen + (k.bonus || 0)))} FCFA par Zen</small></button>`).join('')}</div>
  <div class="gz-paylogos" aria-label="Moyens de paiement acceptés">${['orange', 'moov', 'wave'].map(payLogo).join('')}<span class="pay-logo cash">${ic('building')}</span><span class="pv-paycap">Orange Money, Moov Money, Wave ou en agence · via LigdiCash</span></div>
  <button class="btn gz-btn red block" data-a="p_sheet" data-t="buy">Payer ${fcfa(byId(packs, w.pack).price)}</button>
  <p class="gz-fine">Zen valables 12 mois, non convertibles en argent. Réservés à l’acceptation, consommés à la fin de la mission, rendus si le client ou GOZEN annule.</p>
  <div class="pv-sec"><h2>Historique</h2></div>
  <div class="seg gz-seg">${[['buy', 'Achats'], ['use', 'Consommations'], ['refund', 'Remboursements']].map(([k, l]) => `<button data-a="p_hist" data-v="${k}" aria-pressed="${w.hist === k}">${l}</button>`).join('')}</div>
  <div class="gz-list">${histMap[w.hist].map(t => `<button class="gz-row" data-a="p_sheet" data-t="txr" data-id="${t.id}"><span class="gz-row-ic ${plus(t) ? 'ok' : ''}">${ic(t.type === 'zen_buy' ? 'plus' : t.type === 'zen_release' ? 'refresh' : 'moto')}</span><span class="grow"><b>${lbl[t.type]}</b><span class="num">${esc(t.method || t.ref)} · ${dmy(t.ts)} ${hhmm(t.ts)}</span></span><b class="num ${plus(t) ? 'ok' : ''}">${plus(t) ? '+' : '−'}${t.zen}</b></button>`).join('') || pEmpty('bolt', 'Aucune opération', 'Vos recharges et consommations de Zen apparaîtront ici.')}</div>${simNote()}<div class="gz-end"></div></div></main>`;
}

/* ---------- pénalité en cours (litige ou annulation à la charge du pilote) ---------- */
function pDebtCard(p) {
  const left = debtLeft(p.id); if (!left) return '';
  const ds = debtsOf(p.id).filter(d => d.status === 'open'); const tot = ds.reduce((s, d) => s + d.amount, 0); const d0 = ds[ds.length - 1];
  return `<div class="gz-card gz-debt"><div class="row between"><span class="gz-tag bad">${ic('alert', 'sm')}Pénalité en cours</span><span class="gz-fine num">${ds.length} dossier${ds.length > 1 ? 's' : ''}</span></div>
  <b class="gz-debt-n num">${fcfa(left)}</b><span class="gz-fine">à rembourser à GOZEN · ${fcfa(d0.monthly)} par mois sur ${d0.months} mois</span>
  <div class="gz-debt-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((1 - left / tot) * 100)}"><i style="width:${Math.round((1 - left / tot) * 100)}%"></i></div>
  <p class="gz-fine">${esc(d0.reason)} (${esc(d0.ref)}). GOZEN a remboursé le client, frais LigdiCash compris. ${Math.round(PENALTY_HOLD * 100)} % de chaque gain est retenu jusqu’au solde.</p>
  <button class="btn gz-btn dark block" data-a="p_sheet" data-t="debtpay">Rembourser maintenant</button></div>`;
}

/* ---------- revenus ---------- */
function pEarnings() {
  const p = me(); const tab = PU().earnTab;
  const span = { day: 1, week: 7, month: 30, year: 365 }[tab] || 7;
  const rows = p.earn.filter(e => now() - e.ts < span * 86400000);
  const prev = p.earn.filter(e => now() - e.ts >= span * 86400000 && now() - e.ts < 2 * span * 86400000).reduce((s, e) => s + e.net, 0);
  const gross = rows.reduce((s, e) => s + e.gross, 0), com = rows.reduce((s, e) => s + e.commission + (e.fee || 0), 0), fees = rows.reduce((s, e) => s + (e.fee || 0), 0);
  const net = gross - com; const nRides = rows.reduce((x, e) => x + (e.n || 1), 0); const dlt = prev ? Math.round((net - prev) / prev * 100) : null; const dAmt = net - prev;
  let vals, lbls;
  if (tab === 'day') { vals = [7, 9, 11, 13, 15, 17, 19].map(h => rows.filter(e => { const x = new Date(e.ts).getHours(); return x >= h && x < h + 2; }).reduce((s, e) => s + e.net, 0)); lbls = ['7 h', '9 h', '11 h', '13 h', '15 h', '17 h', '19 h']; }
  else if (tab === 'year') { const ms = [...Array(12)].map((_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (11 - i)); return d; }); vals = ms.map(d => p.earn.filter(e => { const x = new Date(e.ts); return x.getMonth() === d.getMonth() && x.getFullYear() === d.getFullYear(); }).reduce((s, e) => s + e.net, 0)); lbls = ms.map(d => d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '').slice(0, 4)); }
  else { const n = tab === 'week' ? 7 : 30; const days = [...Array(n)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1 - i)); return d; }); vals = days.map(d => p.earn.filter(e => new Date(e.ts).toDateString() === d.toDateString()).reduce((s, e) => s + e.net, 0)); lbls = days.map(d => tab === 'week' ? d.toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 3) : String(d.getDate())); }
  const avail = payoutAvailable(p); const pend = S.payouts.filter(x => x.partnerId === p.id && x.status === 'pending').reduce((s, x) => s + x.amount, 0);
  const per = { day: 'hier', week: 'la semaine passée', month: 'le mois passé', year: 'l’année passée' }[tab];
  const g = gross || 1; const seg = (v, c, l) => v > 0 ? `<i class="${c}" style="flex:${v / g}" title="${l}"></i>` : '';
  return statusBar('red') + `<main class="gz-view pv-earn" data-key="p-earn"><div class="gz-phead slim pv-ehead"><header class="gz-top red"><h1 class="gz-title light">Revenus</h1></header>
  <div class="seg gz-seg light">${[['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois'], ['year', 'Année']].map(([k, l]) => `<button data-a="p_earnTab" data-v="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>
  <small class="pv-ekick">Revenu net</small><div class="gz-bigamt num">${fmt(net)} <small>FCFA</small></div>
  <div class="pv-esub num"><span>${fmt(nRides)} course${nRides > 1 ? 's' : ''} · ${fcfa(nRides ? net / nRides : 0)} en moyenne</span>${dlt !== null && dAmt !== 0 ? `<span class="pv-delta ${dAmt >= 0 ? 'up' : 'down'}">${ic(dAmt >= 0 ? 'up' : 'down', 'sm')}${fcfa(Math.abs(dAmt))} de ${dAmt >= 0 ? 'plus' : 'moins'} que ${per} <small class="pv-dpct">(${dlt >= 0 ? '+' : '−'}${Math.abs(dlt)} %)</small></span>` : ''}</div></div>
  <div class="pad pv-earn-b"><section class="pv-chartc"><div class="pv-chartc-h"><span class="pv-chartc-t"><b>${tab === 'day' ? 'Par tranche de 2 heures' : tab === 'week' ? '7 derniers jours' : tab === 'year' ? '12 derniers mois' : '30 derniers jours'}</b><small class="num">Pointillé : moyenne de ${fmt(Math.round(vals.reduce((a, b) => a + b, 0) / vals.length))} FCFA</small></span><span><i aria-hidden="true"></i>${tab === 'day' ? 'Maintenant' : tab === 'year' ? 'Ce mois' : 'Aujourd’hui'}</span></div>${pChart(vals, lbls, { label: 'Revenus nets', h: tab === 'month' ? 160 : 176 })}</section>
  <section class="pv-split"><div class="pv-split-h"><b>Où va l’argent</b><span class="num">${fcfa(gross)} brut</span></div>
  <div class="pv-split-bar" aria-hidden="true">${seg(net, 'n', 'Net')}${seg(com - fees, 'c', 'Commission')}${seg(fees, 'f', 'Frais')}</div>
  <ul class="pv-split-l"><li><i class="n"></i><span>Pour vous, net</span><b class="num">${fcfa(net)}</b></li><li><i class="c"></i><span>Commission GOZEN, missions faites</span><b class="num">−${fcfa(com - fees)}</b></li><li><i class="f"></i><span>Frais LigdiCash</span><b class="num">−${fcfa(fees)}</b></li></ul></section>
  <section class="pv-wd"><div class="grow"><small>Disponible au retrait</small><b class="num">${fcfa(avail)}</b>${pend ? `<span class="num">${fcfa(pend)} en traitement</span>` : `<span>Frais de retrait LigdiCash : ${pct(dcashRate('out'))}</span>`}</div><button class="btn gz-btn pv-wd-btn" data-a="p_sheet" data-t="payout" ${avail >= 5000 ? '' : 'disabled'}>${ic('upload', 'sm')}Retirer</button></section>
  ${pDebtCard(p)}<p class="pv-fee">${ic('shield', 'sm')}<span>Le client paie à la commande. GOZEN garde l’argent et vous le verse dès que la mission est terminée.</span></p>
  <div class="pv-sec"><h2>Paiements reçus</h2></div>
  <div class="gz-list">${S.payouts.filter(x => x.partnerId === p.id).map(x => `<button class="gz-row" data-a="p_sheet" data-t="por" data-id="${x.id}" aria-label="Reçu du retrait ${x.id}">${payLogo({ 'Orange Money': 'orange', 'Moov Money': 'moov', Wave: 'wave' }[x.method] || 'orange')}<span class="grow"><b>${x.method}</b><span class="num">${x.id} · ${dmy(x.ts)}</span></span><span class="gz-row-r"><b class="num">${fcfa(x.amount)}</b><span class="gz-tag ${x.status === 'paid' ? 'ok' : 'warn'}">${x.status === 'paid' ? 'Payé' : 'En traitement'}</span></span></button>`).join('') || pEmpty('cash', 'Aucun paiement', 'Vos retraits apparaîtront ici.')}</div>${simNote()}<div class="gz-end"></div></div></main>`;
}

/* ---------- progression ---------- */
function pProgress() {
  const p = me();
  const badges = [['Premier trajet', p.missions >= 1, 'moto'], ['50 missions', p.missions >= 50, 'trophy'], ['100 missions', p.missions >= 100, 'trophy'], ['Pilote fiable', p.metrics.cancel <= .03, 'shield'], ['Excellence du service', p.rating >= 4.9, 'star'], ['1 an chez GOZEN', now() - p.joined > 365 * 86400000, 'clock']];
  const metrics = [['Taux de réussite', p.metrics.success], ['Ponctualité', p.metrics.punct], ['Satisfaction client', p.metrics.sat], ['Missions menées sans annulation', 1 - p.metrics.cancel]];
  return statusBar() + `<main class="gz-view" data-key="p-prog">${pBack('Progression', 'profile')}<div class="pad">
  ${pHero(pRing(Math.min(1, p.missions / 100), fmt(p.missions)), 'Missions terminées', p.missions >= 100 ? 'Badge 100 missions obtenu' : `Encore ${100 - p.missions} pour le badge 100 missions`, `${badges.filter(b => b[1]).length} badges sur ${badges.length} · ${fmt(p.points)} points fidélité`, '', 'ring')}
  <h3 class="gz-h3">Badges</h3><div class="gz-badges pv-badges">${badges.map(([l, ok, i]) => `<div class="gz-badgec ${ok ? '' : 'locked'}"><span>${ic(i)}</span>${l}</div>`).join('')}</div>
  <h3 class="gz-h3">Indicateurs</h3><div class="gz-card col" style="gap:14px">${metrics.map(([l, v]) => `<div><div class="row between small"><span>${l}</span><b class="num">${pct(v)}</b></div><div class="bar gz-bar-prog"><i style="width:${v * 100}%"></i></div></div>`).join('')}<div class="row between small"><span>Note client</span><b class="num">${String(p.rating).replace('.', ',')} / 5</b></div><div class="row between small"><span>Ancienneté</span><b class="num">${Math.floor((now() - p.joined) / 2592000000)} mois</b></div></div>
  <div class="pv-sec"><h2>Points fidélité</h2><span class="pv-count-t num">${fmt(p.points)} points</span></div>
  <p class="gz-fine">Distincts des Zen. Gagnés par la qualité de service, jamais par la vitesse.</p>
  <div class="gz-list">${[['Révision moto offerte', 500], ['Casque homologué neuf', 800], ['10 Zen offerts', 300], ['Gilet réfléchissant GOZEN', 150]].map(([l, c]) => `<div class="gz-row"><span class="gz-row-ic gold">${ic('gift')}</span><span class="grow"><b>${l}</b><span class="num">${c} points</span></span><button class="btn gz-btn xs ${p.points >= c ? 'dark' : 'outline'}" data-a="p_reward" data-c="${c}" data-l="${esc(l)}" ${p.points >= c ? '' : 'disabled'}>Échanger</button></div>`).join('')}</div>${simNote()}<div class="gz-end s"></div></div></main>`;
}

/* ---------- véhicule ---------- */
function pVehicles() {
  const p = me(); const avail = S.motos.filter(x => x.status === 'available'); const rental = S.rentals.find(r => r.partnerId === p.id && r.status !== 'ended'); const plan = PU().rentPlan || 'jour';
  return statusBar() + `<main class="gz-view" data-key="p-veh">${pBack('Mon véhicule', 'profile')}<div class="pad">
  ${pVehHead(p)}
  ${rental ? `<div class="gz-card gz-rental"><div class="row between"><b>Location ${rental.id}</b><span class="gz-tag ${rental.status === 'active' ? 'ok' : 'warn'}">${rental.status === 'active' ? 'Actif' : 'En attente agence'}</span></div><div class="kv"><span>Moto</span><b>${byId(S.motos, rental.motoId).model} · ${byId(S.motos, rental.motoId).plate}</b></div><div class="kv"><span>Formule</span><b>${rental.plan === 'jour' ? fcfa(S.settings.rentDay) + ' / jour' : fcfa(S.settings.rentWeek) + ' / semaine'}</b></div><div class="kv"><span>Prochaine échéance</span><b>${dmy(rental.nextDue)}</b></div><div class="kv"><span>Prochain entretien</span><b>dans ${byId(S.motos, rental.motoId).nextService} km</b></div>${rentalTrack(rental)}${rental.status === 'pending' ? `<button class="btn gz-btn outline block" data-a="p_rentCancel" data-id="${rental.id}">Annuler ma demande</button>` : ''}</div>` : ''}
  <h3 class="gz-h3">Louer une moto GOZEN</h3><p class="gz-fine">Entretien et assurance inclus. Caution ${fcfa(S.settings.deposit)}, rendue au retour du véhicule.</p>
  <div class="seg gz-seg" role="group" aria-label="Formule de location">${[['jour', fcfa(S.settings.rentDay) + ' par jour'], ['semaine', fcfa(S.settings.rentWeek) + ' par semaine']].map(([k, l]) => `<button data-a="p_rentPlan" data-v="${k}" aria-pressed="${plan === k}">${l}</button>`).join('')}</div>
  ${avail.map(x => `<div class="gz-row card"><span class="gz-row-ic">${ic('moto')}</span><span class="grow"><b>${x.model}</b><span class="num">${x.plate} · ${byId(S.agencies, x.agency).name} · ${fmt(x.km)} km</span></span><button class="btn gz-btn xs dark" data-a="p_rent" data-id="${x.id}" ${rental ? 'disabled' : ''}>Demander</button></div>`).join('')}
  <div class="gz-end s"></div></div></main>`;
}

function rentalTrack(r) {
  const steps = [['Demande envoyée', 'Votre demande est enregistrée', true], ['Réponse de l’agence', 'Sous 24 h, par SMS', true], ['Rendez-vous et caution', 'Au guichet, avec vos originaux', r.status === 'active'], ['Moto remise', 'Contrat signé, vous pouvez rouler', r.status === 'active']];
  const cur = steps.findIndex(x => !x[2]);
  return `<ol class="gz-rtrack" aria-label="Suivi du dossier de location">${steps.map(([l, s, ok], i) => `<li class="${ok ? 'done' : i === cur ? 'cur' : ''}"><span class="dot">${ok ? ic('check', 'sm') : ''}</span><span class="grow"><b>${l}</b><span>${s}${i === 0 ? ' · ' + dmy(r.start) : ''}</span></span></li>`).join('')}</ol>`;
}

/* ---------- disponibilité ---------- */
const HOURS = [...Array(34)].map((_, i) => String(5 + Math.floor(i / 2)).padStart(2, '0') + (i % 2 ? ':30' : ':00'));
const hourSel = (p, i, k, l) => `<select class="input sm num" aria-label="${l} ${AVAIL_DAYS[i]}" data-bind="partners.${S.partners.indexOf(p)}.avail.days.${i}.${k}">${HOURS.map(h => `<option ${availOf(p).days[i][k] === h ? 'selected' : ''}>${h}</option>`).join('')}</select>`;
function pAvail() {
  const p = me(); const a = availOf(p); const paused = a.pauseUntil > now(); const verified = p.status === 'active';
  const ZK = Object.keys(ZONES);
  return statusBar() + `<main class="gz-view" data-key="p-avail">${pBack('Disponibilité', 'profile')}<div class="pad">
  ${pHero(`<i class="pv-dotst ${paused ? 'pause' : p.online ? 'on' : ''}"></i>`, 'Statut actuel', paused ? 'En pause' : p.online ? 'Vous êtes en ligne' : 'Vous êtes hors ligne', verified ? (paused ? 'Fin prévue à ' + hhmm(a.pauseUntil) + ' · reprise possible à tout moment' : 'L’interrupteur En ligne est en haut de l’Accueil.') : 'Disponible après activation de votre compte en agence.', `<span class="pv-chip">${a.zones.length}/${ZK.length} zones</span>`, 'status ' + (p.online && !paused ? 'on' : ''))}
  <h3 class="gz-h3">Faire une pause</h3>
  <div class="gz-chips">${[[15, '15 min'], [30, '30 min'], [60, '1 heure']].map(([m, l]) => `<button class="gz-chip2" data-a="p_pause" data-v="${m}" ${verified ? '' : 'disabled'}>${l}</button>`).join('')}${paused ? `<button class="gz-chip2 on" data-a="p_pause" data-v="0">Reprendre</button>` : ''}</div>
  <h3 class="gz-h3">Planning de la semaine</h3>
  <div class="gz-list">${a.days.map((d, i) => `<div class="gz-row gz-day ${d.on ? '' : 'off'}"><button class="gz-switch sm ${d.on ? 'on' : ''}" role="switch" aria-checked="${d.on}" aria-label="${AVAIL_DAYS[i]}" data-a="p_day" data-i="${i}"><i></i></button><b class="grow" aria-hidden="true">${AVAIL_DAYS[i].slice(0, 3)}.</b>${d.on ? `<span class="gz-hours">${hourSel(p, i, 'from', 'Début')}<i>à</i>${hourSel(p, i, 'to', 'Fin')}</span>` : '<span class="gz-fine">Repos</span>'}</div>`).join('')}</div>
  <h3 class="gz-h3">Zones de travail</h3><p class="gz-fine">Vous ne voyez que les missions qui partent de ces quartiers.</p>
  <div class="gz-chips">${ZK.map(k => `<button class="gz-chip2 ${a.zones.includes(k) ? 'on' : ''}" data-a="p_zone" data-k="${k}" aria-pressed="${a.zones.includes(k)}">${a.zones.includes(k) ? ic('check', 'sm') : ''}${ZONES[k].name}</button>`).join('')}</div>
  <p class="gz-fine num">${a.zones.length} quartier${a.zones.length > 1 ? 's' : ''} sur ${ZK.length}. Le planning est indicatif : GOZEN ne vous met jamais en ligne à votre place.</p>
  ${simNote()}<div class="gz-end s"></div></div></main>`;
}

/* ---------- dossier et profil (Partner profil) ---------- */
const P_ST = { valid: ['Validé', 'ok'], renew: ['À renouveler', 'warn'], expired: ['Expiré', 'bad'], pending: ['En vérification', 'info'], refused: ['Refusé', 'bad'], missing: ['Non fourni', 'bad'] };
const pFdate = ts => new Date(ts).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const pfld = (id, l, k, ph = '', mode = '') => `<div class="field"><label for="${id}">${l}</label><input id="${id}" class="input" ${mode ? `inputmode="${mode}"` : ''} placeholder="${ph}" data-bind="ui.partner.draft.${k}" value="${esc(PU().draft?.[k] ?? '')}"></div>`;
const pRow = (i, l, s, r = '', attr = '') => `<${attr ? 'button' : 'div'} class="gz-row" ${attr}><span class="gz-row-ic">${ic(i)}</span><span class="grow"><b>${l}</b>${s ? `<span>${s}</span>` : ''}</span>${r}</${attr ? 'button' : 'div'}>`;
const pTag = (st) => `<span class="gz-tag ${P_ST[st][1]}">${P_ST[st][0]}</span>`;
const pTog = (on, l, a, k) => `<button class="gz-switch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="${l}" data-a="${a}" data-k="${k}"><i></i></button>`;
const pLink = (s, i, l, sub) => pRow(i, l, sub, ic('chev', 'sm'), `data-a="p_go" data-s="${s}"`);
const pScreen = (key, title, back, inner) => statusBar() + `<main class="gz-view" data-key="${key}">${pBack(title, back)}<div class="pad">${inner}${simNote()}<div class="gz-end s"></div></div></main>`;

function pDossier() {
  const p = me(); const f = pProfOf(p);
  const rows = Object.keys(PDOCS).map(k => { const x = f.docs[k]; const st = pDocState(x); return `<div class="gz-card gz-pdoc"><div class="row between"><span class="gz-row-ic">${ic(k === 'photo' ? 'camera' : 'idcard')}</span><span class="grow"><b>${PDOCS[k]}</b><span class="gz-fine num">${st === 'pending' ? 'En vérification par l’agence' : st === 'missing' ? 'À fournir en agence' : (st === 'expired' ? 'Expiré le ' : 'Expire le ') + pFdate(x.exp)}</span></span>${pTag(st)}</div><button class="btn gz-btn xs ${st === 'valid' || st === 'pending' ? 'pv-quiet' : 'dark'} block" data-a="p_docOpen" data-k="${k}" aria-label="${st === 'missing' ? 'Ajouter' : 'Mettre à jour'} : ${PDOCS[k]}">${ic('camera', 'sm')}${st === 'missing' ? 'Ajouter la photo' : st === 'valid' || st === 'pending' ? 'Remplacer' : 'Mettre à jour maintenant'}</button></div>`; }).join('');
  const bad = Object.keys(PDOCS).filter(k => ['expired', 'renew'].includes(pDocState(f.docs[k]))).length;
  const nOk = Object.keys(PDOCS).filter(k => pDocState(f.docs[k]) === 'valid').length; const nAll = Object.keys(PDOCS).length;
  return pScreen('p-dos', 'Mes documents', p.status === 'active' ? 'profile' : 'home', `${pHero(pRing(nOk / nAll, nOk + '/' + nAll), 'Contrôlés par ' + esc(byId(S.agencies, p.agency).name), bad ? `${bad} document${bad > 1 ? 's' : ''} à mettre à jour` : 'Tout est à jour', `${nOk} validé${nOk > 1 ? 's' : ''} sur ${nAll}. Gardez-les valides pour continuer à rouler.`, '', 'ring')}${rows}<div class="hint">${ic('lock', 'sm')}<span>Documents chiffrés. Accès limité à votre agence.</span></div>`);
}
function pProfile() {
  const p = me(); const f = pProfOf(p); const ag = byId(S.agencies, p.agency); const mo = Math.floor((now() - p.joined) / 2592000000); const m = p.metrics;
  const st = p.status === 'active' ? ['Actif', 'ok'] : p.status === 'suspended' ? ['Suspendu', 'bad'] : ['En vérification', 'warn'];
  const nDoc = Object.keys(PDOCS).filter(k => ['expired', 'renew'].includes(pDocState(f.docs[k]))).length;
  const lv = pProfLevel(p.missions); const nx = [[50, 'Argent'], [100, 'Or'], [250, 'Platine']].find(([t]) => p.missions < t); const lo = nx ? ({ Argent: 0, Or: 50, Platine: 100 })[nx[1]] : 250;
  return statusBar('red') + `<main class="gz-view pv-prof" data-key="p-prof"><div class="gz-phead pv-phero"><header class="gz-top red"><h1 class="gz-title light">Profil</h1></header>
  <div class="pv-phero-id"><div class="gz-avatar lg" aria-hidden="true">${initials(p.name)}</div><div class="grow"><b>${esc(p.name)}</b><span class="num">ID ${p.id} · ${esc(ag.name)}</span><span class="pv-phero-t"><span class="pv-chip ${st[1]}">${st[0]}</span><span class="pv-chip gold">${ic('trophy', 'sm')}Niveau ${lv}</span></span></div></div>
  <div class="pv-lvl"><div class="pv-lvl-h"><span>${nx ? `Plus que <b class="num">${nx[0] - p.missions}</b> missions pour le niveau ${nx[1]}` : 'Niveau maximal atteint'}</span><span class="num">${p.missions}${nx ? ' / ' + nx[0] : ''}</span></div><span class="pv-lvl-bar" role="progressbar" aria-label="Progression vers le niveau suivant" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${nx ? Math.round((p.missions - lo) / (nx[0] - lo) * 100) : 100}"><i style="transform:scaleX(${nx ? (p.missions - lo) / (nx[0] - lo) : 1})"></i></span></div></div>
  <div class="pad pv-prof-b"><div class="pv-pstats">${[[String(p.rating).replace('.', ','), 'Note', 'star'], [pct(f.accept), 'Acceptation', 'check'], [pct(m.punct), 'Ponctualité', 'clock'], [mo + ' mois', 'Ancienneté', 'heart']].map(([v, l, i]) => `<div><span aria-hidden="true">${ic(i, 'sm')}</span><b class="num">${v}</b><small>${l}</small></div>`).join('')}</div>
  <section class="pv-idqr">${secureQR('P', p.id, 0, p.joined, { px: 96, title: 'Badge Pilote · ' + p.id, note: 'Montrez ce QR à l’agence pour vous identifier' })}</section>
  <h3 class="gz-h3">Mon compte</h3><div class="gz-list">${pLink('pinfo', 'user', 'Informations personnelles', 'Téléphone, email, adresse, urgence')}${pLink('dossier', 'idcard', 'Documents', nDoc ? nDoc + ' à mettre à jour' : 'Tous à jour')}${pLink('vehicles', 'moto', 'Mes véhicules et location', esc((f.vehicles[0].brand + ' ' + f.vehicles[0].model).trim()))}${pLink('ppay', 'wallet', 'Compte de retrait', esc(f.pay.method) + ' · ' + f.pay.number)}</div>
  <h3 class="gz-h3">Activité</h3><div class="gz-list">${pLink('pperf', 'star', 'Performance et récompenses', 'Avis, objectifs, badges, points')}${pLink('ptrain', 'trophy', 'Formation', 'Modules et progression')}${pLink('availability', 'clock', 'Disponibilité et zones', 'Pause, planning, quartiers')}</div>
  <h3 class="gz-h3">Apparence</h3><div class="gz-list">${themeSeg('partner')}${fxRows('partner')}</div>
  <h3 class="gz-h3">Sécurité et aide</h3><div class="gz-list">${pLink('psec', 'shield', 'Sécurité', 'Appareils, code PIN, biométrie')}${pLink('ppriv', 'lock', 'Confidentialité', 'Position, données, offres')}${pLink('phelp', 'help', 'Aide et signalement', 'Agence, accident, paiement')}</div>
  <div class="gz-act2 pv-out"><button class="btn gz-btn outline" data-a="lockApp" data-app="partner">${ic('lock', 'sm')}Verrouiller</button><button class="btn gz-btn outline" data-a="p_logout">${ic('logout', 'sm')}Se déconnecter</button></div>${simNote()}${akenCredit(true)}<div class="gz-end"></div></div></main>`;
}
function pInfo() {
  const p = me(); const f = pProfOf(p);
  return pScreen('p-info', 'Informations personnelles', 'profile', `${pHero(`<span class="gz-avatar">${initials(p.name)}</span>`, 'Compte vérifié par SMS', esc(p.name), `<span class="num">${esc(f.phone)}</span> · ${esc(f.lang)}`, '', 'av')}<div class="pv-info">${[['phone', 'Téléphone', `<span class="num">${esc(f.phone)}</span>`, ''], ['clock', 'Naissance', `<span class="num">${esc(f.birth)}</span>`, ''], ['sms', 'Email', esc(f.email), 'w'], ['pin', 'Adresse', esc(f.addr), 'w'], ['chat', 'Langue', esc(f.lang), 'w']].map(([i, l, v, w]) => `<div class="pv-info-i ${w}"><span class="pv-info-ic" aria-hidden="true">${ic(i, 'sm')}</span><small>${l}</small><b>${v}</b></div>`).join('')}</div>
  <button class="btn gz-btn dark block" data-a="p_sheet" data-t="info">${ic('pen', 'sm')}Modifier mes informations</button>
  <h3 class="gz-h3">Contacts d’urgence</h3><p class="gz-fine">Prévenus par votre agence en cas d’accident grave.</p>
  <div class="gz-list">${f.emerg.map(c => `<div class="gz-row"><span class="gz-row-ic">${ic('heart')}</span><span class="grow"><b>${esc(c.name)}</b><span class="num">${esc(c.rel)} · ${esc(c.phone)}</span></span><button class="gz-icbtn" data-a="p_emDel" data-id="${c.id}" aria-label="Supprimer ${esc(c.name)}">${ic('x', 'sm')}</button></div>`).join('') || '<p class="gz-fine">Aucun contact.</p>'}</div>
  ${f.emerg.length < 3 ? `<button class="btn gz-btn outline block" data-a="p_sheet" data-t="emerg">${ic('plus', 'sm')}Ajouter un contact</button>` : ''}`);
}
function pPay() {
  const p = me(); const f = pProfOf(p); const lg = { 'Orange Money': 'orange', 'Moov Money': 'moov', Wave: 'wave' };
  const list = S.payouts.filter(x => x.partnerId === p.id && x.status === 'paid');
  return pScreen('p-pay', 'Compte de retrait', 'profile', `${pHero(payLogo(lg[f.pay.method]), 'Vos revenus arrivent ici', esc(f.pay.method), `<span class="num">+223 ${f.pay.number}</span>`, '<span class="pv-chip ok">Vérifié</span>', 'logo')}<button class="btn gz-btn outline block" data-a="p_sheet" data-t="payacct">${ic('pen', 'sm')}Changer de compte</button><p class="pv-fee">${ic('info', 'sm')}<span>Chaque retrait passe par LigdiCash : frais de ${pct(dcashRate('out'))} (taux démo), affichés avant de confirmer. Vos retraits se font depuis l’onglet Revenus.</span></p>
  <div class="pv-tiles"><div><b class="num">${list.length}</b><small>retrait${list.length > 1 ? 's' : ''} effectué${list.length > 1 ? 's' : ''}</small></div><div><b class="num">${fmt(list.reduce((a, x) => a + x.amount, 0))}</b><small>FCFA versés au total</small></div></div>`);
}
function pPerf() {
  const p = me(); const f = pProfOf(p); const wk = S.missions.filter(m => m.partnerId === p.id && m.status === 'done' && (m.doneAt || 0) > now() - 7 * 86400000).length;
  const goals = [['Missions cette semaine', Math.max(wk, 3), 15], ['Note client d’au moins 4,8', Math.min(p.rating, 5) * 10, 48], ['Aucune annulation', Math.round((1 - p.metrics.cancel) * 100), 100]];
  const badges = [['Premier trajet', p.missions >= 1, 'moto'], ['50 missions', p.missions >= 50, 'trophy'], ['Pilote fiable', p.metrics.cancel <= .03, 'shield'], ['Excellence', p.rating >= 4.9, 'star']];
  return pScreen('p-perf', 'Performance', 'profile', `${pHero(`<b class="num">${String(p.rating).replace('.', ',')}</b>`, 'Note moyenne des clients', `<span class="gz-stars" aria-label="${p.rating} sur 5">${'★'.repeat(Math.round(p.rating))}${'☆'.repeat(5 - Math.round(p.rating))}</span>`, `${p.reviews} avis · acceptation ${pct(f.accept)} · ponctualité ${pct(p.metrics.punct)}`, '', 'score')}
  <h3 class="gz-h3">Objectifs de la semaine</h3><div class="gz-card col" style="gap:14px">${goals.map(([l, c, t]) => `<div><div class="row between small"><span>${l}</span><b class="num">${l.startsWith('Missions') ? c + ' / ' + t : c >= t ? 'Atteint' : 'En cours'}</b></div><div class="bar gz-bar-prog" role="progressbar" aria-label="${l}" aria-valuenow="${Math.min(100, c / t * 100) | 0}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.min(100, c / t * 100)}%"></i></div></div>`).join('')}</div>
  <h3 class="gz-h3">Avis récents</h3><div class="gz-list">${f.reviews.map(r => `<div class="gz-row gz-rev"><span class="gz-avatar sm">${initials(r.who)}</span><span class="grow"><b>${esc(r.who)} <span class="gz-stars" aria-label="${r.r} sur 5">${'★'.repeat(r.r)}${'☆'.repeat(5 - r.r)}</span></b><span>« ${esc(r.text)} »</span></span><span class="gz-fine num">${dmy(r.ts)}</span></div>`).join('')}</div>
  <div class="gz-list pv-gap">${pLink('progress', 'trophy', 'Badges, points et récompenses', fmt(p.points) + ' points · ' + badges.filter(b => b[1]).length + ' badges sur 6')}</div>`);
}
function pTrain() {
  const f = pProfOf(me()); const done = PTRAIN.filter(t => f.train[t[0]] >= t[2]).length;
  return pScreen('p-train', 'Formation', 'profile', `${pHero(pRing(done / PTRAIN.length, done + '/' + PTRAIN.length), 'Parcours du Pilote', done >= PTRAIN.length ? 'Formation terminée' : `${PTRAIN.length - done} formation${PTRAIN.length - done > 1 ? 's' : ''} à finir`, 'Chaque module dure environ 5 minutes. Gratuit, à votre rythme.', '', 'ring')}${PTRAIN.map(([id, n, tot, sub]) => { const c = f.train[id]; const ok = c >= tot; return `<div class="gz-card"><div class="row between"><div><b>${n}</b><span class="gz-fine" style="display:block">${sub}</span></div><span class="gz-tag ${ok ? 'ok' : c ? 'warn' : ''}">${ok ? 'Terminé' : c ? 'En cours' : 'À commencer'}</span></div><div class="bar gz-bar-prog" role="progressbar" aria-label="${n}" aria-valuenow="${c}" aria-valuemin="0" aria-valuemax="${tot}"><i style="width:${c / tot * 100}%"></i></div><div class="row between"><span class="gz-fine num">${c} / ${tot} modules</span>${ok ? '' : `<button class="btn gz-btn xs dark" data-a="p_train" data-id="${id}">${c ? 'Continuer' : 'Commencer'}</button>`}</div></div>`; }).join('')}`);
}
function pSec() {
  const p = me(); const f = pProfOf(p);
  const lv = (f.pin.on ? 1 : 0) + (f.bio ? 1 : 0) + 1;
  return pScreen('p-sec', 'Sécurité', 'profile', `${pHero(ic('shield', 'lg'), 'Protection du compte', lv === 3 ? 'Compte bien protégé' : 'Protection à renforcer', `Code SMS${f.pin.on ? ', code PIN' : ''}${f.bio ? ', biométrie' : ''} · ${f.devices.length} appareil${f.devices.length > 1 ? 's' : ''}`, `<span class="pv-chip ${lv === 3 ? 'ok' : 'warn'}">${lv} sur 3</span>`, 'sec')}<h3 class="gz-h3">Connexion</h3><div class="gz-list">
  <div class="gz-row"><span class="gz-row-ic ok">${ic('lock')}</span><span class="grow"><b>Code PIN</b><span>${f.pin.on ? 'Activé' + (f.pin.ts ? ' · changé le ' + pFdate(f.pin.ts) : '') : 'Désactivé'}</span></span>${pTog(f.pin.on, 'Code PIN', 'p_tog', 'pin')}</div>
  ${pRow('pen', 'Changer mon code PIN', '', ic('chev', 'sm'), 'data-a="p_sheet" data-t="pin"')}
  <div class="gz-row"><span class="gz-row-ic ok">${ic('shield')}</span><span class="grow"><b>Biométrie (simulée)</b><span>Empreinte ou visage, pour se connecter et retirer</span></span>${pTog(f.bio, 'Biométrie', 'p_tog', 'bio')}</div></div>
  <h3 class="gz-h3">Appareils connectés</h3><div class="gz-list">${f.devices.map(d => `<div class="gz-row"><span class="gz-row-ic">${ic('phone')}</span><span class="grow"><b>${esc(d.name)}</b><span>${d.cur ? 'Cet appareil · en ligne' : 'Dernière activité ' + dmy(d.ts)}</span></span>${d.cur ? '<span class="gz-tag ok">Actuel</span>' : `<button class="btn gz-btn xs outline" data-a="p_devOut" data-id="${d.id}" aria-label="Déconnecter ${esc(d.name)}">Déconnecter</button>`}</div>`).join('')}</div>`);
}
function pPriv() {
  const p = me(); const f = pProfOf(p);
  const t = [['Partage de position', 'Seulement en ligne et en mission. Conservé ' + S.settings.gpsRetention + ' jours.', p.consent, 'consent'], ['Offres et conseils GOZEN', 'Messages sur les récompenses et les formations.', f.consent2.offers, 'offers'], ['Statistiques partagées avec l’agence', 'Note, ponctualité et missions.', f.consent2.stats, 'stats']];
  return pScreen('p-priv', 'Confidentialité', 'profile', `${pHero(ic('lock', 'lg'), 'Vos données vous appartiennent', 'GOZEN ne vend jamais vos données', `${t.filter(x => x[2]).length} partage${t.filter(x => x[2]).length > 1 ? 's' : ''} actif${t.filter(x => x[2]).length > 1 ? 's' : ''} sur ${t.length} · documents chiffrés`, '', 'sec')}<div class="gz-list">${t.map(([l, s, on, k]) => `<div class="gz-row"><span class="grow"><b>${l}</b><span>${s}</span></span>${pTog(on, l, 'p_tog', k)}</div>`).join('')}</div>
  <h3 class="gz-h3">Mes données</h3><button class="btn gz-btn outline block" data-a="p_dataReq">${ic('upload', 'sm')}Demander une copie de mes données</button><p class="pv-fee">${ic('info', 'sm')}<span>Vos documents sont vus seulement par votre agence. Copie envoyée sous 7 jours.</span></p>
  <h3 class="gz-h3">Documents légaux</h3><div class="gz-list">${[['doc', 'Conditions d’utilisation', 'conditions'], ['shield', 'Politique de confidentialité', 'confidentialite'], ['x', 'Suppression de compte : la règle', 'suppression-compte']].map(([i, l, u]) => `<a class="gz-row" href="/legal/${u}.html" target="_blank" rel="noopener"><span class="gz-row-ic">${ic(i)}</span><span class="grow"><b>${l}</b></span>${ic('chev', 'sm')}</a>`).join('')}</div>
  <h3 class="gz-h3">Supprimer mon compte</h3>${f.delAt ? `<div class="gz-pwarn" role="alert">${ic('alert', 'sm')}<span>Suppression prévue le ${pFdate(f.delAt)}. Vous pouvez encore l’annuler.</span></div><button class="btn gz-btn outline block" data-a="p_delCancel">Annuler la suppression</button>` : `<button class="btn gz-btn outline block" data-a="p_sheet" data-t="pdel">${ic('x', 'sm')}Supprimer mon compte</button><p class="pv-fee">${ic('info', 'sm')}<span>Compte, documents et position effacés sous 30 jours. Les reçus de paiement sont gardés le temps exigé par la loi.</span></p>`}`);
}
function pHelp() {
  const p = me(); const ag = byId(S.agencies, p.agency);
  return pScreen('p-help', 'Aide et signalement', 'profile', `${pHero(ic('building', 'lg'), 'Votre agence GOZEN', esc(ag.name), `<span class="num">${esc(ag.phone)}</span> · ${esc(ag.hours)}`, `<button class="pv-call" data-a="p_call" aria-label="Appeler ${esc(ag.name)}">${ic('phone')}</button>`, 'agency')}
  <h3 class="gz-h3">Signaler un problème</h3><div class="gz-list">${Object.entries(PHELP).map(([k, l]) => pRow(k === 'accident' ? 'alert' : k === 'paiement' ? 'wallet' : k === 'bloque' ? 'lock' : k === 'colis' ? 'box' : 'user', l, '', ic('chev', 'sm'), `data-a="p_sheet" data-t="report" data-id="${k}"`)).join('')}</div><div class="pv-gate">${ic('alert', 'sm')}<span><b>En cas de danger, appelez d’abord les secours</b> : police 17, pompiers 18, SAMU 15. Puis prévenez votre agence.</span></div>`);
}
function pVehHead(p) {
  const f = pProfOf(p); const use = { perso: 'Véhicule personnel', location: 'Location GOZEN', autre: 'Autre véhicule' }[p.vehicle.type];
  return f.vehicles.map(v => { const ok = v.insp > now(); return `${pHero(ic('moto', 'lg'), use + ' · autorisé', esc((v.brand + ' ' + v.model).trim()), `<span class="num pv-plate">${esc(v.plate)}</span> ${esc(v.color)} · ${v.year}`, `<span class="pv-chip ${ok ? 'ok' : 'bad'}">${ok ? 'Inspection à jour' : 'Inspection à refaire'}</span>`, 'veh')}<div class="gz-card"><div class="kv"><span>Inspection valable jusqu’au</span><b class="num">${pFdate(v.insp)}</b></div><button class="btn gz-btn xs outline block" data-a="p_inspect" data-id="${v.id}">${v.inspBooked ? 'Rendez-vous pris' : 'Planifier une inspection'}</button></div>`; }).join('');
}

/* ---------- feuilles du profil ---------- */
const pDErr = () => PU().draftErr ? fieldErr(PU().draftErr) : '';
const PSHEETS = {
  cam: t => { const k = t.id; const shot = PU().camShot; const selfie = k === 'selfie'; const name = selfie ? 'Selfie de vérification' : (PA_DOCS.find(x => x[0] === k) || [k, k])[1];
    return `<h2 class="gz-h2">${name}</h2><p class="gz-fine">${selfie ? 'Placez votre visage dans l’ovale, à environ 30 cm, sans casque.' : 'Posez le document à plat dans le cadre. Évitez les reflets.'}</p>
    <div class="pv-cam ${selfie ? 'face' : 'doc'} ${shot ? 'shot' : ''}" role="img" aria-label="${shot ? 'Photo prise' : 'Aperçu de l’appareil photo (simulé)'}">${selfie ? FACE_SVG : paDocArt(k)}<span class="pv-cam-frame" aria-hidden="true"></span>${shot ? `<span class="pv-cam-ok">${ic('check')}</span>` : ''}</div>
    ${shot ? `<div class="gz-act2"><button class="btn gz-btn outline" data-a="p_camShot" data-v="0">Reprendre</button><button class="btn gz-btn red" data-a="p_camUse" data-k="${k}">Utiliser la photo</button></div>` : `<button class="btn gz-btn red block" data-a="p_camShot" data-v="1">${ic('camera', 'sm')}Prendre la photo</button>`}
    <p class="gz-fine c">Appareil photo simulé : aucune image n’est enregistrée.</p>`; },
  appt: (t, p) => { const ag = byId(S.agencies, p.agency); return `<h2 class="gz-h2">${p.appt ? 'Changer le rendez-vous' : 'Choisir un rendez-vous'}</h2><p class="gz-fine">${esc(ag.name)} · ouvert ${esc(ag.hours)}. Touchez un créneau libre pour le réserver.</p>${paSlots(ag.id, p.appt?.ts, PU().apDay, 'p_apptSet')}<p class="gz-fine c">Rappel par SMS la veille (simulé).</p>`; },
  info: (t, p) => { const d = PU().draft || {}; return `<h2 class="gz-h2">Mes informations</h2>${pfld('pi-ph', 'Téléphone', 'phone', '76 45 12 08', 'tel')}${pfld('pi-em', 'Email', 'email', 'nom@exemple.ml')}${pfld('pi-bi', 'Date de naissance (JJ/MM/AAAA)', 'birth', '14/03/1994', 'numeric')}${pfld('pi-ad', 'Adresse', 'addr', 'Quartier, rue')}<div class="field"><label for="pi-la">Langue</label><select id="pi-la" class="input" data-bind="ui.partner.draft.lang">${['Français', 'Bambara', 'Soninké', 'Peul'].map(l => `<option ${d.lang === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>${pDErr()}<button class="btn gz-btn red block" data-a="p_saveInfo">Enregistrer</button>`; },
  emerg: () => `<h2 class="gz-h2">Nouveau contact d’urgence</h2>${pfld('em-n', 'Nom', 'name', 'Fanta Diarra')}${pfld('em-r', 'Lien (épouse, frère, ami...)', 'rel', 'Épouse')}${pfld('em-p', 'Téléphone', 'phone', '66 10 20 30', 'tel')}${pDErr()}<button class="btn gz-btn red block" data-a="p_saveEm">Ajouter le contact</button>`,
  docup: (t) => { const ph = PU().draft?.photo; return `<h2 class="gz-h2">${PDOCS[t.id]}</h2><p class="gz-fine">Posez le document à plat, bien éclairé, sans reflet. Photo simulée.</p><div class="gz-camsim ${ph ? 'ok' : ''}" aria-hidden="true">${ic(ph ? 'check' : 'camera')}<span>${ph ? 'Photo prise' : 'Aperçu de la caméra'}</span></div><button class="btn gz-btn outline block" data-a="p_docPhoto">${ic('camera', 'sm')}${ph ? 'Reprendre la photo' : 'Prendre la photo'}</button>${pDErr()}<button class="btn gz-btn red block" style="margin-top:10px" data-a="p_docSend" data-k="${t.id}">Envoyer pour vérification</button>`; },
  payacct: () => { const d = PU().draft || {}; return `<h2 class="gz-h2">Compte de retrait</h2><div class="gz-list" role="radiogroup" aria-label="Moyen de retrait">${[['orange', 'Orange Money'], ['moov', 'Moov Money'], ['wave', 'Wave']].map(([lg, n]) => `<button class="gz-row" role="radio" aria-checked="${d.method === n}" data-a="p_dMethod" data-v="${n}">${payLogo(lg)}<span class="grow"><b>${n}</b></span><span class="radio" aria-hidden="true"></span></button>`).join('')}</div>${pfld('pa-n', 'Numéro du compte', 'number', '76 45 12 08', 'tel')}${pDErr()}<button class="btn gz-btn red block" data-a="p_savePay">Enregistrer</button><p class="gz-fine c">Simulation : aucun compte réel n’est relié.</p>`; },
  pdel: () => `<h2 class="gz-h2">Supprimer mon compte ?</h2><div class="gz-pwarn">${ic('alert', 'sm')}<span>Retirez d’abord vos revenus disponibles. Votre compte, vos documents et vos positions seront effacés après 30 jours. Vous pouvez annuler avant.</span></div>${pfld('pd-w', 'Tapez SUPPRIMER pour confirmer', 'word', 'SUPPRIMER').replace('class="input"', 'class="input" autocapitalize="characters" autocomplete="off"')}${pDErr()}<button class="btn gz-btn red block" data-a="p_delDo">Supprimer mon compte</button><button class="btn gz-btn outline block" style="margin-top:10px" data-a="p_closeSheet">Garder mon compte</button>${simNote()}`,
  locinfo: () => `<h2 class="gz-h2">Partage de votre position</h2><p class="gz-fine">GOZEN Pilote utilise votre position <b>même quand l’application est fermée ou en arrière-plan</b>, uniquement quand vous êtes en ligne ou en mission.</p><div class="gz-list">${[['pin', 'Recevoir les missions proches de vous'], ['moto', 'Permettre au client de suivre sa course'], ['shield', 'Vous aider en cas d’accident ou de litige']].map(([i, l]) => `<div class="gz-row"><span class="gz-row-ic">${ic(i)}</span><span class="grow"><b>${l}</b></span></div>`).join('')}</div><p class="pv-fee">${ic('info', 'sm')}<span>Hors ligne, rien n’est partagé. Positions gardées ${S.settings.gpsRetention} jours. Vous pouvez changer d’avis dans Profil, Confidentialité.</span></p><button class="btn gz-btn red block" data-a="p_locOk">J’accepte et je passe en ligne</button><button class="btn gz-btn outline block" style="margin-top:10px" data-a="p_closeSheet">Pas maintenant</button>${simNote()}`,
  pin: () => `<h2 class="gz-h2">Nouveau code PIN</h2><p class="gz-fine">4 chiffres. Ne le partagez jamais, même avec GOZEN.</p>${pfld('pn-1', 'Nouveau code', 'pin', '••••', 'numeric').replace('class="input"', 'class="input" type="password" maxlength="4" autocomplete="off"')}${pfld('pn-2', 'Confirmer le code', 'pin2', '••••', 'numeric').replace('class="input"', 'class="input" type="password" maxlength="4" autocomplete="off"')}${pDErr()}<button class="btn gz-btn red block" data-a="p_savePin">Enregistrer le code</button>`,
  report: (t) => `<h2 class="gz-h2">${PHELP[t.id]}</h2><p class="gz-fine">Décrivez en une phrase. Votre agence vous répond sous 24 h.</p>${pfld('rp-t', 'Ce qui s’est passé (facultatif)', 'text', 'Exemple : le client ne répond pas')}${pDErr()}<button class="btn gz-btn red block" data-a="p_sendReport" data-k="${t.id}">Envoyer le signalement</button>`,
};

/* ---------- feuilles ---------- */
function pSheet(t) {
  let h = '';
  if (t.type === 'bio') return sheetWrap(bioSheetHTML('partner', t.purpose, false), '');
  const p = me();
  if (PSHEETS[t.type]) return sheetWrap(PSHEETS[t.type](t, p), 'p_closeSheet');
  if (t.type === 'detail') {
    const m = byId(S.missions, t.id); if (!m) return '';
    const s = SERVICES[m.service]; const c = byId(S.clients, m.clientId);
    h = `<div class="gz-mcard-h"><span class="gz-tag red">${s.name}</span>${m.priority === 'urgent' ? '<span class="gz-tag urgent">Urgent</span>' : '<span class="gz-tag">Normale</span>'}</div><div class="pv-dhead"><div class="grow"><h2 class="gz-h2">${zoneName(m.from)} → ${zoneName(m.to)}</h2><div class="gz-fine num">${m.id} · ${VEHICLES[m.vehicle].name}</div></div><div class="pv-dgain"><b class="num">${fmt(pilotNet(m))}</b><small>FCFA net</small></div></div>
    <div class="pv-dk num"><div><b>${km(m.km)}</b><small>trajet</small></div><div><b>${etaMin(m.km)} min</b><small>environ</small></div><div><b>${zen(m.zenCost)}</b><small>accès</small></div></div>
    <div class="mapbox gz-mapcard">${mapSVG({ theme: pTheme(), mission: m, aspect: 350 / 150, pxWidth: 350, labels: false })}</div>
    <div class="gz-card flat"><div class="kv"><span>Montant brut</span><b>${fcfa(m.price)}</b></div><div class="kv"><span>Commission GOZEN (${pct(S.settings.commission)})</span><b>−${fcfa(m.commission)}</b></div><div class="kv"><span>Frais LigdiCash (${pct(dcashRate('in'))})</span><b>−${fcfa(m.feeIn ?? dcashFee(m.price))}</b></div><div class="kv"><span>Revenu net estimé</span><b class="ok">${fcfa(pilotNet(m))}</b></div><div class="kv"><span>Coût d’accès</span><b class="red">${zen(m.zenCost)}</b></div><div class="kv"><span>Paiement client</span><b class="gz-kvpay">${payLogo(m.payment)}${payName(m.payment)}</b></div><div class="kv"><span>Client</span><b>${esc(c ? c.name.split(' ')[0] + ' ' + (c.name.split(' ')[1] || ' ')[0] + '.' : 'Client')}</b></div></div>
    <p class="pv-fee">${ic('shield', 'sm')}<span>Le client a déjà payé par LigdiCash. GOZEN garde l’argent et vous le verse à la fin. La commission n’est prise que si la mission est faite.</span></p>
    ${m.note ? `<div class="hint">${ic('info', 'sm')}<span>${esc(m.note)}</span></div>` : ''}
    ${PU().acceptErr ? fieldErr(PU().acceptErr) : ''}
    ${PU().acceptErr && PU().needZen ? `<button class="btn gz-btn dark block" style="margin-bottom:8px" data-a="p_go" data-s="wallet">Recharger ${PU().needZen} Zen ou plus</button>` : ''}
    <div class="gz-act2"><button class="btn gz-btn outline" data-a="p_sheet" data-t="decline" data-id="${m.id}">Refuser</button><button class="btn gz-btn red" data-a="p_accept" data-id="${m.id}">Accepter · ${zen(m.zenCost)}</button></div><p class="gz-fine c num">Solde après réservation : ${fmt(zenAvail(p) - m.zenCost)} Zen. Refuser est sans pénalité.</p>`;
  }
  if (t.type === 'vreview') h = vrSheet('partner', PU().current, t.id, 'p', PU());
  if (t.type === 'buy') {
    const k = byId(S.settings.packs, PU().wallet.pack);
    h = `<h2 class="gz-h2">Recharger ${k.zen} Zen</h2><p class="gz-fine num">${fcfa(k.price)}${k.bonus ? ` · dont ${k.bonus} Zen offerts` : ''}</p>
    <div class="gz-list">${[['om', 'orange', 'Orange Money', '+223 ' + esc(p.phone.slice(5))], ['moov', 'moov', 'Moov Money', 'Compte Moov Money'], ['wave', 'wave', 'Wave', 'Application Wave'], ['agency', null, 'En agence GOZEN', 'Payez au guichet avec une référence']].map(([id, logo, l, s]) => `<button class="gz-row" data-a="p_buy" data-m="${id}">${logo ? payLogo(logo) : `<span class="pay-logo cash">${ic('building')}</span>`}<span class="grow"><b>${l}</b><span>${s}</span></span>${ic('chev', 'sm')}</button>`).join('')}</div>
    <div class="gz-card flat"><div class="kv"><span>Prix du pack</span><b class="num">${fcfa(k.price)}</b></div><div class="kv"><span>Dont frais LigdiCash (${pct(dcashRate('in'))}, taux démo)</span><b class="num">${fcfa(dcashFee(k.price))}</b></div><div class="kv total"><span>Total à payer</span><b class="num">${fcfa(k.price)}</b></div></div>
    <p class="gz-fine">Paiement simulé. Confirmation par ${paIOS() ? 'Face ID' : 'empreinte'} avant chaque achat.</p>`;
  }
  if (t.type === 'decline') h = `<h2 class="gz-h2">Pourquoi refuser ?</h2><p class="gz-fine">Un motif court nous aide à mieux vous proposer des missions. Aucune pénalité.</p><div class="gz-list">${['Trop loin de moi', 'Prix trop bas', 'Véhicule non adapté', 'Je ne suis plus disponible', 'Autre raison'].map(s => `<button class="gz-row" data-a="p_decline" data-s="${s}" data-id="${t.id}"><span class="grow"><b>${s}</b></span>${ic('chev', 'sm')}</button>`).join('')}</div>`;
  if (t.type === 'debtpay') {
    const left = debtLeft(p.id); const dv = PU().debtPay || (PU().debtPay = { amt: Math.min(left, debtsOf(p.id).find(d => d.status === 'open')?.monthly || left), method: 'Orange Money' });
    h = `<h2 class="gz-h2">Rembourser GOZEN</h2><p class="gz-fine num">Reste à rembourser : ${fcfa(left)}. Payer plus tôt arrête la retenue de 30 % sur vos gains.</p>
    <div class="gz-chips">${[...new Set([debtsOf(p.id).find(d => d.status === 'open')?.monthly, left].filter(v => v > 0 && v <= left))].map(v => `<button class="gz-chip2" aria-pressed="${dv.amt === v}" data-a="p_debtAmt" data-v="${v}">${v === left ? 'Tout · ' + fcfa(v) : 'Mensualité · ' + fcfa(v)}</button>`).join('')}</div>
    <div class="gz-list" role="radiogroup" aria-label="Moyen de paiement">${[['orange', 'Orange Money'], ['moov', 'Moov Money'], ['wave', 'Wave'], ['card', 'Carte bancaire']].map(([lg, n]) => `<button class="gz-row" role="radio" aria-checked="${dv.method === n}" data-a="p_debtMethod" data-v="${n}">${payLogo(lg)}<span class="grow"><b>${n}</b><span>Via LigdiCash</span></span><span class="radio"></span></button>`).join('')}</div>
    <p class="pv-fee">${ic('info', 'sm')}<span>Dont frais LigdiCash (${pct(dcashRate('in'))}, taux démo) : <b class="num">${fcfa(dcashFee(dv.amt))}</b>.</span></p>
    <button class="btn gz-btn red block" data-a="p_debtPay">Payer ${fcfa(dv.amt)}</button><p class="gz-fine c">Vous pouvez aussi payer en espèces dans une agence GOZEN. Simulation : aucun argent réel.</p>`;
  }
  if (t.type === 'payout') {
    const av = payoutAvailable(p); const w = PU().payout || (PU().payout = { amt: Math.min(av, 25000), method: 'Orange Money' });
    h = `<h2 class="gz-h2">Retirer mes revenus</h2><p class="gz-fine num">Disponible : ${fcfa(av)}. Retrait minimum 5 000 FCFA.</p>
    <div class="field"><label for="wd-a">Montant (FCFA)</label><input id="wd-a" class="input num" inputmode="numeric" data-bind="ui.partner.payout.amt" value="${esc(w.amt)}"></div>
    <div class="gz-chips">${[10000, 25000, av].filter((v, i, a) => v >= 5000 && v <= av && a.indexOf(v) === i).map(v => `<button class="gz-chip2" data-a="p_wdAmt" data-v="${v}" aria-pressed="${+w.amt === v}">${v === av ? 'Tout · ' + fmt(v) : fmt(v)}</button>`).join('')}</div>
    <div class="gz-list" role="radiogroup" aria-label="Moyen de retrait">${[['orange', 'Orange Money'], ['moov', 'Moov Money'], ['wave', 'Wave']].map(([lg, n]) => `<button class="gz-row" role="radio" aria-checked="${w.method === n}" data-a="p_wdMethod" data-v="${n}">${payLogo(lg)}<span class="grow"><b>${n}</b><span>+223 ${esc(p.phone.slice(5))}</span></span><span class="radio"></span></button>`).join('')}</div>
    <div class="gz-card flat"><div class="kv"><span>Frais LigdiCash (${pct(dcashRate('out'))})</span><b class="num">−${fcfa(dcashOutFee(parseInt(String(w.amt).replace(/\D/g, ''), 10) || 0))}</b></div><div class="kv total"><span>Vous recevez</span><b class="num ok">${fcfa(Math.max(0, (parseInt(String(w.amt).replace(/\D/g, ''), 10) || 0) - dcashOutFee(parseInt(String(w.amt).replace(/\D/g, ''), 10) || 0)))}</b></div></div>
    ${PU().payoutErr ? fieldErr(PU().payoutErr) : ''}
    <button class="btn gz-btn red block" data-a="p_payout">Demander le retrait</button><p class="gz-fine c">Simulation : aucun argent réel n’est versé. Face ID demandé.</p>`;
  }
  if (t.type === 'paying') h = `<div class="gz-paying"><div class="gz-radar sm" aria-hidden="true"><span></span><span></span><div class="gz-radar-core">${ic('wallet')}</div></div><h2 class="gz-h2 c">En attente de validation</h2><p class="gz-fine c">Composez votre code secret Mobile Money sur la demande reçue. Simulation : validation automatique.</p></div>`;
  if (t.type === 'txr') {
    const x = byId(S.tx, t.id);
    h = `<div class="gz-menu-h"><img src="assets/logo.svg" alt="GOZEN" width="96" height="21"><b class="num">Reçu ${x.id}</b></div><div class="gz-card flat"><div class="kv"><span>Opération</span><b>${{ zen_buy: 'Achat de Zen', zen_consume: 'Consommation', zen_reserve: 'Réservation', zen_release: 'Remboursement' }[x.type]}</b></div><div class="kv"><span>Zen</span><b>${x.zen}</b></div>${x.fcfa ? `<div class="kv"><span>Montant</span><b>${fcfa(x.fcfa)}</b></div>` : ''}<div class="kv"><span>Moyen / référence</span><b>${esc(x.method || x.ref)}</b></div>${x.by ? `<div class="kv"><span>Agent</span><b>${esc(x.by)}</b></div>` : ''}<div class="kv"><span>Date</span><b>${dmy(x.ts)} ${hhmm(x.ts)}</b></div>${x.note ? `<div class="kv"><span>Motif</span><b>${esc(x.note)}</b></div>` : ''}</div>${x.type === 'zen_buy' || x.type === 'zen_release' ? secureQR(x.type === 'zen_buy' ? 'Z' : 'B', x.id, x.fcfa || x.zen, x.ts, { px: 104, title: x.type === 'zen_buy' ? 'Reçu de vente de Zen' : 'Reçu de remboursement de Zen' }) : ''}<p class="gz-fine">Reçu de démonstration. Chaque opération est enregistrée dans un journal non modifiable.</p>`;
  }
  if (t.type === 'por') {
    const x = byId(S.payouts, t.id); if (!x) return '';
    h = `<div class="gz-menu-h"><img src="assets/logo.svg" alt="GOZEN" width="96" height="21"><b class="num">Reçu ${x.id}</b></div><div class="pv-rc-amt"><small>Montant retiré</small><b class="num">${fcfa(x.amount)}</b><span class="gz-tag ${x.status === 'paid' ? 'ok' : 'warn'}">${x.status === 'paid' ? 'Payé' : 'En traitement'}</span></div>
    <div class="gz-card flat"><div class="kv"><span>Vers</span><b class="gz-kvpay">${payLogo({ 'Orange Money': 'orange', 'Moov Money': 'moov', Wave: 'wave' }[x.method] || 'orange')}${esc(x.method)}</b></div><div class="kv"><span>Frais LigdiCash (${pct(dcashRate('out'))})</span><b class="num">${fcfa(dcashOutFee(x.amount))}</b></div><div class="kv"><span>Date</span><b class="num">${dmy(x.ts)} ${hhmm(x.ts)}</b></div></div>
    ${secureQR(x.status === 'paid' ? 'R' : 'C', x.id, x.amount, x.ts, { px: 104, title: 'Reçu de retrait', note: 'Signé par GOZEN · vérifiable en agence' })}<p class="gz-fine">Reçu de démonstration : aucun argent réel n’est versé.</p>`;
  }
  if (t.type === 'incident') h = `<h2 class="gz-h2">Signaler un incident</h2><p class="gz-fine">L’équipe opérations est alertée immédiatement.</p><div class="gz-list">${['Client ou destinataire injoignable', 'Adresse introuvable', 'Envoi endommagé', 'Panne du véhicule', 'Accident', 'Autre'].map(s => `<button class="gz-row" data-a="p_incident" data-s="${s}" data-id="${t.id}"><span class="grow"><b>${s}</b></span>${ic('chev', 'sm')}</button>`).join('')}</div>`;
  if (t.type === 'chat') {
    const m = byId(S.missions, t.id);
    h = `<h2 class="gz-h2">Messages</h2><div class="gz-chat">${m.chat.map(c => `<div class="msg ${c.from === 'partner' ? 'me' : ''}">${esc(c.text)}<small>${hhmm(c.ts)}</small></div>`).join('') || '<p class="small muted">Aucun message.</p>'}</div><div class="gz-quick">${['J’arrive dans 5 minutes', 'Je suis devant', 'Pouvez-vous descendre ?'].map(q => `<button class="gz-chip" data-a="p_chat" data-id="${m.id}" data-text="${q}">${q}</button>`).join('')}</div>`;
  }
  return sheetWrap(h, t.type === 'paying' ? '' : 'p_closeSheet');
}

/* ---------- actions ---------- */
/* inscription : création du dossier pilote, en une seule opération (tout ou rien) */
function paCreatePilot(a) {
  const d = phone8(a.phone); if (S.partners.some(x => phone8(x.phone) === d)) return { err: 'Ce numéro a déjà un compte Pilote.' };
  const ag = byId(S.agencies, a.agency); if (!ag || !a.slot) return { err: 'Rendez-vous en agence manquant.' };
  const n = Math.max(0, ...S.partners.map(x => +String(x.id).replace(/\D/g, '') || 0)) + 1; const id = 'P-' + String(n).padStart(2, '0');
  const z = ZONES[ag.zone] || Object.values(ZONES)[0]; const first = a.f.first.trim(); const name = first + ' ' + a.f.last.trim();
  const p = { id, name, first, phone: '+223 ' + paFmt(d), zone: ag.zone, pos: { x: z.x, y: z.y }, status: 'pending', online: false, agency: ag.id, rating: 0, reviews: 0, missions: 0, zen: 0, reserved: 0, points: 0, joined: now(), docs: { cni: 'pending', permis: 'pending', residence: 'missing', photo: 'pending', carte_grise: 'pending', assurance: 'pending' }, metrics: { success: 0, punct: 0, cancel: 0, sat: 0 }, vehicle: { type: a.v.own === 'rent' ? 'location' : 'perso', model: (a.v.brand + ' ' + (a.v.model || '')).trim(), plate: a.v.plate }, consent: true, earn: [], declined: [], appt: { ts: a.slot, agency: ag.id } };
  S.partners.push(p);
  const f = pProfOf(p); const op = paOp(d);
  Object.assign(f, { birth: a.f.birth, lang: 'Français', bio: !!a.bio, pin: { on: true, ts: now(), code: a.pin?.a || '' }, emerg: [], reviews: [], train: { secu: 0, service: 0, livr: 0 }, consent2: { offers: !!a.terms?.offers, stats: false }, pay: { method: op?.k === 'moov' ? 'Moov Money' : 'Orange Money', number: paFmt(d) }, devices: [{ id: 'D-1', name: (paIOS() ? 'iPhone' : 'Téléphone Android') + ' · Bamako', ts: now(), cur: true }] });
  Object.keys(f.docs).forEach(k => { f.docs[k] = { st: k === 'casier' ? 'missing' : 'pending', exp: now() + 365 * 86400000 }; });
  Object.assign(f.vehicles[0], { brand: a.v.brand, model: a.v.model || '', plate: a.v.plate, own: a.v.own, insp: now() });
  notify('partner:' + id, 'Dossier reçu', `Rendez-vous ${paDay(a.slot)} à ${hhmm(a.slot)}, ${ag.name}. Apportez vos originaux et votre moto.`, 'info', 'sms');
  if (typeof audit === 'function') audit('Inscription pilote reçue', name + ' · ' + ag.name, name);
  return { p };
}
function paSubmit() { const r = paCreatePilot(pa()); if (r.err) { toast('partner', r.err, 'bad'); PU().screen = 'login'; return commit(); } paLogin(r.p.id, 'Inscription'); }
/* session ouverte et tracée (simulé) */
function paLogin(id, how) {
  const u = PU(); const p = byId(S.partners, id); if (!p) return;
  u.current = id; u.authed = true; u.locked = false; u.sheet = null; u.screen = p.status === 'active' ? 'home' : 'review'; u.auth = { phone: '', otp: '', lang: pa().lang || 'fr', intent: 'login' }; u.ob = null;
  p.lastLogin = now();
  S.sec.sessions.unshift({ id: seq('SE'), who: p.name, app: 'GOZEN Pilote', device: (phoneMode() ? 'Téléphone' : 'Navigateur') + ' · Bamako', ts: now(), method: 'Code SMS + ' + how });
  commit(); toast('partner', how === 'Inscription' ? 'Dossier envoyé. Rendez-vous en agence pour l’activer.' : `Bonjour ${p.first || p.name.split(' ')[0]}. Connexion sécurisée.`);
}
Object.assign(A, {
  p_go: d => { PU().screen = d.s; PU().sheet = null; commit(); },
  p_logout: () => { PU().authed = false; PU().locked = false; PU().screen = 'login'; PU().sheet = null; PU().auth = { phone: '', otp: '', intent: 'login', lang: pa().lang || 'fr' }; commit(); },
  p_startOb: () => { A.p_auStart({ v: 'new' }); PU().screen = 'ob'; },
  p_auStart: d => { const lang = pa().lang || 'fr'; PU().auth = { phone: '', otp: '', intent: d.v === 'new' ? 'new' : 'login', lang }; PU().ob = { step: 1 }; PU().screen = d.v === 'new' ? 'lang' : 'login'; PU().sheet = null; commit(); },
  p_auGo: d => { const a = pa(); a.err = ''; a.errs = {}; a.uerr = ''; a.upin = ''; if (d.s === 'pin') a.pin = null; PU().screen = d.s; PU().sheet = null; commit(); },
  p_auSet: d => { pa()[d.k] = d.v; commit(); },
  p_soon: () => toast('partner', 'Traduction bientôt disponible. L’application reste en français pour l’instant.', 'info'),
  p_slide: (d, el) => { const car = el.closest('.pv-wel-car')?.querySelector('.gz-carousel'); if (car) car.scrollTo({ left: +d.i * car.clientWidth, behavior: REDUCED() ? 'auto' : 'smooth' }); },
  p_social: d => { pa().social = { p: d.v, email: d.v === 'Apple' ? 'pilote.demo@icloud.com' : 'pilote.demo@gmail.com' }; commit(); toast('partner', `Compte ${d.v} relié (simulé). Vérifiez maintenant votre numéro.`, 'info'); },
  p_socialOff: () => { pa().social = null; commit(); },
  p_demoLogin: d => { /* maquette : numéro, code SMS et PIN remplis d'un coup */
    PU().screen = 'login'; Object.assign(pa(), { phone: d.p, intent: 'login', err: '' }); A.p_sendOtp(); A.p_verifyOtp();
    if (PU().screen === 'unlock') for (const k of '2580') A.p_key({ v: k }, null);
  },
  p_sendOtp: () => {
    const a = pa(); const v = phone8(a.phone); const op = paOp(v);
    if (v.length !== 8) { a.err = 'Le numéro doit contenir 8 chiffres, par exemple 76 45 12 08.'; return commit(); }
    if (op && op.bad) { a.err = op.bad; return commit(); }
    Object.assign(a, { phone: paFmt(v), err: '', tries: 0, otp: '2580', sentAt: Date.now(), gen: (a.gen || 0) + 1 }); PU().screen = 'otp'; commit(); toast('partner', 'SMS simulé envoyé : code 2580', 'info');
  },
  p_resend: () => { const a = pa(); if (paLeft((a.sentAt || 0) + PA_WAIT * 1000)) return; Object.assign(a, { sentAt: Date.now(), otp: '', err: '', gen: (a.gen || 0) + 1 }); commit(); toast('partner', 'Nouveau code envoyé (simulé) : 2580', 'info'); },
  p_verifyOtp: () => {
    const a = pa(); if (paCur() !== 'otp' || PU().authed) return;
    if (paLeft(a.lockUntil)) return commit();
    a.otp = digits4(a.otp);
    if (a.otp.length < 4) { a.err = 'Saisissez les 4 chiffres du code.'; return commit(); }
    if (a.otp !== '2580') { a.tries = (a.tries || 0) + 1; a.otp = ''; a.gen = (a.gen || 0) + 1; S.sec.failed.unshift({ ts: now(), app: 'GOZEN Pilote', who: '+223 ' + a.phone, reason: 'Code SMS incorrect' });
      if (a.tries >= 3) { a.tries = 0; a.lockUntil = Date.now() + PA_LOCK * 1000; a.err = ''; } else a.err = `Code incorrect. ${3 - a.tries} essai${3 - a.tries > 1 ? 's' : ''} restant${3 - a.tries > 1 ? 's' : ''}.`;
      return commit(); }
    a.err = ''; const p = S.partners.find(x => phone8(x.phone) === phone8(a.phone));
    if (p) { const was = a.intent; Object.assign(a, { intent: 'login', pendingId: p.id, upin: '', uerr: '' }); PU().screen = 'unlock'; commit(); return toast('partner', was === 'new' ? 'Ce numéro a déjà un compte Pilote. Connectez-vous.' : 'Numéro vérifié', 'info'); }
    const was = a.intent; a.intent = 'new'; a.errs = {}; PU().screen = 'id'; commit(); toast('partner', was === 'login' ? 'Aucun compte avec ce numéro : créons votre dossier Pilote.' : 'Numéro vérifié', 'info');
  },
  p_key: d => {
    const u = PU(); const a = pa(); const mode = u.authed && u.locked ? 'lock' : paCur();
    const push = v => d.v === 'del' ? v.slice(0, -1) : (v + d.v).slice(0, 4);
    if (mode === 'unlock' || mode === 'lock') {
      const id = mode === 'lock' ? u.current : a.pendingId; const p = byId(S.partners, id); if (!p) return;
      a.upin = push(a.upin || ''); a.uerr = ''; if (a.upin.length < 4) return commit();
      const ok = a.upin === (pProfOf(p).pin?.code || '2580'); a.upin = '';
      if (!ok) { a.ufail = (a.ufail || 0) + 1; a.uerr = a.ufail >= 3 ? 'Code incorrect. Utilisez la biométrie ou demandez un nouveau code en agence.' : 'Code incorrect. Réessayez.'; S.sec.failed.unshift({ ts: now(), app: 'GOZEN Pilote', who: p.name, reason: 'Code PIN incorrect' }); return commit(); }
      a.ufail = 0; if (mode === 'lock') { u.locked = false; commit(); return toast('partner', 'Session déverrouillée'); }
      return paLogin(p.id, 'Code PIN');
    }
    if (mode !== 'pin') return;
    const pn = a.pin = Object.assign({ a: '', b: '', phase: 'a' }, a.pin); a.err = '';
    if (pn.phase === 'a') { pn.a = push(pn.a); if (pn.a.length === 4) { if (/^(\d)\1{3}$/.test(pn.a) || ['1234', '4321', '0123', '9876'].includes(pn.a) || (a.f?.birth || '').endsWith(pn.a)) { a.err = 'Code trop facile à deviner. Choisissez-en un autre.'; pn.a = ''; } else pn.phase = 'b'; } return commit(); }
    pn.b = push(pn.b); if (pn.b.length < 4) return commit();
    if (pn.b !== pn.a) { a.err = 'Les deux codes sont différents. Recommencez.'; a.pin = { a: '', b: '', phase: 'a' }; return commit(); }
    PU().screen = 'bio'; commit(); toast('partner', 'Code PIN créé');
  },
  p_unlockBio: () => { const u = PU(); const lock = u.authed && u.locked; const id = lock ? u.current : pa().pendingId; requireBio('partner', lock ? 'Déverrouiller GOZEN Pilote' : 'Se connecter à GOZEN Pilote', () => { if (lock) { u.locked = false; commit(); return; } paLogin(id, paIOS() ? 'Face ID' : 'Empreinte'); }); },
  p_pinForgot: () => toast('partner', 'Code oublié : un agent GOZEN le réinitialise en agence, sur présentation de votre pièce d’identité (simulé). Vous pouvez aussi utiliser la biométrie.', 'info'),
  p_vSet: d => { const a = pa(); a.v[d.k] = d.v; if (a.errs) a.errs[d.k] = ''; commit(); },
  p_cam: d => { PU().camShot = false; PU().sheet = { type: 'cam', id: d.k }; commit(); },
  p_camShot: d => { PU().camShot = d.v === '1'; commit(); },
  p_camUse: d => { const a = pa(); a.errs = a.errs || {}; if (d.k === 'selfie') { a.f.selfie = true; a.errs.selfie = ''; } else { (a.docs = a.docs || {})[d.k] = Date.now(); a.errs.docs = ''; } PU().sheet = null; PU().camShot = false; commit(); toast('partner', d.k === 'selfie' ? 'Selfie enregistré (simulé)' : 'Photo ajoutée et chiffrée (simulée)'); },
  p_agency: d => { const a = pa(); a.agency = d.v; a.slot = 0; a.day = a.day || 0; if (a.errs) a.errs.agency = ''; commit(); },
  p_apDay: d => { const u = PU(); if (u.authed) { u.apDay = +d.v; } else { pa().day = +d.v; } commit(); },
  p_slot: d => { const a = pa(); a.slot = +d.v; if (a.errs) a.errs.slot = ''; commit(); },
  p_term: d => { const a = pa(); a.terms = a.terms || {}; a.terms[d.k] = !a.terms[d.k]; a.err = ''; commit(); },
  p_auNext: () => {
    const a = pa(); const cur = paCur(); const e = a.errs = {}; a.err = '';
    if (cur === 'id') { const f = a.f || {}; const nm = /^[A-Za-zÀ-ÿ' -]{2,}$/;
      if (!nm.test((f.first || '').trim())) e.first = 'Écrivez votre prénom : au moins 2 lettres.';
      if (!nm.test((f.last || '').trim())) e.last = 'Écrivez votre nom de famille : au moins 2 lettres.';
      if (!pValidDmy(f.birth)) e.birth = 'Date invalide. Écrivez JJ/MM/AAAA, par exemple 14/03/1994.';
      else { const [dd, mm, yy] = f.birth.split('/').map(Number); const b18 = new Date(yy + 18, mm - 1, dd); if (b18 > new Date(now())) e.birth = 'Vous devez avoir au moins 18 ans pour devenir Pilote.'; }
      if (!f.selfie) e.selfie = 'Prenez le selfie de vérification.'; }
    if (cur === 'veh') { const v = a.v || {}; v.plate = String(v.plate || '').toUpperCase().replace(/\s+/g, ' ').trim();
      if (!v.brand) e.brand = 'Choisissez la marque de la moto.';
      if (!/^[A-Z0-9][A-Z0-9 -]{3,10}[A-Z0-9]$/.test(v.plate)) e.plate = 'Plaque invalide. Exemple : AB 4512 MD.';
      if (!v.own) e.own = 'Indiquez si la moto est à vous ou louée.'; }
    if (cur === 'docs') { const miss = PA_DOCS.filter(([k]) => !(a.docs || {})[k]).map(x => x[1]); if (miss.length) e.docs = 'Il manque : ' + miss.join(', ') + '.'; }
    if (cur === 'agency') { if (!a.agency) e.agency = 'Choisissez une agence.'; else if (!a.slot) e.slot = 'Choisissez un jour et une heure libres.'; }
    if (cur === 'terms' && !(a.terms?.charte && a.terms?.cgu)) a.err = 'Cochez la charte et les conditions pour continuer.';
    if (Object.values(e).some(Boolean) || a.err) { commit(); return setTimeout(() => document.querySelector('.gz-partner [aria-invalid="true"], .gz-partner .pv-au .err')?.focus?.(), 40); }
    const i = PA_NEW.indexOf(cur); PU().screen = PA_NEW[i + 1] || 'bio'; if (PU().screen === 'pin') a.pin = null; commit();
  },
  p_bioSetup: d => { const a = pa(); if (d.v === 'on') return requireBio('partner', `Activer ${paIOS() ? 'Face ID' : 'l’empreinte'} pour GOZEN Pilote`, () => { a.bio = true; paSubmit(); }); a.bio = false; paSubmit(); },
  p_apptSet: d => { const p = me(); p.appt = { ts: +d.v, agency: p.agency }; notify(pKey(), 'Rendez-vous confirmé', `${byId(S.agencies, p.agency).name}, ${paDay(+d.v)} à ${hhmm(+d.v)}.`, 'info', 'sms'); PU().sheet = null; commit(); toast('partner', 'Rendez-vous confirmé. Rappel par SMS la veille.'); },
  p_online: () => { const p = me(); if (p.status !== 'active') return; if (!p.online && !pProfOf(p).locOk) { PU().sheet = { type: 'locinfo' }; return commit(); } p.online = !p.online; commit(); toast('partner', p.online ? 'Vous êtes en ligne : position partagée pendant le service' : 'Vous êtes hors ligne', 'info'); },
  p_filter: d => { const f = PU().filters; if (d.k === 'urgent') f.urgent = !f.urgent; else f[d.k] = d.v; commit(); },
  p_resetFilters: () => { PU().filters = { type: 'all', urgent: false, sort: 'dist', zone: 'all' }; commit(); },
  p_detail: d => { PU().acceptErr = ''; PU().needZen = 0; PU().sheet = { type: 'detail', id: d.id }; commit(); },
  p_quickAccept: d => { PU().acceptErr = ''; PU().needZen = 0; PU().sheet = { type: 'detail', id: d.id }; A.p_accept(d); },
  p_accept: d => {
    const r = acceptMission(d.id, me().id);
    if (r.err) { PU().acceptErr = r.err === 'insufficient' ? `Solde insuffisant : il vous manque ${r.need} Zen pour cette mission.` : r.err; PU().needZen = r.need || 0; return commit(); }
    PU().sheet = null; PU().screen = 'exec'; PU().code = ''; PU().comment = ''; PU().execErr = ''; commit(); toast('partner', `Mission acceptée : ${zen(r.m.zenCost)} réservés`);
  },
  p_stage: d => { const m = byId(S.missions, d.id); if (m.partnerId !== me().id) return; setStage(m, d.s); commit(); },
  p_skip: d => { const m = byId(S.missions, d.id); m.progress = .999; },
  p_photo: d => { const pr = (PU().proof[d.id] ||= {}); pr[d.k] = true; const m = byId(S.missions, d.id); m.proof[d.k === 'pickup' ? 'pickupPhoto' : 'dropPhoto'] = true; commit(); toast('partner', 'Photo horodatée et géolocalisée (simulée)'); },
  p_scanQR: d => {
    const m = byId(S.missions, d.id); if (!m || m.partnerId !== me().id) return;
    const ref = m.id + '-' + m.otp; const tok = qrToken('L', ref, m.price, m.createdAt); const f = tok.split('.');
    if (!qrVerify(tok) || f[1] !== 'L' || f[2] !== ref) { PU().execErr = 'QR non reconnu : demandez le code de réception au destinataire.'; return commit(); }
    (PU().proof[m.id] ||= {}).scan = true; PU().code = m.otp; PU().execErr = ''; commit(); toast('partner', 'QR vérifié : code de réception rempli (scan simulé)');
  },
  p_clearSig: d => { const pr = PU().proof[d.id] || {}; pr.sig = null; const cv = document.getElementById('sigpad'); if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); commit(); },
  p_finish: d => {
    const m = byId(S.missions, d.id); if (m.partnerId !== me().id) return; const pr = PU().proof[d.id] || {};
    if (!SERVICES[m.service].person) {
      if (!pr.drop) { PU().execErr = 'Prenez la photo de livraison.'; return commit(); }
      if (digits4(PU().code) !== m.otp) { PU().execErr = 'Code de réception incorrect. Demandez-le au destinataire (il le voit dans GOZEN Client).'; return commit(); }
      if (!pr.sig) { PU().execErr = 'Faites signer le destinataire.'; return commit(); }
      m.proof = { pickupPhoto: true, dropPhoto: true, code: true, signature: pr.sig, signName: m.recipient.name || 'Destinataire', comment: PU().comment };
    }
    PU().execErr = ''; PU().lastDone = m.id; completeMission(m); commit(); toast('partner', `Mission terminée : +${fcfa(pilotNet(m))} net`);
  },
  p_pack: d => { PU().wallet.pack = d.id; commit(); },
  p_hist: d => { PU().wallet.hist = d.v; commit(); },
  p_buy: d => {
    const k = byId(S.settings.packs, PU().wallet.pack); const p = me();
    if (d.m === 'agency') { const r = { id: seq('RCH'), partnerId: p.id, packId: k.id, ts: now(), status: 'pending', agency: p.agency }; S.rechargeReq.unshift(r); PU().sheet = null; notify(pKey(), 'Référence de recharge créée', `${r.id} : présentez-la au guichet de ${byId(S.agencies, p.agency).name}.`, 'info'); commit(); return toast('partner', `Référence ${r.id} créée. Payez au guichet.`, 'info'); }
    const name = { om: 'Orange Money', moov: 'Moov Money', wave: 'Wave' }[d.m] || 'Orange Money'; const pre = { om: 'OM-', moov: 'MV-', wave: 'WV-' }[d.m] || 'OM-';
    requireBio('partner', `Autoriser l’achat de ${k.zen} Zen pour ${fcfa(k.price)} par ${name}`, () => {
      PU().sheet = { type: 'paying' }; commit();
      setTimeout(() => { creditZen(p.id, k, name, null, pre + Math.floor(10000 + Math.random() * 89999)); PU().sheet = null; PU().wallet.hist = 'buy'; commit(); toast('partner', `${k.zen} Zen ajoutés à votre solde`); }, 1700);
    });
  },
  p_earnTab: d => { if (!['day', 'week', 'month', 'year'].includes(d.v)) return; PU().earnTab = d.v; commit(); },
  p_wdAmt: d => { PU().payout.amt = +d.v; PU().payoutErr = ''; commit(); },
  p_wdMethod: d => { PU().payout.method = d.v; commit(); },
  p_debtAmt: d => { PU().debtPay.amt = +d.v; commit(); },
  p_debtMethod: d => { PU().debtPay.method = d.v; commit(); },
  p_debtPay: () => { const dv = PU().debtPay; requireBio('partner', `Autoriser le paiement de ${fcfa(dv.amt)} à GOZEN par ${dv.method}`, () => { const r = debtRepay(me().id, dv.amt, dv.method + ' · LigdiCash'); PU().sheet = null; PU().debtPay = null; commit(); toast('partner', r.err || `Paiement reçu : ${fcfa(dv.amt)}. Merci.`, r.err ? 'bad' : 'ok'); }); },
  p_payout: () => {
    const w = PU().payout; const amt = parseInt(String(w.amt).replace(/\D/g, ''), 10) || 0;
    const chk = requestPayoutCheck(me(), amt); if (chk) { PU().payoutErr = chk; return commit(); }
    PU().payoutErr = '';
    requireBio('partner', `Autoriser un retrait de ${fcfa(amt)} vers ${w.method}`, () => { const r = requestPayout(me().id, amt, w.method); if (r.err) { PU().payoutErr = r.err; return commit(); } PU().sheet = null; PU().payout = null; commit(); toast('partner', `Retrait de ${fcfa(amt)} en traitement`); });
  },
  p_reward: d => { me().points -= +d.c; commit(); toast('partner', `« ${d.l} » réservé. Retrait en agence.`); },
  p_rent: d => { const r = requestRental(me().id, d.id, PU().rentPlan || 'jour'); commit(); toast('partner', r.err || 'Demande de location envoyée à l’agence', 'info'); },
  p_rentPlan: d => { PU().rentPlan = d.v; commit(); },
  p_rentCancel: d => { cancelRental(d.id); commit(); toast('partner', 'Demande de location annulée', 'info'); },
  p_decline: d => { const r = declineMission(d.id, me().id, d.s); PU().sheet = null; if (!r.err) PU().filters.type = PU().filters.type; commit(); toast('partner', r.err || 'Mission refusée. Retrouvez-la dans « Refusées ».', 'info'); },
  p_undecline: d => { restoreMission(d.id, me().id); commit(); toast('partner', 'Mission remise dans votre liste', 'info'); },
  p_pause: d => { setPause(me().id, +d.v); commit(); toast('partner', +d.v ? `Pause de ${d.v} minutes. Vous êtes hors ligne.` : 'Pause terminée. Vous êtes en ligne.', 'info'); },
  p_day: d => { const x = availOf(me()).days[+d.i]; x.on = !x.on; commit(); },
  p_zone: d => { const a = availOf(me()); const i = a.zones.indexOf(d.k); if (i >= 0) { if (a.zones.length === 1) return toast('partner', 'Gardez au moins un quartier', 'info'); a.zones.splice(i, 1); } else a.zones.push(d.k); commit(); },
  p_upload: d => { const p = me(); p.docs[d.k] = 'pending'; if (p.docNotes) delete p.docNotes[d.k]; commit(); toast('partner', 'Nouveau document envoyé pour vérification'); },
  p_call: () => toast('partner', 'Appel simulé via numéro masqué', 'info'),
  p_sheet: d => { PU().sheet = { type: d.t, id: d.id }; commit(); },
  p_closeSheet: () => { PU().sheet = null; commit(); },
  p_chat: d => { const m = byId(S.missions, d.id); m.chat.push({ from: 'partner', text: d.text, ts: now() }); notify('client:' + m.clientId, 'Message du pilote', d.text, 'info'); commit(); },
  p_incident: d => { const m = byId(S.missions, d.id); S.tickets.unshift({ id: seq('TK'), type: 'incident', from: 'partner', who: me().name, missionId: m.id, subject: d.s, status: 'open', ts: now() }); PU().sheet = null; commit(); toast('partner', 'Incident transmis au centre d’opérations'); },
});

/* actions du profil (Partner profil) : l’interface appelle ops.js, puis commit() */
Object.assign(A, {
  p_docOpen: d => { PU().draft = { photo: false }; PU().draftErr = ''; PU().sheet = { type: 'docup', id: d.k }; commit(); },
  p_docPhoto: () => { PU().draft.photo = true; PU().draftErr = ''; commit(); toast('partner', 'Photo prise (simulée)', 'info'); },
  p_docSend: d => { const r = pProfDocUpdate(me(), d.k, PU().draft?.photo); if (r.err) { PU().draftErr = r.err; return commit(); } PU().sheet = null; commit(); toast('partner', 'Document envoyé : vérification sous 24 h'); },
  p_saveInfo: () => { const r = pProfSave(me(), PU().draft); if (r.err) { PU().draftErr = r.err; return commit(); } PU().sheet = null; commit(); toast('partner', 'Informations enregistrées'); },
  p_saveEm: () => { const r = pProfEmergency(me(), PU().draft); if (r.err) { PU().draftErr = r.err; return commit(); } PU().sheet = null; commit(); toast('partner', 'Contact ajouté'); },
  p_emDel: d => { pProfEmergencyDel(me(), d.id); commit(); toast('partner', 'Contact supprimé', 'info'); },
  p_dMethod: d => { PU().draft.method = d.v; commit(); },
  p_savePay: () => { const r = pProfPayAcct(me(), PU().draft.method, PU().draft.number); if (r.err) { PU().draftErr = r.err; return commit(); } PU().sheet = null; commit(); toast('partner', 'Compte de retrait mis à jour'); },
  p_payNow: () => { PU().screen = 'earnings'; PU().sheet = { type: 'payout' }; commit(); },
  p_train: d => { const r = pProfTrain(me(), d.id); commit(); toast('partner', r.err || 'Module terminé', r.err ? 'info' : undefined); },
  p_inspect: d => { const r = pProfInspect(me(), d.id); commit(); toast('partner', r.err || 'Rendez-vous d’inspection pris (simulé)'); },
  p_savePin: () => { const D = PU().draft; const r = pProfPin(me(), D.pin, D.pin2); if (r.err) { PU().draftErr = r.err; return commit(); } PU().sheet = null; commit(); toast('partner', 'Code PIN modifié'); },
  p_theme: () => { PU().theme = pTheme() === 'dark' ? 'light' : 'dark'; commit(); },
  p_tog: d => { pProfToggle(me(), d.k); commit(); },
  p_devOut: d => { const r = pProfDeviceOut(me(), d.id); commit(); toast('partner', r.err || 'Appareil déconnecté', 'info'); },
  p_locOk: () => { const p = me(); partnerLocConsent(p); p.online = true; PU().sheet = null; commit(); toast('partner', 'Vous êtes en ligne : position partagée pendant le service', 'info'); },
  p_delDo: () => { const r = partnerDeleteRequest(me(), PU().draft?.word); if (r.err) { PU().draftErr = r.err; return commit(); } PU().draft = null; PU().sheet = null; commit(); toast('partner', 'Suppression programmée dans 30 jours (simulée)', 'info'); },
  p_delCancel: () => { partnerDeleteCancel(me()); commit(); toast('partner', 'Suppression annulée', 'info'); },
  p_dataReq: () => toast('partner', 'Demande envoyée (simulée) : copie sous 7 jours', 'info'),
  p_sendReport: d => { const r = pProfReport(me(), d.k, PU().draft?.text); if (r.err) { PU().draftErr = r.err; return commit(); } PU().sheet = null; commit(); toast('partner', 'Signalement envoyé : ' + r.id); },
});
{
  const open = A.p_sheet;
  A.p_sheet = d => { const f = pProfOf(me()); PU().draftErr = ''; PU().draft = d.t === 'info' ? { phone: f.phone.replace('+223 ', ''), email: f.email, birth: f.birth, addr: f.addr, lang: f.lang } : d.t === 'payacct' ? { method: f.pay.method, number: f.pay.number } : {}; open(d); };
}

/* signature : branchée quand le canevas apparaît (le morph DOM le conserve ensuite) */
function requestPayoutCheck(p, amt) { return amt < 5000 ? 'Le retrait minimum est de 5 000 FCFA.' : amt > payoutAvailable(p) ? 'Montant supérieur à votre solde disponible.' : ''; }
function hookPartnerCanvas() {
  const cv = document.getElementById('sigpad'); if (!cv || cv.dataset.bound) return;
  const m = activeOf(me()?.id); if (!m) return;
  cv.dataset.bound = 1;
  const old = (PU().proof[m.id] || {}).sig;
  bindSignature(cv, url => { (PU().proof[m.id] ||= {}).sig = url; save(); commit(); });
  if (old) { const img = new Image(); img.onload = () => cv.getContext('2d').drawImage(img, 0, 0, cv.width / 2, cv.height / 2); img.src = old; }
}

/* minuteur du code SMS (renvoi, blocage) : rendu chaque seconde, seulement sur cet écran */
setInterval(() => {
  if (typeof S === 'undefined' || !S || !document.querySelector('.gz-partner [data-key="p-au-otp"]')) return;
  const a = S.ui.partner.auth || {}; if (paLeft((a.sentAt || 0) + PA_WAIT * 1000 + 1000) || paLeft((a.lockUntil || 0) + 1000)) commit();
}, 1000);
/* saisie formatée : numéro « 76 45 12 08 », date « JJ/MM/AAAA » (avant la liaison data-bind) */
document.addEventListener('input', e => {
  const el = e.target; const m = el.dataset && el.dataset.pmask; if (!m) return;
  if (m === 'phone') { el.value = paFmt(phone8(el.value)); pa().err = ''; }
  if (m === 'date') { const d = el.value.replace(/\D/g, '').slice(0, 8); el.value = [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/'); }
}, true);
/* clavier physique sur les écrans de code PIN du Pilote */
document.addEventListener('keydown', e => {
  if (typeof S === 'undefined' || !S || !document.querySelector('.gz-partner .pv-pad')) return;
  const u = S.ui.partner; if (u.sheet || (e.target.closest && e.target.closest('input,textarea,select'))) return;
  if (/^\d$/.test(e.key)) { e.preventDefault(); A.p_key({ v: e.key }); } else if (e.key === 'Backspace') { e.preventDefault(); A.p_key({ v: 'del' }); }
});
/* pavé numérique : chaque appui compte (l'anti double-clic de 700 ms ne doit pas avaler « 1 1 ») */
document.addEventListener('click', e => { const k = e.target.closest && e.target.closest('.gz-partner .pv-key[data-a="p_key"]'); if (k) k.__gzT = 0; }, true);
/* premier affichage sans session : l'accueil, pas directement le formulaire */
let PA_BOOT = true;
