/* GOZEN maquette — orchestration : studio de présentation (ordinateur), plein écran (téléphone),
   rendu par morph DOM (les animations ne redémarrent pas, le clavier mobile reste ouvert). */
'use strict';

/* Chaque application est séparée, à sa propre adresse (?app=client|partner|agent|admin). Plus de vue « Client + Pilote ».
   Admin : jamais dans le lanceur, seulement par ?app=admin (application interne). */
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

/* adresse visible : client, pilote, agent, admin (les noms internes partner/control restent dans le code) */
const appSlug = k => ({ control: 'agent', partner: 'pilote' })[k] || k;
function urlApp() { let a = new URLSearchParams(location.search).get('app'); if (a === 'agent') a = 'control'; if (a === 'pilote') a = 'partner'; return ['client', 'partner', 'control', 'admin'].includes(a) ? a : null; }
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
  /* habillage automatique : celui du téléphone utilisé (Android ou iPhone), sans choix à faire */
  { const qo = new URLSearchParams(location.search).get('os'); S.ui.os = qo === 'android' || qo === 'ios' ? qo : /Android/i.test(navigator.userAgent) ? 'android' : 'ios'; }
  if (phone) return renderPhone(stage);
  const v = urlApp(); const os = S.ui.os; S.ui.view = v || '';
  $('#studio-brand').innerHTML = `<img src="assets/logo-white.svg" alt="GOZEN" width="132" height="29"><span class="studio-sep"></span><small>Maquette interactive</small>`;
  $('#studio-tabs').innerHTML = !v ? '' : (v === 'admin' ? `<span class="studio-cur studio-internal">${ic('lock', 'sm')}GOZEN Admin · application interne</span>` : `<button data-a="fsHome">${ic('grid', 'sm')}Applications</button><span class="studio-cur">${APPS[v][0]}</span>`);
  $('#os-switch')?.remove();
  const ctl = v === 'control' || v === 'admin'; if (ctl) setPortal(v === 'admin' ? 'admin' : 'agent');
  stage.className = 'stage' + (ctl ? ' control-mode' : '') + (v ? '' : ' desk-launch');
  const device = (app, label) => `<div class="device" data-app="${app}"><div class="device-label">${label}</div><div class="phone os-${os}"><div class="screen"><div class="app-root" id="root-${app}"></div><div class="toast-wrap" data-toasts="${app}" aria-live="polite"></div></div></div></div>`;
  const steps = list => `<ol class="g-steps">${list.map(([t, d]) => `<li class="g-step"><span class="g-no"></span><div><b>${t}</b><span>${d}</span></div></li>`).join('')}</ol>`;
  if (!v) { stage.innerHTML = launchHTML(os); return; }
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
  const os = S.ui.os;
  stage.className = 'stage fs-stage';
  if (!FS_APP) {
    stage.innerHTML = launchHTML(os);
    return;
  }
  if (FS_APP === 'control' || FS_APP === 'admin') setPortal(FS_APP === 'admin' ? 'admin' : 'agent');
  if (FS_APP === 'control' || FS_APP === 'admin') stage.innerHTML = `<div class="fs-control"><div id="root-control"></div><div class="toast-wrap" data-toasts="control" aria-live="polite"></div></div>`;
  else stage.innerHTML = `<div class="device fs" data-app="${FS_APP}"><div class="screen fs os-${os}"><div class="app-root" id="root-${FS_APP}"></div><div class="toast-wrap" data-toasts="${FS_APP}" aria-live="polite"></div></div></div>`;
  stage.insertAdjacentHTML('beforeend', `<button class="fs-home" data-a="fsHome" aria-label="Revenir au choix des applications">${ic('grid', 'sm')}</button>`);
  renderApps();
}

const LAUNCH_INFO = {
  client: ['Pour les clients', 'assets/launch/client.jpg', ['Course à moto, colis, documents, achats', 'Prix connu avant de commander', 'Suivi du pilote en direct, code de réception']],
  partner: ['Pour les pilotes', 'assets/launch/pilote.jpg', ['Missions autour de vous, au choix', 'Portefeuille Zen et revenus du jour', 'Inscription validée en agence']],
  control: ['Pour les agences', 'assets/launch/agent.jpg', ['Guichet : clients et pilotes', 'Vente de Zen, caisse du jour', 'Dossiers, litiges, carte en direct']],
};
function launchHTML(os) {
  const th = S.ui.launchTheme === 'dark' ? 'dark' : 'light';
  const open = (k, label, cls) => `<a class="${cls}" href="?app=${appSlug(k)}" data-a="fsOpen" data-v="${k}">${label}</a>`;
  return `<div class="lx" data-theme="${th}">
    <header class="lx-nav"><img class="lx-logo" src="assets/${th === 'dark' ? 'logo-white' : 'logo'}.svg" alt="GOZEN" width="132" height="30">
      <span class="demo-flag lx-flag">Maquette · données simulées</span>
      <nav class="lx-links"><a href="site.html">Site public</a><button class="lx-icon" data-a="launchTheme" aria-label="${th === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}" aria-pressed="${th === 'dark'}">${ic(th === 'dark' ? 'spark' : 'eye', 'sm')}<span>${th === 'dark' ? 'Clair' : 'Sombre'}</span></button><button class="lx-ghost" data-a="resetDemo">Réinitialiser</button></nav></header>
    <section class="lx-hero">
      <div class="lx-copy">
        <h1>Commandez.<br><span class="nw">Déplacez-vous.</span><br>Livrez.</h1>
        <p>Courses à moto, livraisons et achats partout à Bamako. Une seule plateforme, trois applications reliées en temps réel.</p>
        <div class="lx-cta">${open('client', `Ouvrir GOZEN Client${ic('chev', 'sm')}`, 'lx-btn')}<a class="lx-btn ghost" href="#lx-apps">Voir les 3 applications</a></div>
        <ul class="lx-trust"><li>${ic('shield', 'sm')}Paiement protégé jusqu’à la livraison</li><li>${ic('map', 'sm')}Suivi du pilote en direct</li><li>${ic('building', 'sm')}Agences GOZEN à Bamako</li></ul>
      </div>
      <div class="lx-visual" aria-hidden="true">
        <div class="lx-photo"><img src="assets/rider-crop.jpg" alt="" width="206" height="452" decoding="async"></div>
        <div class="lx-float f1"><span class="lx-dot"></span><div><b>Moussa arrive dans 8 min</b><span>Moto-taxi · ACI 2000 vers Badalabougou</span></div></div>
        <div class="lx-float f2">${ic('check', 'sm')}<div><b>Colis livré</b><span>Code de réception vérifié</span></div></div>
        <div class="lx-float f3"><b>2 500 FCFA</b><span>Prix fixé avant la course</span></div>
      </div>
    </section>
    <section class="lx-apps" id="lx-apps"><h2>Choisissez votre application</h2><p class="lx-lead">Chaque application a son propre compte et ses propres droits.</p>
      <div class="lx-grid">${Object.entries(APPS).map(([k, [n, d]]) => { const [who, img, pts] = LAUNCH_INFO[k]; return `<a class="lx-card ${k}" href="?app=${appSlug(k)}" data-a="fsOpen" data-v="${k}">
        <div class="lx-shot"><img src="${img}" alt="Aperçu de ${n}" loading="lazy" decoding="async"></div>
        <div class="lx-body"><div class="lx-head"><span class="launch-ic ${k}"><img src="assets/logo-mark-white.svg" alt="" width="30" height="23"></span><div><b>${n}</b><span>${who}</span></div></div>
        <p>${d}</p><ul>${pts.map(t => `<li>${ic('check', 'sm')}${t}</li>`).join('')}</ul><span class="lx-open">Ouvrir ${ic('chev', 'sm')}</span></div></a>`; }).join('')}</div>
    </section>
    <footer class="lx-foot">${akenCredit(th === 'dark')}</footer></div>`;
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
      catch (e2) {
        console.error(e2);
        // réparation automatique, jamais de page d'erreur : 1) déconnexion de cet espace, données gardées ; 2) données de démo reconstruites
        const signOut = () => { const u = S.ui[app] || (S.ui[app] = {}); u.sheet = null; u.authed = false; u.locked = false; u.screen = app === 'control' ? u.screen : 'login'; if (app === 'control') u.page = 'a_home'; };
        try { signOut(); morphInto(el, R[app]()); save(); }
        catch (e3) { console.error(e3); try { const keep = { os: S.ui.os, view: S.ui.view }; S = seed(); Object.assign(S.ui, keep); save(); morphInto(el, R[app]()); } catch (e4) { console.error(e4); el.innerHTML = ''; } }
      }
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
  view: d => { history.pushState({ app: d.v }, '', '?app=' + appSlug(d.v)); renderStage(); window.scrollTo(0, 0); },
  fsOpen: d => { history.pushState({ app: d.v }, '', '?app=' + appSlug(d.v)); startSplash(d.v); renderStage(); },
  launchTheme: () => { S.ui.launchTheme = S.ui.launchTheme === 'dark' ? 'light' : 'dark'; save(); renderStage(); },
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
/* plus de verrouillage automatique au rechargement : on verrouille seulement à la demande */
/* Agent / Admin : une fois connecté, on reste connecté (déconnexion ou verrouillage seulement à la demande) */
S.ui.control.locked = false;
for (const k of ['client', 'partner', 'control']) { if (S.ui[k].sheet?.type === 'bio' || S.ui[k].sheet?.type === 'paying') S.ui[k].sheet = null; S.ui[k].bioScan = false; }
// sur ordinateur, ?app=client|partner|control ouvre directement la vue correspondante
if (urlApp()) startSplash(urlApp());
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
