/* GOZEN maquette — orchestration : studio de présentation (ordinateur), plein écran (téléphone),
   rendu par morph DOM (les animations ne redémarrent pas, le clavier mobile reste ouvert). */
'use strict';

const VIEWS = [['duo', 'Client + Pilote'], ['client', 'GOZEN Client'], ['partner', 'GOZEN Pilote'], ['control', 'GOZEN Agent']];  /* Admin : jamais dans le lanceur, seulement par ?app=admin (application interne) */
const APPS = {
  client: ['GOZEN Client', 'Commander une course, une livraison ou des achats, et suivre le pilote en direct.'],
  partner: ['GOZEN Pilote', 'L’application des pilotes : missions, Zen et revenus.'],
  control: ['GOZEN Agent', 'L’application des agents GOZEN : guichet, caisse, dossiers et service client.'],
};
const GUIDES = {
  client: ['GOZEN Client', 'L’application des particuliers et des entreprises qui commandent un trajet, une livraison ou des courses.', [
    ['Créer un compte', 'Langue, numéro, code SMS 2580, profil, autorisations, conditions, code PIN et Face ID.'],
    ['Commander', 'Service, trajet, prix fixe, paiement LigdiCash : l’argent reste protégé jusqu’à l’arrivée.'],
    ['Suivre en direct', 'Carte, temps d’arrivée, fiche du pilote, messages, partage du suivi.'],
    ['Confirmer la réception', 'Code de réception, photo et signature, puis note du pilote.']]],
  partner: ['GOZEN Pilote', 'L’application de terrain des Pilotes GOZEN : missions, Zen, revenus.', [
    ['Se connecter', '76 45 12 08 (Moussa), code 2580, puis Face ID.'],
    ['Recharger ses Zen', 'Orange Money, Moov Money, Wave ou au guichet d’une agence.'],
    ['Accepter une mission', 'Le solde est vérifié, les Zen sont réservés, la mission est verrouillée.'],
    ['Exécuter', 'Navigation, photo de collecte, code du destinataire, signature.']]],
};
const REDUCED = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MQ_PHONE = window.matchMedia('(max-width: 759px), (pointer: coarse)');
const isPhone = () => MQ_PHONE.matches;
let FS_APP = null;            // application ouverte en plein écran (téléphone)
const SPLASH = {};            // fin de l'écran de démarrage, par application (non persisté)

function urlApp() { let a = new URLSearchParams(location.search).get('app'); if (a === 'agent') a = 'control'; return ['client', 'partner', 'control', 'admin'].includes(a) ? a : null; }
/* Deux applications distinctes sur le même moteur : GOZEN Agent (publique, stores) et GOZEN Admin (interne, appareils enrôlés).
   Changer d'application ferme la session si le rôle ne correspond pas. */
function setPortal(p) {
  const k = S.ui.control; if (k.portal === p) return;
  /* chaque application garde sa propre session : passer d'Agent à Admin (ou l'inverse) ne déconnecte plus l'autre */
  const KEEP = ['authed', 'locked', 'role', 'agency', 'email', 'page', 'shift', 'sel', 'draft', 'f'];
  k.sessions = k.sessions || {};
  if (k.portal) k.sessions[k.portal] = Object.fromEntries(KEEP.map(x => [x, k[x]]));
  k.portal = p; k.login = { email: '', pass: '', totp: '', step: 1 }; k.sheet = null; k.bell = false;
  const saved = k.sessions[p];
  if (saved && saved.authed && (p === 'admin') === (saved.role === 'admin')) Object.assign(k, saved);
  else if (k.authed && (p === 'admin') !== (k.role === 'admin')) Object.assign(k, { authed: false, locked: false });
}
function startSplash(app) {
  if (app === 'control' || app === 'admin') return;
  const ms = REDUCED() ? 500 : 2100; SPLASH[app] = Date.now() + ms;
  setTimeout(() => { SPLASH[app] = 0; renderApps(); }, ms + 20);
}
const splashOn = app => SPLASH[app] && Date.now() < SPLASH[app];

/* ---------- mise en page : studio (ordinateur) ou plein écran (téléphone) ---------- */
function renderStage() {
  const stage = $('#stage'); const phone = isPhone();
  document.body.classList.toggle('mode-phone', phone);
  document.body.classList.toggle('mode-desk', !phone);
  if (!S.ui.os) S.ui.os = /Android/i.test(navigator.userAgent) ? 'android' : 'ios';
  if (phone) return renderPhone(stage);
  const v = S.ui.view; const os = S.ui.os;
  $('#studio-brand').innerHTML = `<img src="assets/logo-white.svg" alt="GOZEN" width="132" height="29"><span class="studio-sep"></span><small>Maquette interactive</small>`;
  $('#studio-tabs').innerHTML = VIEWS.map(([k, l]) => `<button data-a="view" data-v="${k}" aria-pressed="${v === k}"${k === 'admin' ? ' class="studio-internal" title="Application interne : non publiée, installée par GOZEN sur les appareils de la direction"' : ''}>${k === 'admin' ? ic('lock', 'sm') : ''}${l}</button>`).join('');
  let osw = $('#os-switch');
  if (!osw) { osw = document.createElement('div'); osw.id = 'os-switch'; osw.className = 'os-switch'; osw.setAttribute('role', 'group'); osw.setAttribute('aria-label', 'Habillage du téléphone'); const tools = $('.studio-tools'); tools.insertBefore(osw, tools.querySelector('[data-a="resetDemo"]')); }
  const ctl = v === 'control' || v === 'admin'; if (ctl) setPortal(v === 'admin' ? 'admin' : 'agent');
  osw.hidden = ctl;
  osw.innerHTML = [['ios', 'iPhone'], ['android', 'Android']].map(([k, l]) => `<button data-a="os" data-v="${k}" aria-pressed="${os === k}">${l}</button>`).join('');
  stage.className = 'stage' + (ctl ? ' control-mode' : '') + (v === 'duo' ? ' duo' : '');
  const device = (app, label) => `<div class="device" data-app="${app}"><div class="device-label">${label}</div><div class="phone os-${os}"><div class="screen"><div class="app-root" id="root-${app}"></div><div class="toast-wrap" data-toasts="${app}" aria-live="polite"></div></div></div></div>`;
  const steps = list => `<ol class="g-steps">${list.map(([t, d]) => `<li class="g-step"><span class="g-no"></span><div><b>${t}</b><span>${d}</span></div></li>`).join('')}</ol>`;
  if (v === 'duo') stage.innerHTML = device('client', 'GOZEN Client') + `<aside class="guide"><h1>Une commande, deux applications.</h1><p>Commandez à gauche, acceptez à droite : la carte, le temps d’arrivée et les Zen se mettent à jour des deux côtés.</p>${steps([['Commandez', 'Dans GOZEN Client : service, trajet, paiement.'], ['Acceptez', 'Dans GOZEN Pilote : la mission arrive, les Zen sont réservés.'], ['Suivez', 'Carte, temps d’arrivée et preuve de livraison côté client.']])}<div class="note">Paiements, SMS, biométrie et GPS sont simulés dans le navigateur. Données fictives.</div><button class="btn light sm" data-a="view" data-v="control">Ouvrir le centre de contrôle</button></aside>` + device('partner', 'GOZEN Pilote');
  else if (ctl) stage.innerHTML = `<div id="root-control"></div><div class="toast-wrap" data-toasts="control" aria-live="polite"></div>`;
  else { const g = GUIDES[v]; stage.innerHTML = `<aside class="guide"><h1>${g[0]}</h1><p>${g[1]}</p>${steps(g[2])}${storeCTA(v)}<div class="note">Données de démonstration. Paiements, SMS, biométrie et GPS simulés.</div></aside>` + device(v, g[0]); }
  renderApps();
}

/* Mention légale commune : GOZEN est propriétaire, Aken conçoit et développe. dark = fond sombre. */
function akenCredit(dark) {
  return `<div class="aken-credit${dark ? ' dark' : ''}"><span>© 2026 GOZEN · propriété de GOZEN</span><span class="aken-by">Conçu et développé par <b class="aken-name">Aken</b></span></div>`;
}

function renderPhone(stage) {
  FS_APP = urlApp();
  const qo = new URLSearchParams(location.search).get('os');
  if (qo === 'ios' || qo === 'android') S.ui.os = qo;
  const os = S.ui.os;
  stage.className = 'stage fs-stage';
  if (!FS_APP) {
    stage.innerHTML = `<div class="launch">
      <div class="launch-top"><img class="launch-logo" src="assets/logo.svg" alt="GOZEN" width="190" height="42"><p>Commandez. Déplacez-vous. Livrez.</p></div>
      <div class="launch-list">${Object.entries(APPS).map(([k, [n, d]]) => `<a class="launch-app" href="?app=${k}" data-a="fsOpen" data-v="${k}"><span class="launch-ic ${k}"><img src="assets/logo-mark${k === 'partner' ? '' : '-white'}.svg" alt="" width="34" height="26"></span><span class="grow"><b>${n}</b><span>${d}</span></span>${ic('chev')}</a>`).join('')}</div>
      <div class="launch-os" role="group" aria-label="Version de l’application"><span>Version</span>${[['ios', 'iPhone'], ['android', 'Android']].map(([k, l]) => `<button data-a="os" data-v="${k}" aria-pressed="${os === k}">${l}</button>`).join('')}</div>
      <div class="launch-foot"><span class="demo-flag">Maquette · données simulées</span><button class="launch-reset" data-a="resetDemo">Réinitialiser la démo</button></div>${akenCredit()}</div>`;
    return;
  }
  if (FS_APP === 'control' || FS_APP === 'admin') setPortal(FS_APP === 'admin' ? 'admin' : 'agent');
  if (FS_APP === 'control' || FS_APP === 'admin') stage.innerHTML = `<div class="fs-control"><div id="root-control"></div><div class="toast-wrap" data-toasts="control" aria-live="polite"></div></div>`;
  else stage.innerHTML = `<div class="device fs" data-app="${FS_APP}"><div class="screen fs os-${os}"><div class="app-root" id="root-${FS_APP}"></div><div class="toast-wrap" data-toasts="${FS_APP}" aria-live="polite"></div></div></div>`;
  stage.insertAdjacentHTML('beforeend', `<button class="fs-home" data-a="fsHome" aria-label="Revenir au choix des applications">${ic('grid', 'sm')}</button>`);
  renderApps();
}

/* ---------- rendu : morph DOM ---------- */
const LEAVING = [];
const MORPH_OPTS = {
  childrenOnly: true,
  getNodeKey: n => n.nodeType === 1 ? (n.id || n.getAttribute('data-key') || n.getAttribute('data-keep') || undefined) : undefined,
  onBeforeElUpdated(from, to) {
    if (drag && from === drag.sheet) return false;   // ne pas casser un glissement en cours
    if (from.isEqualNode(to)) return false;
    const keep = from.getAttribute('data-keep');
    if (keep && keep === to.getAttribute('data-keep')) return false;
    if (from.id === 'sigpad' && to.id === 'sigpad') return false;
    if (from === document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(from.tagName)) { to.value = from.value; if (from.type === 'checkbox') to.checked = from.checked; }
    return true;
  },
  onBeforeNodeDiscarded(node) {
    if (node.nodeType === 1 && node.hasAttribute('data-exit') && !REDUCED()) LEAVING.push({ node, parent: node.parentNode });
    return true;
  },
};
const tmpl = document.createElement('div');
function morphInto(el, html) {
  if (typeof morphdom !== 'function') return paint(el, html);
  if (SIG_DRAWING && el.querySelector('#sigpad')) return;
  tmpl.innerHTML = html;
  morphdom(el, tmpl, MORPH_OPTS);
  tmpl.innerHTML = '';
  while (LEAVING.length) {
    const { node, parent } = LEAVING.shift();
    if (!parent || !parent.isConnected) continue;
    node.classList.add('is-leaving'); node.removeAttribute('data-a'); node.querySelectorAll('[data-a]').forEach(n => n.removeAttribute('data-a'));
    parent.appendChild(node); setTimeout(() => node.remove(), 280);
  }
}
function renderApps() {
  for (const app of ['client', 'partner', 'control']) {
    const el = document.getElementById('root-' + app); if (!el) continue;
    try { morphInto(el, R[app]()); } catch (e) {
      console.error(e);
      // reprise douce : on ferme la fiche ouverte et on revient à l'accueil de l'espace, puis on réessaie une fois
      try { const u = S.ui[app] || {}; u.sheet = null; if (app === 'control') { u.page = u.role === 'admin' ? 'd_home' : 'a_home'; u.f = {}; } else if (u.view) u.view = 'home'; morphInto(el, R[app]()); }
      catch (e2) { console.error(e2); el.innerHTML = `<div class="empty">Un souci d’affichage est survenu.<br><button class="btn brand" data-a="resetDemo" style="margin-top:14px">Recharger les données de démo</button></div>`; }
    }
  }
  if (typeof hookPartnerCanvas === 'function' && document.getElementById('sigpad')) hookPartnerCanvas();
  ctlScrollTop();
  afterPaint();
  if (typeof window.afterRender === 'function') try { window.afterRender(); } catch (e) { console.error(e); }
  if (typeof mountMaps === 'function') try { mountMaps(); } catch (e) { console.error(e); }
}

/* Agent et Admin : chaque nouvelle page s'ouvre en haut (sinon une page courte, ouverte après une page longue défilée, paraît vide) */
let CTL_PAGE = null;
function ctlScrollTop() {
  const k = S.ui.control; const key = k.page + '|' + (k.fiche ? k.fiche.t + k.fiche.id : '') + '|' + !!k.authed;
  if (key === CTL_PAGE) return; CTL_PAGE = key;
  const mn = document.getElementById('cx-main'); if (mn) mn.scrollTop = 0;
  if (document.querySelector('.fs-control')) window.scrollTo(0, 0);
}

/* ---------- vie de l'interface : compteurs, carrousels ---------- */
const SHOWN = new WeakMap();
function countTo(el, from, to) {
  const fmtv = el.dataset.dec ? v => String(v.toFixed(1)).replace('.', ',') : v => fmt(v);
  el.textContent = fmtv(to); return; /* règle : aucun chiffre animé sans action */
  const t0 = performance.now(), d = 900;
  const step = t => { const k = Math.min(1, (t - t0) / d); const e = 1 - Math.pow(1 - k, 3); el.textContent = fmtv(from + (to - from) * e); if (k < 1 && SHOWN.get(el) === to) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function afterPaint() {
  for (const el of document.querySelectorAll('[data-count]')) {
    const to = +el.dataset.count; const prev = SHOWN.get(el);
    if (prev === to) { continue; }
    SHOWN.set(el, to); countTo(el, prev === undefined ? 0 : prev, to);
  }
  for (const c of document.querySelectorAll('.gz-carousel')) syncDots(c);
}
function syncDots(c) {
  const dots = c.parentElement && c.parentElement.querySelector('.gz-dots'); if (!dots) return;
  const i = Math.round(c.scrollLeft / Math.max(1, c.clientWidth * (+c.dataset.step || 1)));
  [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
}
const CAR_T = new WeakMap(); let lastTouch = 0;
document.addEventListener('pointerdown', () => { lastTouch = Date.now(); }, true);
document.addEventListener('scroll', e => { const c = e.target; if (c.classList && c.classList.contains('gz-carousel')) syncDots(c); }, true);
/* carrousels : défilement au doigt seulement, jamais automatique */

/* ---------- feuilles glissantes : au doigt ou à la souris ---------- */
let drag = null;
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('[data-drag]'); if (!h || e.button > 0) return;
  if (e.target.closest('button:not([data-drag]),input,textarea,select,a')) return;
  const sheet = h.closest('[data-sheet]'); if (!sheet) return;
  drag = { sheet, y0: e.clientY, t0: performance.now(), dy: 0, base: sheet.getBoundingClientRect().top, id: e.pointerId, moved: false };
  sheet.classList.add('dragging');
}, true);
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.dy = e.clientY - drag.y0; if (Math.abs(drag.dy) > 6) drag.moved = true;
  const s = drag.sheet; const open = s.dataset.state !== 'closed';
  let dy = drag.dy; if (s.dataset.sheet === 'modal' && dy < 0) dy = dy / 6;
  if (s.dataset.sheet === 'peek') dy = open ? Math.max(-20, dy) : Math.min(20, dy);
  s.style.setProperty('--drag', dy + 'px');
}, true);
function endDrag(e) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  const { sheet, dy, t0, moved } = drag; drag = null;
  sheet.classList.remove('dragging'); sheet.style.removeProperty('--drag');
  if (!moved) return;
  const v = dy / Math.max(1, performance.now() - t0);
  const kind = sheet.dataset.sheet; const act = sheet.dataset.toggle && A[sheet.dataset.toggle];
  if (kind === 'modal') { if (dy > 90 || v > .6) { const c = sheet.dataset.close && A[sheet.dataset.close]; if (c) c({}, sheet); } }
  else if (kind === 'peek' && act) { const open = sheet.dataset.state !== 'closed'; if ((open && (dy > 60 || v > .5)) || (!open && (dy < -40 || v < -.5))) act({}, sheet); }
  suppressClick = true; setTimeout(() => { suppressClick = false; }, 60);
}
let suppressClick = false;
document.addEventListener('pointerup', endDrag, true);
document.addEventListener('pointercancel', endDrag, true);
document.addEventListener('click', e => { if (suppressClick && e.target.closest('[data-sheet]')) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ---------- actions du studio et du plein écran ---------- */
Object.assign(A, {
  os: d => { S.ui.os = d.v === 'android' ? 'android' : 'ios'; save(); renderStage(); },
  view: d => { S.ui.view = d.v; save(); renderStage(); window.scrollTo(0, 0); },
  fsOpen: d => { history.pushState({ app: d.v }, '', '?app=' + d.v); startSplash(d.v); renderStage(); },
  fsHome: () => { history.pushState({}, '', location.pathname); renderStage(); },
  resetDemo: () => {
    if (!confirm('Réinitialiser toutes les données de la démonstration ?')) return;
    localStorage.removeItem(STORE_KEY); S = seed(); save();
    for (const k of ['client', 'partner']) startSplash(k);
    renderStage();
  },
});
window.addEventListener('popstate', () => renderStage());
MQ_PHONE.addEventListener?.('change', () => renderStage());

S = load() || seed();
// sécurité : à chaque ouverture, les sessions reprennent verrouillées
if (S.ui.client.authed) S.ui.client.locked = true;
if (S.ui.partner.authed) S.ui.partner.locked = true;
/* Agent / Admin : une fois connecté, on reste connecté (déconnexion ou verrouillage seulement à la demande) */
S.ui.control.locked = false;
for (const k of ['client', 'partner', 'control']) { if (S.ui[k].sheet?.type === 'bio' || S.ui[k].sheet?.type === 'paying') S.ui[k].sheet = null; S.ui[k].bioScan = false; }
// sur ordinateur, ?app=client|partner|control ouvre directement la vue correspondante
if (!isPhone() && urlApp()) S.ui.view = urlApp();
if (!isPhone() && S.ui.view === 'admin' && urlApp() !== 'admin') S.ui.view = 'duo';
if (isPhone()) { if (urlApp()) startSplash(urlApp()); } else { startSplash('client'); startSplash('partner'); }
renderStage();
setInterval(tick, 300);

/* hors ligne : écran GOZEN (sw.js), seulement en HTTPS */
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));

/* Client et Pilote sont des applications téléphone : sur ordinateur, on renvoie vers les stores. */
function storeCTA(app) {
  const name = app === 'partner' ? 'GOZEN Pilote' : 'GOZEN';
  const b = (k, top, l, svg) => `<button class="store-btn" data-a="storeLink" data-v="${k}" aria-label="${l} : ${name}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">${svg}</svg><span><small>${top}</small><b>${l}</b></span></button>`;
  return `<div class="store-cta"><p><b>${name}</b> s’utilise sur téléphone. Téléchargez l’application :</p><div class="store-row">${b('ios', 'Télécharger dans', 'l’App Store', '<path d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.3c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.5-.9-2.5-3.6zM14.2 5.6c.6-.8 1.1-1.8.9-2.9-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1.1.1 2.1-.5 2.8-1.3z"/>')}${b('android', 'Disponible sur', 'Google Play', '<path d="M4 2.8v18.4c0 .4.4.6.7.4L15 12 4.7 2.4c-.3-.2-.7 0-.7.4zM16.2 13.2l2.6 1.5-3 2.9-2-2 2.4-2.4zm0-2.4L13.8 8.4l2-2 3 2.9-2.6 1.5zM20 10.5l1.2.7c.6.4.6 1.2 0 1.6l-1.2.7-2.8-1.5 2.8-1.5z"/>')}</div><span class="store-note">Liens actifs à la publication sur les stores.</span></div>`;
}
A.storeLink = d => toast(S.ui.view === 'partner' ? 'partner' : 'client', d.v === 'ios' ? 'Lien App Store : actif à la publication de l’application.' : 'Lien Google Play : actif à la publication de l’application.');
