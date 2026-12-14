/* GOZEN Partner — application des Partenaires GOZEN (terrain). Thème sombre navy. */
'use strict';

const PU = () => S.ui.partner;
const me = () => byId(S.partners, PU().current);
const pKey = () => 'partner:' + PU().current;
const EXEC = ['accepted', 'to_pickup', 'at_pickup', 'picked', 'delivering', 'at_dest', 'done'];
const EXEC_LABELS = ['Mission acceptée', 'Navigation vers la collecte', 'Arrivée à la collecte', 'Collecte confirmée', 'Livraison en cours', 'Arrivée à destination', 'Mission terminée'];
const CONTACTLESS = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true" style="opacity:.8"><path d="M8 8.5a5 5 0 0 1 0 7M11.5 6a8.5 8.5 0 0 1 0 12M15 3.5a12 12 0 0 1 0 17"/></svg>';

R.partner = function () {
  const u = PU();
  const wrap = h => `<div class="app-partner" style="display:flex;flex-direction:column;flex:1;min-height:0;background:var(--ivory);color:var(--ink)">${h}</div>`;
  if (!u.authed) return wrap(({ login: pLogin, otp: pOtp, ob: pOnboarding }[u.screen] || pLogin)() + (u.sheet ? pSheet(u.sheet) : ''));
  if (u.locked) return wrap(lockScreen('partner', me().first, true) + (u.sheet ? pSheet(u.sheet) : ''));
  const scr = u.screen;
  const body = ({ home: pHome, missions: pMissions, exec: pExec, wallet: pWallet, earnings: pEarnings, progress: pProgress, vehicles: pVehicles, dossier: pDossier, profile: pProfile, notifs: () => notifScreen('partner', 'p_go', 'home') }[scr] || pHome)();
  const tabs = ['home', 'missions', 'wallet', 'earnings', 'profile'].includes(scr) ? pTabbar(scr) : '';
  return wrap(body + tabs + (u.sheet ? pSheet(u.sheet) : '')) ;
};
function pTabbar(cur) {
  const act = activeOf(me().id);
  const t = [['home', 'home', 'Accueil'], ['missions', 'list', 'Missions'], ['wallet', 'wallet', 'Mes Zen'], ['earnings', 'chart', 'Revenus'], ['profile', 'user', 'Profil']];
  return `<nav class="tabbar navy" aria-label="Navigation GOZEN Partner">${t.map(([k, i, l]) => `<button data-a="p_go" data-s="${k}" ${cur === k ? 'aria-current="page"' : ''}>${ic(i)}${l}${k === 'missions' && act ? '<span style="position:absolute;top:2px;right:14px;width:8px;height:8px;border-radius:50%;background:var(--coral);box-shadow:0 0 0 2px #18202D"></span>' : ''}</button>`).join('')}</nav>`;
}
const pBack = (t, s = 'home', extra = '') => backHead(t, 'p_go', s, extra);
const zenCard = (p, o = {}) => `<div class="zen-card"><div class="top"><span class="brand">${logoMark(24, 'rgba(255,255,255,.16)')}GOZEN <i>Zen</i></span>${CONTACTLESS}</div><div class="chipic" aria-hidden="true"></div>
  <div class="lbl">Solde disponible</div>
  <div class="foot"><div class="amt num">${fmt(zenAvail(p))}<small>Zen</small></div>${o.btn ? `<button class="btn sm" data-a="p_go" data-s="wallet">${ic('plus', 'sm')}Recharger</button>` : ''}</div>
  <div class="small num" style="color:#F1D2D8;margin-top:12px;font-size:12px">${p.reserved ? fmt(p.reserved) + ' Zen réservés pour la mission en cours · ' : ''}1 Zen = ${S.settings.zenValue} FCFA</div></div>`;
const pHead = (inner, pb = 20) => `<div class="p-head" style="padding-bottom:${pb}px">${inner}</div>`;

/* ---------- connexion partenaire : téléphone + OTP + biométrie ---------- */
function pLogin() {
  const u = PU();
  return statusBar('dark') + `<div class="scroll" data-key="p-login" style="background:radial-gradient(110% 60% at 100% 0%,rgba(198,165,107,.14),transparent 60%),#141B26;color:#fff;padding:20px 28px 24px;display:flex;flex-direction:column">
  <div class="row" style="gap:14px">${logoMark(46, '#941F32')}<div><div style="font-family:var(--f-display);font-weight:800;font-size:21px;letter-spacing:-.03em;line-height:1.1">GOZEN Partner</div><div class="small" style="color:#9AA5B5">Espace des Partenaires GOZEN</div></div></div>
  <h1 class="h-display" style="font-size:36px;margin:48px 0 12px;letter-spacing:-.045em">Vos missions,<br>vos Zen,<br>vos revenus.</h1>
  <p style="color:#B4BDCB;margin:0 0 28px;font-size:14.5px">Connexion sécurisée : code SMS puis Face ID ou empreinte.</p>
  <label class="small" for="p-phone" style="font-weight:600;color:#DDE3EC">Numéro de téléphone</label>
  <div class="row" style="margin-top:8px;gap:8px"><span class="chip" style="height:54px;border-radius:16px;padding:0 14px;background:#1F2939;color:#fff;font-size:15px;box-shadow:inset 0 0 0 1px #2D394C">+223</span><input id="p-phone" class="input num" inputmode="tel" maxlength="11" placeholder="76 45 12 08" data-bind="ui.partner.auth.phone" value="${esc(u.auth.phone)}"></div>
  ${u.auth.err ? `<div class="err" style="margin-top:10px">${ic('alert', 'sm')}${esc(u.auth.err)}</div>` : ''}
  <div class="hint" style="margin-top:14px">${ic('info', 'sm')}<span>Démo : <b>76 45 12 08</b> (Moussa, vérifié) ou <b>76 90 14 38</b> (Hawa, dossier en vérification). Un autre numéro ouvre l’inscription.</span></div>
  <div style="margin-top:auto;padding-top:24px"><button class="btn primary block" data-a="p_sendOtp">Recevoir le code</button><button class="btn block" style="color:#fff;margin-top:6px;box-shadow:none" data-a="p_startOb">Devenir Partenaire GOZEN</button></div></div>`;
}
function pOtp() {
  const u = PU();
  return statusBar('dark') + `<div class="scroll" data-key="p-otp" style="background:#141B26;color:#fff;padding:8px 28px 24px;display:flex;flex-direction:column">
  <div><button class="back" data-a="p_go" data-s="login" aria-label="Retour">${ic('back')}</button></div>
  <h1 class="h1" style="color:#fff;margin:26px 0 8px">Code de vérification</h1><p style="color:#B4BDCB;margin:0 0 22px">Envoyé au +223 ${esc(u.auth.phone)}.</p>
  <input class="input num" aria-label="Code à 4 chiffres" style="font-size:28px;font-weight:600;letter-spacing:.5em;text-align:center;height:66px;padding-left:.5em" inputmode="numeric" maxlength="4" data-bind="ui.partner.auth.otp" value="${esc(u.auth.otp)}">
  ${u.auth.err ? `<div class="err" style="margin-top:10px">${ic('alert', 'sm')}${esc(u.auth.err)}</div>` : ''}
  <div class="hint" style="margin-top:14px">${ic('sms', 'sm')}<span>SMS simulé : code <b>2580</b>. 3 essais maximum, puis blocage 15 minutes.</span></div>
  <div style="margin-top:auto"><button class="btn primary block" data-a="p_verifyOtp">Vérifier</button></div></div>`;
}

/* ---------- inscription en 9 étapes ---------- */
const OB_STEPS = ['Téléphone', 'Vérification', 'Identité', 'Photo', 'Adresse', 'Transport', 'Documents', 'Agence', 'Envoi'];
function pOnboarding() {
  const o = PU().ob; const st = o.step;
  let b = '';
  if (st === 1) b = `<div class="field"><label for="ob-ph">Votre numéro (+223)</label><input id="ob-ph" class="input num" inputmode="tel" maxlength="11" data-bind="ui.partner.ob.phone" value="${esc(o.phone)}" placeholder="70 00 00 00"></div>`;
  if (st === 2) b = `<div class="field"><label for="ob-otp">Code reçu par SMS</label><input id="ob-otp" class="input num" style="font-size:24px;letter-spacing:.5em;text-align:center;padding-left:.5em" maxlength="4" inputmode="numeric" data-bind="ui.partner.ob.otp" value="${esc(o.otp)}"></div><div class="hint">${ic('sms', 'sm')}<span>SMS simulé : <b>2580</b></span></div>`;
  if (st === 3) b = `<div class="field"><label for="ob-fn">Prénom</label><input id="ob-fn" class="input" data-bind="ui.partner.ob.first" value="${esc(o.first)}"></div><div class="field"><label for="ob-ln">Nom</label><input id="ob-ln" class="input" data-bind="ui.partner.ob.last" value="${esc(o.last)}"></div><div class="field"><label for="ob-bd">Date de naissance</label><input id="ob-bd" class="input" type="date" data-bind="ui.partner.ob.birth" value="${esc(o.birth)}" style="color-scheme:dark"></div>`;
  if (st === 4) b = `<div style="text-align:center"><div class="avatar lg" style="width:120px;height:120px;font-size:36px;margin:10px auto 18px">${o.photo ? initials(o.first + ' ' + o.last) : ic('camera', 'lg')}</div><p class="small muted" style="max-width:280px;margin:0 auto 18px">Visage dégagé, sans lunettes de soleil ni casque. Cette photo est vue par les clients.</p><button class="btn ${o.photo ? 'light' : 'dark'}" data-a="p_obSet" data-k="photo" data-v="1">${o.photo ? 'Reprendre la photo' : 'Prendre un selfie'}</button>${o.photo ? '<p class="small" style="color:var(--ok)">Photo enregistrée (simulée). Contrôle de vivacité réussi.</p>' : ''}</div>`;
  if (st === 5) b = `<div class="field"><label for="ob-z">Quartier de résidence</label><select id="ob-z" class="input" data-bind="ui.partner.ob.zone">${Object.entries(ZONES).map(([k, z]) => `<option value="${k}" ${o.zone === k ? 'selected' : ''}>${z.name}</option>`).join('')}</select></div><div class="field"><label for="ob-ad">Adresse précise</label><input id="ob-ad" class="input" data-bind="ui.partner.ob.addr" value="${esc(o.addr)}" placeholder="Rue, porte, repère"></div>`;
  if (st === 6) b = [['perso', 'Ma propre moto', 'Carte grise et assurance demandées'], ['location', 'Louer une moto GOZEN', `Dès ${fcfa(S.settings.rentDay)} par jour, entretien inclus`], ['autre', 'Autre véhicule autorisé', 'Tricycle, vélo cargo : validé en agence']].map(([k, t, s]) => `<button class="opt" role="radio" aria-checked="${o.vtype === k}" data-a="p_obSet" data-k="vtype" data-v="${k}"><span class="ico navy">${ic(k === 'location' ? 'helmet' : 'moto')}</span><span class="grow"><b>${t}</b><br><span class="small muted">${s}</span></span><span class="radio"></span></button>`).join('');
  if (st === 7) b = Object.entries(DOC_TYPES).filter(([k]) => o.vtype === 'perso' || !['carte_grise', 'assurance'].includes(k)).map(([k, dt]) => `<div class="card row" style="margin-bottom:10px;padding:12px"><div class="doc-thumb">${ic('idcard')}</div><div class="grow small"><b>${dt.name}</b><br><span class="muted">${o.docs[k] ? 'Téléversé, chiffré' : dt.req ? 'Obligatoire' : 'Selon véhicule'}</span></div><button class="btn xs ${o.docs[k] ? 'light' : 'dark'}" data-a="p_obDoc" data-k="${k}">${o.docs[k] ? 'Remplacer' : 'Ajouter'}</button></div>`).join('') + `<div class="hint">${ic('lock', 'sm')}<span>Vos documents sont chiffrés et visibles uniquement par l’agence qui vérifie votre dossier.</span></div>`;
  if (st === 8) b = S.agencies.map(a => `<button class="opt" role="radio" aria-checked="${o.agency === a.id}" data-a="p_obSet" data-k="agency" data-v="${a.id}"><span class="ico">${ic('building')}</span><span class="grow"><b>${a.name}</b><br><span class="small muted">${a.hours} · ${a.phone}</span></span><span class="radio"></span></button>`).join('');
  if (st === 9) b = `<div class="card"><div class="kv"><span>Nom</span><b>${esc(o.first + ' ' + o.last)}</b></div><div class="kv"><span>Téléphone</span><b>+223 ${esc(o.phone)}</b></div><div class="kv"><span>Quartier</span><b>${zoneName(o.zone)}</b></div><div class="kv"><span>Véhicule</span><b>${{ perso: 'Moto personnelle', location: 'Location GOZEN', autre: 'Autre véhicule' }[o.vtype]}</b></div><div class="kv"><span>Documents</span><b>${Object.keys(o.docs).length} téléversés</b></div><div class="kv"><span>Agence</span><b>${byId(S.agencies, o.agency).name}</b></div></div><div class="hint" style="margin-top:12px">${ic('info', 'sm')}<span>Après l’envoi, présentez-vous à l’agence avec vos originaux. Les missions s’ouvrent uniquement après l’activation par un agent.</span></div>`;
  return statusBar('dark') + `<div class="p-head" style="padding:4px 20px 16px"><div class="row"><button class="back" data-a="p_obBack" aria-label="Retour">${ic('back')}</button><div class="grow"><div class="tiny num" style="color:#9AA5B5">Inscription · étape ${st} sur 9</div><h2 class="h2">${OB_STEPS[st - 1]}</h2></div></div><div class="steps-bar" style="margin:14px 0 0">${OB_STEPS.map((_, i) => `<i class="${i < st ? 'on' : ''}" style="${i < st ? 'background:var(--champ)' : 'background:#33415A'}"></i>`).join('')}</div></div>
  <div class="scroll pad" data-key="p-ob-${st}" style="padding-top:20px">${b}${o.err ? `<div class="err" style="margin-top:10px">${ic('alert', 'sm')}${esc(o.err)}</div>` : ''}</div>
  <div class="cta-bar" style="background:linear-gradient(to top,#141B26 72%,rgba(20,27,38,0))"><button class="btn ${st === 9 ? 'primary' : 'dark'} block" data-a="p_obNext">${st === 9 ? 'Envoyer mon dossier' : 'Continuer'}</button></div>`;
}

/* ---------- tableau de bord ---------- */
function pHome() {
  const p = me(); const act = activeOf(p.id); const open = S.missions.filter(m => m.status === 'open');
  const today = p.earn.filter(e => now() - e.ts < 86400000 && new Date(e.ts).getDate() === new Date().getDate());
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  const perDay = days.map(d => p.earn.filter(e => new Date(e.ts).toDateString() === d.toDateString()).reduce((s, e) => s + e.net, 0));
  const lbl = days.map(d => d.toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 3));
  const n = unread(pKey()); const verified = p.status === 'active';
  const done = p.earn.length; const total = p.earn.reduce((s, e) => s + e.net, 0);
  return statusBar('dark') + `<div class="scroll" data-key="p-home">
  <div class="p-head"><div class="row between"><div class="row" style="gap:12px"><div class="avatar" style="background:linear-gradient(135deg,#941F32,#C6A56B)">${initials(p.name)}</div><div><div class="hello">Bonjour ${esc(p.first)}</div><div class="small" style="color:#9AA5B5;display:flex;gap:5px;align-items:center;margin-top:2px">${verified ? `${ic('shield', 'sm')} Partenaire vérifié · ${byId(S.agencies, p.agency).name}` : p.status === 'suspended' ? 'Compte suspendu' : 'Dossier en vérification'}</div></div></div>
  <button class="back" style="position:relative" data-a="p_go" data-s="notifs" aria-label="Notifications, ${n} non lues">${ic('bell')}${n ? `<span style="position:absolute;top:8px;right:9px;width:9px;height:9px;border-radius:50%;background:var(--coral);box-shadow:0 0 0 2px #232E40"></span>` : ''}</button></div>
  ${verified ? `<div class="online-card ${p.online ? 'on' : ''}"><span class="dot" style="color:${p.online ? '#5FD39A' : '#7B8798'};width:10px;height:10px"></span><div class="grow"><b>${p.online ? 'En ligne' : 'Hors ligne'}</b><div class="tiny" style="color:#9AA5B5;margin-top:1px">${p.online ? 'Position partagée pendant le service uniquement' : 'Vous ne recevez pas de missions'}</div></div><button class="toggle" role="switch" aria-checked="${p.online}" aria-label="Passer en ligne" data-a="p_online"></button></div>` : ''}</div>
  <div class="pad" style="margin-top:18px">
  ${!verified ? lockCard(p) : ''}
  ${act ? `<button class="card row" style="width:100%;text-align:left;margin-bottom:16px;box-shadow:inset 0 0 0 1.5px var(--coral)" data-a="p_go" data-s="exec"><span class="ico" style="background:var(--coral);color:#fff">${ic('navi')}</span><span class="grow"><b class="h3">Mission en cours · ${act.id}</b><br><span class="small muted">${STAGE_LABEL[act.status]} · ${zoneName(act.status === 'delivering' || act.status === 'at_dest' ? act.to : act.from)}</span></span>${ic('chev')}</button>` : ''}
  ${zenCard(p, { btn: true })}
  ${zenAvail(p) < 10 && verified ? `<div class="err" style="margin-top:12px">${ic('alert', 'sm')}<span>Solde bas : sans Zen, vous ne pouvez plus accepter de mission.</span></div>` : ''}
  <div class="stat-grid" style="margin-top:16px">
    <button class="stat" data-a="p_go" data-s="missions"><b>${open.length}</b><span>Disponibles</span></button><div class="stat"><b>${act ? 1 : 0}</b><span>En cours</span></div><div class="stat"><b>${p.missions}</b><span>Terminées</span></div>
    <div class="stat"><b>${fmt(today.reduce((s, e) => s + e.net, 0))}</b><span>FCFA aujourd’hui</span></div><div class="stat"><b>${String(p.rating || '—').replace('.', ',')}</b><span>Note · ${p.reviews} avis</span></div><div class="stat"><b>${pct(p.metrics.sat)}</b><span>Clients satisfaits</span></div></div>
  <div class="card" style="margin-top:16px"><div class="row between"><div><div class="small muted">Revenus nets, 7 jours</div><b class="h2 num" style="font-size:22px">${fcfa(perDay.reduce((a, b) => a + b, 0))}</b></div><button class="small" style="color:var(--champ);font-weight:600" data-a="p_go" data-s="earnings">Détails</button></div>
  <div style="margin-top:8px">${barChart(perDay, lbl, { label: 'Revenus nets par jour', fmt: v => fmt(v), w: 320, h: 130, color: '#E0C48E', soft: '#33415A' })}</div><div class="tiny muted num">Cumul depuis l’inscription : <b>${fcfa(total)}</b> sur ${done} missions</div></div>
  ${simNote()}<div style="height:20px"></div></div></div>
  <button class="fab" data-a="p_go" data-s="missions">${ic('list')}Missions</button>`;
}
function lockCard(p) {
  if (p.status === 'suspended') return `<div class="lock-card" style="margin-bottom:16px"><b class="h2">Compte suspendu</b><p class="small" style="color:#C9D0DB">${esc(p.note || 'Contactez votre agence.')}</p></div>`;
  const docsOk = Object.values(p.docs).every(s => s === 'valid' || s === 'missing');
  const steps = [['Dossier envoyé', true], ['Vérification des documents', docsOk], ['Contrôle d’identité en agence', false], ['Activation du compte', false]];
  return `<div class="lock-card" style="margin-bottom:16px"><div class="row" style="margin-bottom:10px">${ic('lock')}<b class="h2">Missions verrouillées</b></div><p class="small" style="color:#C9D0DB;margin-top:0">Présentez-vous à ${byId(S.agencies, p.agency).name} avec vos originaux. Un agent vérifie votre identité puis active votre compte.</p>
  <div class="timeline" style="margin-top:14px">${steps.map(([l, ok], i) => `<div class="tl ${ok ? 'done' : ''} ${!ok && (i === 0 || steps[i - 1][1]) ? 'cur' : ''}"><span class="b">${ok ? ic('check', 'sm') : ''}</span><span class="t">${l}</span></div>`).join('')}</div>
  <button class="btn dark sm" style="margin-top:16px" data-a="p_go" data-s="dossier">Voir mon dossier</button></div>`;
}

/* ---------- marketplace des missions ---------- */
function pMissions() {
  const p = me(); const f = PU().filters; const act = activeOf(p.id);
  let list = S.missions.filter(m => m.status === 'open' && S.settings.served[m.from]);
  if (f.type !== 'all') list = list.filter(m => m.service === f.type);
  if (f.urgent) list = list.filter(m => m.priority === 'urgent');
  if (f.zone !== 'all') list = list.filter(m => m.from === f.zone);
  const dFrom = m => dist(p.pos, ZONES[m.from]) * KM_PER_UNIT;
  list.sort({ dist: (a, b) => dFrom(a) - dFrom(b), pay: (a, b) => (b.price - b.commission) - (a.price - a.commission), zen: (a, b) => a.zenCost - b.zenCost }[f.sort]);
  const locked = p.status !== 'active';
  let body;
  if (locked) body = lockCard(p);
  else if (!p.online) body = emptyState('moto', 'Vous êtes hors ligne', 'Passez en ligne pour voir les missions autour de vous.', `<button class="btn dark" data-a="p_online">Passer en ligne</button>`);
  else if (!list.length) body = emptyState('search', 'Aucune mission avec ces filtres', 'De nouvelles missions arrivent toutes les minutes.', `<button class="btn light sm" data-a="p_resetFilters">Effacer les filtres</button>`);
  else body = list.map(m => missionCard(m, dFrom(m))).join('');
  return statusBar('dark') + `<div class="p-head" style="padding-bottom:14px"><div class="row between"><h1 class="h1" style="color:#fff">Missions</h1><span class="chip champ num">${fmt(zenAvail(p))} Zen</span></div>
  <div class="filters" style="margin-top:14px">${[['all', 'Toutes'], ...Object.entries(SERVICES).map(([k, s]) => [k, s.short])].map(([k, l]) => `<button data-a="p_filter" data-k="type" data-v="${k}" aria-pressed="${f.type === k}">${l}</button>`).join('')}</div>
  <div class="row" style="margin-top:10px;gap:8px"><select class="input sm" aria-label="Trier" data-bind="ui.partner.filters.sort"><option value="dist" ${f.sort === 'dist' ? 'selected' : ''}>Plus proches</option><option value="pay" ${f.sort === 'pay' ? 'selected' : ''}>Mieux payées</option><option value="zen" ${f.sort === 'zen' ? 'selected' : ''}>Moins de Zen</option></select>
  <select class="input sm" aria-label="Zone" data-bind="ui.partner.filters.zone"><option value="all">Toutes zones</option>${Object.entries(ZONES).map(([k, z]) => `<option value="${k}" ${f.zone === k ? 'selected' : ''}>${z.name}</option>`).join('')}</select>
  <button class="chip" style="height:42px;border-radius:13px;padding:0 14px;flex:none;${f.urgent ? 'background:var(--coral);color:#fff' : ''}" data-a="p_filter" data-k="urgent" aria-pressed="${f.urgent}">Urgent</button></div></div>
  <div class="scroll pad" data-key="p-missions" style="padding-top:16px">${act && !locked ? `<button class="hint" style="width:100%;margin-bottom:12px;text-align:left" data-a="p_go" data-s="exec">${ic('navi', 'sm')}<span>Mission ${act.id} en cours : terminez-la avant d’en accepter une autre.</span></button>` : ''}${body}${simNote()}<div style="height:16px"></div></div>`;
}
function missionCard(m, dk) {
  const s = SERVICES[m.service];
  return `<button class="mcard ${m.priority === 'urgent' ? 'urgent' : ''}" data-a="p_detail" data-id="${m.id}">
  <div class="row between"><span class="row" style="gap:8px"><span class="chip navy">${ic(s.icon, 'sm')}${s.short}</span>${m.priority === 'urgent' ? '<span class="chip bad">Urgent</span>' : ''}</span><span class="tiny muted num">${m.id} · ${when(m.createdAt)}</span></div>
  <div class="route"><i></i><span><b>${zoneName(m.from)}</b> <span class="muted small num">· à ${km(dk)} de vous</span></span><i class="d"></i><span><b>${zoneName(m.to)}</b> <span class="muted small num">· ${km(m.km)} · ${etaMin(m.km)} min</span></span></div>
  <div class="money"><div><b>${fcfa(m.price - m.commission)}</b><span>Net estimé</span></div><div><b>${fcfa(m.price)}</b><span>Brut</span></div><div><b>${zen(m.zenCost)}</b><span>Coût d’accès</span></div></div></button>`;
}

/* ---------- exécution de mission ---------- */
function pExec() {
  const p = me(); const m = activeOf(p.id) || byId(S.missions, PU().lastDone);
  if (!m) return statusBar('dark') + `<div class="scroll pad" data-key="p-exec-empty">${pBack('Mission en cours', 'missions')}${emptyState('navi', 'Aucune mission en cours', 'Acceptez une mission pour lancer la navigation.', `<button class="btn dark" data-a="p_go" data-s="missions">Voir les missions</button>`)}</div>`;
  const s = SERVICES[m.service]; const idx = EXEC.indexOf(m.status); const pr = PU().proof[m.id] || {};
  const c = byId(S.clients, m.clientId); const r = remainingKm(m);
  let panel = '';
  const skip = `<button class="btn light sm block" style="margin-top:10px" data-a="p_skip" data-id="${m.id}">Simuler l’arrivée (démo)</button>`;
  if (m.status === 'accepted') panel = `<p class="small muted" style="margin:0 0 12px">Collecte à <b style="color:var(--ink)">${zoneName(m.from)}</b>${m.note ? ` · « ${esc(m.note)} »` : ''}</p><button class="btn primary block" data-a="p_stage" data-id="${m.id}" data-s="to_pickup">${ic('navi', 'sm')}Démarrer la navigation</button>`;
  if (m.status === 'to_pickup') panel = `<div class="bar" style="margin:4px 0 12px"><i data-prog="${m.id}" style="width:${Math.round(m.progress * 100)}%"></i></div><p class="small muted" style="margin:0">Navigation GPS simulée vers ${zoneName(m.from)}. L’arrivée est détectée automatiquement.</p>${skip}`;
  if (m.status === 'at_pickup') panel = `<p class="small" style="margin:0 0 12px">${s.person ? 'Accueillez le client et vérifiez son prénom.' : 'Vérifiez l’envoi puis photographiez-le avant de partir.'}</p>${s.person ? '' : (pr.pickup ? `<div class="ph-wrap">${fakePhoto('pickup', m)}</div>` : `<button class="btn light block" data-a="p_photo" data-id="${m.id}" data-k="pickup">${ic('camera', 'sm')}Photo de collecte</button>`)}<button class="btn primary block" style="margin-top:12px" data-a="p_stage" data-id="${m.id}" data-s="picked" ${s.person || pr.pickup ? '' : 'disabled'}>${s.person ? 'Client à bord' : 'Confirmer la collecte'}</button>`;
  if (m.status === 'picked') panel = `<p class="small muted" style="margin:0 0 12px">Destination : <b style="color:var(--ink)">${zoneName(m.to)}</b>${m.recipient.name ? ` · ${esc(m.recipient.name)}` : ''}</p><button class="btn primary block" data-a="p_stage" data-id="${m.id}" data-s="delivering">${ic('navi', 'sm')}Démarrer la livraison</button>`;
  if (m.status === 'delivering') panel = `<div class="bar" style="margin:4px 0 12px"><i data-prog="${m.id}" style="width:${Math.round(m.progress * 100)}%"></i></div><p class="small muted" style="margin:0">En route vers ${zoneName(m.to)}. Respectez le code de la route : GOZEN ne récompense jamais la vitesse.</p>${skip}`;
  if (m.status === 'at_dest') {
    if (s.person) panel = `<button class="btn primary block" data-a="p_finish" data-id="${m.id}">Terminer la course</button>`;
    else panel = `<p class="small muted" style="margin:0 0 10px">Preuve de livraison requise : photo, code du destinataire et signature.</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end">
      <div class="field" style="margin:0"><label>Photo</label>${pr.drop ? `<div class="ph-wrap">${fakePhoto('drop', m)}</div>` : `<button class="btn light block" style="height:54px" data-a="p_photo" data-id="${m.id}" data-k="drop" aria-label="Photo de livraison">${ic('camera', 'sm')}Prendre</button>`}</div>
      <div class="field" style="margin:0"><label for="p-code">Code de réception</label><input id="p-code" class="input num" inputmode="numeric" maxlength="4" style="letter-spacing:.35em;font-size:20px;font-weight:600;text-align:center;padding-left:.35em" data-bind="ui.partner.code" value="${esc(PU().code || '')}"></div></div>
    <div class="field" style="margin:14px 0 0"><label>Signature du destinataire</label><canvas class="sigpad" id="sigpad" aria-label="Zone de signature"></canvas><div class="row between tiny muted" style="margin-top:2px"><span>${pr.sig ? '<span style="color:var(--ok)">Signature enregistrée</span>' : 'Signez avec le doigt'}</span><button class="small" style="padding:6px 0;color:var(--champ);font-weight:600" data-a="p_clearSig" data-id="${m.id}">Effacer</button></div></div>
    <div class="field" style="margin:6px 0 0"><label for="p-com">Commentaire (facultatif)</label><input id="p-com" class="input sm" data-bind="ui.partner.comment" value="${esc(PU().comment || '')}"></div>
    ${PU().execErr ? `<div class="err" style="margin-top:10px">${ic('alert', 'sm')}${esc(PU().execErr)}</div>` : ''}
    <button class="btn primary block" style="margin-top:14px" data-a="p_finish" data-id="${m.id}">Valider la livraison</button>`;
  }
  if (m.status === 'done') panel = `<div style="text-align:center"><span class="ico ok" style="margin:4px auto 10px;width:52px;height:52px;border-radius:50%">${ic('check', 'lg')}</span><h2 class="h2">Mission terminée</h2><div class="card flat" style="margin-top:14px;text-align:left"><div class="kv"><span>Rémunération brute</span><b>${fcfa(m.price)}</b></div><div class="kv"><span>Commission GOZEN (${pct(S.settings.commission)})</span><b>−${fcfa(m.commission)}</b></div><div class="kv"><span>Revenu net</span><b style="color:var(--ok)">${fcfa(m.price - m.commission)}</b></div><div class="kv"><span>Zen consommés</span><b>${zen(m.zenCost)}</b></div></div><button class="btn dark block" style="margin-top:14px" data-a="p_go" data-s="missions">Voir d’autres missions</button></div>`;
  const compact = m.status === 'at_dest' && !s.person; const mh = compact ? 168 : 250;
  return statusBar('dark') + `<div class="scroll" data-key="p-exec" style="position:relative">
  <div class="row pad" style="position:absolute;top:6px;left:0;right:0;z-index:4"><button class="back" style="background:rgba(255,255,255,.92);color:#202A39" data-a="p_go" data-s="home" aria-label="Retour">${ic('back')}</button><span class="grow"></span><span class="chip num" style="background:rgba(255,255,255,.92);color:#202A39;box-shadow:var(--sh-1)">${m.id}</span></div>
  <div class="mapbox map-full" style="height:${mh}px">${mapSVG({ mission: m, aspect: 366 / mh, pxWidth: 366 })}</div>
  <div class="stagecard"><div class="grab"></div><div class="exec-steps" aria-hidden="true">${EXEC.map((_, i) => `<i class="${i < idx ? 'on' : i === idx ? 'cur' : ''}"></i>`).join('')}</div>
  <div class="row between" style="margin-bottom:14px"><div><div class="tiny muted num">Étape ${idx + 1} sur 7</div><h2 class="h2">${EXEC_LABELS[idx]}</h2></div>${m.status !== 'done' ? `<div style="text-align:right"><b class="num" style="font-size:18px;font-family:var(--f-display);letter-spacing:-.03em" data-eta="${m.id}">${etaMin(r)} min</b><div class="tiny muted num" data-km="${m.id}">${km(r)}</div></div>` : ''}</div>
  <div>${panel}</div>
  ${m.status !== 'done' ? `<div class="card flat row" style="margin-top:16px;padding:12px"><div class="avatar sm">${initials(c?.name || 'Client')}</div><div class="grow small"><b>${esc(c?.name || 'Client')}</b><br><span class="muted">${s.name} · ${fcfa(m.price)} · ${PAYMENTS[m.payment].name}</span></div><button class="ico navy" data-a="p_call" aria-label="Appeler le client">${ic('phone', 'sm')}</button><button class="ico navy" data-a="p_sheet" data-t="chat" data-id="${m.id}" aria-label="Messages">${ic('chat', 'sm')}</button></div>
  <button class="btn ghost sm block" style="margin-top:10px" data-a="p_sheet" data-t="incident" data-id="${m.id}">${ic('alert', 'sm')}Signaler un incident</button>` : ''}
  <div style="height:16px"></div></div></div>`;
}

/* ---------- portefeuille Zen ---------- */
function pWallet() {
  const p = me(); const w = PU().wallet; const packs = S.settings.packs;
  const tx = S.tx.filter(t => t.partnerId === p.id && t.type.startsWith('zen_'));
  const histMap = { buy: tx.filter(t => t.type === 'zen_buy'), use: tx.filter(t => t.type === 'zen_consume' || t.type === 'zen_reserve'), refund: tx.filter(t => t.type === 'zen_release') };
  const req = S.rechargeReq.filter(r => r.partnerId === p.id && r.status === 'pending');
  const lbl = { zen_buy: 'Recharge', zen_consume: 'Consommation', zen_reserve: 'Réservation', zen_release: 'Remboursement' };
  return statusBar('dark') + `<div class="scroll" data-key="p-wallet"><div class="p-head" style="padding-bottom:18px"><h1 class="h1" style="color:#fff">Mes Zen</h1><p class="small" style="color:#9AA5B5;margin:6px 0 0">Les Zen servent à accéder aux missions. Ils sont distincts de vos revenus.</p></div>
  <div class="pad" style="margin-top:18px">${zenCard(p)}
  ${req.map(r => `<div class="hint" style="margin-top:12px">${ic('clock', 'sm')}<span>Recharge en agence en attente · référence <b>${r.id}</b> · ${byId(S.settings.packs, r.packId).zen} Zen. Présentez cette référence au guichet.</span></div>`).join('')}
  <div class="sec"><h2 class="h2">Acheter des Zen</h2></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${packs.map(k => `<button class="pack" role="radio" aria-checked="${w.pack === k.id}" data-a="p_pack" data-id="${k.id}"><b class="num">${k.zen}</b><span class="row pk"><span class="small muted">Zen</span>${k.bonus ? `<span class="chip champ bonus">+${k.bonus} offerts</span>` : ''}</span><div class="h3 num" style="margin-top:10px">${fcfa(k.price)}</div><div class="tiny muted num">${Math.round(k.price / k.zen)} FCFA le Zen</div></button>`).join('')}</div>
  <button class="btn primary block" style="margin-top:16px" data-a="p_sheet" data-t="buy">Payer ${fcfa(byId(packs, w.pack).price)}</button>
  <p class="tiny muted" style="margin:12px 0 0">Conditions : Zen valables 12 mois, non convertibles en argent. Réservés à l’acceptation, consommés à la fin de la mission, rendus si le client ou GOZEN annule.</p>
  <div class="sec"><h2 class="h2">Historique</h2></div>
  <div class="seg" style="margin-bottom:12px">${[['buy', 'Achats'], ['use', 'Consommations'], ['refund', 'Remboursements']].map(([k, l]) => `<button data-a="p_hist" data-v="${k}" aria-pressed="${w.hist === k}">${l}</button>`).join('')}</div>
  <div class="list">${histMap[w.hist].map(t => `<button class="li" data-a="p_sheet" data-t="txr" data-id="${t.id}"><span class="ico ${t.type === 'zen_buy' || t.type === 'zen_release' ? 'ok' : ''}">${ic(t.type === 'zen_buy' ? 'plus' : t.type === 'zen_release' ? 'refresh' : 'moto')}</span><span class="grow small"><b style="font-size:14px">${lbl[t.type]}</b><br><span class="muted num">${t.method || t.ref} · ${dmy(t.ts)} ${hhmm(t.ts)}</span></span><b class="num small" style="color:${t.type === 'zen_buy' || t.type === 'zen_release' ? 'var(--ok)' : 'var(--ink)'}">${t.type === 'zen_buy' || t.type === 'zen_release' ? '+' : '−'}${t.zen}</b></button>`).join('') || emptyState('wallet', 'Aucune opération', 'Vos recharges et consommations de Zen apparaîtront ici.')}</div>${simNote()}<div style="height:20px"></div></div></div>`;
}

/* ---------- revenus ---------- */
function pEarnings() {
  const p = me(); const tab = PU().earnTab;
  const span = { day: 1, week: 7, month: 30 }[tab];
  const rows = p.earn.filter(e => now() - e.ts < span * 86400000);
  const gross = rows.reduce((s, e) => s + e.gross, 0), com = rows.reduce((s, e) => s + e.commission, 0);
  let vals, lbls;
  if (tab === 'day') { vals = [7, 9, 11, 13, 15, 17, 19].map(h => rows.filter(e => { const x = new Date(e.ts).getHours(); return x >= h && x < h + 2; }).reduce((s, e) => s + e.net, 0)); lbls = ['7 h', '9 h', '11 h', '13 h', '15 h', '17 h', '19 h']; }
  else { const n = tab === 'week' ? 7 : 30; const days = [...Array(n)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1 - i)); return d; }); vals = days.map(d => p.earn.filter(e => new Date(e.ts).toDateString() === d.toDateString()).reduce((s, e) => s + e.net, 0)); lbls = days.map(d => tab === 'week' ? d.toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 3) : String(d.getDate())); }
  const avail = Math.max(0, p.earn.reduce((s, e) => s + e.net, 0) - S.payouts.filter(x => x.partnerId === p.id).reduce((s, x) => s + x.amount, 0) - 690000);
  return statusBar('dark') + `<div class="scroll" data-key="p-earn"><div class="p-head"><h1 class="h1" style="color:#fff">Revenus</h1><div class="seg dark" style="margin-top:14px">${[['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois']].map(([k, l]) => `<button data-a="p_earnTab" data-v="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>
  <div class="h-display num" style="font-size:40px;margin-top:18px;letter-spacing:-.05em">${fcfa(gross - com)}</div><div class="small num" style="color:#9AA5B5;margin-top:2px">Revenu net · ${rows.length} missions</div></div>
  <div class="pad" style="margin-top:18px"><div class="card">${tab === 'month' ? areaChart(vals, lbls, { w: 330, h: 150, label: 'Revenus nets sur 30 jours', color: '#E0C48E' }) : barChart(vals, lbls, { w: 330, h: 150, label: 'Revenus nets', color: '#E0C48E', soft: '#33415A' })}</div>
  <div class="card" style="margin-top:12px"><div class="kv"><span>Rémunération brute</span><b>${fcfa(gross)}</b></div><div class="kv"><span>Commissions GOZEN</span><b>−${fcfa(com)}</b></div><div class="kv"><span>Revenus nets</span><b style="color:var(--ok)">${fcfa(gross - com)}</b></div><div class="kv"><span>Missions réalisées</span><b>${rows.length}</b></div><div class="kv"><span>Revenu moyen par mission</span><b>${fcfa(rows.length ? (gross - com) / rows.length : 0)}</b></div></div>
  <div class="card row" style="margin-top:12px"><div class="grow"><div class="small muted">Disponible au retrait</div><b class="h2 num" style="font-size:22px">${fcfa(avail)}</b></div><button class="btn dark sm" data-a="p_payout" ${avail >= 5000 ? '' : 'disabled'}>Retirer</button></div>
  <div class="sec"><h2 class="h2">Paiements reçus</h2></div>
  <div class="list">${S.payouts.filter(x => x.partnerId === p.id).map(x => `<div class="li small"><span class="ico ok">${ic('cash')}</span><span class="grow"><b style="font-size:14px">${x.method}</b><br><span class="muted num">${x.id} · ${dmy(x.ts)}</span></span><span style="text-align:right"><b class="num">${fcfa(x.amount)}</b><br><span class="chip ${x.status === 'paid' ? 'ok' : 'warn'}">${x.status === 'paid' ? 'Payé' : 'En traitement'}</span></span></div>`).join('') || emptyState('cash', 'Aucun paiement', 'Vos retraits apparaîtront ici.')}</div>${simNote()}<div style="height:20px"></div></div></div>`;
}

/* ---------- progression et fidélité partenaire ---------- */
function pProgress() {
  const p = me();
  const badges = [['Premier trajet', p.missions >= 1, 'moto'], ['50 missions', p.missions >= 50, 'trophy'], ['100 missions', p.missions >= 100, 'trophy'], ['Partenaire fiable', p.metrics.cancel <= .03, 'shield'], ['Excellence du service', p.rating >= 4.9, 'star'], ['1 an chez GOZEN', now() - p.joined > 365 * 86400000, 'clock']];
  const metrics = [['Taux de réussite', p.metrics.success], ['Ponctualité', p.metrics.punct], ['Satisfaction client', p.metrics.sat], ['Taux d’annulation (bas = mieux)', 1 - p.metrics.cancel]];
  return statusBar('dark') + `<div class="scroll" data-key="p-prog">${pBack('Progression', 'profile')}<div class="pad">
  <div class="card"><div class="row between"><div><div class="small muted">Missions terminées</div><b class="h-display num" style="font-size:34px">${p.missions}</b></div><div style="text-align:right"><div class="small muted">Prochain badge</div><b>100 missions</b></div></div><div class="bar" style="margin-top:12px"><i style="width:${Math.min(100, p.missions)}%"></i></div></div>
  <div class="sec"><h2 class="h2">Badges</h2></div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${badges.map(([l, ok, i]) => `<div class="badge ${ok ? '' : 'locked'}"><span class="medal">${ic(i)}</span>${l}</div>`).join('')}</div>
  <div class="sec"><h2 class="h2">Indicateurs</h2></div><div class="card col" style="gap:14px">${metrics.map(([l, v]) => `<div><div class="row between small"><span>${l}</span><b class="num">${pct(v)}</b></div><div class="bar" style="margin-top:6px"><i style="width:${v * 100}%"></i></div></div>`).join('')}<div class="row between small"><span>Note client</span><b class="num">${String(p.rating).replace('.', ',')} / 5</b></div><div class="row between small"><span>Ancienneté</span><b class="num">${Math.floor((now() - p.joined) / 2592000000)} mois</b></div></div>
  <div class="sec"><h2 class="h2">Points fidélité partenaire</h2><span class="chip champ num">${fmt(p.points)} pts</span></div>
  <p class="small muted" style="margin:0 0 12px">Distincts des Zen. Gagnés par la qualité de service, jamais par la vitesse.</p>
  <div class="list">${[['Révision moto offerte', 500], ['Casque homologué neuf', 800], ['10 Zen offerts', 300], ['Gilet réfléchissant GOZEN', 150]].map(([l, c]) => `<div class="li"><span class="ico champ">${ic('gift')}</span><span class="grow small"><b style="font-size:14px">${l}</b><br><span class="muted num">${c} points</span></span><button class="btn xs ${p.points >= c ? 'dark' : 'light'}" data-a="p_reward" data-c="${c}" data-l="${esc(l)}" ${p.points >= c ? '' : 'disabled'}>Échanger</button></div>`).join('')}</div>${simNote()}<div style="height:20px"></div></div></div>`;
}

/* ---------- véhicules ---------- */
function pVehicles() {
  const p = me(); const avail = S.motos.filter(x => x.status === 'available'); const rental = S.rentals.find(r => r.partnerId === p.id && r.status !== 'ended');
  return statusBar('dark') + `<div class="scroll" data-key="p-veh">${pBack('Mon véhicule', 'profile')}<div class="pad">
  <div class="card row"><span class="ico navy">${ic('moto')}</span><div class="grow"><b>${esc(p.vehicle.model)}</b><div class="small muted num">${esc(p.vehicle.plate)} · ${{ perso: 'Véhicule personnel', location: 'Location GOZEN', autre: 'Autre véhicule' }[p.vehicle.type]}</div></div><span class="chip ok">Autorisé</span></div>
  ${rental ? `<div class="card" style="margin-top:12px"><div class="row between"><b class="h3">Contrat ${rental.id}</b><span class="chip ${rental.status === 'active' ? 'ok' : 'warn'}">${rental.status === 'active' ? 'Actif' : 'En attente agence'}</span></div><div class="kv"><span>Moto</span><b>${byId(S.motos, rental.motoId).model} · ${byId(S.motos, rental.motoId).plate}</b></div><div class="kv"><span>Formule</span><b>${rental.plan === 'jour' ? fcfa(S.settings.rentDay) + ' / jour' : fcfa(S.settings.rentWeek) + ' / semaine'}</b></div><div class="kv"><span>Prochaine échéance</span><b>${dmy(rental.nextDue)}</b></div><div class="kv"><span>Prochain entretien</span><b>dans ${byId(S.motos, rental.motoId).nextService} km</b></div></div>` : ''}
  <div class="sec"><h2 class="h2">Louer une moto GOZEN</h2></div><p class="small muted" style="margin:0 0 12px">Entretien et assurance inclus. Caution ${fcfa(S.settings.deposit)}, rendue au retour du véhicule.</p>
  ${avail.map(x => `<div class="card row" style="margin-bottom:10px"><span class="ico">${ic('moto')}</span><div class="grow small"><b>${x.model}</b><br><span class="muted num">${x.plate} · ${byId(S.agencies, x.agency).name} · ${fmt(x.km)} km</span></div><button class="btn xs dark" data-a="p_rent" data-id="${x.id}" ${rental ? 'disabled' : ''}>Demander</button></div>`).join('')}
  <div style="height:20px"></div></div></div>`;
}

/* ---------- mon dossier ---------- */
function pDossier() {
  const p = me();
  return statusBar('dark') + `<div class="scroll" data-key="p-dos">${pBack('Mon dossier', p.status === 'active' ? 'profile' : 'home')}<div class="pad">
  <p class="small muted" style="margin:0 0 14px">Documents vérifiés par ${byId(S.agencies, p.agency).name}. Les originaux sont contrôlés sur place avant activation.</p>
  ${Object.entries(DOC_TYPES).map(([k, dt]) => { const st = p.docs[k] || 'missing'; const [l, c] = DOC_STATUS[st]; return `<div class="card" style="margin-bottom:10px;padding:14px"><div class="row"><div class="doc-thumb">${ic('idcard')}</div><div class="grow"><b class="small" style="font-size:14px">${dt.name}</b><br><span class="chip ${c}" style="margin-top:4px">${l}</span></div>${['refused', 'renew', 'missing'].includes(st) ? `<button class="btn xs dark" data-a="p_upload" data-k="${k}">${st === 'missing' ? 'Ajouter' : 'Remplacer'}</button>` : ''}</div>${p.docNotes?.[k] && st === 'refused' ? `<div class="err" style="margin-top:10px">${ic('alert', 'sm')}Motif : ${esc(p.docNotes[k])}</div>` : ''}</div>`; }).join('')}
  <div class="hint">${ic('lock', 'sm')}<span>Documents chiffrés. Accès limité à votre agence, chaque consultation est journalisée.</span></div><div style="height:20px"></div></div></div>`;
}
function pProfile() {
  const p = me();
  const rows = [['idcard', 'Mon dossier', 'dossier'], ['moto', 'Mon véhicule et location', 'vehicles'], ['trophy', 'Progression et badges', 'progress'], ['bell', 'Notifications', 'notifs']];
  return statusBar('dark') + `<div class="scroll" data-key="p-prof"><div class="p-head"><div class="row" style="gap:16px"><div class="avatar lg" style="background:linear-gradient(135deg,#941F32,#C6A56B)">${initials(p.name)}</div><div><b class="h2" style="color:#fff;font-size:20px">${esc(p.name)}</b><div class="small num" style="color:#9AA5B5;margin-top:2px">${esc(p.phone)}</div><span class="chip ${p.status === 'active' ? 'ok' : 'warn'}" style="margin-top:8px">${p.status === 'active' ? 'Partenaire vérifié' : p.status === 'suspended' ? 'Suspendu' : 'En vérification'}</span></div></div></div>
  <div class="pad" style="margin-top:18px"><div class="list">${rows.map(([i, l, s]) => `<button class="li" data-a="p_go" data-s="${s}"><span class="ico navy">${ic(i)}</span><span class="grow" style="font-weight:500">${l}</span><span class="faint">${ic('chev', 'sm')}</span></button>`).join('')}</div>
  <div class="sec"><h2 class="h2">Sécurité</h2></div>
  <div class="list"><div class="li"><span class="ico ok">${ic('shield')}</span><span class="grow small"><b style="font-size:14px">Face ID activé</b><br><span class="muted">Demandé à la connexion, pour chaque achat de Zen et chaque retrait</span></span></div>
  <div class="li"><span class="ico ok">${ic('lock')}</span><span class="grow small"><b style="font-size:14px">Double authentification</b><br><span class="muted">Code SMS + biométrie · appareil de confiance : iPhone de ${esc(p.first)}</span></span></div>
  <div class="li"><span class="ico navy">${ic('pin')}</span><span class="grow small"><b style="font-size:14px">Partage de position</b><br><span class="muted">Uniquement en ligne et en mission. Conservé ${S.settings.gpsRetention} jours.</span></span><span class="toggle" role="switch" aria-checked="${p.consent}"></span></div></div>
  <button class="btn light block" style="margin-top:16px" data-a="lockApp" data-app="partner">${ic('lock', 'sm')}Verrouiller l’application</button>
  <button class="btn light block" style="margin-top:10px" data-a="p_logout">${ic('logout', 'sm')}Se déconnecter</button>${simNote()}<div style="height:20px"></div></div></div>`;
}

/* ---------- feuilles ---------- */
function pSheet(t) {
  let h = '';
  if (t.type === 'bio') return `<div class="sheet-back"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${bioSheetHTML('partner', t.purpose, true)}</div></div>`;
  const p = me();
  if (t.type === 'detail') {
    const m = byId(S.missions, t.id); if (!m) return '';
    const s = SERVICES[m.service]; const c = byId(S.clients, m.clientId);
    h = `<div class="row between"><span class="chip navy">${ic(s.icon, 'sm')}${s.name}</span>${m.priority === 'urgent' ? '<span class="chip bad">Urgent</span>' : '<span class="chip">Normale</span>'}</div><h2 class="h2" style="margin:10px 0 4px">${zoneName(m.from)} vers ${zoneName(m.to)}</h2><div class="small muted">${m.id} · ${km(m.km)} · environ ${etaMin(m.km)} min · ${VEHICLES[m.vehicle].name}</div>
    <div class="mapbox" style="height:150px;margin:12px 0">${mapSVG({ mission: m, aspect: 350 / 150, pxWidth: 350 })}</div>
    <div class="card"><div class="kv"><span>Montant brut</span><b>${fcfa(m.price)}</b></div><div class="kv"><span>Commission (${pct(S.settings.commission)})</span><b>−${fcfa(m.commission)}</b></div><div class="kv"><span>Revenu net estimé</span><b style="color:var(--ok)">${fcfa(m.price - m.commission)}</b></div><div class="kv"><span>Coût d’accès</span><b style="color:var(--burgundy)">${zen(m.zenCost)}</b></div><div class="kv"><span>Paiement client</span><b>${PAYMENTS[m.payment].name}</b></div><div class="kv"><span>Client</span><b>${esc(c ? c.name.split(' ')[0] + ' ' + c.name.split(' ')[1][0] + '.' : 'Client')}</b></div></div>
    ${m.note ? `<div class="hint" style="margin-top:10px">${ic('info', 'sm')}<span>${esc(m.note)}</span></div>` : ''}
    ${PU().acceptErr ? `<div class="err" style="margin-top:10px">${ic('alert', 'sm')}<span>${esc(PU().acceptErr)}</span></div>` : ''}
    ${PU().acceptErr && PU().needZen ? `<button class="btn dark block" style="margin-top:8px" data-a="p_go" data-s="wallet">Recharger ${PU().needZen} Zen ou plus</button>` : ''}
    <button class="btn primary block" style="margin-top:12px" data-a="p_accept" data-id="${m.id}">Accepter · ${zen(m.zenCost)}</button><p class="tiny muted" style="text-align:center">Solde après réservation : ${fmt(zenAvail(p) - m.zenCost)} Zen</p>`;
  }
  if (t.type === 'buy') {
    const k = byId(S.settings.packs, PU().wallet.pack);
    h = `<h2 class="h2">Recharger ${k.zen} Zen</h2><p class="small muted">${fcfa(k.price)}${k.bonus ? ` · dont ${k.bonus} Zen offerts` : ''}</p>
    <div class="list" style="margin:12px 0">${[['om', 'Orange Money', '+223 ' + esc(p.phone.slice(5)), 'wallet'], ['moov', 'Moov Money', 'Autre opérateur Mobile Money', 'wallet'], ['agency', 'En agence GOZEN', 'Payez au guichet avec une référence', 'building']].map(([id, l, s, i]) => `<button class="li" data-a="p_buy" data-m="${id}"><span class="ico ${id === 'om' ? 'champ' : 'navy'}">${ic(i)}</span><span class="grow small"><b>${l}</b><br><span class="muted">${s}</span></span>${ic('chev', 'sm')}</button>`).join('')}</div>
    <p class="tiny muted">Paiement simulé. Confirmation Face ID demandée avant chaque achat.</p>`;
  }
  if (t.type === 'paying') h = `<div style="text-align:center;padding:8px 0"><div class="radar" style="width:110px;height:110px"><div class="core" style="width:54px;height:54px;background:var(--navy)">${ic('wallet')}</div></div><h2 class="h2">En attente de validation</h2><p class="small muted">Composez votre code secret Mobile Money sur la demande reçue. Simulation : validation automatique.</p></div>`;
  if (t.type === 'txr') {
    const x = byId(S.tx, t.id);
    h = `<div class="row" style="gap:8px">${logoMark(30)}<h2 class="h2 grow">Reçu ${x.id}</h2></div><div class="card" style="margin-top:12px"><div class="kv"><span>Opération</span><b>${{ zen_buy: 'Achat de Zen', zen_consume: 'Consommation', zen_reserve: 'Réservation', zen_release: 'Remboursement' }[x.type]}</b></div><div class="kv"><span>Zen</span><b>${x.zen}</b></div>${x.fcfa ? `<div class="kv"><span>Montant</span><b>${fcfa(x.fcfa)}</b></div>` : ''}<div class="kv"><span>Moyen / référence</span><b>${esc(x.method || x.ref)}</b></div>${x.by ? `<div class="kv"><span>Agent</span><b>${esc(x.by)}</b></div>` : ''}<div class="kv"><span>Date</span><b>${dmy(x.ts)} ${hhmm(x.ts)}</b></div>${x.note ? `<div class="kv"><span>Motif</span><b>${esc(x.note)}</b></div>` : ''}</div><p class="tiny muted">Reçu de démonstration. Chaque opération est enregistrée dans un journal non modifiable.</p>`;
  }
  if (t.type === 'incident') h = `<h2 class="h2">Signaler un incident</h2><p class="small muted">L’équipe opérations est alertée immédiatement.</p><div class="list" style="margin-top:12px">${['Client ou destinataire injoignable', 'Adresse introuvable', 'Envoi endommagé', 'Panne du véhicule', 'Accident', 'Autre'].map(s => `<button class="li" data-a="p_incident" data-s="${s}" data-id="${t.id}"><span class="grow">${s}</span>${ic('chev', 'sm')}</button>`).join('')}</div>`;
  if (t.type === 'chat') {
    const m = byId(S.missions, t.id);
    h = `<h2 class="h2">Messages</h2><div class="col" style="margin:12px 0">${m.chat.map(c => `<div style="align-self:${c.from === 'partner' ? 'flex-end' : 'flex-start'};max-width:80%;background:${c.from === 'partner' ? 'var(--navy)' : '#fff'};color:${c.from === 'partner' ? '#fff' : 'inherit'};padding:9px 12px;border-radius:14px;font-size:14px">${esc(c.text)}</div>`).join('') || '<p class="small muted">Aucun message.</p>'}</div><div class="row wrap" style="gap:6px">${['J’arrive dans 5 minutes', 'Je suis devant', 'Pouvez-vous descendre ?'].map(q => `<button class="chip" data-a="p_chat" data-id="${m.id}" data-text="${q}">${q}</button>`).join('')}</div>`;
  }
  return `<div class="sheet-back" data-a="p_closeSheet"><div class="sheet" role="dialog" aria-modal="true" data-a="noop"><div class="grab"></div>${h}</div></div>`;
}

/* ---------- actions ---------- */
function partnerLogin(pid) {
  requireBio('partner', 'Deuxième facteur : confirmez que c’est bien vous', () => {
    PU().current = pid; PU().authed = true; PU().locked = false; PU().screen = 'home'; PU().auth = { phone: '', otp: '' };
    const p = me(); p.lastLogin = now();
    S.sec.sessions.unshift({ id: seq('SE'), who: p.name, app: 'GOZEN Partner', device: 'iPhone 14 · Bamako', ts: now(), method: 'OTP SMS + Face ID' });
    commit(); toast('partner', 'Connexion sécurisée réussie');
  });
}
Object.assign(A, {
  p_go: d => { PU().screen = d.s; PU().sheet = null; commit(); },
  p_sendOtp: () => { const v = PU().auth.phone.replace(/\D/g, ''); if (v.length !== 8) { PU().auth.err = 'Le numéro doit contenir 8 chiffres.'; return commit(); } PU().auth.err = ''; PU().auth.tries = 0; PU().screen = 'otp'; commit(); toast('partner', 'SMS simulé envoyé : code 2580', 'info'); },
  p_verifyOtp: () => {
    const a = PU().auth;
    if (a.otp !== '2580') { a.tries = (a.tries || 0) + 1; a.err = a.tries >= 3 ? 'Trop d’essais. Connexion bloquée 15 minutes (simulation : réessayez).' : `Code incorrect. ${3 - a.tries} essai(s) restant(s).`; S.sec.failed.unshift({ ts: now(), app: 'GOZEN Partner', who: '+223 ' + a.phone, reason: 'OTP incorrect' }); if (a.tries >= 3) a.tries = 0; return commit(); }
    const v = a.phone.replace(/\D/g, ''); const p = S.partners.find(x => x.phone.replace(/\D/g, '').endsWith(v));
    if (!p) { PU().ob = { step: 3, phone: a.phone, otp: '2580', first: '', last: '', birth: '', photo: false, zone: 'aci', addr: '', vtype: 'perso', docs: {}, agency: 'AG-ACI' }; PU().screen = 'ob'; a.err = ''; commit(); return toast('partner', 'Numéro vérifié. Complétez votre inscription.', 'info'); }
    a.err = ''; partnerLogin(p.id);
  },
  p_logout: () => { PU().authed = false; PU().screen = 'login'; PU().sheet = null; commit(); },
  p_startOb: () => { PU().ob = { step: 1, phone: '', otp: '', first: '', last: '', birth: '', photo: false, zone: 'aci', addr: '', vtype: 'perso', docs: {}, agency: 'AG-ACI' }; PU().screen = 'ob'; commit(); },
  p_obBack: () => { const o = PU().ob; o.err = ''; if (o.step <= 1) PU().screen = 'login'; else o.step--; commit(); },
  p_obSet: d => { const o = PU().ob; o[d.k] = d.k === 'photo' ? true : d.v; o.err = ''; commit(); },
  p_obDoc: d => { PU().ob.docs[d.k] = true; commit(); toast('partner', 'Document téléversé et chiffré (simulé)'); },
  p_obNext: () => {
    const o = PU().ob; o.err = '';
    const chk = { 1: () => o.phone.replace(/\D/g, '').length === 8 || 'Saisissez un numéro à 8 chiffres.', 2: () => o.otp === '2580' || 'Code incorrect (démo : 2580).', 3: () => (o.first.trim() && o.last.trim() && o.birth) || 'Prénom, nom et date de naissance sont obligatoires.', 4: () => o.photo || 'Prenez un selfie pour continuer.', 5: () => o.addr.trim().length > 2 || 'Indiquez une adresse précise ou un repère.', 7: () => ['cni', 'permis', 'residence', 'photo'].every(k => o.docs[k]) || 'Ajoutez les 4 documents obligatoires.' }[o.step];
    const r = chk ? chk() : true; if (r !== true) { o.err = r; return commit(); }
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
  p_accept: d => {
    const r = acceptMission(d.id, me().id);
    if (r.err) { PU().acceptErr = r.err === 'insufficient' ? `Solde insuffisant : il vous manque ${r.need} Zen pour cette mission.` : r.err; PU().needZen = r.need || 0; return commit(); }
    PU().sheet = null; PU().screen = 'exec'; PU().code = ''; PU().comment = ''; PU().execErr = ''; commit(); toast('partner', `Mission acceptée : ${zen(r.m.zenCost)} réservés`);
  },
  p_stage: d => { const m = byId(S.missions, d.id); if (m.partnerId !== me().id) return; setStage(m, d.s); commit(); },
  p_skip: d => { const m = byId(S.missions, d.id); m.progress = .999; },
  p_photo: d => { const pr = (PU().proof[d.id] ||= {}); pr[d.k] = true; const m = byId(S.missions, d.id); m.proof[d.k === 'pickup' ? 'pickupPhoto' : 'dropPhoto'] = true; commit(); toast('partner', 'Photo horodatée et géolocalisée (simulée)'); },
  p_clearSig: d => { const pr = PU().proof[d.id] || {}; pr.sig = null; commit(); },
  p_finish: d => {
    const m = byId(S.missions, d.id); if (m.partnerId !== me().id) return; const pr = PU().proof[d.id] || {};
    if (!SERVICES[m.service].person) {
      if (!pr.drop) { PU().execErr = 'Prenez la photo de livraison.'; return commit(); }
      if ((PU().code || '') !== m.otp) { PU().execErr = 'Code de réception incorrect. Demandez-le au destinataire (il le voit dans GOZEN Client).'; return commit(); }
      if (!pr.sig) { PU().execErr = 'Faites signer le destinataire.'; return commit(); }
      m.proof = { pickupPhoto: true, dropPhoto: true, code: true, signature: pr.sig, signName: m.recipient.name || 'Destinataire', comment: PU().comment };
    }
    PU().execErr = ''; PU().lastDone = m.id; completeMission(m); commit(); toast('partner', `Mission terminée : +${fcfa(m.price - m.commission)} net`);
  },
  p_pack: d => { PU().wallet.pack = d.id; commit(); },
  p_hist: d => { PU().wallet.hist = d.v; commit(); },
  p_buy: d => {
    const k = byId(S.settings.packs, PU().wallet.pack); const p = me();
    if (d.m === 'agency') { const r = { id: seq('RCH'), partnerId: p.id, packId: k.id, ts: now(), status: 'pending', agency: p.agency }; S.rechargeReq.unshift(r); PU().sheet = null; notify(pKey(), 'Référence de recharge créée', `${r.id} : présentez-la au guichet de ${byId(S.agencies, p.agency).name}.`, 'info'); commit(); return toast('partner', `Référence ${r.id} créée. Payez au guichet.`, 'info'); }
    requireBio('partner', `Autoriser l’achat de ${k.zen} Zen pour ${fcfa(k.price)}`, () => {
      PU().sheet = { type: 'paying' }; commit();
      setTimeout(() => { creditZen(p.id, k, d.m === 'om' ? 'Orange Money' : 'Moov Money', null, (d.m === 'om' ? 'OM-' : 'MV-') + Math.floor(10000 + Math.random() * 89999)); PU().sheet = null; PU().wallet.hist = 'buy'; commit(); toast('partner', `${k.zen} Zen ajoutés à votre solde`); }, 1700);
    });
  },
  p_earnTab: d => { PU().earnTab = d.v; commit(); },
  p_payout: () => requireBio('partner', 'Autoriser un retrait vers Orange Money', () => { S.payouts.unshift({ id: seq('PO'), partnerId: me().id, amount: 25000, method: 'Orange Money', ts: now(), status: 'pending' }); commit(); toast('partner', 'Demande de retrait de 25 000 FCFA envoyée'); }),
  p_reward: d => { me().points -= +d.c; commit(); toast('partner', `« ${d.l} » réservé. Retrait en agence.`); },
  p_rent: d => { const p = me(); S.rentals.unshift({ id: seq('LO'), partnerId: p.id, motoId: d.id, plan: 'jour', start: now(), status: 'pending', nextDue: now() + 86400000, paid: 0 }); commit(); toast('partner', 'Demande de location envoyée à l’agence', 'info'); },
  p_upload: d => { const p = me(); p.docs[d.k] = 'pending'; if (p.docNotes) delete p.docNotes[d.k]; commit(); toast('partner', 'Nouveau document envoyé pour vérification'); },
  p_call: () => toast('partner', 'Appel simulé via numéro masqué', 'info'),
  p_sheet: d => { PU().sheet = { type: d.t, id: d.id }; commit(); },
  p_closeSheet: () => { PU().sheet = null; commit(); },
  p_chat: d => { const m = byId(S.missions, d.id); m.chat.push({ from: 'partner', text: d.text, ts: now() }); notify('client:' + m.clientId, 'Message du partenaire', d.text, 'info'); commit(); },
  p_incident: d => { const m = byId(S.missions, d.id); S.tickets.unshift({ id: seq('TK'), type: 'incident', from: 'partner', who: me().name, missionId: m.id, subject: d.s, status: 'open', ts: now() }); PU().sheet = null; commit(); toast('partner', 'Incident transmis au centre d’opérations'); },
});

/* signature : branchée après chaque rendu */
function hookPartnerCanvas() {
  const cv = document.getElementById('sigpad'); if (!cv || cv.dataset.bound) return;
  const m = activeOf(me()?.id); if (!m) return;
  cv.dataset.bound = 1;
  const old = (PU().proof[m.id] || {}).sig;
  bindSignature(cv, url => { (PU().proof[m.id] ||= {}).sig = url; const s = cv.parentElement.querySelector('.tiny span'); if (s) s.innerHTML = '<span style="color:var(--ok)">Signature enregistrée</span>'; save(); });
  if (old) { const img = new Image(); img.onload = () => cv.getContext('2d').drawImage(img, 0, 0, cv.width / 2, cv.height / 2); img.src = old; }
}
