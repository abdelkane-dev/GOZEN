/* GOZEN Pilote — application des Pilotes GOZEN (terrain). Thème clair, en-tête rouge GOZEN. */
'use strict';

const PU = () => S.ui.partner;
const pTheme = () => { const u = PU(); if (u.theme !== 'dark') u.theme = 'light'; return u.theme; };
const me = () => byId(S.partners, PU().current);
const pKey = () => 'partner:' + PU().current;
const EXEC = ['accepted', 'to_pickup', 'at_pickup', 'picked', 'delivering', 'at_dest', 'done'];
const EXEC_LABELS = ['Mission acceptée', 'Navigation vers la collecte', 'Arrivée à la collecte', 'Collecte confirmée', 'Livraison en cours', 'Arrivée à destination', 'Mission terminée'];
const P_TABS = ['home', 'missions', 'wallet', 'earnings', 'profile'];
const P_DEPTH = { login: 0, otp: 1, ob: 1, home: 0, missions: 0, wallet: 0, earnings: 0, profile: 0, availability: 1, notifs: 1, dossier: 1, vehicles: 1, progress: 1, pinfo: 1, ppay: 1, pperf: 1, ptrain: 1, psec: 1, ppriv: 1, phelp: 1, exec: 2 };

R.partner = function () {
  const u = PU();
  const wrap = (h, dir = 'fade') => `<div class="gzapp gz-partner" data-theme="${pTheme()}" data-nav="${dir}">${h}</div>`;
  if (splashOn('partner')) return wrap(splashHTML('partner'));
  if (!u.authed) {
    const scr = ({ login: 1, otp: 1, ob: 1 }[u.screen] ? u.screen : 'login');
    const key = scr === 'ob' ? 'ob-' + (u.ob?.step || 1) : scr;
    const dir = navDir('partner', key, Object.assign({}, P_DEPTH, scr === 'ob' ? { [key]: 1 + (u.ob?.step || 1) / 10 } : {}), P_TABS);
    return wrap(({ login: pLogin, otp: pOtp, ob: pOnboarding }[scr])() + (u.sheet ? pSheet(u.sheet) : ''), dir);
  }
  if (u.locked) return wrap(lockScreen('partner', me().first, false) + (u.sheet ? pSheet(u.sheet) : ''));
  const scr = u.screen;
  const dir = navDir('partner', scr, P_DEPTH, P_TABS);
  const body = ({ home: pHome, missions: pMissions, exec: pExec, wallet: pWallet, earnings: pEarnings, progress: pProgress, vehicles: pVehicles, dossier: pDossier, profile: pProfile, pinfo: pInfo, ppay: pPay, pperf: pPerf, ptrain: pTrain, psec: pSec, ppriv: pPriv, phelp: pHelp, availability: pAvail, notifs: () => notifScreen('partner', 'p_go', 'home') }[scr] || pHome)();
  const tabs = P_TABS.includes(scr) ? pTabbar(scr) : '';
  return wrap(body + tabs + (u.sheet ? pSheet(u.sheet) : ''), dir);
};
function pTabbar(cur) {
  const act = activeOf(me().id);
  const t = [['home', 'home', 'Accueil'], ['missions', 'list', 'Mes missions'], ['wallet', 'wallet', 'Portefeuille'], ['earnings', 'chart', 'Revenus'], ['profile', 'user', 'Profil']];
  return `<nav class="tabbar gz-tabbar" data-key="p-tabbar" aria-label="Navigation GOZEN Pilote">${t.map(([k, i, l]) => `<button data-a="p_go" data-s="${k}" ${cur === k ? 'aria-current="page"' : ''}>${ic(i)}<span>${l}</span>${k === 'missions' && act ? '<i class="gz-tabdot"></i>' : ''}</button>`).join('')}</nav>`;
}
const pBack = (t, s = 'home', extra = '') => backHead(t, 'p_go', s, extra);
const zenCard = (p, o = {}) => `<div class="gz-zen"><div class="gz-zen-top"><span class="gz-zen-ic">${ic('wallet')}</span><span>Crédits GOZEN</span><img src="assets/logo-mark-white.svg" alt="" width="34" height="25"></div>
  <div class="gz-zen-amt"><b class="num" data-count="${zenAvail(p)}">${fmt(zenAvail(p))}</b><span>Zen</span></div>
  <div class="gz-zen-s num">${p.reserved ? fmt(p.reserved) + ' Zen réservés pour la mission en cours · ' : ''}1 Zen = ${S.settings.zenValue} FCFA</div>
  ${o.btn ? `<button class="gz-zen-btn" data-a="p_go" data-s="wallet">Recharger mes Zen</button>` : ''}</div>`;

/* ---------- connexion : téléphone, code SMS, biométrie ---------- */
function pLogin() {
  const u = PU();
  const intro = [['moto', 'Prenez des missions', 'Livraisons, courses et moto-taxi autour de vous.'], ['wallet', 'Achetez des Zen', 'Orange Money, Moov Money, Wave ou en agence.'], ['building', 'Vérifié en agence', 'Votre dossier est contrôlé par une agence GOZEN.']];
  return statusBar('red') + `<main class="gz-view gz-plogin" data-key="p-login">
  <div class="gz-plogin-h"><div class="gz-brand light"><img src="assets/logo-white.svg" alt="GOZEN" width="104" height="23"><span>Pilote</span></div>
    <div class="gz-carousel" data-auto="3400">${intro.map(([i, t, s]) => `<div class="gz-pslide"><span class="gz-pslide-ic">${ic(i)}</span><b>${t}</b><span>${s}</span></div>`).join('')}</div><div class="gz-dots light" aria-hidden="true"><i class="on"></i><i></i><i></i></div></div>
  <div class="gz-plogin-b">
  <h1 class="gz-h1">Bonjour, Pilote</h1><p class="gz-sub">Connectez-vous avec votre numéro : code SMS, puis Face ID ou empreinte.</p>
  <div class="field"><label for="p-phone">Numéro de téléphone</label><div class="gz-phone"><span class="gz-cc"><i class="flag-ml" aria-hidden="true"></i>+223</span><input id="p-phone" class="input num" type="tel" inputmode="tel" maxlength="18" placeholder="76 45 12 08" data-bind="ui.partner.auth.phone" value="${esc(u.auth.phone)}" autocomplete="tel-national"></div></div>
  ${fieldErr(u.auth.err)}
  <button class="btn gz-btn red block" data-a="p_sendOtp">Recevoir le code par SMS</button>
  <div class="gz-auth2-or"><span>ou</span></div>
  <div class="gz-auth2-alt">${altLoginBtn('partner')}</div>
  <div class="gz-auth2-or"><span>Nouveau sur GOZEN ?</span></div>
  <button class="btn gz-btn outline block" data-a="p_startOb">Devenir Pilote GOZEN</button>
  <ul class="gz-auth2-trust dark">${[['shield', 'Paiement garanti par GOZEN'], ['bolt', 'Zen en app ou en agence']].map(([i, t]) => `<li>${ic(i, 'sm')}${t}</li>`).join('')}</ul>
  <details class="gz-auth2-demo"><summary>${ic('info', 'sm')}Comptes de démonstration</summary><p><b class="num">76 45 12 08</b> (Moussa, vérifié) ou <b class="num">76 90 14 38</b> (Hawa, dossier en vérification). Un autre numéro ouvre l’inscription. Code SMS : <b class="num">2580</b>.</p></details>
  ${simNote()}<div class="gz-end s"></div></div></main>`;
}
function pOtp() {
  const u = PU(); const v = digits4(u.auth.otp);
  return statusBar() + `<main class="gz-view gz-auth" data-key="p-otp">${backHead('', 'p_go', 'login')}<div class="gz-auth-in">
  <div class="gz-auth-mark sms">${ic('sms', 'lg')}</div>
  <h1 class="gz-h1">Code de vérification</h1><p class="gz-sub">Envoyé au <b class="num">+223 ${esc(u.auth.phone)}</b>.</p>
  <label class="gz-otp" for="p-otp"><span class="sr">Code à 4 chiffres</span><input id="p-otp" class="num" inputmode="numeric" maxlength="4" data-bind="ui.partner.auth.otp" data-live data-autosubmit="p_verifyOtp" value="${esc(v)}" autocomplete="one-time-code">${otpBoxes(v)}</label>
  ${fieldErr(u.auth.err)}
  <div class="hint">${ic('sms', 'sm')}<span>SMS simulé : code <b>2580</b>. 3 essais maximum, puis blocage 15 minutes.</span></div>
  </div></main><div class="cta-bar gz-cta"><button class="btn gz-btn red block" data-a="p_verifyOtp">Vérifier</button></div>`;
}

/* ---------- inscription en 9 étapes ---------- */
const OB_STEPS = ['Téléphone', 'Vérification', 'Identité', 'Photo', 'Adresse', 'Transport', 'Documents', 'Agence', 'Envoi'];
const OB_LEAD = [['Votre numéro', 'Nous vous envoyons un code par SMS pour vérifier votre numéro.'], ['Code reçu par SMS', 'Saisissez le code à 4 chiffres.'], ['Qui êtes-vous ?', 'Utilisez les noms inscrits sur votre pièce d’identité.'], ['Votre photo', 'Les clients voient cette photo avant votre arrivée.'], ['Où habitez-vous ?', 'Pour vous proposer les missions proches de chez vous.'], ['Votre véhicule', 'Choisissez comment vous allez travailler.'], ['Vos documents', 'Photographiez chaque document, bien lisible.'], ['Votre agence', 'C’est là que vous présenterez vos originaux.'], ['Tout est bon ?', 'Relisez avant d’envoyer votre dossier.']];
function pOnboarding() {
  const o = PU().ob; const st = o.step;
  const opt = (on, attrs, icon, t, s) => `<button class="gz-opt" role="radio" aria-checked="${on}" data-a="p_obSet" ${attrs}><span class="gz-row-ic">${ic(icon)}</span><span class="grow"><b>${t}</b><span>${s}</span></span><span class="radio"></span></button>`;
  let b = '';
  if (st === 1) b = `<div class="field"><label for="ob-ph">Votre numéro (+223)</label><input id="ob-ph" class="input num" type="tel" inputmode="tel" maxlength="18" data-bind="ui.partner.ob.phone" value="${esc(o.phone)}" placeholder="70 00 00 00"></div>`;
  if (st === 2) b = `<label class="gz-otp" for="ob-otp"><span class="sr">Code reçu par SMS</span><input id="ob-otp" class="num" maxlength="4" inputmode="numeric" data-bind="ui.partner.ob.otp" data-live value="${esc(digits4(o.otp))}">${otpBoxes(digits4(o.otp))}</label><div class="hint">${ic('sms', 'sm')}<span>SMS simulé : <b>2580</b></span></div>`;
  if (st === 3) b = `<div class="field"><label for="ob-fn">Prénom</label><input id="ob-fn" class="input" data-bind="ui.partner.ob.first" value="${esc(o.first)}"></div><div class="field"><label for="ob-ln">Nom</label><input id="ob-ln" class="input" data-bind="ui.partner.ob.last" value="${esc(o.last)}"></div><div class="field"><label for="ob-bd">Date de naissance</label><input id="ob-bd" class="input" type="date" data-bind="ui.partner.ob.birth" value="${esc(o.birth)}"></div>`;
  if (st === 4) b = `<div class="gz-selfie"><div class="gz-avatar xl">${o.photo ? initials(o.first + ' ' + o.last) : ic('camera', 'lg')}</div><p class="gz-sub c">Visage dégagé, sans lunettes de soleil ni casque. Cette photo est vue par les clients.</p><button class="btn gz-btn ${o.photo ? 'outline' : 'dark'}" data-a="p_obSet" data-k="photo" data-v="1">${o.photo ? 'Reprendre la photo' : 'Prendre un selfie'}</button>${o.photo ? '<p class="small ok">Photo enregistrée (simulée). Contrôle de vivacité réussi.</p>' : ''}</div>`;
  if (st === 5) b = `<div class="field"><label for="ob-z">Quartier de résidence</label><select id="ob-z" class="input" data-bind="ui.partner.ob.zone">${Object.entries(ZONES).map(([k, z]) => `<option value="${k}" ${o.zone === k ? 'selected' : ''}>${z.name}</option>`).join('')}</select></div><div class="field"><label for="ob-ad">Adresse précise</label><input id="ob-ad" class="input" data-bind="ui.partner.ob.addr" value="${esc(o.addr)}" placeholder="Rue, porte, repère"></div>`;
  if (st === 6) b = [['perso', 'Ma propre moto', 'Carte grise et assurance demandées'], ['location', 'Louer une moto GOZEN', `Dès ${fcfa(S.settings.rentDay)} par jour, entretien inclus`], ['autre', 'Autre véhicule autorisé', 'Tricycle, vélo cargo : validé en agence']].map(([k, t, s]) => opt(o.vtype === k, `data-k="vtype" data-v="${k}"`, k === 'location' ? 'helmet' : 'moto', t, s)).join('');
  if (st === 7) b = Object.entries(DOC_TYPES).filter(([k]) => o.vtype === 'perso' || !['carte_grise', 'assurance'].includes(k)).map(([k, dt]) => `<div class="gz-row card"><span class="gz-row-ic">${ic('idcard')}</span><span class="grow"><b>${dt.name}</b><span>${o.docs[k] ? 'Téléversé, chiffré' : dt.req ? 'Obligatoire' : 'Selon véhicule'}</span></span><button class="btn gz-btn xs ${o.docs[k] ? 'outline' : 'dark'}" data-a="p_obDoc" data-k="${k}">${o.docs[k] ? 'Remplacer' : 'Ajouter'}</button></div>`).join('') + `<div class="hint">${ic('lock', 'sm')}<span>Vos documents sont chiffrés et visibles uniquement par l’agence qui vérifie votre dossier.</span></div>`;
  if (st === 8) b = S.agencies.map(a => `<button class="gz-opt" role="radio" aria-checked="${o.agency === a.id}" data-a="p_obSet" data-k="agency" data-v="${a.id}"><span class="gz-row-ic">${ic('building')}</span><span class="grow"><b>${a.name}</b><span>${a.hours} · ${a.phone}</span></span><span class="radio"></span></button>`).join('');
  if (st === 9) b = `<div class="gz-card"><div class="kv"><span>Nom</span><b>${esc(o.first + ' ' + o.last)}</b></div><div class="kv"><span>Téléphone</span><b>+223 ${esc(o.phone)}</b></div><div class="kv"><span>Quartier</span><b>${zoneName(o.zone)}</b></div><div class="kv"><span>Véhicule</span><b>${{ perso: 'Moto personnelle', location: 'Location GOZEN', autre: 'Autre véhicule' }[o.vtype]}</b></div><div class="kv"><span>Documents</span><b>${Object.keys(o.docs).length} téléversés</b></div><div class="kv"><span>Agence</span><b>${byId(S.agencies, o.agency).name}</b></div></div><div class="hint">${ic('info', 'sm')}<span>Après l’envoi, présentez-vous à l’agence avec vos originaux. Les missions s’ouvrent après l’activation par un agent.</span></div>`;
  return statusBar() + `<header class="gz-bar"><button class="gz-icbtn" data-a="p_obBack" aria-label="Retour">${ic('back')}</button><div class="gz-bar-t col0"><small class="num">Inscription · étape ${st} sur 9</small><span>${OB_STEPS[st - 1]}</span></div><span class="gz-icbtn ghost"></span></header><div class="gz-progress" aria-hidden="true"><i style="transform:scaleX(${st / 9})"></i></div>
  <main class="gz-view pad" data-key="p-ob-${st}"><div class="gz-oblead"><h1 class="gz-h1">${OB_LEAD[st - 1][0]}</h1><p class="gz-sub">${OB_LEAD[st - 1][1]}</p></div>${b}${fieldErr(o.err)}<div class="gz-end s"></div></main>
  <div class="cta-bar gz-cta"><button class="btn gz-btn ${st === 9 ? 'red' : 'dark'} block" data-a="p_obNext">${st === 9 ? 'Envoyer mon dossier' : 'Continuer'}</button></div>`;
}

/* ---------- tableau de bord ---------- */
function pHome() {
  const p = me(); const act = activeOf(p.id); const open = S.missions.filter(m => m.status === 'open' && S.settings.served[m.from]);
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  const perDay = days.map(d => p.earn.filter(e => new Date(e.ts).toDateString() === d.toDateString()).reduce((s, e) => s + e.net, 0));
  const lbl = days.map(d => d.toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 3));
  const n = unread(pKey()); const verified = p.status === 'active';
  const docIssue = Object.entries(p.docs).find(([, s]) => ['renew', 'refused', 'pending'].includes(s));
  const dFrom = m => dist(p.pos, ZONES[m.from]) * KM_PER_UNIT;
  const top = open.slice().sort((a, b) => (b.priority === 'urgent') - (a.priority === 'urgent') || dFrom(a) - dFrom(b)).slice(0, 3);
  return statusBar('red') + `<main class="gz-view gz-phome" data-key="p-home">
  <div class="gz-phead">
    <header class="gz-top red"><button class="gz-icbtn" data-a="p_go" data-s="profile" aria-label="Menu et profil">${ic('menu')}</button><div class="gz-brand light"><img src="assets/logo-white.svg" alt="GOZEN" width="92" height="20"><span>Pilote</span></div>${bell('p_go', n)}</header>
    <div class="gz-who"><div class="gz-avatar ring">${initials(p.name)}</div><div class="grow"><b>${esc(p.name)}</b>${verified ? `<button class="gz-online ${p.online ? 'on' : ''}" data-a="p_online" role="switch" aria-checked="${p.online}" aria-label="Passer en ligne"><i></i>${p.online ? 'En ligne' : 'Hors ligne'}</button>` : `<span class="gz-online">${p.status === 'suspended' ? 'Compte suspendu' : 'Dossier en vérification'}</span>`}</div></div>
  </div>
  <div class="pad gz-phome-b">
  ${zenCard(p, { btn: true })}
  ${verified ? availLink(p) : ''}
  <div class="gz-stats"><button class="gz-stat" data-a="p_go" data-s="missions">${ic('moto')}<b class="num" data-count="${open.length}">${open.length}</b><span>Disponibles</span></button><div class="gz-stat">${ic('check')}<b class="num" data-count="${p.missions}">${p.missions}</b><span>Terminées</span></div><div class="gz-stat">${ic('star')}<b class="num" data-count="${p.rating || 0}" data-dec="1">${String(p.rating || 0).replace('.', ',')}</b><span>Note</span></div></div>
  ${docIssue ? `<button class="gz-alert" data-a="p_go" data-s="dossier">${ic('alert')}<span class="grow"><b>Dossier à vérifier en agence</b><span>${DOC_TYPES[docIssue[0]].name} : ${DOC_STATUS[docIssue[1]][0].toLowerCase()}</span></span>${ic('chev', 'sm')}</button>` : ''}
  ${zenAvail(p) < 10 && verified ? `<div class="err">${ic('alert', 'sm')}<span>Solde bas : sans Zen, vous ne pouvez plus accepter de mission.</span></div>` : ''}
  ${!verified ? lockCard(p) : ''}
  ${act ? `<button class="gz-live" data-a="p_go" data-s="exec"><span class="gz-live-ic">${ic('navi')}</span><span class="grow"><span class="gz-live-t"><i class="live"></i>Mission en cours · ${act.id}</span><span class="gz-live-s">${STAGE_LABEL[act.status]} · ${zoneName(['delivering', 'at_dest', 'picked'].includes(act.status) ? act.to : act.from)}</span></span>${ic('chev')}</button>` : ''}
  ${verified ? `<div class="gz-sec"><h2>Missions disponibles</h2><button class="gz-link" data-a="p_go" data-s="missions">Voir tout</button></div>
  ${!p.online ? emptyState('moto', 'Vous êtes hors ligne', 'Passez en ligne pour recevoir les missions autour de vous.', `<button class="btn gz-btn red sm" data-a="p_online">Passer en ligne</button>`) : top.map(m => missionCard(m, dFrom(m))).join('') || emptyState('search', 'Aucune mission pour l’instant', 'De nouvelles missions arrivent toutes les minutes.')}` : ''}
  <div class="gz-card gz-earn"><div class="row between"><div><span class="gz-fine">Revenus nets, 7 jours</span><b class="gz-earn-v num"><span data-count="${perDay.reduce((a, b) => a + b, 0)}">${fmt(perDay.reduce((a, b) => a + b, 0))}</span> FCFA</b></div><button class="gz-link" data-a="p_go" data-s="earnings">Détails</button></div>
  ${barChart(perDay, lbl, { label: 'Revenus nets par jour', fmt: v => fmt(v), w: 320, h: 120, color: '#C8102E', soft: '#F3D6DB' })}</div>
  ${simNote()}<div class="gz-end"></div></div></main>`;
}
function availLink(p) {
  const a = availOf(p); const paused = a.pauseUntil > now(); const nz = a.zones.length;
  return `<button class="gz-availlink" data-a="p_go" data-s="availability"><span class="gz-row-ic">${ic('clock')}</span><span class="grow"><b>Disponibilité</b><span>${paused ? 'En pause jusqu’à ' + hhmm(a.pauseUntil) : p.online ? 'En ligne' : 'Hors ligne'} · ${nz === Object.keys(ZONES).length ? 'toutes les zones' : nz + ' zone' + (nz > 1 ? 's' : '')}</span></span>${ic('chev', 'sm')}</button>`;
}
function lockCard(p) {
  if (p.status === 'suspended') return `<div class="gz-card gz-lock"><b class="gz-h2">Compte suspendu</b><p class="small">${esc(p.note || 'Contactez votre agence.')}</p></div>`;
  const docsOk = Object.values(p.docs).every(s => s === 'valid' || s === 'missing');
  const steps = [['Dossier envoyé', true], ['Vérification des documents', docsOk], ['Contrôle d’identité en agence', false], ['Activation du compte', false]];
  return `<div class="gz-card gz-lock"><div class="row">${ic('lock')}<b class="gz-h2">Missions verrouillées</b></div><p class="small">Présentez-vous à ${byId(S.agencies, p.agency).name} avec vos originaux. Un agent vérifie votre identité puis active votre compte.</p>
  <div class="timeline">${steps.map(([l, ok], i) => `<div class="tl ${ok ? 'done' : ''} ${!ok && (i === 0 || steps[i - 1][1]) ? 'cur' : ''}"><span class="b">${ok ? ic('check', 'sm') : ''}</span><span class="t">${l}</span></div>`).join('')}</div>
  <button class="btn gz-btn dark sm" data-a="p_go" data-s="dossier">Voir mon dossier</button></div>`;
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
  else if (!p.online && !showDecl) body = emptyState('moto', 'Vous êtes hors ligne', 'Passez en ligne pour voir les missions autour de vous.', `<button class="btn gz-btn red" data-a="p_online">Passer en ligne</button>`);
  else if (skel('p-missions')) body = skelRows(4);
  else if (showDecl) body = list.map(m => missionCard(m, dFrom(m), p)).join('') || emptyState('check', 'Aucune mission refusée', 'Les missions que vous refusez apparaissent ici. Vous pouvez les reprendre tant qu’elles sont libres.');
  else if (!list.length) body = emptyState('search', 'Aucune mission avec ces filtres', 'De nouvelles missions arrivent toutes les minutes.', `<button class="btn gz-btn outline sm" data-a="p_resetFilters">Effacer les filtres</button>`);
  else body = list.map(m => missionCard(m, dFrom(m))).join('');
  return statusBar() + `<main class="gz-view" data-key="p-missions"><header class="gz-top plain"><h1 class="gz-title">Missions</h1><span class="gz-tag red num">${fmt(zenAvail(p))} Zen</span></header>
  <div class="gz-filters" role="group" aria-label="Type de mission">${[['all', 'Toutes'], ...Object.entries(SERVICES).map(([k, s]) => [k, s.short]), ['declined', 'Refusées' + (decl.length ? ' (' + decl.length + ')' : '')]].map(([k, l]) => `<button data-a="p_filter" data-k="type" data-v="${k}" aria-pressed="${f.type === k}">${l}</button>`).join('')}</div>
  <div class="pad"><div class="gz-inline gz-fsel"><select class="input sm" aria-label="Trier" data-bind="ui.partner.filters.sort"><option value="dist" ${f.sort === 'dist' ? 'selected' : ''}>Plus proches</option><option value="pay" ${f.sort === 'pay' ? 'selected' : ''}>Mieux payées</option><option value="zen" ${f.sort === 'zen' ? 'selected' : ''}>Moins de Zen</option></select>
  <select class="input sm" aria-label="Zone" data-bind="ui.partner.filters.zone"><option value="all">Toutes zones</option>${Object.entries(ZONES).map(([k, z]) => `<option value="${k}" ${f.zone === k ? 'selected' : ''}>${z.name}</option>`).join('')}</select>
  <button class="gz-chip ${f.urgent ? 'on' : ''}" data-a="p_filter" data-k="urgent" aria-pressed="${f.urgent}">Urgent</button></div>
  ${act && !locked ? `<button class="gz-live" data-a="p_go" data-s="exec"><span class="gz-live-ic">${ic('navi')}</span><span class="grow"><span class="gz-live-t"><i class="live"></i>Mission ${act.id} en cours</span><span class="gz-live-s">Terminez-la avant d’en accepter une autre.</span></span>${ic('chev')}</button>` : ''}${body}${simNote()}<div class="gz-end"></div></div></main>`;
}
function missionCard(m, dk, p) {
  const s = SERVICES[m.service]; const dc = p && (p.declined || []).find(x => x.id === m.id);
  return `<article class="gz-mcard ${m.priority === 'urgent' ? 'urgent' : ''}" data-key="mc-${m.id}">
  <button class="gz-mcard-main" data-a="p_detail" data-id="${m.id}" aria-label="Voir la mission ${m.id}">
  <span class="gz-mcard-h"><span class="gz-tag red">${s.short}</span>${m.priority === 'urgent' ? '<span class="gz-tag urgent">Urgent</span>' : ''}<span class="grow"></span><span class="gz-fine num">${when(m.createdAt)}</span></span>
  <span class="gz-mcard-r">${ic('pin', 'sm')}<b>${zoneName(m.from)}</b><i>→</i><b>${zoneName(m.to)}</b></span>
  <span class="gz-mcard-m num">${ic('cash', 'sm')}<b>${fcfa(pilotNet(m))}</b> net · ${zen(m.zenCost)}</span>
  <span class="gz-mcard-k num">${ic('route', 'sm')}${km(m.km)} <span>·</span> ${ic('clock', 'sm')}${etaMin(m.km)} min <span>·</span> à ${km(dk)} de vous</span></button>
  ${dc ? `<div class="gz-mcard-dc"><span class="gz-fine">Refusée : ${esc(dc.reason)}${m.status === 'open' ? '' : ' · plus disponible'}</span>${m.status === 'open' ? `<button class="btn gz-btn outline xs" data-a="p_undecline" data-id="${m.id}">Reprendre</button>` : ''}</div>` : `<button class="btn gz-btn red xs gz-mcard-go" data-a="p_quickAccept" data-id="${m.id}">Accepter</button>`}</article>`;
}

/* ---------- exécution de mission ---------- */
const EXEC_SHORT = ['Prise', 'Départ', 'Collecte', 'Chargé', 'Trajet', 'Arrivée', 'Fin'];
function pTimeline(m) {
  const idx = EXEC.indexOf(m.status);
  return `<ol class="gz-ptl" style="--p:${idx / 6}" aria-label="Étape ${idx + 1} sur 7">${EXEC_SHORT.map((l, i) => `<li class="${i < idx || idx === 6 ? 'done' : i === idx ? 'cur' : ''}" ${i === idx ? 'aria-current="step"' : ''}><span class="dot">${i < idx || idx === 6 ? ic('check', 'sm') : i + 1}</span><span class="lbl">${l}</span></li>`).join('')}</ol>${idx < 6 ? `<p class="gz-ptl-next">Ensuite : <b>${EXEC_LABELS[idx + 1]}</b></p>` : ''}`;
}
function pExec() {
  const p = me(); const m = activeOf(p.id) || byId(S.missions, PU().lastDone);
  if (!m) return statusBar() + `<main class="gz-view" data-key="p-exec-empty">${pBack('Mission en cours', 'missions')}${emptyState('navi', 'Aucune mission en cours', 'Acceptez une mission pour lancer la navigation.', `<button class="btn gz-btn red" data-a="p_go" data-s="missions">Voir les missions</button>`)}</main>`;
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
    <div class="gz-proof">
      <div class="field"><label>Photo</label>${pr.drop ? `<div class="ph-wrap">${fakePhoto('drop', m)}</div>` : `<button class="btn gz-btn outline block" data-a="p_photo" data-id="${m.id}" data-k="drop" aria-label="Photo de livraison">${ic('camera', 'sm')}Prendre</button>`}</div>
      <div class="field"><label for="p-code">Code de réception</label><input id="p-code" class="input num gz-code-in" inputmode="numeric" maxlength="4" data-bind="ui.partner.code" value="${esc(PU().code || '')}" autocomplete="off"></div></div>
    <div class="field"><label>Signature du destinataire</label><canvas class="sigpad" id="sigpad" aria-label="Zone de signature"></canvas><div class="row between tiny muted"><span>${pr.sig ? '<span class="ok">Signature enregistrée</span>' : 'Signez avec le doigt'}</span><button class="gz-link" data-a="p_clearSig" data-id="${m.id}">Effacer</button></div></div>
    <div class="field"><label for="p-com">Commentaire (facultatif)</label><input id="p-com" class="input sm" data-bind="ui.partner.comment" value="${esc(PU().comment || '')}"></div>
    ${fieldErr(PU().execErr)}
    <button class="btn gz-btn red block" data-a="p_finish" data-id="${m.id}">Valider la livraison</button>`;
  }
  if (m.status === 'done') panel = `<div class="gz-pdone">${confetti()}${checkDraw()}<h2 class="gz-h2 c">Mission terminée</h2><p class="gz-fine c">Merci ${esc(p.first)}, le client a été prévenu.</p><div class="gz-card flat"><div class="kv"><span>Rémunération brute</span><b>${fcfa(m.price)}</b></div><div class="kv"><span>Commission GOZEN (${pct(S.settings.commission)})</span><b>−${fcfa(m.commission)}</b></div><div class="kv"><span>Frais LigdiCash (${pct(dcashRate('in'))})</span><b>−${fcfa(m.feeIn ?? dcashFee(m.price))}</b></div><div class="kv total"><span>Revenu net</span><b class="ok num">+<span data-count="${pilotNet(m)}">${fmt(pilotNet(m))}</span> FCFA</b></div><div class="kv"><span>Zen consommés</span><b>${zen(m.zenCost)}</b></div></div><button class="btn gz-btn red block" data-a="p_go" data-s="missions">Voir d’autres missions</button><button class="btn gz-btn outline block" style="margin-top:10px" data-a="p_go" data-s="home">Retour à l’accueil</button></div>`;
  const big = m.status === 'at_dest' && !s.person;
  return statusBar('red') + redHead('Mission ' + m.id, 'p_go', 'home', `<span class="gz-idchip">${s.short}</span>`) + `<main class="gz-view gz-exec ${big ? 'big' : ''}" data-key="p-exec">
  <div class="gz-trk-steps">${pTimeline(m)}</div>
  ${m.status !== 'done' ? `<div class="gz-exec-map"><div class="mapbox">${mapSVG({ mission: m, aspect: 390 / (big ? 180 : 260), pxWidth: 390 })}</div></div>` : ''}
  <section class="gz-exec-card">
  ${m.status === 'done' ? '' : `<div class="gz-exec-h"><div><small class="num">Étape ${idx + 1} sur 7</small><h2>${EXEC_LABELS[idx]}</h2></div>${m.status !== 'done' ? `<div class="gz-eta r"><b class="num" data-eta="${m.id}">${etaMin(r)} min</b><span class="num" data-km="${m.id}">${km(r)}</span></div>` : ''}</div>`}
  <div>${panel}</div>
  ${m.status !== 'done' ? `<div class="gz-drv small"><div class="gz-avatar sm">${initials(c?.name || 'Client')}</div><div class="grow"><b>${esc(c?.name || 'Client')}</b><span class="gz-rt">${s.name} · ${fcfa(m.price)} · ${payName(m.payment)}</span></div><button class="gz-round" data-a="p_call" aria-label="Appeler le client">${ic('phone', 'sm')}</button><button class="gz-round" data-a="p_sheet" data-t="chat" data-id="${m.id}" aria-label="Messages">${ic('chat', 'sm')}</button></div>
  <button class="gz-link c" data-a="p_sheet" data-t="incident" data-id="${m.id}">${ic('alert', 'sm')}Signaler un incident</button>` : ''}
  <div class="gz-end s"></div></section></main>`;
}

/* ---------- portefeuille Zen ---------- */
function pWallet() {
  const p = me(); const w = PU().wallet; const packs = S.settings.packs;
  const tx = S.tx.filter(t => t.partnerId === p.id && t.type.startsWith('zen_'));
  const histMap = { buy: tx.filter(t => t.type === 'zen_buy'), use: tx.filter(t => t.type === 'zen_consume' || t.type === 'zen_reserve'), refund: tx.filter(t => t.type === 'zen_release') };
  const req = S.rechargeReq.filter(r => r.partnerId === p.id && r.status === 'pending');
  const lbl = { zen_buy: 'Recharge', zen_consume: 'Consommation', zen_reserve: 'Réservation', zen_release: 'Remboursement' };
  const plus = t => t.type === 'zen_buy' || t.type === 'zen_release';
  return statusBar() + `<main class="gz-view" data-key="p-wallet"><header class="gz-top plain"><h1 class="gz-title">Mon portefeuille</h1></header><div class="pad">
  ${zenCard(p)}
  <p class="gz-fine">Les Zen servent à accéder aux missions. Ils sont distincts de vos revenus.</p>
  ${req.map(r => `<div class="gz-alert">${ic('clock')}<span class="grow"><b>Recharge en agence en attente</b><span>Référence ${r.id} · ${byId(S.settings.packs, r.packId).zen} Zen. Présentez-la au guichet.</span></span></div>`).join('')}
  <h3 class="gz-h3">Acheter des Zen</h3>
  <div class="gz-packs">${packs.map(k => `<button class="gz-pack" role="radio" aria-checked="${w.pack === k.id}" data-a="p_pack" data-id="${k.id}"><span class="gz-pack-n"><b class="num">${k.zen}</b><span>Zen</span></span><span class="gz-pack-bonus">${k.bonus ? `+${k.bonus} Zen offerts` : 'Sans bonus'}</span><strong class="num">${fcfa(k.price)}</strong><small class="num">${Math.round(k.price / (k.zen + (k.bonus || 0)))} FCFA par Zen</small></button>`).join('')}</div>
  <div class="gz-paylogos" aria-label="Moyens de paiement acceptés">${['orange', 'moov', 'wave'].map(payLogo).join('')}<span class="pay-logo cash">${ic('building')}</span></div>
  <button class="btn gz-btn red block" data-a="p_sheet" data-t="buy">Payer ${fcfa(byId(packs, w.pack).price)}</button>
  <p class="gz-fine">Zen valables 12 mois, non convertibles en argent. Réservés à l’acceptation, consommés à la fin de la mission, rendus si le client ou GOZEN annule.</p>
  <h3 class="gz-h3">Historique</h3>
  <div class="seg gz-seg">${[['buy', 'Achats'], ['use', 'Consommations'], ['refund', 'Remboursements']].map(([k, l]) => `<button data-a="p_hist" data-v="${k}" aria-pressed="${w.hist === k}">${l}</button>`).join('')}</div>
  <div class="gz-list">${histMap[w.hist].map(t => `<button class="gz-row" data-a="p_sheet" data-t="txr" data-id="${t.id}"><span class="gz-row-ic ${plus(t) ? 'ok' : ''}">${ic(t.type === 'zen_buy' ? 'plus' : t.type === 'zen_release' ? 'refresh' : 'moto')}</span><span class="grow"><b>${lbl[t.type]}</b><span class="num">${esc(t.method || t.ref)} · ${dmy(t.ts)} ${hhmm(t.ts)}</span></span><b class="num ${plus(t) ? 'ok' : ''}">${plus(t) ? '+' : '−'}${t.zen}</b></button>`).join('') || emptyState('wallet', 'Aucune opération', 'Vos recharges et consommations de Zen apparaîtront ici.')}</div>${simNote()}<div class="gz-end"></div></div></main>`;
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
  const span = { day: 1, week: 7, month: 30 }[tab];
  const rows = p.earn.filter(e => now() - e.ts < span * 86400000);
  const gross = rows.reduce((s, e) => s + e.gross, 0), com = rows.reduce((s, e) => s + e.commission + (e.fee || 0), 0), fees = rows.reduce((s, e) => s + (e.fee || 0), 0);
  let vals, lbls;
  if (tab === 'day') { vals = [7, 9, 11, 13, 15, 17, 19].map(h => rows.filter(e => { const x = new Date(e.ts).getHours(); return x >= h && x < h + 2; }).reduce((s, e) => s + e.net, 0)); lbls = ['7 h', '9 h', '11 h', '13 h', '15 h', '17 h', '19 h']; }
  else { const n = tab === 'week' ? 7 : 30; const days = [...Array(n)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1 - i)); return d; }); vals = days.map(d => p.earn.filter(e => new Date(e.ts).toDateString() === d.toDateString()).reduce((s, e) => s + e.net, 0)); lbls = days.map(d => tab === 'week' ? d.toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 3) : String(d.getDate())); }
  const avail = payoutAvailable(p); const pend = S.payouts.filter(x => x.partnerId === p.id && x.status === 'pending').reduce((s, x) => s + x.amount, 0);
  return statusBar('red') + `<main class="gz-view" data-key="p-earn"><div class="gz-phead slim"><header class="gz-top red"><h1 class="gz-title light">Revenus</h1></header>
  <div class="seg gz-seg light">${[['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois']].map(([k, l]) => `<button data-a="p_earnTab" data-v="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>
  <div class="gz-bigamt num"><span data-count="${gross - com}">${fmt(gross - com)}</span> <small>FCFA</small></div><div class="gz-bigsub num">Revenu net · ${rows.length} missions</div></div>
  <div class="pad"><div class="gz-card">${tab === 'month' ? areaChart(vals, lbls, { w: 330, h: 150, label: 'Revenus nets sur 30 jours', color: '#E5C98F' }) : barChart(vals, lbls, { w: 330, h: 150, label: 'Revenus nets', color: '#E5C98F', soft: '#3A4558' })}</div>
  <div class="gz-card gz-kvs"><div class="kv"><span>Rémunération brute</span><b>${fcfa(gross)}</b></div><div class="kv"><span>Commissions GOZEN</span><b>−${fcfa(com - fees)}</b></div><div class="kv"><span>Frais LigdiCash</span><b>−${fcfa(fees)}</b></div><div class="kv"><span>Revenus nets</span><b class="ok">${fcfa(gross - com)}</b></div><div class="kv"><span>Missions réalisées</span><b>${rows.length}</b></div><div class="kv"><span>Revenu moyen par mission</span><b>${fcfa(rows.length ? (gross - com) / rows.length : 0)}</b></div></div>
  ${pDebtCard(p)}<div class="hint">${ic('shield', 'sm')}<span>Le client paie à la commande. GOZEN garde l’argent et vous le verse dès que la mission est terminée. Retrait : frais LigdiCash de ${pct(dcashRate('out'))}.</span></div><div class="gz-card gz-wd"><div class="grow"><span class="gz-fine">Disponible au retrait</span><b class="gz-earn-v num">${fcfa(avail)}</b>${pend ? `<span class="gz-fine num">${fcfa(pend)} en traitement</span>` : ''}</div><button class="btn gz-btn dark" data-a="p_sheet" data-t="payout" ${avail >= 5000 ? '' : 'disabled'}>Retirer</button></div>
  <h3 class="gz-h3">Paiements reçus</h3>
  <div class="gz-list">${S.payouts.filter(x => x.partnerId === p.id).map(x => `<div class="gz-row">${payLogo({ 'Orange Money': 'orange', 'Moov Money': 'moov', Wave: 'wave' }[x.method] || 'orange')}<span class="grow"><b>${x.method}</b><span class="num">${x.id} · ${dmy(x.ts)}</span></span><span class="gz-row-r"><b class="num">${fcfa(x.amount)}</b><span class="gz-tag ${x.status === 'paid' ? 'ok' : 'warn'}">${x.status === 'paid' ? 'Payé' : 'En traitement'}</span></span></div>`).join('') || emptyState('cash', 'Aucun paiement', 'Vos retraits apparaîtront ici.')}</div>${simNote()}<div class="gz-end"></div></div></main>`;
}

/* ---------- progression ---------- */
function pProgress() {
  const p = me();
  const badges = [['Premier trajet', p.missions >= 1, 'moto'], ['50 missions', p.missions >= 50, 'trophy'], ['100 missions', p.missions >= 100, 'trophy'], ['Pilote fiable', p.metrics.cancel <= .03, 'shield'], ['Excellence du service', p.rating >= 4.9, 'star'], ['1 an chez GOZEN', now() - p.joined > 365 * 86400000, 'clock']];
  const metrics = [['Taux de réussite', p.metrics.success], ['Ponctualité', p.metrics.punct], ['Satisfaction client', p.metrics.sat], ['Taux d’annulation (bas = mieux)', 1 - p.metrics.cancel]];
  return statusBar() + `<main class="gz-view" data-key="p-prog">${pBack('Progression', 'profile')}<div class="pad">
  <div class="gz-card"><div class="row between"><div><span class="gz-fine">Missions terminées</span><b class="gz-bigamt dark num" data-count="${p.missions}">${p.missions}</b></div><div style="text-align:right"><span class="gz-fine">Prochain badge</span><b>100 missions</b></div></div><div class="bar gz-bar-prog"><i style="width:${Math.min(100, p.missions)}%"></i></div></div>
  <h3 class="gz-h3">Badges</h3><div class="gz-badges">${badges.map(([l, ok, i]) => `<div class="gz-badgec ${ok ? '' : 'locked'}"><span>${ic(i)}</span>${l}</div>`).join('')}</div>
  <h3 class="gz-h3">Indicateurs</h3><div class="gz-card col" style="gap:14px">${metrics.map(([l, v]) => `<div><div class="row between small"><span>${l}</span><b class="num">${pct(v)}</b></div><div class="bar gz-bar-prog"><i style="width:${v * 100}%"></i></div></div>`).join('')}<div class="row between small"><span>Note client</span><b class="num">${String(p.rating).replace('.', ',')} / 5</b></div><div class="row between small"><span>Ancienneté</span><b class="num">${Math.floor((now() - p.joined) / 2592000000)} mois</b></div></div>
  <div class="gz-sec"><h2>Points fidélité pilote</h2><span class="gz-tag gold num">${fmt(p.points)} pts</span></div>
  <p class="gz-fine">Distincts des Zen. Gagnés par la qualité de service, jamais par la vitesse.</p>
  <div class="gz-list">${[['Révision moto offerte', 500], ['Casque homologué neuf', 800], ['10 Zen offerts', 300], ['Gilet réfléchissant GOZEN', 150]].map(([l, c]) => `<div class="gz-row"><span class="gz-row-ic gold">${ic('gift')}</span><span class="grow"><b>${l}</b><span class="num">${c} points</span></span><button class="btn gz-btn xs ${p.points >= c ? 'dark' : 'outline'}" data-a="p_reward" data-c="${c}" data-l="${esc(l)}" ${p.points >= c ? '' : 'disabled'}>Échanger</button></div>`).join('')}</div>${simNote()}<div class="gz-end s"></div></div></main>`;
}

/* ---------- véhicule ---------- */
function pVehicles() {
  const p = me(); const avail = S.motos.filter(x => x.status === 'available'); const rental = S.rentals.find(r => r.partnerId === p.id && r.status !== 'ended'); const plan = PU().rentPlan || 'jour';
  return statusBar() + `<main class="gz-view" data-key="p-veh">${pBack('Mon véhicule', 'profile')}<div class="pad">
  ${pVehHead()}
  <div class="gz-row card"><span class="gz-row-ic">${ic('moto')}</span><span class="grow"><b>Type d’usage</b><span>${{ perso: 'Véhicule personnel', location: 'Location GOZEN', autre: 'Autre véhicule' }[p.vehicle.type]}</span></span><span class="gz-tag ok">Autorisé</span></div>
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
  <div class="gz-card gz-avst ${p.online ? 'on' : ''}"><div class="row between"><div><b class="gz-h2">${paused ? 'En pause' : p.online ? 'Vous êtes en ligne' : 'Vous êtes hors ligne'}</b><span class="gz-fine">${paused ? 'Reprise possible à tout moment · fin prévue à ' + hhmm(a.pauseUntil) : p.online ? 'Les missions autour de vous s’affichent.' : 'Vous ne recevez aucune mission.'}</span></div>
  ${verified ? `<button class="gz-switch ${p.online ? 'on' : ''}" role="switch" aria-checked="${p.online}" aria-label="En ligne" data-a="p_online"><i></i></button>` : ''}</div>${verified ? '' : '<p class="gz-fine">Disponible après activation de votre compte en agence.</p>'}</div>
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
  const rows = Object.keys(PDOCS).map(k => { const x = f.docs[k]; const st = pDocState(x); return `<div class="gz-card gz-pdoc"><div class="row between"><span class="gz-row-ic">${ic(k === 'photo' ? 'camera' : 'idcard')}</span><span class="grow"><b>${PDOCS[k]}</b><span class="gz-fine num">${st === 'pending' ? 'Envoyé le ' + pFdate(now()) : (st === 'expired' ? 'Expiré le ' : 'Expire le ') + pFdate(x.exp)}</span></span>${pTag(st)}</div><button class="btn gz-btn xs outline block" data-a="p_docOpen" data-k="${k}" aria-label="Mettre à jour : ${PDOCS[k]}">${ic('camera', 'sm')}Mettre à jour</button></div>`; }).join('');
  const bad = Object.keys(PDOCS).filter(k => ['expired', 'renew'].includes(pDocState(f.docs[k]))).length;
  return pScreen('p-dos', 'Mes documents', p.status === 'active' ? 'profile' : 'home', `<p class="gz-fine">Documents contrôlés par ${esc(byId(S.agencies, p.agency).name)}. ${bad ? `<b>${bad} document${bad > 1 ? 's' : ''} à mettre à jour.</b>` : 'Tout est à jour.'}</p>${rows}<div class="hint">${ic('lock', 'sm')}<span>Documents chiffrés. Accès limité à votre agence.</span></div>`);
}
function pProfile() {
  const p = me(); const f = pProfOf(p); const ag = byId(S.agencies, p.agency); const mo = Math.floor((now() - p.joined) / 2592000000); const m = p.metrics;
  const stats = [[pct(f.accept), 'Acceptation'], [pct(m.cancel), 'Annulation'], [pct(m.punct), 'Ponctualité'], [fmt(p.missions), 'Missions'], [String(p.rating).replace('.', ','), 'Note moyenne'], [mo + ' mois', 'Ancienneté']];
  const st = p.status === 'active' ? ['Actif', 'ok'] : p.status === 'suspended' ? ['Suspendu', 'bad'] : ['En vérification', 'warn'];
  const nDoc = Object.keys(PDOCS).filter(k => ['expired', 'renew'].includes(pDocState(f.docs[k]))).length;
  return statusBar() + `<main class="gz-view" data-key="p-prof"><header class="gz-top plain"><h1 class="gz-title">Profil</h1></header><div class="pad">
  <div class="gz-card gz-me gz-pme"><div class="gz-avatar lg red" aria-hidden="true">${initials(p.name)}</div><div class="grow"><b>${esc(p.name)}</b><span class="num">ID ${p.id} · ${esc(ag.name)}</span><span class="num">Inscrit le ${pFdate(p.joined)}</span><span class="gz-pme-t"><span class="gz-tag ${st[1]}">${st[0]}</span><span class="gz-tag gold">${ic('trophy', 'sm')}Niveau ${pProfLevel(p.missions)}</span></span></div></div>
  <div class="gz-pstats">${stats.map(([v, l]) => `<div><b class="num">${v}</b><span>${l}</span></div>`).join('')}</div>
  <h3 class="gz-h3">Mon compte</h3><div class="gz-list">${pLink('pinfo', 'user', 'Informations personnelles', 'Téléphone, email, adresse, urgence')}${pLink('dossier', 'idcard', 'Documents', nDoc ? nDoc + ' à mettre à jour' : 'Tous à jour')}${pLink('vehicles', 'moto', 'Mes véhicules et location', esc((f.vehicles[0].brand + ' ' + f.vehicles[0].model).trim()))}${pLink('ppay', 'wallet', 'Paiements et retraits', esc(f.pay.method) + ' · ' + f.pay.number)}</div>
  <h3 class="gz-h3">Activité</h3><div class="gz-list">${pLink('pperf', 'star', 'Performance et avis', 'Avis clients, badges, objectifs')}${pLink('ptrain', 'trophy', 'Formation', 'Modules et progression')}${pLink('availability', 'clock', 'Disponibilité et zones', '')}${pLink('notifs', 'bell', 'Notifications', '')}</div>
  <h3 class="gz-h3">Apparence</h3><div class="gz-list"><div class="gz-row"><span class="gz-row-ic gold">${ic('eye')}</span><span class="grow"><b>Mode sombre</b><span>Fond foncé, plus doux la nuit</span></span>${pTog(pTheme() === 'dark', 'Mode sombre', 'p_theme', 'theme')}</div></div>
  <h3 class="gz-h3">Sécurité et aide</h3><div class="gz-list">${pLink('psec', 'shield', 'Sécurité', 'Appareils, code PIN, biométrie')}${pLink('ppriv', 'lock', 'Confidentialité', 'Position, données, offres')}${pLink('phelp', 'help', 'Aide et signalement', 'Agence, accident, paiement')}</div>
  <button class="btn gz-btn outline block" style="margin-top:16px" data-a="lockApp" data-app="partner">${ic('lock', 'sm')}Verrouiller l’application</button>
  <button class="btn gz-btn outline block" style="margin-top:10px" data-a="p_logout">${ic('logout', 'sm')}Se déconnecter</button>${simNote()}${akenCredit(true)}<div class="gz-end"></div></div></main>`;
}
function pInfo() {
  const p = me(); const f = pProfOf(p);
  return pScreen('p-info', 'Informations personnelles', 'profile', `<div class="gz-list">${pRow('phone', 'Téléphone', '', `<b class="num">${esc(f.phone)}</b>`)}${pRow('sms', 'Email', '', `<b>${esc(f.email)}</b>`)}${pRow('clock', 'Date de naissance', 'JJ/MM/AAAA', `<b class="num">${esc(f.birth)}</b>`)}${pRow('pin', 'Adresse', '', `<b>${esc(f.addr)}</b>`)}${pRow('chat', 'Langue', '', `<b>${esc(f.lang)}</b>`)}</div>
  <button class="btn gz-btn dark block" data-a="p_sheet" data-t="info">${ic('pen', 'sm')}Modifier mes informations</button>
  <h3 class="gz-h3">Contacts d’urgence</h3><p class="gz-fine">Prévenus par votre agence en cas d’accident grave.</p>
  <div class="gz-list">${f.emerg.map(c => `<div class="gz-row"><span class="gz-row-ic">${ic('heart')}</span><span class="grow"><b>${esc(c.name)}</b><span class="num">${esc(c.rel)} · ${esc(c.phone)}</span></span><button class="gz-icbtn" data-a="p_emDel" data-id="${c.id}" aria-label="Supprimer ${esc(c.name)}">${ic('x', 'sm')}</button></div>`).join('') || '<p class="gz-fine">Aucun contact.</p>'}</div>
  ${f.emerg.length < 3 ? `<button class="btn gz-btn outline block" data-a="p_sheet" data-t="emerg">${ic('plus', 'sm')}Ajouter un contact</button>` : ''}`);
}
function pPay() {
  const p = me(); const f = pProfOf(p); const lg = { 'Orange Money': 'orange', 'Moov Money': 'moov', Wave: 'wave' };
  const list = S.payouts.filter(x => x.partnerId === p.id);
  return pScreen('p-pay', 'Paiements et retraits', 'profile', `<div class="gz-card"><span class="gz-fine">Compte de retrait</span><div class="row" style="gap:12px;margin:8px 0">${payLogo(lg[f.pay.method])}<span class="grow"><b>${f.pay.method}</b><span class="num gz-fine" style="display:block">+223 ${f.pay.number}</span></span><span class="gz-tag ok">Vérifié</span></div><button class="btn gz-btn outline block" data-a="p_sheet" data-t="payacct">Changer de compte</button></div>
  <button class="btn gz-btn dark block" data-a="p_payNow">Retirer mes revenus</button>
  <h3 class="gz-h3">Historique des retraits</h3><div class="gz-list">${list.map(x => `<div class="gz-row">${payLogo(lg[x.method] || 'orange')}<span class="grow"><b>${x.method}</b><span class="num">${x.id} · ${dmy(x.ts)}</span></span><span class="gz-row-r"><b class="num">${fcfa(x.amount)}</b><span class="gz-tag ${x.status === 'paid' ? 'ok' : 'warn'}">${x.status === 'paid' ? 'Payé' : 'En cours'}</span></span></div>`).join('') || '<p class="gz-fine">Aucun retrait pour l’instant.</p>'}</div>
  ${pLink('earnings', 'chart', 'Voir tous mes revenus', '')}`);
}
function pPerf() {
  const p = me(); const f = pProfOf(p); const wk = S.missions.filter(m => m.partnerId === p.id && m.status === 'done' && (m.doneAt || 0) > now() - 7 * 86400000).length;
  const goals = [['Missions cette semaine', Math.max(wk, 3), 15], ['Note client d’au moins 4,8', Math.min(p.rating, 5) * 10, 48], ['Aucune annulation', Math.round((1 - p.metrics.cancel) * 100), 100]];
  const badges = [['Premier trajet', p.missions >= 1, 'moto'], ['50 missions', p.missions >= 50, 'trophy'], ['Pilote fiable', p.metrics.cancel <= .03, 'shield'], ['Excellence', p.rating >= 4.9, 'star']];
  return pScreen('p-perf', 'Performance', 'profile', `<div class="gz-pstats"><div><b class="num">${String(p.rating).replace('.', ',')}</b><span>Note · ${p.reviews} avis</span></div><div><b class="num">${pct(f.accept)}</b><span>Acceptation</span></div><div><b class="num">${pct(p.metrics.punct)}</b><span>Ponctualité</span></div></div>
  <h3 class="gz-h3">Objectifs de la semaine</h3><div class="gz-card col" style="gap:14px">${goals.map(([l, c, t]) => `<div><div class="row between small"><span>${l}</span><b class="num">${l.startsWith('Missions') ? c + ' / ' + t : c >= t ? 'Atteint' : 'En cours'}</b></div><div class="bar gz-bar-prog" role="progressbar" aria-label="${l}" aria-valuenow="${Math.min(100, c / t * 100) | 0}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.min(100, c / t * 100)}%"></i></div></div>`).join('')}</div>
  <h3 class="gz-h3">Avis récents</h3><div class="gz-list">${f.reviews.map(r => `<div class="gz-row gz-rev"><span class="gz-avatar sm">${initials(r.who)}</span><span class="grow"><b>${esc(r.who)} <span class="gz-stars" aria-label="${r.r} sur 5">${'★'.repeat(r.r)}${'☆'.repeat(5 - r.r)}</span></b><span>« ${esc(r.text)} »</span></span><span class="gz-fine num">${dmy(r.ts)}</span></div>`).join('')}</div>
  <h3 class="gz-h3">Badges</h3><div class="gz-badges">${badges.map(([l, ok, i]) => `<div class="gz-badgec ${ok ? '' : 'locked'}"><span>${ic(i)}</span>${l}</div>`).join('')}</div>${pLink('progress', 'trophy', 'Points et récompenses', fmt(p.points) + ' points')}`);
}
function pTrain() {
  const f = pProfOf(me()); const done = PTRAIN.filter(t => f.train[t[0]] >= t[2]).length;
  return pScreen('p-train', 'Formation', 'profile', `<p class="gz-fine">${done} formation${done > 1 ? 's' : ''} terminée${done > 1 ? 's' : ''} sur ${PTRAIN.length}. Chaque module dure environ 5 minutes.</p>${PTRAIN.map(([id, n, tot, sub]) => { const c = f.train[id]; const ok = c >= tot; return `<div class="gz-card"><div class="row between"><div><b>${n}</b><span class="gz-fine" style="display:block">${sub}</span></div><span class="gz-tag ${ok ? 'ok' : c ? 'warn' : ''}">${ok ? 'Terminé' : c ? 'En cours' : 'À commencer'}</span></div><div class="bar gz-bar-prog" role="progressbar" aria-label="${n}" aria-valuenow="${c}" aria-valuemin="0" aria-valuemax="${tot}"><i style="width:${c / tot * 100}%"></i></div><div class="row between"><span class="gz-fine num">${c} / ${tot} modules</span>${ok ? '' : `<button class="btn gz-btn xs dark" data-a="p_train" data-id="${id}">${c ? 'Continuer' : 'Commencer'}</button>`}</div></div>`; }).join('')}`);
}
function pSec() {
  const p = me(); const f = pProfOf(p);
  return pScreen('p-sec', 'Sécurité', 'profile', `<h3 class="gz-h3" style="margin-top:0">Connexion</h3><div class="gz-list">
  <div class="gz-row"><span class="gz-row-ic ok">${ic('lock')}</span><span class="grow"><b>Code PIN</b><span>${f.pin.on ? 'Activé' + (f.pin.ts ? ' · changé le ' + pFdate(f.pin.ts) : '') : 'Désactivé'}</span></span>${pTog(f.pin.on, 'Code PIN', 'p_tog', 'pin')}</div>
  ${pRow('pen', 'Changer mon code PIN', '', ic('chev', 'sm'), 'data-a="p_sheet" data-t="pin"')}
  <div class="gz-row"><span class="gz-row-ic ok">${ic('shield')}</span><span class="grow"><b>Biométrie (simulée)</b><span>Empreinte ou visage, pour se connecter et retirer</span></span>${pTog(f.bio, 'Biométrie', 'p_tog', 'bio')}</div></div>
  <h3 class="gz-h3">Apparence</h3><div class="gz-list"><div class="gz-row"><span class="gz-row-ic gold">${ic('eye')}</span><span class="grow"><b>Mode sombre</b><span>Clair par défaut</span></span>${pTog(pTheme() === 'dark', 'Mode sombre', 'p_theme', 'theme')}</div></div>
  <h3 class="gz-h3">Appareils connectés</h3><div class="gz-list">${f.devices.map(d => `<div class="gz-row"><span class="gz-row-ic">${ic('phone')}</span><span class="grow"><b>${esc(d.name)}</b><span>${d.cur ? 'Cet appareil · en ligne' : 'Dernière activité ' + dmy(d.ts)}</span></span>${d.cur ? '<span class="gz-tag ok">Actuel</span>' : `<button class="btn gz-btn xs outline" data-a="p_devOut" data-id="${d.id}" aria-label="Déconnecter ${esc(d.name)}">Déconnecter</button>`}</div>`).join('')}</div>`);
}
function pPriv() {
  const p = me(); const f = pProfOf(p);
  const t = [['Partage de position', 'Seulement en ligne et en mission. Conservé ' + S.settings.gpsRetention + ' jours.', p.consent, 'consent'], ['Offres et conseils GOZEN', 'Messages sur les récompenses et les formations.', f.consent2.offers, 'offers'], ['Statistiques partagées avec l’agence', 'Note, ponctualité et missions.', f.consent2.stats, 'stats']];
  return pScreen('p-priv', 'Confidentialité', 'profile', `<div class="gz-list">${t.map(([l, s, on, k]) => `<div class="gz-row"><span class="grow"><b>${l}</b><span>${s}</span></span>${pTog(on, l, 'p_tog', k)}</div>`).join('')}</div>
  <h3 class="gz-h3">Mes données</h3><button class="btn gz-btn outline block" data-a="p_dataReq">${ic('upload', 'sm')}Demander une copie de mes données</button><p class="gz-fine">Vos documents sont chiffrés et vus seulement par votre agence. GOZEN ne vend jamais vos données.</p>`);
}
function pHelp() {
  const p = me(); const ag = byId(S.agencies, p.agency);
  return pScreen('p-help', 'Aide et signalement', 'profile', `<div class="gz-card"><b>${esc(ag.name)}</b><span class="gz-fine num" style="display:block">${esc(ag.phone)} · ${esc(ag.hours)}</span><button class="btn gz-btn dark block" style="margin-top:12px" data-a="p_call">${ic('phone', 'sm')}Contacter mon agence</button></div>
  <h3 class="gz-h3">Signaler un problème</h3><div class="gz-list">${Object.entries(PHELP).map(([k, l]) => pRow(k === 'accident' ? 'alert' : k === 'paiement' ? 'wallet' : k === 'bloque' ? 'lock' : k === 'colis' ? 'box' : 'user', l, '', ic('chev', 'sm'), `data-a="p_sheet" data-t="report" data-id="${k}"`)).join('')}</div><p class="gz-fine">En cas de danger, appelez d’abord les secours.</p>`);
}
function pVehHead() {
  const p = me(); const f = pProfOf(p);
  return f.vehicles.map(v => { const ok = v.insp > now(); return `<div class="gz-card"><div class="row between"><b>${esc((v.brand + ' ' + v.model).trim())}</b><span class="gz-tag ${ok ? 'ok' : 'bad'}">Inspection ${ok ? 'à jour' : 'à refaire'}</span></div><div class="kv"><span>Immatriculation</span><b class="num">${esc(v.plate)}</b></div><div class="kv"><span>Couleur · année</span><b class="num">${esc(v.color)} · ${v.year}</b></div><div class="kv"><span>Inspection valable jusqu’au</span><b class="num">${pFdate(v.insp)}</b></div><button class="btn gz-btn xs outline block" data-a="p_inspect" data-id="${v.id}">${v.inspBooked ? 'Rendez-vous pris' : 'Planifier une inspection'}</button></div>`; }).join('');
}

/* ---------- feuilles du profil ---------- */
const pDErr = () => PU().draftErr ? fieldErr(PU().draftErr) : '';
const PSHEETS = {
  info: (t, p) => { const d = PU().draft || {}; return `<h2 class="gz-h2">Mes informations</h2>${pfld('pi-ph', 'Téléphone', 'phone', '76 45 12 08', 'tel')}${pfld('pi-em', 'Email', 'email', 'nom@exemple.ml')}${pfld('pi-bi', 'Date de naissance (JJ/MM/AAAA)', 'birth', '14/03/1994', 'numeric')}${pfld('pi-ad', 'Adresse', 'addr', 'Quartier, rue')}<div class="field"><label for="pi-la">Langue</label><select id="pi-la" class="input" data-bind="ui.partner.draft.lang">${['Français', 'Bambara', 'Soninké', 'Peul'].map(l => `<option ${d.lang === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>${pDErr()}<button class="btn gz-btn red block" data-a="p_saveInfo">Enregistrer</button>`; },
  emerg: () => `<h2 class="gz-h2">Nouveau contact d’urgence</h2>${pfld('em-n', 'Nom', 'name', 'Fanta Diarra')}${pfld('em-r', 'Lien (épouse, frère, ami...)', 'rel', 'Épouse')}${pfld('em-p', 'Téléphone', 'phone', '66 10 20 30', 'tel')}${pDErr()}<button class="btn gz-btn red block" data-a="p_saveEm">Ajouter le contact</button>`,
  docup: (t) => { const ph = PU().draft?.photo; return `<h2 class="gz-h2">${PDOCS[t.id]}</h2><p class="gz-fine">Posez le document à plat, bien éclairé, sans reflet. Photo simulée.</p><div class="gz-camsim ${ph ? 'ok' : ''}" aria-hidden="true">${ic(ph ? 'check' : 'camera')}<span>${ph ? 'Photo prise' : 'Aperçu de la caméra'}</span></div><button class="btn gz-btn outline block" data-a="p_docPhoto">${ic('camera', 'sm')}${ph ? 'Reprendre la photo' : 'Prendre la photo'}</button>${pDErr()}<button class="btn gz-btn red block" style="margin-top:10px" data-a="p_docSend" data-k="${t.id}">Envoyer pour vérification</button>`; },
  payacct: () => { const d = PU().draft || {}; return `<h2 class="gz-h2">Compte de retrait</h2><div class="gz-list" role="radiogroup" aria-label="Moyen de retrait">${[['orange', 'Orange Money'], ['moov', 'Moov Money'], ['wave', 'Wave']].map(([lg, n]) => `<button class="gz-row" role="radio" aria-checked="${d.method === n}" data-a="p_dMethod" data-v="${n}">${payLogo(lg)}<span class="grow"><b>${n}</b></span><span class="radio" aria-hidden="true"></span></button>`).join('')}</div>${pfld('pa-n', 'Numéro du compte', 'number', '76 45 12 08', 'tel')}${pDErr()}<button class="btn gz-btn red block" data-a="p_savePay">Enregistrer</button><p class="gz-fine c">Simulation : aucun compte réel n’est relié.</p>`; },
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
    h = `<div class="gz-mcard-h"><span class="gz-tag red">${s.name}</span>${m.priority === 'urgent' ? '<span class="gz-tag urgent">Urgent</span>' : '<span class="gz-tag">Normale</span>'}</div><h2 class="gz-h2">${zoneName(m.from)} → ${zoneName(m.to)}</h2><div class="gz-fine num">${m.id} · ${km(m.km)} · environ ${etaMin(m.km)} min · ${VEHICLES[m.vehicle].name}</div>
    <div class="mapbox gz-mapcard">${mapSVG({ mission: m, aspect: 350 / 150, pxWidth: 350 })}</div>
    <div class="gz-card flat"><div class="kv"><span>Montant brut</span><b>${fcfa(m.price)}</b></div><div class="kv"><span>Commission GOZEN (${pct(S.settings.commission)})</span><b>−${fcfa(m.commission)}</b></div><div class="kv"><span>Frais LigdiCash (${pct(dcashRate('in'))})</span><b>−${fcfa(m.feeIn ?? dcashFee(m.price))}</b></div><div class="kv"><span>Revenu net estimé</span><b class="ok">${fcfa(pilotNet(m))}</b></div><div class="kv"><span>Coût d’accès</span><b class="red">${zen(m.zenCost)}</b></div><div class="kv"><span>Paiement client</span><b class="gz-kvpay">${payLogo(m.payment)}${payName(m.payment)}</b></div><div class="kv"><span>Client</span><b>${esc(c ? c.name.split(' ')[0] + ' ' + (c.name.split(' ')[1] || ' ')[0] + '.' : 'Client')}</b></div></div>
    ${m.note ? `<div class="hint">${ic('info', 'sm')}<span>${esc(m.note)}</span></div>` : ''}
    ${PU().acceptErr ? fieldErr(PU().acceptErr) : ''}
    ${PU().acceptErr && PU().needZen ? `<button class="btn gz-btn dark block" style="margin-bottom:8px" data-a="p_go" data-s="wallet">Recharger ${PU().needZen} Zen ou plus</button>` : ''}
    <div class="gz-act2"><button class="btn gz-btn outline" data-a="p_sheet" data-t="decline" data-id="${m.id}">Refuser</button><button class="btn gz-btn red" data-a="p_accept" data-id="${m.id}">Accepter · ${zen(m.zenCost)}</button></div><p class="gz-fine c num">Solde après réservation : ${fmt(zenAvail(p) - m.zenCost)} Zen. Refuser est sans pénalité.</p>`;
  }
  if (t.type === 'buy') {
    const k = byId(S.settings.packs, PU().wallet.pack);
    h = `<h2 class="gz-h2">Recharger ${k.zen} Zen</h2><p class="gz-fine num">${fcfa(k.price)}${k.bonus ? ` · dont ${k.bonus} Zen offerts` : ''}</p>
    <div class="gz-list">${[['om', 'orange', 'Orange Money', '+223 ' + esc(p.phone.slice(5))], ['moov', 'moov', 'Moov Money', 'Compte Moov Money'], ['wave', 'wave', 'Wave', 'Application Wave'], ['agency', null, 'En agence GOZEN', 'Payez au guichet avec une référence']].map(([id, logo, l, s]) => `<button class="gz-row" data-a="p_buy" data-m="${id}">${logo ? payLogo(logo) : `<span class="pay-logo cash">${ic('building')}</span>`}<span class="grow"><b>${l}</b><span>${s}</span></span>${ic('chev', 'sm')}</button>`).join('')}</div>
    <p class="gz-fine">Paiement simulé. Confirmation Face ID demandée avant chaque achat.</p>`;
  }
  if (t.type === 'decline') h = `<h2 class="gz-h2">Pourquoi refuser ?</h2><p class="gz-fine">Un motif court nous aide à mieux vous proposer des missions. Aucune pénalité.</p><div class="gz-list">${['Trop loin de moi', 'Prix trop bas', 'Véhicule non adapté', 'Je ne suis plus disponible', 'Autre raison'].map(s => `<button class="gz-row" data-a="p_decline" data-s="${s}" data-id="${t.id}"><span class="grow"><b>${s}</b></span>${ic('chev', 'sm')}</button>`).join('')}</div>`;
  if (t.type === 'debtpay') {
    const left = debtLeft(p.id); const dv = PU().debtPay || (PU().debtPay = { amt: Math.min(left, debtsOf(p.id).find(d => d.status === 'open')?.monthly || left), method: 'Orange Money' });
    h = `<h2 class="gz-h2">Rembourser GOZEN</h2><p class="gz-fine num">Reste à rembourser : ${fcfa(left)}. Payer plus tôt arrête la retenue de 30 % sur vos gains.</p>
    <div class="gz-chips">${[...new Set([debtsOf(p.id).find(d => d.status === 'open')?.monthly, left].filter(v => v > 0 && v <= left))].map(v => `<button class="gz-chip2" aria-pressed="${dv.amt === v}" data-a="p_debtAmt" data-v="${v}">${v === left ? 'Tout · ' + fcfa(v) : 'Mensualité · ' + fcfa(v)}</button>`).join('')}</div>
    <div class="gz-list" role="radiogroup" aria-label="Moyen de paiement">${[['orange', 'Orange Money'], ['moov', 'Moov Money'], ['wave', 'Wave'], ['card', 'Carte bancaire']].map(([lg, n]) => `<button class="gz-row" role="radio" aria-checked="${dv.method === n}" data-a="p_debtMethod" data-v="${n}">${payLogo(lg)}<span class="grow"><b>${n}</b><span>Via LigdiCash</span></span><span class="radio"></span></button>`).join('')}</div>
    <button class="btn gz-btn red block" data-a="p_debtPay">Payer ${fcfa(dv.amt)}</button><p class="gz-fine c">Vous pouvez aussi payer en espèces dans une agence GOZEN. Simulation : aucun argent réel.</p>`;
  }
  if (t.type === 'payout') {
    const av = payoutAvailable(p); const w = PU().payout || (PU().payout = { amt: Math.min(av, 25000), method: 'Orange Money' });
    h = `<h2 class="gz-h2">Retirer mes revenus</h2><p class="gz-fine num">Disponible : ${fcfa(av)}. Retrait minimum 5 000 FCFA.</p>
    <div class="field"><label for="wd-a">Montant (FCFA)</label><input id="wd-a" class="input num" inputmode="numeric" data-bind="ui.partner.payout.amt" value="${esc(w.amt)}"></div>
    <div class="gz-chips">${[10000, 25000, av].filter((v, i, a) => v >= 5000 && v <= av && a.indexOf(v) === i).map(v => `<button class="gz-chip2" data-a="p_wdAmt" data-v="${v}">${v === av ? 'Tout' : fmt(v)}</button>`).join('')}</div>
    <div class="gz-list" role="radiogroup" aria-label="Moyen de retrait">${[['orange', 'Orange Money'], ['moov', 'Moov Money'], ['wave', 'Wave']].map(([lg, n]) => `<button class="gz-row" role="radio" aria-checked="${w.method === n}" data-a="p_wdMethod" data-v="${n}">${payLogo(lg)}<span class="grow"><b>${n}</b><span>+223 ${esc(p.phone.slice(5))}</span></span><span class="radio"></span></button>`).join('')}</div>
    <div class="gz-card flat"><div class="kv"><span>Frais LigdiCash (${pct(dcashRate('out'))})</span><b class="num">−${fcfa(dcashOutFee(parseInt(String(w.amt).replace(/\D/g, ''), 10) || 0))}</b></div><div class="kv total"><span>Vous recevez</span><b class="num ok">${fcfa(Math.max(0, (parseInt(String(w.amt).replace(/\D/g, ''), 10) || 0) - dcashOutFee(parseInt(String(w.amt).replace(/\D/g, ''), 10) || 0)))}</b></div></div>
    ${PU().payoutErr ? fieldErr(PU().payoutErr) : ''}
    <button class="btn gz-btn red block" data-a="p_payout">Demander le retrait</button><p class="gz-fine c">Simulation : aucun argent réel n’est versé. Face ID demandé.</p>`;
  }
  if (t.type === 'paying') h = `<div class="gz-paying"><div class="gz-radar sm" aria-hidden="true"><span></span><span></span><div class="gz-radar-core">${ic('wallet')}</div></div><h2 class="gz-h2 c">En attente de validation</h2><p class="gz-fine c">Composez votre code secret Mobile Money sur la demande reçue. Simulation : validation automatique.</p></div>`;
  if (t.type === 'txr') {
    const x = byId(S.tx, t.id);
    h = `<div class="gz-menu-h"><img src="assets/logo.svg" alt="GOZEN" width="96" height="21"><b class="num">Reçu ${x.id}</b></div><div class="gz-card flat"><div class="kv"><span>Opération</span><b>${{ zen_buy: 'Achat de Zen', zen_consume: 'Consommation', zen_reserve: 'Réservation', zen_release: 'Remboursement' }[x.type]}</b></div><div class="kv"><span>Zen</span><b>${x.zen}</b></div>${x.fcfa ? `<div class="kv"><span>Montant</span><b>${fcfa(x.fcfa)}</b></div>` : ''}<div class="kv"><span>Moyen / référence</span><b>${esc(x.method || x.ref)}</b></div>${x.by ? `<div class="kv"><span>Agent</span><b>${esc(x.by)}</b></div>` : ''}<div class="kv"><span>Date</span><b>${dmy(x.ts)} ${hhmm(x.ts)}</b></div>${x.note ? `<div class="kv"><span>Motif</span><b>${esc(x.note)}</b></div>` : ''}</div><p class="gz-fine">Reçu de démonstration. Chaque opération est enregistrée dans un journal non modifiable.</p>`;
  }
  if (t.type === 'incident') h = `<h2 class="gz-h2">Signaler un incident</h2><p class="gz-fine">L’équipe opérations est alertée immédiatement.</p><div class="gz-list">${['Client ou destinataire injoignable', 'Adresse introuvable', 'Envoi endommagé', 'Panne du véhicule', 'Accident', 'Autre'].map(s => `<button class="gz-row" data-a="p_incident" data-s="${s}" data-id="${t.id}"><span class="grow"><b>${s}</b></span>${ic('chev', 'sm')}</button>`).join('')}</div>`;
  if (t.type === 'chat') {
    const m = byId(S.missions, t.id);
    h = `<h2 class="gz-h2">Messages</h2><div class="gz-chat">${m.chat.map(c => `<div class="msg ${c.from === 'partner' ? 'me' : ''}">${esc(c.text)}<small>${hhmm(c.ts)}</small></div>`).join('') || '<p class="small muted">Aucun message.</p>'}</div><div class="gz-quick">${['J’arrive dans 5 minutes', 'Je suis devant', 'Pouvez-vous descendre ?'].map(q => `<button class="gz-chip" data-a="p_chat" data-id="${m.id}" data-text="${q}">${q}</button>`).join('')}</div>`;
  }
  return sheetWrap(h, t.type === 'paying' ? '' : 'p_closeSheet');
}

/* ---------- actions ---------- */
function partnerLogin(pid) {
  requireBio('partner', 'Deuxième facteur : confirmez que c’est bien vous', () => {
    PU().current = pid; PU().authed = true; PU().locked = false; PU().screen = 'home'; PU().auth = { phone: '', otp: '' }; PU().sheet = null;
    const p = me(); p.lastLogin = now();
    S.sec.sessions.unshift({ id: seq('SE'), who: p.name, app: 'GOZEN Pilote', device: (phoneMode() ? 'Téléphone' : 'Navigateur') + ' · Bamako', ts: now(), method: 'OTP SMS + Face ID' });
    commit(); toast('partner', 'Connexion sécurisée réussie');
  });
}
const newOb = (o = {}) => Object.assign({ step: 1, phone: '', otp: '', first: '', last: '', birth: '', photo: false, zone: 'aci', addr: '', vtype: 'perso', docs: {}, agency: 'AG-ACI' }, o);
Object.assign(A, {
  p_go: d => { PU().screen = d.s; PU().sheet = null; commit(); },
  p_sendOtp: () => {
    const a = PU().auth; const v = phone8(a.phone);
    if (v.length !== 8) { a.err = 'Le numéro doit contenir 8 chiffres, par exemple 76 45 12 08.'; return commit(); }
    a.phone = v.replace(/(\d{2})(?=\d)/g, '$1 '); a.err = ''; a.tries = 0; a.otp = ''; PU().screen = 'otp'; commit(); toast('partner', 'SMS simulé envoyé : code 2580', 'info');
  },
  p_verifyOtp: () => {
    const a = PU().auth; if (PU().screen !== 'otp' || PU().authed) return;
    a.otp = digits4(a.otp);
    if (a.otp !== '2580') { a.tries = (a.tries || 0) + 1; a.err = a.tries >= 3 ? 'Trop d’essais. Connexion bloquée 15 minutes (simulation : réessayez).' : `Code incorrect. ${3 - a.tries} essai(s) restant(s).`; a.otp = ''; S.sec.failed.unshift({ ts: now(), app: 'GOZEN Pilote', who: '+223 ' + a.phone, reason: 'OTP incorrect' }); if (a.tries >= 3) a.tries = 0; return commit(); }
    const v = phone8(a.phone); const p = S.partners.find(x => phone8(x.phone) === v);
    if (!p) { PU().ob = newOb({ step: 3, phone: a.phone, otp: '2580' }); PU().screen = 'ob'; a.err = ''; commit(); return toast('partner', 'Numéro vérifié. Complétez votre inscription.', 'info'); }
    if (S.ui.partner.sheet?.type === 'bio') return;
    a.err = ''; partnerLogin(p.id);
  },
  p_logout: () => { PU().authed = false; PU().screen = 'login'; PU().sheet = null; PU().auth = { phone: '', otp: '' }; commit(); },
  p_startOb: () => { PU().ob = newOb(); PU().screen = 'ob'; commit(); },
  p_obBack: () => { const o = PU().ob; o.err = ''; if (o.step <= 1) PU().screen = 'login'; else o.step--; commit(); },
  p_obSet: d => { const o = PU().ob; o[d.k] = d.k === 'photo' ? true : d.v; o.err = ''; commit(); },
  p_obDoc: d => { PU().ob.docs[d.k] = true; commit(); toast('partner', 'Document téléversé et chiffré (simulé)'); },
  p_obNext: () => {
    const o = PU().ob; o.err = '';
    const chk = { 1: () => phone8(o.phone).length === 8 || 'Saisissez un numéro à 8 chiffres.', 2: () => digits4(o.otp) === '2580' || 'Code incorrect (démo : 2580).', 3: () => (o.first.trim() && o.last.trim() && o.birth) || 'Prénom, nom et date de naissance sont obligatoires.', 4: () => o.photo || 'Prenez un selfie pour continuer.', 5: () => o.addr.trim().length > 2 || 'Indiquez une adresse précise ou un repère.', 7: () => ['cni', 'permis', 'residence', 'photo'].every(k => o.docs[k]) || 'Ajoutez les 4 documents obligatoires.' }[o.step];
    const r = chk ? chk() : true; if (r !== true) { o.err = r; return commit(); }
    if (o.step === 1) o.phone = phone8(o.phone).replace(/(\d{2})(?=\d)/g, '$1 ');
    if (o.step < 9) { o.step++; return commit(); }
    const id = 'P-' + String(S.partners.length + 1).padStart(2, '0'); const z = ZONES[o.zone];
    const docs = {}; Object.keys(DOC_TYPES).forEach(k => docs[k] = o.docs[k] ? 'pending' : 'missing');
    S.partners.push({ id, name: o.first.trim() + ' ' + o.last.trim(), first: o.first.trim(), phone: '+223 ' + o.phone, zone: o.zone, pos: { x: z.x, y: z.y }, status: 'pending', online: false, agency: o.agency, rating: 0, reviews: 0, missions: 0, zen: 0, reserved: 0, points: 0, joined: now(), docs, metrics: { success: 0, punct: 0, cancel: 0, sat: 0 }, vehicle: { type: o.vtype, model: o.vtype === 'perso' ? 'À vérifier en agence' : '—', plate: '—' }, consent: true, earn: [], addr: o.addr });
    notify('partner:' + id, 'Dossier envoyé', `Présentez-vous à ${byId(S.agencies, o.agency).name} avec vos originaux.`, 'info', 'sms');
    PU().ob = null; partnerLogin(id);
  },
  p_online: () => { const p = me(); if (p.status !== 'active') return; p.online = !p.online; commit(); toast('partner', p.online ? 'Vous êtes en ligne : position partagée pendant le service' : 'Vous êtes hors ligne', 'info'); },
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
  p_earnTab: d => { PU().earnTab = d.v; commit(); },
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
