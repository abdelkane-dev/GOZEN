'use strict';
/* GOZEN · Rôles d’agence : chaque compte voit son domaine. Chargé après fest.js : surcharge les fonctions finales.
   Six types de comptes, déduits du grade (control-roles.js) et du poste (profil, sec.js) :
   Directeur d’agence, Chef d’équipe, Guichet et caisse, Dossiers pilotes, Terrain et flotte, Support client.
   Chaque type a son accueil, sa couleur discrète et son domaine. Le contrôle d’accès est seulement resserré, jamais élargi.
   Maquette · données simulées. */

/* ---------- 1. les types de comptes ---------- */
/* pages : liste de base. js/gz-posts.js la remplace au chargement par toutes les pages du menu du poste (GZ_MENU). */
const GZR_TYPES = {
  dir: { n: 'Directeur d’agence', nf: 'Directrice d’agence', c: '#8C1D2C', d: 'Pilote son agence : chiffres, équipe, validations et bilan.', ic: 'building',
    pages: ['a_home', 'a_team', 'a_rights', 'a_dossiers', 'a_disputes', 'a_tickets', 'a_cash', 'a_map', 'a_ops', 'a_motos', 'a_fiche', 'a_guide', 'a_wallet'] },
  chef: { n: 'Chef d’équipe', nf: 'Cheffe d’équipe', c: '#9A6212', d: 'Encadre l’équipe sur le terrain et au guichet, gère les droits des agents.', ic: 'users', pages: null },
  cash: { n: 'Guichet et caisse', c: '#1E7A4E', d: 'Reçoit les clients, vend les Zen, tient la caisse.', ic: 'register',
    pages: ['a_home', 'a_flow', 'a_desk', 'a_zen', 'a_cash', 'a_fiche', 'a_guide', 'a_wallet', 'a_rights'] },
  onboard: { n: 'Dossiers pilotes', c: '#2F5DA8', d: 'Inscrit les pilotes et vérifie leurs pièces.', ic: 'idcard',
    pages: ['a_home', 'a_dossiers', 'a_onboard', 'a_fiche', 'a_guide', 'a_wallet', 'a_rights'] },
  ops: { n: 'Terrain et flotte', c: '#0F7479', d: 'Suit les courses en direct, les motos et les incidents.', ic: 'moto',
    pages: ['a_home', 'a_map', 'a_ops', 'a_motos', 'a_fiche', 'a_guide', 'a_wallet', 'a_rights'] },
  support: { n: 'Support client', c: '#6A3FA3', d: 'Traite les litiges et les réclamations.', ic: 'help',
    pages: ['a_home', 'a_disputes', 'a_tickets', 'a_fiche', 'a_guide', 'a_wallet', 'a_rights'] },
};
const GZR_ORDER = ['dir', 'chef', 'cash', 'onboard', 'ops', 'support'];
const GZR_PROFILE_TYPE = { cash: 'cash', onboard: 'onboard', ops: 'ops', support: 'support', lead: 'dir', multi: 'chef' };
const GZR_FEM = ['awa.traore@gozen.ml', 'r.samake@gozen.ml', 'f.kone@gozen.ml', 'n.sissoko@gozen.ml', 'd.sanogo@gozen.ml'];

/* comptes de démo ajoutés : l’agence ACI 2000 a ainsi un compte de chaque type (données fictives) */
const GZR_NEW = [
  ['n.sissoko@gozen.ml', 'Nana Sissoko', 'AG-ACI', 'Support client', 'Litiges, réclamations, rappels clients', 'support'],
  ['b.konate@gozen.ml', 'Bakary Konaté', 'AG-ACI', 'Terrain et flotte', 'Courses en direct, motos, incidents', 'ops'],
  ['d.sanogo@gozen.ml', 'Djeneba Sanogo', 'AG-ACI', 'Dossiers pilotes', 'Inscription, pièces, rendez-vous', 'onboard'],
];
/* grades et postes : les deux directrices dirigent vraiment leur agence, Ibrahim encadre l’équipe d’ACI */
const GZR_FIX = {
  'awa.traore@gozen.ml': { post: 'Directrice d’agence', tasks: 'Pilotage, équipe, validations', profile: 'lead' },
  'r.samake@gozen.ml': { post: 'Directrice d’agence', tasks: 'Pilotage, équipe, validations', profile: 'lead' },
  'i.traore@gozen.ml': { post: 'Chef d’équipe', tasks: 'Encadrement, guichet, terrain', profile: 'multi' },
};
AGT_GRADE_OF['i.traore@gozen.ml'] = 'chef';
GZR_NEW.forEach(([e, n, ag, post, tasks, prof]) => {
  if (!ACCOUNTS[e]) ACCOUNTS[e] = { role: 'agent', agency: ag, name: n };
  if (!STAFF_SEED.some(x => x[0] === e)) STAFF_SEED.push([e, ag, post, tasks, prof]);
  if (!LG_KNOWN.includes(e)) LG_KNOWN.push(e);
});
STAFF_SEED.forEach(x => { const f = GZR_FIX[x[0]]; if (f) { x[2] = f.post; x[3] = f.tasks; x[4] = f.profile; } });

/* données déjà enregistrées (localStorage) : on complète sans rien effacer */
function gzrStaffSync() {
  if (!S.staff || S.gzrStaff === 2) return;
  for (const [e, f] of Object.entries(GZR_FIX)) { const st = S.staff.find(x => x.email === e); if (st) Object.assign(st, f); }
  STAFF_SEED.forEach(x => {
    if (S.staff.some(s => s.email === x[0])) return;
    const n = S.staff.length + 1;
    S.staff.push({ id: 'AGT-' + String(n).padStart(2, '0'), email: x[0], name: ACCOUNTS[x[0]].name, agency: x[1], post: x[2], tasks: x[3], profile: x[4], active: true });
  });
  S.gzrStaff = 2;
}

const gzrStaff = em => (S.staff || []).find(x => x.email === em);
function gzrType(em) {
  const g = agtGrade(em); if (g === 'dir') return 'dir'; if (g === 'chef') return 'chef';
  const st = gzrStaff(em); return (st && GZR_PROFILE_TYPE[st.profile]) || 'cash';
}
const gzrName = (t, em) => (GZR_FEM.includes(em) && GZR_TYPES[t].nf) || GZR_TYPES[t].n;
const gzrMine = () => K().role === 'admin' ? null : gzrType(K().email);

/* ---------- 2. accès strict : le domaine du type s’ajoute aux lois existantes (resserrer seulement) ---------- */
(() => {
  const gzrCan0 = canAccess;
  canAccess = p => {
    const base = gzrCan0(p);
    const k = K(); if (!base || k.role === 'admin' || !String(p).startsWith('a_')) return base;
    /* un droit accordé ou retiré à la main par le responsable (journalisé) garde la décision des lois existantes */
    if (typeof rlGet === 'function' && rlGet('agent', k.email, p) !== undefined) return base;
    const T = GZR_TYPES[gzrType(k.email)]; return !T || !T.pages ? base : T.pages.includes(p);
  };
})();

/* ---------- 3. petits outils de rendu ---------- */
function gzrBadge(t) {
  const k = K(); const st = gzrStaff(k.email) || {}; const T = GZR_TYPES[t];
  if (typeof gzsActing === 'function' && gzsActing()) {
    const lv = typeof ADM_LEVELS !== 'undefined' ? ADM_LEVELS[admLevel(k.email)]?.n : '';
    return `<section class="gzr-badge is-act" aria-label="Mon rôle ici">
    <span class="gzr-badge-ic" aria-hidden="true">${ic('shield')}</span>
    <div class="gzr-badge-t"><b>Admin dans ${esc(agencyName(k.asAgency).replace(/^Agence /, ''))}</b><span>Vous voyez l’agence comme son directeur. Chaque action est journalisée à votre nom.</span></div>
    <div class="gzr-badge-w"><b>${esc((ACCOUNTS[k.email] || {}).name || '')}</b><span>${esc(lv || 'Administration')}</span></div>
  </section>`;
  }
  return `<section class="gzr-badge" aria-label="Mon poste">
    <span class="gzr-badge-ic" aria-hidden="true">${ic(T.ic)}</span>
    <div class="gzr-badge-t"><b>${gzrName(t, k.email)}</b><span>${esc(T.d)}</span></div>
    <div class="gzr-badge-w"><b>${esc(st.name || currentActor().name)}</b><span>${esc(agencyName(k.agency))}${k.shift ? ' · en poste depuis ' + hhmm(k.shift.ts) : ''}</span></div>
  </section>`;
}
/* « À faire maintenant » : même présentation que l’accueil existant, tuiles propres au type */
function gzrTodo(items) {
  const L = items.filter(x => canAccess(x.p)); if (!L.length) return '';
  const tot = L.filter(x => x.n).length;
  return `<section class="adm-todo gzp-agtodo gzr-todo" aria-labelledby="gzr-todo-h"><div class="adm-todo-h"><h2 id="gzr-todo-h">À faire maintenant</h2><span class="adm-todo-n">${tot ? `${tot} sujet${tot > 1 ? 's' : ''} en attente` : 'Tout est à jour'}</span></div>
    <div class="adm-todo-g" style="--n:${L.length}">${L.map(x => `<article class="adm-td${x.n ? ' is-on t-' + x.tone : ''}"><div class="adm-td-top"><span class="adm-td-ic" aria-hidden="true">${ic(x.ic, 'sm')}</span><b class="num">${x.show ?? x.n}</b></div><span class="adm-td-l">${x.l}</span><span class="adm-td-s">${esc(x.s)}</span><button class="btn ${x.n ? 'primary' : 'light'} sm" data-a="k_page" data-p="${x.p}">${x.b}${ic('chev', 'sm')}</button></article>`).join('')}</div></section>`;
}
const gzrMap = (h, ag) => `<div class="cx-mapbox" style="height:${h}px">${mapSVG({ theme: isDark() ? 'dark' : 'light', fleet: fleetMarkers(null, K().agency), focus: [ZONES[ag.zone]], aspect: 1.55, pxWidth: 520, agencies: true })}</div>`;
const gzrLive = () => S.missions.filter(m => (ACTIVE.includes(m.status) || m.status === 'open') && (m.partnerId ? inScope(byId(S.partners, m.partnerId)?.agency) : m.from === byId(S.agencies, K().agency)?.zone));
const gzrMine30 = () => S.audit.filter(a => a.who === currentActor().name).slice(0, 6).map(a => ({ ts: a.ts, t: a.action, s: a.target, tone: 'ok' }));
const gzrRow = (icn, tone, title, sub, btn) => `<div class="cx-li static"><span class="cx-li-ic ${tone}">${ic(icn, 'sm')}</span><span class="grow"><b>${title}</b><span>${sub}</span></span>${btn}</div>`;

/* ---------- 4. un accueil par type ---------- */
const gzrHello = () => 'Bonjour ' + esc(currentActor().name.split(' ')[0]);
const GZR_HOME = {
  dir() {
    const ag = byId(S.agencies, K().agency); const n = secCounts(); const live = gzrLive();
    const sales = S.tx.filter(t => t.type === 'zen_buy' && now() - t.ts < 86400000 && (!t.agency || t.agency === ag.id));
    const online = S.partners.filter(p => inScope(p.agency) && p.status === 'active' && p.online).length;
    const esc2 = S.disputes.filter(d => d.status === 'escalated' && inScope(d.agency)).length;
    const team = (S.staff || []).filter(x => x.agency === ag.id);
    const closes = (S.cashClosures || []).filter(x => x.agency === ag.id).slice(0, 3);
    return head(gzrHello(), `${esc(ag.name)} · ${dayLong()}`) + gzrBadge('dir') +
      gzrTodo([
        { ic: 'idcard', n: n.a_dossiers, l: 'Dossiers pilotes à valider', s: n.a_dossiers ? 'Nouveaux pilotes en attente d’activation' : 'Tous traités', b: 'Valider', p: 'a_dossiers', tone: 'warn' },
        { ic: 'scale', n: n.a_disputes, l: 'Litiges ouverts', s: n.a_disputes ? 'Vérifier les décisions de l’équipe' : 'Aucun litige', b: 'Voir', p: 'a_disputes', tone: 'warn' },
        { ic: 'help', n: n.a_tickets, l: 'Réclamations en cours', s: n.a_tickets ? 'Suivre le délai de réponse' : 'Aucune réclamation', b: 'Suivre', p: 'a_tickets', tone: 'info' },
      ]) +
      kpis([kc('Courses suivies', live.length, { ico: 'navi', sub: 'ouvertes et en cours', spark: ecoSpark('rides', 14, ecoAgShare(ag.id)), sparkTone: 'ok' }),
        kc('Pilotes en ligne', online, { ico: 'moto', sub: 'rattachés à l’agence' }),
        kc('Zen vendus aujourd’hui', fcfa(sales.reduce((s, t) => s + t.fcfa, 0)), { ico: 'wallet', sub: sales.length + ' ventes', spark: ecoSpark('zen', 14, ecoAgShare(ag.id)), sparkTone: 'champ' }),
        kc('Litiges escaladés', esc2, { ico: 'alert', tone: esc2 ? 'bad' : '', sub: 'transmis à l’administration' })]) +
      `<div class="cx-grid g-21"><div class="cx-col">
        ${panel('Mon équipe', `<div class="gzr-team">${team.map(x => { const t = gzrType(x.email); return `<div class="gzr-mate" style="--gzr:${GZR_TYPES[t].c}"><span class="avatar sm">${initials(x.name)}</span><span class="grow"><b>${esc(x.name)}</b><span>${esc(x.tasks || x.post)}</span></span><span class="gzr-tag">${gzrName(t, x.email)}</span><span class="chip ${x.locked ? 'bad' : x.active ? 'ok' : 'off'}">${x.locked ? 'Verrouillé' : x.active ? 'Actif' : 'Suspendu'}</span></div>`; }).join('')}</div>`, { flush: true, right: canAccess('a_team') ? `<button class="cx-link" data-a="k_page" data-p="a_team">Gérer les droits</button>` : '' })}
        ${ecoAgencyPanel(ag.id)}</div>
      <div class="cx-col">${panel('Votre secteur', gzrMap(240, ag), { flush: true, right: `<span class="cx-live"><i></i>${online} en ligne</span>` })}
        ${panel('Dernières clôtures de caisse', closes.map(x => gzrRow(x.diff ? 'alert' : 'check', x.diff ? 'bad' : 'ok', `${dmy(x.ts)} · ${esc(x.by || '')}`, x.diff ? 'Écart de ' + fcfa(Math.abs(x.diff)) : 'Sans écart', `<button class="btn xs light" data-a="k_receipt" data-k="close" data-id="${x.id}">Bordereau</button>`)).join('') || cxEmpty('register', 'Aucune clôture récente', 'Les clôtures de caisse de votre équipe s’affichent ici.'), { right: `<button class="cx-link" data-a="k_page" data-p="a_cash">Caisse du jour</button>` })}</div></div>`;
  },
  cash() {
    const k = K(); const ag = byId(S.agencies, k.agency); const n = secCounts(); const c = cashDay(k.agency); const open = !!(k.shift && k.shift.counted != null);
    const rows = queueRows().filter(r => ['Accueil', 'Transmis', 'Recharge Zen', 'Colis déposé'].includes(r.t));
    return head(gzrHello(), `${esc(ag.name)} · ${dayLong()}`, `${demoNote}<button class="btn primary sm" data-a="k_page" data-p="a_zen">${ic('wallet', 'sm')}Vendre des Zen</button>`) + gzrBadge('cash') +
      gzrTodo([
        { ic: 'users', n: n.a_desk, l: 'Clients qui attendent', s: n.a_desk ? 'Recevez le premier de la file' : 'Personne n’attend', b: 'Recevoir', p: 'a_desk', tone: 'bad' },
        { ic: 'bolt', n: n.a_zen, l: 'Recharges de Zen à encaisser', s: n.a_zen ? 'Le pilote paie au guichet' : 'Toutes encaissées', b: 'Encaisser', p: 'a_zen', tone: 'info' },
        { ic: 'cash', n: open ? 0 : 1, show: open ? '✓' : '!', l: 'Ma caisse', s: open ? 'Ouverte et comptée' : 'Comptez la caisse avant d’encaisser', b: open ? 'Voir' : 'Ouvrir', p: 'a_cash', tone: 'champ' },
      ]) +
      kpis([kc('Espèces attendues', fcfa(c.expected), { ico: 'scale', tone: 'champ', sub: 'dans le tiroir' }), kc('Encaissé en espèces', fcfa(c.cashIn), { ico: 'register', tone: 'ok' }), kc('Mobile Money', fcfa(c.mm), { ico: 'phone', sub: 'Orange et Moov' }), kc('Remboursé', fcfa(c.out), { ico: 'refresh', tone: c.out ? 'bad' : '' })]) +
      `<div class="cx-grid g-21"><div class="cx-col">${panel('Ma file d’attente', queueTable(rows), { flush: true, right: `<span class="chip off num">${rows.length} en attente</span>` })}</div>
      <div class="cx-col">${panel('Ma caisse', `<div class="kv"><span>Fond de caisse</span><b class="num">${fcfa(c.float)}</b></div><div class="kv"><span>Entrées</span><b class="num cx-pos">+${fcfa(c.cashIn + c.mm)}</b></div><div class="kv"><span>Sorties</span><b class="num ${c.out ? 'cx-neg' : ''}">${c.out ? '−' : ''}${fcfa(c.out)}</b></div><div class="kv"><span>État</span><b>${c.closed ? 'Clôturée à ' + hhmm(c.closed.ts) : open ? 'Ouverte à ' + hhmm(k.shift.ts) : 'Pas encore comptée'}</b></div>`, { right: `<button class="cx-link" data-a="k_page" data-p="a_cash">${c.closed ? 'Voir' : 'Clôturer'}</button>` })}
        ${panel('Mes dernières opérations', timeline(gzrMine30()) || cxEmpty('receipt', 'Aucune opération aujourd’hui', 'Vos ventes et encaissements s’affichent ici, à votre nom.'))}</div></div>`;
  },
  onboard() {
    const k = K(); const ag = byId(S.agencies, k.agency); const n = secCounts();
    const pend = S.partners.filter(p => p.status === 'pending' && inScope(p.agency)).sort((a, b) => a.joined - b.joined);
    const all = S.partners.filter(p => inScope(p.agency));
    const docs = all.reduce((s, p) => s + Object.values(p.docs).filter(x => x === 'pending').length, 0);
    const renew = all.reduce((s, p) => s + Object.values(p.docs).filter(x => x === 'renew').length, 0);
    const appts = S.appts.filter(a => inScope(a.agency) && isToday(a.ts)).sort((a, b) => a.ts - b.ts);
    return head(gzrHello(), `${esc(ag.name)} · ${dayLong()}`, `${demoNote}<button class="btn primary sm" data-a="k_page" data-p="a_onboard">${ic('userplus', 'sm')}Inscrire un pilote</button>`) + gzrBadge('onboard') +
      gzrTodo([
        { ic: 'idcard', n: n.a_dossiers, l: 'Dossiers à vérifier', s: n.a_dossiers ? 'Pièces et photos à contrôler' : 'Tous vérifiés', b: 'Vérifier', p: 'a_dossiers', tone: 'warn' },
        { ic: 'calendar', n: appts.filter(a => a.status === 'planned').length, l: 'Rendez-vous du jour', s: appts.length ? 'Pilotes attendus à l’agence' : 'Aucun rendez-vous', b: 'Planifier', p: 'a_onboard', tone: 'info' },
      ]) +
      kpis([kc('Dossiers à traiter', pend.length, { ico: 'idcard', tone: pend.length ? 'warn' : '' }), kc('Pièces en attente', docs, { ico: 'doc' }), kc('Pièces à renouveler', renew, { ico: 'refresh', tone: renew ? 'warn' : '' }), kc('Activés sur 30 jours', ag.activations || 0, { ico: 'check', tone: 'ok' })]) +
      `<div class="cx-grid g-21"><div class="cx-col">${panel('Dossiers en attente', pend.map(p => { const v = Object.values(p.docs).filter(s => s === 'valid').length; return gzrRow('idcard', 'info', esc(p.name), `<span class="num">${p.id}</span> · ${v} pièces sur 6 validées · ${when(p.joined)}`, `<button class="btn xs dark" data-a="k_open" data-t="dossier" data-id="${p.id}">Vérifier</button>`); }).join('') || cxEmpty('check', 'Aucun dossier en attente', 'Les nouvelles inscriptions arrivent ici, depuis le guichet ou GOZEN Pilote.'), { right: `<button class="cx-link" data-a="k_page" data-p="a_dossiers">Tous les dossiers</button>` })}</div>
      <div class="cx-col">${panel('Agenda du jour', appts.length ? `<div class="cx-agenda">${appts.map(a => `<div class="cx-ag-i ${a.status}"><b class="num">${hhmm(a.ts)}</b><i></i><div class="grow"><b>${esc(a.who)}</b><span>${esc(a.kind)}</span></div>${a.status === 'planned' ? `<button class="btn xs light" data-a="k_apptDone" data-id="${a.id}">Marquer reçu</button>` : `<span class="chip ${a.status === 'done' ? 'ok' : 'bad'}">${a.status === 'done' ? 'Reçu' : 'Absent'}</span>`}</div>`).join('')}</div>` : cxEmpty('clock', 'Aucun rendez-vous aujourd’hui', 'Planifiez une vérification depuis « Inscrire un pilote ».'))}
        ${panel('Mes dernières opérations', timeline(gzrMine30()) || cxEmpty('receipt', 'Aucune opération aujourd’hui', 'Vos vérifications s’affichent ici, à votre nom.'))}</div></div>`;
  },
  ops() {
    const k = K(); const ag = byId(S.agencies, k.agency); const live = gzrLive();
    const freeP = S.partners.filter(p => inScope(p.agency) && p.status === 'active' && p.online && !activeOf(p.id));
    const motos = S.motos.filter(m => inScope(m.agency)); const inc = S.tickets.filter(t => t.type === 'incident' && t.status !== 'closed' && ticketInScope(t));
    const rent = S.rentals.filter(r => r.status === 'pending' && inScope(byId(S.partners, r.partnerId)?.agency));
    return head(gzrHello(), `${esc(ag.name)} · ${dayLong()}`, `<span class="cx-live"><i></i>${live.length} courses suivies</span>`) + gzrBadge('ops') +
      gzrTodo([
        { ic: 'clock', n: live.filter(m => !m.partnerId).length, l: 'Courses sans pilote', s: live.some(m => !m.partnerId) ? 'À affecter à la main' : 'Toutes ont un pilote', b: 'Affecter', p: 'a_ops', tone: 'warn' },
        { ic: 'alert', n: inc.length, l: 'Incidents signalés', s: inc.length ? 'Rappeler le pilote' : 'Aucun incident', b: 'Traiter', p: 'a_ops', tone: 'bad' },
        { ic: 'moto', n: rent.length, l: 'Locations de moto', s: rent.length ? 'Contrat à signer' : 'Aucune demande', b: 'Traiter', p: 'a_motos', tone: 'info' },
      ]) +
      kpis([kc('Courses suivies', live.length, { ico: 'navi', sub: 'ouvertes et en cours' }), kc('Pilotes libres', freeP.length, { ico: 'moto', tone: 'ok', sub: 'en ligne, sans course' }), kc('Motos disponibles', `${motos.filter(m => m.status === 'available').length}<small> / ${motos.length}</small>`, { ico: 'moto', sub: motos.filter(m => m.status === 'maintenance').length + ' en maintenance' }), kc('Incidents ouverts', inc.length, { ico: 'alert', tone: inc.length ? 'bad' : '' })]) +
      `<div class="cx-grid g-21"><div class="cx-col">${panel('Carte de mon secteur', gzrMap(340, ag), { flush: true, right: `<button class="cx-link" data-a="k_page" data-p="a_map">Plein écran</button>` })}</div>
      <div class="cx-col">${panel('Courses en cours', live.slice(0, 6).map(m => gzrRow('navi', m.partnerId ? 'ok' : 'warn', `<span class="num">${m.id}</span> · ${SERVICES[m.service].short}`, `${routeTxt(m.from, m.to)} · ${m.partnerId ? esc(byId(S.partners, m.partnerId)?.name || '') : 'sans pilote'}`, `<button class="btn xs ${m.partnerId ? 'light' : 'dark'}" data-a="k_open" data-t="mission" data-id="${m.id}">${m.partnerId ? 'Suivre' : 'Affecter'}</button>`)).join('') || cxEmpty('navi', 'Aucune course en cours', 'Les courses de vos pilotes s’affichent ici en direct.'), { right: `<button class="cx-link" data-a="k_page" data-p="a_ops">Toutes</button>` })}</div></div>`;
  },
  support() {
    const k = K(); const ag = byId(S.agencies, k.agency); const n = secCounts();
    const disp = S.disputes.filter(d => ['open', 'review', 'escalated'].includes(d.status) && inScope(d.agency)).sort((a, b) => a.ts - b.ts);
    const tks = S.tickets.filter(t => t.status !== 'closed' && t.type !== 'incident' && ticketInScope(t)).sort((a, b) => a.ts - b.ts);
    const amount = disp.filter(d => d.status !== 'escalated').reduce((s, d) => s + (d.amount || 0), 0);
    const st = { open: ['Nouveau', 'warn'], review: ['En instruction', 'info'], escalated: ['Escaladé', 'bad'] };
    return head(gzrHello(), `${esc(ag.name)} · ${dayLong()}`) + gzrBadge('support') +
      gzrTodo([
        { ic: 'scale', n: n.a_disputes, l: 'Litiges à traiter', s: n.a_disputes ? 'Écouter les deux côtés, puis décider' : 'Aucun litige', b: 'Traiter', p: 'a_disputes', tone: 'warn' },
        { ic: 'help', n: n.a_tickets, l: 'Réclamations', s: n.a_tickets ? 'Répondre sous 30 minutes' : 'Aucune réclamation', b: 'Répondre', p: 'a_tickets', tone: 'bad' },
      ]) +
      kpis([kc('Litiges ouverts', disp.length, { ico: 'scale', tone: disp.length ? 'warn' : '' }), kc('Montant contesté', fcfa(amount), { ico: 'cash' }), kc('Réclamations ouvertes', tks.length, { ico: 'help', tone: tks.length ? 'bad' : '' }), kc('Première réponse', '28 min', { ico: 'clock', sub: 'objectif 30 min' })]) +
      `<div class="cx-grid g-12"><div class="cx-col">${panel('Litiges à instruire', disp.map(d => { const c = byId(S.clients, d.clientId), p = byId(S.partners, d.partnerId); const s = st[d.status] || ['', 'off']; return gzrRow(DISPUTE_KIND[d.kind]?.[1] || 'scale', s[1], `<span class="num">${d.id}</span> · ${esc(DISPUTE_KIND[d.kind]?.[0] || 'Litige')}`, `${esc(c?.name || '—')} contre ${esc(p?.name || '—')} · ${fcfa(d.amount || 0)} · ${s[0]}`, `<button class="btn xs dark" data-a="k_open" data-t="dispute" data-id="${d.id}">Instruire</button>`); }).join('') || cxEmpty('check', 'Aucun litige ouvert', 'Les litiges des clients et des pilotes de votre agence arrivent ici.'), { right: `<button class="cx-link" data-a="k_page" data-p="a_disputes">Tous</button>` })}</div>
      <div class="cx-col">${panel('Réclamations à traiter', tks.map(t => gzrRow('help', t.status === 'open' ? 'bad' : 'warn', esc(t.subject), `${esc(t.who)} (${t.from === 'client' ? 'client' : 'pilote'}) · ${t.status === 'open' ? 'à prendre en charge' : 'en cours, ' + esc(t.agent || '')}`, `<button class="btn xs light" data-a="k_page" data-p="a_tickets">Répondre</button>`)).join('') || cxEmpty('check', 'Aucune réclamation ouverte', 'Les réclamations arrivent ici avec leur délai de réponse.'), { right: `<button class="cx-link" data-a="k_page" data-p="a_tickets">Toutes</button>` })}</div></div>`;
  },
};
{
  const gzrHome0 = PAGES.a_home;
  PAGES.a_home = function () {
    const h = gzrHome0.apply(this, arguments); const t = gzrMine();
    if (!t || !canAccess('a_home')) return h;
    if (!GZR_HOME[t]) { /* chef d’équipe : l’accueil polyvalent existant, avec son badge de poste */
      const i = h.indexOf('<header class="cx-head">'); const j = i < 0 ? -1 : h.indexOf('</header>', i);
      return j < 0 ? gzrBadge(t) + h : h.slice(0, j + 9) + gzrBadge(t) + h.slice(j + 9);
    }
    const tabs = h.startsWith('<nav class="cx-tabs') ? h.slice(0, h.indexOf('</nav>') + 6) : '';
    return tabs + GZR_HOME[t]();
  };
  PAGES.a_home.gzpSec = true;
}

/* ---------- 5. identité du compte connecté : espace de travail, rôle, couleur, carte de compte ----------
   Comme les grandes consoles d'entreprise : en haut du menu, l'espace (agence ou siège) et le rôle ;
   en haut à droite, l'avatar cerclé de la couleur du rôle ouvre la carte du compte. */
const gzrActing = () => typeof gzsActing === 'function' && gzsActing();
const gzrMono = name => String(name || '').replace(/^Agence\s+/i, '').split(/[\s-]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'G';
/* qui est connecté, en un objet : utilisé par le menu, l'avatar, la carte et l'accueil */
function gzrIdentity() {
  const k = K(); const adm = k.role === 'admin'; const acting = gzrActing();
  const lvl = adm && typeof ADM_LEVELS !== 'undefined' ? ADM_LEVELS[admLevel(k.email)] : null;
  if (adm) {
    const name = (ACCOUNTS[k.email] || {}).name || currentActor().name;
    if (acting) { const ag = agencyName(k.asAgency); return { kind: 'act', name, color: GZR_TYPES.dir.c, ws: 'GOZEN Agence', place: ag.replace(/^Agence /, ''), role: 'Admin dans ' + ag.replace(/^Agence /, ''), sub: lvl ? lvl.n : 'Administration', mono: gzrMono(ag), id: '', email: k.email }; }
    return { kind: 'admin', name, color: '#1F2A3D', ws: 'GOZEN Admin', place: 'Siège', role: lvl ? lvl.n : 'Administration', sub: lvl ? lvl.d : '', mono: '', id: '', email: k.email };
  }
  const st = gzrStaff(k.email) || {}; const t = gzrType(k.email); const ag = agencyName(st.agency || k.agency);
  return { kind: 'agent', t, name: st.name || currentActor().name, color: GZR_TYPES[t].c, ws: 'GOZEN Agence', place: ag.replace(/^Agence /, ''), role: gzrName(t, k.email), sub: GZR_TYPES[t].d, mono: gzrMono(ag), id: st.id || '', login: st.login || '', email: k.email, st };
}
const gzrTile = I => I.kind === 'admin'
  ? `<span class="gzr-tile is-hq" aria-hidden="true"><img src="assets/logo-mark-white.svg" width="20" height="15" alt=""></span>`
  : `<span class="gzr-tile" aria-hidden="true">${esc(I.mono)}${I.kind === 'act' ? `<i class="gzr-tile-b">${ic('shield', 'sm')}</i>` : ''}</span>`;
function gzrAcctHTML(I) {
  const k = K(); const sess = k.shift ? `${esc(k.shift.postName || 'Poste')} · depuis ${hhmm(k.shift.ts)}` : I.kind === 'agent' ? 'Session sécurisée · 3 facteurs' : 'Appareil enrôlé · clé de sécurité';
  const boss = I.kind === 'agent' && I.st && I.st.email && typeof gzsBossName === 'function' ? gzsBossName(I.st) : '';
  const row = (l, v) => v ? `<div><dt>${l}</dt><dd>${v}</dd></div>` : '';
  const act = (a, icn, l, extra = '') => `<button class="gzr-acct-a" ${a}>${ic(icn, 'sm')}<span>${l}</span>${extra}</button>`;
  return `<button class="gzr-acct-scrim" data-a="gzr_acct" aria-label="Fermer la carte du compte" tabindex="-1"></button>
  <section class="gzr-acct" id="gzr-acct" role="dialog" aria-label="Mon compte" style="--gzr:${I.color}">
    <header class="gzr-acct-h"><span class="avatar gzr-acct-av">${initials(I.name)}</span><span class="gzr-acct-who"><b>${esc(I.name)}</b><span class="gzr-pill"><i aria-hidden="true"></i>${esc(I.role)}</span><small>${esc(I.email)}</small></span></header>
    ${I.kind === 'act' ? `<p class="gzr-acct-act">${ic('shield', 'sm')}<span>Vous agissez comme Admin dans ${esc(I.place)}${k.asSince && typeof GZS_ACT_TTL !== 'undefined' ? `, jusqu’à ${hhmm(k.asSince + GZS_ACT_TTL)}` : ''}. Chaque action est à votre nom.</span></p>` : ''}
    <dl class="gzr-acct-dl">
      ${row('Espace', `${esc(I.ws)} · ${esc(I.place)}`)}
      ${I.kind === 'act' ? row('Votre niveau', esc(I.sub)) : I.kind === 'admin' ? row('Niveau', `${esc(I.role)}${I.sub ? `<small>${esc(I.sub)}</small>` : ''}`) : ''}
      ${row('Matricule', I.id ? `<span class="num">${esc(I.id)}</span>${I.login ? ' · ' + esc(I.login) : ''}` : '')}
      ${row('Supérieur direct', esc(boss))}
      ${row('Session', sess)}
    </dl>
    <nav class="gzr-acct-n" aria-label="Actions du compte">
      ${I.kind === 'agent' && canAccess('a_rights') ? act('data-a="k_page" data-p="a_rights"', 'idcard', 'Changer d’identifiant ou de mot de passe') : ''}
      ${I.kind === 'agent' && canAccess('a_posts') ? act('data-a="k_page" data-p="a_posts"', 'users', 'Postes et comptes de mon équipe') : ''}
      ${I.kind === 'admin' && canAccess('d_people') ? act('data-a="k_page" data-p="d_people"', 'users', 'Agents et postes') : ''}
      ${I.kind === 'act' ? act('data-a="gzs_leave"', 'back', 'Revenir à l’administration') : ''}
      ${act('data-a="k_lock"', 'lock', 'Verrouiller la session')}
      ${act('data-a="k_logout"', 'logout', 'Se déconnecter', '<small>deux appuis</small>')}
    </nav>
  </section>`;
}
{
  const gzrRc0 = R.control;
  R.control = function () {
    gzrStaffSync();
    const k = K();
    /* la carte se ferme d'elle-même quand on change de page, ouvre une feuille ou verrouille */
    if (k.gzrAcct && (!k.authed || k.locked || k.sheet || k.bell || k.gzrAcct !== k.page)) k.gzrAcct = '';
    let h = gzrRc0.apply(this, arguments);
    if (!k.authed) return h;
    const I = gzrIdentity(); const open = !!k.gzrAcct;
    h = h.replace('<div class="cx" ', `<div class="cx" data-gzr="${I.kind === 'agent' ? I.t : I.kind}"${I.kind === 'admin' ? '' : ` style="--gzr:${I.color}"`} `);
    /* le mot du logo suit le compte connecté, pas le portail d'entrée */
    h = h.replace(/<span class="cx-brand-t">(Agent|Admin)<\/span>/, `<span class="cx-brand-t">${I.kind === 'agent' ? 'Agence' : 'Admin'}</span>`);
    const ws = `<button class="gzr-ws" data-a="gzr_acct" aria-haspopup="dialog" aria-expanded="${open}" aria-controls="gzr-acct" title="${esc(I.ws + ' · ' + I.place + ' · ' + I.role)}">${gzrTile(I)}<span class="gzr-ws-t"><b>${esc(I.place)}</b><span><i aria-hidden="true"></i>${esc(I.role)}</span></span>${ic('chev', 'sm')}</button>`;
    h = h.replace(/(<div class="cx-brand">[\s\S]*?<\/div>)/, `$1${ws}`);
    h = h.replace(/<div class="cx-me">([\s\S]*?)<\/div><\/div>/, (m, inner) => `<button class="cx-me gzr-me" data-a="gzr_acct" aria-haspopup="dialog" aria-expanded="${open}" aria-controls="gzr-acct" aria-label="Mon compte : ${esc(I.name)}, ${esc(I.role)}">${inner.replace(/<div /g, '<span ').replace(/<\/div>/g, '</span>')}</span></button>`);
    if (open) { const j = h.indexOf('</header>', h.indexOf('<header class="cx-top"')); if (j > 0) h = h.slice(0, j) + gzrAcctHTML(I) + h.slice(j); }
    return h;
  };
}
A.gzr_acct = () => { const k = K(); if (!k.authed) return; k.gzrAcct = k.gzrAcct ? '' : k.page; k.bell = false; commit(); if (k.gzrAcct) setTimeout(() => document.querySelector('#gzr-acct .gzr-acct-a')?.focus(), 40); };

/* ---------- 6. connexion : comptes de démo rangés par type (comptes d'origine seulement) ----------
   Jamais un compte créé dans la maquette : un tiers ne doit pas pouvoir remplir, donc verrouiller, un vrai compte. */
const GZR_DEMO = () => new Set(STAFF_SEED.map(x => x[0]));
{
  const gzrLogin0 = ctlLogin;
  ctlLogin = function () {
    let h = gzrLogin0.apply(this, arguments);
    if (K().portal === 'admin' || !h.includes('cx-demo-acc')) return h;
    gzrStaffSync(); const demo = GZR_DEMO();
    const groups = GZR_ORDER.map(t => [t, (S.staff || []).filter(x => demo.has(x.email) && !x.gzs && gzrType(x.email) === t)]).filter(([, l]) => l.length);
    const list = `<details class="cx-demo-acc gzr-demo" open><summary class="cx-demo-h">${ic('info', 'sm')}Comptes de démonstration · un type de compte par ligne</summary>
      ${groups.map(([t, l]) => `<div class="gzr-dg" style="--gzr:${GZR_TYPES[t].c}"><div class="gzr-dg-h"><i aria-hidden="true"></i><b>${GZR_TYPES[t].n}</b><span>${GZR_TYPES[t].d}</span></div>
        ${l.map(x => `<button data-a="k_fill" data-e="${esc(x.email)}"><span class="avatar sm">${initials(x.name)}</span><span class="grow"><b>${esc(x.name)} · ${esc(x.id)}</b><span>${esc(x.email)} · ${esc(agencyName(x.agency).replace('Agence ', ''))}${lgKnown(x.email) ? '' : ' · nouvel appareil'}</span></span>${ic('chev', 'sm')}</button>`).join('')}</div>`).join('')}</details>`;
    return h.replace(/<details class="cx-demo-acc"[\s\S]*?<\/details>/, list);
  };
  /* remplir le formulaire : seulement un compte de démonstration d'origine */
  const fill0 = A.k_fill;
  A.k_fill = d => { if (!GZR_DEMO().has(String(d.e || ''))) return; return fill0(d); };
}
