/* GOZEN Client — application des particuliers et entreprises. */
'use strict';

function statusBar(theme = '') { return `<div class="statusbar ${theme}" aria-hidden="true"><span class="sb-t">9:41</span><span class="sb-r sb-ios"><svg width="18" height="11" viewBox="0 0 18 11" fill="currentColor"><rect y="7" width="3" height="4" rx="1"/><rect x="5" y="5" width="3" height="6" rx="1"/><rect x="10" y="2.5" width="3" height="8.5" rx="1"/><rect x="15" width="3" height="11" rx="1"/></svg><svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3" fill="none" stroke="currentColor" opacity=".5"/><rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor"/><rect x="23.5" y="4" width="2" height="4" rx="1" fill="currentColor" opacity=".5"/></svg></span><span class="sb-r sb-and"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M1 8.5a16 16 0 0 1 22 0L12 21z" opacity=".95"/></svg><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M22 2v20H2z"/></svg><svg width="9" height="15" viewBox="0 0 9 15" fill="currentColor"><rect x="2.5" width="4" height="1.6" rx=".6"/><rect y="1.2" width="9" height="13.8" rx="2"/></svg><b>100%</b></span></div>`; }
const C = () => S.ui.client;
const refCode = () => client().name.split(' ')[0].toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '') + '-' + client().id.slice(2) + 'K';
const ORDER_STEPS = ['Service', 'Collecte', 'Destination', 'Détails', 'Véhicule', 'Estimation', 'Paiement', 'Confirmation'];
const unread = to => S.notifs.filter(n => n.to === to && !n.read).length;
const stars = (n, size = 'sm') => `<span class="stars" aria-label="Note ${String(n).replace('.', ',')} sur 5">${[1, 2, 3, 4, 5].map(i => `<svg class="i ${size}" viewBox="0 0 24 24" style="fill:${i <= Math.round(n) ? 'currentColor' : 'none'}">${ICONS.star}</svg>`).join('')}</span>`;

R.client = function () {
  const u = C(); let scr = u.screen;
  if (!u.authed && !['welcome', 'login', 'otp', 'signup'].includes(scr)) scr = u.screen = 'welcome';
  if (u.authed && u.locked) return lockScreen('client', client().name.split(' ')[0], false) + (u.sheet ? cSheet(u.sheet) : '');
  const body = {
    welcome: cWelcome, login: cLogin, otp: cOtp, signup: cSignup, home: cHome, services: cServices, order: cOrder, track: cTrack,
    orders: cOrders, loyalty: cLoyalty, profile: cProfile, notifs: () => notifScreen('client', 'c_go', 'home'),
  }[scr]?.() || cHome();
  const tabs = ['home', 'orders', 'loyalty', 'profile'].includes(scr) ? cTabbar(scr) : '';
  return body + tabs + (u.sheet ? cSheet(u.sheet) : '');
};

function cTabbar(cur) {
  const t = [['home', 'home', 'Accueil'], ['orders', 'list', 'Commandes'], ['loyalty', 'gift', 'Fidélité'], ['profile', 'user', 'Profil']];
  return `<nav class="tabbar" aria-label="Navigation GOZEN Client">${t.map(([k, i, l]) => `<button data-a="c_go" data-s="${k}" ${cur === k ? 'aria-current="page"' : ''}>${ic(i)}${l}</button>`).join('')}</nav>`;
}
const backHead = (title, act = 'c_go', s = 'home', extra = '') => `<div class="row pad" style="padding-top:4px;padding-bottom:10px"><button class="ico navy" style="width:40px;height:40px;border-radius:12px;background:#fff;box-shadow:var(--sh-1)" data-a="${act}" data-s="${s}" aria-label="Retour">${ic('back')}</button><h2 class="h2 grow">${title}</h2>${extra}</div>`;

/* ---------- inscription / connexion ---------- */
function cWelcome() {
  return statusBar('burg') + `<div class="scroll" data-key="c-welcome" style="background:var(--burgundy);color:#fff;display:flex;flex-direction:column">
  <div style="padding:24px 24px 0">${logoMark(52, '#7A1828')}</div>
  <svg viewBox="0 0 360 300" width="100%" style="margin-top:10px" aria-hidden="true">
    <path d="M-10 250 C 80 200, 140 280, 230 220 S 340 170, 380 190" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="34" stroke-linecap="round"/>
    <path d="M-10 250 C 80 200, 140 280, 230 220 S 340 170, 380 190" fill="none" stroke="#C6A56B" stroke-width="2.5" stroke-dasharray="2 10" stroke-linecap="round"/>
    <g transform="translate(60 228)"><circle r="9" fill="#fff"/><circle r="3.5" fill="#941F32"/></g>
    <g transform="translate(300 182)"><path d="M0 0c-6-8-12-13-12-20a12 12 0 0 1 24 0c0 7-6 12-12 20z" fill="#D83B48" stroke="#fff" stroke-width="3"/></g>
    <g transform="translate(168 214)"><circle r="26" fill="#202A39" stroke="#fff" stroke-width="4"/><g transform="translate(-14.4 -15) scale(1.2)" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS.moto}</g></g>
    <text x="24" y="70" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="44" fill="#fff" letter-spacing="-1.5">Commandez.</text>
    <text x="24" y="116" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="44" fill="#fff" letter-spacing="-1.5" opacity=".78">Déplacez-vous.</text>
    <text x="24" y="162" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="44" fill="#C6A56B" letter-spacing="-1.5">Livrez.</text>
  </svg>
  <div style="padding:0 24px 28px;margin-top:auto">
    <p style="margin:0 0 20px;color:#F1DADE;font-size:15.5px">Moto-taxi, colis, documents et courses à Bamako, avec des partenaires vérifiés en agence.</p>
    <button class="btn block" style="background:#fff;color:var(--burgundy)" data-a="c_go" data-s="login">Créer mon compte</button>
    <button class="btn block" style="color:#fff;margin-top:8px" data-a="c_go" data-s="login">J’ai déjà un compte</button>
  </div></div>`;
}
function cLogin() {
  const u = C();
  return statusBar() + `<div class="scroll pad" data-key="c-login">${backHead('', 'c_go', 'welcome')}
  <h1 class="h1" style="margin-top:8px">Votre numéro de téléphone</h1>
  <p class="muted">Nous vous envoyons un code par SMS pour vérifier qu’il s’agit bien de vous.</p>
  <div class="field"><label for="c-phone">Numéro au Mali</label><div class="row"><span class="chip" style="height:48px;border-radius:12px;padding:0 12px;background:#fff;border:1px solid var(--line)">+223</span><input id="c-phone" class="input num" inputmode="tel" placeholder="76 12 34 56" maxlength="11" data-bind="ui.client.auth.phone" value="${esc(u.auth.phone)}" autocomplete="tel"></div></div>
  ${u.auth.err ? `<div class="err">${ic('alert', 'sm')}${esc(u.auth.err)}</div>` : ''}
  <div class="hint" style="margin-top:14px">${ic('info', 'sm')}<span>Démo : <b>76 12 34 56</b> ouvre le compte d’Aminata. Tout autre numéro crée un nouveau compte, totalement séparé.</span></div>
  </div><div class="cta-bar"><button class="btn primary block" data-a="c_sendOtp">Recevoir le code</button></div>`;
}
function cOtp() {
  const u = C();
  return statusBar() + `<div class="scroll pad" data-key="c-otp">${backHead('', 'c_go', 'login')}
  <h1 class="h1" style="margin-top:8px">Entrez le code reçu</h1>
  <p class="muted">Envoyé au +223 ${esc(u.auth.phone)}. Il expire dans 5 minutes.</p>
  <div class="field"><label for="c-otp">Code à 4 chiffres</label><input id="c-otp" class="input num" style="font-size:26px;letter-spacing:.5em;text-align:center;height:62px" inputmode="numeric" maxlength="4" data-bind="ui.client.auth.otp" value="${esc(u.auth.otp)}" autocomplete="one-time-code"></div>
  ${u.auth.err ? `<div class="err">${ic('alert', 'sm')}${esc(u.auth.err)}</div>` : ''}
  <div class="hint" style="margin-top:14px">${ic('sms', 'sm')}<span>SMS simulé : votre code GOZEN est <b>2580</b>.</span></div>
  <button class="btn ghost sm" style="margin-top:14px" data-a="c_resend">Renvoyer le code</button>
  </div><div class="cta-bar"><button class="btn primary block" data-a="c_verifyOtp">Vérifier et continuer</button></div>`;
}

function clientLogin(id, isNew) {
  requireBio('client', isNew ? 'Activez Face ID pour protéger votre compte (2e facteur)' : 'Deuxième facteur : confirmez votre identité', () => {
    C().current = id; C().authed = true; C().locked = false; C().screen = 'home'; C().auth = { phone: '', otp: '' }; C().active = null; C().draft = null;
    S.sec.sessions.unshift({ id: seq('SE'), who: client().name, app: 'GOZEN Client', device: 'Android · Bamako', ts: now(), method: 'OTP SMS + Face ID' });
    commit(); toast('client', `Bienvenue ${esc(client().name.split(' ')[0])}. Session sécurisée.`);
  });
}
function cSignup() {
  const s = C().signup;
  return statusBar() + `<div class="scroll pad" data-key="c-signup">${backHead('', 'c_go', 'login')}
  <h1 class="h1" style="margin-top:8px">Créons votre compte</h1><p class="muted">Numéro vérifié : +223 ${esc(C().auth.phone)}. Ce compte est personnel et séparé de tous les autres.</p>
  <div class="field"><label for="su-f">Prénom</label><input id="su-f" class="input" data-bind="ui.client.signup.first" value="${esc(s.first)}" autocomplete="given-name"></div>
  <div class="field"><label for="su-l">Nom</label><input id="su-l" class="input" data-bind="ui.client.signup.last" value="${esc(s.last)}" autocomplete="family-name"></div>
  ${s.err ? `<div class="err">${ic('alert', 'sm')}${esc(s.err)}</div>` : ''}
  <div class="hint" style="margin-top:12px">${ic('shield', 'sm')}<span>Étape suivante : activation de Face ID ou de l’empreinte, demandée à chaque connexion et pour les paiements.</span></div>
  </div><div class="cta-bar"><button class="btn primary block" data-a="c_signup">Créer mon compte</button></div>`;
}

/* ---------- accueil ---------- */
function cHome() {
  const me = client(); const act = S.missions.find(m => m.clientId === cid() && (ACTIVE.includes(m.status) || m.status === 'open'));
  const recent = S.missions.filter(m => m.clientId === cid() && ['done', 'cancelled'].includes(m.status)).slice(0, 3);
  const n = unread('client:' + cid()); const promo = S.settings.promos.find(p => p.active);
  const svcs = Object.entries(SERVICES);
  return statusBar() + `<div class="scroll" data-key="c-home">
  <div class="c-top row between"><div class="row" style="gap:8px">${logoMark(30)}${wordmark('var(--burgundy)', 20)}</div>
  <button class="ico navy" style="background:#fff;box-shadow:var(--sh-1);position:relative" data-a="c_go" data-s="notifs" aria-label="Notifications, ${n} non lues">${ic('bell')}${n ? `<span style="position:absolute;top:6px;right:7px;width:9px;height:9px;border-radius:50%;background:var(--coral);border:2px solid #fff"></span>` : ''}</button></div>
  <div class="pad" style="margin-top:14px"><div class="c-hero">
    <div class="small" style="color:#F1DADE;display:flex;gap:6px;align-items:center">${ic('pin', 'sm')} ACI 2000, Bamako</div>
    <h1 class="h-display" style="font-size:30px;margin:6px 0 16px">Bonjour ${esc(me.name.split(' ')[0])}, on vous emmène où ?</h1>
    <button class="searchbar" data-a="c_quickRide">${ic('search')}<span class="grow">Où souhaitez-vous aller ?</span><span class="chip brand">Moto-taxi</span></button>
  </div></div>
  ${act ? `<div class="pad" style="margin-top:14px"><button class="card row" style="width:100%;text-align:left;border:1.5px solid var(--burgundy-100)" data-a="c_track" data-id="${act.id}"><span class="ico">${ic(SERVICES[act.service].icon)}</span><span class="grow"><b class="h3">${STAGE_LABEL[act.status]}</b><br><span class="small muted">${act.id} · ${zoneName(act.to)}${act.status !== 'open' ? ` · arrivée <span data-eta="${act.id}">${etaMin(remainingKm(act))} min</span>` : ''}</span></span>${ic('chev')}</button></div>` : ''}
  <div class="pad"><div class="sec"><h2 class="h2">Nos services</h2><button class="link" data-a="c_go" data-s="services">Tout voir</button></div>
  <div class="svc-grid">${svcs.map(([k, s]) => `<button class="svc" data-a="c_start" data-svc="${k}"><span class="ico">${ic(s.icon)}</span>${s.short}</button>`).join('')}<button class="svc" data-a="c_go" data-s="services"><span class="ico navy">${ic('grid')}</span>Catalogue</button></div>
  ${promo ? `<div class="promo" style="margin-top:16px"><span class="ico champ" style="width:46px;height:46px">${ic('tag')}</span><div class="grow"><b>${promo.desc}</b><div class="small" style="color:#C9D0DB;margin-top:2px">Code <code>${promo.code}</code> à saisir à l’estimation</div></div></div>` : ''}
  <div class="sec"><h2 class="h2">Adresses favorites</h2><button class="link" data-a="c_sheet" data-t="addresses">Gérer</button></div>
  <div class="fav-row">${[['home', 'Maison', 'aci'], ['building', 'Bureau', 'centre'], ['heart', 'Chez maman', 'badalabougou']].map(([i, l, z]) => `<button class="fav" data-a="c_fav" data-z="${z}"><span class="ico" style="width:34px;height:34px">${ic(i, 'sm')}</span><span><b>${l}</b><br><span class="muted tiny">${zoneName(z)}</span></span></button>`).join('')}</div>
  <div class="sec"><h2 class="h2">Commandes récentes</h2><button class="link" data-a="c_go" data-s="orders">Historique</button></div>
  <div class="list">${recent.map(orderRow).join('') || `<div class="empty">Aucune commande pour l’instant.</div>`}</div>
  <div style="height:24px"></div></div></div>`;
}
function orderRow(m) {
  const st = m.status === 'done' ? '<span class="chip ok">Terminée</span>' : m.status === 'cancelled' ? '<span class="chip bad">Annulée</span>' : `<span class="chip info">${STAGE_LABEL[m.status]}</span>`;
  return `<button class="li" data-a="c_track" data-id="${m.id}"><span class="ico">${ic(SERVICES[m.service].icon)}</span><span class="grow"><b class="small">${SERVICES[m.service].name}</b><br><span class="tiny muted">${zoneName(m.from)} vers ${zoneName(m.to)} · ${dmy(m.createdAt)}</span><br><b class="small num">${fcfa(m.price)}</b></span>${st}</button>`;
}
function cServices() {
  return statusBar() + `<div class="scroll" data-key="c-svc">${backHead('Catalogue des services')}<div class="pad"><p class="muted small" style="margin-top:0">Prix estimé avant validation, en FCFA. Aucun frais caché.</p>
  <div class="list">${Object.entries(SERVICES).map(([k, s]) => `<button class="li" data-a="c_start" data-svc="${k}"><span class="ico">${ic(s.icon)}</span><span class="grow"><b>${s.name}</b><br><span class="small muted">${s.desc}</span></span><span class="small" style="text-align:right">dès<br><b class="num">${fcfa(r50(S.settings.tariffs[k].base + S.settings.tariffs[k].perKm * 1.5))}</b></span></button>`).join('')}</div><div style="height:24px"></div></div></div>`;
}

/* ---------- parcours de commande en 8 étapes ---------- */
function cOrder() {
  const d = C().draft; const st = d.step; const svc = SERVICES[d.service];
  const head = `<div class="pad" style="padding-top:4px"><div class="row"><button class="ico navy" style="background:#fff;box-shadow:var(--sh-1)" data-a="c_back" aria-label="Étape précédente">${ic('back')}</button><div class="grow"><div class="tiny muted">Étape ${st} sur 8 · ${svc.name}</div><h2 class="h2">${['Choisissez un service', 'Où récupérer ?', 'Où aller ?', 'Informations utiles', 'Type de transport', 'Estimation du prix', 'Moyen de paiement', 'Vérifiez et confirmez'][st - 1]}</h2></div><button class="small muted" data-a="c_go" data-s="home">Fermer</button></div>
  <div class="steps-bar" aria-hidden="true">${ORDER_STEPS.map((_, i) => `<i class="${i < st ? 'on' : ''}"></i>`).join('')}</div></div>`;
  let body = '', cta = 'Continuer', ctaDis = false;
  const opt = (on, act, attrs, icon, title, sub, right = '') => `<button class="opt" role="radio" aria-checked="${on}" data-a="${act}" ${attrs}>${icon ? `<span class="ico">${ic(icon)}</span>` : ''}<span class="grow"><b>${title}</b>${sub ? `<br><span class="small muted">${sub}</span>` : ''}</span>${right}<span class="radio"></span></button>`;
  if (st === 1) body = Object.entries(SERVICES).map(([k, s]) => opt(d.service === k, 'c_set', `data-k="service" data-v="${k}"`, s.icon, s.name, s.desc)).join('');
  if (st === 2) {
    body = opt(d.from === 'aci', 'c_set', 'data-k="from" data-v="aci"', 'navi', 'Ma position actuelle', 'ACI 2000 · précision 15 m') + `<div class="sec" style="margin-top:10px"><span class="h3">Autres quartiers</span></div>` +
      Object.entries(ZONES).filter(([k]) => k !== 'aci' && S.settings.served[k]).map(([k, z]) => opt(d.from === k, 'c_set', `data-k="from" data-v="${k}"`, 'pin', z.name, z.bank === 'N' ? 'Rive gauche' : 'Rive droite')).join('');
    ctaDis = !d.from;
  }
  if (st === 3) {
    const q = (C().search || '').toLowerCase();
    const list = Object.entries(ZONES).filter(([k, z]) => k !== d.from && S.settings.served[k] && z.name.toLowerCase().includes(q));
    body = `<div class="field"><label for="c-dest">Rechercher un quartier</label><input id="c-dest" class="input" placeholder="Ex. Faladié" data-bind="ui.client.search" data-live value="${esc(C().search)}"></div>` +
      (list.map(([k, z]) => opt(d.to === k, 'c_set', `data-k="to" data-v="${k}"`, 'pin', z.name, km(routeKm(d.from, k)) + ' depuis ' + zoneName(d.from), `<b class="small num" style="margin-right:6px">${fcfa(quote(d.service, d.from, k, d.veh).total)}</b>`)).join('') || `<div class="empty">${ic('search')}<p>Aucun quartier desservi ne correspond à « ${esc(C().search)} ».</p></div>`);
    ctaDis = !d.to;
  }
  if (st === 4) {
    if (svc.person) body = `<div class="card flat" style="margin-bottom:14px"><div class="row"><span class="ico">${ic('helmet')}</span><div class="small">Un casque est fourni par le partenaire. Un seul passager par moto, pour votre sécurité.</div></div></div>`;
    else body = `<div class="field"><label for="r-n">Nom du destinataire</label><input id="r-n" class="input" data-bind="ui.client.draft.recName" value="${esc(d.recName)}" placeholder="Ex. Awa Diallo"></div>
      <div class="field"><label for="r-p">Téléphone du destinataire</label><input id="r-p" class="input num" inputmode="tel" data-bind="ui.client.draft.recPhone" value="${esc(d.recPhone)}" placeholder="76 00 11 22"></div>
      <div class="field"><label>Taille de l’envoi</label><div class="seg" role="radiogroup">${[['s', 'Petit'], ['m', 'Moyen'], ['l', 'Grand']].map(([k, l]) => `<button data-a="c_set" data-k="size" data-v="${k}" aria-pressed="${d.size === k}">${l}</button>`).join('')}</div></div>`;
    if (d.service === 'courses') body += `<div class="field"><label for="r-b">Budget maximum des achats</label><input id="r-b" class="input num" inputmode="numeric" data-bind="ui.client.draft.budget" value="${esc(d.budget)}" placeholder="Ex. 6 000"></div>`;
    body += `<div class="field"><label for="r-note">${d.service === 'courses' ? 'Liste des achats' : 'Message pour le partenaire'}</label><textarea id="r-note" class="input" data-bind="ui.client.draft.note" placeholder="${d.service === 'courses' ? 'Pain, lait, 2 kg de riz…' : 'Ex. portail bleu après la pharmacie'}">${esc(d.note)}</textarea></div>`;
    if (d.err) body += `<div class="err">${ic('alert', 'sm')}${esc(d.err)}</div>`;
  }
  if (st === 5) body = vehiclesFor(d.service).map(v => opt(d.veh === v, 'c_set', `data-k="veh" data-v="${v}"`, v === 'tri' ? 'box' : 'moto', VEHICLES[v].name, VEHICLES[v].desc, `<b class="small num" style="margin-right:6px">${fcfa(quote(d.service, d.from, d.to, v).total)}</b>`)).join('');
  if (st === 6) {
    const q = quote(d.service, d.from, d.to, d.veh, d.promo || '');
    body = `<div class="mapbox" style="height:170px;margin-bottom:14px">${mapSVG({ mission: { from: d.from, to: d.to, status: 'open', id: 'preview' }, aspect: 350 / 170, pxWidth: 350 })}</div>
    <div class="card"><div class="small muted">${zoneName(d.from)} vers ${zoneName(d.to)} · ${km(q.km)} · environ ${etaMin(q.km)} min</div>
    <div class="price-big num" style="margin:4px 0 8px">${fcfa(q.total)}</div>
    <div class="kv"><span>Prise en charge</span><b>${fcfa(q.base)}</b></div><div class="kv"><span>Distance (${km(q.km)})${d.veh !== 'std' ? ', ' + VEHICLES[d.veh].name.toLowerCase() : ''}</span><b>${fcfa(q.dist)}</b></div>
    ${q.urgent ? `<div class="kv"><span>Priorité express</span><b>${fcfa(q.urgent)}</b></div>` : ''}${q.disc ? `<div class="kv"><span>Code ${q.promo}</span><b style="color:var(--ok)">−${fcfa(q.disc)}</b></div>` : ''}</div>
    <div class="field" style="margin-top:14px"><label for="promo">Code promo</label><div class="row"><input id="promo" class="input" style="text-transform:uppercase" data-bind="ui.client.promoInput" value="${esc(C().promoInput)}" placeholder="Ex. BIENVENUE"><button class="btn dark sm" data-a="c_promo">Appliquer</button></div></div>
    ${d.err ? `<div class="err">${ic('alert', 'sm')}${esc(d.err)}</div>` : ''}<p class="tiny muted">Le prix est fixé à la confirmation. Il ne change pas en cas d’embouteillage.</p>`;
  }
  if (st === 7) body = Object.entries(PAYMENTS).map(([k, p]) => opt(d.pay === k, 'c_set', `data-k="pay" data-v="${k}"`, p.icon, p.name, k === 'orange' ? '+223 76 •• •• 56 · solde suffisant' : k === 'moov' ? 'Associer un compte' : k === 'cash' ? 'Payez le partenaire à l’arrivée' : 'Visa, Mastercard')).join('') + `<div class="hint">${ic('info', 'sm')}<span>Maquette : aucun paiement réel n’est effectué.</span></div>`;
  if (st === 8) {
    const q = quote(d.service, d.from, d.to, d.veh, d.promo || '');
    body = `<div class="card"><div class="row"><span class="ico">${ic(svc.icon)}</span><div class="grow"><b>${svc.name}</b><div class="small muted">${VEHICLES[d.veh].name}</div></div></div><div class="divider"></div>
    <div class="timeline"><div class="tl done"><span class="b">${ic('check', 'sm')}</span><div><div class="tiny muted">Collecte</div><div class="t">${zoneName(d.from)}</div></div></div><div class="tl cur"><span class="b"></span><div><div class="tiny muted">Destination</div><div class="t">${zoneName(d.to)}</div></div></div></div>
    <div class="divider"></div>${svc.person ? '' : `<div class="kv"><span>Destinataire</span><b>${esc(d.recName || '—')}</b></div>`}<div class="kv"><span>Paiement</span><b>${PAYMENTS[d.pay].name}</b></div><div class="kv"><span>Distance</span><b>${km(q.km)}</b></div><div class="kv"><span>Total à payer</span><b style="font-size:18px">${fcfa(q.total)}</b></div></div>
    <p class="tiny muted" style="margin-top:12px">En confirmant, vous acceptez les conditions de transport GOZEN. Annulation gratuite tant qu’aucun partenaire n’a accepté.</p>`;
    cta = d.pay === 'cash' ? 'Confirmer la commande' : `Confirmer et payer ${fcfa(q.total)}`;
  }
  return statusBar() + head + `<div class="scroll pad" data-key="c-order-${st}">${body}<div style="height:12px"></div></div><div class="cta-bar"><button class="btn primary block" data-a="${st === 8 ? 'c_confirm' : 'c_next'}" ${ctaDis ? 'disabled' : ''}>${cta}</button></div>`;
}

/* ---------- suivi en temps réel ---------- */
const CLIENT_STEPS = m => SERVICES[m.service].person
  ? [['open', 'Commande confirmée'], ['accepted', 'Partenaire trouvé'], ['to_pickup', 'En route vers vous'], ['picked', 'Course commencée'], ['delivering', 'En route vers la destination'], ['done', 'Arrivé']]
  : [['open', 'Commande confirmée'], ['accepted', 'Partenaire trouvé'], ['to_pickup', 'En route vers la collecte'], ['picked', 'Colis récupéré'], ['delivering', 'En livraison'], ['done', 'Livré']];
const RANK = { open: 0, accepted: 1, to_pickup: 2, at_pickup: 2, picked: 3, delivering: 4, at_dest: 4, done: 5 };
function cTrack() {
  const m = byId(S.missions, C().active);
  if (!m || m.clientId !== cid()) return cHome(); // isolation : un client ne voit que ses propres commandes
  const svc = SERVICES[m.service]; const p = m.partnerId && byId(S.partners, m.partnerId);
  const head = `<div class="row pad" style="position:absolute;top:50px;left:0;right:0;z-index:4"><button class="ico navy" style="background:#fff;box-shadow:var(--sh-2)" data-a="c_go" data-s="home" aria-label="Retour à l’accueil">${ic('back')}</button><span class="grow"></span><span class="chip" style="background:#fff;box-shadow:var(--sh-1)">${m.id}</span></div>`;
  if (m.status === 'open') {
    return statusBar() + `<div class="scroll pad" data-key="c-wait" style="text-align:center">${backHead('Suivi de commande')}
    <div class="radar"><div class="core">${ic(svc.icon, 'lg')}</div></div>
    <h1 class="h1">Recherche d’un partenaire</h1><p class="muted">Votre demande est visible par les partenaires vérifiés autour de ${zoneName(m.from)}. Cela prend en général moins de 2 minutes.</p>
    <div class="card" style="text-align:left;margin:16px 0"><div class="kv"><span>${svc.name}</span><b>${fcfa(m.price)}</b></div><div class="kv"><span>Trajet</span><b>${zoneName(m.from)} vers ${zoneName(m.to)}</b></div><div class="kv"><span>Paiement</span><b>${PAYMENTS[m.payment].name}</b></div></div>
    <div class="hint" style="text-align:left">${ic('info', 'sm')}<span>Démo : ouvrez <b>GOZEN Partner</b> (vue Client + Partenaire) et acceptez la mission ${m.id}, ou laissez un partenaire de démonstration la prendre.</span></div>
    <button class="btn dark block" style="margin-top:12px" data-a="c_botAccept" data-id="${m.id}">Laisser un partenaire de démo accepter</button>
    <button class="btn light block" style="margin-top:8px" data-a="c_cancel" data-id="${m.id}">Annuler la commande</button><div style="height:20px"></div></div>`;
  }
  if (m.status === 'cancelled') return statusBar() + `<div class="scroll pad" data-key="c-cx">${backHead('Commande ' + m.id)}<div class="empty"><span class="ico">${ic('x')}</span><h2 class="h2">Commande annulée</h2><p>${m.cancelBy === 'client' ? 'Vous avez annulé cette commande.' : esc(m.cancelReason || 'Annulée par GOZEN.')} ${m.payment !== 'cash' ? 'Le remboursement de ' + fcfa(m.price) + ' est envoyé sur ' + PAYMENTS[m.payment].name + ' (simulé).' : ''}</p></div><button class="btn primary block" data-a="c_start" data-svc="${m.service}">Commander à nouveau</button></div>`;
  if (m.status === 'done') return cDone(m);
  const r = remainingKm(m); const rank = RANK[m.status];
  const title = { accepted: `${p.first} a accepté`, to_pickup: svc.person ? `${p.first} arrive vers vous` : `${p.first} va chercher votre envoi`, at_pickup: `${p.first} est sur place`, picked: svc.person ? 'Course en cours' : 'Envoi récupéré', delivering: svc.person ? 'En route' : 'En livraison', at_dest: 'Arrivé à destination' }[m.status];
  return statusBar() + `<div class="scroll" data-key="c-track" style="position:relative">${head}
  <div class="mapbox map-full">${mapSVG({ mission: m, aspect: 370 / 330, pxWidth: 370 })}</div>
  <div class="stagecard">
    <div class="row between"><div><div class="small muted">${title}</div><div class="h-display num" style="font-size:34px"><span data-eta="${m.id}">${etaMin(r)} min</span></div></div><div style="text-align:right"><div class="small muted">Distance restante</div><b class="num" data-km="${m.id}">${km(r)}</b></div></div>
    ${m.status === 'at_dest' && !svc.person ? `<div class="card" style="background:var(--burgundy-50);box-shadow:none;margin-top:12px;text-align:center"><div class="small">Code de réception à donner au partenaire</div><div class="code-big num">${m.otp}</div><div class="tiny muted">Ne le communiquez qu’une fois l’envoi en main.</div></div>` : ''}
    <div class="card flat row" style="margin-top:14px"><div class="avatar">${initials(p.name)}</div><div class="grow"><b>${esc(p.name)}</b><div class="small muted">${stars(p.rating)} ${String(p.rating).replace('.', ',')} · ${p.reviews} avis</div><div class="tiny muted">${esc(p.vehicle.model)} · <b>${esc(p.vehicle.plate)}</b> · Partenaire vérifié</div></div></div>
    <div class="row" style="margin-top:10px"><button class="btn light sm grow" data-a="c_call">${ic('phone', 'sm')}Appeler</button><button class="btn light sm grow" data-a="c_sheet" data-t="chat">${ic('chat', 'sm')}Message${m.chat.length ? ` (${m.chat.length})` : ''}</button><button class="btn light sm" data-a="c_share" aria-label="Partager le suivi">${ic('share', 'sm')}</button></div>
    <h3 class="h3" style="margin:18px 0 10px">Étapes</h3>
    <div class="timeline">${CLIENT_STEPS(m).map(([k, l], i) => { const lg = m.log.find(x => RANK[x.s] === i); return `<div class="tl ${i <= rank ? 'done' : ''} ${i === rank + 1 ? 'cur' : ''}"><span class="b">${i <= rank ? ic('check', 'sm') : ''}</span><div class="grow row between"><span class="t">${l}</span><span class="tiny muted">${lg ? hhmm(lg.ts) : ''}</span></div></div>`; }).join('')}</div>
    <div class="row" style="margin-top:16px"><button class="btn ghost sm grow" data-a="c_sheet" data-t="support">${ic('help', 'sm')}Assistance</button>${rank < 3 ? `<button class="btn light sm grow" data-a="c_cancel" data-id="${m.id}">Annuler</button>` : ''}</div>
    <p class="tiny muted" style="margin-top:12px">Position GPS simulée et accélérée pour la démonstration. Le suivi s’arrête à la fin de la mission.</p>
  </div></div>`;
}
function cDone(m) {
  const p = byId(S.partners, m.partnerId); const svc = SERVICES[m.service]; const u = C();
  return statusBar() + `<div class="scroll" data-key="c-done">${backHead(svc.person ? 'Course terminée' : 'Livraison confirmée')}<div class="pad">
  <div class="card" style="text-align:center"><span class="ico ok" style="margin:0 auto 8px;width:56px;height:56px;border-radius:50%">${ic('check', 'lg')}</span>
  <h1 class="h1">${svc.person ? 'Vous êtes arrivé' : 'Livré à ' + esc(m.recipient.name || 'votre destinataire')}</h1><p class="muted small">${m.id} · ${dmy(m.doneAt || m.createdAt)} à ${hhmm(m.doneAt || m.createdAt)} · ${zoneName(m.to)}</p>
  ${m.pointsEarned ? `<span class="chip champ">+${m.pointsEarned} points fidélité</span>` : ''}</div>
  ${svc.person ? '' : `<h3 class="h3" style="margin:18px 0 10px">Preuves de livraison</h3>
  ${fakePhoto('drop', m)}
  <div class="card" style="margin-top:10px"><div class="kv"><span>Code de réception</span><b style="color:var(--ok)">${m.proof.code ? 'Vérifié' : 'Non requis'}</b></div><div class="kv"><span>Reçu par</span><b>${esc(m.proof.signName || m.recipient.name || 'Destinataire')}</b></div>
  <div class="small muted" style="margin-top:8px">Signature</div>${m.proof.signature ? `<img src="${m.proof.signature}" alt="Signature du destinataire" style="width:100%;height:90px;object-fit:contain;background:#fff;border-radius:12px;border:1px solid var(--line)">` : `<svg viewBox="0 0 300 70" width="100%" height="70" style="background:#fff;border-radius:12px;border:1px solid var(--line)"><path d="M20 45c20-30 30 10 45-8s15-20 25 5 20-12 30-5 10 18 25 6 25-20 40-4" fill="none" stroke="#202A39" stroke-width="2"/></svg>`}</div>`}
  <h3 class="h3" style="margin:18px 0 10px">Notez ${esc(p.first)}</h3>
  ${m.rated ? `<div class="card row">${stars(m.rating)}<span class="small muted grow">Merci, votre avis aide toute la communauté.</span></div>` : `<div class="card"><div class="row" style="justify-content:center;gap:6px">${[1, 2, 3, 4, 5].map(i => `<button data-a="c_rate" data-v="${i}" aria-label="${i} étoile${i > 1 ? 's' : ''}" style="color:${i <= u.rating ? 'var(--champ)' : '#D4CEC4'}"><svg class="i lg" viewBox="0 0 24 24" style="width:36px;height:36px;fill:currentColor;stroke:none">${ICONS.star}</svg></button>`).join('')}</div>
  <textarea class="input" style="margin-top:12px" placeholder="Un commentaire (facultatif)" data-bind="ui.client.ratingText">${esc(u.ratingText)}</textarea><button class="btn primary block" style="margin-top:10px" data-a="c_sendRating" data-id="${m.id}" ${u.rating ? '' : 'disabled'}>Envoyer mon avis</button></div>`}
  <div class="row" style="margin-top:12px"><button class="btn light sm grow" data-a="c_sheet" data-t="receipt" data-id="${m.id}">${ic('receipt', 'sm')}Reçu</button><button class="btn light sm grow" data-a="c_sheet" data-t="support">${ic('help', 'sm')}Réclamation</button></div>
  <button class="btn brand block" style="margin-top:10px" data-a="c_go" data-s="home">Retour à l’accueil</button><div style="height:24px"></div></div></div>`;
}

/* ---------- historique, fidélité, profil ---------- */
function cOrders() {
  const all = S.missions.filter(m => m.clientId === cid());
  return statusBar() + `<div class="scroll pad" data-key="c-orders"><h1 class="h1" style="margin:8px 0 14px">Mes commandes</h1>
  <div class="list">${all.map(orderRow).join('') || `<div class="empty"><span class="ico">${ic('box')}</span><p>Votre première commande apparaîtra ici.</p><button class="btn primary sm" data-a="c_start" data-svc="colis">Commander</button></div>`}</div><div style="height:20px"></div></div>`;
}
function cLoyalty() {
  const me = client(); const t = tierOf(me.points), nt = nextTier(me.points);
  const prog = nt ? (me.points - t.min) / (nt.min - t.min) : 1;
  const rewards = [['Livraison offerte (jusqu’à 1 500 FCFA)', 400], ['−50 % sur un moto-taxi', 250], ['Course express sans frais de priorité', 300], ['Bon d’achat partenaire 5 000 FCFA', 1200]];
  return statusBar() + `<div class="scroll pad" data-key="c-loy"><h1 class="h1" style="margin:8px 0 14px">GOZEN Fidélité</h1>
  <div class="tier"><div class="small" style="color:#B9C1CE">Votre niveau</div><div class="t-name">${t.n}</div><div class="row between" style="margin-top:6px"><b class="num" style="font-size:20px">${fmt(me.points)} points</b>${nt ? `<span class="small" style="color:#B9C1CE">${fmt(nt.min - me.points)} pour ${nt.n}</span>` : ''}</div>
  <div class="bar champ" style="margin-top:10px;background:rgba(255,255,255,.12)"><i style="width:${Math.round(prog * 100)}%"></i></div>
  <div class="tiers">${TIERS.map(x => `<div class="${x.n === t.n ? 'on' : ''}">${x.n}</div>`).join('')}</div></div>
  <p class="small muted">1 point pour 100 FCFA dépensés. ${t.n === 'Bronze' ? '' : 'Avantage ' + t.n + ' : support prioritaire et annulation gratuite étendue à 3 minutes.'}</p>
  <div class="sec"><h2 class="h2">Récompenses</h2></div>
  <div class="list">${rewards.map(([l, c]) => `<div class="li"><span class="ico champ">${ic('gift')}</span><span class="grow small"><b>${l}</b><br><span class="muted">${fmt(c)} points</span></span><button class="btn xs ${me.points >= c ? 'brand' : 'light'}" data-a="c_redeem" data-c="${c}" data-l="${esc(l)}" ${me.points >= c ? '' : 'disabled'}>Utiliser</button></div>`).join('')}</div>
  <div class="sec"><h2 class="h2">Parrainage</h2></div>
  <div class="card"><p class="small" style="margin-top:0">Offrez 1 000 FCFA à un proche sur sa première commande. Vous recevez 200 points quand il l’a terminée.</p><div class="row"><code class="grow" style="background:var(--ivory);padding:12px;border-radius:12px;font-weight:700;font-family:inherit;letter-spacing:.08em">${refCode()}</code><button class="btn dark sm" data-a="c_copyRef">Copier</button></div></div>
  <div class="sec"><h2 class="h2">Historique des points</h2></div>
  <div class="list">${S.missions.filter(m => m.clientId === cid() && m.status === 'done').slice(0, 5).map(m => `<div class="li small"><span class="grow">${m.id} · ${SERVICES[m.service].short}</span><b class="num" style="color:var(--ok)">+${Math.floor(m.price / 100)}</b></div>`).join('')}<div class="li small"><span class="grow">Bonus de bienvenue</span><b style="color:var(--ok)">+200</b></div></div><div style="height:24px"></div></div>`;
}
function cProfile() {
  const me = client();
  const rows = [['pin', 'Mes adresses', 'addresses'], ['wallet', 'Moyens de paiement', 'payments'], ['receipt', 'Factures et reçus', 'receipts'], ['help', 'Aide et réclamations', 'support'], ['shield', 'Confidentialité et sécurité', 'privacy'], ['gear', 'Paramètres', 'settings']];
  return statusBar() + `<div class="scroll pad" data-key="c-prof"><div class="card row" style="margin-top:8px"><div class="avatar lg">${initials(me.name)}</div><div class="grow"><b class="h2">${esc(me.name)}</b><div class="small muted num">${me.phone}</div><span class="chip champ" style="margin-top:6px">${tierOf(me.points).n} · ${fmt(me.points)} pts</span></div></div>
  <div class="list" style="margin-top:14px">${rows.map(([i, l, t]) => `<button class="li" data-a="c_sheet" data-t="${t}"><span class="ico navy">${ic(i)}</span><span class="grow">${l}</span>${ic('chev', 'sm')}</button>`).join('')}</div>
  <div class="sec"><h2 class="h2">Sécurité du compte</h2></div>
  <div class="list"><div class="li"><span class="ico ok">${ic('shield')}</span><span class="grow small"><b>Face ID et empreinte</b><br><span class="muted">Connexion et paiements confirmés par biométrie</span></span><span class="toggle" role="switch" aria-checked="true" aria-label="Biométrie"></span></div><div class="li"><span class="ico ok">${ic('lock')}</span><span class="grow small"><b>Double authentification</b><br><span class="muted">Code SMS + biométrie sur chaque nouvel appareil</span></span></div><div class="li"><span class="ico navy">${ic('eye')}</span><span class="grow small"><b>Compte isolé</b><br><span class="muted">Vos commandes, adresses et paiements ne sont visibles que par vous</span></span></div></div>
  <button class="btn light block" style="margin-top:14px" data-a="lockApp" data-app="client">${ic('lock', 'sm')}Verrouiller l’application</button>
  <button class="btn light block" style="margin-top:8px" data-a="c_logout">${ic('logout', 'sm')}Se déconnecter</button><div style="height:24px"></div></div>`;
}
function notifScreen(app, act, back) {
  const key = app === 'client' ? 'client:' + cid() : 'partner:' + S.ui.partner.current;
  const list = S.notifs.filter(n => n.to === key);
  const kindIco = { ok: 'check', warn: 'alert', info: 'bell' };
  return statusBar(app === 'partner' ? 'dark' : '') + `<div class="scroll" data-key="${app}-notifs" ${app === 'partner' ? 'style="background:var(--ivory)"' : ''}>${backHead('Notifications', act, back, list.some(n => !n.read) ? `<button class="small" style="color:var(--burgundy);font-weight:600" data-a="markRead" data-to="${key}">Tout lire</button>` : '')}<div class="pad">
  <div class="list">${list.map(n => `<div class="li" style="${n.read ? '' : 'background:#FFFDFB'}"><span class="ico ${n.kind === 'ok' ? 'ok' : n.kind === 'warn' ? 'champ' : ''}">${ic(kindIco[n.kind] || 'bell')}</span><span class="grow"><b class="small">${esc(n.title)}</b><br><span class="small muted">${esc(n.body)}</span><br><span class="tiny faint">${when(n.ts)} · ${n.channel === 'sms' ? 'SMS simulé' : 'Notification push'}</span></span>${n.read ? '' : '<i class="dot" style="color:var(--coral)"></i>'}</div>`).join('') || `<div class="empty"><span class="ico">${ic('bell')}</span><p>Rien de nouveau. Les confirmations de commande et de livraison arriveront ici.</p></div>`}</div><div style="height:20px"></div></div></div>`;
}

/* ---------- feuilles (bottom sheets) ---------- */
function cSheet(t) {
  if (t.type === 'bio') return `<div class="sheet-back"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${bioSheetHTML('client', t.purpose, false)}</div></div>`;
  const m = byId(S.missions, C().active);
  let h = '';
  if (t.type === 'chat') {
    const p = byId(S.partners, m.partnerId);
    h = `<h2 class="h2">Messages avec ${esc(p.first)}</h2><p class="tiny muted">Numéros masqués des deux côtés.</p><div class="col" style="margin:12px 0">${m.chat.map(c => `<div style="align-self:${c.from === 'client' ? 'flex-end' : 'flex-start'};max-width:80%;background:${c.from === 'client' ? 'var(--burgundy)' : '#fff'};color:${c.from === 'client' ? '#fff' : 'inherit'};padding:9px 12px;border-radius:14px;font-size:14px">${esc(c.text)}<div class="tiny" style="opacity:.7">${hhmm(c.ts)}</div></div>`).join('') || '<p class="small muted">Écrivez au partenaire, il voit le message dans son application.</p>'}</div>
    <div class="row wrap" style="gap:6px;margin-bottom:8px">${['Je suis devant le portail', 'Pouvez-vous appeler en arrivant ?', 'Merci !'].map(q => `<button class="chip" data-a="c_chat" data-text="${q}">${q}</button>`).join('')}</div>
    <div class="row"><input class="input" data-bind="ui.client.chatText" placeholder="Votre message" value="${esc(C().chatText || '')}"><button class="btn primary sm" data-a="c_chat" aria-label="Envoyer">${ic('send', 'sm')}</button></div>`;
  }
  if (t.type === 'support') h = `<h2 class="h2">Comment pouvons-nous aider ?</h2><p class="small muted">Une réclamation est transmise à l’équipe GOZEN Control et suivie jusqu’à sa résolution.</p><div class="list">${['Mon envoi est en retard', 'Le partenaire ne répond pas', 'Problème de paiement', 'Envoi endommagé', 'Objet oublié'].map(s => `<button class="li" data-a="c_ticket" data-s="${s}"><span class="grow">${s}</span>${ic('chev', 'sm')}</button>`).join('')}</div><button class="btn light block" style="margin-top:12px" data-a="c_call">${ic('phone', 'sm')}Appeler le support (7 h – 22 h)</button>`;
  if (t.type === 'receipt') {
    const r = byId(S.missions, t.id) || m;
    h = `<div class="row" style="gap:8px">${logoMark(30)}<h2 class="h2 grow">Reçu ${r.id}</h2></div><div class="card" style="margin-top:12px"><div class="kv"><span>Date</span><b>${dmy(r.createdAt)} ${hhmm(r.createdAt)}</b></div><div class="kv"><span>Service</span><b>${SERVICES[r.service].name}</b></div><div class="kv"><span>Trajet</span><b>${zoneName(r.from)} vers ${zoneName(r.to)}</b></div><div class="kv"><span>Distance</span><b>${km(r.km)}</b></div>${r.discount ? `<div class="kv"><span>Remise ${r.promo}</span><b>−${fcfa(r.discount)}</b></div>` : ''}<div class="kv"><span>Payé par ${PAYMENTS[r.payment].name}</span><b>${fcfa(r.price)}</b></div></div><p class="tiny muted">Reçu de démonstration, sans valeur fiscale. GOZEN SARL, Bamako.</p><button class="btn dark block" data-a="c_dl">Télécharger le PDF</button>`;
  }
  if (t.type === 'addresses') h = `<h2 class="h2">Mes adresses</h2><div class="list" style="margin-top:12px">${[['Maison', 'aci', 'Rue 314, porte 22'], ['Bureau', 'centre', 'Immeuble Kanaga, 3e étage'], ['Chez maman', 'badalabougou', 'Près de la mosquée']].map(([l, z, d]) => `<div class="li"><span class="ico">${ic('pin')}</span><span class="grow"><b class="small">${l}</b><br><span class="small muted">${zoneName(z)} · ${d}</span></span></div>`).join('')}</div><button class="btn ghost block" style="margin-top:12px" data-a="c_toast" data-m="Ajout d’adresse : choisissez le point sur la carte (maquette)">${ic('plus', 'sm')}Ajouter une adresse</button>`;
  if (t.type === 'payments') h = `<h2 class="h2">Moyens de paiement</h2><div class="list" style="margin-top:12px">${Object.entries(PAYMENTS).map(([k, p]) => `<div class="li"><span class="ico" style="background:${p.color}14;color:${p.color}">${ic(p.icon)}</span><span class="grow small"><b>${p.name}</b><br><span class="muted">${k === 'orange' ? 'Par défaut · +223 76 •• •• 56' : k === 'cash' ? 'Toujours disponible' : 'Non associé'}</span></span></div>`).join('')}</div>`;
  if (t.type === 'receipts') h = `<h2 class="h2">Factures et reçus</h2><div class="list" style="margin-top:12px">${S.missions.filter(x => x.clientId === cid() && x.status === 'done').map(x => `<button class="li" data-a="c_sheet" data-t="receipt" data-id="${x.id}"><span class="ico navy">${ic('receipt')}</span><span class="grow small"><b>${x.id}</b><br><span class="muted">${dmy(x.createdAt)} · ${SERVICES[x.service].short}</span></span><b class="small num">${fcfa(x.price)}</b></button>`).join('')}</div>`;
  if (t.type === 'privacy') h = `<h2 class="h2">Confidentialité</h2><div class="card col" style="margin-top:12px">${[['Partager ma position pendant une commande', true], ['Recevoir les offres par SMS', false], ['Masquer mon numéro au partenaire', true]].map(([l, v]) => `<div class="row between small"><span>${l}</span><span class="toggle" role="switch" aria-checked="${v}"></span></div>`).join('')}</div><p class="small muted">Votre position n’est utilisée que pendant une commande. Historique de trajets conservé ${S.settings.gpsRetention} jours, puis supprimé.</p><button class="btn light block" data-a="c_toast" data-m="Demande d’export de données enregistrée (maquette)">Télécharger mes données</button>`;
  if (t.type === 'settings') h = `<h2 class="h2">Paramètres</h2><div class="list" style="margin-top:12px"><div class="li"><span class="grow">Langue</span><b class="small">Français</b></div><div class="li"><span class="grow">Devise</span><b class="small">FCFA (XOF)</b></div><div class="li"><span class="grow">Version</span><b class="small">Maquette 1.0</b></div></div>`;
  if (t.type === 'paying') h = `<div style="text-align:center;padding:10px 0"><div class="radar" style="width:110px;height:110px"><div class="core" style="width:54px;height:54px">${ic('wallet')}</div></div><h2 class="h2">Validation du paiement</h2><p class="small muted">Confirmez sur votre téléphone ${PAYMENTS[C().draft.pay].name}. Simulation : la validation arrive automatiquement.</p></div>`;
  return `<div class="sheet-back" data-a="${t.type === 'paying' ? '' : 'c_closeSheet'}"><div class="sheet" role="dialog" aria-modal="true" data-a="noop"><div class="grab"></div>${h}</div></div>`;
}

/* ---------- actions ---------- */
Object.assign(A, {
  c_go: d => { C().screen = d.s; C().sheet = null; commit(); },
  c_sendOtp: () => { const v = C().auth.phone.replace(/\D/g, ''); if (v.length !== 8) { C().auth.err = 'Le numéro doit contenir 8 chiffres, sans l’indicatif +223.'; return commit(); } C().auth.err = ''; C().screen = 'otp'; commit(); toast('client', 'SMS simulé envoyé : code 2580', 'info'); },
  c_resend: () => toast('client', 'Nouveau code envoyé (simulé) : 2580', 'info'),
  c_verifyOtp: () => {
    const a = C().auth;
    if (a.otp !== '2580') { a.tries = (a.tries || 0) + 1; a.err = `Code incorrect. ${Math.max(0, 3 - a.tries)} essai(s) restant(s) avant blocage temporaire.`; S.sec.failed.unshift({ ts: now(), app: 'GOZEN Client', who: '+223 ' + a.phone, reason: 'OTP incorrect' }); if (a.tries >= 3) a.tries = 0; return commit(); }
    a.err = ''; const v = a.phone.replace(/\D/g, ''); const c = S.clients.find(x => x.phone.replace(/\D/g, '').endsWith(v));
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
  c_start: d => { C().draft = { step: 2, service: d.svc, from: 'aci', to: '', veh: 'std', pay: 'orange', size: 'm', recName: '', recPhone: '', note: '', budget: '', promo: '' }; C().search = ''; C().promoInput = ''; C().screen = 'order'; commit(); },
  c_quickRide: () => { A.c_start({ svc: 'moto' }); C().draft.step = 3; commit(); },
  c_fav: d => { A.c_start({ svc: 'colis' }); C().draft.to = d.z; C().draft.step = 4; commit(); },
  c_set: d => { const dr = C().draft; dr[d.k] = d.v; dr.err = ''; if (d.k === 'from' && dr.to === d.v) dr.to = ''; if (d.k === 'service' && !vehiclesFor(d.v).includes(dr.veh)) dr.veh = 'std'; commit(); },
  c_back: () => { const dr = C().draft; if (dr.step <= 1) { C().screen = 'home'; } else dr.step--; dr.err = ''; commit(); },
  c_next: () => {
    const dr = C().draft; dr.err = '';
    if (dr.step === 4 && !SERVICES[dr.service].person && (!dr.recName.trim() || dr.recPhone.replace(/\D/g, '').length < 8)) { dr.err = 'Indiquez le nom et le numéro à 8 chiffres du destinataire : le partenaire l’appelle à l’arrivée.'; return commit(); }
    if (dr.step === 4 && dr.service === 'courses' && !dr.note.trim()) { dr.err = 'Ajoutez votre liste d’achats pour que le partenaire sache quoi acheter.'; return commit(); }
    dr.step = Math.min(8, dr.step + 1); C().search = ''; commit();
  },
  c_promo: () => { const dr = C().draft; const code = (C().promoInput || '').trim().toUpperCase(); const ok = S.settings.promos.find(p => p.code === code && p.active); if (!ok) { dr.err = `Le code « ${code || '…'} » n’existe pas ou a expiré.`; dr.promo = ''; } else { dr.err = ''; dr.promo = code; toast('client', `Code ${code} appliqué`); } commit(); },
  c_confirm: () => {
    const dr = C().draft;
    const go = () => { const m = createOrder(dr); C().active = m.id; C().draft = null; C().sheet = null; C().screen = 'track'; commit(); toast('client', dr.pay === 'cash' ? 'Commande confirmée' : 'Paiement accepté, commande confirmée'); };
    if (dr.pay === 'cash') return go();
    requireBio('client', `Autoriser le paiement de ${fcfa(quote(dr.service, dr.from, dr.to, dr.veh, dr.promo || '').total)} par ${PAYMENTS[dr.pay].name}`, () => { C().sheet = { type: 'paying' }; commit(); setTimeout(go, 1600); });
  },
  c_track: d => { const m = byId(S.missions, d.id); if (!m || m.clientId !== cid()) return toast('client', 'Accès refusé : cette commande n’appartient pas à votre compte.', 'bad'); C().active = d.id; C().screen = 'track'; C().rating = 0; C().ratingText = ''; commit(); },
  c_botAccept: d => {
    const m = byId(S.missions, d.id);
    const cand = S.partners.filter(p => p.id !== S.ui.partner.current && p.status === 'active' && p.online && !activeOf(p.id) && zenAvail(p) >= m.zenCost).sort((a, b) => dist(a.pos, ZONES[m.from]) - dist(b.pos, ZONES[m.from]))[0];
    if (!cand) return toast('client', 'Aucun partenaire de démo disponible pour l’instant.', 'bad');
    acceptMission(m.id, cand.id, true); commit();
  },
  c_cancel: d => { const m = byId(S.missions, d.id); cancelMission(m, 'client', 'Annulée par le client'); commit(); toast('client', 'Commande annulée. Aucun frais retenu.'); },
  c_call: () => toast('client', 'Appel simulé via numéro masqué GOZEN', 'info'),
  c_share: () => { const m = byId(S.missions, C().active); const url = 'https://suivi.gozen.ml/' + m.id + '-' + m.otp.slice(0, 2) + 'x'; try { navigator.clipboard?.writeText(url); } catch (e) { } toast('client', 'Lien de suivi copié (lien de démo) : ' + url, 'info'); },
  c_sheet: d => { C().sheet = { type: d.t, id: d.id }; commit(); },
  c_closeSheet: () => { C().sheet = null; commit(); },
  c_chat: d => { const m = byId(S.missions, C().active); const text = (d.text || C().chatText || '').trim(); if (!text) return; m.chat.push({ from: 'client', text, ts: now() }); C().chatText = ''; commit(); setTimeout(() => { if (m.auto && ACTIVE.includes(m.status)) { m.chat.push({ from: 'partner', text: 'Bien reçu, j’arrive.', ts: now() }); commit(); } }, 1800); },
  c_ticket: d => { const m = byId(S.missions, C().active); S.tickets.unshift({ id: seq('TK'), type: 'reclamation', from: 'client', who: client().name, missionId: m?.id || '—', subject: d.s, status: 'open', ts: now() }); C().sheet = null; notify('client:' + cid(), 'Réclamation enregistrée', `« ${d.s} » : un conseiller vous répond sous 30 minutes.`, 'info'); commit(); toast('client', 'Réclamation transmise au support GOZEN'); },
  c_rate: d => { C().rating = +d.v; commit(); },
  c_sendRating: d => { const m = byId(S.missions, d.id); const p = byId(S.partners, m.partnerId); m.rating = C().rating; m.rated = true; m.review = C().ratingText; p.rating = Math.round(((p.rating * p.reviews) + m.rating) / (p.reviews + 1) * 10) / 10; p.reviews++; commit(); toast('client', 'Merci pour votre avis'); },
  c_redeem: d => { const me = client(); me.points -= +d.c; S.settings.promos.push({ code: 'FID' + seq('').replace('-', ''), pct: .5, max: 1500, active: true, desc: d.l }); commit(); toast('client', 'Récompense activée : elle s’applique à votre prochaine commande'); },
  c_copyRef: () => { try { navigator.clipboard?.writeText(refCode()); } catch (e) { } toast('client', 'Code de parrainage copié'); },
  c_toast: d => toast('client', d.m, 'info'),
  c_dl: () => toast('client', 'PDF de démonstration généré', 'info'),
  markRead: d => { S.notifs.forEach(n => { if (n.to === d.to) n.read = true; }); commit(); },
});
