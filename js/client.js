/* GOZEN Client — application des particuliers et entreprises.
   Contient aussi le petit kit d'interface partagé avec GOZEN Pilote (barre d'état, logos de paiement, étapes, confettis). */
'use strict';

/* ---------- kit partagé ---------- */
const phoneMode = () => document.body.classList.contains('mode-phone');
function statusBar(theme = '') {
  if (phoneMode()) return `<div class="statusbar fs-safe ${theme}" aria-hidden="true"></div>`;
  return `<div class="statusbar ${theme}" aria-hidden="true"><span class="sb-t">9:41</span><span class="sb-r sb-ios"><svg width="18" height="11" viewBox="0 0 18 11" fill="currentColor"><rect y="7" width="3" height="4" rx="1"/><rect x="5" y="5" width="3" height="6" rx="1"/><rect x="10" y="2.5" width="3" height="8.5" rx="1"/><rect x="15" width="3" height="11" rx="1"/></svg><svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3" fill="none" stroke="currentColor" opacity=".5"/><rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor"/><rect x="23.5" y="4" width="2" height="4" rx="1" fill="currentColor" opacity=".5"/></svg></span><span class="sb-r sb-and"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M1 8.5a16 16 0 0 1 22 0L12 21z" opacity=".95"/></svg><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M22 2v20H2z"/></svg><svg width="9" height="15" viewBox="0 0 9 15" fill="currentColor"><rect x="2.5" width="4" height="1.6" rx=".6"/><rect y="1.2" width="9" height="13.8" rx="2"/></svg><b>100%</b></span></div>`;
}
if (!PAYMENTS.wave) PAYMENTS.wave = { name: 'Wave', icon: 'wallet', color: '#1DC8FF' };
if (!PAYMENTS.zen) PAYMENTS.zen = { name: 'Portefeuille Zen', icon: 'bolt', color: '#8A6A33' };
if (!ICONS.down) { ICONS.down = '<path d="M12 4v15M6 13l6 6 6-6"/>'; ICONS.up = '<path d="M12 20V5M6 11l6-6 6 6"/>'; }
const PAY_ORDER = ['orange', 'moov', 'wave', 'card'];
const PAY_CHOICES = PAY_ORDER;
/* Paiement protégé : l'argent du client est conservé par GOZEN jusqu'à la fin de la mission (voir ops.js). */
function escrowBox(m, compact) {
  const k = m ? escrowOf(m) : 'held'; const [t, tone, sub] = ESCROW_TXT[k];
  const steps = [['Vous payez', 'via LigdiCash'], ['GOZEN conserve', 'l’argent'], [k === 'refunded' ? 'Remboursé' : 'Le pilote est payé', k === 'refunded' ? 'sur votre compte' : 'mission terminée']];
  const at = k === 'held' ? 1 : 2;
  return `<div class="gz-escrow t-${tone}"><div class="gz-escrow-h">${ic('shield', 'sm')}<b>Paiement protégé</b><span class="gz-tag ${tone}">${t}</span></div>${compact ? '' : `<ol class="gz-escrow-s">${steps.map(([a, b], i) => `<li class="${i <= at ? 'on' : ''}"><i></i><b>${a}</b><span>${b}</span></li>`).join('')}</ol>`}<p>${sub}</p></div>`;
}
/* Logos réels (assets/pay, voir SOURCES.md) ; à défaut, nom de la marque sur sa couleur officielle. Jamais de faux logo. */
function payLogo(k) {
  if (k === 'orange') return `<span class="pay-logo"><img src="assets/pay/orange.svg" alt="Orange" width="30" height="30"></span>`;
  if (k === 'card') return `<span class="pay-logo card"><img src="assets/pay/visa.svg" alt="Visa" width="30" height="30"><img src="assets/pay/mastercard.svg" alt="Mastercard" width="26" height="18"></span>`;
  if (k === 'wave') return `<span class="pay-logo img"><img src="assets/pay/wave.png" alt="Wave" width="30" height="30"></span>`;
  if (k === 'moov') return `<span class="pay-logo img"><img src="assets/pay/moov.png" alt="Moov Money" width="30" height="30"></span>`;
  if (k === 'zen') return `<span class="pay-logo zen">${ic('bolt')}</span>`;
  return `<span class="pay-logo cash">${ic('cash')}</span>`;
}
const payName = k => k === 'cash' ? 'Espèces' : PAYMENTS[k].name;
const C = () => S.ui.client;
ICONS.moon = '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>';
const cTheme = () => (C().theme === 'dark' ? 'dark' : 'light');
const cThemeRow = () => `<button class="gz-row" role="switch" aria-checked="${cTheme() === 'dark'}" data-a="c_theme"><span class="gz-row-ic">${ic('moon')}</span><span class="grow"><b>Mode sombre</b><span>Repose les yeux le soir</span></span><span class="toggle" aria-hidden="true" aria-checked="${cTheme() === 'dark'}"></span></button>`;
const refCode = () => client().name.split(' ')[0].toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '') + '-' + client().id.slice(2) + 'K';
const ORDER_STEPS = ['Service', 'Collecte', 'Destination', 'Détails', 'Véhicule', 'Estimation', 'Paiement', 'Confirmation'];
const unread = to => S.notifs.filter(n => n.to === to && !n.read).length;
const stars = (n, size = 'sm') => `<span class="stars" aria-label="Note ${String(n).replace('.', ',')} sur 5">${[1, 2, 3, 4, 5].map(i => `<svg class="i ${size}" viewBox="0 0 24 24" style="fill:${i <= Math.round(n) ? 'currentColor' : 'none'}">${ICONS.star}</svg>`).join('')}</span>`;
/* illustration de marque pour les états vides : pastille bordeaux en calques, trajet pointillé */
const brandArt = icon => `<svg class="gz-art" viewBox="0 0 160 112" aria-hidden="true"><defs><linearGradient id="gzArtG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B8283F"/><stop offset="1" stop-color="#7A1628"/></linearGradient></defs><ellipse class="sh" cx="82" cy="100" rx="44" ry="6"/><path class="rt" d="M14 84c20-2 18-30 34-34"/><circle class="dt" cx="14" cy="84" r="5"/><circle class="dt o" cx="140" cy="22" r="4"/><rect class="bk" x="56" y="14" width="64" height="64" rx="20" transform="rotate(10 88 46)"/><rect x="48" y="18" width="64" height="64" rx="20" fill="url(#gzArtG)"/><g class="ic" transform="translate(64 34) scale(1.33)">${ICONS[icon] || ICONS.box}</g></svg>`;
const emptyState = (icon, title, text, cta = '') => `<div class="emptyx gz-empty2">${brandArt(icon)}<h3>${title}</h3><p>${text}</p>${cta}</div>`;
const sheetHead = (i, t) => `<div class="gz-shead"><span class="gz-shead-ic ${i === 'alert' ? 'bad' : ''}" aria-hidden="true">${ic(i)}</span><h2 class="gz-h2">${t}</h2></div>`;
const amt = (v, cls = '') => `<span class="gz-amt num ${cls}">${fmt(v)}<small>FCFA</small></span>`;
const simNote = () => '<p class="simnote">Maquette · données simulées</p>';
const phone8 = v => { let d = String(v || '').replace(/\D/g, ''); if (d.startsWith('00223')) d = d.slice(5); else if (d.length > 8 && d.startsWith('223')) d = d.slice(3); return d.length > 8 ? d.slice(-8) : d; };
const digits4 = v => String(v || '').replace(/\D/g, '').slice(0, 4);
const bell = (act, n) => `<button class="gz-icbtn" data-a="${act}" data-s="notifs" aria-label="Notifications, ${n} non lues">${ic('bell')}${n ? `<span class="gz-badge num">${n > 9 ? '9+' : n}</span>` : ''}</button>`;
const backHead = (title, act = 'c_go', s = 'home', extra = '') => `<header class="gz-bar"><button class="gz-icbtn" data-a="${act}" data-s="${s}" aria-label="Retour">${ic('back')}</button><h2 class="gz-bar-t">${title}</h2>${extra || '<span class="gz-icbtn ghost"></span>'}</header>`;
const redHead = (title, act, s, extra = '') => `<header class="gz-bar red"><button class="gz-icbtn" data-a="${act}" data-s="${s}" aria-label="Retour">${ic('back')}</button><h2 class="gz-bar-t">${title}</h2>${extra || '<span class="gz-icbtn ghost"></span>'}</header>`;
const otpBoxes = v => `<span class="gz-otp-boxes" aria-hidden="true">${[0, 1, 2, 3].map(i => `<i class="${v[i] ? 'on' : ''} ${i === v.length ? 'cur' : ''}">${v[i] || ''}</i>`).join('')}</span>`;
const fieldErr = e => e ? `<div class="err" role="alert">${ic('alert', 'sm')}<span>${esc(e)}</span></div>` : '';

/* écran de démarrage animé */
function splashHTML(app) {
  return `<div class="gz-splash ${app}" data-key="${app}-splash" role="img" aria-label="GOZEN ${app === 'client' ? 'Client' : 'Pilote'}, chargement">
    <div class="gz-splash-glow"></div>
    <div class="gz-splash-mark"><img src="assets/logo-mark-white.svg" alt="" width="120" height="88"></div>
    <div class="gz-splash-word"><img src="assets/logo-white.svg" alt="" width="170" height="38"><span>${app === 'client' ? 'Client' : 'Pilote'}</span></div><b class="gz-splash-name">GOZEN <em>${app === 'client' ? 'Client' : 'Pilote'}</em></b>
    <p class="gz-splash-tag">Commandez. Déplacez-vous. Livrez.</p>
    <div class="gz-splash-bar"><i></i></div></div>`;
}
/* étapes de suivi, comme sur le visuel de marque : Acceptée, En route, Prise en charge, En livraison */
const TRACK_RANK = { open: -1, accepted: 0, to_pickup: 1, at_pickup: 1, picked: 2, delivering: 3, at_dest: 3, done: 4 };
function stepper(m) {
  const person = SERVICES[m.service].person; const r = TRACK_RANK[m.status] ?? -1;
  const labels = person ? ['Acceptée', 'En route', 'À bord', 'En trajet'] : ['Acceptée', 'En route', 'Prise en charge', 'En livraison'];
  return `<ol class="gz-stepper" style="--p:${Math.max(0, Math.min(3, r)) / 3}">${labels.map((l, i) => `<li class="${i < r || r === 4 ? 'done' : i === r ? 'cur' : ''}"><span class="dot">${i <= r ? ic('check', 'sm') : ''}</span><span class="lbl">${l}</span></li>`).join('')}</ol>`;
}
function confetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return '';
  const cols = ['#C8102E', '#FFFFFF', '#F2B33D', '#A50F2D', '#2B2F36', '#F7C9D1'];
  return `<div class="gz-confetti" aria-hidden="true">${[...Array(28)].map((_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 7) * 70}ms;--r:${(i * 53) % 360}deg;--c:${cols[i % cols.length]};--s:${0.7 + (i % 4) * 0.15}"></i>`).join('')}</div>`;
}
const checkDraw = (cls = '') => `<div class="gz-check ${cls}" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29"/><path d="M19 33.5l9 9 17-19"/></svg></div>`;
/* squelette de chargement court, une fois par entrée sur un écran */
const SKEL = {};
function skel(key, ms = 650) {
  if (SKEL[key] === undefined) { SKEL[key] = Date.now() + ms; setTimeout(commit, ms + 30); return true; }
  return Date.now() < SKEL[key];
}
const skelRows = n => `<div class="gz-skel-list" aria-label="Chargement">${[...Array(n)].map(() => '<div class="gz-skel-row"><i class="sk c"></i><span><i class="sk l"></i><i class="sk s"></i></span><i class="sk p"></i></div>').join('')}</div>`;
/* sens des transitions : en avant, en arrière, entre onglets */
const NAV = {};
function navDir(app, scr, depth, tabs) {
  const prev = NAV[app]; if (!prev) { NAV[app] = { scr, d: depth[scr] ?? 1 }; return 'fade'; }
  if (prev.scr === scr) return prev.dir || 'fade';
  const d = depth[scr] ?? 1; let dir = tabs.includes(scr) && tabs.includes(prev.scr) ? 'tab' : d >= prev.d ? 'fwd' : 'back';
  for (const k of Object.keys(SKEL)) if (k.startsWith(app[0] + '-')) delete SKEL[k];
  NAV[app] = { scr, d, dir }; return dir;
}

/* ---------- application ---------- */
const C_TABS = ['home', 'orders', 'addresses', 'profile'];
const C_DEPTH = { welcome: 0, lang: 1, login: 2, otp: 3, signup: 4, perms: 5, terms: 6, pin: 7, bio: 8, ready: 9, unlock: 4, home: 0, orders: 0, addresses: 0, profile: 0, loyalty: 1, wallet: 1, services: 1, notifs: 1, order: 2, track: 3 };
R.client = function () {
  const u = C(); let scr = u.screen; if (!u.theme) u.theme = 'light'; const th = cTheme();
  if (splashOn('client')) return `<div class="gzapp gz-client" data-theme="${th}">${splashHTML('client')}</div>`;
  if (u.authed && !client()) { u.authed = false; u.locked = false; u.sheet = null; scr = u.screen = 'login'; } /* session sans compte (anciennes données) : retour propre à la connexion */
  if (!u.authed && !AUTH_SCR.includes(scr)) scr = u.screen = 'welcome';
  if (u.authed && u.locked) return `<div class="gzapp gz-client" data-theme="${th}" data-nav="fade">${cUnlock()}${u.sheet ? cSheet(u.sheet) : ''}</div>`;
  const key = scr === 'order' ? 'order-' + (u.draft?.step || 1) : scr;
  const dir = navDir('client', key, Object.assign({}, C_DEPTH, scr === 'order' ? { [key]: 2 + (u.draft?.step || 1) / 10 } : {}), C_TABS);
  const body = {
    welcome: cWelcome, lang: cLang, login: cLogin, otp: cOtp, signup: cSignup, perms: cPerms, terms: cTerms, pin: cPin, bio: cBioSetup, ready: cReady, unlock: cUnlock, home: cHome, services: cServices, order: cOrder, track: cTrack,
    orders: cOrders, addresses: cAddresses, loyalty: cLoyalty, wallet: cWallet, profile: cProfile, notifs: () => notifScreen('client', 'c_go', 'home'),
  }[scr]?.() || cHome();
  const tabs = C_TABS.includes(scr) ? cTabbar(scr) : '';
  return `<div class="gzapp gz-client" data-theme="${th}" data-nav="${dir}">${body}${tabs}${u.sheet ? cSheet(u.sheet) : ''}</div>`;
};
function cTabbar(cur) {
  const t = [['home', 'home', 'Accueil'], ['orders', 'list', 'Commandes'], ['addresses', 'pin', 'Adresses'], ['profile', 'user', 'Profil']];
  return `<nav class="tabbar gz-tabbar gz-tabbar2" data-key="c-tabbar" aria-label="Navigation GOZEN Client">${t.map(([k, i, l]) => `<button data-a="c_go" data-s="${k}" ${cur === k ? 'aria-current="page"' : ''}><span class="gz-tab-ic" aria-hidden="true">${ic(i)}</span><span class="gz-tab-l">${l}</span></button>`).join('')}</nav>`;
}

const authHead = back => `<header class="gz-bar auth"><button class="gz-icbtn" data-a="c_go" data-s="${back}" aria-label="Retour">${ic('back')}</button><img class="gz-bar-logo" src="assets/logo.svg" alt="GOZEN" width="92" height="20"><span class="gz-icbtn ghost"></span></header>`;
const authFoot = () => `<ul class="gz-trust" aria-label="Nos engagements">${[['shield', 'Compte protégé par SMS et biométrie'], ['check', 'Pilotes vérifiés en agence'], ['tag', 'Prix fixe, affiché avant validation']].map(([i, t]) => `<li>${ic(i, 'sm')}<span>${t}</span></li>`).join('')}</ul><p class="simnote">Maquette · données simulées</p>`;
/* Connexion Apple (iPhone) ou Google (Android), simulée. Client et Pilote seulement : jamais pour les agents. */
function altLoginBtn(app) {
  const ios = (S.ui.os || 'ios') === 'ios';
  return `<button class="btn gz-btn outline block" data-a="altLogin" data-app="${app}" data-v="${ios ? 'Apple' : 'Google'}">${ios ? '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.2 1-4 2.5-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.1-1.2 2.9-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.4-1-2.4-4zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z"/></svg>Continuer avec Apple' : '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9c-.3 1.4-1 2.5-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8C3.9 20.6 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.8 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V7H2.1C1.4 8.5 1 10.2 1 12s.4 3.5 1.1 5l3.7-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.5 2.1 15 1 12 1 7.7 1 3.9 3.4 2.1 7l3.7 2.8c.9-2.6 3.3-4.4 6.2-4.4z"/></svg>Continuer avec Google'}</button>`;
}
/* ---------- découverte, connexion, inscription ----------
   Nouveau compte : langue, numéro, code SMS, profil, autorisations, conditions, code PIN, biométrie, bienvenue.
   Compte existant : numéro, code SMS, puis code PIN ou biométrie. Tout est simulé (aucun SMS, appel, GPS ni biométrie réels). */
const AUTH_SCR = ['welcome', 'lang', 'login', 'otp', 'signup', 'perms', 'terms', 'pin', 'bio', 'ready', 'unlock'];
const FLOW_NEW = ['lang', 'login', 'otp', 'signup', 'perms', 'terms', 'pin', 'bio'];
const FLOW_OLD = ['login', 'otp', 'unlock'];
const STEP_NAME = { lang: 'Langue', login: 'Numéro', otp: 'Code SMS', signup: 'Profil', perms: 'Autorisations', terms: 'Conditions', pin: 'Code PIN', bio: 'Biométrie', unlock: 'Déverrouillage' };
const OTP_WAIT = 60;      // secondes avant de pouvoir renvoyer le code
const au = () => { const u = C(); u.auth = u.auth || {}; return u.auth; };
const isIOS = () => (S.ui.os || 'ios') !== 'android';
const bioName = () => isIOS() ? 'Face ID' : 'l’empreinte';
const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const secLeft = ts => Math.max(0, Math.ceil(((ts || 0) - Date.now()) / 1000));
const fmtPhone = d => d.replace(/(\d{2})(?=\d)/g, '$1 ');
/* Opérateur détecté d'après le préfixe (indicatif, simulé) */
function maliOp(v) {
  const d = phone8(v); if (d.length < 2) return null; const p = +d.slice(0, 2);
  if (d[0] === '2' || d[0] === '4') return { k: 'fixe', n: 'Ligne fixe', bad: 'Ce numéro est une ligne fixe : il ne peut pas recevoir de SMS. Saisissez un numéro de mobile.' };
  if ((p >= 70 && p <= 79) || (p >= 82 && p <= 84) || (p >= 90 && p <= 95)) return { k: 'orange', n: 'Orange Mali' };
  if ((p >= 60 && p <= 69) || (p >= 96 && p <= 99)) return { k: 'moov', n: 'Moov Africa Malitel' };
  if (p === 89 || (p >= 50 && p <= 54)) return { k: 'telecel', n: 'Telecel Mali' };
  return { k: '', n: 'Opérateur inconnu', bad: 'Ce numéro ne correspond à aucun opérateur mobile du Mali. Vérifiez les deux premiers chiffres.' };
}
const opChip = op => !op ? '' : `<span class="gz-op ${op.bad ? 'bad' : ''}">${op.k === 'orange' || op.k === 'moov' ? payLogo(op.k) : ic(op.bad ? 'alert' : 'phone', 'sm')}<span>${op.n}</span></span>`;
/* étape courante et barre de progression */
function auStep(scr) {
  const flow = au().intent === 'login' ? FLOW_OLD : FLOW_NEW; const i = flow.indexOf(scr);
  return i < 0 ? null : { i: i + 1, n: flow.length, name: STEP_NAME[scr] };
}
const auProg = (scr, light) => { const st = auStep(scr); if (!st) return '<span></span>'; return `<div class="gz-au-prog ${light ? 'light' : ''}"><small aria-hidden="true">Étape ${st.i} sur ${st.n} · ${esc(st.name)}</small><span class="gz-au-bar" role="progressbar" aria-label="Étape ${st.i} sur ${st.n} : ${esc(st.name)}" aria-valuemin="1" aria-valuemax="${st.n}" aria-valuenow="${st.i}"><i style="transform:scaleX(${(st.i / st.n).toFixed(3)})"></i></span></div>`; };
const auBack = scr => ({ lang: 'welcome', login: au().intent === 'new' ? 'lang' : 'welcome', otp: 'login', signup: 'otp', perms: 'signup', terms: 'perms', pin: 'terms', bio: 'pin', unlock: 'login' }[scr] || 'welcome');
function auShell(scr, inner, cta = '', opts = {}) {
  const back = opts.noBack ? '<span class="gz-icbtn ghost"></span>' : `<button class="gz-icbtn" data-a="c_auGo" data-s="${opts.back || auBack(scr)}" aria-label="Retour">${ic('back')}</button>`;
  return statusBar() + `<main class="gz-view gz-au" data-key="c-${scr}"><header class="gz-au-top">${back}${auProg(scr)}<span class="gz-au-lang" aria-label="Langue : français">FR</span></header>
  <div class="gz-au-in">${inner}</div>${opts.foot ?? '<p class="simnote">Maquette · données simulées</p>'}<div class="gz-end s"></div></main>${cta ? `<div class="cta-bar gz-cta">${cta}</div>` : ''}`;
}
const auErr = (id, e) => e ? `<div class="err" id="${id}" role="alert">${ic('alert', 'sm')}<span>${esc(e)}</span></div>` : '';

function cWelcome() {
  const slides = [
    ['Commandez un transport ou un service en un clic', 'Moto-taxi, colis, documents et courses partout à Bamako.', `<div class="ob-art rider"><img src="assets/rider-crop.jpg" alt="Pilote GOZEN sur sa moto" width="206" height="452"></div>`],
    ['Suivez votre pilote en temps réel', 'Carte, temps d’arrivée et fiche du pilote vérifié en agence.', `<div class="ob-art route"><svg viewBox="0 0 300 220" aria-hidden="true"><g class="ob-grid" stroke="rgba(255,255,255,.14)" stroke-width="1"><path d="M0 40h300M0 90h300M0 140h300M0 190h300M50 0v220M120 0v220M190 0v220M260 0v220"/></g><path class="ob-path" d="M40 180C80 170 90 120 140 118S220 80 250 46" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="180" r="9" fill="#fff"/><circle cx="40" cy="180" r="3.5" fill="#C8102E"/><g class="ob-pin"><circle cx="250" cy="46" r="18" fill="rgba(255,255,255,.22)"/><circle cx="250" cy="46" r="8" fill="#fff"/></g></svg><div class="ob-eta"><b>8 min</b><span>2,5 km · Moussa D.</span></div></div>`],
    ['Payez comme vous voulez', 'Orange Money, Moov Money, Wave ou carte bancaire. GOZEN garde votre argent jusqu’à la fin de la mission.', `<div class="ob-art pays">${PAY_ORDER.map(k => `<div class="ob-pay">${payLogo(k)}<span>${payName(k)}</span></div>`).join('')}</div>`],
  ];
  return statusBar('red') + `<main class="gz-view gz-onb" data-key="c-welcome">
    <div class="gz-onb-top"><img src="assets/logo-white.svg" alt="GOZEN" width="118" height="26"><button class="gz-link light" data-a="c_auStart" data-v="login">Passer</button></div>
    <div class="gz-onb-car"><div class="gz-carousel" aria-roledescription="carrousel" aria-label="Présentation de GOZEN, faites glisser pour voir la suite">${slides.map(([t, s, art], i) => `<section class="gz-slide" aria-roledescription="diapositive" aria-label="${i + 1} sur 3">${art}<h1>${t}</h1><p>${s}</p></section>`).join('')}</div>
    <div class="gz-dots gz-dots-btn" role="group" aria-label="Choisir une diapositive">${slides.map((_, i) => `<button class="${i ? '' : 'on'}" data-a="c_obGo" data-i="${i}" aria-label="Diapositive ${i + 1} sur 3"></button>`).join('')}</div></div>
    <div class="gz-onb-cta"><button class="btn gz-btn white block" data-a="c_auStart" data-v="new">Créer mon compte</button><button class="btn gz-btn ghost-light block" data-a="c_auStart" data-v="login">J’ai déjà un compte</button><p class="simnote light">Maquette · données simulées</p></div></main>`;
}
function cLang() {
  const a = au(); const cur = a.lang || 'fr';
  const opt = (k, t, s, soon) => `<button class="gz-opt gz-lang" role="radio" aria-checked="${cur === k}" ${soon ? 'aria-disabled="true" data-a="c_toast" data-m="Traduction bientôt disponible. L’application reste en français pour l’instant."' : `data-a="c_auSet" data-k="lang" data-v="${k}"`}><span class="gz-lang-ic" aria-hidden="true">${({ fr: 'Fr', bm: 'Bm', en: 'En' })[k]}</span><span class="grow"><b>${t}</b><span>${s}</span></span>${soon ? '<span class="gz-tag">Bientôt</span>' : '<span class="radio"></span>'}</button>`;
  return auShell('lang', `<div class="gz-au-mark">${ic('chat', 'lg')}</div><h1 class="gz-h1">Choisissez votre langue</h1><p class="gz-sub">Vous pourrez la changer à tout moment dans les paramètres.</p>
  <div class="gz-au-list" role="radiogroup" aria-label="Langue de l’application">${opt('fr', 'Français', 'Langue de l’application', false)}${opt('bm', 'Bamanankan', 'Traduction en préparation', true)}${opt('en', 'English', 'Translation in progress', true)}</div>`,
  `<button class="btn gz-btn red block" data-a="c_auNext" data-s="login">Continuer</button>`);
}
/* Google et Apple : ordre selon la plateforme (Apple d'abord sur iPhone, Google d'abord sur Android). Le numéro reste vérifié ensuite. */
const SOCIAL_SVG = {
  Apple: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.2 1-4 2.5-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.1-1.2 2.9-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.4-1-2.4-4zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z"/></svg>',
  Google: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9c-.3 1.4-1 2.5-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8C3.9 20.6 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.8 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V7H2.1C1.4 8.5 1 10.2 1 12s.4 3.5 1.1 5l3.7-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.5 2.1 15 1 12 1 7.7 1 3.9 3.4 2.1 7l3.7 2.8c.9-2.6 3.3-4.4 6.2-4.4z"/></svg>',
};
const socialOrder = () => isIOS() ? ['Apple', 'Google'] : ['Google', 'Apple'];
const socialBtns = () => socialOrder().map(p => `<button class="btn gz-btn outline block gz-social ${p.toLowerCase()}" data-a="c_social" data-v="${p}">${SOCIAL_SVG[p]}Continuer avec ${p}</button>`).join('');
function cLogin() {
  const a = au(); const d = phone8(a.phone); const op = d.length >= 2 ? maliOp(d) : null; const st = auStep('login');
  const err = a.err || (op && op.bad && d.length >= 2 ? op.bad : '');
  return statusBar('red') + `<main class="gz-view gz-auth2" data-key="c-login">
  <section class="gz-auth2-hero"><header class="gz-auth2-top"><button class="gz-icbtn" data-a="c_auGo" data-s="${auBack('login')}" aria-label="Retour">${ic('back')}</button><img src="assets/logo-white.svg" alt="GOZEN" width="104" height="23"><span class="gz-auth2-lang" aria-label="Langue : français">FR</span></header>
    ${st ? auProg('login', true) : ''}
    <h1>${a.intent === 'login' ? 'Bon retour parmi nous' : 'Votre numéro de mobile'}</h1><p>${a.intent === 'login' ? 'Saisissez le numéro de votre compte GOZEN. Nous vous envoyons un code par SMS.' : 'Il sert à vous connecter et à joindre votre pilote. Nous vous envoyons un code par SMS.'}</p></section>
  <section class="gz-auth2-card">
    ${a.social ? `<div class="gz-linked">${SOCIAL_SVG[a.social.p]}<span class="grow"><b>Compte ${a.social.p} relié</b><span>${esc(a.social.email)} · vérifiez maintenant votre numéro.</span></span><button class="gz-link" data-a="c_socialOff" aria-label="Retirer le compte ${a.social.p}">Retirer</button></div>` : ''}
    <div class="field"><label for="c-phone">Numéro de téléphone mobile</label><div class="gz-phone ${err ? 'is-bad' : ''}"><span class="gz-cc"><i class="flag-ml" aria-hidden="true"></i>+223</span><input id="c-phone" class="input num" type="tel" inputmode="numeric" placeholder="76 12 34 56" maxlength="11" data-mask="phone" data-bind="ui.client.auth.phone" value="${esc(fmtPhone(d))}" autocomplete="tel-national" aria-describedby="c-phone-h${err ? ' c-phone-e' : ''}" ${err ? 'aria-invalid="true"' : ''}></div>
    <div class="gz-phone-h" id="c-phone-h">${op && !op.bad ? opChip(op) : `<span>8 chiffres, sans le +223</span>`}<span class="num" aria-hidden="true">${d.length}/8</span></div></div>
    ${auErr('c-phone-e', err)}
    <button class="btn gz-btn red block" data-a="c_sendOtp">Recevoir le code par SMS</button>
    ${a.social ? '' : `<div class="gz-auth2-or"><span>ou</span></div><div class="gz-auth2-alt">${socialBtns()}</div>`}
    <p class="gz-auth2-legal">Votre numéro reste masqué pour les pilotes. Les SMS de GOZEN sont gratuits.</p>
    <div class="gz-auth2-demo gz-demo1" role="group" aria-label="Comptes de démonstration"><p class="gz-demo1-h">${ic('info', 'sm')}Démo · un clic et vous êtes connecté</p><button class="gz-demo1-b" data-a="c_demoLogin" data-p="76123456"><span class="avatar sm">AC</span><span><b>Aminata Coulibaly</b><small>76 12 34 56 · compte client</small></span>${ic('chev', 'sm')}</button><p class="gz-demo1-n">Ou saisissez un autre numéro : le code SMS <b class="num">2580</b> est rempli pour vous.</p></div>
    <p class="simnote">Maquette · données simulées</p>
  </section></main>`;
}
function cOtp() {
  const a = au(); const v = digits4(a.otp); const wait = secLeft((a.sentAt || 0) + OTP_WAIT * 1000); const lock = secLeft(a.lockUntil);
  const op = maliOp(a.phone); const via = a.via === 'call' ? 'par appel vocal' : 'par SMS';
  const err = lock ? `Trop d’essais. Réessayez dans ${mmss(lock)}.` : a.err;
  return auShell('otp', `<div class="gz-au-mark">${ic(a.via === 'call' ? 'phone' : 'sms', 'lg')}</div>
  <h1 class="gz-h1">Saisissez le code reçu</h1>
  <p class="gz-sub">Envoyé ${via} au <b class="num">+223 ${esc(fmtPhone(phone8(a.phone)))}</b>${op && !op.bad ? ` (${op.n})` : ''}. <button class="gz-link inline" data-a="c_auGo" data-s="login">Modifier le numéro</button></p>
  <label class="gz-otp ${err ? 'is-bad' : ''}" data-key="c-otpf-${a.gen || 0}" for="c-otp${a.gen || ''}"><span class="sr">Code à 4 chiffres</span><input id="c-otp${a.gen || ''}" class="num" inputmode="numeric" maxlength="4" data-bind="ui.client.auth.otp" data-live data-autosubmit="c_verifyOtp" value="${esc(v)}" autocomplete="one-time-code" aria-describedby="otp-h${err ? ' otp-e' : ''}" ${lock ? 'disabled' : ''} ${err ? 'aria-invalid="true"' : ''}>${otpBoxes(v)}</label>
  ${auErr('otp-e', err)}
  <div class="gz-resend" aria-live="polite">${wait ? `<p>${ic('clock', 'sm')}<span>Renvoyer le code dans <b class="num">${mmss(wait)}</b></span></p>` : `<p>Vous n’avez rien reçu ?</p><div class="gz-resend-b"><button class="btn gz-btn outline sm" data-a="c_resend" data-v="sms">${ic('refresh', 'sm')}Renvoyer le SMS</button><button class="btn gz-btn outline sm" data-a="c_resend" data-v="call">${ic('phone', 'sm')}Recevoir par appel</button></div>`}</div>
  <div class="hint" id="otp-h">${ic('info', 'sm')}<span>${a.via === 'call' ? 'Appel simulé' : 'SMS simulé'} : votre code GOZEN est <b class="num">2580</b>. Il expire dans 5 minutes.</span></div>`,
  `<button class="btn gz-btn red block" data-a="c_verifyOtp" ${lock ? 'disabled' : ''}>Vérifier le code</button>`);
}
function cSignup() {
  const s = C().signup = Object.assign({ first: '', last: '', email: '', photo: '', errs: {} }, C().signup); const e = s.errs || {};
  const nm = (s.first + ' ' + s.last).trim();
  const fld = (id, k, label, extra, hint = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" class="input" data-bind="ui.client.signup.${k}" value="${esc(s[k])}" ${extra} ${e[k] ? `aria-invalid="true" aria-describedby="${id}-e"` : hint ? `aria-describedby="${id}-h"` : ''}>${hint && !e[k] ? `<p class="gz-fhint" id="${id}-h">${hint}</p>` : ''}${auErr(id + '-e', e[k])}</div>`;
  return auShell('signup', `<h1 class="gz-h1">Faisons connaissance</h1><p class="gz-sub">${phone8(au().phone).length === 8 ? `Numéro vérifié : <b class="num">+223 ${esc(fmtPhone(phone8(au().phone)))}</b>. ` : ''}Votre prénom est montré au pilote pour qu’il vous reconnaisse.</p>
  <div class="gz-su-photo"><div class="gz-su-av ${s.photo ? 'has' : ''}" aria-hidden="true">${s.photo ? FACE_SVG : nm ? esc(initials(nm)) : ic('user', 'lg')}</div><div class="grow"><b>Photo de profil</b><span>Facultative · aide le pilote à vous trouver</span><div class="gz-su-pb">${s.photo ? `<button class="btn gz-btn outline sm" data-a="c_suPhoto" data-v="">Retirer</button>` : `<button class="btn gz-btn outline sm" data-a="c_suPhoto" data-v="camera">${ic('camera', 'sm')}Photo</button><button class="btn gz-btn outline sm" data-a="c_suPhoto" data-v="gallery">${ic('upload', 'sm')}Galerie</button>`}</div></div></div>
  ${fld('su-f', 'first', 'Prénom', 'autocomplete="given-name" autocapitalize="words" maxlength="40" data-live')}
  ${fld('su-l', 'last', 'Nom', 'autocomplete="family-name" autocapitalize="words" maxlength="40" data-live')}
  ${fld('su-e', 'email', 'E-mail <span class="gz-opt-l">facultatif</span>', 'type="email" inputmode="email" autocomplete="email" maxlength="80"', 'Pour recevoir vos reçus. Jamais partagé.')}`,
  `<button class="btn gz-btn red block" data-a="c_suNext">Continuer</button>`);
}
const PERM_TXT = {
  loc: ['pin', 'Votre position', 'Pour trouver le pilote le plus proche et calculer un prix exact. Utilisée seulement pendant une commande.'],
  notif: ['bell', 'Les notifications', 'Pour savoir quand le pilote arrive, recevoir le code de réception et vos reçus.'],
};
const PERM_ST = { ok: ['Autorisée', 'ok'], once: ['Une fois', 'info'], no: ['Refusée', 'bad'] };
function cPerms() {
  const pm = au().perms || {};
  return auShell('perms', `<h1 class="gz-h1">Deux autorisations utiles</h1><p class="gz-sub">Le téléphone va vous les demander. Voici pourquoi, avant de choisir.</p>
  <div class="gz-perms">${Object.entries(PERM_TXT).map(([k, [i, t, s]]) => { const st = PERM_ST[pm[k]]; return `<section class="gz-perm" aria-label="${t}"><span class="gz-row-ic">${ic(i)}</span><div class="grow"><b>${t}</b><p>${s}</p>${st ? `<div class="gz-perm-st"><span class="gz-tag ${st[1]}">${st[0]}</span>${pm[k] === 'no' ? '<span>Modifiable dans les réglages du téléphone.</span>' : ''}</div>` : `<button class="btn gz-btn dark sm" data-a="c_sheet" data-t="osperm" data-id="${k}">Autoriser ${k === 'loc' ? 'ma position' : 'les notifications'}</button>`}</div></section>`; }).join('')}</div>
  <p class="gz-fine">${ic('lock', 'sm')} Vous pouvez changer d’avis à tout moment. GOZEN ne vend jamais vos données.</p>`,
  `<button class="btn gz-btn red block" data-a="c_auNext" data-s="terms">${pm.loc && pm.notif ? 'Continuer' : 'Continuer sans tout autoriser'}</button>`);
}
function cTerms() {
  const t = au().terms || {}; const err = au().err;
  const box = (k, label, req) => `<button class="gz-check-row" role="checkbox" aria-checked="${!!t[k]}" data-a="c_auTerm" data-k="${k}" ${req && err ? 'aria-invalid="true" aria-describedby="tm-e"' : ''}><span class="gz-cbox" aria-hidden="true">${t[k] ? ic('check', 'sm') : ''}</span><span class="grow">${label}</span></button>`;
  return auShell('terms', `<h1 class="gz-h1">Nos règles, en clair</h1><p class="gz-sub">L’essentiel des conditions d’utilisation de GOZEN.</p>
  <ul class="gz-tpoints">${[['shield', 'Paiement protégé', 'Vous payez par LigdiCash. GOZEN garde l’argent et le verse au pilote seulement quand la mission est faite. Sinon, vous êtes remboursé.'], ['x', 'Annulation', 'Gratuite tant qu’aucun pilote n’a accepté. Seuls les frais de paiement LigdiCash restent dus.'], ['eye', 'Vos données', 'Votre position sert seulement pendant une commande. Votre numéro reste masqué pour le pilote.'], ['user', 'Âge minimum', 'GOZEN est réservé aux personnes de 16 ans et plus.']].map(([i, a, b]) => `<li><span class="gz-row-ic">${ic(i)}</span><span><b>${a}</b><span>${b}</span></span></li>`).join('')}</ul>
  <div class="gz-tlinks"><a class="gz-link" href="/legal/conditions.html" target="_blank" rel="noopener">${ic('doc', 'sm')}Lire les Conditions d’utilisation</a><a class="gz-link" href="/legal/confidentialite.html" target="_blank" rel="noopener">${ic('shield', 'sm')}Lire la Politique de confidentialité</a></div>
  <div class="gz-checks">${box('cgu', 'J’ai lu et j’accepte les <b>Conditions d’utilisation</b> et la <b>Politique de confidentialité</b>.', true)}${box('mkt', 'Je veux recevoir les offres et codes promo par SMS <span class="gz-opt-l">facultatif</span>', false)}</div>
  ${auErr('tm-e', err)}`,
  `<button class="btn gz-btn red block" data-a="c_auTermsOk">Accepter et continuer</button>`);
}
/* pavé numérique (code PIN) : la touche en bas à gauche ouvre la biométrie si elle est proposée */
function pinPad(bioKey) {
  const k = n => `<button class="gz-key" data-a="c_key" data-v="${n}" aria-label="${n}"><b>${n}</b></button>`;
  return `<div class="gz-keypad" role="group" aria-label="Pavé numérique">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k).join('')}${bioKey ? `<button class="gz-key fn" data-a="c_unlockBio" aria-label="Utiliser ${bioName()}">${isIOS() ? FACEID_SVG : FP_SVG}</button>` : '<span class="gz-key ghost" aria-hidden="true"></span>'}${k(0)}<button class="gz-key fn" data-a="c_key" data-v="del" aria-label="Effacer le dernier chiffre"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5H9l-6 7 6 7h12z"/><path d="M17 9.5l-5 5M12 9.5l5 5"/></svg></button></div>`;
}
const FACEID_SVG = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 16a4 4 0 0 0 5 0"/></svg>';
const pinDots = (v, bad) => `<div class="gz-pindots ${bad ? 'bad' : ''}" role="img" aria-label="${v.length} chiffre${v.length > 1 ? 's' : ''} saisi${v.length > 1 ? 's' : ''} sur 4">${[0, 1, 2, 3].map(i => `<i class="${i < v.length ? 'on' : ''}"></i>`).join('')}</div>`;
function cPin() {
  const a = au(); const pn = a.pin = Object.assign({ a: '', b: '', phase: 'a' }, a.pin); const v = pn.phase === 'a' ? pn.a : pn.b;
  return auShell('pin', `<div class="gz-pin-h"><div class="gz-au-mark">${ic('lock', 'lg')}</div><h1 class="gz-h1">${pn.phase === 'a' ? 'Créez votre code PIN' : 'Confirmez votre code PIN'}</h1><p class="gz-sub">${pn.phase === 'a' ? '4 chiffres pour ouvrir l’application et valider un paiement si la biométrie échoue.' : 'Saisissez les mêmes 4 chiffres une seconde fois.'}</p></div>
  ${pinDots(v, !!a.err)}<div class="gz-pin-msg" aria-live="polite">${a.err ? `<span class="bad">${ic('alert', 'sm')}${esc(a.err)}</span>` : `<span>Évitez 1234, 0000 et votre date de naissance.</span>`}</div>${pinPad(false)}`, '', { foot: '<p class="simnote">Maquette · code gardé dans ce navigateur</p>' });
}
function cBioSetup() {
  const ios = isIOS();
  return auShell('bio', `<div class="gz-bio-art ${ios ? 'face' : 'finger'}" aria-hidden="true">${ios ? FACEID_SVG : FP_SVG}</div>
  <h1 class="gz-h1 c">${ios ? 'Activer Face ID\u00A0?' : 'Activer l’empreinte\u00A0?'}</h1><p class="gz-sub c">Facultatif. Plus rapide que le code PIN, tout aussi sûr.</p>
  <ul class="gz-tpoints">${[['lock', 'Ouvrez GOZEN en un instant', ios ? 'Un regard suffit, sans saisir votre code.' : 'Posez le doigt, sans saisir votre code.'], ['shield', 'Validez vos paiements', 'Chaque paiement est confirmé par vous seul.'], ['phone', 'Reste dans votre téléphone', 'Vos données biométriques ne quittent jamais l’appareil.']].map(([i, t, s]) => `<li><span class="gz-row-ic">${ic(i)}</span><span><b>${t}</b><span>${s}</span></span></li>`).join('')}</ul>`,
  `<button class="btn gz-btn red block" data-a="c_bioSetup" data-v="on">Activer ${ios ? 'Face ID' : 'l’empreinte'}</button><button class="btn gz-btn ghost block" data-a="c_bioSetup" data-v="off">Plus tard</button>`, { noBack: true });
}
function cReady() {
  const me = client() || { name: 'GOZEN' }; const p = profOf(); const pm = au().perms || {};
  const row = (ok, t, s) => `<li class="${ok ? 'is-ok' : ''}"><span class="gz-ready-ic">${ic(ok ? 'check' : 'info', 'sm')}</span><span><b>${t}</b><span>${s}</span></span></li>`;
  return statusBar() + `<main class="gz-view gz-au gz-ready" data-key="c-ready"><div class="gz-au-in">
  ${checkDraw()}<h1 class="gz-h1 c">Bienvenue, ${esc(me.name.split(' ')[0])}</h1><p class="gz-sub c">Votre compte GOZEN est prêt. Il est personnel et séparé de tous les autres.</p>
  <ul class="gz-ready-l">${row(true, 'Numéro vérifié', '+223 ' + esc(fmtPhone(phone8(me.phone || ''))))}${row(!!p.pin, 'Code PIN créé', 'Demandé à l’ouverture de l’application')}${row(!!p.bio, p.bio ? (isIOS() ? 'Face ID activé' : 'Empreinte activée') : 'Biométrie non activée', p.bio ? 'Connexion et paiements confirmés en un geste' : 'Activable plus tard dans Profil, Sécurité')}${row(pm.loc === 'ok' || pm.loc === 'once', 'Position', pm.loc === 'ok' ? 'Autorisée pendant les commandes' : pm.loc === 'once' ? 'Autorisée une fois' : 'Non autorisée : vous choisirez le quartier à la main')}${row(pm.notif === 'ok', 'Notifications', pm.notif === 'ok' ? 'Activées' : 'Désactivées : suivez vos commandes dans l’application')}</ul>
  <div class="gz-ready-gift"><span class="gz-row-ic gold">${ic('gift')}</span><span class="grow"><b>Jusqu’à 1 000 F offerts sur votre première commande</b><span>Code <b class="num">BIENVENUE</b> · et 200 points fidélité offerts</span></span></div>
  <p class="simnote">Maquette · données simulées</p></div><div class="gz-end s"></div></main><div class="cta-bar gz-cta"><button class="btn gz-btn red block" data-a="c_enter">Commencer</button></div>`;
}
/* déverrouillage : compte existant après le code SMS, ou session verrouillée */
function cUnlock() {
  const u = C(); const lockMode = u.authed && u.locked; const id = lockMode ? cid() : au().pendingId; const me = byId(S.clients, id);
  if (!me) { u.screen = 'login'; return cLogin(); }
  const p = profOf(id); const a = au(); const v = a.upin || ''; const bio = p.bio !== false;
  const inner = `<div class="gz-unl-h">${cAvatar(me, p, 'lg')}<h1 class="gz-h1 c">${lockMode ? 'Session verrouillée' : 'Bonjour ' + esc(me.name.split(' ')[0])}</h1><p class="gz-sub c">${lockMode ? esc(me.name.split(' ')[0]) + ', saisissez votre code PIN' : 'Saisissez votre code PIN'}${bio ? ` ou utilisez ${bioName()}` : ''}.</p></div>
  ${pinDots(v, !!a.uerr)}<div class="gz-pin-msg" aria-live="polite">${a.uerr ? `<span class="bad">${ic('alert', 'sm')}${esc(a.uerr)}</span>` : `<span>${p.pin ? 'Code défini à l’inscription.' : 'Code de démonstration : <b class="num">2580</b>'}</span>`}</div>
  ${pinPad(bio)}<div class="gz-unl-f">${lockMode ? `<button class="gz-link" data-a="c_logout">Se déconnecter</button>` : `<button class="gz-link" data-a="c_auGo" data-s="login">Code PIN oublié ? Recevoir un SMS</button>`}</div>`;
  if (lockMode) return statusBar() + `<main class="gz-view gz-au gz-unl" data-key="c-lock"><div class="gz-au-in">${inner}</div><p class="simnote">Maquette · verrouillage après 5 min d’inactivité</p><div class="gz-end s"></div></main>`;
  return auShell('unlock', inner, '', { foot: '<p class="simnote">Maquette · données simulées</p>' });
}
/* connexion terminée : session ouverte et tracée (simulé) */
function finishLogin(id, how) {
  const u = C(); u.current = id; u.authed = true; u.locked = false; u.screen = 'home'; u.sheet = null; u.active = null; u.draft = null;
  const lang = au().lang; u.auth = { phone: '', otp: '', lang }; u.signup = null;
  S.sec.sessions.unshift({ id: seq('SE'), who: client().name, app: 'GOZEN Client', device: (phoneMode() ? 'Téléphone' : 'Navigateur') + ' · Bamako', ts: now(), method: 'Code SMS + ' + how });
  const p = profOf(); if (p.logins) p.logins.unshift({ ts: now(), how, ok: true, place: 'Bamako' });
  commit(); toast('client', `Bienvenue ${client().name.split(' ')[0]}. Session sécurisée.`);
}
function clientLogin(id) { finishLogin(id, bioName() === 'Face ID' ? 'Face ID' : 'Empreinte'); }

/* ---------- accueil ---------- */
function cHome() {
  const me = client(); const p = profOf(); const act = S.missions.find(m => m.clientId === cid() && (ACTIVE.includes(m.status) || m.status === 'open'));
  const recent = S.missions.filter(m => m.clientId === cid() && ['done', 'cancelled'].includes(m.status)).slice(0, 2);
  const n = unread('client:' + cid());
  const promos = S.settings.promos.filter(p => p.active).slice(0, 2);
  const from = k => fcfa(r50(S.settings.tariffs[k].base + S.settings.tariffs[k].perKm * 1.5));
  const tile = (k, i, l, sub, cls) => `<button class="gz-bento-t ${cls}" data-a="c_start" data-svc="${k}"><span class="gz-bento-ic">${ic(i)}</span><span class="gz-bento-l"><b>${l}</b><span class="num">${sub}</span></span></button>`;
  const live = act ? `<button class="gz-live gz-live2" data-a="c_track" data-id="${act.id}"><span class="gz-live-ic">${ic(SERVICES[act.service].icon)}</span><span class="grow"><span class="gz-live-t"><i class="live"></i>${STAGE_LABEL[act.status]}</span><span class="gz-live-s num">${act.id} · vers ${zoneName(act.to)}${act.status !== 'open' ? ` · arrivée <b data-eta="${act.id}">${etaMin(remainingKm(act))} min</b>` : ''}</span></span>${ic('chev')}</button>` : '';
  return statusBar() + `<main class="gz-view gz-home gz-home2" data-key="c-home">
  <header class="gz-top gz-htop"><div class="gz-brand"><img src="assets/logo.svg" alt="GOZEN" width="92" height="20"></div><div class="gz-htop-r"><button class="gz-icbtn" data-a="c_theme" aria-label="${cTheme() === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}">${ic(cTheme() === 'dark' ? 'sun' : 'moon')}</button>${bell('c_go', n)}<button class="gz-hav" data-a="c_go" data-s="profile" aria-label="Mon profil, ${esc(me.name)}">${cAvatar(me, p)}</button></div></header>
  <section class="gz-hero gz-hero2">
    <div class="gz-rider" aria-hidden="true"><img src="assets/rider-crop.jpg" alt="" width="206" height="452" decoding="async"></div>
    <div class="gz-hero-txt"><small>Bonjour ${esc(me.name.split(' ')[0])}</small><h1>Où allez-vous aujourd’hui&nbsp;?</h1></div>
    ${live || `<button class="gz-hero-search" data-a="c_quickRide">${ic('search')}<span class="grow">Rechercher un quartier</span><span class="gz-hero-k">${ic('moto', 'sm')}Moto</span></button>`}
  </section>
  ${vrCard('client', cid(), 'c')}
  <section class="gz-bento" aria-label="Services">
    <button class="gz-bento-t big" data-a="c_start" data-svc="moto"><span class="gz-bento-ic">${ic('moto')}</span><span class="gz-bento-near"><i class="gz-dot" aria-hidden="true"></i><b class="num">${S.partners.filter(x => x.online && x.status === 'active').length}</b> pilotes en ligne</span><span class="gz-bento-l"><b>Moto-taxi</b><span class="num">dès ${from('moto')}</span><span class="gz-bento-eta">${ic('clock', 'sm')}Prise en charge ~4 min</span></span><span class="gz-bento-art" aria-hidden="true"><svg viewBox="0 0 120 70"><path d="M8 58c22-3 30-26 56-28s40-16 48-24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8"/><circle cx="8" cy="58" r="6" fill="currentColor"/><circle cx="112" cy="6" r="5" fill="none" stroke="currentColor" stroke-width="3"/></svg></span></button>
    ${tile('colis', 'box', 'Colis', 'dès ' + from('colis'), '')}${tile('courses', 'cart', 'Courses', 'dès ' + from('courses'), '')}
    <button class="gz-bento-t wide" data-a="c_go" data-s="services"><span class="gz-bento-ic">${ic('grid')}</span><span class="gz-bento-l"><b>Tous les services</b><span>Documents, express, tricycle…</span></span>${ic('chev', 'sm')}</button>
  </section>
  <div class="gz-trustline">${ic('shield', 'sm')}<span><b>Paiement protégé.</b> Le pilote est payé seulement quand la mission est faite.</span></div>
  ${festCard('client')}${promos.length ? `<section class="gz-promos"><div class="gz-carousel" data-step=".86">${promos.map((p, i) => `<button class="gz-promo ${i ? 'dark' : 'red'}" data-a="c_promoCopy" data-v="${esc(p.code)}"><span class="gz-promo-k">${ic('tag', 'sm')}Code <b>${esc(p.code)}</b></span><b class="gz-promo-t">${esc(p.desc)}</b><span class="gz-promo-s">Touchez pour copier le code</span></button>`).join('')}</div></section>` : ''}
  <div class="gz-sec"><h2>Récemment</h2></div>
  <div class="gz-orders">${recent.map(orderCard).join('') || emptyState('box', 'Aucune commande pour l’instant', 'Vos trajets et livraisons apparaîtront ici dès votre première commande.')}</div>
  ${simNote()}<div class="gz-end"></div></main>`;
}
function orderCard(m) {
  const st = m.status === 'done' ? '<span class="gz-tag ok">Terminée</span>' : m.status === 'cancelled' ? '<span class="gz-tag bad">Annulée</span>' : `<span class="gz-tag info">${STAGE_LABEL[m.status]}</span>`;
  return `<button class="gz-ocard gz-ocard2" data-a="c_track" data-id="${m.id}"><span class="gz-ocard-ic">${ic(SERVICES[m.service].icon)}</span><span class="grow"><b class="gz-ocard-t">${SERVICES[m.service].name}</b><span class="gz-ocard-r">${zoneName(m.from)} <i aria-hidden="true">→</i> ${zoneName(m.to)}</span><span class="gz-ocard-d num">${dmy(m.createdAt)} · ${payName(m.payment)}</span></span><span class="gz-ocard-end">${amt(m.price, m.status === 'cancelled' ? 'off' : '')}${st}</span></button>`;
}
function cServices() {
  return statusBar() + `<main class="gz-view" data-key="c-svc">${backHead('Tous les services')}<div class="pad"><p class="gz-sub">Le prix dépend de la distance. Vous voyez le prix exact avant de valider. Aucun frais caché.</p>
  <div class="gz-list">${Object.entries(SERVICES).map(([k, s]) => `<button class="gz-row" data-a="c_start" data-svc="${k}"><span class="gz-row-ic">${ic(s.icon)}</span><span class="grow"><b>${esc(s.name)}</b><span>${esc(s.desc)}</span></span><span class="gz-row-r">Prix selon<br>la distance</span></button>`).join('')}</div>${simNote()}<div class="gz-end"></div></div></main>`;
}

/* ---------- commande en 8 étapes ---------- */
function cOrder() {
  const d = C().draft; const st = d.step; const svc = SERVICES[d.service];
  const head = `<header class="gz-bar"><button class="gz-icbtn" data-a="c_back" aria-label="Étape précédente">${ic('back')}</button><div class="gz-bar-t col0"><small class="num">Étape ${st} sur 8 · ${esc(svc.name)}</small><span>${['Choisissez un service', 'Où récupérer ?', 'Où aller ?', 'Informations utiles', 'Type de transport', 'Estimation du prix', 'Moyen de paiement', 'Vérifiez et confirmez'][st - 1]}</span></div><button class="gz-icbtn" data-a="c_go" data-s="home" aria-label="Fermer">${ic('x')}</button></header>
  <div class="gz-progress" aria-hidden="true"><i style="transform:scaleX(${st / 8})"></i></div>`;
  let body = '', cta = 'Continuer', ctaDis = false;
  const opt = (on, act, attrs, icon, title, sub, right = '') => `<button class="gz-opt" role="radio" aria-checked="${on}" data-a="${act}" ${attrs}>${icon}<span class="grow"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</span>${right}<span class="radio"></span></button>`;
  const ico = n => `<span class="gz-row-ic">${ic(n)}</span>`;
  const grp = (h, lbl, cls = '') => `<div class="gz-optlist ${cls}" role="radiogroup" aria-label="${lbl}">${h}</div>`;
  const trip = d.from && d.to ? `<div class="gz-trip"><span class="gz-trip-r"><i class="a"></i>${zoneName(d.from)}<em aria-hidden="true">→</em><i class="b"></i>${zoneName(d.to)}</span>${amt(quote(d.service, d.from, d.to, d.veh, d.promo || '').total)}</div>` : '';
  if (st === 1) body = grp(Object.entries(SERVICES).map(([k, s]) => `<button class="gz-svcopt" role="radio" aria-checked="${d.service === k}" data-a="c_set" data-k="service" data-v="${k}"><span class="gz-row-ic">${ic(s.icon)}</span><b>${esc(s.name)}</b><span>${esc(s.desc)}</span><span class="gz-svc-ck" aria-hidden="true">${d.service === k ? ic('check', 'sm') : ''}</span></button>`).join(''), 'Service', 'grid');
  if (st === 2 || st === 3) {
    const qk = st === 2 ? 'searchF' : 'search'; const q = (C()[qk] || '').trim().toLowerCase(); const ref = st === 2 ? 'aci' : d.from; const key = st === 2 ? 'from' : 'to';
    const served = Object.entries(ZONES).filter(([k]) => S.settings.served[k] && k !== (st === 3 ? d.from : ''));
    const zsub = k => `${COMMUNES[k] || (ZONES[k].bank === 'N' ? 'Rive gauche' : 'Rive droite')}`;
    const place = (k, icon, title, sub) => opt(d[key] === k, 'c_set', `data-k="${key}" data-v="${k}"`, ico(icon), title, sub, k === ref ? '' : `<span class="gz-pk-d num">${km(routeKm(ref, k))}</span>`);
    const saved = addrList().filter(a => served.some(([k]) => k === a.z) && (st === 3 || a.z !== 'aci'));
    const savedRows = saved.map(a => place(a.z, a.i, esc(a.name), `${zoneName(a.z)}${a.d ? ' · ' + esc(a.d) : ''}`));
    const used = new Set(saved.map(a => a.z));
    const recent = [...new Set(S.missions.filter(m => m.clientId === cid()).sort((x, y) => y.createdAt - x.createdAt).map(m => st === 3 ? m.to : m.from))].filter(k => served.some(([z]) => z === k) && !used.has(k) && k !== 'aci').slice(0, 3);
    recent.forEach(k => used.add(k));
    const match = ([k, z]) => !q || z.name.toLowerCase().includes(q) || zsub(k).toLowerCase().includes(q);
    const hdr = t => `<h3 class="gz-h3 s">${t}</h3>`;
    const pair = `<div class="gz-rpair"><div class="gz-rline" aria-hidden="true"><i class="a"></i><b></b><i class="b"></i></div><div class="gz-rfields">
      <button class="gz-rf${st === 2 ? ' on' : ''}" data-a="c_pickEdit" data-s="2" aria-label="Modifier le point de collecte"><small>Collecte</small><b>${d.from ? zoneName(d.from) : 'Choisir le point de collecte'}</b></button>
      <button class="gz-rf${st === 3 ? ' on' : ''}" data-a="c_pickEdit" data-s="3" aria-label="Modifier la destination"${d.from ? '' : ' disabled'}><small>Destination</small><b>${d.to ? zoneName(d.to) : 'Où allez-vous ?'}</b></button></div>
      <button class="gz-rswap" data-a="c_swap" aria-label="Inverser collecte et destination"${d.from && d.to ? '' : ' disabled'}>${ic('refresh')}</button></div>`;
    const search = `<div class="gz-searchin gz-big">${ic('search')}<input id="${st === 2 ? 'c-from' : 'c-dest'}" class="input" placeholder="${st === 2 ? 'Rechercher un point de collecte' : 'Rechercher un quartier'}" aria-label="Rechercher un lieu" autocomplete="off" data-bind="ui.client.${qk}" data-live value="${esc(C()[qk] || '')}">${q ? `<button class="gz-clr" data-a="c_clrSearch" data-k="${qk}" aria-label="Effacer la recherche">${ic('x', 'sm')}</button>` : ''}</div>`;
    let lists = '';
    if (q) {
      const res = served.filter(match);
      lists = res.length ? hdr('Résultats') + grp(res.map(([k, z]) => place(k, 'pin', z.name, zsub(k) + (st === 3 ? ' · ' + fcfa(quote(d.service, d.from, k, d.veh).total) : ''))).join(''), 'Résultats') : emptyState('search', 'Aucun quartier trouvé', `Aucun quartier desservi ne correspond à « ${esc(C()[qk])} ». Essayez un autre nom.`);
    } else {
      if (st === 2) lists += hdr('Position actuelle') + grp(opt(d.from === 'aci', 'c_set', 'data-k="from" data-v="aci"', ico('navi'), 'Position actuelle (simulée)', 'ACI 2000 · précision 15 m', `<span class="gz-pk-d on">${ic('check', 'sm')}</span>`), 'Position actuelle', 'hero');
      if (savedRows.length) lists += hdr('Adresses enregistrées') + grp(savedRows.join(''), 'Adresses enregistrées');
      if (recent.length) lists += hdr('Lieux récents') + grp(recent.map(k => place(k, 'clock', zoneName(k), zsub(k))).join(''), 'Lieux récents');
      const rest = served.filter(([k]) => !used.has(k) && !(st === 2 && k === 'aci'));
      lists += hdr(st === 2 ? 'Autres quartiers' : 'Tous les quartiers') + grp(rest.map(([k, z]) => place(k, 'pin', z.name, zsub(k) + (st === 3 ? ' · ' + fcfa(quote(d.service, d.from, k, d.veh).total) : ''))).join(''), 'Quartiers');
    }
    body = `<div class="gz-pk">${pair}${search}${lists}</div>`;
    ctaDis = !d[key];
  }
  if (st === 4) {
    body = trip;
    if (svc.person) body += `<div class="gz-note">${ic('helmet')}<span>Un casque est fourni par le pilote. Un seul passager par moto, pour votre sécurité.</span></div>`;
    else body += `<div class="gz-formcard"><div class="field"><label for="r-n">Nom du destinataire</label><input id="r-n" class="input" data-bind="ui.client.draft.recName" value="${esc(d.recName)}" placeholder="Ex. Awa Diallo" autocomplete="off"></div>
      <div class="field"><label for="r-p">Téléphone du destinataire</label><input id="r-p" class="input num" type="tel" inputmode="tel" data-bind="ui.client.draft.recPhone" value="${esc(d.recPhone)}" placeholder="76 00 11 22"></div>
      <div class="field"><label>Taille de l’envoi</label><div class="seg gz-seg" role="radiogroup">${[['s', 'Petit'], ['m', 'Moyen'], ['l', 'Grand']].map(([k, l]) => `<button data-a="c_set" data-k="size" data-v="${k}" aria-pressed="${d.size === k}">${l}</button>`).join('')}</div></div></div>`;
    if (d.service === 'courses') body += `<div class="field"><label for="r-b">Budget maximum des achats</label><input id="r-b" class="input num" inputmode="numeric" data-bind="ui.client.draft.budget" value="${esc(d.budget)}" placeholder="Ex. 6 000"></div>`;
    body += `<div class="field"><label for="r-note">${d.service === 'courses' ? 'Liste des achats' : 'Message pour le pilote'}</label><textarea id="r-note" class="input" data-bind="ui.client.draft.note" placeholder="${d.service === 'courses' ? 'Pain, lait, 2 kg de riz…' : 'Ex. portail bleu après la pharmacie'}">${esc(d.note)}</textarea></div>`;
    body += fieldErr(d.err);
  }
  if (st === 5) body = trip + grp(vehiclesFor(d.service).map(v => opt(d.veh === v, 'c_set', `data-k="veh" data-v="${v}"`, ico(v === 'tri' ? 'box' : 'moto'), VEHICLES[v].name, VEHICLES[v].desc, amt(quote(d.service, d.from, d.to, v).total))).join(''), 'Type de transport');
  if (st === 6) {
    const q = quote(d.service, d.from, d.to, d.veh, d.promo || '');
    const eta = etaMin(q.km);
    body = `<div class="mapbox gz-mapcard">${mapSVG({ theme: cTheme(), mission: { from: d.from, to: d.to, status: 'open', id: 'preview' }, aspect: 350 / 130, pxWidth: 350 })}</div>
    <div class="gz-card gz-est"><div class="gz-est-route"><div><i class="a"></i><b>${zoneName(d.from)}</b></div><div><i class="b"></i><b>${zoneName(d.to)}</b></div></div>
    <div class="gz-est-meta"><span>${ic('navi', 'sm')}${km(q.km)}</span><span>${ic('clock', 'sm')}environ ${eta} min</span><span>${ic(d.veh === 'tri' ? 'box' : 'moto', 'sm')}${VEHICLES[d.veh].name}</span></div>
    <div class="gz-est-price"><b class="num" data-count="${q.total}">${fmt(q.total)}</b><span>FCFA<small>Prix fixe</small></span></div>
    <div class="gz-est-det"><div class="kv"><span>Prise en charge</span><b class="num">${fcfa(q.base)}</b></div><div class="kv"><span>Distance (${km(q.km)})${d.veh !== 'std' ? ', ' + VEHICLES[d.veh].name.toLowerCase() : ''}</span><b class="num">${fcfa(q.dist)}</b></div>
    ${q.urgent ? `<div class="kv"><span>Priorité express</span><b class="num">${fcfa(q.urgent)}</b></div>` : ''}${q.disc ? `<div class="kv"><span>Code ${q.promo}</span><b class="ok num">−${fcfa(q.disc)}</b></div>` : ''}</div></div>
    <div class="field"><label for="promo">Code promo</label><div class="gz-inline"><input id="promo" class="input" style="text-transform:uppercase" data-bind="ui.client.promoInput" value="${esc(C().promoInput)}" placeholder="Ex. BIENVENUE"><button class="btn gz-btn dark sm" data-a="c_promo">Appliquer</button></div></div>
    ${fieldErr(d.err)}<p class="gz-fine">Le prix est fixé à la confirmation. Il ne change pas en cas d’embouteillage.</p>`;
  }
  if (st === 7) {
    const subs = { orange: 'Compte +223 76 •• •• 56', moov: 'Code de confirmation Moov Money', wave: 'Validation dans l’application Wave', cash: 'Payez le pilote à l’arrivée', card: 'Visa, Mastercard' };
    body = trip + grp(PAY_CHOICES.map(k => opt(d.pay === k, 'c_set', `data-k="pay" data-v="${k}"` + '', payLogo(k), PAYMENTS[k].name, subs[k])).join(''), 'Moyen de paiement') + escrowBox(null) + `<p class="gz-fine c">Paiement sécurisé par LigdiCash · Maquette : aucun paiement réel.</p>`;
  }
  if (st === 8) {
    const q = quote(d.service, d.from, d.to, d.veh, d.promo || '');
    body = `<div class="gz-ticket"><div class="gz-ticket-h"><span class="gz-row-ic">${ic(svc.icon)}</span><div class="grow"><b>${esc(svc.name)}</b><span>${VEHICLES[d.veh].name}</span></div><span class="gz-tag red">${km(q.km)}</span></div>
    <div class="gz-route"><div><i class="a"></i><span><small>Collecte</small><b>${zoneName(d.from)}</b></span></div><div><i class="b"></i><span><small>Destination</small><b>${zoneName(d.to)}</b></span></div></div>
    <div class="gz-perf"></div>${svc.person ? '' : `<div class="kv"><span>Destinataire</span><b>${esc(d.recName || '—')}</b></div>`}<div class="kv"><span>Paiement</span><b class="gz-kvpay">${payLogo(d.pay)}${PAYMENTS[d.pay].name}</b></div><div class="kv"><span>Dont frais LigdiCash</span><b class="num">${fcfa(dcashFee(q.total))}</b></div><div class="kv total"><span>Total à payer</span>${amt(q.total, 'lg')}</div></div>
    ${escrowBox(null, true)}<p class="gz-fine">En confirmant, vous acceptez les conditions de transport GOZEN. Annulation sans frais GOZEN tant qu’aucun pilote n’a accepté : seuls les frais de paiement LigdiCash (${fcfa(dcashFee(q.total))}) ne sont pas remboursables.</p>`;
    cta = `Confirmer et payer ${fcfa(q.total)}`;
  }
  return statusBar() + head + `<main class="gz-view pad gz-order" data-key="c-order-${st}">${body}<div class="gz-end s"></div></main><div class="cta-bar gz-cta"><button class="btn gz-btn red block" data-a="${st === 8 ? 'c_confirm' : 'c_next'}" ${ctaDis ? 'disabled' : ''}>${cta}</button></div>`;
}

/* ---------- suivi en temps réel ---------- */
const CLIENT_STEPS = m => SERVICES[m.service].person
  ? [['open', 'Commande confirmée'], ['accepted', 'Pilote trouvé'], ['to_pickup', 'En route vers vous'], ['picked', 'Course commencée'], ['delivering', 'En route vers la destination'], ['done', 'Arrivé']]
  : [['open', 'Commande confirmée'], ['accepted', 'Pilote trouvé'], ['to_pickup', 'En route vers la collecte'], ['picked', 'Colis récupéré'], ['delivering', 'En livraison'], ['done', 'Livré']];
const RANK = { open: 0, accepted: 1, to_pickup: 2, at_pickup: 2, picked: 3, delivering: 4, at_dest: 4, done: 5 };
function cTrack() {
  const m = byId(S.missions, C().active);
  if (!m || m.clientId !== cid()) return cHome(); // isolation : un client ne voit que ses propres commandes
  const svc = SERVICES[m.service]; const p = m.partnerId && byId(S.partners, m.partnerId);
  if (m.status === 'open') {
    return statusBar('red') + redHead('Recherche en cours', 'c_go', 'home', `<span class="gz-idchip num">${m.id}</span>`) + `<main class="gz-view gz-wait" data-key="c-wait">
    <div class="gz-radar" aria-hidden="true"><span></span><span></span><span></span><div class="gz-radar-core">${ic(svc.icon, 'lg')}</div></div>
    <h1 class="gz-h1 c">Recherche d’un pilote</h1><p class="gz-sub c">Votre demande est envoyée aux pilotes vérifiés autour de ${zoneName(m.from)}. En général moins de 2 minutes.</p>
    <div class="gz-card"><div class="gz-route"><div><i class="a"></i><span><small>Collecte</small><b>${zoneName(m.from)}</b></span></div><div><i class="b"></i><span><small>Destination</small><b>${zoneName(m.to)}</b></span></div></div><div class="kv"><span>${esc(svc.name)}</span><b class="num">${fcfa(m.price)}</b></div><div class="kv"><span>Paiement</span><b class="gz-kvpay">${payLogo(m.payment)}${payName(m.payment)}</b></div></div>
    ${escrowBox(m)}<div class="hint">${ic('info', 'sm')}<span>Démo : ouvrez <b>GOZEN Pilote</b> et acceptez la mission ${m.id}, ou laissez un pilote de démonstration la prendre.</span></div>
    <button class="btn gz-btn dark block" data-a="c_botAccept" data-id="${m.id}">Laisser un pilote de démo accepter</button>
    <button class="btn gz-btn outline block" data-a="c_cancel" data-id="${m.id}">Annuler la commande</button><div class="gz-end s"></div></main>`;
  }
  if (m.status === 'cancelled') return statusBar() + `<main class="gz-view" data-key="c-cx">${backHead('Commande ' + m.id)}${emptyState('x', 'Commande annulée', (m.cancelBy === 'client' ? 'Vous avez annulé cette commande.' : esc(m.cancelReason || 'Annulée par GOZEN.')) + (m.payment !== 'cash' ? ' ' + fcfa(m.refund ?? m.price) + ' vous sont remboursés sur ' + payName(m.payment) + (m.refundFee ? ' (frais de paiement LigdiCash de ' + fcfa(m.refundFee) + ' non remboursables).' : '.') + ' Simulation.' : ''), `<button class="btn gz-btn red" data-a="c_start" data-svc="${m.service}">Commander à nouveau</button>`)}</main>`;
  if (m.status === 'done') return cDone(m);
  const r = remainingKm(m); const rank = RANK[m.status]; const isOpen = !!C().trkOpen;
  const title = { accepted: `${p.first} a accepté`, to_pickup: svc.person ? `${p.first} arrive vers vous` : `${p.first} va chercher votre envoi`, at_pickup: `${p.first} est sur place`, picked: svc.person ? 'Course en cours' : 'Envoi récupéré', delivering: svc.person ? 'En route' : 'En livraison', at_dest: 'Arrivé à destination' }[m.status];
  const tr = TRACK_RANK[m.status]; const legOn = m.status === 'to_pickup' || m.status === 'delivering';
  const segs = svc.person ? ['Acceptée', 'En route', 'À bord', 'En trajet'] : ['Acceptée', 'En route', 'Prise en charge', 'En livraison'];
  const toward = rank < 3 ? m.from : m.to; const disc = m.discount || 0;
  const act = (a, icon, label, extra = '', badge = '') => `<button class="gz-tk-act" data-a="${a}" ${extra}><span class="gz-tk-act-ic">${ic(icon)}${badge}</span><span>${label}</span></button>`;
  return statusBar('red') + redHead('Suivi de ma mission', 'c_go', 'home', `<span class="gz-idchip num">${m.id}</span>`) + `<div class="gz-trk gz-tk" data-key="c-track">
  <div class="gz-trk-map"><div class="mapbox">${mapSVG({ theme: cTheme(), mission: m, aspect: 390 / 470, pxWidth: 390, pad: [80, 16, 346, 16] })}</div>
    <div class="gz-tk-pill" role="status"><i class="gz-tk-live" aria-hidden="true"></i><span class="grow"><small>${rank < 3 ? (svc.person ? 'Vers votre point de départ' : 'Vers la collecte') : 'Vers la destination'}</small><b>${esc(zoneName(toward))}</b></span><span class="gz-tk-pill-ic" aria-hidden="true">${ic('navi', 'sm')}</span></div>
  </div>
  <section class="gz-dsheet" data-sheet="peek" data-state="${isOpen ? 'open' : 'closed'}" data-toggle="c_trk" aria-label="Détails du suivi">
    <div class="gz-dsheet-grab" data-drag data-a="c_trk" role="button" tabindex="0" aria-label="${isOpen ? 'Réduire les détails' : 'Afficher les détails'}" aria-expanded="${isOpen}"><i></i></div>
    <div class="gz-dsheet-in" data-key="c-track-in">
      <div class="gz-tk-hero" data-drag><div class="grow"><span class="gz-tk-st">${esc(title)}</span><b class="gz-tk-eta num"><span data-eta="${m.id}">${etaMin(r)} min</span></b></div>
        <div class="gz-tk-arr"><small>Restant</small><b class="num" data-km="${m.id}">${km(r)}</b></div></div>
      <ol class="gz-tk-seg" aria-label="Avancement : ${segs[Math.max(0, tr)]}">${segs.map((l, i) => `<li class="${i < tr ? 'done' : i === tr ? 'cur' : ''}"${i === tr ? ' aria-current="step"' : ''}><span class="gz-tk-bar"><i${i === tr && legOn ? ` data-prog="${m.id}" style="width:${Math.round(m.progress * 100)}%"` : ''}></i></span><span class="gz-tk-lbl">${l}</span></li>`).join('')}</ol>
      <div class="gz-tk-drv"><div class="gz-tk-av" aria-hidden="true">${initials(p.name)}<i>${ic('moto', 'sm')}</i></div>
        <div class="grow"><b>${esc(p.name)}</b><span class="gz-tk-rt"><span class="gz-tk-star">${ic('star', 'sm')}<b class="num">${String(p.rating).replace('.', ',')}</b></span><span class="num">${p.reviews} avis</span></span></div>
        <div class="gz-tk-veh"><span class="gz-tk-plate num">${esc(p.vehicle.plate)}</span><small>${esc(p.vehicle.model || 'Moto')}</small></div></div>
      <div class="gz-tk-acts" role="group" aria-label="Contacter et partager">${act('c_call', 'phone', 'Appeler', `aria-label="Appeler ${esc(p.first)} (numéro masqué)"`)}${act('c_sheet', 'chat', 'Message', `data-t="chat" aria-label="Messages${m.chat.length ? ', ' + m.chat.length + ' non lus' : ''}"`, m.chat.length ? `<span class="gz-badge num">${m.chat.length}</span>` : '')}${act('c_share', 'share', 'Partager')}${act('c_sheet', 'help', 'Assistance', 'data-t="support"')}</div>
      ${m.status === 'at_dest' && !svc.person ? `<div class="gz-code"><span>Montrez ce QR au pilote</span>${secureQR('L', m.id + '-' + m.otp, m.price, m.createdAt, { px: 150, compact: true, title: 'QR de réception', note: 'À usage unique · expire à la livraison' })}<small>Seulement quand le colis est dans vos mains. ${m.payment === 'cash' ? 'Payez le pilote en espèces.' : 'GOZEN paie alors le pilote.'}</small></div>` : ''}
      <h3 class="gz-tk-h">Étapes de la commande</h3>
      <ol class="gz-tk-tl">${CLIENT_STEPS(m).map(([k, l], i) => { const lg = m.log.find(x => RANK[x.s] === i); const st = i <= rank ? 'done' : i === rank + 1 ? 'cur' : ''; return `<li class="${st}"><span class="gz-tk-dot" aria-hidden="true">${i <= rank ? ic('check', 'sm') : ''}</span><span class="grow">${l}${i === 2 || i === 3 ? `<small>${esc(zoneName(m.from))}</small>` : i === 5 ? `<small>${esc(zoneName(m.to))}</small>` : ''}</span><time class="num">${lg ? hhmm(lg.ts) : i === rank + 1 ? 'en cours' : ''}</time></li>`; }).join('')}</ol>
      <h3 class="gz-tk-h">Récapitulatif</h3>
      <div class="gz-tk-recap">
        <div class="gz-tk-route"><span><i class="a" aria-hidden="true"></i><small>${svc.person ? 'Départ' : 'Collecte'}</small><b>${esc(zoneName(m.from))}</b></span><span><i class="b" aria-hidden="true"></i><small>${svc.person ? 'Arrivée' : 'Livraison'}${m.recipient && m.recipient.name ? ' · ' + esc(m.recipient.name) : ''}</small><b>${esc(zoneName(m.to))}</b></span></div>
        <dl class="gz-tk-price"><div><dt>${esc(svc.name)} · <span class="num">${km(m.km)}</span></dt><dd class="num">${fcfa(m.price + disc)}</dd></div>${disc ? `<div><dt>Code promo ${esc(m.promo || '')}</dt><dd class="num ok">−${fcfa(disc)}</dd></div>` : ''}<div class="tot"><dt>Total payé</dt><dd class="num">${fcfa(m.price)}</dd></div><div class="pay"><dt>Paiement</dt><dd>${payLogo(m.payment)}${payName(m.payment)}</dd></div></dl>
        ${escrowBox(m, true)}
      </div>
      ${rank < 3 ? `<button class="btn gz-btn outline block gz-tk-cancel" data-a="c_cancel" data-id="${m.id}">Annuler la commande</button>` : ''}
      <p class="gz-fine c">Position GPS simulée et accélérée pour la démonstration.</p>${simNote()}
    </div></section></div>`;
}
function cDone(m) {
  const p = byId(S.partners, m.partnerId); const svc = SERVICES[m.service]; const u = C();
  return statusBar() + `<main class="gz-view gz-done" data-key="c-done-${m.id}">${backHead(svc.person ? 'Course terminée' : 'Livraison confirmée')}<div class="pad">
  <div class="gz-card gz-done-h">${confetti()}${checkDraw()}
  <h1 class="gz-h1 c">${svc.person ? 'Vous êtes arrivé' : 'Livré à ' + esc(m.recipient.name || 'votre destinataire')}</h1><p class="gz-sub c num">${m.id} · ${dmy(m.doneAt || m.createdAt)} à ${hhmm(m.doneAt || m.createdAt)} · ${zoneName(m.to)}</p>
  ${m.pointsEarned ? `<span class="gz-tag gold">+<span data-count="${m.pointsEarned}">${m.pointsEarned}</span> points fidélité</span>` : ''}</div>
  <section class="gz-done-trip" aria-label="Trajet effectué"><div class="mapbox gz-done-map">${mapSVG({ theme: cTheme(), mission: m, lite: true, pad: [22, 22, 22, 22] })}</div>
  <div class="gz-tk-route"><span><i class="a" aria-hidden="true"></i><small>${svc.person ? 'Départ' : 'Collecte'}</small><b>${esc(zoneName(m.from))}</b></span><span><i class="b" aria-hidden="true"></i><small>${svc.person ? 'Arrivée' : 'Livré'} · <span class="num">${km(m.km)}</span></small><b>${esc(zoneName(m.to))}</b></span></div></section>
  ${svc.person ? '' : `<h3 class="gz-h3">Preuves de livraison</h3>
  ${fakePhoto('drop', m)}
  <div class="gz-card" style="margin-top:12px"><div class="kv"><span>QR de réception</span><b class="ok">${m.proof.qr || m.proof.code ? 'Scanné' : 'Non requis'}</b></div><div class="kv"><span>Reçu par</span><b>${esc(m.proof.signName || m.recipient.name || 'Destinataire')}</b></div>
  ${secureQR('E', m.id, m.price, m.doneAt || m.createdAt, { px: 96, compact: true, title: 'Preuve de livraison ' + m.id, note: 'Photos, position et QR scellés par GOZEN' })}<div class="gz-fine">Signature</div>${m.proof.signature ? `<img class="gz-sig" src="${m.proof.signature}" alt="Signature du destinataire">` : `<svg class="gz-sig" viewBox="0 0 300 70" role="img" aria-label="Signature simulée"><path d="M20 45c20-30 30 10 45-8s15-20 25 5 20-12 30-5 10 18 25 6 25-20 40-4" fill="none" stroke="#23262D" stroke-width="2"/></svg>`}</div>`}
  <h3 class="gz-h3">Notez ${esc(p.first)}</h3>
  ${m.rated ? `<div class="gz-card row">${stars(m.rating)}<span class="small muted grow">Merci, votre avis aide toute la communauté.</span></div>` : `<div class="gz-card"><div class="gz-stars">${[1, 2, 3, 4, 5].map(i => `<button data-a="c_rate" data-v="${i}" aria-label="${i} étoile${i > 1 ? 's' : ''}" class="${i <= u.rating ? 'on' : ''}"><svg viewBox="0 0 24 24">${ICONS.star}</svg></button>`).join('')}</div>
  <textarea class="input" style="margin-top:12px" placeholder="Un commentaire (facultatif)" aria-label="Commentaire" data-bind="ui.client.ratingText">${esc(u.ratingText)}</textarea><button class="btn gz-btn red block" style="margin-top:12px" data-a="c_sendRating" data-id="${m.id}" ${u.rating ? '' : 'disabled'}>Envoyer mon avis</button></div>`}
  <div class="gz-inline gz-done-acts"><button class="btn gz-btn outline sm grow" data-a="c_sheet" data-t="receipt" data-id="${m.id}">${ic('receipt', 'sm')}Reçu</button><button class="btn gz-btn outline sm grow" data-a="c_sheet" data-t="support">${ic('help', 'sm')}Réclamation</button></div>
  <button class="btn gz-btn red block gz-reorder" data-a="c_reorder" data-id="${m.id}">${ic('moto', 'sm')}Commander à nouveau</button>
<div class="gz-end s"></div></div></main>`;
}

/* ---------- commandes, adresses, fidélité, profil ---------- */
const O_FILTERS = [['all', 'Toutes'], ['ride', 'Courses'], ['deliv', 'Livraisons'], ['shop', 'Achats']];
const oKind = m => SERVICES[m.service].person ? 'ride' : m.service === 'courses' ? 'shop' : 'deliv';
function cOrders() {
  const f = C().ofilter || 'all';
  const all = S.missions.filter(m => m.clientId === cid());
  const mine = all.filter(m => f === 'all' || oKind(m) === f);
  const live = mine.filter(m => m.status === 'open' || ACTIVE.includes(m.status));
  const past = mine.filter(m => !live.includes(m));
  const done = all.filter(m => m.status === 'done'); const spent = done.reduce((t, m) => t + m.price, 0); const kmT = done.reduce((t, m) => t + (m.km || 0), 0);
  const groups = []; past.forEach(m => { const l = new Date(m.createdAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); const g = groups.find(x => x[0] === l); g ? g[1].push(m) : groups.push([l, [m]]); });
  return statusBar() + `<main class="gz-view gz-tabview" data-key="c-orders"><header class="gz-top plain"><h1 class="gz-title">Commandes</h1></header>
  ${all.length ? `<section class="gz-ohero" aria-label="Résumé de mes commandes"><span class="gz-ohero-k">Total dépensé</span>${amt(spent, 'xl')}<div class="gz-ohero-s"><div><b class="num">${done.length}</b><span>terminées</span></div><div><b class="num">${km(kmT)}</b><span>parcourus</span></div><div><b class="num">${live.length}</b><span>en cours</span></div></div></section>` : ''}
  <div class="gz-filters" role="group" aria-label="Filtrer mes commandes">${O_FILTERS.map(([k, l]) => `<button data-a="c_ofilter" data-v="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div><div class="pad">
  ${skel('c-orders') ? skelRows(4) : `${live.length ? `<h3 class="gz-h3">En cours</h3><div class="gz-orders">${live.map(orderCard).join('')}</div>` : ''}
  ${groups.map(([l, ms]) => `<h3 class="gz-h3 gz-cap">${l}</h3><div class="gz-orders">${ms.map(orderCard).join('')}</div>`).join('')}<div class="gz-orders ${past.length ? 'is-none' : ''}">${past.length ? '' : (f === 'all' ? emptyState('box', 'Aucune commande', 'Votre première commande apparaîtra ici avec son suivi et son reçu.', `<button class="btn gz-btn red sm" data-a="c_new">Commander</button>`) : emptyState('search', 'Rien dans « ' + O_FILTERS.find(x => x[0] === f)[1] + ' »', 'Aucune commande de ce type pour l’instant. Essayez un autre filtre.', `<button class="btn gz-btn outline sm" data-a="c_ofilter" data-v="all">Voir toutes les commandes</button>`))}</div>`}
  ${simNote()}<div class="gz-end"></div></div></main>`;
}
const ADDR_DEF = [{ id: 'AD-1', kind: 'home', i: 'home', name: 'Maison', z: 'aci', d: 'Rue 314, porte 22' }, { id: 'AD-2', kind: 'work', i: 'building', name: 'Bureau', z: 'centre', d: 'Immeuble Kanaga, 3e étage' }, { id: 'AD-3', kind: 'other', i: 'heart', name: 'Chez maman', z: 'badalabougou', d: 'Près de la mosquée' }];
const COMMUNES = { lafiabougou: 'Commune IV', hamdallaye: 'Commune IV', aci: 'Commune IV', centre: 'Commune III', badalabougou: 'Commune V', kalaban: 'Commune V', sogoniko: 'Commune VI', faladie: 'Commune VI', magnambougou: 'Commune VI', djicoroni: 'Commune IV', sebenikoro: 'Commune IV', lassa: 'Commune IV', darsalam: 'Commune III', pointg: 'Commune III', bamakocoura: 'Commune III', missira: 'Commune II', medina: 'Commune II', bagadadji: 'Commune II', hippodrome: 'Commune II', quinzambougou: 'Commune II', niarela: 'Commune II', korofina: 'Commune I', djelibougou: 'Commune I', banconi: 'Commune I', boulkassou: 'Commune I', torokoro: 'Commune V', daoudabougou: 'Commune V', sabalibougou: 'Commune V', bacodjicoroni: 'Commune V', banankabougou: 'Commune VI', niamakoro: 'Commune VI', yirimadio: 'Commune VI', missabougou: 'Commune VI', senou: 'Commune VI', kalabancoro: 'Cercle de Kati' };
const addrList = () => profOf().addrs || ADDR_DEF;
function cAddresses() {
  const ADDRS = addrList();
  const pin = (x, y, l, on) => `<g transform="translate(${x} ${y})"><circle r="${on ? 15 : 11}" class="${on ? 'pa' : 'pb'}"/><circle r="${on ? 5 : 4}" fill="#fff"/><text y="${on ? 32 : 27}" text-anchor="middle">${l}</text></g>`;
  return statusBar() + `<main class="gz-view gz-tabview" data-key="c-addr"><header class="gz-top plain"><h1 class="gz-title">Adresses</h1></header><div class="pad">
  <section class="gz-amap" aria-label="Vos ${ADDRS.length} adresses sur la carte de Bamako (illustration)"><svg viewBox="0 0 350 150" aria-hidden="true"><path class="rv" d="M-10 112C60 96 110 120 180 104S300 70 360 84v80H-10z"/><g class="st"><path d="M0 40h350M0 78h350M70 0v150M160 0v150M250 0v150M20 150L140 0M210 150L330 0"/></g><path class="rt" d="M78 56C120 66 140 52 170 60S230 96 262 92"/>${pin(78, 52, 'Maison', true)}${pin(170, 58, 'Bureau', false)}${pin(262, 88, 'Maman', false)}</svg>
  <div class="gz-amap-c"><b class="num">${ADDRS.length}</b><span>adresse${ADDRS.length > 1 ? 's' : ''} enregistrée${ADDRS.length > 1 ? 's' : ''}</span></div></section>
  <p class="gz-sub">Touchez une adresse pour y faire livrer un colis.</p>
  <div class="gz-list gz-addrs">${ADDRS.map(a => `<div class="gz-arow"><button class="gz-row" data-a="c_fav" data-z="${a.z}"><span class="gz-row-ic">${ic(a.i)}</span><span class="grow"><b>${esc(a.name)}</b><span>${zoneName(a.z)} · ${COMMUNES[a.z] || ''}${a.d ? ' · ' + esc(a.d) : ''}</span></span></button><button class="gz-icbtn gz-aedit" data-a="c_addrEdit" data-id="${a.id}" aria-label="Modifier ${esc(a.name)}">${ic('pen', 'sm')}</button></div>`).join('')}
  <button class="gz-row gz-row-add" data-a="c_addrNew"><span class="gz-row-ic">${ic('plus')}</span><span class="grow"><b>Ajouter une adresse</b><span>Maison, bureau ou un autre lieu</span></span></button></div>
  ${simNote()}<div class="gz-end"></div></div></main>`;
}
function cAddrSheet() {
  const f = C().ad || {}; const kinds = [['home', 'home', 'Maison'], ['work', 'building', 'Bureau'], ['other', 'pin', 'Autre']];
  return `${sheetHead(f.id ? 'pen' : 'pin', f.id ? 'Modifier l’adresse' : 'Nouvelle adresse')}<div class="gz-aform">
  <div class="field"><label id="ad-kl">Type d’adresse</label><div class="gz-kchips" role="radiogroup" aria-labelledby="ad-kl">${kinds.map(([k, i, l]) => `<button role="radio" aria-checked="${f.kind === k}" data-a="c_adSet" data-k="kind" data-v="${k}">${ic(i, 'sm')}<span>${l}</span></button>`).join('')}</div></div>
  ${f.kind === 'other' ? cpfield('ad-n', 'Nom du lieu', 'ui.client.ad.name', f.name, 'placeholder="Ex. Chez maman, Salle de sport" maxlength="30" autocomplete="off"') : ''}
  <div class="field"><label id="ad-zl">Quartier</label><div class="gz-zchips" role="radiogroup" aria-labelledby="ad-zl">${Object.entries(ZONES).filter(([k]) => S.settings.served[k]).map(([k, z]) => `<button role="radio" aria-checked="${f.z === k}" data-a="c_adSet" data-k="z" data-v="${k}">${esc(z.name)}</button>`).join('')}</div></div>
  ${cpfield('ad-d', 'Précisions pour le pilote', 'ui.client.ad.d', f.d, 'placeholder="Rue, porte, repère connu" maxlength="60" autocomplete="off"')}
  <div class="gz-note">${ic('pin', 'sm')}<span>Position précise : le pilote voit le point exact sur la carte au moment de la course (simulé).</span></div></div>${fieldErr(f.err)}
  <button class="btn gz-btn red block" data-a="c_adSave">${f.id ? 'Enregistrer les changements' : 'Enregistrer l’adresse'}</button>
  ${f.id ? `<button class="btn gz-btn outline block" style="margin-top:10px" data-a="c_adDel">Supprimer cette adresse</button>` : `<button class="btn gz-btn outline block" style="margin-top:10px" data-a="c_closeSheet">Annuler</button>`}${simNote()}`;
}
function cLoyalty() {
  const me = client(); const t = tierOf(me.points), nt = nextTier(me.points);
  const prog = nt ? (me.points - t.min) / (nt.min - t.min) : 1;
  const rewards = [['Livraison offerte (jusqu’à 1 500 FCFA)', 400], ['Jusqu’à 1 500 F offerts sur un moto-taxi', 250], ['Course express sans frais de priorité', 300], ['Bon d’achat pilote 5 000 FCFA', 1200]];
  return statusBar() + `<main class="gz-view" data-key="c-loy">${backHead('GOZEN Fidélité', 'c_go', 'profile')}<div class="pad">
  <div class="gz-tier"><div class="row between"><span>Votre niveau</span><img src="assets/logo-white.svg" alt="GOZEN" width="70" height="16"></div><b class="gz-tier-n">${t.n}</b><div class="row between"><b class="num"><span data-count="${me.points}">${fmt(me.points)}</span> points</b>${nt ? `<span class="num">${fmt(nt.min - me.points)} pour ${nt.n}</span>` : ''}</div>
  <div class="gz-tier-bar"><i style="transform:scaleX(${prog.toFixed(3)})"></i></div><div class="gz-tiers">${TIERS.map(x => `<span class="${x.n === t.n ? 'on' : ''}">${x.n}</span>`).join('')}</div></div>
  <p class="gz-fine">1 point pour 100 FCFA dépensés. ${t.n === 'Bronze' ? '' : 'Avantage ' + t.n + ' : support prioritaire et annulation gratuite étendue à 3 minutes.'}</p>
  <h3 class="gz-h3">Récompenses</h3>
  <div class="gz-list">${rewards.map(([l, c]) => `<div class="gz-row"><span class="gz-row-ic gold">${ic('gift')}</span><span class="grow"><b>${l}</b><span class="num">${fmt(c)} points</span></span><button class="btn gz-btn xs ${me.points >= c ? 'red' : 'outline'}" data-a="c_redeem" data-c="${c}" data-l="${esc(l)}" ${me.points >= c ? '' : 'disabled'}>Utiliser</button></div>`).join('')}</div>
  <h3 class="gz-h3">Parrainage</h3>
  <div class="gz-list"><button class="gz-row" data-a="c_sheet" data-t="pref"><span class="gz-row-ic gold">${ic('users')}</span><span class="grow"><b>Invitez un proche</b><span>1 000 FCFA offerts · code <b class="num">${refCode()}</b> · QR à scanner</span></span>${ic('chev', 'sm')}</button></div>
  <h3 class="gz-h3">Historique des points</h3>
  <div class="gz-list">${S.missions.filter(m => m.clientId === cid() && m.status === 'done').slice(0, 5).map(m => `<div class="gz-row small"><span class="grow">${m.id} · ${SERVICES[m.service].short}</span><b class="num ok">+${Math.floor(m.price / 100)}</b></div>`).join('')}<div class="gz-row small"><span class="grow">Bonus de bienvenue</span><b class="num ok">+200</b></div></div>${simNote()}<div class="gz-end s"></div></div></main>`;
}
const CIDST = { verified: ['Vérifié', 'ok'], pending: ['En cours', 'warn'], none: ['À faire', 'info'] };
const cAvatar = (me, p, cls = '') => `<div class="gz-avatar ${cls}" ${p.color ? `style="background:${p.color};color:#fff"` : ''}>${initials(me.name)}</div>`;
const cprow = (i, l, sub, a, attrs = '', val = '', tone = '') => `<button class="gz-row" data-a="${a}" ${attrs}><span class="gz-row-ic ${tone}">${ic(i)}</span><span class="grow"><b>${l}</b>${sub ? `<span>${sub}</span>` : ''}</span>${val}${ic('chev', 'sm')}</button>`;
const cpsw = (i, l, sub, on, attrs) => `<button class="gz-row" role="switch" aria-checked="${on}" ${attrs}><span class="gz-row-ic">${ic(i)}</span><span class="grow"><b>${l}</b><span>${sub}</span></span><span class="toggle" aria-hidden="true" aria-checked="${on}"></span></button>`;
function cProfile() {
  const me = client(); const p = profOf(); const st = profStats(); const t = tierOf(me.points); const id = CIDST[p.idStatus];
  const since = new Date(me.joined).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const sec = (title, rows) => `<h3 class="gz-h3 s">${title}</h3><div class="gz-list">${rows.join('')}</div>`;
  const nt = nextTier(me.points); const prog = nt ? (me.points - t.min) / (nt.min - t.min) : 1;
  return statusBar() + `<main class="gz-view gz-tabview" data-key="c-prof"><header class="gz-top plain"><h1 class="gz-title">Profil</h1></header><div class="pad">
  <section class="gz-phero" aria-label="Mon profil"><div class="gz-phero-t"><button class="gz-pav" data-a="c_sheet" data-t="pphoto" aria-label="Changer ma photo">${cAvatar(me, p, 'lg')}<span class="gz-pav-b">${ic('camera', 'sm')}</span></button>
    <div class="grow"><b class="gz-pname">${esc(me.name)}</b><span class="gz-phero-ph num">${esc(me.phone)}</span>${p.idStatus === 'verified' ? `<span class="gz-vbadge">${ic('check', 'sm')}Compte vérifié</span>` : `<span class="gz-vbadge off">Compte non vérifié</span>`}</div></div>
    <div class="gz-phero-s"><div><b class="num">${st.n}</b><span>Commandes</span></div><div><b class="num">${String(st.rating).replace('.', ',')}<i aria-hidden="true">★</i></b><span>Ma note</span></div><div><b class="num">${fmt(st.saved)}</b><span>FCFA économisés</span></div></div>
    <button class="gz-phero-tier" data-a="c_go" data-s="loyalty"><span class="gz-phero-medal" aria-hidden="true">${ic('gift', 'sm')}</span><span class="grow"><b>GOZEN Fidélité · ${t.n}</b><span class="num">${fmt(me.points)} points${nt ? ' · encore ' + fmt(nt.min - me.points) + ' pour ' + nt.n : ''}</span><i class="gz-phero-bar" aria-hidden="true"><i style="transform:scaleX(${prog.toFixed(3)})"></i></i></span>${ic('chev', 'sm')}</button></section>
  <p class="gz-pmeta">Membre depuis ${since} · ${esc(p.email || 'sans e-mail')}</p>
  ${p.delAt ? `<div class="gz-pwarn" role="alert">${ic('alert', 'sm')}<span>Suppression du compte prévue le ${new Date(p.delAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}. <button class="gz-link" data-a="c_delCancel">Annuler</button></span></div>` : ''}
  ${sec('Mon compte', [cprow('user', 'Informations personnelles', 'Nom, téléphone, e-mail, langue', 'c_pOpen'), cprow('idcard', 'Vérification d’identité', p.idStatus === 'verified' ? 'Pièce vérifiée le ' + dmy(p.idDate) : 'Prouvez votre identité en 2 minutes', 'c_sheet', 'data-t="pid"', `<span class="gz-tag ${id[1]}">${id[0]}</span>`), cprow('phone', 'Contacts d’urgence', p.emerg.length ? p.emerg.length + (p.emerg.length > 1 ? ' contacts prévenus' : ' contact prévenu') + ' en cas d’alerte' : 'Aucun contact enregistré', 'c_sheet', 'data-t="pemerg"')])}
  ${sec('Argent', [cprow('receipt', 'Paiements et reçus', 'Moyens de paiement, historique, remboursements', 'c_wallet', 'data-from="profile"'), cprow('building', 'Compte entreprise', p.biz.on ? esc(p.biz.name) : 'Facultatif · pour vos livraisons pro', 'c_sheet', 'data-t="pbiz"', `<span class="gz-tag ${p.biz.on ? 'ok' : ''}">${p.biz.on ? 'Actif' : 'Inactif'}</span>`), cprow('chart', 'Mes statistiques', st.km + ' km · ' + st.parcels + ' colis', 'c_sheet', 'data-t="pstats"')])}
  ${sec('Sécurité et confidentialité', [cprow('shield', 'Sécurité', (p.bio ? 'Face ID actif' : 'Face ID désactivé') + ' · ' + (p.pin ? 'PIN actif' : 'sans PIN') + ' · ' + p.devices.length + ' appareils', 'c_sheet', 'data-t="psec"', '', 'ok'), cprow('eye', 'Confidentialité et données', 'Position, consentements, mes données', 'c_sheet', 'data-t="privacy"'), cprow('lock', 'Verrouiller l’application', 'Code PIN ou biométrie à la réouverture', 'lockApp', 'data-app="client"')])}
  ${sec('Application', [themeSeg('client'), cprow('gear', 'Paramètres', PROF_LANGS[p.lang] + ' · notifications · sons', 'c_sheet', 'data-t="settings"'), cprow('help', 'Aide et réclamations', 'Questions, suivi de vos réclamations', 'c_sheet', 'data-t="support"'), cprow('doc', 'Mentions légales', 'Conditions, confidentialité, version', 'c_sheet', 'data-t="plegal"')])}
  <div class="gz-list gz-logout"><button class="gz-row" data-a="c_logout"><span class="gz-row-ic bad">${ic('logout')}</span><span class="grow"><b>Se déconnecter</b></span></button></div>${simNote()}${akenCredit()}<div class="gz-end"></div></div></main>`;
}
function notifScreen(app, act, back) {
  const key = app === 'client' ? 'client:' + cid() : 'partner:' + S.ui.partner.current;
  const all = S.notifs.filter(n => n.to === key);
  const kindIco = { ok: 'check', warn: 'alert', info: 'bell' };
  const isC = app === 'client'; const nUn = all.filter(n => !n.read).length;
  const tab = isC ? (C().ntab || 'all') : 'all';
  const list = tab === 'unread' ? all.filter(n => !n.read) : all;
  const row = n => { const inner = `<span class="gz-row-ic ${n.kind === 'ok' ? 'ok' : n.kind === 'warn' ? 'gold' : ''}">${ic(kindIco[n.kind] || 'bell')}</span><span class="grow"><b>${esc(n.title)}</b><span>${esc(n.body)}</span><small>${when(n.ts)} · ${n.channel === 'sms' ? 'SMS simulé' : 'Notification push'}</small></span>${n.read ? '' : '<i class="gz-unread" aria-label="Non lue"></i>'}`;
    return isC ? `<button class="gz-row top ${n.read ? '' : 'unread'}" data-a="c_readOne" data-id="${n.id}">${inner}</button>` : `<div class="gz-row top">${inner}</div>`; };
  const tabs = isC ? `<div class="gz-tabs" role="tablist" aria-label="Filtrer les notifications">${[['unread', 'Non lues', nUn], ['all', 'Toutes', all.length]].map(([k, l, c]) => `<button role="tab" aria-selected="${tab === k}" data-a="c_ntab" data-v="${k}">${l}<i class="num">${c}</i></button>`).join('')}</div>` : '';
  const empty = tab === 'unread' ? emptyState('check', 'Vous êtes à jour', 'Aucune notification non lue. Retrouvez les anciennes dans l’onglet Toutes.') : emptyState('bell', 'Rien de nouveau', 'Les confirmations de commande et de livraison arriveront ici.');
  const prefs = '';
  return statusBar() + `<main class="gz-view" data-key="${app}-notifs">${backHead('Notifications', act, back, nUn ? `<button class="gz-link" data-a="markRead" data-to="${key}">Tout lire</button>` : '')}<div class="pad">${tabs}
  <div class="gz-list">${list.map(row).join('') || empty}</div>${prefs}${isC ? simNote() : ''}<div class="gz-end s"></div></div></main>`;
}

/* ---------- paiements et reçus : le client paie chaque service par LigdiCash, sans portefeuille ---------- */
function cWallet() {
  const mine = S.missions.filter(m => m.clientId === cid() && m.payment !== 'cash');
  const held = mine.filter(m => escrowOf(m) === 'held').reduce((t, m) => t + m.price, 0);
  const refunded = mine.filter(m => escrowOf(m) === 'refunded').reduce((t, m) => t + (m.refund ?? m.price), 0);
  const ES = { held: ['Conservé', 'warn'], released: ['Versé au pilote', 'ok'], refunded: ['Remboursé', 'info'] };
  return statusBar() + `<main class="gz-view gz-wallet" data-key="c-wallet">${backHead('Paiements et reçus', 'c_go', C().wback || 'profile')}<div class="pad">
  <section class="gz-whero"><span class="gz-whero-k">${ic('shield', 'sm')}Conservé par GOZEN</span>${amt(held, 'xl')}<p>Versé au pilote à la fin de chaque mission.</p><div class="gz-whero-s"><div><span>Remboursé</span><b class="num">${fcfa(refunded)}</b></div><div><span>Paiements</span><b class="num">${mine.length}</b></div></div></section>
  <p class="gz-sub">Vous payez chaque service à la commande, par LigdiCash. Aucun portefeuille à recharger.</p>
  <button class="gz-row gz-prefs" data-a="c_sheet" data-t="zenhelp"><span class="gz-row-ic">${ic('shield')}</span><span class="grow"><b>Comment fonctionne le paiement protégé</b><span>Versé au pilote seulement si la mission est faite</span></span>${ic('chev', 'sm')}</button>
  <div class="gz-sec in"><h2>Moyens de paiement</h2><button class="gz-link" data-a="c_sheet" data-t="payments">Gérer</button></div>
  <div class="gz-list">${['orange', 'wave'].map(k => `<div class="gz-row">${payLogo(k)}<span class="grow"><b>${PAYMENTS[k].name}</b><span>${k === 'orange' ? 'Par défaut · +223 76 •• •• 56' : 'Utilisé une fois'}</span></span></div>`).join('')}</div>
  <div class="gz-sec in"><h2>Historique des paiements</h2></div>
  ${skel('c-wallet') ? skelRows(3) : `<div class="gz-list">${mine.map(m => { const e = ES[escrowOf(m)]; return `<button class="gz-row gz-payrow" data-a="c_sheet" data-t="receipt" data-id="${m.id}"><span class="gz-row-ic">${ic(SERVICES[m.service].icon)}</span><span class="grow"><b>${SERVICES[m.service].name}</b><span>${dmy(m.createdAt)} · ${payName(m.payment)}</span></span><span class="gz-row-r">${amt(m.price)}<span class="gz-tag ${e[1]}">${e[0]}</span></span></button>`; }).join('') || emptyState('receipt', 'Aucun paiement', 'Vos paiements et reçus apparaîtront ici après votre première commande.', `<button class="btn gz-btn red sm" data-a="c_new">Commander</button>`)}</div>`}
  <p class="gz-fine">Frais de paiement LigdiCash inclus dans le prix affiché. Taux de démonstration.</p>${simNote()}<div class="gz-end"></div></div></main>`;
}

/* ---------- feuilles ---------- */
const FAQ = [
  ['Comment est calculé le prix ?', 'Le prix dépend de la distance et du type de transport. Il est affiché avant la validation et ne change pas en cas d’embouteillage.'],
  ['Puis-je annuler ma commande ?', 'Oui, gratuitement tant qu’aucun pilote n’a accepté. Ensuite, contactez le support depuis le suivi.'],
  ['Quand le pilote est-il payé ?', 'Vous payez à la commande. GOZEN garde l’argent et le verse au pilote seulement quand la mission est terminée. Sinon, vous êtes remboursé.'],
  ['Que faire si mon colis est en retard ?', 'Ouvrez l’onglet Aide, touchez « Mon envoi est en retard » : un conseiller vous répond sous 30 minutes.'],
  ['À quoi sert le code de réception ?', 'Vous le donnez au pilote seulement quand vous avez votre envoi en main. Il prouve que la livraison a bien eu lieu.'],
  ['Mes données sont-elles protégées ?', 'Votre compte est séparé des autres et protégé par SMS et biométrie. Votre position n’est utilisée que pendant une commande.'],
];
const PREFS = [['orders', 'Commandes et suivi', 'Pilote trouvé, arrivée, livraison'], ['pay', 'Paiements et reçus', 'Recharges, paiements, remboursements'], ['promo', 'Offres et promotions', 'Codes promo et avantages fidélité'], ['sms', 'Doubler par SMS', 'Recevoir aussi les étapes clés par SMS']];
const prefsOf = () => { S.cprefs = S.cprefs || {}; return S.cprefs[cid()] = Object.assign({ orders: true, pay: true, promo: false, sms: true }, S.cprefs[cid()]); };
const sheetWrap = (inner, close, dark = false) => `<div class="gz-sheet-back" data-exit ${close ? `data-a="${close}"` : ''}><div class="gz-sheet ${dark ? 'dark' : ''}" role="dialog" aria-modal="true" data-a="noop" data-sheet="modal" ${close ? `data-close="${close}"` : ''}><div class="gz-sheet-grab" data-drag><i></i></div>${inner}</div></div>`;
function cSheet(t) {
  const ps = cProfSheet(t); if (ps) return ps;
  if (t.type === 'bio') return sheetWrap(bioSheetHTML('client', t.purpose, cTheme() === 'dark'), '');
  if (t.type === 'osperm') return cOsPerm(t.id);
  if (t.type === 'addr') return sheetWrap(cAddrSheet(), 'c_closeSheet');
  if (t.type === 'topup') t = { type: 'payments' };
  if (t.type === 'move') t = { type: 'receipts' };
  if (t.type === 'social') {
    const pv = t.id === 'Google' ? 'Google' : 'Apple'; const hide = C().socialMail === 'hide';
    return sheetWrap(`<div class="gz-soc"><span class="gz-soc-logo ${pv.toLowerCase()}">${SOCIAL_SVG[pv]}</span><h2 class="gz-h2 c">${pv === 'Apple' ? 'Se connecter avec Apple' : 'Continuer avec Google'}</h2><p class="gz-fine c">GOZEN recevra votre nom${pv === 'Apple' ? ' et, si vous le voulez, votre e-mail' : ', votre e-mail et votre photo'}. Votre numéro sera vérifié par SMS juste après.</p>
    <div class="gz-soc-acc"><span class="gz-avatar">AD</span><span class="grow"><b>Awa Diarra</b><span>awa.diarra@exemple.ml</span></span><span class="gz-tag">Fictif</span></div>
    ${pv === 'Apple' ? `<div class="gz-au-list" role="radiogroup" aria-label="Adresse e-mail transmise">${[['share', 'Partager mon e-mail', 'awa.diarra@exemple.ml'], ['hide', 'Masquer mon e-mail', 'Apple transmet une adresse relais']].map(([k, l, d]) => `<button class="gz-opt" role="radio" aria-checked="${k === 'hide' ? hide : !hide}" data-a="c_socialSet" data-v="${k}"><span class="grow"><b>${l}</b><span>${d}</span></span><span class="radio"></span></button>`).join('')}</div>` : ''}
    <button class="btn gz-btn ${pv === 'Apple' ? 'dark' : 'red'} block" data-a="c_socialOk" data-v="${pv}">Continuer</button><button class="btn gz-btn ghost block" data-a="c_closeSheet">Annuler</button><p class="simnote">Maquette · connexion ${pv} simulée</p></div>`, 'c_closeSheet');
  }
  const m = byId(S.missions, C().active);
  let h = '';
  if (t.type === 'menu') return ''; /* menu latéral supprimé : chaque accès existe une seule fois ailleurs */
  if (t.type === 'chat') {
    const p = byId(S.partners, m.partnerId);
    h = `${sheetHead('chat', 'Messages avec ' + esc(p.first))}<p class="gz-fine">Numéros masqués des deux côtés.</p><div class="gz-chat">${m.chat.map(c => `<div class="msg ${c.from === 'client' ? 'me' : ''}">${esc(c.text)}<small>${hhmm(c.ts)}</small></div>`).join('') || '<p class="small muted">Écrivez au pilote, il voit le message dans son application.</p>'}</div>
    <div class="gz-quick">${['Je suis devant le portail', 'Pouvez-vous appeler en arrivant ?', 'Merci !'].map(q => `<button class="gz-chip" data-a="c_chat" data-text="${q}">${q}</button>`).join('')}</div>
    <div class="gz-inline"><input class="input" data-bind="ui.client.chatText" placeholder="Votre message" aria-label="Votre message" value="${esc(C().chatText || '')}"><button class="gz-round red" data-a="c_chat" aria-label="Envoyer">${ic('send', 'sm')}</button></div>`;
  }
  if (t.type === 'support') {
    const u = C(); const tab = u.supTab || 'help';
    const mine = S.tickets.filter(x => x.from === 'client' && x.who === client().name);
    const TK = { open: ['Ouverte', 'info'], progress: ['En cours', 'warn'], closed: ['Résolue', 'ok'] };
    const faq = FAQ.map(([q, a], i) => `<div class="gz-faq ${u.faq === i ? 'open' : ''}"><button data-a="c_faq" data-i="${i}" aria-expanded="${u.faq === i}" id="faq-q${i}" aria-controls="faq-a${i}"><span class="grow">${q}</span>${ic('chev', 'sm')}</button>${u.faq === i ? `<p id="faq-a${i}" role="region" aria-labelledby="faq-q${i}">${a}</p>` : ''}</div>`).join('');
    h = `${sheetHead('help', 'Aide et réclamations')}<div class="gz-tabs in" role="tablist">${[['help', 'Aide'], ['claims', 'Mes réclamations', mine.length]].map(([k, l, c]) => `<button role="tab" aria-selected="${tab === k}" data-a="c_suptab" data-v="${k}">${l}${c !== undefined ? `<i class="num">${c}</i>` : ''}</button>`).join('')}</div>` +
      (tab === 'help' ? `<h3 class="gz-h3 s">Questions fréquentes</h3><div class="gz-faqs gz-grp">${faq}</div><h3 class="gz-h3 s">Signaler un problème</h3><p class="gz-fine">Votre réclamation est transmise au service client GOZEN et suivie jusqu’à sa résolution.</p><div class="gz-list">${['Mon envoi est en retard', 'Le pilote ne répond pas', 'Problème de paiement', 'Envoi endommagé', 'Objet oublié'].map(x => `<button class="gz-row" data-a="c_ticket" data-s="${x}"><span class="grow"><b>${x}</b></span>${ic('chev', 'sm')}</button>`).join('')}</div><button class="btn gz-btn outline block" style="margin-top:12px" data-a="c_call">${ic('phone', 'sm')}Appeler le support (7 h – 22 h)</button>`
      : `<div class="gz-list">${mine.map(x => `<div class="gz-row top gz-claim"><span class="gz-row-ic">${ic('help')}</span><span class="grow"><b>${esc(x.subject)}</b><span class="num">${x.id} · ${x.missionId && x.missionId !== '—' ? 'commande ' + x.missionId : 'sans commande liée'} · ${when(x.ts)}</span></span><span class="gz-tag ${TK[x.status][1]}">${TK[x.status][0]}</span></div>`).join('') || emptyState('help', 'Aucune réclamation', 'Vous n’avez rien signalé. En cas de souci avec une commande, ouvrez l’onglet Aide.', `<button class="btn gz-btn outline sm" data-a="c_suptab" data-v="help">Signaler un problème</button>`)}</div>${simNote()}`);
  }
  if (t.type === 'receipt') {
    const r = byId(S.missions, t.id) || m;
    const kv = (a, b) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`;
    h = `<div class="gz-rcpt"><div class="gz-rcpt-h"><img src="assets/logo.svg" alt="GOZEN" width="96" height="21"><span class="gz-tag ok">${r.status === 'cancelled' ? 'Remboursé' : 'Payé'}</span></div>
    <div class="gz-rcpt-amt"><small>Montant payé</small>${amt(r.price, 'xl')}<span class="num">Reçu ${r.id} · ${dmy(r.createdAt)} à ${hhmm(r.createdAt)}</span></div>
    <div class="gz-perf" aria-hidden="true"></div>
    <div class="gz-rcpt-b">${kv('Service', SERVICES[r.service].name)}${kv('Trajet', zoneName(r.from) + ' → ' + zoneName(r.to))}${kv('Distance', km(r.km))}${r.discount ? kv('Remise ' + r.promo, '−' + fcfa(r.discount)) : ''}${kv('Paiement', `<span class="gz-kvpay">${payLogo(r.payment)}${payName(r.payment)}</span>`)}${kv('Dont frais LigdiCash', fcfa(dcashFee(r.price)))}</div>
    <div class="gz-rcpt-qr">${secureQR(r.status === 'cancelled' ? 'B' : 'R', r.id, r.price, r.createdAt, { px: 112 })}</div></div>${escrowBox(r, true)}<p class="gz-fine c">Reçu de démonstration, sans valeur fiscale.</p><button class="btn gz-btn dark block" data-a="c_dl">${ic('down', 'sm')}Télécharger le PDF</button>`;
  }
  if (t.type === 'share' && m) h = `${sheetHead('share', 'Partager le suivi')}<p class="gz-fine">Un proche suit la course en direct, sans voir votre numéro. Le lien expire à l’arrivée.</p>${secureQR('E', m.id, m.price, m.createdAt, { px: 132, title: 'Suivi partagé ' + m.id, note: 'Lien signé par GOZEN · expire à la fin de la mission' })}<button class="btn gz-btn red block" style="margin-top:14px" data-a="c_shareCopy">${ic('share', 'sm')}Copier le lien de suivi</button>${simNote()}`;
  if (t.type === 'payments') h = `${sheetHead('wallet', 'Moyens de paiement')}<div class="gz-list" style="margin-top:12px">${PAY_ORDER.map(k => `<div class="gz-row">${payLogo(k)}<span class="grow"><b>${PAYMENTS[k].name}</b><span>${k === 'orange' ? 'Par défaut · +223 76 •• •• 56' : k === 'cash' ? 'Toujours disponible' : 'Non associé'}</span></span></div>`).join('')}</div>`;
  if (t.type === 'receipts') h = `${sheetHead('receipt', 'Factures et reçus')}<div class="gz-list" style="margin-top:12px">${S.missions.filter(x => x.clientId === cid() && x.status === 'done').map(x => `<button class="gz-row" data-a="c_sheet" data-t="receipt" data-id="${x.id}"><span class="gz-row-ic">${ic('receipt')}</span><span class="grow"><b>${x.id}</b><span>${dmy(x.createdAt)} · ${SERVICES[x.service].short}</span></span><b class="small num">${fcfa(x.price)}</b></button>`).join('') || emptyState('receipt', 'Aucun reçu', 'Les reçus apparaissent après chaque commande terminée.')}</div>`;
  if (t.type === 'privacy') h = `${sheetHead('eye', 'Confidentialité')}<div class="gz-list" style="margin-top:12px">${[['Partager ma position pendant une commande', true], ['Recevoir les offres par SMS', false], ['Masquer mon numéro au pilote', true]].map(([l, v]) => `<div class="gz-row"><span class="grow"><b>${l}</b></span><span class="toggle" role="switch" aria-checked="${v}"></span></div>`).join('')}</div><p class="gz-fine">Votre position n’est utilisée que pendant une commande. Historique conservé ${S.settings.gpsRetention} jours, puis supprimé.</p><button class="btn gz-btn outline block" data-a="c_toast" data-m="Demande d’export de données enregistrée (maquette)">Télécharger mes données</button>`;
  if (t.type === 'settings') {
    const pr = prefsOf();
    h = `${sheetHead('gear', 'Paramètres')}<h3 class="gz-h3 s">Notifications</h3><div class="gz-list">${PREFS.map(([k, l, d]) => `<button class="gz-row" role="switch" aria-checked="${!!pr[k]}" data-a="c_pref" data-k="${k}"><span class="grow"><b>${l}</b><span>${d}</span></span><span class="toggle" aria-hidden="true" aria-checked="${!!pr[k]}"></span></button>`).join('')}</div><p class="gz-fine">Les alertes de sécurité restent actives pour protéger votre compte.</p>
    <h3 class="gz-h3 s">Application</h3><div class="gz-list">${fxRows('client')}<div class="gz-row"><span class="grow"><b>Langue</b><span>Bamanankan et English bientôt disponibles</span></span><span class="small">Français</span></div><div class="gz-row"><span class="grow"><b>Devise</b></span><span class="small">FCFA (XOF)</span></div><div class="gz-row"><span class="grow"><b>Version</b></span><span class="small">Maquette 2.0</span></div></div>`;
  }
  if (t.type === 'vreview') h = vrSheet('client', cid(), t.id, 'c', C());
  if (t.type === 'zenhelp') h = `${sheetHead('shield', 'Votre argent est protégé')}<p class="gz-sub">Vous payez chaque prestation directement, sans portefeuille à recharger.</p>${escrowBox(null)}<div class="gz-list">${[['wallet', 'Tous vos moyens de paiement', 'Orange Money, Moov Money, Wave ou carte bancaire, via LigdiCash, notre partenaire de paiement.'], ['shield', 'Conservé par GOZEN', 'L’argent ne va pas directement au pilote. GOZEN le garde pendant la mission.'], ['check', 'Mission accomplie', 'Le pilote est payé seulement à la livraison ou à l’arrivée.'], ['refresh', 'Sinon, remboursé', 'Si la mission n’est pas accomplie, l’argent retourne sur votre compte.']].map(([i, a, b]) => `<div class="gz-row top"><span class="gz-row-ic">${ic(i)}</span><span class="grow"><b>${a}</b><span>${b}</span></span></div>`).join('')}</div><p class="gz-fine">Maquette · données simulées. Aucun paiement réel.</p>`;
  if (t.type === 'paying') { const k = C().draft?.pay || 'orange'; h = `<div class="gz-paying"><div class="gz-radar sm" aria-hidden="true"><span></span><span></span><div class="gz-radar-core">${payLogo(k)}</div></div><h2 class="gz-h2 c">Validation du paiement</h2><p class="gz-fine c">Confirmez sur votre téléphone ${PAYMENTS[k].name}. Simulation : la validation arrive automatiquement.</p></div>`; }
  return sheetWrap(h, t.type === 'paying' ? '' : 'c_closeSheet');
}

/* boîte de dialogue système simulée (style iPhone ou Android) pour les autorisations */
function cOsPerm(k) {
  const ios = isIOS(); const loc = k === 'loc';
  const title = loc ? 'Autoriser « GOZEN » à utiliser votre position ?' : '« GOZEN » souhaite vous envoyer des notifications';
  const body = loc ? 'Pour trouver le pilote le plus proche et calculer le prix exact de votre course.' : 'Alertes, sons et pastilles : arrivée du pilote, code de réception, reçus.';
  const opts = loc ? (ios ? [['once', 'Autoriser une fois'], ['ok', 'Autoriser lorsque l’app est active'], ['no', 'Ne pas autoriser']] : [['ok', 'Lorsque vous utilisez l’appli'], ['once', 'Uniquement cette fois-ci'], ['no', 'Ne pas autoriser']])
    : (ios ? [['no', 'Refuser'], ['ok', 'Autoriser']] : [['ok', 'Autoriser'], ['no', 'Ne pas autoriser']]);
  return `<div class="gz-os-back" data-exit><div class="gz-os ${ios ? 'ios' : 'android'} ${loc ? '' : 'two'}" role="alertdialog" aria-modal="true" aria-labelledby="os-t" aria-describedby="os-d" data-a="noop">
  ${ios ? '' : `<span class="gz-os-ic">${ic(loc ? 'pin' : 'bell')}</span>`}<h2 id="os-t">${title}</h2><p id="os-d">${body}</p>
  <div class="gz-os-b">${opts.map(([v, l]) => `<button data-a="c_perm" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div></div></div>`;
}

/* ---------- actions ---------- */
Object.assign(A, {
  c_go: d => { C().screen = d.s; C().sheet = null; commit(); },
  altLogin: d => toast(d.app, `Connexion ${d.v} : prévue à la mise en production (simulée ici). Utilisez votre numéro.`),
  c_altLogin: d => toast('client', d.v === 'cgu' || d.v === 'privacy' ? 'Document disponible à la mise en production' : `Connexion ${d.v} : prévue à la mise en production (simulée ici)`),
  c_new: () => { A.c_start({ svc: 'colis' }); C().draft.step = 1; commit(); },
  c_start: d => { C().draft = { step: 2, service: d.svc, from: 'aci', to: '', veh: 'std', pay: 'orange', size: 'm', recName: '', recPhone: '', note: '', budget: '', promo: '' }; C().search = ''; C().promoInput = ''; C().screen = 'order'; C().sheet = null; commit(); },
  c_quickRide: () => { A.c_start({ svc: 'moto' }); C().draft.step = 3; commit(); },
  c_fav: d => { A.c_start({ svc: 'colis' }); if (d.z === 'aci') C().draft.from = 'centre'; C().draft.to = d.z; C().draft.step = 4; commit(); },
  c_set: d => { const dr = C().draft; dr[d.k] = d.v; dr.err = ''; if (d.k === 'from' && dr.to === d.v) dr.to = ''; if (d.k === 'service' && !vehiclesFor(d.v).includes(dr.veh)) dr.veh = 'std'; commit(); },
  c_back: () => { const dr = C().draft; if (dr.step <= 1) { C().screen = 'home'; } else dr.step--; dr.err = ''; commit(); },
  c_next: () => {
    const dr = C().draft; dr.err = '';
    if (dr.step === 4 && !SERVICES[dr.service].person && (!dr.recName.trim() || phone8(dr.recPhone).length < 8)) { dr.err = 'Indiquez le nom et le numéro à 8 chiffres du destinataire : le pilote l’appelle à l’arrivée.'; return commit(); }
    if (dr.step === 4 && dr.service === 'courses' && !dr.note.trim()) { dr.err = 'Ajoutez votre liste d’achats pour que le pilote sache quoi acheter.'; return commit(); }
    dr.step = Math.min(8, dr.step + 1); C().search = ''; commit();
  },
  c_promo: () => { const dr = C().draft; const code = (C().promoInput || '').trim().toUpperCase(); const ok = S.settings.promos.find(p => p.code === code && p.active); if (!ok) { dr.err = `Le code « ${code || '…'} » n’existe pas ou a expiré.`; dr.promo = ''; } else { dr.err = ''; dr.promo = code; toast('client', `Code ${code} appliqué`); } commit(); },
  c_confirm: () => {
    const dr = C().draft;
    const go = () => { const m = createOrder(dr); C().active = m.id; C().draft = null; C().sheet = null; C().screen = 'track'; C().trkOpen = false; commit(); toast('client', 'Paiement reçu : conservé par GOZEN jusqu’à la fin de la mission'); };
    if (!PAYMENTS[dr.pay] || dr.pay === 'cash' || dr.pay === 'zen') dr.pay = 'orange';
    requireBio('client', `Autoriser le paiement de ${fcfa(quote(dr.service, dr.from, dr.to, dr.veh, dr.promo || '').total)} par ${PAYMENTS[dr.pay].name}`, () => { C().sheet = { type: 'paying' }; commit(); setTimeout(go, 1600); });
  },
  c_track: d => { const m = byId(S.missions, d.id); if (!m || m.clientId !== cid()) return toast('client', 'Accès refusé : cette commande n’appartient pas à votre compte.', 'bad'); C().active = d.id; C().screen = 'track'; C().rating = 0; C().ratingText = ''; commit(); },
  c_botAccept: d => {
    const m = byId(S.missions, d.id);
    const cand = S.partners.filter(p => p.id !== S.ui.partner.current && p.status === 'active' && p.online && !activeOf(p.id) && zenAvail(p) >= m.zenCost).sort((a, b) => dist(a.pos, ZONES[m.from]) - dist(b.pos, ZONES[m.from]))[0];
    if (!cand) return toast('client', 'Aucun pilote de démo disponible pour l’instant.', 'bad');
    acceptMission(m.id, cand.id, true); commit();
  },
  c_cancel: d => { const m = byId(S.missions, d.id); cancelMission(m, 'client', 'Annulée par le client'); commit(); toast('client', `Commande annulée : ${fcfa(m.refund || 0)} remboursés`); },
  c_call: () => toast('client', 'Appel simulé via numéro masqué GOZEN', 'info'),
  c_share: () => { C().sheet = { type: 'share' }; commit(); },
  c_shareCopy: () => { const m = byId(S.missions, C().active); const url = 'https://suivi.gozen.ml/' + m.id + '-' + m.otp.slice(0, 2) + 'x'; try { navigator.clipboard?.writeText(url).catch(() => {}); } catch (e) { } toast('client', 'Lien de suivi copié (lien de démo) : ' + url, 'info'); },
  c_sheet: d => { C().sheet = { type: d.t, id: d.id }; commit(); },
  c_closeSheet: () => { C().sheet = null; commit(); },
  c_chat: d => { const m = byId(S.missions, C().active); const text = (d.text || C().chatText || '').trim(); if (!text) return; m.chat.push({ from: 'client', text, ts: now() }); C().chatText = ''; commit(); setTimeout(() => { if (m.auto && ACTIVE.includes(m.status)) { m.chat.push({ from: 'partner', text: 'Bien reçu, j’arrive.', ts: now() }); commit(); } }, 1800); },
  c_ticket: d => { const m = byId(S.missions, C().active); S.tickets.unshift({ id: seq('TK'), type: 'reclamation', from: 'client', who: client().name, missionId: m?.id || '—', subject: d.s, status: 'open', ts: now() }); C().supTab = 'claims'; notify('client:' + cid(), 'Réclamation enregistrée', `« ${d.s} » : un conseiller vous répond sous 30 minutes.`, 'info'); commit(); toast('client', 'Réclamation transmise au support GOZEN'); },
  c_rate: d => { C().rating = +d.v; commit(); },
  c_sendRating: d => { const m = byId(S.missions, d.id); const p = byId(S.partners, m.partnerId); m.rating = C().rating; m.rated = true; m.review = C().ratingText; p.rating = Math.round(((p.rating * p.reviews) + m.rating) / (p.reviews + 1) * 10) / 10; p.reviews++; commit(); toast('client', 'Merci pour votre avis'); },
  c_redeem: d => { const me = client(); me.points -= +d.c; S.settings.promos.push({ code: 'FID' + seq('').replace('-', ''), pct: .5, max: 1500, active: true, desc: d.l }); commit(); toast('client', 'Récompense activée : elle s’applique à votre prochaine commande'); },
  c_copyRef: () => { try { navigator.clipboard?.writeText(refCode()).catch(() => {}); } catch (e) { } toast('client', 'Code de parrainage copié'); },
  c_toast: d => toast('client', d.m, 'info'),
  c_promoCopy: d => { try { navigator.clipboard?.writeText(d.v).catch(() => {}); } catch (e) { } toast('client', `Code ${d.v} copié : saisissez-le à l’étape du prix`, 'info'); },
  c_dl: () => toast('client', 'PDF de démonstration généré', 'info'),
  c_trk: () => { C().trkOpen = !C().trkOpen; commit(); },
  c_wallet: d => { C().wback = d.from || 'home'; C().screen = 'wallet'; C().sheet = null; commit(); },
  c_reorder: d => {
    const m = byId(S.missions, d.id); if (!m || m.clientId !== cid()) return toast('client', 'Cette commande n’est pas disponible.', 'bad');
    const pay = PAY_ORDER.includes(m.payment) ? m.payment : 'orange';
    C().draft = { step: 6, service: m.service, from: m.from, to: m.to, veh: m.vehicle || 'std', pay, size: m.size || 'm', recName: m.recipient?.name || '', recPhone: m.recipient?.phone || '', note: m.note || '', budget: m.budget || '', promo: '' };
    C().search = ''; C().promoInput = ''; C().screen = 'order'; C().sheet = null; commit(); toast('client', 'Commande préremplie : vérifiez le prix puis confirmez', 'info');
  },
  c_ofilter: d => { C().ofilter = d.v; commit(); },
  c_ntab: d => { C().ntab = d.v; commit(); },
  c_readOne: d => { const n = byId(S.notifs, d.id); if (n && !n.read) { n.read = true; commit(); } },
  c_faq: d => { C().faq = C().faq === +d.i ? -1 : +d.i; commit(); },
  c_suptab: d => { C().supTab = d.v; commit(); },
  c_theme: () => { const u = C(); u.theme = cTheme() === 'dark' ? 'light' : 'dark'; commit(); },
  c_pref: d => { const p = prefsOf(); p[d.k] = !p[d.k]; commit(); },
  markRead: d => { S.notifs.forEach(n => { if (n.to === d.to) n.read = true; }); commit(); },
});
/* ---------- actions : connexion et inscription ---------- */
const PIN_WEAK = v => /^(\d)\1{3}$/.test(v) || ['1234', '4321', '0123', '2580'].includes(v);
function cCreateAccount() {
  /* création du compte client (simulée) : un numéro = un compte, séparé des autres */
  const s = C().signup; const a = au(); const id = 'C-' + String(S.clients.length + 1).padStart(2, '0');
  S.clients.push({ id, name: s.first.trim() + ' ' + s.last.trim(), phone: '+223 ' + fmtPhone(phone8(a.phone)), zone: 'aci', points: 200, status: 'active', joined: now(), orders: 0 });
  C().current = id; const p = profOf(id);
  if (s.email.trim()) p.email = s.email.trim(); else p.email = '';
  p.lang = 'fr'; p.loc = a.perms?.loc === 'ok' || a.perms?.loc === 'once'; p.consent.sms = !!a.terms?.mkt; p.bio = false; p.idStatus = 'none';
  p.logins = []; p.devices = p.devices.filter(x => x.here); p.emerg = [];
  if (s.photo) p.color = '#2D5A8C';
  notify('client:' + id, 'Bienvenue sur GOZEN', 'Votre code BIENVENUE offre jusqu’à 1 000 F sur votre première commande. +200 points offerts.', 'ok');
  if (a.social) notify('client:' + id, 'Compte ' + a.social.p + ' relié', 'Vous pourrez aussi vous connecter avec ' + a.social.p + ', après vérification de votre numéro.', 'info');
  return id;
}
Object.assign(A, {
  c_auStart: d => { const lang = au().lang; C().auth = { phone: '', otp: '', intent: d.v, lang }; C().screen = d.v === 'new' ? 'lang' : 'login'; C().sheet = null; commit(); },
  c_auGo: d => { const a = au(); a.err = ''; a.uerr = ''; a.upin = ''; if (d.s === 'pin') a.pin = null; C().screen = d.s; C().sheet = null; commit(); },
  c_auNext: d => { au().err = ''; C().screen = d.s; commit(); },
  c_auSet: d => { au()[d.k] = d.v; commit(); },
  c_obGo: (d, el) => { const car = el.closest('.gz-onb-car')?.querySelector('.gz-carousel'); if (car) car.scrollTo({ left: +d.i * car.clientWidth, behavior: REDUCED() ? 'auto' : 'smooth' }); },
  c_demoLogin: d => { /* maquette : numéro, code SMS et PIN remplis d'un coup */
    C().screen = 'login'; Object.assign(au(), { phone: d.p, intent: 'login', err: '' }); A.c_sendOtp(); A.c_verifyOtp();
    if (C().screen === 'unlock') for (const k of '2580') A.c_key({ v: k }, null);
  },
  c_sendOtp: () => {
    const a = au(); const v = phone8(a.phone); const op = maliOp(v);
    if (!v.length) { a.err = 'Saisissez votre numéro de mobile, par exemple 76 12 34 56.'; return commit(); }
    if (v.length !== 8) { a.err = `Il manque ${8 - v.length} chiffre${8 - v.length > 1 ? 's' : ''} : un numéro malien compte 8 chiffres.`; return commit(); }
    if (op.bad) { a.err = op.bad; return commit(); }
    Object.assign(a, { phone: fmtPhone(v), err: '', otp: '', sentAt: Date.now(), via: 'sms', tries: 0, sends: 1 });
    a.otp = '2580'; // maquette : le code est déjà rempli
    C().screen = 'otp'; commit(); toast('client', 'SMS simulé envoyé : code 2580 (déjà rempli)', 'info');
  },
  c_resend: d => {
    const a = au(); if (secLeft((a.sentAt || 0) + OTP_WAIT * 1000)) return;
    if ((a.sends || 1) >= 4) { a.err = 'Trop de demandes de code. Réessayez dans 10 minutes ou contactez le support.'; return commit(); }
    Object.assign(a, { sentAt: Date.now(), via: d.v, err: '', otp: '', sends: (a.sends || 1) + 1 }); commit();
    toast('client', d.v === 'call' ? 'Appel simulé : une voix vous dicte le code 2580' : 'Nouveau SMS simulé : code 2580', 'info');
  },
  c_verifyOtp: () => {
    const a = au(); if (C().screen !== 'otp' || secLeft(a.lockUntil)) return; a.otp = digits4(a.otp);
    if (a.otp.length < 4) { a.err = 'Saisissez les 4 chiffres du code.'; return commit(); }
    if (a.otp !== '2580') {
      a.tries = (a.tries || 0) + 1; a.otp = ''; S.sec.failed.unshift({ ts: now(), app: 'GOZEN Client', who: '+223 ' + a.phone, reason: 'Code SMS incorrect' });
      if (a.tries >= 3) { a.tries = 0; a.lockUntil = Date.now() + 30000; a.err = ''; } else a.err = `Code incorrect. Il vous reste ${3 - a.tries} essai${3 - a.tries > 1 ? 's' : ''}.`;
      a.gen = (a.gen || 0) + 1; commit(); /* champ neuf, vidé, puis focus rendu */
      return setTimeout(() => document.getElementById('c-otp' + a.gen)?.focus(), 80);
    }
    a.err = ''; const v = phone8(a.phone); const c = S.clients.find(x => phone8(x.phone) === v);
    if (c && c.status === 'suspended') { a.err = 'Ce compte est suspendu. Contactez le service client GOZEN.'; return commit(); }
    if (c) { const was = a.intent; a.intent = 'login'; a.pendingId = c.id; a.upin = ''; a.uerr = ''; C().screen = 'unlock'; commit(); if (was === 'new') toast('client', 'Ce numéro a déjà un compte GOZEN : connectez-vous.', 'info'); return; }
    const was = a.intent; a.intent = 'new';
    C().signup = { first: a.social?.first || '', last: a.social?.last || '', email: a.social?.share ? a.social.email : '', photo: '', errs: {} }; C().screen = 'signup'; commit();
    if (was === 'login') toast('client', 'Aucun compte avec ce numéro : créons-le en quelques étapes.', 'info');
  },
  c_social: d => { C().sheet = { type: 'social', id: d.v }; commit(); },
  c_socialSet: d => { C().socialMail = d.v; commit(); },
  c_socialOk: d => {
    const share = d.v !== 'Apple' || C().socialMail !== 'hide';
    au().social = { p: d.v, first: 'Awa', last: 'Diarra', share, email: share ? 'awa.diarra@exemple.ml' : 'x7k2q9@privaterelay.exemple' };
    if (!au().intent) au().intent = 'new';
    C().sheet = null; C().screen = 'login'; commit(); toast('client', `Compte ${d.v} relié (simulé). Vérifiez maintenant votre numéro.`, 'info');
  },
  c_socialOff: () => { au().social = null; commit(); },
  c_suPhoto: d => { C().signup.photo = d.v; commit(); if (d.v) toast('client', (d.v === 'camera' ? 'Appareil photo' : 'Galerie') + ' simulé : aucune photo réelle n’est envoyée', 'info'); },
  c_suNext: () => {
    const s = C().signup; const e = s.errs = {}; const nameOk = v => /^[\p{L}][\p{L}' -]{1,39}$/u.test(v.trim());
    if (!s.first.trim()) e.first = 'Indiquez votre prénom.'; else if (!nameOk(s.first)) e.first = 'Le prénom doit contenir au moins 2 lettres, sans chiffres.';
    if (!s.last.trim()) e.last = 'Indiquez votre nom de famille.'; else if (!nameOk(s.last)) e.last = 'Le nom doit contenir au moins 2 lettres, sans chiffres.';
    if (s.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.email.trim())) e.email = 'Adresse e-mail invalide. Exemple : nom@exemple.ml. Vous pouvez aussi la laisser vide.';
    else if (s.email.trim() && typeof shEmailOK === 'function' && !shEmailOK(s.email.trim())) e.email = 'Les adresses e-mail temporaires ne sont pas acceptées. Utilisez votre vraie adresse : un lien de vérification vous sera envoyé.';
    if (Object.keys(e).length) { commit(); setTimeout(() => document.querySelector('#root-client [aria-invalid="true"]')?.focus(), 40); return; }
    s.first = s.first.trim().replace(/\s+/g, ' '); s.last = s.last.trim().replace(/\s+/g, ' '); C().screen = 'perms'; commit();
  },
  c_perm: d => { const a = au(); a.perms = Object.assign({}, a.perms, { [d.k]: d.v }); C().sheet = null; commit(); },
  c_auTerm: d => { const a = au(); a.terms = Object.assign({}, a.terms, { [d.k]: !a.terms?.[d.k] }); if (d.k === 'cgu') a.err = ''; commit(); },
  c_auTermsOk: () => { const a = au(); if (!a.terms?.cgu) { a.err = 'Cochez la case pour accepter les conditions : elles sont nécessaires pour créer votre compte.'; return commit(); } a.err = ''; a.pin = null; C().screen = 'pin'; commit(); },
  c_key: (d, el) => {
    if (el) el.__gzT = 0; // le pavé accepte deux fois le même chiffre de suite
    const a = au(); const scr = C().authed && C().locked ? 'lock' : C().screen;
    if (scr === 'pin') {
      const pn = a.pin = Object.assign({ a: '', b: '', phase: 'a' }, a.pin); const k = pn.phase;
      if (d.v === 'del') { pn[k] = pn[k].slice(0, -1); return commit(); }
      if (pn[k].length >= 4) return; pn[k] += d.v; a.err = '';
      if (pn[k].length < 4) return commit();
      if (k === 'a') { if (PIN_WEAK(pn.a)) { a.err = 'Code trop facile à deviner. Choisissez-en un autre.'; pn.a = ''; } else pn.phase = 'b'; return commit(); }
      if (pn.b !== pn.a) { a.err = 'Les deux codes sont différents. Recommencez.'; a.pin = { a: '', b: '', phase: 'a' }; return commit(); }
      const id = cCreateAccount(); const r = pinSet(pn.a, pn.b); if (r.err) { a.err = r.err; a.pin = null; return commit(); }
      a.pendingId = id; a.pin = null; C().screen = 'bio'; commit(); toast('client', 'Code PIN enregistré');
      return;
    }
    if (scr === 'unlock' || scr === 'lock') {
      if (d.v === 'del') { a.upin = (a.upin || '').slice(0, -1); return commit(); }
      if ((a.upin || '').length >= 4) return; a.upin = (a.upin || '') + d.v; a.uerr = '';
      if (a.upin.length < 4) return commit();
      const id = scr === 'lock' ? cid() : a.pendingId; const p = profOf(id); const good = p.pin || '2580';
      if (a.upin !== good) {
        a.utries = (a.utries || 0) + 1; a.upin = ''; S.sec.failed.unshift({ ts: now(), app: 'GOZEN Client', who: byId(S.clients, id)?.name || '—', reason: 'Code PIN incorrect' });
        if (a.utries >= 5) { a.utries = 0; if (scr === 'lock') return A.c_logout(); a.err = 'Trop d’essais avec le code PIN. Vérifiez à nouveau votre numéro par SMS.'; C().screen = 'login'; return commit(); }
        a.uerr = `Code incorrect. ${5 - a.utries} essai${5 - a.utries > 1 ? 's' : ''} restant${5 - a.utries > 1 ? 's' : ''}.`; return commit();
      }
      a.utries = 0; a.upin = '';
      if (scr === 'lock') { C().locked = false; commit(); return toast('client', 'Session déverrouillée'); }
      finishLogin(id, 'Code PIN');
    }
  },
  c_unlockBio: () => {
    const lockMode = C().authed && C().locked;
    requireBio('client', lockMode ? 'Déverrouiller la session GOZEN' : 'Se connecter à GOZEN', () => { if (lockMode) { C().locked = false; au().upin = ''; commit(); } else finishLogin(au().pendingId, isIOS() ? 'Face ID' : 'Empreinte'); });
  },
  c_bioSetup: d => {
    if (d.v !== 'on') { profOf().bio = false; C().screen = 'ready'; return commit(); }
    requireBio('client', isIOS() ? 'Enregistrer Face ID pour GOZEN' : 'Enregistrer votre empreinte pour GOZEN', () => { profOf().bio = true; C().screen = 'ready'; commit(); toast('client', isIOS() ? 'Face ID activé' : 'Empreinte activée'); });
  },
  c_enter: () => finishLogin(cid(), 'inscription'),
  c_logout: () => { const lang = au().lang; Object.assign(C(), { screen: 'welcome', authed: false, locked: false, current: null, active: null, draft: null, sheet: null, auth: { phone: '', otp: '', lang } }); commit(); },
});
/* saisie du numéro : format « 76 12 34 56 » pendant la frappe, opérateur détecté */
document.addEventListener('input', e => {
  const el = e.target; if (!el.dataset || el.dataset.mask !== 'phone') return;
  const d = phone8(el.value); el.value = fmtPhone(d); setPath(S, el.dataset.bind, el.value); au().err = ''; commit();
});
/* clavier physique sur les écrans de code PIN */
document.addEventListener('keydown', e => {
  if (typeof S === 'undefined' || !S || !document.getElementById('root-client')) return;
  const u = S.ui.client; const scr = u.authed && u.locked ? 'lock' : u.screen; if (!['pin', 'unlock', 'lock'].includes(scr) || u.sheet) return;
  if (e.target.closest && e.target.closest('input,textarea,select')) return;
  if (/^\d$/.test(e.key)) { e.preventDefault(); A.c_key({ v: e.key }); } else if (e.key === 'Backspace') { e.preventDefault(); A.c_key({ v: 'del' }); }
});
/* minuteurs du code SMS (renvoi, blocage) : rendu chaque seconde, seulement sur cet écran */
setInterval(() => {
  if (typeof S === 'undefined' || !S || !document.getElementById('root-client')) return;
  const u = S.ui.client; if (u.authed || u.screen !== 'otp' || !u.auth) return;
  if (secLeft((u.auth.sentAt || 0) + OTP_WAIT * 1000 + 1000) || secLeft((u.auth.lockUntil || 0) + 1000)) commit();
}, 1000);
/* code SMS : validation automatique dès le 4e chiffre */
document.addEventListener('input', e => {
  const el = e.target; const act = el.dataset && el.dataset.autosubmit;
  if (act && digits4(el.value).length === 4) setTimeout(() => { if (document.contains(el) && digits4(el.value).length === 4 && A[act]) A[act](); }, 260);
});

/* ---------- profil Client : feuilles et actions (données simulées) ---------- */
const cpback = (to, label = 'Retour') => `<button class="gz-link gz-pback" data-a="c_sheet" data-t="${to}">${ic('back', 'sm')}${label}</button>`;
const cpfield = (id, label, bind, val, extra = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" class="input" data-bind="${bind}" value="${esc(val)}" ${extra}></div>`;
const cpseg = (k, cur, opts, act = 'c_pfset') => `<div class="gz-seg" role="radiogroup">${opts.map(([v, l]) => `<button role="radio" aria-checked="${cur === v}" data-a="${act}" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
function cProfSheet(t) {
  const p = profOf(); const me = client(); let h = '';
  if (t.type === 'pphoto') h = `${sheetHead('camera', 'Ma photo')}<div class="gz-pph">${cAvatar(me, p, 'lg')}</div><p class="gz-fine c">Choisissez une couleur pour vos initiales ou simulez l’ajout d’une photo.</p><div class="gz-sw" role="radiogroup" aria-label="Couleur">${PROF_COLORS.map(c => `<button role="radio" aria-checked="${p.color === c}" aria-label="Couleur ${c}" style="background:${c}" data-a="c_avatar" data-v="${c}">${p.color === c ? ic('check', 'sm') : ''}</button>`).join('')}</div><div class="gz-pbtns"><button class="btn gz-btn outline block" data-a="c_toast" data-m="Appareil photo simulé : aucune photo réelle n’est envoyée">${ic('camera', 'sm')}Prendre une photo</button><button class="btn gz-btn outline block" data-a="c_toast" data-m="Galerie simulée : aucune photo réelle n’est envoyée">${ic('upload', 'sm')}Choisir dans la galerie</button><button class="btn gz-btn red block" data-a="c_closeSheet">Terminer</button></div>${simNote()}`;
  if (t.type === 'pinfo') {
    const f = C().pf || {};
    h = `${sheetHead('user', 'Informations personnelles')}<div class="gz-pform">${cpfield('pf-f', 'Prénom', 'ui.client.pf.first', f.first, 'autocomplete="given-name"')}${cpfield('pf-l', 'Nom', 'ui.client.pf.last', f.last, 'autocomplete="family-name"')}
    <div class="field"><label for="pf-p">Téléphone (Mali, +223)</label><input id="pf-p" class="input num" type="tel" inputmode="tel" data-bind="ui.client.pf.phone" value="${esc(f.phone)}" maxlength="14" autocomplete="tel-national"></div>
    ${cpfield('pf-e', 'Email', 'ui.client.pf.email', f.email, 'type="email" inputmode="email" autocomplete="email"')}
    <div class="field"><label for="pf-d">Date de naissance (JJ/MM/AAAA)</label><input id="pf-d" class="input num" inputmode="numeric" placeholder="JJ/MM/AAAA" maxlength="10" data-mask="date" data-bind="ui.client.pf.dob" value="${esc(f.dob)}" autocomplete="bday"></div>
    <div class="field"><label id="pf-gl">Genre (facultatif)</label>${cpseg('gender', f.gender, [['', 'Non précisé'], ['f', 'Femme'], ['h', 'Homme']])}</div>
    <div class="field"><label id="pf-ll">Langue</label>${cpseg('lang', f.lang, Object.entries(PROF_LANGS))}</div></div>${fieldErr(f.err)}
    <button class="btn gz-btn red block" data-a="c_pSave">Enregistrer</button><button class="btn gz-btn outline block" style="margin-top:10px" data-a="c_closeSheet">Annuler</button>${simNote()}`;
  }
  if (t.type === 'pid') {
    const id = CIDST[p.idStatus];
    h = `${sheetHead('idcard', 'Vérification d’identité')}<div class="gz-card gz-idc"><span class="gz-row-ic ${id[1]}">${ic(p.idStatus === 'verified' ? 'shield' : 'idcard')}</span><div class="grow"><b>${p.idStatus === 'verified' ? 'Identité vérifiée' : p.idStatus === 'pending' ? 'Contrôle en cours' : 'Pas encore vérifiée'}</b><span class="small">${p.idStatus === 'none' ? 'Une pièce d’identité rassure les pilotes et débloque les paiements plus élevés.' : esc(p.idDoc) + ' · ' + dmy(p.idDate)}</span></div><span class="gz-tag ${id[1]}">${id[0]}</span></div>
    ${p.idStatus === 'none' ? `<h3 class="gz-h3 s">Choisir une pièce</h3><div class="gz-list">${['Carte d’identité nationale', 'Passeport', 'Carte consulaire'].map(d => `<button class="gz-row" data-a="c_idSend" data-d="${d}"><span class="gz-row-ic">${ic('upload')}</span><span class="grow"><b>${d}</b><span>Envoyer une photo (simulé)</span></span>${ic('chev', 'sm')}</button>`).join('')}</div>` : ''}<p class="gz-fine">Aucune pièce réelle n’est envoyée dans cette maquette.</p>${simNote()}`;
  }
  if (t.type === 'pemerg') {
    const e = C().em || {};
    h = `${sheetHead('users', 'Contacts d’urgence')}<p class="gz-fine">Ils reçoivent votre trajet en direct si vous touchez le bouton d’alerte pendant une course (simulé).</p><div class="gz-list">${p.emerg.map(x => `<div class="gz-row"><span class="gz-row-ic">${ic('user')}</span><span class="grow"><b>${esc(x.name)}</b><span class="num">${esc(x.rel)} · ${esc(x.phone)}</span></span><button class="gz-icbtn" data-a="c_emDel" data-id="${x.id}" aria-label="Retirer ${esc(x.name)}">${ic('x', 'sm')}</button></div>`).join('') || emptyState('users', 'Aucun contact', 'Ajoutez une personne de confiance, jusqu’à 3.')}</div>
    ${p.emerg.length < 3 ? `<h3 class="gz-h3 s">Ajouter un contact</h3><div class="gz-pform">${cpfield('em-n', 'Nom', 'ui.client.em.name', e.name || '')}<div class="field"><label for="em-p">Téléphone (8 chiffres)</label><input id="em-p" class="input num" type="tel" inputmode="tel" data-bind="ui.client.em.phone" value="${esc(e.phone || '')}" maxlength="14"></div>${cpfield('em-r', 'Lien (ex. Mère, Ami)', 'ui.client.em.rel', e.rel || '')}</div>${fieldErr(e.err)}<button class="btn gz-btn red block" data-a="c_emAdd">${ic('plus', 'sm')}Ajouter</button>` : ''}${simNote()}`;
  }
  if (t.type === 'psec') h = `${sheetHead('shield', 'Sécurité')}<div class="gz-list">${cpsw('shield', 'Face ID et empreinte', 'Connexion et paiements confirmés (simulé)', p.bio, 'data-a="c_ptog" data-k="bio"')}${cprow('lock', 'Code PIN', p.pin ? 'Actif · 4 chiffres' : 'Non défini', 'c_pinOpen', '', `<span class="gz-tag ${p.pin ? 'ok' : ''}">${p.pin ? 'Actif' : 'À définir'}</span>`)}${cprow('phone', 'Appareils connectés', p.devices.length + ' appareil(s)', 'c_sheet', 'data-t="pdev"')}${cprow('clock', 'Historique de connexion', 'Les 4 dernières connexions', 'c_sheet', 'data-t="plog"')}</div><p class="gz-fine">Double authentification : code SMS à chaque nouvel appareil. Compte isolé : vos commandes ne sont visibles que par vous.</p>${simNote()}`;
  if (t.type === 'pdev') h = `${cpback('psec')}${sheetHead('phone', 'Appareils connectés')}<div class="gz-list">${p.devices.map(x => `<div class="gz-row"><span class="gz-row-ic ${x.here ? 'ok' : ''}">${ic(x.kind === 'Ordinateur' ? 'grid' : 'phone')}</span><span class="grow"><b>${esc(x.name)}</b><span>${x.here ? 'Appareil actuel · ' : ''}${esc(x.place)} · ${when(x.ts)}</span></span>${x.here ? '<span class="gz-tag ok">Actif</span>' : `<button class="btn gz-btn outline xs" data-a="c_devOut" data-id="${x.id}" aria-label="Déconnecter ${esc(x.name)}">Déconnecter</button>`}</div>`).join('')}</div>${p.devices.length > 1 ? `<button class="btn gz-btn outline block" data-a="c_devAll">Déconnecter tous les autres</button>` : ''}${simNote()}`;
  if (t.type === 'plog') h = `${cpback('psec')}${sheetHead('clock', 'Historique de connexion')}<div class="gz-list">${p.logins.map(x => `<div class="gz-row"><span class="gz-row-ic ${x.ok ? 'ok' : ''}">${ic(x.ok ? 'check' : 'alert')}</span><span class="grow"><b>${x.ok ? 'Connexion réussie' : 'Tentative bloquée'}</b><span>${x.how} · ${x.place} · ${when(x.ts)}</span></span></div>`).join('')}</div><p class="gz-fine">Une tentative inconnue ? Changez votre PIN et déconnectez vos appareils.</p>${simNote()}`;
  if (t.type === 'ppin') { const n = C().pn || {}; h = `${cpback('psec')}${sheetHead('lock', p.pin ? 'Changer mon code PIN' : 'Définir un code PIN')}<p class="gz-fine">4 chiffres, demandés avant un paiement si la biométrie échoue.</p><div class="gz-pform"><div class="field"><label for="pn-a">Nouveau code</label><input id="pn-a" class="input num" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" data-bind="ui.client.pn.a" value="${esc(n.a || '')}"></div><div class="field"><label for="pn-b">Confirmer le code</label><input id="pn-b" class="input num" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" data-bind="ui.client.pn.b" value="${esc(n.b || '')}"></div></div>${fieldErr(n.err)}<button class="btn gz-btn red block" data-a="c_pinSave">Enregistrer le code</button>${p.pin ? `<button class="btn gz-btn outline block" style="margin-top:10px" data-a="c_pinOff">Retirer le code</button>` : ''}${simNote()}`; }
  if (t.type === 'privacy') h = `${sheetHead('eye', 'Confidentialité et données')}<div class="gz-list">${cpsw('pin', 'Partage de position', 'Seulement pendant une commande', p.loc, 'data-a="c_ptog" data-k="loc"')}</div><p class="gz-fine">Historique GPS conservé ${S.settings.gpsRetention} jours, puis supprimé.</p><h3 class="gz-h3 s">Consentements marketing</h3><div class="gz-list">${[['sms', 'Offres par SMS', 'Promotions et codes'], ['email', 'Offres par email', 'Nouveautés GOZEN'], ['partners', 'Offres de pilotes', 'Commerces de Bamako']].map(([k, l, d]) => cpsw('bell', l, d, p.consent[k], `data-a="c_ptog" data-sub="${k}" data-k="c"`)).join('')}</div><h3 class="gz-h3 s">Mes données</h3><div class="gz-list">${cprow('upload', 'Télécharger mes données', p.exportAt ? 'Demandé ' + when(p.exportAt) + ' · archive simulée prête' : 'Profil, commandes, paiements (simulé)', 'c_dataDl')}${cprow('x', 'Supprimer mon compte', p.delAt ? 'Suppression prévue, annulable' : 'Efface vos données sous 30 jours', 'c_sheet', 'data-t="pdel"', '', 'bad')}</div>${simNote()}`;
  if (t.type === 'pdel') { const d = C().dl || {}; h = `${cpback('privacy')}${sheetHead('alert', 'Supprimer mon compte ?')}<div class="gz-pwarn">${ic('alert', 'sm')}<span>Vos commandes, vos reçus et vos points seront effacés après 30 jours. Vous pouvez annuler avant.</span></div><div class="gz-pform"><div class="field"><label for="dl-w">Tapez SUPPRIMER pour confirmer</label><input id="dl-w" class="input" autocapitalize="characters" data-bind="ui.client.dl.word" value="${esc(d.word || '')}"></div></div>${fieldErr(d.err)}<button class="btn gz-btn red block" data-a="c_delDo">Supprimer mon compte</button><button class="btn gz-btn outline block" style="margin-top:10px" data-a="c_closeSheet">Garder mon compte</button>${simNote()}`; }
  if (t.type === 'pref') h = `${sheetHead('gift', 'Parrainage')}<p class="gz-fine">Offrez 1 000 FCFA à un proche. Vous recevez 200 points dès sa première commande terminée.</p><div class="gz-card gz-refc">${secureQR('L', refCode(), 1000, me.joined, { px: 120, title: 'Invitation GOZEN · ' + refCode(), note: 'Code signé, valable une fois par nouveau compte' })}<div class="gz-inline"><button class="btn gz-btn dark sm grow" data-a="c_copyRef">Copier</button><button class="btn gz-btn outline sm grow" data-a="c_share2">${ic('share', 'sm')}Partager</button></div></div><div class="gz-pstats"><div><b class="num">${p.refs || 2}</b><span>Amis invités</span></div><div><b class="num">${(p.refs || 2) * 200}</b><span>Points gagnés</span></div><div><b class="num">${fmt((p.refs || 2) * 1000)}</b><span>FCFA offerts</span></div></div>${simNote()}`;
  if (t.type === 'pbiz') { const b = C().bz || p.biz; h = `${sheetHead('building', 'Compte entreprise')}<p class="gz-fine">Facultatif. Pour recevoir des factures au nom de votre société et suivre les livraisons de votre équipe.</p><div class="gz-list">${cpsw('building', 'Activer le compte pro', 'Factures regroupées chaque mois', !!b.on, 'data-a="c_bizTog"')}</div>${b.on ? `<div class="gz-pform">${cpfield('bz-n', 'Nom de l’entreprise', 'ui.client.bz.name', b.name || '')}${cpfield('bz-i', 'NIF (facultatif)', 'ui.client.bz.nif', b.nif || '')}</div>` : ''}${fieldErr(b.err)}<button class="btn gz-btn red block" data-a="c_bizSave">Enregistrer</button>${simNote()}`; }
  if (t.type === 'pstats') {
    const s = profStats(); const mx = Math.max(...s.months.map(x => x.v), 1);
    h = `${sheetHead('chart', 'Mes statistiques')}<div class="gz-pstats"><div><b class="num">${fmt(s.km)}</b><span>km parcourus</span></div><div><b class="num">${s.parcels}</b><span>colis envoyés</span></div><div><b class="num">${s.n}</b><span>commandes</span></div></div><h3 class="gz-h3 s">Dépenses par mois</h3><div class="gz-bars" role="img" aria-label="Dépenses des 6 derniers mois : ${s.months.map(x => x.l + ' ' + fmt(x.v) + ' FCFA').join(', ')}">${s.months.map((x, i) => `<div class="gz-bar-c"><span class="num">${x.v >= 1000 ? Math.round(x.v / 1000) + ' k' : x.v}</span><i style="height:${Math.max(6, Math.round(x.v / mx * 100))}%" class="${i === 5 ? 'cur' : ''}"></i><em>${x.l}</em></div>`).join('')}</div><p class="gz-fine">Économies estimées : ${fcfa(s.saved)} grâce aux codes et à la fidélité.</p>${simNote()}`;
  }
  if (t.type === 'plegal') h = `${sheetHead('doc', 'Mentions légales')}<div class="gz-list">${[['doc', 'Conditions d’utilisation', 'conditions'], ['shield', 'Politique de confidentialité', 'confidentialite'], ['x', 'Supprimer mon compte', 'suppression-compte']].map(([i, l, f]) => `<a class="gz-row" href="/legal/${f}.html" target="_blank" rel="noopener"><span class="gz-row-ic">${ic(i)}</span><span class="grow"><b>${l}</b></span>${ic('chev', 'sm')}</a>`).join('')}</div><div class="gz-card"><div class="kv"><span>Version</span><b class="num">2.0.0 (maquette)</b></div><div class="kv"><span>Éditeur</span><b>GOZEN, Bamako (fictif)</b></div></div><p class="gz-fine">Ces textes sont fictifs et ne constituent pas un engagement.</p>${simNote()}`;
  return h ? sheetWrap(h, 'c_closeSheet') : '';
}
Object.assign(A, {
  c_pickEdit: d => { const dr = C().draft; if (+d.s === 3 && !dr.from) return; dr.step = +d.s; commit(); },
  c_swap: () => { const dr = C().draft; if (!dr.from || !dr.to) return; [dr.from, dr.to] = [dr.to, dr.from]; commit(); },
  c_clrSearch: d => { C()[d.k] = ''; commit(); },
  c_addrNew: () => { C().ad = { id: '', kind: 'home', name: 'Maison', z: '', d: '', err: '' }; A.c_sheet({ t: 'addr' }); },
  c_addrEdit: d => { const a = addrList().find(x => x.id === d.id); if (!a) return; C().ad = { ...a, err: '' }; A.c_sheet({ t: 'addr' }); },
  c_adSet: d => { const f = C().ad; f[d.k] = d.v; if (d.k === 'kind') { f.name = d.v === 'home' ? 'Maison' : d.v === 'work' ? 'Bureau' : (f.name === 'Maison' || f.name === 'Bureau' ? '' : f.name); } f.err = ''; commit(); },
  c_adSave: () => {
    const f = C().ad; const name = (f.name || '').trim();
    if (!f.z) { f.err = 'Choisissez le quartier de cette adresse.'; return commit(); }
    if (f.kind === 'other' && !name) { f.err = 'Donnez un nom à ce lieu, par exemple « Chez maman ».'; return commit(); }
    const p = profOf(); const list = (p.addrs || ADDR_DEF).map(x => ({ ...x }));
    const rec = { id: f.id || 'AD-' + Date.now().toString(36), kind: f.kind, i: f.kind === 'home' ? 'home' : f.kind === 'work' ? 'building' : (f.i && f.i !== 'home' && f.i !== 'building' ? f.i : 'pin'), name: f.kind === 'other' ? name : f.kind === 'home' ? 'Maison' : 'Bureau', z: f.z, d: (f.d || '').trim() };
    const i = list.findIndex(x => x.id === rec.id); if (i >= 0) list[i] = rec; else list.push(rec);
    p.addrs = list.filter(x => x.id === rec.id || rec.kind === 'other' || x.kind !== rec.kind);
    C().ad = null; C().sheet = null; commit(); toast('client', 'Adresse enregistrée');
  },
  c_adDel: () => { const p = profOf(); p.addrs = (p.addrs || ADDR_DEF).filter(x => x.id !== C().ad.id); C().ad = null; C().sheet = null; commit(); toast('client', 'Adresse supprimée', 'info'); },
  c_pOpen: () => { const p = profOf(); C().pf = { first: p.first, last: p.last, phone: client().phone.replace('+223', '').trim(), email: p.email, dob: p.dob, gender: p.gender, lang: p.lang, err: '' }; A.c_sheet({ t: 'pinfo' }); },
  c_pfset: d => { C().pf[d.k] = d.v; commit(); },
  c_pSave: () => { const r = profileSave(C().pf); if (r.err) { C().pf.err = r.err; return commit(); } C().sheet = null; commit(); toast('client', 'Informations enregistrées'); },
  c_avatar: d => { profileAvatar(d.v); commit(); },
  c_idSend: d => { const r = idVerifySubmit(d.d); commit(); toast('client', r.err || 'Pièce envoyée (simulé) : contrôle sous 24 h', r.err ? 'bad' : 'ok'); },
  c_emAdd: () => { const r = emergencySave(C().em || {}); if (r.err) { C().em = Object.assign(C().em || {}, { err: r.err }); return commit(); } C().em = {}; commit(); toast('client', 'Contact d’urgence ajouté'); },
  c_emDel: d => { emergencyRemove(d.id); commit(); toast('client', 'Contact retiré', 'info'); },
  c_ptog: d => { profToggle(d.k === 'c' ? null : d.k, d.sub); commit(); },
  c_devOut: d => { const r = deviceSignOut(d.id); commit(); toast('client', r.err || 'Appareil déconnecté', r.err ? 'bad' : 'ok'); },
  c_devAll: () => { const n = devicesSignOutAll(); commit(); toast('client', n + (n > 1 ? ' appareils déconnectés' : ' appareil déconnecté')); },
  c_pinOpen: () => { C().pn = { a: '', b: '', err: '' }; A.c_sheet({ t: 'ppin' }); },
  c_pinSave: () => { const n = C().pn || {}; const r = pinSet(n.a, n.b); if (r.err) { n.err = r.err; return commit(); } C().pn = null; A.c_sheet({ t: 'psec' }); toast('client', 'Code PIN enregistré'); },
  c_pinOff: () => { profOf().pin = ''; C().pn = null; A.c_sheet({ t: 'psec' }); toast('client', 'Code PIN retiré', 'info'); },
  c_dataDl: () => { dataExportRequest(); commit(); toast('client', 'Archive de vos données prête (simulée)'); },
  c_delDo: () => { const d = C().dl = C().dl || {}; const r = accountDeleteRequest(d.word); if (r.err) { d.err = r.err; return commit(); } C().dl = null; C().sheet = null; commit(); toast('client', 'Suppression programmée dans 30 jours (simulé). Vous pouvez annuler.', 'info'); },
  c_delCancel: () => { accountDeleteCancel(); commit(); toast('client', 'Suppression annulée'); },
  c_share2: () => toast('client', 'Invitation copiée : rejoignez GOZEN avec le code ' + refCode() + ' (démo)', 'info'),
  c_bizTog: () => { const b = C().bz = Object.assign({}, C().bz || profOf().biz); b.on = !b.on; commit(); },
  c_bizSave: () => { const b = C().bz || profOf().biz; const r = bizSave(b); if (r.err) { b.err = r.err; return commit(); } C().bz = null; C().sheet = null; commit(); toast('client', b.on ? 'Compte entreprise enregistré' : 'Compte entreprise désactivé'); },
});
/* saisie de date masquée JJ/MM/AAAA */
document.addEventListener('input', e => {
  const el = e.target; if (!el.dataset || el.dataset.mask !== 'date') return;
  const d = el.value.replace(/\D/g, '').slice(0, 8); el.value = d.length > 4 ? d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4) : d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
  setPath(S, el.dataset.bind, el.value); save();
});
