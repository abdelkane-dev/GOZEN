'use strict';
/* GOZEN · gz-onboard — parcours d'entrée Client et Pilote (décembre 2026).
   Une chaîne courte et fluide, de l'accueil à l'application : grandes icônes, une action principale par écran,
   aide vocale sur chaque étape, progression en forme de trajet (chaque étape est un arrêt).
   Fusions : la langue passe sur l'écran d'accueil ; les conditions du Client passent sur l'écran Profil.
   Rien n'est retiré côté sécurité : code SMS, code PIN et biométrie restent obligatoires ou proposés comme avant.
   Méthode du projet : les fonctions d'origine sont gardées et réaffectées ; leur HTML est repris par un <template>.
   Maquette · données simulées : aucun SMS, aucune biométrie, aucune caméra enregistrée. */

/* ---------- étapes : la langue (accueil) et les conditions Client (profil) ne sont plus des écrans à part ---------- */
(function gzoFlows() {
  const drop = (arr, k) => { const i = arr.indexOf(k); if (i >= 0) arr.splice(i, 1); };
  drop(FLOW_NEW, 'lang'); drop(FLOW_NEW, 'terms');
  drop(PA_NEW, 'lang');
  STEP_NAME.perms = 'Autorisations'; STEP_NAME.signup = 'Profil';
})();

/* ---------- utilitaires ---------- */
const GZO_FACE = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 16a4 4 0 0 0 5 0"/></svg>';
const gzoIOS = () => (S.ui.os || 'ios') !== 'android';
const gzoBioIcon = () => gzoIOS() ? GZO_FACE : FP_SVG;

/* reprend le contenu d'un écran d'origine (corps + barre d'action) sans son en-tête */
function gzoParts(html, tweak) {
  const t = document.createElement('template'); t.innerHTML = html;
  const inn = t.content.querySelector('.gz-au-in, .pv-au-in'); if (!inn) return null;
  inn.querySelectorAll('.gz-au-mark, .pv-mark').forEach(n => n.remove());
  if (tweak) tweak(inn, t.content);
  const cta = t.content.querySelector('.cta-bar');
  return { inner: inn.innerHTML, cta: cta ? cta.innerHTML : '' };
}

/* progression en forme de trajet : arrêts passés, arrêt actuel, arrêts à venir */
function gzoRoute(st) {
  if (!st) return '<span class="gzo-route gzo-route-none"></span>';
  const span = Math.max(1, st.n - 1); const to = (st.i - 1) / span; const from = Math.max(0, st.i - 2) / span;
  const stops = Array.from({ length: st.n }, (_, i) => `<i class="${i + 1 < st.i ? 'done' : i + 1 === st.i ? 'cur' : ''}"></i>`).join('');
  return `<div class="gzo-route" role="progressbar" aria-label="Étape ${st.i} sur ${st.n} : ${esc(st.name)}" aria-valuemin="1" aria-valuemax="${st.n}" aria-valuenow="${st.i}">
    <span class="gzo-track" aria-hidden="true"><b style="--gzo-from:${from.toFixed(3)};--gzo-to:${to.toFixed(3)}"></b><span class="gzo-stops">${stops}</span></span>
    <small aria-hidden="true"><span>${esc(st.name)}</span><span class="num">${st.i} sur ${st.n}</span></small></div>`;
}

/* coque commune d'une étape : retour, trajet, écouter ; contenu ; une action principale en bas */
function gzoShell(app, scr, o) {
  const cl = app === 'client'; const go = cl ? 'c_auGo' : 'p_auGo'; const say = cl ? 'c_say' : 'p_say';
  const key = o.key || (cl ? 'c-' + scr : 'p-au-' + scr);
  const ghost = '<span class="gzo-ib ghost" aria-hidden="true"></span>';
  const back = o.noBack ? ghost : `<button class="gzo-ib" data-a="${go}" data-s="${o.back}" aria-label="Retour">${ic('back')}</button>`;
  const sayB = o.say ? `<button class="gzo-ib" data-a="${say}" data-v="${esc(o.say)}" aria-label="Écouter l’aide de cet écran">${ic('speaker')}</button>` : ghost;
  return statusBar() + `<main class="gz-view ${cl ? 'gz-au' : 'pv-au'} gzo gzo-s-${scr} ${o.cls || ''}" data-key="${key}">
  <header class="gzo-top">${back}${gzoRoute(o.step)}${sayB}</header>
  <div class="${cl ? 'gz-au-in' : 'pv-au-in'} gzo-body">${o.icon ? `<span class="gzo-glyph" aria-hidden="true">${o.icon}</span>` : ''}${o.inner}</div>
  ${o.foot ?? simNote()}<div class="gz-end s"></div></main>${o.cta ? `<div class="cta-bar gz-cta gzo-cta">${o.cta}</div>` : ''}`;
}

/* carte de Bamako dessinée (nette sur tous les écrans, très légère) : le fleuve, les rues, le trajet GOZEN.
   Calée en bas (xMidYMax) : le trajet reste visible sous l'en-tête, quelle que soit la hauteur de l'écran. */
function gzoMap(kind) {
  const pilot = kind === 'pilot';
  const tag = pilot ? '1 800 F' : '4 min';
  return `<svg class="gzo-map" viewBox="0 0 390 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <rect x="-200" y="-400" width="790" height="760" class="gzo-map-bg"/>
  <path class="gzo-map-river" d="M-220 300C-60 250 60 336 200 318S330 286 610 300"/>
  <g class="gzo-map-st"><path d="M-200 90H600M-200 170H600M-200 250H600M-200 10H600M-200 -70H600M30 -400V300M120 -400V310M215 -400V306M300 -400V300M372 -400V300M-60 -400V300M460 -400V300"/>
  <path class="minor" d="M-200 130H600M-200 210H600M-200 50H600M-200 -30H600M75 -400V300M168 -400V310M258 -400V300M338 -400V300M-30 -40L200 190M230 0L420 190"/></g>
  <path class="gzo-map-bridge" d="M140 336L166 282"/>
  ${pilot ? '<g class="gzo-map-reqs"><circle cx="58" cy="150" r="7"/><circle cx="352" cy="128" r="7"/><circle cx="180" cy="110" r="7"/><circle cx="262" cy="262" r="7"/></g>' : ''}
  <path class="gzo-map-route" pathLength="1" d="${pilot ? 'M86 270C96 236 136 216 176 212S288 214 300 196' : 'M64 278C80 240 124 222 168 216S280 222 304 200'}"/>
  <circle class="gzo-map-start" cx="${pilot ? 86 : 64}" cy="${pilot ? 270 : 278}" r="8"/>
  <g transform="translate(${pilot ? 300 : 304} ${pilot ? 196 : 200})"><g class="gzo-map-pin"><path d="M0 0c-9-12-14-19-14-26a14 14 0 0 1 28 0c0 7-5 14-14 26z"/><circle cy="-26" r="5"/>
  <rect class="gzo-map-tag" x="-38" y="-80" width="76" height="32" rx="16"/><text class="gzo-map-tagt" y="-58" text-anchor="middle">${tag}</text></g></g>
  </svg>`;
}

/* ---------- accueil : un seul écran fort, la langue en haut, une action principale ---------- */
function gzoLangs(app, cur) {
  const cl = app === 'client';
  const b = (k, l, name) => k === 'fr'
    ? `<button role="radio" aria-checked="${cur === 'fr'}" data-a="${cl ? 'c_auSet' : 'p_auSet'}" data-k="lang" data-v="fr" aria-label="${name}">${l}</button>`
    : `<button role="radio" aria-checked="false" aria-disabled="true" ${cl ? 'data-a="c_toast" data-m="Traduction bientôt disponible. L’application reste en français pour l’instant."' : 'data-a="p_soon"'} aria-label="${name}, bientôt disponible">${l}</button>`;
  return `<div class="gzo-langs" role="radiogroup" aria-label="Langue de l’application">${b('fr', 'FR', 'Français')}${b('bm', 'BM', 'Bamanankan')}${b('en', 'EN', 'English')}</div>`;
}
function gzoWelcome(app) {
  const cl = app === 'client'; const lang = (cl ? au() : pa()).lang || 'fr';
  const svc = cl ? [['moto', 'Moto'], ['car', 'Voiture'], ['box', 'Colis']] : [['clock', 'Vos horaires'], ['cash', 'Toujours payé'], ['building', 'Agence']];
  const say = cl ? 'Bienvenue sur GOZEN. Moto, voiture et colis partout à Bamako. Touchez Commencer.' : 'Bienvenue sur GOZEN Pilote. Roulez quand vous voulez et soyez payé à chaque course. Touchez Devenir Pilote.';
  return statusBar() + `<main class="gz-view gzo-wel gzo-wel-${app}" data-key="${cl ? 'c' : 'p'}-welcome">
  <div class="gzo-wel-map">${gzoMap(cl ? 'client' : 'pilot')}
    <div class="gzo-wel-top"><span class="gzo-brand"><img src="assets/logo.svg" alt="GOZEN" width="104" height="23">${cl ? '' : '<span>Pilote</span>'}</span>${gzoLangs(app, lang)}</div></div>
  <section class="gzo-wel-card">
    <div class="gzo-wel-h"><h1>${cl ? 'Tout Bamako, à portée de main.' : 'Gagnez à chaque course, à votre rythme.'}</h1>
    <button class="gzo-ib" data-a="${cl ? 'c_say' : 'p_say'}" data-v="${esc(say)}" aria-label="Écouter la présentation">${ic('speaker')}</button></div>
    <p>${cl ? 'Un trajet, un colis, une course. Le prix est fixé avant de partir.' : 'Livraisons et moto-taxi près de chez vous. Le client paie avant, GOZEN vous verse l’argent à la fin.'}</p>
    <ul class="gzo-svc">${svc.map(([i, l]) => `<li><span aria-hidden="true">${ic(i)}</span>${l}</li>`).join('')}</ul>
    <button class="btn gz-btn red block gzo-go" data-a="${cl ? 'c_auStart' : 'p_auStart'}" data-v="new">${cl ? 'Commencer' : 'Devenir Pilote'}</button>
    <button class="gzo-textbtn" data-a="${cl ? 'c_auStart' : 'p_auStart'}" data-v="login">J’ai déjà un compte</button>
    ${simNote()}
  </section></main>`;
}

/* ================================================================ CLIENT ================================================================ */
const gzoRclient = R.client;
R.client = function () {
  const u = C();
  if (!u.authed && u.screen === 'lang') u.screen = 'login';      /* la langue est choisie sur l'accueil */
  if (!u.authed && u.screen === 'terms') u.screen = 'signup';    /* les conditions sont acceptées sur l'écran Profil */
  return gzoRclient();
};

cWelcome = () => gzoWelcome('client');

cLogin = function () {
  const a = au(); const d = phone8(a.phone); const op = d.length >= 2 ? maliOp(d) : null; const nw = a.intent !== 'login';
  const err = a.err || (op && op.bad && d.length >= 2 ? op.bad : '');
  const inner = `<h1 class="gz-h1">${nw ? 'Quel est votre numéro ?' : 'Content de vous revoir'}</h1>
  <p class="gz-sub">${nw ? 'Nous vous envoyons un code par SMS pour le vérifier. Il sert aussi à joindre votre pilote.' : 'Le numéro de votre compte GOZEN. Un code arrive par SMS.'}</p>
  ${a.social ? `<div class="gz-linked gzo-linked">${SOCIAL_SVG[a.social.p]}<span class="grow"><b>Compte ${a.social.p} relié</b><span>${esc(a.social.email)}</span></span><button class="gz-link" data-a="c_socialOff" aria-label="Retirer le compte ${a.social.p}">Retirer</button></div>` : ''}
  <div class="field gzo-phonef"><label for="c-phone">Numéro de mobile</label><div class="gz-phone gzo-phone ${err ? 'is-bad' : ''}"><span class="gz-cc"><i class="flag-ml" aria-hidden="true"></i>+223</span><input id="c-phone" class="input num" type="tel" inputmode="numeric" placeholder="76 12 34 56" maxlength="11" data-mask="phone" data-bind="ui.client.auth.phone" value="${esc(fmtPhone(d))}" autocomplete="tel-national" aria-describedby="c-phone-h${err ? ' c-phone-e' : ''}" ${err ? 'aria-invalid="true"' : ''}></div>
  <div class="gz-phone-h" id="c-phone-h">${op && !op.bad ? opChip(op) : '<span>8 chiffres, sans le +223</span>'}<span class="num" aria-hidden="true">${d.length}/8</span></div></div>
  ${auErr('c-phone-e', err)}
  ${a.social ? '' : `<div class="gzo-or"><span>ou</span></div><div class="gzo-alt">${socialBtns()}</div>`}
  <p class="gzo-fine">${ic('shield', 'sm')}<span>Votre numéro reste masqué pour les pilotes. Les SMS de GOZEN sont gratuits.</span></p>
  <div class="gz-auth2-demo gz-demo1 gzo-demo" role="group" aria-label="Comptes de démonstration"><p class="gz-demo1-h">${ic('info', 'sm')}Démo : un clic et vous êtes connecté</p><button class="gz-demo1-b" data-a="c_demoLogin" data-p="76123456"><span class="avatar sm">AC</span><span><b>Aminata Coulibaly</b><small>76 12 34 56, compte client</small></span>${ic('chev', 'sm')}</button><p class="gz-demo1-n">Ou saisissez un autre numéro : le code SMS <b class="num">2580</b> est rempli pour vous.</p></div>`;
  return gzoShell('client', 'login', { inner, back: 'welcome', step: auStep('login'), icon: ic('phone', 'lg'),
    say: 'Écrivez votre numéro de téléphone, huit chiffres. Puis touchez le bouton rouge pour recevoir un code par SMS.',
    cta: '<button class="btn gz-btn red block" data-a="c_sendOtp">Recevoir le code par SMS</button>' });
};

const gzoCOtp = cOtp;
cOtp = function () {
  const pt = gzoParts(gzoCOtp()); if (!pt) return gzoCOtp();
  return gzoShell('client', 'otp', { ...pt, back: 'login', step: auStep('otp'), icon: ic(au().via === 'call' ? 'phone' : 'sms', 'lg'),
    say: 'Écrivez le code à quatre chiffres reçu par SMS. Dans cette démonstration, le code est 2 5 8 0.' });
};

/* Profil + conditions sur un seul écran */
const gzoCSignup = cSignup;
cSignup = function () {
  const a = au(); const t = a.terms || {}; const err = a.err;
  const box = (k, label, req) => `<button class="gz-check-row gzo-check" role="checkbox" aria-checked="${!!t[k]}" data-a="c_auTerm" data-k="${k}" ${req && err ? 'aria-invalid="true" aria-describedby="tm-e"' : ''}><span class="gz-cbox" aria-hidden="true">${t[k] ? ic('check', 'sm') : ''}</span><span class="grow">${label}</span></button>`;
  const rules = [['shield', 'Paiement protégé', 'GOZEN garde l’argent et le verse au pilote seulement quand la mission est faite. Sinon, vous êtes remboursé.'], ['x', 'Annulation', 'Gratuite tant qu’aucun pilote n’a accepté. Seuls les frais de paiement LigdiCash restent dus.'], ['eye', 'Vos données', 'Votre position sert seulement pendant une commande. Votre numéro reste masqué pour le pilote.'], ['user', 'Âge minimum', 'GOZEN est réservé aux personnes de 16 ans et plus.']];
  const terms = `<section class="gzo-terms" aria-label="Conditions d’utilisation">
    <details class="gzo-rules"><summary><span class="gzo-rules-ic" aria-hidden="true">${ic('doc', 'sm')}</span><span class="grow">Nos règles, en clair</span>${ic('chev', 'sm')}</summary>
      <ul class="gz-tpoints">${rules.map(([i, h, s]) => `<li><span class="gz-row-ic">${ic(i)}</span><span><b>${h}</b><span>${s}</span></span></li>`).join('')}</ul>
      <div class="gz-tlinks"><a class="gz-link" href="/legal/conditions.html" target="_blank" rel="noopener">${ic('doc', 'sm')}Conditions d’utilisation</a><a class="gz-link" href="/legal/confidentialite.html" target="_blank" rel="noopener">${ic('shield', 'sm')}Politique de confidentialité</a></div></details>
    ${box('cgu', 'J’accepte les <b>Conditions d’utilisation</b> et la <b>Politique de confidentialité</b>.', true)}
    ${box('mkt', 'Je veux recevoir les offres par SMS <span class="gz-opt-l">facultatif</span>', false)}
    ${auErr('tm-e', err)}</section>`;
  const pt = gzoParts(gzoCSignup(), inn => inn.insertAdjacentHTML('beforeend', terms)); if (!pt) return gzoCSignup();
  return gzoShell('client', 'signup', { ...pt, back: 'otp', step: auStep('signup'), icon: ic('user', 'lg'),
    say: 'Écrivez votre prénom et votre nom. Le pilote verra votre prénom. Cochez la case pour accepter les conditions, puis touchez Continuer.' });
};
/* validation : nom et conditions vérifiés ensemble, avant d'aller plus loin */
const gzoSuNext = A.c_suNext;
A.c_suNext = d => {
  const a = au(); const ok = !!a.terms?.cgu;
  a.err = ok ? '' : 'Cochez la case pour accepter les conditions : elles sont nécessaires pour créer votre compte.';
  gzoSuNext(d);
  if (!ok) {
    if (C().screen === 'perms') C().screen = 'signup';
    commit(); setTimeout(() => (document.querySelector('#root-client [aria-invalid="true"]') || document.querySelector('#root-client [data-k="cgu"]'))?.focus(), 40);
  }
};

cPerms = function () {
  const pm = au().perms || {}; const all = pm.loc && pm.notif;
  const card = ([k, [i, t, s]]) => { const st = PERM_ST[pm[k]];
    return `<section class="gzo-perm ${st ? 'is-set' : ''}" aria-label="${t}"><span class="gzo-perm-ic" aria-hidden="true">${ic(i, 'lg')}</span><div class="grow"><b>${t}</b><p>${s}</p>${st ? `<span class="gz-tag ${st[1]}">${st[0]}</span>${pm[k] === 'no' ? '<small>Modifiable dans les réglages du téléphone.</small>' : ''}` : `<button class="btn gz-btn dark sm" data-a="c_sheet" data-t="osperm" data-id="${k}">Autoriser ${k === 'loc' ? 'ma position' : 'les notifications'}</button>`}</div></section>`; };
  const inner = `<h1 class="gz-h1">Deux autorisations utiles</h1><p class="gz-sub">Le téléphone va vous les demander. Voici à quoi elles servent.</p>
  <div class="gzo-perms">${Object.entries(PERM_TXT).map(card).join('')}</div>
  <p class="gzo-fine">${ic('lock', 'sm')}<span>Vous pouvez changer d’avis à tout moment. GOZEN ne vend jamais vos données.</span></p>`;
  return gzoShell('client', 'perms', { inner, back: 'signup', step: auStep('perms'), icon: ic('pin', 'lg'),
    say: 'Votre position sert à trouver le pilote le plus proche. Les notifications vous disent quand il arrive. Touchez Autoriser, ou Continuer.',
    cta: `<button class="btn gz-btn red block" data-a="c_auGo" data-s="pin">${all ? 'Continuer' : 'Continuer sans tout autoriser'}</button>` });
};

const gzoCPin = cPin;
cPin = function () {
  const pt = gzoParts(gzoCPin()); if (!pt) return gzoCPin();
  return gzoShell('client', 'pin', { ...pt, back: 'perms', step: auStep('pin'), icon: ic('lock', 'lg'), cls: 'gzo-padscr',
    say: au().pin?.phase === 'b' ? 'Tapez les mêmes quatre chiffres une seconde fois.' : 'Choisissez un code secret de quatre chiffres. Il ouvre l’application. Ne le donnez à personne.',
    foot: '<p class="simnote">Maquette · code gardé dans ce navigateur</p>' });
};

cBioSetup = function () {
  const ios = gzoIOS();
  const inner = `<div class="gzo-bioart ${ios ? 'face' : 'finger'}" aria-hidden="true"><span class="gzo-bioart-ring"></span><span class="gzo-bioart-ic">${gzoBioIcon()}</span></div>
  <h1 class="gz-h1 c">${ios ? 'Ouvrez GOZEN d’un regard' : 'Ouvrez GOZEN d’un simple toucher'}</h1>
  <p class="gz-sub c">Plus rapide que le code PIN, et tout aussi sûr. Vous pouvez aussi le faire plus tard.</p>
  <ul class="gzo-points">${[['lock', 'Sans taper de code'], ['shield', 'Vous seul validez vos paiements'], ['phone', 'Rien ne quitte votre téléphone']].map(([i, t]) => `<li><span aria-hidden="true">${ic(i, 'sm')}</span>${t}</li>`).join('')}</ul>`;
  return gzoShell('client', 'bio', { inner, noBack: true, step: auStep('bio'), cls: 'gzo-center',
    say: ios ? 'Activez Face ID pour ouvrir GOZEN en regardant votre téléphone. Vous pouvez aussi choisir Plus tard.' : 'Activez l’empreinte pour ouvrir GOZEN en posant le doigt. Vous pouvez aussi choisir Plus tard.',
    cta: `<button class="btn gz-btn red block" data-a="c_bioSetup" data-v="on">${ios ? 'Activer Face ID' : 'Activer l’empreinte'}</button><button class="btn gz-btn ghost block gzo-later" data-a="c_bioSetup" data-v="off">Plus tard</button>` });
};

cReady = function () {
  const me = client() || { name: 'GOZEN', phone: '' }; const p = profOf();
  const row = (ok, t, s) => `<li class="${ok ? 'is-ok' : ''}"><span class="gzo-ready-ic" aria-hidden="true">${ic(ok ? 'check' : 'info', 'sm')}</span><span><b>${t}</b><small>${s}</small></span></li>`;
  const first = esc(me.name.split(' ')[0]);
  const inner = `${checkDraw('gzo-ok')}<h1 class="gz-h1 c">Bienvenue, ${first}</h1><p class="gz-sub c">Votre compte GOZEN est prêt. Il est personnel et séparé de tous les autres.</p>
  <ul class="gzo-ready">${row(true, 'Numéro vérifié', '+223 ' + esc(fmtPhone(phone8(me.phone || ''))))}${row(!!p.pin, 'Code PIN créé', 'Demandé à l’ouverture')}${row(!!p.bio, p.bio ? (gzoIOS() ? 'Face ID activé' : 'Empreinte activée') : 'Biométrie non activée', p.bio ? 'Ouverture et paiements en un geste' : 'Activable plus tard dans Moi, Sécurité')}</ul>
  <div class="gzo-gift"><span class="gzo-gift-ic" aria-hidden="true">${ic('gift')}</span><span class="grow"><b>Jusqu’à 1 000 F offerts sur votre première course</b><small>Code <b class="num">BIENVENUE</b>, et 200 points fidélité</small></span></div>`;
  return gzoShell('client', 'ready', { inner, noBack: true, cls: 'gzo-center',
    say: `Bienvenue ${me.name.split(' ')[0]}. Votre compte est prêt. Touchez Commencer.`,
    cta: '<button class="btn gz-btn red block" data-a="c_enter">Commencer</button>' });
};

/* déverrouillage : la biométrie en gros bouton, le code PIN juste dessous */
const gzoCUnlock = cUnlock;
cUnlock = function () {
  const u = C(); const lockMode = u.authed && u.locked; const id = lockMode ? cid() : au().pendingId;
  const html = gzoCUnlock(); if (!byId(S.clients, id)) return html;
  const bio = profOf(id).bio !== false;
  const pt = gzoParts(html, inn => {
    if (!bio) return; const dots = inn.querySelector('.gz-pindots');
    dots?.insertAdjacentHTML('beforebegin', `<button class="gzo-biobtn" data-a="c_unlockBio">${gzoBioIcon()}<span>Ouvrir avec ${gzoIOS() ? 'Face ID' : 'l’empreinte'}</span></button><p class="gzo-or sm"><span>ou tapez votre code PIN</span></p>`);
  });
  if (!pt) return html;
  return gzoShell('client', 'unlock', { ...pt, back: 'login', noBack: lockMode, key: lockMode ? 'c-lock' : 'c-unlock', step: lockMode ? null : auStep('unlock'), cls: 'gzo-padscr gzo-unl',
    say: bio ? `Regardez votre téléphone ou touchez le bouton ${gzoIOS() ? 'Face ID' : 'empreinte'}. Vous pouvez aussi taper votre code PIN.` : 'Tapez votre code PIN à quatre chiffres.',
    foot: lockMode ? '<p class="simnote">Maquette · verrouillage après 5 min d’inactivité</p>' : simNote() });
};

/* ================================================================ PILOTE ================================================================ */
const gzoRpartner = R.partner;
R.partner = function () {
  const u = PU(); if (!u.authed && u.screen === 'lang') u.screen = 'login';   /* la langue est choisie sur l'accueil */
  return gzoRpartner();
};

pWelcome = () => gzoWelcome('partner');

pLogin = function () {
  const a = pa(); const d = phone8(a.phone); const op = d.length >= 2 ? paOp(d) : null; const nw = a.intent === 'new';
  const err = a.err || (op && op.bad ? op.bad : '');
  const soc = (paIOS() ? ['Apple', 'Google'] : ['Google', 'Apple']).map(p => `<button class="btn gz-btn outline block pv-soc ${p.toLowerCase()}" data-a="p_social" data-v="${p}">${PA_SOCIAL[p]}Continuer avec ${p}</button>`).join('');
  const inner = `<h1 class="gz-h1">${nw ? 'Quel est votre numéro ?' : 'Bon retour, Pilote'}</h1>
  <p class="gz-sub">${nw ? 'Il sert à vous connecter et à recevoir les courses. Nous vous envoyons un code par SMS.' : 'Le numéro de votre compte Pilote. Un code arrive par SMS.'}</p>
  ${a.social ? `<div class="pv-linked gzo-linked">${PA_SOCIAL[a.social.p]}<span class="grow"><b>Compte ${a.social.p} relié</b><span>${esc(a.social.email)}</span></span><button class="gz-link" data-a="p_socialOff" aria-label="Retirer le compte ${a.social.p}">Retirer</button></div>` : ''}
  <div class="field gzo-phonef"><label for="p-phone">Numéro de mobile</label><div class="gz-phone gzo-phone ${err ? 'is-bad' : ''}"><span class="gz-cc"><i class="flag-ml" aria-hidden="true"></i>+223</span><input id="p-phone" class="input num" type="tel" inputmode="numeric" maxlength="11" placeholder="76 45 12 08" data-pmask="phone" data-live data-bind="ui.partner.auth.phone" value="${esc(paFmt(d))}" autocomplete="tel-national" aria-describedby="p-phone-h${err ? ' p-phone-e' : ''}" ${err ? 'aria-invalid="true"' : ''}></div>
  <div class="pv-phone-h" id="p-phone-h">${op && !op.bad ? `<span class="pv-op">${op.k === 'orange' || op.k === 'moov' ? payLogo(op.k) : ic('phone', 'sm')}<span>${op.n}</span></span>` : '<span>8 chiffres, sans le +223</span>'}<span class="num" aria-hidden="true">${d.length}/8</span></div></div>
  ${paErr('p-phone-e', err)}
  ${a.social ? '' : `<div class="gzo-or"><span>ou</span></div><div class="gzo-alt">${soc}</div>`}
  <p class="gzo-fine">${ic('shield', 'sm')}<span>Avec Google ou Apple aussi, votre numéro est vérifié par SMS. Les SMS de GOZEN sont gratuits.</span></p>
  ${nw ? '' : `<button class="gzo-textbtn" data-a="p_auStart" data-v="new">Pas encore Pilote ? Créer mon dossier</button>`}
  <div class="gz-auth2-demo gz-demo1 gzo-demo" role="group" aria-label="Comptes de démonstration"><p class="gz-demo1-h">${ic('info', 'sm')}Démo : un clic et vous êtes connecté</p><button class="gz-demo1-b" data-a="p_demoLogin" data-p="76451208"><span class="avatar sm">MD</span><span><b>Moussa Diarra</b><small>76 45 12 08, compte vérifié</small></span>${ic('chev', 'sm')}</button><button class="gz-demo1-b" data-a="p_demoLogin" data-p="76901438"><span class="avatar sm">HT</span><span><b>Hawa Touré</b><small>76 90 14 38, dossier en attente</small></span>${ic('chev', 'sm')}</button><p class="gz-demo1-n">Ou saisissez un autre numéro : le code SMS <b class="num">2580</b> est rempli pour vous.</p></div>`;
  return gzoShell('partner', 'login', { inner, key: 'p-login', back: 'welcome', step: paStep('login'), icon: ic('phone', 'lg'),
    say: 'Écrivez votre numéro de téléphone, huit chiffres. Puis touchez le bouton rouge pour recevoir un code par SMS.',
    cta: '<button class="btn gz-btn red block" data-a="p_sendOtp">Recevoir le code par SMS</button>' });
};

/* étapes du dossier Pilote : contenu d'origine (champs, contrôles), nouvelle coque */
const GZO_P = {
  otp: ['sms', 'Écrivez le code à quatre chiffres reçu par SMS. Dans cette démonstration, le code est 2 5 8 0.'],
  id: ['idcard', 'Prenez un selfie, puis écrivez votre prénom, votre nom et votre date de naissance, comme sur votre pièce d’identité.'],
  veh: ['moto', 'Choisissez la marque de votre moto, écrivez la plaque, et dites si la moto est à vous ou louée.'],
  docs: ['camera', 'Photographiez vos quatre documents : pièce d’identité, permis, carte grise et assurance.'],
  agency: ['building', 'Choisissez une agence GOZEN, puis un jour et une heure pour faire vérifier votre dossier.'],
  terms: ['shield', 'Lisez les cinq engagements du Pilote. Cochez les deux cases, puis touchez Accepter.'],
  pin: ['lock', 'Choisissez un code secret de quatre chiffres. Il ouvre l’application et confirme vos retraits.'],
};
const gzoPWrap = (orig, scr) => function () {
  const html = orig(); const pt = gzoParts(html); if (!pt) return html;
  const [i, say] = GZO_P[scr];
  return gzoShell('partner', scr, { ...pt, back: PA_BACK[scr] || 'login', step: paStep(scr), icon: ic(i, 'lg'), say, cls: scr === 'pin' ? 'gzo-padscr' : '',
    foot: scr === 'pin' ? '<p class="simnote">Maquette · code gardé dans ce navigateur</p>' : undefined });
};
pOtp = gzoPWrap(pOtp, 'otp');
pIdStep = gzoPWrap(pIdStep, 'id');
pVehStep = gzoPWrap(pVehStep, 'veh');
pDocsStep = gzoPWrap(pDocsStep, 'docs');
pAgencyStep = gzoPWrap(pAgencyStep, 'agency');
pTermsStep = gzoPWrap(pTermsStep, 'terms');
pPinStep = gzoPWrap(pPinStep, 'pin');

pBioStep = function () {
  const ios = paIOS();
  const inner = `<div class="gzo-bioart ${ios ? 'face' : 'finger'}" aria-hidden="true"><span class="gzo-bioart-ring"></span><span class="gzo-bioart-ic">${gzoBioIcon()}</span></div>
  <h1 class="gz-h1 c">${ios ? 'Ouvrez l’application d’un regard' : 'Ouvrez l’application d’un toucher'}</h1>
  <p class="gz-sub c">Plus rapide que le code PIN, et tout aussi sûr. Vous pouvez aussi le faire plus tard.</p>
  <ul class="gzo-points">${[['lock', 'Sans taper de code'], ['wallet', 'Vous seul confirmez vos retraits'], ['phone', 'Rien ne quitte votre téléphone']].map(([i, t]) => `<li><span aria-hidden="true">${ic(i, 'sm')}</span>${t}</li>`).join('')}</ul>`;
  return gzoShell('partner', 'bio', { inner, back: 'pin', step: paStep('bio'), cls: 'gzo-center',
    say: ios ? 'Activez Face ID pour ouvrir l’application en regardant votre téléphone. Ou choisissez Plus tard.' : 'Activez l’empreinte pour ouvrir l’application en posant le doigt. Ou choisissez Plus tard.',
    cta: `<button class="btn gz-btn red block" data-a="p_bioSetup" data-v="on">${ios ? 'Activer Face ID' : 'Activer l’empreinte'}</button><button class="btn gz-btn ghost block gzo-later" data-a="p_bioSetup" data-v="off">Plus tard</button>` });
};

const gzoPUnlock = pUnlock;
pUnlock = function (lockMode) {
  const id = lockMode ? PU().current : pa().pendingId; const html = gzoPUnlock(lockMode); const p = byId(S.partners, id); if (!p) return html;
  const bio = pProfOf(p).bio !== false;
  const pt = gzoParts(html, inn => {
    if (!bio) return; inn.querySelector('.pv-dots4')?.insertAdjacentHTML('beforebegin', `<button class="gzo-biobtn" data-a="p_unlockBio">${gzoBioIcon()}<span>Ouvrir avec ${paIOS() ? 'Face ID' : 'l’empreinte'}</span></button><p class="gzo-or sm"><span>ou tapez votre code PIN</span></p>`);
  });
  if (!pt) return html;
  return gzoShell('partner', 'unlock', { ...pt, back: 'login', noBack: lockMode, key: lockMode ? 'p-lock' : 'p-au-unlock', step: lockMode ? null : paStep('unlock'), cls: 'gzo-padscr gzo-unl',
    say: bio ? `Regardez votre téléphone ou touchez le bouton ${paIOS() ? 'Face ID' : 'empreinte'}. Vous pouvez aussi taper votre code PIN.` : 'Tapez votre code PIN à quatre chiffres.',
    foot: lockMode ? '<p class="simnote">Maquette · verrouillage après 5 minutes d’inactivité</p>' : simNote() });
};

/* ================================================================ FEUILLE BIOMÉTRIQUE ================================================================
   Client et Pilote : nouveau dessin. GOZEN Control garde la sienne (clé d'accès).
   Mêmes actions et mêmes repères que sec.js (bioFace, data-hold, bioPinOk, vidéo data-keep) : la caméra n'enregistre rien. */
const gzoBioSheet = bioSheetHTML;
bioSheetHTML = function (app, purpose, dark) {
  if (app !== 'client' && app !== 'partner') return gzoBioSheet(app, purpose, dark);
  const u = bioUI(app); const mode = bioModeOf(app); const ph = u.bioPhase || 'idle'; const ios = S.ui.os !== 'android';
  const faceName = ios ? 'Face ID' : 'Visage';
  if (u.bioPin && ph !== 'ok') return `<div class="gzo-bio" data-ph="pin"><span class="gzo-bio-glyph" aria-hidden="true">${ic('lock', 'lg')}</span><h2 class="gzo-bio-t">Valider avec le code PIN</h2><p class="gzo-bio-p">${esc(purpose)}</p>
    <label class="bio-pin gzo-bio-pin"><span class="sr">Code PIN à 4 chiffres</span><input id="bio-pin-${app}" class="num" type="password" inputmode="numeric" autocomplete="one-time-code" maxlength="4" placeholder="••••" value="2580" aria-describedby="bio-pin-h-${app}"></label>
    <p class="gzo-bio-h" id="bio-pin-h-${app}">${u.bioPinErr ? '<b>Code incorrect.</b> ' : ''}Code de démonstration : 2580.</p>
    <button class="btn gz-btn red block" data-a="bioPinOk" data-app="${app}">Valider</button>
    <div class="gzo-bio-alt"><button class="gzo-textbtn" data-a="bioPinBack" data-app="${app}">Réessayer la biométrie</button><button class="gzo-textbtn" data-a="bioCancel" data-app="${app}">Annuler</button></div></div>`;
  const tabs = `<div class="gzo-bio-tabs" role="tablist" aria-label="Méthode biométrique">${[['face', faceName], ['finger', 'Empreinte']].map(([k, l]) => `<button role="tab" aria-selected="${mode === k}" data-a="bioMode" data-app="${app}" data-v="${k}" ${ph === 'scan' ? 'disabled' : ''}>${k === 'face' ? GZO_FACE : FP_SVG}<span>${l}</span></button>`).join('')}</div>`;
  const title = ph === 'ok' ? 'C’est bien vous' : mode === 'face' ? (ph === 'scan' ? 'Regardez l’écran' : `Confirmer avec ${faceName}`) : (u.bioHold ? 'Gardez le doigt posé' : 'Posez votre doigt');
  const ring = `<svg class="gzo-bio-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56"/><circle class="p" cx="60" cy="60" r="56" pathLength="1"/></svg>`;
  const face = `<div class="gzo-bio-cam ph-${ph}${u.bioCam === 'on' ? ' is-live' : ''}">${ring}<span class="gzo-bio-view">${u.bioCam === 'on' ? `<video class="bio-video" data-keep="bio-video-${app}" autoplay muted playsinline></video>` : FACE_SVG}${ph === 'scan' ? '<span class="gzo-bio-scan" aria-hidden="true"></span>' : ''}</span>${ph === 'ok' ? `<span class="gzo-bio-ok">${ic('check', 'lg')}</span>` : ''}</div>
    <p class="gzo-bio-h">${ph === 'idle' ? 'Tenez le téléphone face à vous, à environ 30 cm.' : ph === 'scan' ? (u.bioCam === 'on' ? 'Caméra frontale active. Rien n’est enregistré.' : 'Caméra indisponible : visage simulé pour la démonstration.') : 'Visage reconnu.'}</p>
    ${ph === 'idle' ? `<button class="btn gz-btn red block" data-a="bioFace" data-app="${app}">Lancer ${faceName}</button>` : ''}`;
  const finger = `<button type="button" class="gzo-bio-fp ph-${ph}${u.bioHold ? ' is-hold' : ''}" data-hold="${app}" aria-label="Capteur d’empreinte : maintenez appuyé pour valider">${ring}<span class="gzo-bio-view">${ph === 'ok' ? ic('check', 'lg') : FP_SVG}</span></button>
    <p class="gzo-bio-h">${ph === 'ok' ? 'Empreinte reconnue.' : u.bioHold ? 'Lecture en cours, ne bougez pas.' : 'Appuyez sur le rond et gardez le doigt environ une seconde.'}${u.bioFail && ph !== 'ok' ? ' <b>Doigt levé trop tôt, réessayez.</b>' : ''}</p>`;
  return `<div class="gzo-bio" data-ph="${ph}" data-mode="${mode}">${tabs}<h2 class="gzo-bio-t" aria-live="polite">${title}</h2><p class="gzo-bio-p">${esc(purpose)}</p>${mode === 'face' ? face : finger}
    ${ph !== 'ok' ? `<div class="gzo-bio-alt"><button class="gzo-textbtn" data-a="bioPinOpen" data-app="${app}" ${ph === 'scan' ? 'disabled' : ''}>Utiliser le code PIN</button><button class="gzo-textbtn" data-a="bioCancel" data-app="${app}">Annuler</button></div>` : ''}
    <p class="gzo-bio-legal">Biométrie simulée. En production, le système du téléphone s’en charge ; aucune donnée biométrique ne quitte l’appareil.</p></div>`;
};
