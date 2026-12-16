/* GOZEN : règles de conception reprises de SELLTIK et adaptées à GOZEN.
   1. Thème Clair / Sombre / Auto (suit le téléphone), clair par défaut.
   2. Sons et vibrations : retour discret après une action, réglable (sons coupés par défaut).
   3. Décor de fête : réglé par l'admin seulement, appliqué à toutes les apps, jamais gênant, sans animation.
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

/* ---------- 3. décor de fête (réglé par l'admin, pour tous) ---------- */
const FESTS = {
  noel: { l: 'Noël', msg: 'Joyeux Noël de la part de toute l’équipe GOZEN', from: '12-15', to: '12-26', c: ['#B3123A', '#1F7A4D', '#D9A441'] },
  nouvelan: { l: 'Nouvel An', msg: 'Bonne année 2027 ! Merci de rouler avec GOZEN', from: '12-27', to: '01-03', c: ['#941F32', '#D9A441', '#202A39'] },
  korite: { l: 'Korité', msg: 'Bonne fête de Korité à vous et à vos proches', from: '03-09', to: '03-12', c: ['#1F7A4D', '#D9A441', '#941F32'] },
  tabaski: { l: 'Tabaski', msg: 'Bonne fête de Tabaski, Barka Da Salla', from: '05-15', to: '05-19', c: ['#1F7A4D', '#D9A441', '#941F32'] },
  maouloud: { l: 'Maouloud', msg: 'Bonne fête de Maouloud', from: '08-14', to: '08-16', c: ['#1F7A4D', '#D9A441', '#941F32'] },
  independance: { l: 'Fête de l’Indépendance', msg: 'Bonne fête de l’Indépendance du Mali, 22 septembre', from: '09-20', to: '09-23', c: ['#14B53A', '#FCD116', '#CE1126'] }
};
const festCfg = () => S.fest || (S.fest = { mode: 'auto', level: 'normal', hidden: false });
function festInRange(md, f) { return f.from <= f.to ? md >= f.from && md <= f.to : md >= f.from || md <= f.to; }
function festActive() {
  const c = festCfg(); if (c.mode === 'off') return null;
  if (c.mode !== 'auto') return FESTS[c.mode] ? c.mode : null;
  const d = new Date(); const md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return Object.keys(FESTS).find(k => festInRange(md, FESTS[k])) || null;
}
const FEST_ICON = { noel: '<path d="M12 2v20M4.5 6.5l15 11M19.5 6.5l-15 11"/><path d="M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5"/>', nouvelan: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>', independance: '<path d="M5 21V4M5 4h13l-2.5 4L18 12H5"/>' };
const festIco = k => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${FEST_ICON[k] || '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'}</svg>`;
function festCard(app) {
  const k = festActive(); const c = festCfg(); if (!k || c.level === 'discret' || S.ui[app].festHidden) return '';
  const f = FESTS[k];
  return `<section class="gz-festcard" data-fest="${k}" aria-label="${esc(f.l)}"><span class="gz-festcard-ic">${festIco(k)}</span><div class="grow"><b>${esc(f.l)}</b><span>${esc(f.msg)}</span></div><button class="gz-festcard-x" data-a="festHide" data-app="${app}" aria-label="Masquer le message de fête">${ic('x', 'sm')}</button></section>`;
}
/* le décor est porté par <html data-fest>, hors des zones rendues par morphdom */
function festPaint() {
  const k = festActive(); const r = document.documentElement;
  if (k) { const f = FESTS[k]; r.dataset.fest = k; r.style.setProperty('--fest-1', f.c[0]); r.style.setProperty('--fest-2', f.c[1]); r.style.setProperty('--fest-3', f.c[2]); }
  else { delete r.dataset.fest; }
}
const FR_AFTER = window.afterRender;
window.afterRender = function () { if (FR_AFTER) FR_AFTER.apply(this, arguments); festPaint(); };

/* page admin : Réglages > Décor de fête */
PAGES.d_fest = () => {
  const c = festCfg(); const k = festActive();
  const opt = (v, l) => `<button class="seg-b" aria-pressed="${c.mode === v}" data-a="k_fest" data-v="${v}">${l}</button>`;
  return head('Décor de fête', 'Réglé ici seulement. S’applique à GOZEN Client, Pilote, Agent et Admin.') +
    panel('Mode', `<div class="seg">${opt('auto', 'Automatique (calendrier)')}${opt('off', 'Désactivé')}${Object.keys(FESTS).map(x => opt(x, 'Forcer : ' + FESTS[x].l)).join('')}</div>
    <p class="small muted" style="margin-top:10px">${k ? `Décor actif : <b>${esc(FESTS[k].l)}</b>.` : 'Aucun décor actif aujourd’hui.'}</p>`) +
    panel('Intensité', `<div class="seg"><button class="seg-b" aria-pressed="${c.level === 'discret'}" data-a="k_festLvl" data-v="discret">Discret : liseré seulement</button><button class="seg-b" aria-pressed="${c.level !== 'discret'}" data-a="k_festLvl" data-v="normal">Normal : liseré et carte de vœux</button></div>`) +
    panel('Calendrier', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Fête</th><th>Du</th><th>Au</th><th>Message</th></tr></thead><tbody>${Object.values(FESTS).map(f => `<tr><td><b>${esc(f.l)}</b></td><td class="num">${f.from.split('-').reverse().join('/')}</td><td class="num">${f.to.split('-').reverse().join('/')}</td><td class="small">${esc(f.msg)}</td></tr>`).join('')}</tbody></table></div>
    <p class="small muted" style="margin-top:10px">Règles : jamais devant le contenu, aucune animation, rien pendant une course ou un paiement. Les dates religieuses sont approximatives et seront confirmées chaque année.</p>`, { flush: false });
};
(function festNav() {
  const g = ADMIN_GROUPS.find(x => x[0] === 'Pilotage') || ADMIN_GROUPS[ADMIN_GROUPS.length - 1];
  g[1].push(['d_fest', 'star', 'Décor de fête']); ADMIN_NAV.push(['d_fest', 'star', 'Décor de fête']);
})();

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
  festHide: d => { S.ui[d.app].festHidden = true; commit(); },
  k_fest: d => { if (K().role !== 'admin') return; festCfg().mode = d.v; audit('Décor de fête : ' + (d.v === 'auto' ? 'automatique' : d.v === 'off' ? 'désactivé' : FESTS[d.v].l), 'Toutes les apps'); commit(); toast('control', 'Décor de fête appliqué à toutes les apps'); },
  k_festLvl: d => { if (K().role !== 'admin') return; festCfg().level = d.v; audit('Intensité du décor : ' + d.v, 'Toutes les apps'); commit(); },
  k_keys: () => { K().sheet = { type: 'keys' }; commit(); }
});
/* le bouton thème de la barre du haut (Agent, Admin) passe par la préférence */
A.k_theme = () => { const t = K().theme === 'dark' ? 'light' : 'dark'; K().themePref = t; K().theme = t; commit(); };
