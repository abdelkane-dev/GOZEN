/* GOZEN : règles de conception reprises de SELLTIK et adaptées à GOZEN.
   1. Thème Clair / Sombre / Auto (suit le téléphone), clair par défaut.
   2. Sons et vibrations : retour discret après une action, réglable (sons coupés par défaut).
   3. Décor de fête : déplacé dans js/fest.js (réglé par l'admin seulement, appliqué à toutes les apps).
   4. Raccourcis clavier sur PC pour GOZEN Agent et Admin (« ? » affiche l'aide). */
'use strict';

/* ---------- 1. thème ---------- */
const THEME_MQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const themePrefOf = app => S.ui[app].themePref || (S.ui[app].theme === 'dark' ? 'dark' : 'light');
function themeApply(app) {
  const u = S.ui[app]; const pref = themePrefOf(app);
  u.theme = pref === 'auto' ? (THEME_MQ && THEME_MQ.matches ? 'dark' : 'light') : pref;
}
function themeSyncAll() { for (const a of ['client', 'partner', 'control']) if (S.ui[a].themePref === 'auto') themeApply(a); }
if (THEME_MQ && THEME_MQ.addEventListener) THEME_MQ.addEventListener('change', () => { themeSyncAll(); commit(); });
function themeSeg(app) {
  const pref = themePrefOf(app);
  return `<div class="gz-row gz-theme-row"><span class="gz-row-ic">${ic('eye')}</span><span class="grow"><b>Apparence</b><span>${pref === 'auto' ? 'Suit le réglage du téléphone' : pref === 'dark' ? 'Fond foncé, plus doux la nuit' : 'Clair, par défaut'}</span></span>
  <span class="gz-seg3" role="radiogroup" aria-label="Apparence">${[['light', 'Clair'], ['dark', 'Sombre'], ['auto', 'Auto']].map(([k, l]) => `<button role="radio" aria-checked="${pref === k}" data-a="themeSet" data-app="${app}" data-v="${k}">${l}</button>`).join('')}</span></div>`;
}

/* ---------- 2. sons et vibrations ---------- */
const fxOf = app => { const u = S.ui[app]; if (!u.fx) u.fx = { sound: false, vibe: true }; return u.fx; };
let FX_CTX = null;
function fxBeep(ok) {
  try {
    FX_CTX = FX_CTX || new (window.AudioContext || window.webkitAudioContext)();
    const o = FX_CTX.createOscillator(), g = FX_CTX.createGain(), t = FX_CTX.currentTime;
    o.type = 'sine'; o.frequency.setValueAtTime(ok ? 880 : 300, t); if (ok) o.frequency.setValueAtTime(1175, t + .08);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.06, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
    o.connect(g).connect(FX_CTX.destination); o.start(t); o.stop(t + .24);
  } catch (_) {}
}
function fxFeedback(app, kind) {
  if (!S.ui[app]) return; const fx = fxOf(app); const ok = kind !== 'bad';
  if (fx.vibe && navigator.vibrate) { try { navigator.vibrate(ok ? 12 : [30, 40, 30]); } catch (_) {} }
  if (fx.sound) fxBeep(ok);
}
const TOAST_BASE = toast;
toast = function (app, msg, kind = 'ok') { const r = TOAST_BASE(app, msg, kind); fxFeedback(app, kind); return r; };
function fxRows(app) {
  const fx = fxOf(app); const sw = (k, l, s) => `<button class="gz-row" role="switch" aria-checked="${fx[k]}" data-a="fxSet" data-app="${app}" data-k="${k}"><span class="gz-row-ic">${ic(k === 'sound' ? 'bell' : 'phone')}</span><span class="grow"><b>${l}</b><span>${s}</span></span><span class="toggle" aria-hidden="true" aria-checked="${fx[k]}"></span></button>`;
  return sw('sound', 'Sons', 'Petit son après un paiement ou une validation') + sw('vibe', 'Vibrations', 'Légère vibration à chaque confirmation');
}

/* ---------- 3. décor de fête : voir js/fest.js et css/fest.css ---------- */

/* ---------- 4. raccourcis clavier PC (Agent et Admin) ---------- */
const KEYS_HELP = [['?', 'Afficher cette aide'], ['/', 'Aller au champ de recherche de la page'], ['G puis A', 'Accueil'], ['G puis F', 'Fiche client et pilote'], ['G puis L', 'Litiges'], ['G puis R', 'Réclamations'], ['G puis P', 'Portefeuille ou trésorerie'], ['T', 'Thème clair ou sombre'], ['Échap', 'Fermer la fenêtre']];
const CTL_DRAWER_BASE = ctlDrawer;
ctlDrawer = function (t) {
  if (t.type !== 'keys') return CTL_DRAWER_BASE(t);
  return `<div class="drawer-back cx-modal-back" data-a="k_close"><div class="cx-modal" role="dialog" aria-modal="true" aria-labelledby="kh-t" data-a="noop"><h2 class="h2" id="kh-t">Raccourcis clavier</h2><dl class="cx-keys">${KEYS_HELP.map(([k, l]) => `<div><dt>${k.split(' puis ').map(x => `<kbd>${x}</kbd>`).join(' puis ')}</dt><dd>${l}</dd></div>`).join('')}</dl><div class="cx-actions end"><button class="btn dark sm" data-a="k_close">Fermer</button></div></div></div>`;
};
let KEY_G = 0;
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = S.ui.control; if (!k || !k.authed || k.locked) return;
  if (!document.querySelector('.cx:not(.cx-auth)')) return;
  if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
  const admin = k.role === 'admin';
  const go = p => { if (A.k_page) A.k_page({ p }); };
  if (KEY_G && Date.now() - KEY_G < 1200) {
    KEY_G = 0; const m = { a: admin ? 'd_home' : 'a_home', f: admin ? 'd_fiche' : 'a_fiche', l: admin ? 'd_disputes' : 'a_disputes', r: admin ? 'd_tickets' : 'a_desk', p: admin ? 'd_treasury' : 'a_wallet' }[e.key.toLowerCase()];
    if (m && PAGES[m]) { e.preventDefault(); go(m); } return;
  }
  if (e.key === '?') { e.preventDefault(); k.sheet = { type: 'keys' }; commit(); return; }
  if (e.key === 'g' || e.key === 'G') { KEY_G = Date.now(); return; }
  if (e.key === 't' || e.key === 'T') { e.preventDefault(); A.k_theme(); return; }
  if (e.key === '/') { const s = document.querySelector('.cx-main input[type=search], .cx-main input[placeholder*="echerch"]'); if (s) { e.preventDefault(); s.focus(); } }
});

/* ---------- actions ---------- */
Object.assign(A, {
  themeSet: d => { S.ui[d.app].themePref = d.v; themeApply(d.app); commit(); },
  fxSet: d => { const fx = fxOf(d.app); fx[d.k] = !fx[d.k]; commit(); if (fx[d.k]) fxFeedback(d.app, 'ok'); },
  k_keys: () => { K().sheet = { type: 'keys' }; commit(); }
});
/* le bouton thème de la barre du haut (Agent, Admin) passe par la préférence */
A.k_theme = () => { const t = K().theme === 'dark' ? 'light' : 'dark'; K().themePref = t; K().theme = t; commit(); };
