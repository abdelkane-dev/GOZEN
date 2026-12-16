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
const emptyState = (icon, title, text, cta = '') => `<div class="emptyx"><div class="art">${ic(icon)}</div><h3>${title}</h3><p>${text}</p>${cta}</div>`;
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
    <div class="gz-splash-word"><img src="assets/logo-white.svg" alt="" width="170" height="38"><span>${app === 'client' ? 'Client' : 'Pilote'}</span></div>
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
const C_DEPTH = { welcome: 0, login: 1, otp: 2, signup: 3, home: 0, orders: 0, addresses: 0, profile: 0, loyalty: 1, wallet: 1, services: 1, notifs: 1, order: 2, track: 3 };
R.client = function () {
  const u = C(); let scr = u.screen; if (!u.theme) u.theme = 'light'; const th = cTheme();
  if (splashOn('client')) return `<div class="gzapp gz-client" data-theme="${th}">${splashHTML('client')}</div>`;
  if (!u.authed && !['welcome', 'login', 'otp', 'signup'].includes(scr)) scr = u.screen = 'welcome';
  if (u.authed && u.locked) return `<div class="gzapp gz-client" data-theme="${th}">${lockScreen('client', client().name.split(' ')[0], false)}${u.sheet ? cSheet(u.sheet) : ''}</div>`;
  const key = scr === 'order' ? 'order-' + (u.draft?.step || 1) : scr;
  const dir = navDir('client', key, Object.assign({}, C_DEPTH, scr === 'order' ? { [key]: 2 + (u.draft?.step || 1) / 10 } : {}), C_TABS);
  const body = {
    welcome: cWelcome, login: cLogin, otp: cOtp, signup: cSignup, home: cHome, services: cServices, order: cOrder, track: cTrack,
    orders: cOrders, addresses: cAddresses, loyalty: cLoyalty, wallet: cWallet, profile: cProfile, notifs: () => notifScreen('client', 'c_go', 'home'),
  }[scr]?.() || cHome();
  const tabs = C_TABS.includes(scr) ? cTabbar(scr) : '';
  return `<div class="gzapp gz-client" data-theme="${th}" data-nav="${dir}">${body}${tabs}${u.sheet ? cSheet(u.sheet) : ''}</div>`;
};
function cTabbar(cur) {
  const t = [['home', 'home', 'Accueil'], ['orders', 'list', 'Mes commandes'], ['addresses', 'pin', 'Mes adresses'], ['profile', 'user', 'Profil']];
  return `<nav class="tabbar gz-tabbar" data-key="c-tabbar" aria-label="Navigation GOZEN Client">${t.map(([k, i, l]) => `<button data-a="c_go" data-s="${k}" ${cur === k ? 'aria-current="page"' : ''}>${ic(i)}<span>${l}</span></button>`).join('')}</nav>`;
}

/* ---------- découverte, connexion, inscription ---------- */
function cWelcome() {
  const slides = [
    ['Commandez un transport ou un service en un clic', 'Moto-taxi, colis, documents et courses partout à Bamako.', `<div class="ob-art rider"><img src="assets/rider-crop.jpg" alt="Pilote GOZEN sur sa moto" width="206" height="452"></div>`],
    ['Suivez votre pilote en temps réel', 'Carte, temps d’arrivée et fiche du pilote vérifié en agence.', `<div class="ob-art route"><svg viewBox="0 0 300 220" aria-hidden="true"><g class="ob-grid" stroke="rgba(255,255,255,.14)" stroke-width="1"><path d="M0 40h300M0 90h300M0 140h300M0 190h300M50 0v220M120 0v220M190 0v220M260 0v220"/></g><path class="ob-path" d="M40 180C80 170 90 120 140 118S220 80 250 46" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="180" r="9" fill="#fff"/><circle cx="40" cy="180" r="3.5" fill="#C8102E"/><g class="ob-pin"><circle cx="250" cy="46" r="18" fill="rgba(255,255,255,.22)"/><circle cx="250" cy="46" r="8" fill="#fff"/></g></svg><div class="ob-eta"><b>8 min</b><span>2,5 km · Moussa D.</span></div></div>`],
    ['Payez comme vous voulez', 'Orange Money, Moov Money, Wave ou carte bancaire. GOZEN garde votre argent jusqu’à la fin de la mission.', `<div class="ob-art pays">${PAY_ORDER.map(k => `<div class="ob-pay">${payLogo(k)}<span>${payName(k)}</span></div>`).join('')}</div>`],
  ];
  return statusBar('red') + `<main class="gz-view gz-onb" data-key="c-welcome">
    <div class="gz-onb-top"><img src="assets/logo-white.svg" alt="GOZEN" width="118" height="26"><button class="gz-link light" data-a="c_go" data-s="login">Passer</button></div>
    <div class="gz-onb-car"><div class="gz-carousel" aria-roledescription="carrousel">${slides.map(([t, s, art], i) => `<section class="gz-slide" aria-label="${i + 1} sur 3">${art}<h1>${t}</h1><p>${s}</p></section>`).join('')}</div><div class="gz-dots" aria-hidden="true"><i class="on"></i><i></i><i></i></div></div>
    <div class="gz-onb-cta"><button class="btn gz-btn white block" data-a="c_go" data-s="login">Créer mon compte</button><button class="btn gz-btn ghost-light block" data-a="c_go" data-s="login">J’ai déjà un compte</button><p class="simnote light">Maquette · données simulées</p></div></main>`;
}
const authHead = back => `<header class="gz-bar auth"><button class="gz-icbtn" data-a="c_go" data-s="${back}" aria-label="Retour">${ic('back')}</button><img class="gz-bar-logo" src="assets/logo.svg" alt="GOZEN" width="92" height="20"><span class="gz-icbtn ghost"></span></header>`;
const authFoot = () => `<ul class="gz-trust" aria-label="Nos engagements">${[['shield', 'Compte protégé par SMS et biométrie'], ['check', 'Pilotes vérifiés en agence'], ['tag', 'Prix fixe, affiché avant validation']].map(([i, t]) => `<li>${ic(i, 'sm')}<span>${t}</span></li>`).join('')}</ul><p class="simnote">Maquette · données simulées</p>`;
/* Connexion Apple (iPhone) ou Google (Android), simulée. Client et Pilote seulement : jamais pour les agents. */
function altLoginBtn(app) {
  const ios = (S.ui.os || 'ios') === 'ios';
  return `<button class="btn gz-btn outline block" data-a="altLogin" data-app="${app}" data-v="${ios ? 'Apple' : 'Google'}">${ios ? '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.2 1-4 2.5-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.1-1.2 2.9-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.4-1-2.4-4zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z"/></svg>Continuer avec Apple' : '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9c-.3 1.4-1 2.5-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8C3.9 20.6 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.8 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V7H2.1C1.4 8.5 1 10.2 1 12s.4 3.5 1.1 5l3.7-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.5 2.1 15 1 12 1 7.7 1 3.9 3.4 2.1 7l3.7 2.8c.9-2.6 3.3-4.4 6.2-4.4z"/></svg>Continuer avec Google'}</button>`;
}
function cLogin() {
  const u = C(); const ios = (S.ui.os || 'ios') === 'ios';
  return statusBar('red') + `<main class="gz-view gz-auth2" data-key="c-login">
  <section class="gz-auth2-hero"><header class="gz-auth2-top"><button class="gz-icbtn" data-a="c_go" data-s="welcome" aria-label="Retour">${ic('back')}</button><img src="assets/logo-white.svg" alt="GOZEN" width="104" height="23"><span class="gz-auth2-lang" aria-label="Langue : français">FR</span></header>
    <h1>Bon retour parmi nous</h1><p>Connectez-vous ou créez votre compte avec votre numéro de téléphone.</p>
    <ul class="gz-auth2-trust">${[['shield', 'Paiement protégé'], ['check', 'Pilotes vérifiés'], ['lock', 'Code SMS + biométrie']].map(([i, t]) => `<li>${ic(i, 'sm')}${t}</li>`).join('')}</ul></section>
  <section class="gz-auth2-card">
    <div class="field"><label for="c-phone">Numéro de téléphone</label><div class="gz-phone"><span class="gz-cc"><i class="flag-ml" aria-hidden="true"></i>+223</span><input id="c-phone" class="input num" type="tel" inputmode="tel" placeholder="76 12 34 56" maxlength="18" data-bind="ui.client.auth.phone" value="${esc(u.auth.phone)}" autocomplete="tel-national"></div></div>
    ${fieldErr(u.auth.err)}
    <button class="btn gz-btn red block" data-a="c_sendOtp">Recevoir le code par SMS</button>
    <div class="gz-auth2-or"><span>ou</span></div>
    <div class="gz-auth2-alt">${altLoginBtn('client')}</div>
    <p class="gz-auth2-legal">En continuant, vous acceptez les <a class="gz-link" href="/legal/conditions.html" target="_blank" rel="noopener">Conditions d’utilisation</a> et la <a class="gz-link" href="/legal/confidentialite.html" target="_blank" rel="noopener">Politique de confidentialité</a> de GOZEN.</p>
    <details class="gz-auth2-demo"><summary>${ic('info', 'sm')}Comptes de démonstration</summary><p><b class="num">76 12 34 56</b> ouvre le compte d’Aminata. Tout autre numéro crée un nouveau compte, séparé. Code SMS : <b class="num">2580</b>.</p></details>
    <p class="simnote">Maquette · données simulées</p>
  </section></main>`;
}
function cOtp() {
  const u = C(); const v = digits4(u.auth.otp);
  return statusBar() + `<main class="gz-view gz-auth" data-key="c-otp">${authHead('login')}
  <div class="gz-auth-in">
  <div class="gz-auth-mark sms">${ic('sms', 'lg')}</div>
  <h1 class="gz-h1">Entrez le code reçu</h1>
  <p class="gz-sub">Envoyé au <b class="num">+223 ${esc(u.auth.phone)}</b>. Il expire dans 5 minutes.</p>
  <label class="gz-otp" for="c-otp"><span class="sr">Code à 4 chiffres</span><input id="c-otp" class="num" inputmode="numeric" maxlength="4" data-bind="ui.client.auth.otp" data-live data-autosubmit="c_verifyOtp" value="${esc(v)}" autocomplete="one-time-code">${otpBoxes(v)}</label>
  ${fieldErr(u.auth.err)}
  <div class="hint">${ic('sms', 'sm')}<span>SMS simulé : votre code GOZEN est <b>2580</b>.</span></div>
  <button class="gz-link" data-a="c_resend">Renvoyer le code</button>
  </div>${authFoot()}</main><div class="cta-bar gz-cta"><button class="btn gz-btn red block" data-a="c_verifyOtp">Vérifier et continuer</button></div>`;
}
function clientLogin(id, isNew) {
  requireBio('client', isNew ? 'Activez Face ID pour protéger votre compte (2e facteur)' : 'Deuxième facteur : confirmez votre identité', () => {
    C().current = id; C().authed = true; C().locked = false; C().screen = 'home'; C().auth = { phone: '', otp: '' }; C().active = null; C().draft = null;
    S.sec.sessions.unshift({ id: seq('SE'), who: client().name, app: 'GOZEN Client', device: (phoneMode() ? 'Téléphone' : 'Navigateur') + ' · Bamako', ts: now(), method: 'OTP SMS + Face ID' });
    commit(); toast('client', `Bienvenue ${esc(client().name.split(' ')[0])}. Session sécurisée.`);
  });
}
function cSignup() {
  const s = C().signup;
  return statusBar() + `<main class="gz-view gz-auth" data-key="c-signup">${authHead('login')}
  <div class="gz-auth-in">
  <h1 class="gz-h1">Créons votre compte</h1><p class="gz-sub">Numéro vérifié : <b class="num">+223 ${esc(C().auth.phone)}</b>. Ce compte est personnel et séparé de tous les autres.</p>
  <div class="field"><label for="su-f">Prénom</label><input id="su-f" class="input" data-bind="ui.client.signup.first" value="${esc(s.first)}" autocomplete="given-name"></div>
  <div class="field"><label for="su-l">Nom</label><input id="su-l" class="input" data-bind="ui.client.signup.last" value="${esc(s.last)}" autocomplete="family-name"></div>
  ${fieldErr(s.err)}
  <div class="hint">${ic('shield', 'sm')}<span>Étape suivante : Face ID ou empreinte, demandés à chaque connexion et pour les paiements.</span></div>
  </div>${authFoot()}</main><div class="cta-bar gz-cta"><button class="btn gz-btn red block" data-a="c_signup">Créer mon compte</button></div>`;
}

/* ---------- accueil ---------- */
function cHome() {
  const me = client(); const act = S.missions.find(m => m.clientId === cid() && (ACTIVE.includes(m.status) || m.status === 'open'));
  const recent = S.missions.filter(m => m.clientId === cid() && ['done', 'cancelled'].includes(m.status)).slice(0, 3);
  const n = unread('client:' + cid()); const t = tierOf(me.points);
  const promos = S.settings.promos.filter(p => p.active).slice(0, 2);
  const tiles = [['moto', 'moto', 'Moto-taxi'], ['colis', 'box', 'Livraison colis'], ['courses', 'cart', 'Courses'], [null, 'grid', 'Autres services']];
  const cards = [
    ...promos.map((p, i) => `<button class="gz-promo ${i ? 'dark' : 'red'}" data-a="c_new"><span class="gz-promo-k">${ic('tag', 'sm')}Code <b>${esc(p.code)}</b></span><b class="gz-promo-t">${esc(p.desc)}</b><span class="gz-promo-s">À saisir à l’étape du prix</span></button>`),
    `<button class="gz-promo light" data-a="c_go" data-s="loyalty"><span class="gz-promo-k">${ic('gift', 'sm')}GOZEN Fidélité</span><b class="gz-promo-t">Niveau ${t.n} · <span data-count="${me.points}">${fmt(me.points)}</span> points</b><span class="gz-promo-s">Échangez vos points contre des courses offertes</span></button>`,
  ];
  return statusBar() + `<main class="gz-view gz-home" data-key="c-home">
  <header class="gz-top"><button class="gz-icbtn" data-a="c_sheet" data-t="menu" aria-label="Menu">${ic('menu')}</button><div class="gz-brand"><img src="assets/logo.svg" alt="GOZEN" width="92" height="20"><span>Client</span></div>${bell('c_go', n)}</header>
  <section class="gz-hello"><h1>Bonjour ${esc(me.name.split(' ')[0])}</h1><p>Que souhaitez-vous faire aujourd’hui ?</p></section>
  <section class="gz-hero">
    <div class="gz-hero-txt"><h2>Commandez un transport ou un service en un clic</h2><button class="gz-hero-btn" data-a="c_new">Commander maintenant${ic('chev', 'sm')}</button></div>
    <div class="gz-rider" aria-hidden="true"><img src="assets/rider-crop.jpg" alt="" width="206" height="452" decoding="async"></div>
  </section>
  ${act ? `<button class="gz-live" data-a="c_track" data-id="${act.id}"><span class="gz-live-ic">${ic(SERVICES[act.service].icon)}</span><span class="grow"><span class="gz-live-t"><i class="live"></i>${STAGE_LABEL[act.status]}</span><span class="gz-live-s num">${act.id} · vers ${zoneName(act.to)}${act.status !== 'open' ? ` · arrivée <b data-eta="${act.id}">${etaMin(remainingKm(act))} min</b>` : ''}</span></span>${ic('chev')}</button>` : `<button class="gz-search" data-a="c_quickRide">${ic('search')}<span class="grow">Où allez-vous ?</span><span class="gz-search-k">Moto-taxi</span></button>`}
  <button class="gz-wcard" data-a="c_sheet" data-t="zenhelp"><span class="gz-wcard-ic">${ic('shield')}</span><span class="grow"><small>Paiement protégé par GOZEN</small><b>Payé au pilote seulement si la mission est accomplie</b></span><span class="gz-wcard-r">Comment${ic('chev', 'sm')}</span></button>
  <section class="gz-svcs" aria-label="Services">${tiles.map(([k, i, l]) => `<button class="gz-svc" ${k ? `data-a="c_start" data-svc="${k}"` : 'data-a="c_go" data-s="services"'}><span class="gz-svc-ic">${ic(i)}</span><span>${l}</span></button>`).join('')}</section>
  ${festCard('client')}<section class="gz-promos"><div class="gz-carousel" data-step=".86">${cards.join('')}</div><div class="gz-dots" aria-hidden="true">${cards.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div></section>
  <div class="gz-sec"><h2>Mes dernières commandes</h2><button class="gz-link" data-a="c_go" data-s="orders">Voir tout</button></div>
  <div class="gz-orders">${recent.map(orderCard).join('') || emptyState('box', 'Aucune commande pour l’instant', 'Vos trajets et livraisons apparaîtront ici dès votre première commande.')}</div>
  ${simNote()}<div class="gz-end"></div></main>`;
}
function orderCard(m) {
  const st = m.status === 'done' ? '<span class="gz-tag ok">Terminée</span>' : m.status === 'cancelled' ? '<span class="gz-tag bad">Annulée</span>' : `<span class="gz-tag info">${STAGE_LABEL[m.status]}</span>`;
  return `<button class="gz-ocard" data-a="c_track" data-id="${m.id}"><span class="gz-ocard-ic">${ic(SERVICES[m.service].icon)}</span><span class="grow"><span class="gz-ocard-h"><b>${SERVICES[m.service].name}</b>${st}</span><span class="gz-ocard-r">${ic('pin', 'sm')}${zoneName(m.from)} <i>→</i> ${zoneName(m.to)}</span><span class="gz-ocard-p num"><b>${fcfa(m.price)}</b> · ${dmy(m.createdAt)} · ${payName(m.payment)}</span></span>${ic('chev', 'sm')}</button>`;
}
function cServices() {
  return statusBar() + `<main class="gz-view" data-key="c-svc">${backHead('Tous les services')}<div class="pad"><p class="gz-sub">Prix affiché avant validation, en FCFA. Aucun frais caché.</p>
  <div class="gz-list">${Object.entries(SERVICES).map(([k, s]) => `<button class="gz-row" data-a="c_start" data-svc="${k}"><span class="gz-row-ic">${ic(s.icon)}</span><span class="grow"><b>${s.name}</b><span>${s.desc}</span></span><span class="gz-row-r">dès<br><b class="num">${fcfa(r50(S.settings.tariffs[k].base + S.settings.tariffs[k].perKm * 1.5))}</b></span></button>`).join('')}</div>${simNote()}<div class="gz-end"></div></div></main>`;
}

/* ---------- commande en 8 étapes ---------- */
function cOrder() {
  const d = C().draft; const st = d.step; const svc = SERVICES[d.service];
  const head = `<header class="gz-bar"><button class="gz-icbtn" data-a="c_back" aria-label="Étape précédente">${ic('back')}</button><div class="gz-bar-t col0"><small class="num">Étape ${st} sur 8 · ${svc.name}</small><span>${['Choisissez un service', 'Où récupérer ?', 'Où aller ?', 'Informations utiles', 'Type de transport', 'Estimation du prix', 'Moyen de paiement', 'Vérifiez et confirmez'][st - 1]}</span></div><button class="gz-icbtn" data-a="c_go" data-s="home" aria-label="Fermer">${ic('x')}</button></header>
  <div class="gz-progress" aria-hidden="true"><i style="transform:scaleX(${st / 8})"></i></div>`;
  let body = '', cta = 'Continuer', ctaDis = false;
  const opt = (on, act, attrs, icon, title, sub, right = '') => `<button class="gz-opt" role="radio" aria-checked="${on}" data-a="${act}" ${attrs}>${icon}<span class="grow"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</span>${right}<span class="radio"></span></button>`;
  const ico = n => `<span class="gz-row-ic">${ic(n)}</span>`;
  if (st === 1) body = Object.entries(SERVICES).map(([k, s]) => opt(d.service === k, 'c_set', `data-k="service" data-v="${k}"`, ico(s.icon), s.name, s.desc)).join('');
  if (st === 2) {
    body = opt(d.from === 'aci', 'c_set', 'data-k="from" data-v="aci"', ico('navi'), 'Ma position actuelle', 'ACI 2000 · précision 15 m') + `<h3 class="gz-h3">Autres quartiers</h3>` +
      Object.entries(ZONES).filter(([k]) => k !== 'aci' && S.settings.served[k]).map(([k, z]) => opt(d.from === k, 'c_set', `data-k="from" data-v="${k}"`, ico('pin'), z.name, z.bank === 'N' ? 'Rive gauche' : 'Rive droite')).join('');
    ctaDis = !d.from;
  }
  if (st === 3) {
    const q = (C().search || '').toLowerCase();
    const list = Object.entries(ZONES).filter(([k, z]) => k !== d.from && S.settings.served[k] && z.name.toLowerCase().includes(q));
    body = `<div class="gz-searchin">${ic('search')}<input id="c-dest" class="input" placeholder="Rechercher un quartier, ex. Faladié" aria-label="Rechercher un quartier" data-bind="ui.client.search" data-live value="${esc(C().search)}"></div>` +
      (list.map(([k, z]) => opt(d.to === k, 'c_set', `data-k="to" data-v="${k}"`, ico('pin'), z.name, km(routeKm(d.from, k)) + ' depuis ' + zoneName(d.from), `<b class="gz-price-s num">${fcfa(quote(d.service, d.from, k, d.veh).total)}</b>`)).join('') || emptyState('search', 'Aucun quartier trouvé', `Aucun quartier desservi ne correspond à « ${esc(C().search)} ». Essayez un autre nom.`));
    ctaDis = !d.to;
  }
  if (st === 4) {
    if (svc.person) body = `<div class="gz-note">${ic('helmet')}<span>Un casque est fourni par le pilote. Un seul passager par moto, pour votre sécurité.</span></div>`;
    else body = `<div class="field"><label for="r-n">Nom du destinataire</label><input id="r-n" class="input" data-bind="ui.client.draft.recName" value="${esc(d.recName)}" placeholder="Ex. Awa Diallo" autocomplete="off"></div>
      <div class="field"><label for="r-p">Téléphone du destinataire</label><input id="r-p" class="input num" type="tel" inputmode="tel" data-bind="ui.client.draft.recPhone" value="${esc(d.recPhone)}" placeholder="76 00 11 22"></div>
      <div class="field"><label>Taille de l’envoi</label><div class="seg gz-seg" role="radiogroup">${[['s', 'Petit'], ['m', 'Moyen'], ['l', 'Grand']].map(([k, l]) => `<button data-a="c_set" data-k="size" data-v="${k}" aria-pressed="${d.size === k}">${l}</button>`).join('')}</div></div>`;
    if (d.service === 'courses') body += `<div class="field"><label for="r-b">Budget maximum des achats</label><input id="r-b" class="input num" inputmode="numeric" data-bind="ui.client.draft.budget" value="${esc(d.budget)}" placeholder="Ex. 6 000"></div>`;
    body += `<div class="field"><label for="r-note">${d.service === 'courses' ? 'Liste des achats' : 'Message pour le pilote'}</label><textarea id="r-note" class="input" data-bind="ui.client.draft.note" placeholder="${d.service === 'courses' ? 'Pain, lait, 2 kg de riz…' : 'Ex. portail bleu après la pharmacie'}">${esc(d.note)}</textarea></div>`;
    body += fieldErr(d.err);
  }
  if (st === 5) body = vehiclesFor(d.service).map(v => opt(d.veh === v, 'c_set', `data-k="veh" data-v="${v}"`, ico(v === 'tri' ? 'box' : 'moto'), VEHICLES[v].name, VEHICLES[v].desc, `<b class="gz-price-s num">${fcfa(quote(d.service, d.from, d.to, v).total)}</b>`)).join('');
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
    const subs = { orange: '+223 76 •• •• 56 · solde suffisant', moov: 'Associer un compte Moov Money', wave: 'Paiement par l’application Wave', cash: 'Payez le pilote à l’arrivée', card: 'Visa, Mastercard' };
    body = PAY_CHOICES.map(k => opt(d.pay === k, 'c_set', `data-k="pay" data-v="${k}"` + '', payLogo(k), PAYMENTS[k].name, subs[k])).join('') + escrowBox(null) + `<p class="gz-fine c">Paiement sécurisé par LigdiCash · Maquette : aucun paiement réel.</p>`;
  }
  if (st === 8) {
    const q = quote(d.service, d.from, d.to, d.veh, d.promo || '');
    body = `<div class="gz-ticket"><div class="gz-ticket-h"><span class="gz-row-ic">${ic(svc.icon)}</span><div class="grow"><b>${svc.name}</b><span>${VEHICLES[d.veh].name}</span></div><span class="gz-tag red">${km(q.km)}</span></div>
    <div class="gz-route"><div><i class="a"></i><span><small>Collecte</small><b>${zoneName(d.from)}</b></span></div><div><i class="b"></i><span><small>Destination</small><b>${zoneName(d.to)}</b></span></div></div>
    <div class="gz-perf"></div>${svc.person ? '' : `<div class="kv"><span>Destinataire</span><b>${esc(d.recName || '—')}</b></div>`}<div class="kv"><span>Paiement</span><b class="gz-kvpay">${payLogo(d.pay)}${PAYMENTS[d.pay].name}</b></div><div class="kv total"><span>Total à payer</span><b class="num">${fcfa(q.total)}</b></div></div>
    ${escrowBox(null, true)}<div class="kv"><span>Dont frais de paiement LigdiCash</span><b class="num">${fcfa(dcashFee(q.total))}</b></div><p class="gz-fine">En confirmant, vous acceptez les conditions de transport GOZEN. Annulation sans frais GOZEN tant qu’aucun pilote n’a accepté : seuls les frais de paiement LigdiCash (${fcfa(dcashFee(q.total))}) ne sont pas remboursables.</p>`;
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
    <div class="gz-card"><div class="gz-route"><div><i class="a"></i><span><small>Collecte</small><b>${zoneName(m.from)}</b></span></div><div><i class="b"></i><span><small>Destination</small><b>${zoneName(m.to)}</b></span></div></div><div class="kv"><span>${svc.name}</span><b class="num">${fcfa(m.price)}</b></div><div class="kv"><span>Paiement</span><b class="gz-kvpay">${payLogo(m.payment)}${payName(m.payment)}</b></div></div>
    ${escrowBox(m)}<div class="hint">${ic('info', 'sm')}<span>Démo : ouvrez <b>GOZEN Pilote</b> et acceptez la mission ${m.id}, ou laissez un pilote de démonstration la prendre.</span></div>
    <button class="btn gz-btn dark block" data-a="c_botAccept" data-id="${m.id}">Laisser un pilote de démo accepter</button>
    <button class="btn gz-btn outline block" data-a="c_cancel" data-id="${m.id}">Annuler la commande</button><div class="gz-end s"></div></main>`;
  }
  if (m.status === 'cancelled') return statusBar() + `<main class="gz-view" data-key="c-cx">${backHead('Commande ' + m.id)}${emptyState('x', 'Commande annulée', (m.cancelBy === 'client' ? 'Vous avez annulé cette commande.' : esc(m.cancelReason || 'Annulée par GOZEN.')) + (m.payment !== 'cash' ? ' ' + fcfa(m.refund ?? m.price) + ' vous sont remboursés sur ' + payName(m.payment) + (m.refundFee ? ' (frais de paiement LigdiCash de ' + fcfa(m.refundFee) + ' non remboursables).' : '.') + ' Simulation.' : ''), `<button class="btn gz-btn red" data-a="c_start" data-svc="${m.service}">Commander à nouveau</button>`)}</main>`;
  if (m.status === 'done') return cDone(m);
  const r = remainingKm(m); const rank = RANK[m.status]; const isOpen = !!C().trkOpen;
  const title = { accepted: `${p.first} a accepté`, to_pickup: svc.person ? `${p.first} arrive vers vous` : `${p.first} va chercher votre envoi`, at_pickup: `${p.first} est sur place`, picked: svc.person ? 'Course en cours' : 'Envoi récupéré', delivering: svc.person ? 'En route' : 'En livraison', at_dest: 'Arrivé à destination' }[m.status];
  return statusBar('red') + redHead('Suivi de ma mission', 'c_go', 'home', `<span class="gz-idchip num">${m.id}</span>`) + `<div class="gz-trk" data-key="c-track">
  <div class="gz-trk-steps">${stepper(m)}</div>
  <div class="gz-trk-map"><div class="mapbox">${mapSVG({ theme: cTheme(), mission: m, aspect: 390 / 470, pxWidth: 390 })}</div></div>
  <section class="gz-dsheet" data-sheet="peek" data-state="${isOpen ? 'open' : 'closed'}" data-toggle="c_trk" aria-label="Détails du suivi">
    <div class="gz-dsheet-grab" data-drag data-a="c_trk" role="button" tabindex="0" aria-label="Afficher ou réduire les détails"><i></i></div>
    <div class="gz-dsheet-in" data-key="c-track-in">
      <div class="gz-drv" data-drag><div class="gz-avatar">${initials(p.name)}</div><div class="grow"><b>${esc(p.name)}</b><span class="gz-rt">${ic('star', 'sm')}<b class="num">${String(p.rating).replace('.', ',')}</b> (${p.reviews} avis) · <span class="plate">${esc(p.vehicle.plate)}</span></span></div>
        <div class="gz-eta"><small>${title}</small><b class="num">ETA : <span data-eta="${m.id}">${etaMin(r)} min</span></b><span class="num" data-km="${m.id}">${km(r)}</span></div><span class="gz-nav-ic">${ic('navi')}</span></div>
      <div class="bar gz-bar-prog"><i data-prog="${m.id}" style="width:${Math.round(m.progress * 100)}%"></i></div>
      ${m.status === 'at_dest' && !svc.person ? `<div class="gz-code"><span>Code de réception à donner au pilote</span><b class="num">${m.otp}</b><small>Ne le communiquez qu’une fois l’envoi en main.</small></div>` : ''}
      <div class="gz-contact"><button class="btn gz-btn outline grow" data-a="c_call">${ic('phone', 'sm')}Contacter le Pilote</button><button class="gz-round" data-a="c_sheet" data-t="chat" aria-label="Messages${m.chat.length ? ', ' + m.chat.length : ''}">${ic('chat')}${m.chat.length ? `<span class="gz-badge num">${m.chat.length}</span>` : ''}</button></div>
      <div class="gz-acts"><button data-a="c_share">${ic('share', 'sm')}Partager le suivi</button><button data-a="c_sheet" data-t="support">${ic('help', 'sm')}Assistance</button></div>
      <h3 class="gz-h3">Étapes de la commande</h3>
      <div class="timeline">${CLIENT_STEPS(m).map(([k, l], i) => { const lg = m.log.find(x => RANK[x.s] === i); return `<div class="tl ${i <= rank ? 'done' : ''} ${i === rank + 1 ? 'cur' : ''}"><span class="b">${i <= rank ? ic('check', 'sm') : ''}</span><div class="grow row between"><span class="t">${l}</span><span class="tiny muted num">${lg ? hhmm(lg.ts) : ''}</span></div></div>`; }).join('')}</div>
      ${rank < 3 ? `<button class="btn gz-btn outline block" style="margin-top:18px" data-a="c_cancel" data-id="${m.id}">Annuler la commande</button>` : ''}
      <p class="gz-fine c">Position GPS simulée et accélérée pour la démonstration.</p>
    </div></section></div>`;
}
function cDone(m) {
  const p = byId(S.partners, m.partnerId); const svc = SERVICES[m.service]; const u = C();
  return statusBar() + `<main class="gz-view gz-done" data-key="c-done-${m.id}">${backHead(svc.person ? 'Course terminée' : 'Livraison confirmée')}<div class="pad">
  <div class="gz-card gz-done-h">${confetti()}${checkDraw()}
  <h1 class="gz-h1 c">${svc.person ? 'Vous êtes arrivé' : 'Livré à ' + esc(m.recipient.name || 'votre destinataire')}</h1><p class="gz-sub c num">${m.id} · ${dmy(m.doneAt || m.createdAt)} à ${hhmm(m.doneAt || m.createdAt)} · ${zoneName(m.to)}</p>
  ${m.pointsEarned ? `<span class="gz-tag gold">+<span data-count="${m.pointsEarned}">${m.pointsEarned}</span> points fidélité</span>` : ''}</div>
  ${svc.person ? '' : `<h3 class="gz-h3">Preuves de livraison</h3>
  ${fakePhoto('drop', m)}
  <div class="gz-card" style="margin-top:12px"><div class="kv"><span>Code de réception</span><b class="ok">${m.proof.code ? 'Vérifié' : 'Non requis'}</b></div><div class="kv"><span>Reçu par</span><b>${esc(m.proof.signName || m.recipient.name || 'Destinataire')}</b></div>
  <div class="gz-fine">Signature</div>${m.proof.signature ? `<img class="gz-sig" src="${m.proof.signature}" alt="Signature du destinataire">` : `<svg class="gz-sig" viewBox="0 0 300 70" role="img" aria-label="Signature simulée"><path d="M20 45c20-30 30 10 45-8s15-20 25 5 20-12 30-5 10 18 25 6 25-20 40-4" fill="none" stroke="#23262D" stroke-width="2"/></svg>`}</div>`}
  <h3 class="gz-h3">Notez ${esc(p.first)}</h3>
  ${m.rated ? `<div class="gz-card row">${stars(m.rating)}<span class="small muted grow">Merci, votre avis aide toute la communauté.</span></div>` : `<div class="gz-card"><div class="gz-stars">${[1, 2, 3, 4, 5].map(i => `<button data-a="c_rate" data-v="${i}" aria-label="${i} étoile${i > 1 ? 's' : ''}" class="${i <= u.rating ? 'on' : ''}"><svg viewBox="0 0 24 24">${ICONS.star}</svg></button>`).join('')}</div>
  <textarea class="input" style="margin-top:12px" placeholder="Un commentaire (facultatif)" aria-label="Commentaire" data-bind="ui.client.ratingText">${esc(u.ratingText)}</textarea><button class="btn gz-btn red block" style="margin-top:12px" data-a="c_sendRating" data-id="${m.id}" ${u.rating ? '' : 'disabled'}>Envoyer mon avis</button></div>`}
  <div class="gz-inline gz-done-acts"><button class="btn gz-btn outline sm grow" data-a="c_sheet" data-t="receipt" data-id="${m.id}">${ic('receipt', 'sm')}Reçu</button><button class="btn gz-btn outline sm grow" data-a="c_sheet" data-t="support">${ic('help', 'sm')}Réclamation</button></div>
  <button class="btn gz-btn red block gz-reorder" data-a="c_reorder" data-id="${m.id}">${ic('moto', 'sm')}Commander à nouveau</button>
  <button class="gz-link gz-done-home" data-a="c_go" data-s="home">Retour à l’accueil</button><div class="gz-end s"></div></div></main>`;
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
  return statusBar() + `<main class="gz-view" data-key="c-orders"><header class="gz-top plain"><h1 class="gz-title">Mes commandes</h1></header>
  <div class="gz-filters" role="group" aria-label="Filtrer mes commandes">${O_FILTERS.map(([k, l]) => `<button data-a="c_ofilter" data-v="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div><div class="pad">
  ${skel('c-orders') ? skelRows(4) : `${live.length ? `<h3 class="gz-h3">En cours</h3><div class="gz-orders">${live.map(orderCard).join('')}</div>` : ''}
  <h3 class="gz-h3">Historique</h3><div class="gz-orders">${past.map(orderCard).join('') || (f === 'all' ? emptyState('box', 'Aucune commande', 'Votre première commande apparaîtra ici avec son suivi et son reçu.', `<button class="btn gz-btn red sm" data-a="c_new">Commander</button>`) : emptyState('search', 'Rien dans « ' + O_FILTERS.find(x => x[0] === f)[1] + ' »', 'Aucune commande de ce type pour l’instant. Essayez un autre filtre.', `<button class="btn gz-btn outline sm" data-a="c_ofilter" data-v="all">Voir toutes les commandes</button>`))}</div>`}
  ${simNote()}<div class="gz-end"></div></div></main>`;
}
const ADDRS = [['home', 'Maison', 'aci', 'Rue 314, porte 22'], ['building', 'Bureau', 'centre', 'Immeuble Kanaga, 3e étage'], ['heart', 'Chez maman', 'badalabougou', 'Près de la mosquée']];
function cAddresses() {
  return statusBar() + `<main class="gz-view" data-key="c-addr"><header class="gz-top plain"><h1 class="gz-title">Mes adresses</h1></header><div class="pad">
  <p class="gz-sub">Touchez une adresse pour y faire livrer un colis.</p>
  <div class="gz-list">${ADDRS.map(([i, l, z, d]) => `<button class="gz-row" data-a="c_fav" data-z="${z}"><span class="gz-row-ic">${ic(i)}</span><span class="grow"><b>${l}</b><span>${zoneName(z)} · ${d}</span></span>${ic('chev', 'sm')}</button>`).join('')}</div>
  <button class="btn gz-btn outline block" style="margin-top:14px" data-a="c_toast" data-m="Ajout d’adresse : choisissez le point sur la carte (maquette)">${ic('plus', 'sm')}Ajouter une adresse</button>
  ${simNote()}<div class="gz-end"></div></div></main>`;
}
function cLoyalty() {
  const me = client(); const t = tierOf(me.points), nt = nextTier(me.points);
  const prog = nt ? (me.points - t.min) / (nt.min - t.min) : 1;
  const rewards = [['Livraison offerte (jusqu’à 1 500 FCFA)', 400], ['−50 % sur un moto-taxi', 250], ['Course express sans frais de priorité', 300], ['Bon d’achat pilote 5 000 FCFA', 1200]];
  return statusBar() + `<main class="gz-view" data-key="c-loy">${backHead('GOZEN Fidélité', 'c_go', 'profile')}<div class="pad">
  <div class="gz-tier"><div class="row between"><span>Votre niveau</span><img src="assets/logo-white.svg" alt="GOZEN" width="70" height="16"></div><b class="gz-tier-n">${t.n}</b><div class="row between"><b class="num"><span data-count="${me.points}">${fmt(me.points)}</span> points</b>${nt ? `<span class="num">${fmt(nt.min - me.points)} pour ${nt.n}</span>` : ''}</div>
  <div class="gz-tier-bar"><i style="transform:scaleX(${prog.toFixed(3)})"></i></div><div class="gz-tiers">${TIERS.map(x => `<span class="${x.n === t.n ? 'on' : ''}">${x.n}</span>`).join('')}</div></div>
  <p class="gz-fine">1 point pour 100 FCFA dépensés. ${t.n === 'Bronze' ? '' : 'Avantage ' + t.n + ' : support prioritaire et annulation gratuite étendue à 3 minutes.'}</p>
  <h3 class="gz-h3">Récompenses</h3>
  <div class="gz-list">${rewards.map(([l, c]) => `<div class="gz-row"><span class="gz-row-ic gold">${ic('gift')}</span><span class="grow"><b>${l}</b><span class="num">${fmt(c)} points</span></span><button class="btn gz-btn xs ${me.points >= c ? 'red' : 'outline'}" data-a="c_redeem" data-c="${c}" data-l="${esc(l)}" ${me.points >= c ? '' : 'disabled'}>Utiliser</button></div>`).join('')}</div>
  <h3 class="gz-h3">Parrainage</h3>
  <div class="gz-card"><p class="small" style="margin:0 0 14px">Offrez 1 000 FCFA à un proche sur sa première commande. Vous recevez 200 points quand il l’a terminée.</p><div class="gz-inline"><code class="gz-ref grow">${refCode()}</code><button class="btn gz-btn dark sm" data-a="c_copyRef">Copier</button></div></div>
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
  return statusBar() + `<main class="gz-view" data-key="c-prof"><header class="gz-top plain"><h1 class="gz-title">Profil</h1></header><div class="pad">
  <section class="gz-card gz-pcard" aria-label="Mon profil"><div class="gz-pcard-t"><button class="gz-pav" data-a="c_sheet" data-t="pphoto" aria-label="Changer ma photo">${cAvatar(me, p, 'lg')}<span class="gz-pav-b">${ic('camera', 'sm')}</span></button>
    <div class="grow"><b class="gz-pname">${esc(me.name)}</b>${p.idStatus === 'verified' ? `<span class="gz-vbadge">${ic('check', 'sm')}Compte vérifié</span>` : `<span class="gz-vbadge off">Compte non vérifié</span>`}</div></div>
    <div class="gz-pinfo"><span>${ic('phone', 'sm')}<span class="num">${esc(me.phone)}</span></span><span>${ic('sms', 'sm')}${esc(p.email)}</span><span>${ic('clock', 'sm')}Membre depuis ${since}</span></div>
    <div class="gz-pstats"><div><b class="num">${st.n}</b><span>Commandes</span></div><div><b class="num">${String(st.rating).replace('.', ',')}</b><span>Ma note</span></div><div><b class="num">${fmt(st.saved)}</b><span>FCFA économisés</span></div></div>
    <div class="gz-ptier"><span class="gz-tag gold">${t.n} · ${fmt(me.points)} pts</span><button class="gz-link" data-a="c_go" data-s="loyalty">Voir mes avantages</button></div></section>
  ${p.delAt ? `<div class="gz-pwarn" role="alert">${ic('alert', 'sm')}<span>Suppression du compte prévue le ${new Date(p.delAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}. <button class="gz-link" data-a="c_delCancel">Annuler</button></span></div>` : ''}
  ${sec('Mon compte', [cprow('user', 'Informations personnelles', 'Nom, téléphone, email, langue', 'c_pOpen'), cprow('idcard', 'Vérification d’identité', p.idStatus === 'verified' ? esc(p.idDoc) + ' · ' + dmy(p.idDate) : 'Prouvez votre identité en 2 minutes', 'c_sheet', 'data-t="pid"', `<span class="gz-tag ${id[1]}">${id[0]}</span>`), cprow('phone', 'Contacts d’urgence', p.emerg.length ? p.emerg.length + ' contact(s) prévenu(s) en cas d’alerte' : 'Aucun contact enregistré', 'c_sheet', 'data-t="pemerg"'), cprow('pin', 'Adresses favorites', 'Domicile, travail, proches', 'c_go', 'data-s="addresses"')])}
  ${sec('Argent', [cprow('shield', 'Paiement protégé', 'Versé au pilote seulement si la mission est accomplie', 'c_sheet', 'data-t="zenhelp"'), cprow('wallet', 'Moyens de paiement', 'Orange Money, Moov, Wave, carte', 'c_sheet', 'data-t="payments"'), cprow('receipt', 'Factures et reçus', 'Télécharger vos reçus', 'c_sheet', 'data-t="receipts"')])}
  ${sec('Sécurité et confidentialité', [cprow('shield', 'Sécurité', (p.bio ? 'Face ID actif' : 'Face ID désactivé') + ' · ' + (p.pin ? 'PIN actif' : 'sans PIN') + ' · ' + p.devices.length + ' appareils', 'c_sheet', 'data-t="psec"', '', 'ok'), cprow('eye', 'Confidentialité et données', 'Position, consentements, mes données', 'c_sheet', 'data-t="privacy"'), cprow('lock', 'Verrouiller l’application', 'Demande Face ID à la réouverture', 'lockApp', 'data-app="client"')])}
  ${sec('Avantages', [cprow('gift', 'Parrainage', 'Code ' + refCode() + ' · 1 000 FCFA offerts', 'c_sheet', 'data-t="pref"'), cprow('building', 'Compte entreprise', p.biz.on ? esc(p.biz.name) : 'Facultatif · pour vos livraisons pro', 'c_sheet', 'data-t="pbiz"', `<span class="gz-tag ${p.biz.on ? 'ok' : ''}">${p.biz.on ? 'Actif' : 'Inactif'}</span>`), cprow('chart', 'Mes statistiques', st.km + ' km · ' + st.parcels + ' colis', 'c_sheet', 'data-t="pstats"')])}
  ${sec('Aide et informations', [cprow('help', 'Aide et réclamations', 'Questions, suivi de vos réclamations', 'c_sheet', 'data-t="support"'), themeSeg('client'), cprow('gear', 'Paramètres et langue', PROF_LANGS[p.lang] + ' · notifications', 'c_sheet', 'data-t="settings"'), cprow('doc', 'Mentions légales', 'Conditions, confidentialité, licences', 'c_sheet', 'data-t="plegal"'), `<div class="gz-row"><span class="gz-row-ic">${ic('info')}</span><span class="grow"><b>Version de l’application</b></span><span class="small num">2.0.0 · maquette</span></div>`])}
  <button class="btn gz-btn outline block" style="margin-top:20px" data-a="c_logout">${ic('logout', 'sm')}Se déconnecter</button>${simNote()}${akenCredit()}<div class="gz-end"></div></div></main>`;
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
  const prefs = isC ? `<button class="gz-row gz-prefs" data-a="c_sheet" data-t="settings"><span class="gz-row-ic">${ic('gear')}</span><span class="grow"><b>Préférences de notifications</b><span>Choisissez ce que vous recevez</span></span>${ic('chev', 'sm')}</button>` : '';
  return statusBar() + `<main class="gz-view" data-key="${app}-notifs">${backHead('Notifications', act, back, nUn ? `<button class="gz-link" data-a="markRead" data-to="${key}">Tout lire</button>` : '')}<div class="pad">${tabs}
  <div class="gz-list">${list.map(row).join('') || empty}</div>${prefs}${isC ? simNote() : ''}<div class="gz-end s"></div></div></main>`;
}

/* ---------- portefeuille Zen Client (simulé) ---------- */
const ZEN_PACKS = [50, 100, 200, 400];
function cWallet() {
  const id = cid(); const w = walletOf(id); const bal = walletBalance(id);
  const mo = Date.now() - 30 * 86400000; const recent = w.moves.filter(x => x.ts >= mo);
  const sum = k => recent.filter(x => x.kind === k).reduce((a, x) => a + x.zen, 0);
  return statusBar() + `<main class="gz-view gz-wallet" data-key="c-wallet">${backHead('Portefeuille Zen', 'c_go', C().wback || 'home')}<div class="pad">
  <section class="gz-zcard" aria-label="Solde Zen"><div class="row between"><span class="gz-zcard-k">Solde disponible</span><img src="assets/logo-white.svg" alt="GOZEN" width="64" height="14"></div>
  <b class="gz-zcard-n num"><span data-count="${bal}">${fmt(bal)}</span> <small>Zen</small></b><span class="gz-zcard-s num">soit ${fcfa(bal * ZEN_FCFA)} · 1 Zen = ${fcfa(ZEN_FCFA)}</span>
  <div class="gz-zcard-b"><button class="gz-btn white" data-a="c_sheet" data-t="topup">${ic('plus', 'sm')}Recharger</button><button class="gz-btn ghost-light" data-a="c_sheet" data-t="zenhelp">${ic('info', 'sm')}En savoir plus</button></div></section>
  <div class="gz-stats"><div class="gz-stat"><span>${ic('down', 'sm')}Entrées · 30 jours</span><b class="num ${sum('in') ? 'ok' : ''}">${sum('in') ? '+' : ''}${fmt(sum('in'))} Zen</b></div><div class="gz-stat"><span>${ic('up', 'sm')}Sorties · 30 jours</span><b class="num">${sum('out') ? '−' : ''}${fmt(sum('out'))} Zen</b></div></div>
  <div class="gz-sec in"><h2>Mouvements</h2></div>
  <div class="gz-list">${w.moves.map(x => `<button class="gz-row gz-move" data-a="c_sheet" data-t="move" data-id="${x.id}"><span class="gz-row-ic ${x.kind === 'in' ? 'ok' : ''}">${ic(x.kind === 'in' ? 'down' : 'up')}</span><span class="grow"><b>${esc(x.label)}</b><span>${dmy(x.ts)} · ${esc(x.method)}</span></span><b class="gz-mv num ${x.kind === 'in' ? 'ok' : ''}">${x.kind === 'in' ? '+' : '−'}${fmt(x.zen)} Zen</b></button>`).join('') || emptyState('bolt', 'Aucun mouvement', 'Rechargez votre portefeuille pour payer vos courses en Zen. Vos entrées et sorties apparaîtront ici.', `<button class="btn gz-btn red sm" data-a="c_sheet" data-t="topup">Recharger</button>`)}</div>
  ${simNote()}<div class="gz-end"></div></div></main>`;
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
  if (t.type === 'bio') return sheetWrap(bioSheetHTML('client', t.purpose, false), '');
  const m = byId(S.missions, C().active);
  let h = '';
  if (t.type === 'menu') h = `<div class="gz-menu-h"><img src="assets/logo.svg" alt="GOZEN" width="96" height="21"><span class="gz-tag">${esc(client().name)}</span></div><div class="gz-list">${[['grid', 'Tous les services', 'c_go', 'services'], ['bolt', 'Portefeuille Zen', 'c_wallet', 'home'], ['gift', 'GOZEN Fidélité', 'c_go', 'loyalty'], ['list', 'Mes commandes', 'c_go', 'orders'], ['bell', 'Notifications', 'c_go', 'notifs'], ['user', 'Mon profil', 'c_go', 'profile']].map(([i, l, a, s]) => `<button class="gz-row" data-a="${a}" data-s="${s}"><span class="gz-row-ic">${ic(i)}</span><span class="grow"><b>${l}</b></span>${ic('chev', 'sm')}</button>`).join('')}</div>`;
  if (t.type === 'chat') {
    const p = byId(S.partners, m.partnerId);
    h = `<h2 class="gz-h2">Messages avec ${esc(p.first)}</h2><p class="gz-fine">Numéros masqués des deux côtés.</p><div class="gz-chat">${m.chat.map(c => `<div class="msg ${c.from === 'client' ? 'me' : ''}">${esc(c.text)}<small>${hhmm(c.ts)}</small></div>`).join('') || '<p class="small muted">Écrivez au pilote, il voit le message dans son application.</p>'}</div>
    <div class="gz-quick">${['Je suis devant le portail', 'Pouvez-vous appeler en arrivant ?', 'Merci !'].map(q => `<button class="gz-chip" data-a="c_chat" data-text="${q}">${q}</button>`).join('')}</div>
    <div class="gz-inline"><input class="input" data-bind="ui.client.chatText" placeholder="Votre message" aria-label="Votre message" value="${esc(C().chatText || '')}"><button class="gz-round red" data-a="c_chat" aria-label="Envoyer">${ic('send', 'sm')}</button></div>`;
  }
  if (t.type === 'support') {
    const u = C(); const tab = u.supTab || 'help';
    const mine = S.tickets.filter(x => x.from === 'client' && x.who === client().name);
    const TK = { open: ['Ouverte', 'info'], progress: ['En cours', 'warn'], closed: ['Résolue', 'ok'] };
    const faq = FAQ.map(([q, a], i) => `<div class="gz-faq ${u.faq === i ? 'open' : ''}"><button data-a="c_faq" data-i="${i}" aria-expanded="${u.faq === i}" id="faq-q${i}" aria-controls="faq-a${i}"><span class="grow">${q}</span>${ic('chev', 'sm')}</button>${u.faq === i ? `<p id="faq-a${i}" role="region" aria-labelledby="faq-q${i}">${a}</p>` : ''}</div>`).join('');
    h = `<h2 class="gz-h2">Aide et réclamations</h2><div class="gz-tabs in" role="tablist">${[['help', 'Aide'], ['claims', 'Mes réclamations', mine.length]].map(([k, l, c]) => `<button role="tab" aria-selected="${tab === k}" data-a="c_suptab" data-v="${k}">${l}${c !== undefined ? `<i class="num">${c}</i>` : ''}</button>`).join('')}</div>` +
      (tab === 'help' ? `<h3 class="gz-h3 s">Questions fréquentes</h3><div class="gz-faqs">${faq}</div><h3 class="gz-h3 s">Signaler un problème</h3><p class="gz-fine">Une réclamation est transmise à GOZEN Control et suivie jusqu’à sa résolution.</p><div class="gz-list">${['Mon envoi est en retard', 'Le pilote ne répond pas', 'Problème de paiement', 'Envoi endommagé', 'Objet oublié'].map(x => `<button class="gz-row" data-a="c_ticket" data-s="${x}"><span class="grow"><b>${x}</b></span>${ic('chev', 'sm')}</button>`).join('')}</div><button class="btn gz-btn outline block" style="margin-top:12px" data-a="c_call">${ic('phone', 'sm')}Appeler le support (7 h – 22 h)</button>`
      : `<div class="gz-list">${mine.map(x => `<div class="gz-row top gz-claim"><span class="gz-row-ic">${ic('help')}</span><span class="grow"><b>${esc(x.subject)}</b><span class="num">${x.id} · ${x.missionId && x.missionId !== '—' ? 'commande ' + x.missionId : 'sans commande liée'} · ${when(x.ts)}</span></span><span class="gz-tag ${TK[x.status][1]}">${TK[x.status][0]}</span></div>`).join('') || emptyState('help', 'Aucune réclamation', 'Vous n’avez rien signalé. En cas de souci avec une commande, ouvrez l’onglet Aide.', `<button class="btn gz-btn outline sm" data-a="c_suptab" data-v="help">Signaler un problème</button>`)}</div>${simNote()}`);
  }
  if (t.type === 'receipt') {
    const r = byId(S.missions, t.id) || m;
    h = `<div class="gz-menu-h"><img src="assets/logo.svg" alt="GOZEN" width="96" height="21"><b class="num">Reçu ${r.id}</b></div><div class="gz-card"><div class="kv"><span>Date</span><b>${dmy(r.createdAt)} ${hhmm(r.createdAt)}</b></div><div class="kv"><span>Service</span><b>${SERVICES[r.service].name}</b></div><div class="kv"><span>Trajet</span><b>${zoneName(r.from)} → ${zoneName(r.to)}</b></div><div class="kv"><span>Distance</span><b>${km(r.km)}</b></div>${r.discount ? `<div class="kv"><span>Remise ${r.promo}</span><b>−${fcfa(r.discount)}</b></div>` : ''}<div class="kv"><span>Payé par ${payName(r.payment)} · LigdiCash</span><b>${fcfa(r.price)}</b></div></div>${escrowBox(r, true)}<p class="gz-fine">Reçu de démonstration, sans valeur fiscale.</p><button class="btn gz-btn dark block" data-a="c_dl">Télécharger le PDF</button>`;
  }
  if (t.type === 'payments') h = `<h2 class="gz-h2">Moyens de paiement</h2><div class="gz-list" style="margin-top:12px">${PAY_ORDER.map(k => `<div class="gz-row">${payLogo(k)}<span class="grow"><b>${PAYMENTS[k].name}</b><span>${k === 'orange' ? 'Par défaut · +223 76 •• •• 56' : k === 'cash' ? 'Toujours disponible' : 'Non associé'}</span></span></div>`).join('')}</div>`;
  if (t.type === 'receipts') h = `<h2 class="gz-h2">Factures et reçus</h2><div class="gz-list" style="margin-top:12px">${S.missions.filter(x => x.clientId === cid() && x.status === 'done').map(x => `<button class="gz-row" data-a="c_sheet" data-t="receipt" data-id="${x.id}"><span class="gz-row-ic">${ic('receipt')}</span><span class="grow"><b>${x.id}</b><span>${dmy(x.createdAt)} · ${SERVICES[x.service].short}</span></span><b class="small num">${fcfa(x.price)}</b></button>`).join('') || emptyState('receipt', 'Aucun reçu', 'Les reçus apparaissent après chaque commande terminée.')}</div>`;
  if (t.type === 'privacy') h = `<h2 class="gz-h2">Confidentialité</h2><div class="gz-list" style="margin-top:12px">${[['Partager ma position pendant une commande', true], ['Recevoir les offres par SMS', false], ['Masquer mon numéro au pilote', true]].map(([l, v]) => `<div class="gz-row"><span class="grow"><b>${l}</b></span><span class="toggle" role="switch" aria-checked="${v}"></span></div>`).join('')}</div><p class="gz-fine">Votre position n’est utilisée que pendant une commande. Historique conservé ${S.settings.gpsRetention} jours, puis supprimé.</p><button class="btn gz-btn outline block" data-a="c_toast" data-m="Demande d’export de données enregistrée (maquette)">Télécharger mes données</button>`;
  if (t.type === 'settings') {
    const pr = prefsOf();
    h = `<h2 class="gz-h2">Paramètres</h2><h3 class="gz-h3 s">Notifications</h3><div class="gz-list">${PREFS.map(([k, l, d]) => `<button class="gz-row" role="switch" aria-checked="${!!pr[k]}" data-a="c_pref" data-k="${k}"><span class="grow"><b>${l}</b><span>${d}</span></span><span class="toggle" aria-hidden="true" aria-checked="${!!pr[k]}"></span></button>`).join('')}</div><p class="gz-fine">Les alertes de sécurité restent actives pour protéger votre compte.</p>
    <h3 class="gz-h3 s">Application</h3><div class="gz-list">${themeSeg('client')}${fxRows('client')}<div class="gz-row"><span class="grow"><b>Langue</b></span><span class="small">Français</span></div><div class="gz-row"><span class="grow"><b>Devise</b></span><span class="small">FCFA (XOF)</span></div><div class="gz-row"><span class="grow"><b>Version</b></span><span class="small">Maquette 2.0</span></div></div>`;
  }
  if (t.type === 'topup') {
    const tp = C().topup = Object.assign({ zen: 100, pay: 'orange' }, C().topup);
    h = `<h2 class="gz-h2">Recharger mon portefeuille</h2><p class="gz-fine">Simulation : aucun argent réel n’est débité. 1 Zen = ${fcfa(ZEN_FCFA)}.</p><h3 class="gz-h3 s">Montant</h3><div class="gz-packs">${ZEN_PACKS.map(z => `<button class="gz-pack" aria-pressed="${tp.zen === z}" data-a="c_topset" data-k="zen" data-v="${z}"><b class="num">${z} Zen</b><span class="num">${fcfa(z * ZEN_FCFA)}</span></button>`).join('')}</div>
    <h3 class="gz-h3 s">Payer avec</h3><div class="gz-list">${['orange', 'moov', 'wave', 'card'].map(k => `<button class="gz-opt" role="radio" aria-checked="${tp.pay === k}" data-a="c_topset" data-k="pay" data-v="${k}">${payLogo(k)}<span class="grow"><b>${PAYMENTS[k].name}</b></span><span class="radio"></span></button>`).join('')}</div>
    <button class="btn gz-btn red block" style="margin-top:16px" data-a="c_topup">Recharger ${tp.zen} Zen · ${fcfa(tp.zen * ZEN_FCFA)}</button>`;
  }
  if (t.type === 'move') {
    const x = walletOf(cid()).moves.find(v => v.id === t.id);
    h = x ? `<div class="gz-mvhead"><span class="gz-row-ic ${x.kind === 'in' ? 'ok' : ''}">${ic(x.kind === 'in' ? 'down' : 'up')}</span><h2 class="gz-h2">${esc(x.label)}</h2><b class="gz-mvamt num ${x.kind === 'in' ? 'ok' : ''}">${x.kind === 'in' ? '+' : '−'}${fmt(x.zen)} Zen</b><span class="gz-fine">soit ${fcfa(x.zen * ZEN_FCFA)}</span></div>
    <div class="gz-card flat"><div class="kv"><span>Date</span><b>${dmy(x.ts)} à ${hhmm(x.ts)}</b></div><div class="kv"><span>Type</span><b>${x.kind === 'in' ? 'Entrée' : 'Sortie'}</b></div><div class="kv"><span>Moyen</span><b>${esc(x.method)}</b></div>${x.fcfa ? `<div class="kv"><span>Montant payé</span><b class="num">${fcfa(x.fcfa)}</b></div>` : ''}${x.ref ? `<div class="kv"><span>Commande</span><b class="num">${esc(x.ref)}</b></div>` : ''}<div class="kv"><span>Référence</span><b class="num">${esc(x.id)}</b></div></div>
    <p class="gz-fine">Mouvement simulé, sans valeur comptable.</p>${x.ref && byId(S.missions, x.ref) ? `<button class="btn gz-btn outline block" data-a="c_sheet" data-t="receipt" data-id="${x.ref}">${ic('receipt', 'sm')}Voir le reçu de la commande</button>` : ''}` : emptyState('wallet', 'Mouvement introuvable', 'Il n’existe plus dans votre portefeuille.');
  }
  if (t.type === 'zenhelp') h = `<h2 class="gz-h2">Votre argent est protégé</h2><p class="gz-sub">Vous payez chaque prestation directement, sans portefeuille à recharger.</p>${escrowBox(null)}<div class="gz-list">${[['wallet', 'Tous vos moyens de paiement', 'Orange Money, Moov Money, Wave ou carte bancaire, via LigdiCash, notre partenaire de paiement.'], ['shield', 'Conservé par GOZEN', 'L’argent ne va pas directement au pilote. GOZEN le garde pendant la mission.'], ['check', 'Mission accomplie', 'Le pilote est payé seulement à la livraison ou à l’arrivée.'], ['refresh', 'Sinon, remboursé', 'Si la mission n’est pas accomplie, l’argent retourne sur votre compte.']].map(([i, a, b]) => `<div class="gz-row top"><span class="gz-row-ic">${ic(i)}</span><span class="grow"><b>${a}</b><span>${b}</span></span></div>`).join('')}</div><p class="gz-fine">Maquette · données simulées. Aucun paiement réel.</p>`;
  if (t.type === 'paying') { const k = C().draft?.pay || 'orange'; h = `<div class="gz-paying"><div class="gz-radar sm" aria-hidden="true"><span></span><span></span><div class="gz-radar-core">${payLogo(k)}</div></div><h2 class="gz-h2 c">Validation du paiement</h2><p class="gz-fine c">Confirmez sur votre téléphone ${PAYMENTS[k].name}. Simulation : la validation arrive automatiquement.</p></div>`; }
  return sheetWrap(h, t.type === 'paying' ? '' : 'c_closeSheet');
}

/* ---------- actions ---------- */
Object.assign(A, {
  c_go: d => { C().screen = d.s; C().sheet = null; commit(); },
  altLogin: d => toast(d.app, `Connexion ${d.v} : prévue à la mise en production (simulée ici). Utilisez votre numéro.`),
  c_altLogin: d => toast('client', d.v === 'cgu' || d.v === 'privacy' ? 'Document disponible à la mise en production' : `Connexion ${d.v} : prévue à la mise en production (simulée ici)`),
  c_sendOtp: () => {
    const v = phone8(C().auth.phone);
    if (v.length !== 8) { C().auth.err = 'Le numéro doit contenir 8 chiffres, sans l’indicatif +223.'; return commit(); }
    C().auth.phone = v.replace(/(\d{2})(?=\d)/g, '$1 '); C().auth.err = ''; C().auth.otp = ''; C().screen = 'otp'; commit(); toast('client', 'SMS simulé envoyé : code 2580', 'info');
  },
  c_resend: () => toast('client', 'Nouveau code envoyé (simulé) : 2580', 'info'),
  c_verifyOtp: () => {
    const a = C().auth; if (C().screen !== 'otp') return; a.otp = digits4(a.otp);
    if (a.otp !== '2580') { a.tries = (a.tries || 0) + 1; a.err = `Code incorrect. ${Math.max(0, 3 - a.tries)} essai(s) restant(s) avant blocage temporaire.`; a.otp = ''; S.sec.failed.unshift({ ts: now(), app: 'GOZEN Client', who: '+223 ' + a.phone, reason: 'OTP incorrect' }); if (a.tries >= 3) a.tries = 0; return commit(); }
    a.err = ''; const v = phone8(a.phone); const c = S.clients.find(x => phone8(x.phone) === v);
    if (!c) { C().signup = { first: '', last: '' }; C().screen = 'signup'; return commit(); }
    if (c.status === 'suspended') { a.err = 'Ce compte est suspendu. Contactez le support GOZEN.'; return commit(); }
    clientLogin(c.id);
  },
  c_signup: () => {
    const s = C().signup; if (!s.first.trim() || !s.last.trim()) { s.err = 'Indiquez votre prénom et votre nom.'; return commit(); }
    const id = 'C-' + String(S.clients.length + 1).padStart(2, '0');
    S.clients.push({ id, name: s.first.trim() + ' ' + s.last.trim(), phone: '+223 ' + C().auth.phone, zone: 'aci', points: 200, status: 'active', joined: now(), orders: 0 });
    notify('client:' + id, 'Bienvenue sur GOZEN', 'Votre code BIENVENUE offre −30 % sur votre première commande. +200 points offerts.', 'ok');
    clientLogin(id, true);
  },
  c_logout: () => { C().screen = 'welcome'; C().authed = false; C().current = null; C().active = null; C().draft = null; C().auth = { phone: '', otp: '' }; commit(); },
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
  c_share: () => { const m = byId(S.missions, C().active); const url = 'https://suivi.gozen.ml/' + m.id + '-' + m.otp.slice(0, 2) + 'x'; try { navigator.clipboard?.writeText(url).catch(() => {}); } catch (e) { } toast('client', 'Lien de suivi copié (lien de démo) : ' + url, 'info'); },
  c_sheet: d => { C().sheet = { type: d.t, id: d.id }; commit(); },
  c_closeSheet: () => { C().sheet = null; commit(); },
  c_chat: d => { const m = byId(S.missions, C().active); const text = (d.text || C().chatText || '').trim(); if (!text) return; m.chat.push({ from: 'client', text, ts: now() }); C().chatText = ''; commit(); setTimeout(() => { if (m.auto && ACTIVE.includes(m.status)) { m.chat.push({ from: 'partner', text: 'Bien reçu, j’arrive.', ts: now() }); commit(); } }, 1800); },
  c_ticket: d => { const m = byId(S.missions, C().active); S.tickets.unshift({ id: seq('TK'), type: 'reclamation', from: 'client', who: client().name, missionId: m?.id || '—', subject: d.s, status: 'open', ts: now() }); C().supTab = 'claims'; notify('client:' + cid(), 'Réclamation enregistrée', `« ${d.s} » : un conseiller vous répond sous 30 minutes.`, 'info'); commit(); toast('client', 'Réclamation transmise au support GOZEN'); },
  c_rate: d => { C().rating = +d.v; commit(); },
  c_sendRating: d => { const m = byId(S.missions, d.id); const p = byId(S.partners, m.partnerId); m.rating = C().rating; m.rated = true; m.review = C().ratingText; p.rating = Math.round(((p.rating * p.reviews) + m.rating) / (p.reviews + 1) * 10) / 10; p.reviews++; commit(); toast('client', 'Merci pour votre avis'); },
  c_redeem: d => { const me = client(); me.points -= +d.c; S.settings.promos.push({ code: 'FID' + seq('').replace('-', ''), pct: .5, max: 1500, active: true, desc: d.l }); commit(); toast('client', 'Récompense activée : elle s’applique à votre prochaine commande'); },
  c_copyRef: () => { try { navigator.clipboard?.writeText(refCode()).catch(() => {}); } catch (e) { } toast('client', 'Code de parrainage copié'); },
  c_toast: d => toast('client', d.m, 'info'),
  c_dl: () => toast('client', 'PDF de démonstration généré', 'info'),
  c_trk: () => { C().trkOpen = !C().trkOpen; commit(); },
  c_wallet: d => { C().wback = d.from || 'home'; C().screen = 'wallet'; C().sheet = null; commit(); },
  c_topset: d => { C().topup = Object.assign({ zen: 100, pay: 'orange' }, C().topup, { [d.k]: d.k === 'zen' ? +d.v : d.v }); commit(); },
  c_topup: () => {
    const tp = Object.assign({ zen: 100, pay: 'orange' }, C().topup);
    requireBio('client', `Autoriser la recharge de ${tp.zen} Zen (${fcfa(tp.zen * ZEN_FCFA)}) par ${PAYMENTS[tp.pay].name}`, () => {
      const r = walletTopup(cid(), tp.zen, tp.pay); C().sheet = null; C().topup = null; commit();
      toast('client', r.err || `${tp.zen} Zen ajoutés à votre portefeuille (simulé)`, r.err ? 'bad' : 'ok');
    });
  },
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
  if (t.type === 'pphoto') h = `<h2 class="gz-h2">Ma photo</h2><div class="gz-pph">${cAvatar(me, p, 'lg')}</div><p class="gz-fine c">Choisissez une couleur pour vos initiales ou simulez l’ajout d’une photo.</p><div class="gz-sw" role="radiogroup" aria-label="Couleur">${PROF_COLORS.map(c => `<button role="radio" aria-checked="${p.color === c}" aria-label="Couleur ${c}" style="background:${c}" data-a="c_avatar" data-v="${c}">${p.color === c ? ic('check', 'sm') : ''}</button>`).join('')}</div><div class="gz-pbtns"><button class="btn gz-btn outline block" data-a="c_toast" data-m="Appareil photo simulé : aucune photo réelle n’est envoyée">${ic('camera', 'sm')}Prendre une photo</button><button class="btn gz-btn outline block" data-a="c_toast" data-m="Galerie simulée : aucune photo réelle n’est envoyée">${ic('upload', 'sm')}Choisir dans la galerie</button><button class="btn gz-btn red block" data-a="c_closeSheet">Terminer</button></div>${simNote()}`;
  if (t.type === 'pinfo') {
    const f = C().pf || {};
    h = `<h2 class="gz-h2">Informations personnelles</h2><div class="gz-pform">${cpfield('pf-f', 'Prénom', 'ui.client.pf.first', f.first, 'autocomplete="given-name"')}${cpfield('pf-l', 'Nom', 'ui.client.pf.last', f.last, 'autocomplete="family-name"')}
    <div class="field"><label for="pf-p">Téléphone (Mali, +223)</label><input id="pf-p" class="input num" type="tel" inputmode="tel" data-bind="ui.client.pf.phone" value="${esc(f.phone)}" maxlength="14" autocomplete="tel-national"></div>
    ${cpfield('pf-e', 'Email', 'ui.client.pf.email', f.email, 'type="email" inputmode="email" autocomplete="email"')}
    <div class="field"><label for="pf-d">Date de naissance (JJ/MM/AAAA)</label><input id="pf-d" class="input num" inputmode="numeric" placeholder="JJ/MM/AAAA" maxlength="10" data-mask="date" data-bind="ui.client.pf.dob" value="${esc(f.dob)}" autocomplete="bday"></div>
    <div class="field"><label id="pf-gl">Genre (facultatif)</label>${cpseg('gender', f.gender, [['', 'Non précisé'], ['f', 'Femme'], ['h', 'Homme']])}</div>
    <div class="field"><label id="pf-ll">Langue</label>${cpseg('lang', f.lang, Object.entries(PROF_LANGS))}</div></div>${fieldErr(f.err)}
    <button class="btn gz-btn red block" data-a="c_pSave">Enregistrer</button><button class="btn gz-btn outline block" style="margin-top:10px" data-a="c_closeSheet">Annuler</button>${simNote()}`;
  }
  if (t.type === 'pid') {
    const id = CIDST[p.idStatus];
    h = `<h2 class="gz-h2">Vérification d’identité</h2><div class="gz-card gz-idc"><span class="gz-row-ic ${id[1]}">${ic(p.idStatus === 'verified' ? 'shield' : 'idcard')}</span><div class="grow"><b>${p.idStatus === 'verified' ? 'Identité vérifiée' : p.idStatus === 'pending' ? 'Contrôle en cours' : 'Pas encore vérifiée'}</b><span class="small">${p.idStatus === 'none' ? 'Une pièce d’identité rassure les pilotes et débloque les paiements plus élevés.' : esc(p.idDoc) + ' · ' + dmy(p.idDate)}</span></div><span class="gz-tag ${id[1]}">${id[0]}</span></div>
    ${p.idStatus === 'none' ? `<h3 class="gz-h3 s">Choisir une pièce</h3><div class="gz-list">${['Carte d’identité nationale', 'Passeport', 'Carte consulaire'].map(d => `<button class="gz-row" data-a="c_idSend" data-d="${d}"><span class="gz-row-ic">${ic('upload')}</span><span class="grow"><b>${d}</b><span>Envoyer une photo (simulé)</span></span>${ic('chev', 'sm')}</button>`).join('')}</div>` : ''}<p class="gz-fine">Aucune pièce réelle n’est envoyée dans cette maquette.</p>${simNote()}`;
  }
  if (t.type === 'pemerg') {
    const e = C().em || {};
    h = `<h2 class="gz-h2">Contacts d’urgence</h2><p class="gz-fine">Ils reçoivent votre trajet en direct si vous touchez le bouton d’alerte pendant une course (simulé).</p><div class="gz-list">${p.emerg.map(x => `<div class="gz-row"><span class="gz-row-ic">${ic('user')}</span><span class="grow"><b>${esc(x.name)}</b><span class="num">${esc(x.rel)} · ${esc(x.phone)}</span></span><button class="gz-icbtn" data-a="c_emDel" data-id="${x.id}" aria-label="Retirer ${esc(x.name)}">${ic('x', 'sm')}</button></div>`).join('') || emptyState('users', 'Aucun contact', 'Ajoutez une personne de confiance, jusqu’à 3.')}</div>
    ${p.emerg.length < 3 ? `<h3 class="gz-h3 s">Ajouter un contact</h3><div class="gz-pform">${cpfield('em-n', 'Nom', 'ui.client.em.name', e.name || '')}<div class="field"><label for="em-p">Téléphone (8 chiffres)</label><input id="em-p" class="input num" type="tel" inputmode="tel" data-bind="ui.client.em.phone" value="${esc(e.phone || '')}" maxlength="14"></div>${cpfield('em-r', 'Lien (ex. Mère, Ami)', 'ui.client.em.rel', e.rel || '')}</div>${fieldErr(e.err)}<button class="btn gz-btn red block" data-a="c_emAdd">${ic('plus', 'sm')}Ajouter</button>` : ''}${simNote()}`;
  }
  if (t.type === 'psec') h = `<h2 class="gz-h2">Sécurité</h2><div class="gz-list">${cpsw('shield', 'Face ID et empreinte', 'Connexion et paiements confirmés (simulé)', p.bio, 'data-a="c_ptog" data-k="bio"')}${cprow('lock', 'Code PIN', p.pin ? 'Actif · 4 chiffres' : 'Non défini', 'c_pinOpen', '', `<span class="gz-tag ${p.pin ? 'ok' : ''}">${p.pin ? 'Actif' : 'À définir'}</span>`)}${cprow('phone', 'Appareils connectés', p.devices.length + ' appareil(s)', 'c_sheet', 'data-t="pdev"')}${cprow('clock', 'Historique de connexion', 'Les 4 dernières connexions', 'c_sheet', 'data-t="plog"')}</div><p class="gz-fine">Double authentification : code SMS à chaque nouvel appareil. Compte isolé : vos commandes ne sont visibles que par vous.</p>${simNote()}`;
  if (t.type === 'pdev') h = `${cpback('psec')}<h2 class="gz-h2">Appareils connectés</h2><div class="gz-list">${p.devices.map(x => `<div class="gz-row"><span class="gz-row-ic ${x.here ? 'ok' : ''}">${ic(x.kind === 'Ordinateur' ? 'grid' : 'phone')}</span><span class="grow"><b>${esc(x.name)}</b><span>${x.here ? 'Appareil actuel · ' : ''}${esc(x.place)} · ${when(x.ts)}</span></span>${x.here ? '<span class="gz-tag ok">Actif</span>' : `<button class="btn gz-btn outline xs" data-a="c_devOut" data-id="${x.id}" aria-label="Déconnecter ${esc(x.name)}">Déconnecter</button>`}</div>`).join('')}</div>${p.devices.length > 1 ? `<button class="btn gz-btn outline block" data-a="c_devAll">Déconnecter tous les autres</button>` : ''}${simNote()}`;
  if (t.type === 'plog') h = `${cpback('psec')}<h2 class="gz-h2">Historique de connexion</h2><div class="gz-list">${p.logins.map(x => `<div class="gz-row"><span class="gz-row-ic ${x.ok ? 'ok' : ''}">${ic(x.ok ? 'check' : 'alert')}</span><span class="grow"><b>${x.ok ? 'Connexion réussie' : 'Tentative bloquée'}</b><span>${x.how} · ${x.place} · ${when(x.ts)}</span></span></div>`).join('')}</div><p class="gz-fine">Une tentative inconnue ? Changez votre PIN et déconnectez vos appareils.</p>${simNote()}`;
  if (t.type === 'ppin') { const n = C().pn || {}; h = `${cpback('psec')}<h2 class="gz-h2">${p.pin ? 'Changer mon code PIN' : 'Définir un code PIN'}</h2><p class="gz-fine">4 chiffres, demandés avant un paiement si la biométrie échoue.</p><div class="gz-pform"><div class="field"><label for="pn-a">Nouveau code</label><input id="pn-a" class="input num" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" data-bind="ui.client.pn.a" value="${esc(n.a || '')}"></div><div class="field"><label for="pn-b">Confirmer le code</label><input id="pn-b" class="input num" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" data-bind="ui.client.pn.b" value="${esc(n.b || '')}"></div></div>${fieldErr(n.err)}<button class="btn gz-btn red block" data-a="c_pinSave">Enregistrer le code</button>${p.pin ? `<button class="btn gz-btn outline block" style="margin-top:10px" data-a="c_pinOff">Retirer le code</button>` : ''}${simNote()}`; }
  if (t.type === 'privacy') h = `<h2 class="gz-h2">Confidentialité et données</h2><div class="gz-list">${cpsw('pin', 'Partage de position', 'Seulement pendant une commande', p.loc, 'data-a="c_ptog" data-k="loc"')}</div><p class="gz-fine">Historique GPS conservé ${S.settings.gpsRetention} jours, puis supprimé.</p><h3 class="gz-h3 s">Consentements marketing</h3><div class="gz-list">${[['sms', 'Offres par SMS', 'Promotions et codes'], ['email', 'Offres par email', 'Nouveautés GOZEN'], ['partners', 'Offres de pilotes', 'Commerces de Bamako']].map(([k, l, d]) => cpsw('bell', l, d, p.consent[k], `data-a="c_ptog" data-sub="${k}" data-k="c"`)).join('')}</div><h3 class="gz-h3 s">Mes données</h3><div class="gz-list">${cprow('upload', 'Télécharger mes données', p.exportAt ? 'Demandé ' + when(p.exportAt) + ' · archive simulée prête' : 'Profil, commandes, paiements (simulé)', 'c_dataDl')}${cprow('x', 'Supprimer mon compte', p.delAt ? 'Suppression prévue, annulable' : 'Efface vos données sous 30 jours', 'c_sheet', 'data-t="pdel"', '', 'bad')}</div>${simNote()}`;
  if (t.type === 'pdel') { const d = C().dl || {}; h = `${cpback('privacy')}<h2 class="gz-h2">Supprimer mon compte ?</h2><div class="gz-pwarn">${ic('alert', 'sm')}<span>Vos commandes, votre solde Zen (${fmt(walletBalance(cid()))} Zen) et vos points seront perdus après 30 jours. Vous pouvez annuler avant.</span></div><div class="gz-pform"><div class="field"><label for="dl-w">Tapez SUPPRIMER pour confirmer</label><input id="dl-w" class="input" autocapitalize="characters" data-bind="ui.client.dl.word" value="${esc(d.word || '')}"></div></div>${fieldErr(d.err)}<button class="btn gz-btn red block" data-a="c_delDo">Supprimer mon compte</button><button class="btn gz-btn outline block" style="margin-top:10px" data-a="c_closeSheet">Garder mon compte</button>${simNote()}`; }
  if (t.type === 'pref') h = `<h2 class="gz-h2">Parrainage</h2><p class="gz-fine">Offrez 1 000 FCFA à un proche. Vous recevez 200 points dès sa première commande terminée.</p><div class="gz-card gz-refc"><span class="small">Votre code</span><code class="gz-ref">${refCode()}</code><div class="gz-inline"><button class="btn gz-btn dark sm grow" data-a="c_copyRef">Copier</button><button class="btn gz-btn outline sm grow" data-a="c_share2">${ic('share', 'sm')}Partager</button></div></div><div class="gz-pstats"><div><b class="num">${p.refs || 2}</b><span>Amis invités</span></div><div><b class="num">${(p.refs || 2) * 200}</b><span>Points gagnés</span></div><div><b class="num">${fmt((p.refs || 2) * 1000)}</b><span>FCFA offerts</span></div></div>${simNote()}`;
  if (t.type === 'pbiz') { const b = C().bz || p.biz; h = `<h2 class="gz-h2">Compte entreprise</h2><p class="gz-fine">Facultatif. Pour recevoir des factures au nom de votre société et suivre les livraisons de votre équipe.</p><div class="gz-list">${cpsw('building', 'Activer le compte pro', 'Factures regroupées chaque mois', !!b.on, 'data-a="c_bizTog"')}</div>${b.on ? `<div class="gz-pform">${cpfield('bz-n', 'Nom de l’entreprise', 'ui.client.bz.name', b.name || '')}${cpfield('bz-i', 'NIF (facultatif)', 'ui.client.bz.nif', b.nif || '')}</div>` : ''}${fieldErr(b.err)}<button class="btn gz-btn red block" data-a="c_bizSave">Enregistrer</button>${simNote()}`; }
  if (t.type === 'pstats') {
    const s = profStats(); const mx = Math.max(...s.months.map(x => x.v), 1);
    h = `<h2 class="gz-h2">Mes statistiques</h2><div class="gz-pstats"><div><b class="num">${fmt(s.km)}</b><span>km parcourus</span></div><div><b class="num">${s.parcels}</b><span>colis envoyés</span></div><div><b class="num">${s.n}</b><span>commandes</span></div></div><h3 class="gz-h3 s">Dépenses par mois</h3><div class="gz-bars" role="img" aria-label="Dépenses des 6 derniers mois : ${s.months.map(x => x.l + ' ' + fmt(x.v) + ' FCFA').join(', ')}">${s.months.map((x, i) => `<div class="gz-bar-c"><span class="num">${x.v >= 1000 ? Math.round(x.v / 1000) + ' k' : x.v}</span><i style="height:${Math.max(6, Math.round(x.v / mx * 100))}%" class="${i === 5 ? 'cur' : ''}"></i><em>${x.l}</em></div>`).join('')}</div><p class="gz-fine">Économies estimées : ${fcfa(s.saved)} grâce aux codes et à la fidélité.</p>${simNote()}`;
  }
  if (t.type === 'plegal') h = `<h2 class="gz-h2">Mentions légales</h2><div class="gz-list">${[['doc', 'Conditions d’utilisation', 'conditions'], ['shield', 'Politique de confidentialité', 'confidentialite'], ['x', 'Supprimer mon compte', 'suppression-compte']].map(([i, l, f]) => `<a class="gz-row" href="/legal/${f}.html" target="_blank" rel="noopener"><span class="gz-row-ic">${ic(i)}</span><span class="grow"><b>${l}</b></span>${ic('chev', 'sm')}</a>`).join('')}</div><div class="gz-card"><div class="kv"><span>Version</span><b class="num">2.0.0 (maquette)</b></div><div class="kv"><span>Éditeur</span><b>GOZEN, Bamako (fictif)</b></div></div><p class="gz-fine">Ces textes sont fictifs et ne constituent pas un engagement.</p>${simNote()}`;
  return h ? sheetWrap(h, 'c_closeSheet') : '';
}
Object.assign(A, {
  c_pOpen: () => { const p = profOf(); C().pf = { first: p.first, last: p.last, phone: client().phone.replace('+223', '').trim(), email: p.email, dob: p.dob, gender: p.gender, lang: p.lang, err: '' }; A.c_sheet({ t: 'pinfo' }); },
  c_pfset: d => { C().pf[d.k] = d.v; commit(); },
  c_pSave: () => { const r = profileSave(C().pf); if (r.err) { C().pf.err = r.err; return commit(); } C().sheet = null; commit(); toast('client', 'Informations enregistrées'); },
  c_avatar: d => { profileAvatar(d.v); commit(); },
  c_idSend: d => { const r = idVerifySubmit(d.d); commit(); toast('client', r.err || 'Pièce envoyée (simulé) : contrôle sous 24 h', r.err ? 'bad' : 'ok'); },
  c_emAdd: () => { const r = emergencySave(C().em || {}); if (r.err) { C().em = Object.assign(C().em || {}, { err: r.err }); return commit(); } C().em = {}; commit(); toast('client', 'Contact d’urgence ajouté'); },
  c_emDel: d => { emergencyRemove(d.id); commit(); toast('client', 'Contact retiré', 'info'); },
  c_ptog: d => { profToggle(d.k === 'c' ? null : d.k, d.sub); commit(); },
  c_devOut: d => { const r = deviceSignOut(d.id); commit(); toast('client', r.err || 'Appareil déconnecté', r.err ? 'bad' : 'ok'); },
  c_devAll: () => { const n = devicesSignOutAll(); commit(); toast('client', n + ' appareil(s) déconnecté(s)'); },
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
