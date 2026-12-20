/* GOZEN Pilote — refonte « façon MOUV » (décembre 2026).
   Pour le terrain : un gros interrupteur En ligne protégé contre les touches par erreur (deux touches pour confirmer),
   une carte de course avec le montant en très gros, Accepter en vert et Refuser en rouge, une seule action à la fois
   pendant la course, l'encaissement des espèces bien visible et le statut lu à voix haute. Mode sombre par défaut.
   Remplace l'accueil, la barre d'onglets et habille la course et l'argent ; le reste de partner.js est gardé. Maquette : tout est simulé. */
'use strict';

const pVoiceOn = () => PU().voice !== false;
/* annonces vocales du pilote (une seule fois par événement) */
const P_SAID = {};
function pAnnounce(key, text) { if (P_SAID[key]) return; P_SAID[key] = 1; if (pVoiceOn()) setTimeout(() => gzSay(text), 250); }
const frKm = v => String(Math.round(v * 10) / 10).replace('.', ',');

/* ---------- mode sombre par défaut (une fois, même pour les anciennes données) ---------- */
const RpartnerV2 = R.partner;
R.partner = function () {
  const u = PU(); if (u.v3 !== 1) { u.v3 = 1; u.theme = 'dark'; if (u.voice === undefined) u.voice = true; }
  return RpartnerV2();
};

/* ---------- 3 onglets : Route, Argent, Moi ---------- */
pTabbar = function (cur) {
  const on = ['missions', 'exec'].includes(cur) ? 'home' : ['wallet', 'earnings'].includes(cur) ? 'earnings' : cur;
  const act = activeOf(me().id);
  const t = [['home', 'navi', 'Route'], ['earnings', 'wallet', 'Argent'], ['profile', 'user', 'Moi']];
  return `<nav class="tabbar gz-tabbar pv-tabs v3-tabs" data-key="p-tabbar" aria-label="Navigation GOZEN Pilote">${t.map(([k, i, l]) => `<button data-a="p_go" data-s="${k}" ${on === k ? 'aria-current="page"' : ''}${k === 'home' && act ? ' aria-label="Route, une course en cours"' : ''}><span class="gz-tab-ic" aria-hidden="true">${ic(i)}${k === 'home' && act ? '<i class="v3-tabdot" aria-hidden="true"></i>' : ''}</span><span class="gz-tab-l">${l}</span></button>`).join('')}</nav>`;
};

/* ---------- accueil « Route » ---------- */
const pHomeV2 = pHome;
pHome = function () {
  const p = me(); if (p.status !== 'active') return pHomeV2(); /* dossier en vérification ou suspendu : écran existant */
  const n = unread(pKey()); const act = activeOf(p.id); const armed = (PU().arm || 0) > Date.now();
  const today = p.earn.filter(e => new Date(e.ts).toDateString() === new Date(now()).toDateString());
  const tNet = today.reduce((s, e) => s + e.net, 0); const tCash = today.filter(e => e.cash).reduce((s, e) => s + e.net, 0);
  const zl = zenAvail(p); const low = zl < 10;
  const docIssue = Object.entries(p.docs).find(([, s]) => ['renew', 'refused'].includes(s));
  const declined = new Set((p.declined || []).map(x => x.id));
  const dFrom = m => dist(p.pos, ZONES[m.from]) * KM_PER_UNIT;
  const open = S.missions.filter(m => m.status === 'open' && S.settings.served[m.from] && !declined.has(m.id))
    .sort((a, b) => (b.priority === 'urgent') - (a.priority === 'urgent') || dFrom(a) - dFrom(b));
  const sw = `<button class="v3-go ${p.online ? 'on' : ''} ${armed ? 'armed' : ''}" data-a="p_goSwitch" role="switch" aria-checked="${p.online}" aria-label="${p.online ? 'En ligne' : 'Hors ligne'}. ${armed ? 'Touchez encore pour confirmer' : 'Touchez deux fois pour changer'}">
    <span class="v3-go-knob" aria-hidden="true">${ic(p.online ? 'check' : 'moto')}</span>
    <span class="v3-go-t"><b>${p.online ? 'En ligne' : 'Hors ligne'}</b><small>${armed ? (p.online ? 'Touchez encore pour arrêter' : 'Touchez encore pour commencer') : p.online ? 'Vous recevez les courses' : 'Touchez 2 fois pour commencer'}</small></span></button>`;
  const alerts = [
    low ? `<div class="v3-alert warn" role="alert">${ic('bolt')}<span class="grow"><b>Il vous reste ${zl} Zen</b><small>Sans Zen, pas de nouvelle course.</small></span><button class="v3-alert-b" data-a="p_go" data-s="wallet">Recharger</button></div>` : '',
    docIssue ? `<button class="v3-alert bad" data-a="p_go" data-s="dossier">${ic('alert')}<span class="grow"><b>Document à refaire</b><small>${DOC_TYPES[docIssue[0]].name}</small></span>${ic('chev', 'sm')}</button>` : '',
  ].join('');
  let inc = '';
  if (p.online && !act && open.length) {
    const m = open[0]; const s = SERVICES[m.service]; const dk = dFrom(m); const net = pilotNet(m);
    const speech = `Nouvelle course. ${fmt(net)} francs pour vous. Client à ${frKm(dk)} kilomètre. Trajet de ${frKm(m.km)} kilomètre. ${m.cash ? 'Paiement en espèces.' : 'Déjà payé par Mobile Money.'}`;
    pAnnounce('inc:' + m.id, speech);
    inc = `<section class="v3-inc${m.priority === 'urgent' ? ' urgent' : ''}" aria-label="Nouvelle course">
      <div class="v3-inc-h"><span class="v3-pill warn"><i class="v3-dot warn" aria-hidden="true"></i>Nouvelle course</span><span class="v3-inc-svc">${ic(s.icon || 'box', 'sm')}${s.short}${m.service === 'auto' && VEHICLES[m.vehicle] ? ' ' + VEHICLES[m.vehicle].name : ''}</span><button class="v3-say sm" data-a="p_say" data-v="${esc(speech)}" aria-label="Écouter la course">${ic('speaker')}</button></div>
      <div class="v3-inc-amt"><b class="num">${fmt(net)}</b><span>FCFA<small>pour vous</small></span></div>
      <div class="v3-inc-k">
        <div><span class="v3-ab a" aria-hidden="true"></span><span><b class="num">${km(dk)}</b><small>jusqu’au départ · ${esc(zoneName(m.from))}</small></span></div>
        <div><span class="v3-ab b" aria-hidden="true"></span><span><b class="num">${km(m.km)}</b><small>de trajet · vers ${esc(zoneName(m.to))}</small></span></div>
      </div>
      <div class="v3-inc-pay">${payLogo(m.cash ? 'cash' : m.payment)}<span class="grow">${m.cash ? '<b>Espèces</b> : vous encaissez à l’arrivée' : '<b>Déjà payé</b> : versé à la fin'}</span><span class="v3-inc-zen num">${ic('bolt', 'sm')}${m.zenCost} Zen</span></div>
      <div class="v3-inc-acts"><button class="v3-no" data-a="p_sheet" data-t="decline" data-id="${m.id}">${ic('x')}<span>Refuser</span></button><button class="v3-yes" data-a="p_quickAccept" data-id="${m.id}">${ic('check')}<span>Accepter</span></button></div>
    </section>`;
  }
  const empty = !p.online ? `<div class="v3-empty">${ic('moto', 'lg')}<b>Vous êtes hors ligne</b><span>Touchez deux fois le bouton du haut pour recevoir des courses.</span></div>`
    : !act && !open.length ? `<div class="v3-empty">${ic('search', 'lg')}<b>Pas de course pour l’instant</b><span>Restez en ligne : les courses arrivent toutes les minutes.</span></div>` : '';
  return statusBar() + `<main class="gz-view v3-phome" data-key="p-home">
  <header class="v3-top"><button class="pv-me" data-a="p_go" data-s="profile" aria-label="Moi : ${esc(p.name)}"><span class="gz-avatar">${initials(p.name)}</span></button><img src="assets/logo.svg" alt="GOZEN" width="92" height="20"><span class="grow"></span>${bell('p_go', n)}</header>
  ${sw}
  <button class="v3-today" data-a="p_go" data-s="earnings" aria-label="Aujourd’hui : ${fmt(tNet)} FCFA. Voir mon argent">
    <span class="grow"><small>Aujourd’hui pour vous</small><b class="num">${fmt(tNet)}<span>FCFA</span></b><span class="v3-today-s num">${today.length} course${today.length > 1 ? 's' : ''}${tCash ? ` · dont ${fcfa(tCash)} en espèces` : ''}</span></span>
    <span class="v3-today-k"><span class="${low ? 'warn' : ''}">${ic('bolt', 'sm')}<b class="num">${zl}</b> Zen</span><span>${ic('star', 'sm')}<b class="num">${String(p.rating || 0).replace('.', ',')}</b></span></span></button>
  ${alerts}
  ${act ? pLive(act) : ''}
  ${inc}${empty}
  ${p.online && open.length > 1 && !act ? `<button class="v3-more" data-a="p_go" data-s="missions">${ic('list', 'sm')}<span>Voir les ${open.length - 1} autres courses</span>${ic('chev', 'sm')}</button>` : ''}
  ${festCard('partner')}${simNote()}<div class="gz-end"></div></main>`;
};

/* ---------- course : une action à la fois, encaissement visible, voix ---------- */
function pStepSpeech(m) {
  const person = SERVICES[m.service].person;
  return {
    accepted: 'Course acceptée. Démarrez la navigation.',
    to_pickup: `Allez à ${zoneName(m.from)}.`,
    at_pickup: person ? 'Vous êtes arrivé. Accueillez le client.' : 'Vous êtes arrivé. Prenez le colis en photo.',
    picked: person ? 'Client à bord. Démarrez la course.' : 'Colis chargé. Démarrez la livraison.',
    delivering: `Allez à ${zoneName(m.to)}.`,
    at_dest: m.cash ? `Arrivé. Encaissez ${fmt(m.price)} francs, puis terminez.` : 'Arrivé. Terminez la course.',
    done: `Course terminée. ${fmt(pilotNet(m))} francs pour vous.`,
  }[m.status] || '';
}
const pExecV2 = pExec;
pExec = function () {
  const html = pExecV2(); const p = me(); const m = activeOf(p.id) || byId(S.missions, PU().lastDone);
  if (!m) return html;
  const speech = pStepSpeech(m); pAnnounce('step:' + m.id + ':' + m.status, speech);
  const cash = m.cash && ['at_dest', 'done'].includes(m.status)
    ? `<div class="v3-cash${m.status === 'done' ? ' ok' : ''}">${ic('cash')}<span class="grow"><small>${m.status === 'done' ? 'Encaissé en espèces' : 'Encaissez en espèces'}</small><b class="num">${fmt(m.price)} <span>FCFA</span></b></span></div>` : '';
  const top = `${cash}<div class="v3-xsay"><button class="v3-say" data-a="p_say" data-v="${esc(speech)}">${ic('speaker')}<span>Écouter</span></button></div>`;
  let out = html.replace('<section class="gz-exec-card">', `<section class="gz-exec-card">${top}`);
  if (m.cash && m.status === 'done') out = out.replace(/<div class="kv"><span>Frais LigdiCash[^<]*<\/span><b>[^<]*<\/b><\/div>/, '')
    .replace(/<span>Commission GOZEN \([^)]*\)<\/span><b>[^<]*<\/b>/, `<span>Commission GOZEN, payée en Zen</span><b>${fcfa(m.commission)}</b>`)
    .replace('<span>Revenu net</span>', '<span>Gardé en espèces</span>')
    .replace(/Mission faite : GOZEN prend sa commission[^<]*/, 'Payé en espèces : vous gardez tout le prix, la commission est comprise dans les Zen consommés.');
  if (m.cash && m.status === 'at_dest') out = out.replace('>Terminer la course</button>', `>J’ai encaissé ${fmt(m.price)} FCFA · Terminer</button>`).replace('>Valider la livraison</button>', `>J’ai encaissé ${fmt(m.price)} FCFA · Valider</button>`);
  return out;
};

/* ---------- argent : revenus + Zen au même endroit ---------- */
const pEarningsV2 = pEarnings;
pEarnings = function () {
  const p = me(); const zl = zenAvail(p);
  const cash = p.earn.filter(e => e.cash && now() - e.ts < 86400000).reduce((s, e) => s + e.net, 0);
  const box = `<section class="v3-zen${zl < 10 ? ' low' : ''}"><span class="v3-zen-ic" aria-hidden="true">${ic('bolt')}</span><span class="grow"><small>Mes Zen</small><b class="num">${zl} Zen</b><span>${p.reserved ? `${p.reserved} réservés pour la course en cours` : 'Pour accepter des courses'}</span></span><button class="v3-alert-b" data-a="p_go" data-s="wallet">Recharger</button></section>
  ${cash ? `<div class="v3-info ok">${ic('cash')}<span><b class="num">${fcfa(cash)}</b> encaissés en espèces aujourd’hui : déjà dans votre poche, la commission a été payée en Zen.</span></div>` : ''}`;
  return pEarningsV2().replace('<h1 class="gz-title light">Revenus</h1>', '<h1 class="gz-title light">Argent</h1>').replace('<section class="pv-split">', `${box}<section class="pv-split">`);
};

/* ---------- Moi : lecture à voix haute ---------- */
const pProfileV2 = pProfile;
pProfile = function () {
  return pProfileV2().replace(/(<h1 class="gz-title[^"]*">)Profil(<\/h1>)/, '$1Moi$2').replace('<h3 class="gz-h3">Apparence</h3><div class="gz-list">', `<h3 class="gz-h3">Apparence</h3><div class="gz-list"><button class="gz-row" role="switch" aria-checked="${pVoiceOn()}" data-a="p_voice"><span class="gz-row-ic">${ic('speaker')}</span><span class="grow"><b>Lecture à voix haute</b><span>Nouvelles courses et étapes lues automatiquement</span></span><span class="toggle" aria-hidden="true" aria-checked="${pVoiceOn()}"></span></button>`);
};

/* ---------- fiche de course : cas des espèces ---------- */
const pSheetV2 = pSheet;
pSheet = function (t) {
  const h = pSheetV2(t); if (t.type !== 'detail') return h;
  const m = byId(S.missions, t.id); if (!m || !m.cash) return h;
  return h.replace(/<div class="kv"><span>Frais LigdiCash[^<]*<\/span><b>[^<]*<\/b><\/div>/, '')
    .replace(/<span>Commission GOZEN \([^)]*\)<\/span><b>[^<]*<\/b>/, `<span>Commission GOZEN, payée en Zen</span><b>${fcfa(m.commission)}</b>`)
    .replace('<span>Revenu net estimé</span>', '<span>Vous encaissez en espèces</span>')
    .replace(/Le client a déjà payé par LigdiCash\.[^<]*/, 'Le client vous paie en espèces à l’arrivée. Vous gardez tout le prix : la commission GOZEN est déjà comprise dans le coût en Zen.');
};

/* ---------- actions ---------- */
Object.assign(A, {
  /* deux touches pour changer : évite de passer hors ligne par erreur */
  p_goSwitch: () => {
    const u = PU();
    if ((u.arm || 0) > Date.now()) { u.arm = 0; A.p_online(); if (me().online && pVoiceOn()) gzSay('Vous êtes en ligne.'); return; }
    u.arm = Date.now() + 4000; commit(); setTimeout(() => { if (u.arm && u.arm <= Date.now()) { u.arm = 0; commit(); } }, 4100);
  },
  p_say: d => gzSay(d.v),
  p_voice: () => { PU().voice = !pVoiceOn(); commit(); toast('partner', PU().voice ? 'Lecture à voix haute activée' : 'Lecture à voix haute désactivée'); if (PU().voice) gzSay('Lecture à voix haute activée.'); },
});
