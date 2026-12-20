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

/* ---------- mode clair par défaut (une fois, même pour les anciennes données) ; le sombre reste au choix dans Paramètres ---------- */
const RpartnerV2 = R.partner;
R.partner = function () {
  const u = PU(); if (u.v4 !== 1) { u.v4 = 1; u.theme = 'light'; if (u.voice === undefined) u.voice = true; }
  return RpartnerV2();
};

/* ---------- 3 onglets : Route, Argent, Moi ---------- */
pTabbar = function (cur) {
  const on = ['missions', 'exec'].includes(cur) ? 'home' : ['wallet', 'earnings'].includes(cur) ? 'earnings' : cur;
  const act = activeOf(me().id);
  const t = [['home', 'navi', 'Route'], ['earnings', 'wallet', 'Argent'], ['profile', 'user', 'Moi']];
  return `<nav class="tabbar gz-tabbar pv-tabs v3-tabs" data-key="p-tabbar" aria-label="Navigation GOZEN Pilote">${t.map(([k, i, l]) => `<button data-a="p_go" data-s="${k}" ${on === k ? 'aria-current="page"' : ''}${k === 'home' && act ? ' aria-label="Route, une course en cours"' : ''}><span class="gz-tab-ic" aria-hidden="true">${ic(i)}${k === 'home' && act ? '<i class="v3-tabdot" aria-hidden="true"></i>' : ''}</span><span class="gz-tab-l">${l}</span></button>`).join('')}</nav>`;
};

/* ---------- accueil « Route » façon Heetch : carte plein écran, gain du jour en haut, un bouton rond GO ---------- */
const pHomeV2 = pHome;
pHome = function () {
  const p = me(); if (p.status !== 'active') return pHomeV2(); /* dossier en vérification ou suspendu : écran existant */
  const n = unread(pKey()); const act = activeOf(p.id); const armed = (PU().arm || 0) > Date.now();
  const today = p.earn.filter(e => new Date(e.ts).toDateString() === new Date(now()).toDateString());
  const tNet = today.reduce((s, e) => s + e.net, 0);
  const zl = zenAvail(p); const low = zl < 10;
  const docIssue = Object.entries(p.docs).find(([, s]) => ['renew', 'refused'].includes(s));
  const declined = new Set((p.declined || []).map(x => x.id));
  const dFrom = m => dist(p.pos, ZONES[m.from]) * KM_PER_UNIT;
  const open = S.missions.filter(m => m.status === 'open' && S.settings.served[m.from] && !declined.has(m.id))
    .sort((a, b) => (b.priority === 'urgent') - (a.priority === 'urgent') || dFrom(a) - dFrom(b));
  const chip = low ? `<button class="v4-alert warn" data-a="p_go" data-s="wallet">${ic('bolt', 'sm')}<span>Plus que ${zl} Zen · Recharger</span></button>`
    : docIssue ? `<button class="v4-alert bad" data-a="p_go" data-s="dossier">${ic('alert', 'sm')}<span>${DOC_TYPES[docIssue[0]].name} à refaire</span>${ic('chev', 'sm')}</button>` : '';
  let sheet;
  if (act) sheet = `<section class="v4-psheet">${pLive(act)}${simNote()}</section>`;
  else if (p.online && open.length) {
    const m = open[0]; const s = SERVICES[m.service]; const dk = dFrom(m); const net = pilotNet(m);
    const speech = `Nouvelle course. ${fmt(net)} francs pour vous. Client à ${frKm(dk)} kilomètre. Trajet de ${frKm(m.km)} kilomètre. ${m.cash ? 'Paiement en espèces.' : 'Déjà payé par Mobile Money.'}`;
    pAnnounce('inc:' + m.id, speech);
    sheet = `<section class="v4-psheet v4-inc${m.priority === 'urgent' ? ' urgent' : ''}" aria-label="Nouvelle course">
      <div class="v4-inc-h"><span><i class="v4-dot warn" aria-hidden="true"></i>${m.priority === 'urgent' ? 'Course urgente' : 'Nouvelle course'} · ${s.short}${m.service === 'auto' && VEHICLES[m.vehicle] ? ' ' + VEHICLES[m.vehicle].name : ''}</span><button class="v4-ib" data-a="p_say" data-v="${esc(speech)}" aria-label="Écouter la course">${ic('speaker', 'sm')}</button></div>
      <div class="v4-inc-amt"><b class="num">${fmt(net)}</b><span>FCFA pour vous</span></div>
      <div class="v4-inc-route">
        <div><i class="a" aria-hidden="true"></i><span class="grow"><b>${esc(zoneName(m.from))}</b><small><span class="num">${km(dk)}</span> de vous</small></span></div>
        <div><i class="b" aria-hidden="true"></i><span class="grow"><b>${esc(zoneName(m.to))}</b><small><span class="num">${km(m.km)}</span> de trajet</small></span></div>
      </div>
      <p class="v4-inc-pay">${m.cash ? '<b>Espèces</b> à encaisser' : '<b>Déjà payé</b>, versé à la fin'} · <span class="num">${m.zenCost}</span> Zen</p>
      <div class="v4-inc-acts"><button class="v4-no" data-a="p_sheet" data-t="decline" data-id="${m.id}">Refuser</button><button class="v4-yes" data-a="p_quickAccept" data-id="${m.id}">Accepter</button></div>
      ${open.length > 1 ? `<button class="v4-link" data-a="p_go" data-s="missions">${open.length > 2 ? `Voir les ${open.length - 1} autres courses` : `Voir l’autre course`}</button>` : ''}${simNote()}
    </section>`;
  } else {
    const label = armed ? 'Encore' : p.online ? 'Stop' : 'GO';
    sheet = `<button class="v4-gobtn${p.online ? ' on' : ''}${armed ? ' armed' : ''}" data-a="p_goSwitch" role="switch" aria-checked="${p.online}" aria-label="${p.online ? 'En ligne' : 'Hors ligne'}. ${armed ? 'Touchez encore pour confirmer' : 'Touchez deux fois pour changer'}">${label}</button>
    <section class="v4-psheet">
      <div class="v4-pstate"><i class="v4-dot${p.online ? ' ok' : ''}" aria-hidden="true"></i><b>${p.online ? 'En ligne' : 'Hors ligne'}</b></div>
      <p class="v4-psub">${armed ? (p.online ? 'Touchez encore pour arrêter' : 'Touchez encore pour commencer') : p.online ? 'Recherche de courses autour de vous…' : 'Touchez GO deux fois pour recevoir des courses'}</p>
      <div class="v4-pstats"><span><b class="num">${today.length}</b> course${today.length > 1 ? 's' : ''}</span><span class="${low ? 'warn' : ''}"><b class="num">${zl}</b> Zen</span><span><b class="num">${String(p.rating || 0).replace('.', ',')}</b> ${ic('star', 'sm')}</span></div>${simNote()}
    </section>`;
  }
  return statusBar() + `<main class="gz-view v4-phome" data-key="p-home">
  <div class="v4-map"><div class="mapbox">${mapSVG({ theme: pTheme(), fleet: pAround(p), me: { x: p.pos.x, y: p.pos.y, label: 'Vous êtes ici (GPS simulé)' }, people: pClients(p), focus: [p.pos], aspect: 390 / 520, pxWidth: 390, pad: [120, 16, 360, 16] })}</div></div>
  <header class="v4-float"><button class="v4-fab" data-a="p_go" data-s="profile" aria-label="Moi : ${esc(p.name)}"><span class="gz-avatar">${initials(p.name)}</span></button>
    <button class="v4-earn" data-a="p_go" data-s="earnings" aria-label="Aujourd’hui : ${fmt(tNet)} FCFA. Voir mon argent"><b class="num">${fmt(tNet)}</b> FCFA</button>${bell('p_go', n)}</header>
  ${chip ? `<div class="v4-chiprow">${chip}</div>` : ''}
  ${sheet}
  </main>`;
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

/* ---------- Moi : liste courte, le reste dans Paramètres (comme le Client) ---------- */
const pProfileV2 = pProfile;
const pVoiceRow = () => `<button class="v4-row" role="switch" aria-checked="${pVoiceOn()}" data-a="p_voice"><span class="v4-row-ic" aria-hidden="true">${ic('speaker', 'sm')}</span><span class="grow"><b>Lecture à voix haute</b><small>Nouvelles courses et étapes lues</small></span><span class="toggle" aria-hidden="true" aria-checked="${pVoiceOn()}"></span></button>`;
const pRowV4 = (i, l, sub, s) => v4row(i, l, sub, 'p_go', `data-s="${s}"`);
pProfile = function () {
  const p = me(); if (p.status !== 'active' && p.status !== 'suspended') return pProfileV2();
  const f = pProfOf(p); const ag = byId(S.agencies, p.agency);
  const nDoc = Object.keys(PDOCS).filter(k => ['expired', 'renew'].includes(pDocState(f.docs[k]))).length;
  const grp = (title, rows) => `<h2 class="v4-gh">${title}</h2><div class="v4-group">${rows.join('')}</div>`;
  if (PU().psub === 'settings') {
    return statusBar() + `<main class="gz-view v4-prof" data-key="p-settings"><header class="v4-bar"><button class="v4-ib" data-a="p_psub" data-v="" aria-label="Retour">${ic('back')}</button><h1>Paramètres</h1><span class="v4-step"></span></header><div class="pad">
    ${grp('Affichage', [themeSeg('partner'), pVoiceRow(), fxRows('partner')])}
    ${grp('Compte', [pRowV4('user', 'Informations personnelles', 'Téléphone, adresse, urgence', 'pinfo'), pRowV4('clock', 'Disponibilité et zones', 'Pause, planning, quartiers', 'availability'), pRowV4('trophy', 'Formation', '', 'ptrain')])}
    ${grp('Sécurité', [pRowV4('shield', 'Sécurité', 'Code PIN, biométrie, appareils', 'psec'), pRowV4('eye', 'Confidentialité', 'Position, données', 'ppriv'), v4row('lock', 'Verrouiller l’application', '', 'lockApp', 'data-app="partner"')])}
    <h2 class="v4-gh">Badge Pilote</h2><section class="v4-group v4-badge">${secureQR('P', p.id, 0, p.joined, { px: 96, title: 'Badge Pilote · ' + p.id, note: 'Montrez ce QR à l’agence pour vous identifier' })}</section>
    ${simNote()}<div class="gz-end"></div></div></main>`;
  }
  const st = p.status === 'active' ? '<small class="ok">' + ic('check', 'sm') + 'Pilote actif</small>' : '<small class="bad">' + ic('alert', 'sm') + 'Compte suspendu</small>';
  const veh = f.vehicles && f.vehicles[0] ? esc(f.vehicles[0].brand + ' ' + f.vehicles[0].model) : '';
  return statusBar() + `<main class="gz-view v4-prof" data-key="p-prof"><div class="pad">
  <section class="v4-me"><span class="v4-me-av"><span class="gz-avatar lg" aria-hidden="true">${initials(p.name)}</span></span>
    <div class="grow"><h1>${esc(p.name)}</h1><span class="num">${p.id} · ${esc(ag ? ag.name : '')}</span>${st}</div>
    <span class="v4-rate num" aria-label="Note ${p.rating}">${ic('star', 'sm')}${String(p.rating).replace('.', ',')}</span></section>
  <div class="v4-group">
    ${pRowV4('idcard', 'Documents', nDoc ? `<span class="v4-warn">${nDoc} à mettre à jour</span>` : 'Tous à jour', 'dossier')}
    ${pRowV4('moto', 'Mon véhicule', veh, 'vehicles')}
    ${pRowV4('wallet', 'Compte de retrait', esc(f.pay.method), 'ppay')}
    ${v4row('clock', 'Historique', 'Courses, Zen et retraits', 'p_hist')}
    ${v4row('trophy', 'Classement', 'Ma place ce mois', 'p_board')}
    ${pRowV4('star', 'Performance', 'Avis, objectifs, badges', 'pperf')}
    ${pRowV4('help', 'Aide et signalement', 'Agence, accident, paiement', 'phelp')}
  </div>
  <div class="v4-group">${v4row('gear', 'Paramètres', 'Thème, compte, sécurité, badge', 'p_psub', 'data-v="settings"')}</div>
  <button class="v4-out" data-a="p_logout">Se déconnecter</button>
  ${simNote()}${akenCredit()}<div class="gz-end"></div></div></main>`;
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
const pGoV2 = A.p_go;
Object.assign(A, {
  /* deux touches pour changer : évite de passer hors ligne par erreur */
  p_goSwitch: () => {
    const u = PU();
    if ((u.arm || 0) > Date.now()) { u.arm = 0; A.p_online(); if (me().online && pVoiceOn()) gzSay('Vous êtes en ligne.'); return; }
    u.arm = Date.now() + 4000; commit(); setTimeout(() => { if (u.arm && u.arm <= Date.now()) { u.arm = 0; commit(); } }, 4100);
  },
  p_say: d => gzSay(d.v),
  p_go: d => { PU().psub = ''; pGoV2(d); },
  p_psub: d => { PU().psub = d.v || ''; commit(); const v = document.querySelector('.gzapp.gz-partner .gz-view'); if (v) v.scrollTop = 0; },
  p_voice: () => { PU().voice = !pVoiceOn(); commit(); toast('partner', PU().voice ? 'Lecture à voix haute activée' : 'Lecture à voix haute désactivée'); if (PU().voice) gzSay('Lecture à voix haute activée.'); },
});
