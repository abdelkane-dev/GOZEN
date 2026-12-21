'use strict';
/* GOZEN · Postes de travail d’agence : chaque métier a son menu (rubriques et onglets) et ses vraies tâches.
   Six types de comptes (js/gz-roles.js) : Directeur, Chef d’équipe, Guichet et caisse, Dossiers pilotes, Terrain et flotte, Support client.
   - GZ_MENU : le menu de chaque type, au format de SECTIONS (js/gozen-plus.js) ; gzMenuFor() rend celui du compte connecté.
   - Les pages autorisées de chaque type sont déduites de GZ_MENU (GZR_TYPES[t].pages).
   - Hiérarchie : le directeur voit toute son agence, le chef d’équipe seulement les membres qu’il encadre (champ « chef », js/gz-staffctl.js).
   - Les nouvelles pages réutilisent les pages existantes quand elles couvrent déjà une tâche.
   - Photo simulée : aucune caméra n’est ouverte, la vignette imite une capture.
   Maquette · données simulées (toutes les personnes et montants sont fictifs). */

/* ---------- 1. menus par type de compte ---------- */
/* Bloc 11 : ordre selon la fréquence réelle des tâches (simulation 20 M de comptes, js/load-report.js) :
   vente de Zen et file du guichet, suivi de commande et réclamations, courses sans pilote et missions,
   puis validations du chef. Ce qui revient le plus est en haut ; le début et la fin de poste (une fois par jour)
   vont dans « Mon compte ». */
const GZ_MENU = {
  dir: [
    ['Accueil', 'grid', [['a_home', 'Vue du jour'], ['a_brief', 'Bilan de l’agence']]],
    ['Validations', 'check', [['a_approve', 'À valider'], ['a_cash', 'Caisse de l’agence']]],
    ['Activité', 'map', [['a_tickets', 'Réclamations'], ['a_disputes', 'Litiges'], ['a_ops', 'Courses en cours'], ['a_map', 'Carte en direct'], ['a_dossiers', 'Dossiers pilotes'], ['a_motos', 'Motos']]],
    ['Équipe', 'users', [['a_planning', 'Planning H24'], ['a_perf', 'Performance'], ['a_clock', 'Pointage'], ['a_posts', 'Postes et comptes'], ['a_team', 'Droits de l’équipe']]],
    ['Objectifs et rapports', 'chart', [['a_goals', 'Objectifs du mois'], ['a_reports', 'Rapports à envoyer']]],
    ['Mon compte', 'user', [['a_wallet', 'Mon profil'], ['a_shift', 'Début et fin de poste'], ['a_fiche', 'Chercher une personne'], ['a_guide', 'Que faire si…'], ['a_rights', 'Mes droits']]],
  ],
  chef: [
    ['Accueil', 'grid', [['a_home', 'Vue du jour'], ['a_teamtasks', 'Tâches de l’équipe'], ['a_handover', 'Passation de service']]],
    ['Validations', 'check', [['a_approve', 'À valider'], ['a_refunds', 'Remboursements à verser'], ['a_cash', 'Caisse du jour']]],
    ['Guichet et pilotes', 'idcard', [['a_flow', 'File du guichet'], ['a_zen', 'Vendre des Zen'], ['a_desk', 'Clients et commandes'], ['a_dossiers', 'Dossiers pilotes'], ['a_vcheck', 'Contrôle du véhicule']]],
    ['Terrain et support', 'map', [['a_tickets', 'Réclamations'], ['a_ops', 'Courses en cours'], ['a_map', 'Carte en direct'], ['a_disputes', 'Litiges'], ['a_crash', 'Accidents et constats']]],
    ['Équipe', 'users', [['a_planning', 'Planning H24'], ['a_perf', 'Performance'], ['a_clock', 'Pointage'], ['a_posts', 'Postes et comptes'], ['a_team', 'Droits de l’équipe']]],
    ['Mon compte', 'user', [['a_wallet', 'Mon profil'], ['a_shift', 'Début et fin de poste'], ['a_fiche', 'Chercher une personne'], ['a_guide', 'Que faire si…'], ['a_rights', 'Mes droits']]],
  ],
  cash: [
    ['Accueil', 'grid', [['a_home', 'Vue du jour']]],
    ['Guichet', 'desk', [['a_flow', 'File du guichet'], ['a_zen', 'Vendre des Zen'], ['a_desk', 'Clients et commandes']]],
    ['Colis et objets', 'box', [['a_parcels', 'Colis à retirer'], ['a_lost', 'Objets trouvés']]],
    ['Caisse', 'cash', [['a_cash', 'Caisse du jour'], ['a_refunds', 'Remboursements à verser'], ['a_receipts', 'Reçus']]],
    ['Clients', 'user', [['a_fiche', 'Chercher un client'], ['a_newclient', 'Créer un compte client']]],
    ['Mon compte', 'user', [['a_wallet', 'Mon profil'], ['a_shift', 'Début et fin de poste'], ['a_rights', 'Mes droits'], ['a_guide', 'Que faire si…']]],
  ],
  onboard: [
    ['Accueil', 'grid', [['a_home', 'Vue du jour']]],
    ['Inscriptions', 'idcard', [['a_dossiers', 'Dossiers à vérifier'], ['a_onboard', 'Inscrire et planifier'], ['a_fiche', 'Chercher un pilote'], ['a_training', 'Formation d’accueil']]],
    ['Véhicules et matériel', 'moto', [['a_vcheck', 'Contrôle du véhicule'], ['a_kit', 'Remise du matériel']]],
    ['Suivi des pilotes', 'users', [['a_expiry', 'Pièces qui expirent'], ['a_suspend', 'Suspensions et retours']]],
    ['Mon compte', 'user', [['a_wallet', 'Mon profil'], ['a_shift', 'Début et fin de poste'], ['a_rights', 'Mes droits'], ['a_guide', 'Que faire si…']]],
  ],
  ops: [
    ['Accueil', 'grid', [['a_home', 'Vue du jour']]],
    ['En direct', 'map', [['a_ops', 'Courses et incidents'], ['a_map', 'Carte en direct'], ['a_idle', 'Pilotes à appeler'], ['a_hot', 'Points chauds']]],
    ['Sur la route', 'route', [['a_crash', 'Accidents et constats'], ['a_inspect', 'Contrôles sur la route']]],
    ['Flotte', 'moto', [['a_motos', 'Motos et locations'], ['a_repairs', 'Entretien et pannes']]],
    ['Mon compte', 'user', [['a_wallet', 'Mon profil'], ['a_shift', 'Début et fin de poste'], ['a_fiche', 'Chercher un pilote'], ['a_rights', 'Mes droits'], ['a_guide', 'Que faire si…']]],
  ],
  support: [
    ['Accueil', 'grid', [['a_home', 'Vue du jour'], ['a_callbacks', 'Rappels à faire']]],
    ['Réclamations', 'help', [['a_tickets', 'Réclamations'], ['a_offers', 'Remboursements à proposer'], ['a_disputes', 'Litiges']]],
    ['Qualité', 'star', [['a_reviews', 'Notes basses'], ['a_flagged', 'Pilotes signalés']]],
    ['Outils', 'chat', [['a_fiche', 'Chercher une personne'], ['a_replies', 'Réponses rapides'], ['a_lost', 'Objets perdus'], ['a_guide', 'Que faire si…']]],
    ['Mon compte', 'user', [['a_wallet', 'Mon profil'], ['a_shift', 'Début et fin de poste'], ['a_rights', 'Mes droits']]],
  ],
};
window.GZ_MENU = GZ_MENU;
/* menu du compte connecté (null pour l’Admin ou un type inconnu : le menu Agent par défaut s’applique) */
function gzMenuFor() {
  const k = K(); if (!k || !k.authed || k.role === 'admin') return null;
  return GZ_MENU[gzrType(k.email)] || null;
}
const gzqTypePages = t => [...new Set((GZ_MENU[t] || []).flatMap(s => s[2].map(x => x[0])))];
/* pages autorisées de chaque type : déduites du menu (le chef garde « tout », ses pages en plus) */
for (const t of Object.keys(GZ_MENU)) if (GZR_TYPES[t] && t !== 'chef') GZR_TYPES[t].pages = gzqTypePages(t);

/* ---------- 2. petits outils ---------- */
const gzqAg = () => (typeof myAgency === 'function' ? myAgency() : K().agency) || 'AG-ACI';
const gzqMe = () => currentActor().name;
const gzqF = () => K().gzqF || (K().gzqF = {});
const gzqVal = (k, def = '') => { const v = gzqF()[k]; return v === undefined || v === null || v === '' ? def : v; };
const gzqWhen = ts => `${dmy(ts)} à ${hhmm(ts)}`;
const gzqIn = arr => (arr || []).filter(x => inScope(x.ag));
const gzqGet = (arr, id) => (arr || []).find(x => x.id === id);
/* équipe gérée (H2) : l’Admin et le directeur voient leur agence, le chef d’équipe seulement les membres qu’il encadre,
   un membre ne gère personne. La règle vient de gzsCanManage (js/gz-staffctl.js) quand elle est chargée. */
function gzqStaffAg(withMe = false) {
  const k = K(); const all = (S.staff || []).filter(x => x.agency === gzqAg() && x.active !== false);
  const me = all.find(x => x.email === k.email); let team;
  if (k.role === 'admin') team = all;
  else if (typeof gzsCanManage === 'function') team = all.filter(x => gzsCanManage(k.email, x.email));
  else { const t = gzrType(k.email); team = t === 'dir' ? all.filter(x => x.email !== k.email && agtGrade(x.email) !== 'dir') : t === 'chef' ? all.filter(x => x.chef === k.email) : []; }
  return withMe && me ? [me, ...team.filter(x => x.email !== k.email)] : team;
}
/* garde de type pour les actions sensibles (doublé par la table centrale de js/gz-guard.js) */
const gzqType = () => K().role === 'admin' ? (K().asAgency ? 'dir' : 'admin') : gzrType(K().email);
function gzqNeed(types, what) { if (types.includes(gzqType())) return true; audit('Action refusée : ' + what, gzqType()); commit(); toast('control', 'Action non autorisée pour votre poste', 'bad'); return false; }
const gzqTeamMails = () => new Set(gzqStaffAg(true).map(x => x.email));
const gzqTeamNames = () => new Set(gzqStaffAg(true).map(x => x.name));
const gzqPilots = () => S.partners.filter(p => inScope(p.agency));
const gzqPname = id => byId(S.partners, id)?.name || '—';
const gzqCname = id => byId(S.clients, id)?.name || id || '—';
const gzqToday = ts => typeof isToday === 'function' ? isToday(ts) : now() - ts < 86400000;
const gzqCode = () => String(1000 + Math.floor(Math.random() * 9000));
function gzqOk(msg, act, target, kind = 'ok') { if (act) audit(act, target || ''); commit(); toast('control', msg, kind); }
function gzqNo(msg) { toast('control', msg, 'bad'); }
const gzqData = d => Object.entries(d).map(([k, v]) => ` data-${k}="${esc(String(v))}"`).join('');
const gzqB = (label, a, d = {}, cls = 'light', icn = '') => `<button class="btn sm ${cls}" data-a="${a}"${gzqData(d)}>${icn ? ic(icn, 'sm') : ''}${label}</button>`;
const gzqRow = (icn, tone, title, sub, right = '') => `<div class="cx-li static gzq-row"><span class="cx-li-ic ${tone}">${ic(icn, 'sm')}</span><span class="grow"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</span>${right ? `<div class="gzq-acts">${right}</div>` : ''}</div>`;
const gzqChip = (t, tone = 'off') => `<span class="chip ${tone}">${t}</span>`;
const gzqInput = (k, label, ph = '', num = false) => `<div class="field"><label for="gzq-${k}">${label}</label><input id="gzq-${k}" class="input${num ? ' num' : ''}" data-bind="ui.control.gzqF.${k}" value="${esc(gzqF()[k] || '')}" placeholder="${esc(ph)}"${num ? ' inputmode="numeric"' : ''}></div>`;
const gzqText = (k, label, ph = '') => `<div class="field gzq-span"><label for="gzq-${k}">${label}</label><textarea id="gzq-${k}" class="input gzq-ta" data-bind="ui.control.gzqF.${k}" placeholder="${esc(ph)}">${esc(gzqF()[k] || '')}</textarea></div>`;
const gzqSelect = (k, label, opts) => { const cur = gzqVal(k, opts[0] && opts[0][0]); return `<div class="field"><label for="gzq-${k}">${label}</label><select id="gzq-${k}" class="input" data-bind="ui.control.gzqF.${k}">${opts.map(([v, l]) => `<option value="${esc(v)}"${String(cur) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`; };
const gzqSeg = (k, label, opts) => { const cur = gzqVal(k, opts[0][0]); return `<div class="field gzq-span"><label>${label}</label><div class="gzq-seg" role="group" aria-label="${esc(label)}">${opts.map(([v, l]) => `<button data-a="k_qSet" data-k="${k}" data-v="${esc(v)}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div></div>`; };
const gzqZoneOpts = () => Object.entries(ZONES).map(([z, v]) => [z, v.name]);
const gzqPilotOpts = list => list.map(p => [p.id, `${p.name} · ${p.id}`]);
const gzqForm = (body, foot) => `<div class="gzq-form">${body}</div><div class="gzq-acts gzq-foot">${foot}</div>`;
const gzqEmpty = (icn, t, s) => cxEmpty(icn, t, s);

/* ---------- 3. photo simulée (aucune caméra) ---------- */
function gzqPhoto(key, label) {
  const ph = gzqS().photos[key];
  if (!ph) return `<button class="gzq-ph" data-a="k_qPhoto" data-k="${esc(key)}" aria-label="Prendre la photo : ${esc(label)}"><span class="gzq-ph-ic" aria-hidden="true">${ic('camera')}</span><b>Prendre la photo</b><span>${esc(label)}</span><em>Photo simulée</em></button>`;
  const h = Math.abs(hashStr(key)) % 360;
  return `<figure class="gzq-ph is-on" style="--h:${h}"><span class="gzq-ph-ic" aria-hidden="true">${ic('camera')}</span><figcaption><b>${esc(label)}</b><span>Photo simulée · ${hhmm(ph)}</span></figcaption><button class="gzq-ph-re" data-a="k_qPhoto" data-k="${esc(key)}" data-v="redo">Reprendre</button></figure>`;
}
const gzqHasPh = key => !!gzqS().photos[key];
/* liste à cocher : chaque point est un grand bouton */
function gzqChecks(key, items) {
  const st = gzqS().chk[key] || {}; const n = items.filter((_, i) => st[i]).length;
  return `<div class="gzq-chk" role="group">${items.map((t, i) => `<button class="gzq-ck${st[i] ? ' is-on' : ''}" data-a="k_qChk" data-k="${esc(key)}" data-i="${i}" aria-pressed="${!!st[i]}"><i aria-hidden="true">${st[i] ? ic('check', 'sm') : ''}</i><span>${esc(t)}</span></button>`).join('')}</div>
    <div class="gzq-prog"><span class="gzq-prog-t"><i style="width:${Math.round(n / items.length * 100)}%"></i></span><b class="num">${n} sur ${items.length}</b></div>`;
}
const gzqChkCount = (key, len) => { const st = gzqS().chk[key] || {}; let n = 0; for (let i = 0; i < len; i++) if (st[i]) n++; return n; };
/* barre de progression simple (objectifs, performance) */
const gzqBar = (v, max, tone = '') => `<div class="gzq-bar ${tone}"><span style="width:${Math.min(100, Math.round(v / Math.max(1, max) * 100))}%"></span></div>`;

/* ---------- 4. données de démo (fictives), ajoutées sans rien effacer ---------- */
function gzqSeed() {
  const t = now(), m = 60000, h = 3600000, d = 86400000; const A1 = 'AG-ACI', A2 = 'AG-FAL';
  return {
    photos: {}, chk: {}, reprints: {}, replyUse: {}, myReplies: [], trained: {}, quiz: {}, hot: {}, idleLog: {}, reminded: {}, newClients: [], kudos: {}, closeSeen: {},
    shifts: [],
    pickups: [
      { id: 'RT-201', ag: A1, to: 'Oumou Bagayoko', phone: '+223 77 31 08 42', from: 'Boutique Sanou, Sogoniko', desc: 'Enveloppe de documents', code: '4827', ts: t - 3 * h, status: 'waiting' },
      { id: 'RT-202', ag: A1, to: 'Lassana Koné', phone: '+223 66 70 25 19', from: 'Pharmacie du Fleuve, Badalabougou', desc: 'Petit carton, médicaments', code: '3391', ts: t - 26 * h, status: 'waiting' },
      { id: 'RT-203', ag: A1, to: 'Kadia Dembélé', phone: '+223 79 44 61 03', from: 'Atelier Couture Awa, Lafiabougou', desc: 'Sac de vêtements', code: '5106', ts: t - 4 * d, status: 'waiting' },
      { id: 'RT-204', ag: A1, to: 'Modibo Touré', phone: '+223 75 12 90 66', from: 'Librairie Jamana, ACI 2000', desc: 'Livres scolaires', code: '7712', ts: t - 5 * h, status: 'given', given: t - 2 * h, by: 'Mamadou Diarra' },
      { id: 'RT-205', ag: A2, to: 'Assitan Coulibaly', phone: '+223 70 88 14 27', from: 'Marché de Médine', desc: 'Panier de tissus', code: '2048', ts: t - 7 * h, status: 'waiting' },
    ],
    refunds: [
      { id: 'RB-301', ag: A1, client: 'C-01', amount: 1500, why: 'Course annulée par le pilote après paiement', ref: 'GZ-1024', status: 'todo', by: 'Nana Sissoko', ok: 'Ibrahim Traoré', ts: t - 2 * h },
      { id: 'RB-302', ag: A1, client: 'C-03', amount: 2350, why: 'Colis livré avec plus d’une heure de retard', ref: 'GZ-1019', status: 'proposed', by: 'Nana Sissoko', ts: t - 50 * m, how: 'Espèces au guichet' },
      { id: 'RB-303', ag: A1, client: 'C-05', amount: 6500, why: 'Objet abîmé pendant la livraison', ref: 'GZ-1012', status: 'proposed', by: 'Nana Sissoko', ts: t - 30 * m, how: 'Orange Money' },
      { id: 'RB-304', ag: A1, client: 'C-02', amount: 1000, why: 'Double paiement Mobile Money', ref: 'GZ-1008', status: 'paid', by: 'Nana Sissoko', ok: 'Ibrahim Traoré', paidBy: 'Mamadou Diarra', ts: t - 6 * h, paidTs: t - 5 * h },
      { id: 'RB-305', ag: A2, client: 'C-04', amount: 1200, why: 'Course facturée deux fois', ref: 'GZ-1003', status: 'todo', by: 'Agent Faladié', ok: 'Rokia Samaké', ts: t - 3 * h },
    ],
    discounts: [
      { id: 'RM-351', ag: A1, what: 'Remise de 500 FCFA pour une cliente fidèle (41 courses)', client: 'C-03', amount: 500, by: 'Mamadou Diarra', ts: t - 40 * m, status: 'pending' },
      { id: 'RM-352', ag: A1, what: 'Un jour de location de moto offert après une panne GOZEN', client: '', amount: 2500, by: 'Bakary Konaté', ts: t - 90 * m, status: 'pending' },
    ],
    lost: [
      { id: 'OT-401', ag: A1, kind: 'found', what: 'Téléphone Tecno noir', where: 'Course GZ-1019, siège arrière', by: 'Pilote Moussa Diarra', ts: t - 5 * h, status: 'kept' },
      { id: 'OT-402', ag: A1, kind: 'found', what: 'Sac à main marron', where: 'Laissé au guichet', by: 'Agent Mamadou Diarra', ts: t - 2 * d, status: 'kept' },
      { id: 'OT-403', ag: A1, kind: 'declared', what: 'Trousseau de clés avec porte-clés rouge', owner: 'Aminata Coulibaly', phone: '+223 76 12 34 56', where: 'Course du matin, ACI 2000 vers Hamdallaye', ts: t - 3 * h, status: 'declared' },
      { id: 'OT-404', ag: A1, kind: 'found', what: 'Lunettes de vue, étui bleu', where: 'Course GZ-1007', by: 'Pilote Adama Sidibé', ts: t - 9 * d, status: 'returned', owner: 'Seydou Traoré', back: t - 8 * d },
    ],
    exp: {},
    stock: { gilet: 14, casque: 5, badge: 22, sac: 9, support: 3 },
    kit: {},
    kitReq: [],
    vchecks: [],
    susp: [],
    repairs: [
      { id: 'PN-501', ag: A1, moto: null, issue: 'Frein arrière qui siffle', grav: 'Moyenne', ts: t - 20 * h, status: 'garage', garage: 'Garage Diallo, Badalabougou', by: 'Bakary Konaté' },
      { id: 'PN-502', ag: A1, moto: null, issue: 'Clignotant gauche cassé', grav: 'Légère', ts: t - 3 * h, status: 'open', by: 'Bakary Konaté' },
    ],
    crashes: [
      { id: 'AC-601', ag: A1, pid: 'P-03', zone: 'hamdallaye', grav: 'Léger', hurt: 'Non', txt: 'Accrochage avec un taxi au carrefour, rétroviseur cassé, pilote indemne.', ts: t - 4 * h, status: 'open', by: 'Bakary Konaté' },
    ],
    inspections: [
      { id: 'CT-651', ag: A1, pid: 'P-01', ts: t - 26 * h, ok: true, by: 'Bakary Konaté', miss: [] },
      { id: 'CT-652', ag: A1, pid: 'P-02', ts: t - 50 * h, ok: false, by: 'Bakary Konaté', miss: ['Casque passager proposé'] },
    ],
    callbacks: [
      { id: 'RP-701', ag: A1, who: 'Aminata Coulibaly', phone: '+223 76 12 34 56', kind: 'Client', why: 'Veut savoir où en est son remboursement', due: t - 20 * m, status: 'todo', tries: 0 },
      { id: 'RP-702', ag: A1, who: 'Moussa Diarra', phone: '+223 76 45 12 08', kind: 'Pilote', why: 'Question sur une pénalité de retard', due: t + 40 * m, status: 'todo', tries: 1 },
      { id: 'RP-703', ag: A1, who: 'Fatoumata Diallo', phone: '+223 79 05 61 18', kind: 'Client', why: 'Colis livré à la mauvaise adresse', due: t + 2 * h, status: 'todo', tries: 0 },
      { id: 'RP-704', ag: A1, who: 'Ibrahim Keïta', phone: '+223 66 41 22 90', kind: 'Client', why: 'Code promo refusé', due: t - 3 * h, status: 'done', tries: 1 },
    ],
    reviews: [
      { id: 'AV-801', ag: A1, client: 'C-02', pid: 'P-02', stars: 1, txt: 'Le pilote est arrivé avec 25 minutes de retard et ne répondait pas.', mission: 'GZ-1021', ts: t - 2 * h, status: 'todo' },
      { id: 'AV-802', ag: A1, client: 'C-05', pid: 'P-04', stars: 2, txt: 'Conduite trop rapide, je ne me suis pas senti en sécurité.', mission: 'GZ-1016', ts: t - 6 * h, status: 'todo' },
      { id: 'AV-803', ag: A1, client: 'C-01', pid: 'P-01', stars: 2, txt: 'Colis un peu écrasé à l’arrivée.', mission: 'GZ-1011', ts: t - 30 * h, status: 'called' },
    ],
    flags: [
      { id: 'SG-901', ag: A1, pid: 'P-04', why: 'Conduite dangereuse signalée par deux clients', count: 2, ts: t - 5 * h, status: 'todo' },
      { id: 'SG-902', ag: A1, pid: 'P-02', why: 'Demande de paiement en plus du prix affiché', count: 1, ts: t - 26 * h, status: 'todo' },
    ],
    tasks: [
      { id: 'TC-951', ag: A1, t: 'Rappeler les 3 clients en attente de remboursement', who: 'n.sissoko@gozen.ml', due: t + 2 * h, status: 'todo', by: 'Ibrahim Traoré', ts: t - h },
      { id: 'TC-952', ag: A1, t: 'Vérifier le dossier de Hawa Touré avant 16 h', who: 'd.sanogo@gozen.ml', due: t + 4 * h, status: 'todo', by: 'Ibrahim Traoré', ts: t - 2 * h },
      { id: 'TC-953', ag: A1, t: 'Compter le stock de gilets et casques', who: 'd.sanogo@gozen.ml', due: t + 26 * h, status: 'todo', by: 'Awa Traoré', ts: t - 3 * h },
      { id: 'TC-954', ag: A1, t: 'Passer au garage Diallo récupérer la moto en réparation', who: 'b.konate@gozen.ml', due: t - 20 * m, status: 'todo', by: 'Ibrahim Traoré', ts: t - 90 * m },
      { id: 'TC-955', ag: A1, t: 'Préparer le fond de caisse de la nuit', who: 'm.diarra@gozen.ml', due: t - 30 * m, status: 'done', by: 'Ibrahim Traoré', ts: t - 5 * h, doneTs: t - h },
    ],
    plan: {},
    handover: [
      { id: 'PS-971', ag: A1, by: 'Mamadou Diarra', slot: 'Matin', ts: t - 7 * h, txt: 'Caisse remise sans écart. Le colis RT-203 attend depuis 4 jours : rappeler la destinataire. Imprimante du guichet 2 lente.', prio: 'Normale', read: ['Ibrahim Traoré'] },
      { id: 'PS-972', ag: A1, by: 'Bakary Konaté', slot: 'Nuit', ts: t - 14 * h, txt: 'Moto laissée au garage Diallo (frein arrière). Accrochage léger à Hamdallaye, constat à finir.', prio: 'Importante', read: [] },
    ],
    goals: {},
    reports: [
      { id: 'RA-981', ag: A1, kind: 'Rapport du jour', period: 'Hier', status: 'sent', ts: t - 14 * h, by: 'Awa Traoré' },
      { id: 'RA-982', ag: A1, kind: 'Rapport du jour', period: 'Aujourd’hui', status: 'todo' },
      { id: 'RA-983', ag: A1, kind: 'Bilan de caisse de la semaine', period: 'Semaine en cours', status: 'todo' },
      { id: 'RA-984', ag: A1, kind: 'Inventaire du matériel pilote', period: 'Mois en cours', status: 'todo' },
      { id: 'RA-985', ag: A1, kind: 'Rapport des accidents et incidents', period: 'Mois en cours', status: 'todo' },
    ],
  };
}
function gzqSync() {
  if (S.gzqV === 1 && S.gzq) return;
  S.gzq = Object.assign(gzqSeed(), S.gzq || {});
  const t = now(), d = 86400000;
  /* pièces qui expirent : dates fictives, stables */
  S.partners.forEach((p, i) => {
    if (S.gzq.exp[p.id] || p.status === 'pending') return;
    const r = Math.abs(hashStr(p.id));
    S.gzq.exp[p.id] = { permis: t + ((r % 300) - 20) * d, assurance: p.docs.assurance === 'renew' ? t + 6 * d : t + ((r >> 3) % 200 + 5) * d, carte_grise: t + ((r >> 5) % 600 + 40) * d };
    if (i % 3 === 0) S.gzq.kit[p.id] = { gilet: t - 60 * d, casque: t - 60 * d, badge: t - 60 * d };
    if (i % 2 === 0) S.gzq.trained[p.id] = p.joined + d;
  });
  /* pannes rattachées à de vraies motos de l’agence */
  const motos = S.motos.filter(x => x.agency === 'AG-ACI');
  S.gzq.repairs.forEach((x, i) => { if (!x.moto && motos[i]) x.moto = motos[i].id; });
  S.gzqV = 1;
}
const gzqS = () => { gzqSync(); return S.gzq; };

/* ---------- 5. accès : un type ouvre toutes les pages de son menu ---------- */
const GZQ_NEW = new Set();
(() => {
  const gzqCan0 = canAccess;
  canAccess = p => {
    const k = K(); if (k.role === 'admin' || !String(p).startsWith('a_')) return gzqCan0(p);
    /* un droit accordé ou retiré à la main (journalisé) garde la décision des lois existantes */
    if (typeof rlGet === 'function' && rlGet('agent', k.email, p) !== undefined) return gzqCan0(p);
    const st = gzrStaff(k.email); if (!st || st.active === false || st.locked) return gzqCan0(p);
    if (gzqTypePages(gzrType(k.email)).includes(p)) return true;
    return GZQ_NEW.has(p) ? false : gzqCan0(p);
  };
})();

/* ---------- 6. pastilles du menu et des onglets ---------- */
function gzqCounts() {
  if (!S.gzq) return {};
  const g = S.gzq; const late = x => x.status === 'todo' && x.due < now(); const mails = gzqTeamMails(); const names = gzqTeamNames();
  const renew = gzqPilots().reduce((s, p) => s + Object.keys(DOC_TYPES).filter(k => { const dd = gzqExpDays(p, k); return dd !== null && dd <= 15; }).length, 0);
  return {
    a_refunds: gzqIn(g.refunds).filter(x => x.status === 'todo').length,
    a_parcels: gzqIn(g.pickups).filter(x => x.status === 'waiting').length,
    a_approve: gzqIn(g.refunds).filter(x => gzqNeedsMe(x)).length + gzqIn(g.discounts).filter(x => x.status === 'pending').length + gzqIn(g.flags).filter(x => x.status === 'suspend_req').length,
    a_callbacks: gzqIn(g.callbacks).filter(late).length,
    a_reviews: gzqIn(g.reviews).filter(x => x.status === 'todo').length,
    a_flagged: gzqIn(g.flags).filter(x => x.status === 'todo').length,
    a_repairs: gzqIn(g.repairs).filter(x => x.status === 'open').length,
    a_crash: gzqIn(g.crashes).filter(x => x.status === 'open').length,
    a_expiry: renew,
    a_teamtasks: gzqIn(g.tasks).filter(x => mails.has(x.who) && late(x)).length,
    a_reports: gzqIn(g.reports).filter(x => x.status !== 'sent').length,
    a_handover: gzqIn(g.handover).filter(x => names.has(x.by) && !x.read.includes(gzqMe())).length,
  };
}
{
  const gzqSc0 = secCounts;
  secCounts = function () { const n = gzqSc0.apply(this, arguments); try { if (K().role !== 'admin' || K().asAgency) Object.assign(n, gzqCounts()); } catch (e) { /* compteurs facultatifs */ } return n; };
}

/* ---------- 7. enregistrement des pages (onglets de la rubrique en haut) ---------- */
function gzqTabs(page) {
  const s = secOf(page); if (!s) return ''; const tabs = secTabs(s); if (tabs.length < 2) return ''; const n = secCounts();
  return `<nav class="cx-tabs gzp-navtabs gzp-sectabs" aria-label="${s[0]}">${tabs.map(([id, l]) => `<button data-a="k_page" data-p="${id}" aria-current="${id === page ? 'page' : 'false'}">${l}${n[id] ? `<span class="cnt num">${n[id]}</span>` : ''}</button>`).join('')}</nav>`;
}
function gzqPage(id, icon, label, fn) {
  GZQ_NEW.add(id);
  const f = function () { gzqSync(); return gzqTabs(id) + `<div class="gzq">${fn()}</div>`; }; f.gzpSec = true;
  PAGES[id] = f;
  if (typeof AGENT_NAV !== 'undefined' && !AGENT_NAV.some(x => x[0] === id)) AGENT_NAV.push([id, icon, label]);
}

/* ======================= Page commune : début et fin de poste ======================= */
const GZQ_SHIFT = {
  cash: [['Compter le fond de caisse (50 000 FCFA)', 'Allumer l’imprimante à reçus et le terminal', 'Vérifier les colis à retirer en stock', 'Lire la passation de l’équipe précédente', 'Afficher les tickets de la file d’attente'], ['Clôturer la caisse et imprimer le bordereau', 'Ranger les colis restants sous clé', 'Remettre les objets trouvés au coffre', 'Écrire la passation pour l’équipe suivante']],
  onboard: [['Lire la liste des rendez-vous du jour', 'Préparer les formulaires et le matériel (gilets, badges)', 'Vérifier les dossiers commencés la veille', 'Lire la passation'], ['Rendre les pièces originales aux pilotes', 'Noter les dossiers non terminés', 'Compter le matériel restant', 'Écrire la passation']],
  ops: [['Vérifier la carte et les pilotes en ligne', 'Contrôler les motos disponibles', 'Lire les incidents de la nuit', 'Charger le téléphone de permanence'], ['Faire le point des courses en cours', 'Noter les motos au garage', 'Transmettre les accidents non clos', 'Écrire la passation']],
  support: [['Lire les litiges et réclamations ouverts', 'Lister les rappels du jour', 'Vérifier les remboursements en attente de validation', 'Lire la passation'], ['Clore ou transmettre chaque réclamation traitée', 'Reporter les rappels non faits', 'Écrire la passation']],
  chef: [['Vérifier que chaque poste de mon équipe est occupé', 'Lire les passations de mon équipe', 'Regarder les validations en attente', 'Faire le point rapide avec l’équipe'], ['Valider les clôtures de caisse', 'Vérifier les tâches non terminées', 'Préparer le planning de l’équipe suivante', 'Écrire la passation du chef']],
  dir: [['Lire le bilan de la veille', 'Regarder les validations importantes', 'Vérifier les objectifs du mois', 'Point avec les chefs d’équipe'], ['Envoyer le rapport du jour', 'Vérifier la caisse de l’agence', 'Écrire les consignes pour demain']],
};
const gzqDayKey = () => new Date().toISOString().slice(0, 10);
const gzcStrip = items => `<div class="gzc-strip" role="list">${items.map(([l, v, t, lf]) => `<span role="listitem"${t ? ` class="t-${t}"` : ''}>${lf ? l + ' ' : ''}<b class="num">${v}</b>${lf ? '' : ' ' + l}</span>`).join('')}</div>`;
gzqPage('a_shift', 'clock', 'Début et fin de poste', () => {
  const k = K(); const t = k.role === 'admin' ? 'dir' : gzrType(k.email); const L = GZQ_SHIFT[t] || GZQ_SHIFT.cash;
  const ko = `sh-${k.email}-${gzqDayKey()}-o`, kc2 = `sh-${k.email}-${gzqDayKey()}-c`;
  const mine = gzqIn(gzqS().shifts).filter(x => x.who === gzqMe()).slice(0, 6);
  const opened = mine.find(x => x.kind === 'open' && gzqToday(x.ts)); const closed = mine.find(x => x.kind === 'close' && gzqToday(x.ts));
  return head('Début et fin de poste', 'Les gestes de chaque prise et fin de service') +
    gzcStrip([['Prise de poste', opened ? hhmm(opened.ts) : 'à faire', opened ? 'ok' : 'warn', 1], ['Fin de poste', closed ? hhmm(closed.ts) : 'plus tard', closed ? 'ok' : '', 1]]) +
    `<div class="gzq-grid g2">${panel('Je commence mon poste', gzqChecks(ko, L[0]) + `<div class="gzq-acts gzq-foot">${gzqB(opened ? 'Prise de poste enregistrée' : 'Enregistrer ma prise de poste', 'k_qShift', { v: 'open' }, opened ? 'light' : 'primary', 'check')}</div>`)}
      ${panel('Je termine mon poste', gzqChecks(kc2, L[1]) + `<div class="gzq-form">${gzqText('shNote', 'Passation pour l’équipe suivante', 'Ce qui reste à faire, ce qu’il faut surveiller')}</div><div class="gzq-acts gzq-foot">${gzqB('Enregistrer ma fin de poste', 'k_qShift', { v: 'close' }, 'dark', 'logout')}</div>`)}</div>` +
    panel('Mes derniers postes', mine.map(x => gzqRow(x.kind === 'open' ? 'clock' : 'check', x.n === x.total ? 'ok' : 'warn', x.kind === 'open' ? 'Prise de poste' : 'Fin de poste', `${gzqWhen(x.ts)} · ${x.n} points sur ${x.total}`)).join('') || gzqEmpty('clock', 'Aucun poste enregistré', 'Cochez les points puis enregistrez votre prise de poste.'), { flush: true, cls: 'gzq-mt' });
});

/* ======================= Guichet et caisse ======================= */
gzqPage('a_newclient', 'user', 'Créer un compte client', () => {
  const k = K(); const pk = `nc-${k.email}`;
  const made = gzqIn(gzqS().newClients).slice(0, 8);
  return head('Créer un compte client', 'Pour une personne présente au guichet, sans téléphone intelligent ou qui préfère être aidée') +
    `<div class="gzq-grid g21"><div class="cx-col">${panel('Nouveau compte', gzqForm(
      gzqInput('cn', 'Prénom et nom', 'Ex. Mariam Konaté') + gzqInput('cp', 'Téléphone', '+223 70 00 00 00', true) +
      gzqSelect('cz', 'Quartier', gzqZoneOpts()) + gzqSelect('cpi', 'Pièce présentée', [['CNI', 'Carte nationale d’identité'], ['NINA', 'Carte NINA'], ['PASS', 'Passeport'], ['AUCUNE', 'Aucune pièce (compte limité)']]) +
      `<div class="field gzq-span"><label>Photo du client</label><div class="gzq-phs one">${gzqPhoto(pk, 'Visage du client, de face')}</div></div>`,
      gzqB('Créer le compte et envoyer le code par SMS', 'k_qClient', {}, 'primary', 'plus') + gzqB('Effacer', 'k_qClient', { v: 'clear' })))}</div>
    <div class="cx-col">${panel('Comptes créés aujourd’hui', made.map(x => { const c = byId(S.clients, x.id); return c ? gzqRow('user', 'ok', esc(c.name), `${esc(c.phone)} · ${zoneName(c.zone)} · ${hhmm(x.ts)} par ${esc(x.by)}`, gzqB('Fiche', 'k_open', { t: 'client', id: c.id }) + gzqB('Commander', 'k_page', { p: 'a_desk' })) : ''; }).join('') || gzqEmpty('user', 'Aucun compte créé aujourd’hui', 'Les comptes ouverts au guichet s’affichent ici avec leur heure.'), { flush: true })}
      ${panel('Avant de créer', `<ul class="gzq-tips"><li>Demandez si la personne a déjà un compte : un numéro ne peut avoir qu’un compte.</li><li>Comparez le nom avec la pièce présentée.</li><li>Le client reçoit un code par SMS pour se connecter. Ne le lisez jamais à voix haute.</li></ul>`)}</div></div>`;
});

gzqPage('a_parcels', 'box', 'Colis à retirer', () => {
  const g = gzqS(); const all = gzqIn(g.pickups); const wait = all.filter(x => x.status === 'waiting').sort((a, b) => a.ts - b.ts);
  const old = wait.filter(x => now() - x.ts > 3 * 86400000); const given = all.filter(x => x.status === 'given' && gzqToday(x.given));
  const f = gzqF(); const found = f.pfound && gzqGet(all, f.pfound);
  return head('Colis à retirer', 'Colis envoyés à l’agence : le destinataire vient les chercher avec son code de retrait') +
    kpis([kc('En stock', wait.length, { ico: 'box' }), kc('Remis aujourd’hui', given.length, { ico: 'check', tone: 'ok' }), kc('Plus de 3 jours', old.length, { ico: 'clock', tone: old.length ? 'warn' : '' }), kc('Retournés', all.filter(x => x.status === 'returned').length, { ico: 'refresh' })]) +
    `<div class="gzq-grid g21"><div class="cx-col">${panel('Remettre un colis', `<div class="gzq-inline">${gzqInput('pcode', 'Code de retrait donné par le destinataire', '4 chiffres', true)}${gzqB('Vérifier le code', 'k_qPickup', { v: 'find' }, 'dark', 'search')}</div>` +
      (found ? `<div class="gzq-card is-sel"><div class="gzq-card-h"><b>${esc(found.to)}</b>${gzqChip('Code correct', 'ok')}</div><p>${esc(found.desc)} · envoyé par ${esc(found.from)} · arrivé ${when(found.ts)}</p><div class="gzq-phs">${gzqPhoto(`pk-${found.id}`, 'Pièce du destinataire')}${gzqPhoto(`pk2-${found.id}`, 'Colis remis')}</div><div class="gzq-acts">${gzqB('Remettre au destinataire', 'k_qPickup', { v: 'give', id: found.id }, 'primary', 'check')}</div></div>` : ''))}
      ${panel('Colis en stock', wait.map(x => { const late = now() - x.ts > 3 * 86400000; return gzqRow('box', late ? 'warn' : 'info', `<span class="num">${x.id}</span> · ${esc(x.to)}`, `${esc(x.desc)} · ${esc(x.from)} · ${when(x.ts)}${x.reminded ? ' · relancé à ' + hhmm(x.reminded) : ''}`, gzqB('Relancer par SMS', 'k_qPickup', { v: 'remind', id: x.id }) + (late ? gzqB('Retour à l’expéditeur', 'k_qPickup', { v: 'return', id: x.id }) : '')); }).join('') || gzqEmpty('box', 'Aucun colis en stock', 'Enregistrez chaque colis qui arrive à l’agence.'), { flush: true })}</div>
    <div class="cx-col">${panel('Arrivée d’un colis', gzqForm(gzqInput('pto', 'Destinataire', 'Prénom et nom') + gzqInput('pph', 'Téléphone du destinataire', '+223', true) + gzqInput('pfrom', 'Expéditeur', 'Boutique, personne') + gzqInput('pdesc', 'Contenu', 'Ex. enveloppe, carton'), gzqB('Enregistrer et envoyer le code', 'k_qPickup', { v: 'new' }, 'primary', 'plus')) + `<p class="cx-note">Le code de retrait part par SMS au destinataire. Il n’est jamais affiché ici.</p>`)}
      ${panel('Remis récemment', all.filter(x => x.status !== 'waiting').slice(0, 5).map(x => gzqRow(x.status === 'given' ? 'check' : 'refresh', x.status === 'given' ? 'ok' : 'off', esc(x.to), x.status === 'given' ? `Remis ${when(x.given)} par ${esc(x.by || '')}` : 'Retourné à l’expéditeur')).join('') || gzqEmpty('check', 'Rien de remis pour l’instant', 'Les remises du jour s’affichent ici.'), { flush: true })}</div></div>`;
});

gzqPage('a_lost', 'search', 'Objets trouvés', () => {
  const k = K(); const g = gzqS(); const all = gzqIn(g.lost);
  const kept = all.filter(x => x.status === 'kept'); const decl = all.filter(x => x.status === 'declared'); const back = all.filter(x => x.status === 'returned');
  const sup = k.role !== 'admin' && gzrType(k.email) === 'support';
  const card = x => `<article class="gzq-card"><div class="gzq-card-h"><b>${esc(x.what)}</b>${gzqChip(x.id, 'off')}</div><p>${esc(x.where)} · ${x.kind === 'found' ? 'trouvé par ' + esc(x.by) : 'déclaré par ' + esc(x.owner)} · ${when(x.ts)}</p>
    ${x.kind === 'found' ? `<div class="gzq-phs one">${gzqPhoto(`lo-${x.id}`, 'Photo de l’objet')}</div><div class="gzq-form one">${gzqInput('own_' + x.id, 'Nom du propriétaire qui le récupère', 'Pièce vérifiée')}</div><div class="gzq-acts">${gzqB('Rendre au propriétaire', 'k_qLost', { v: 'return', id: x.id }, 'primary', 'check')}${decl.map(y => gzqB('C’est l’objet de ' + esc(y.owner), 'k_qLost', { v: 'match', id: x.id, m: y.id })).join('')}</div>`
      : `<div class="gzq-acts">${gzqB('Appeler le pilote de la course', 'k_qLost', { v: 'call', id: x.id }, 'light', 'phone')}${gzqB('Clore sans objet retrouvé', 'k_qLost', { v: 'close', id: x.id })}</div>`}</article>`;
  return head(sup ? 'Objets perdus' : 'Objets trouvés', 'Chaque objet est photographié, gardé au coffre et rendu contre une pièce d’identité') +
    kpis([kc('Gardés à l’agence', kept.length, { ico: 'lock' }), kc('Déclarés perdus', decl.length, { ico: 'search', tone: decl.length ? 'warn' : '' }), kc('Rendus', back.length, { ico: 'check', tone: 'ok' })]) +
    `<div class="gzq-grid g2">${panel('Enregistrer un objet trouvé', gzqForm(gzqInput('lw', 'Objet', 'Ex. téléphone noir') + gzqInput('lwh', 'Où ?', 'Course, guichet, siège arrière') + gzqInput('lby', 'Trouvé par', 'Pilote ou agent') + `<div class="field gzq-span"><label>Photo</label><div class="gzq-phs one">${gzqPhoto(`lo-new-${k.email}`, 'Objet trouvé')}</div></div>`, gzqB('Enregistrer l’objet', 'k_qLost', { v: 'new' }, 'primary', 'plus')))}
      ${panel('Déclarer un objet perdu', gzqForm(gzqInput('dw', 'Objet perdu', 'Ex. trousseau de clés') + gzqInput('down', 'Nom du client', 'Prénom et nom') + gzqInput('dph', 'Téléphone', '+223', true) + gzqInput('dwh', 'Course ou lieu', 'Ex. course de ce matin'), gzqB('Enregistrer la déclaration', 'k_qLost', { v: 'declare' }, 'dark', 'plus')))}</div>` +
    `<h2 class="gzq-h2">Objets gardés à l’agence</h2><div class="gzq-grid g3">${kept.map(card).join('') || gzqEmpty('lock', 'Aucun objet au coffre', 'Les objets trouvés enregistrés s’affichent ici.')}</div>
    <h2 class="gzq-h2">Déclarations en cours</h2><div class="gzq-grid g3">${decl.map(card).join('') || gzqEmpty('search', 'Aucune déclaration en cours', 'Quand un client signale un objet perdu, notez-le ici.')}</div>`;
});

/* remboursements : proposé (support) → validé (chef ou directeur) → versé (guichet) */
const GZQ_REF_ST = { proposed: ['En attente du chef', 'warn'], dir: ['En attente du directeur', 'warn'], todo: ['À verser', 'info'], paid: ['Versé', 'ok'], refused: ['Refusé', 'bad'] };
gzqPage('a_refunds', 'refresh', 'Remboursements à verser', () => {
  const L = gzqIn(gzqS().refunds); const todo = L.filter(x => x.status === 'todo'); const paid = L.filter(x => x.status === 'paid');
  return head('Remboursements à verser', 'Validés par le chef d’équipe ou le directeur : le client les reçoit au guichet ou par Mobile Money') +
    kpis([kc('À verser', todo.length, { ico: 'refresh', tone: todo.length ? 'warn' : '' }), kc('Montant à verser', fcfa(todo.reduce((s, x) => s + x.amount, 0)), { ico: 'cash' }), kc('Versés aujourd’hui', fcfa(paid.filter(x => gzqToday(x.paidTs)).reduce((s, x) => s + x.amount, 0)), { ico: 'check', tone: 'ok' }), kc('En attente de validation', L.filter(x => x.status === 'proposed' || x.status === 'dir').length, { ico: 'clock' })]) +
    `<div class="gzq-grid g3">${todo.map(x => `<article class="gzq-card"><div class="gzq-card-h"><b>${esc(gzqCname(x.client))}</b><b class="num gzq-amt">${fcfa(x.amount)}</b></div><p>${esc(x.why)} · course <span class="num">${esc(x.ref)}</span></p><p class="tiny">Proposé par ${esc(x.by)} · validé par ${esc(x.ok || '—')}</p>${gzqType() === 'cash' ? `<div class="gzq-acts">${gzqB('Verser en espèces', 'k_qRefund', { v: 'pay', id: x.id }, 'primary', 'cash')}${gzqB('Verser par Orange Money', 'k_qRefund', { v: 'paymm', id: x.id }, 'light', 'phone')}</div>` : '<p class="tiny">Versement réservé au guichet.</p>'}</article>`).join('') || gzqEmpty('check', 'Aucun remboursement à verser', 'Les remboursements validés par le chef arrivent ici.')}</div>` +
    panel('Historique', L.filter(x => x.status !== 'todo').slice(0, 8).map(x => gzqRow('refresh', GZQ_REF_ST[x.status][1], `${esc(gzqCname(x.client))} · <span class="num">${fcfa(x.amount)}</span>`, `${esc(x.why)} · ${GZQ_REF_ST[x.status][0]}${x.paidBy ? ' par ' + esc(x.paidBy) + ' ' + when(x.paidTs) : ''}`)).join('') || gzqEmpty('refresh', 'Aucun historique', 'Les remboursements traités s’affichent ici.'), { flush: true, cls: 'gzq-mt' });
});

gzqPage('a_receipts', 'receipt', 'Reçus', () => {
  const q = String(gzqF().rq || '').toLowerCase().trim(); const g = gzqS();
  const L = [...(S.cashOps || []).filter(x => inScope(x.agency)).map(x => ({ kind: 'cash', id: x.id, ts: x.ts, t: x.label, amt: x.amount, ref: x.ref || x.id, out: x.dir === 'out' })),
    ...(S.parcels || []).filter(x => inScope(x.agency)).map(x => ({ kind: 'parcel', id: x.id, ts: x.ts, t: 'Étiquette de dépôt · ' + (byId(S.clients, x.clientId)?.name || ''), amt: 0, ref: x.id }))]
    .filter(x => !q || (x.t + ' ' + x.ref).toLowerCase().includes(q)).sort((a, b) => b.ts - a.ts).slice(0, 25);
  return head('Reçus', 'Retrouver et réimprimer un reçu, un bon de remboursement ou une étiquette') +
    panel('', `<div class="gzq-inline pad"><div class="field grow"><label for="gzq-rq">Chercher par nom ou référence</label><input id="gzq-rq" type="search" class="input" data-bind="ui.control.gzqF.rq" data-live value="${esc(gzqF().rq || '')}" placeholder="Ex. GZ-1031 ou Aminata"></div></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Référence</th><th>Date</th><th>Opération</th><th class="r">Montant</th><th class="r">Réimpressions</th><th></th></tr></thead><tbody>${L.map(x => `<tr><td class="num"><b>${esc(x.ref)}</b></td><td class="num nw">${gzqWhen(x.ts)}</td><td>${esc(x.t)}</td><td class="r num ${x.out ? 'cx-neg' : ''}">${x.amt ? (x.out ? '−' : '') + fcfa(x.amt) : '—'}</td><td class="r num">${g.reprints[x.id] || 0}</td><td class="r">${gzqB('Réimprimer', 'k_qReprint', { k: x.kind, id: x.id }, 'light', 'receipt')}</td></tr>`).join('') || `<tr><td colspan="6">${gzqEmpty('receipt', 'Aucun reçu trouvé', 'Essayez une autre référence ou un autre nom.')}</td></tr>`}</tbody></table></div>
      <p class="cx-note pad">Chaque réimpression est notée au journal avec votre nom.</p>`, { flush: true });
});

/* ======================= Dossiers pilotes ======================= */
const gzqPickPilot = (k, list, label = 'Pilote') => list.length ? gzqSelect(k, label, gzqPilotOpts(list)) : '';
const gzqSelP = (k, list) => list.find(p => p.id === gzqVal(k, '')) || list[0];
const GZQ_MODULES = ['Règles GOZEN et respect du client', 'Utiliser l’application GOZEN Pilote', 'Sécurité routière à Bamako', 'Zen, gains et retraits', 'Colis, documents et preuves de livraison'];
const GZQ_QUIZ = [
  ['Un client vous demande de payer en plus du prix affiché. Que faites-vous ?', ['J’accepte s’il insiste', 'Je refuse : le prix affiché est le prix final', 'Je demande la moitié']],
  ['Le casque est obligatoire pour…', ['Le pilote seulement', 'Le pilote et le passager', 'Personne la nuit']],
  ['Vous livrez un colis. Comment prouver la livraison ?', ['Avec le code du destinataire ou la photo', 'En appelant l’agence', 'Aucune preuve n’est utile']],
  ['Un Zen est consommé…', ['À chaque course acceptée', 'À chaque connexion', 'Chaque jour']],
  ['Un objet est oublié sur la moto. Que faites-vous ?', ['Je le garde', 'Je le dépose à l’agence le jour même', 'Je le laisse au client suivant']],
];
const GZQ_QUIZ_OK = [1, 1, 0, 0, 1];
gzqPage('a_training', 'star', 'Formation d’accueil', () => {
  const g = gzqS(); const list = gzqPilots().filter(p => p.status === 'pending' || now() - p.joined < 45 * 86400000 || !g.trained[p.id]);
  const p = gzqSelP('trp', list); const toTrain = list.filter(x => !g.trained[x.id]);
  if (!p) return head('Formation d’accueil', 'Former chaque nouveau pilote avant sa première course') + gzqEmpty('star', 'Aucun pilote à former', 'Les nouveaux pilotes inscrits apparaissent ici.');
  const qz = g.quiz[p.id] || { a: {} }; const score = GZQ_QUIZ.filter((_, i) => qz.a[i] === GZQ_QUIZ_OK[i]).length; const answered = Object.keys(qz.a).length;
  return head('Formation d’accueil', 'Cinq modules et un petit quiz avant la première course') +
    kpis([kc('À former', toTrain.length, { ico: 'star', tone: toTrain.length ? 'warn' : '' }), kc('Formés', gzqPilots().filter(x => g.trained[x.id]).length, { ico: 'check', tone: 'ok' }), kc('Modules vus', `${gzqChkCount('tr-' + p.id, GZQ_MODULES.length)}<small> / ${GZQ_MODULES.length}</small>`, { ico: 'list' }), kc('Réponses au quiz', `${answered}<small> / ${GZQ_QUIZ.length}</small>`, { ico: 'help' })]) +
    `<div class="gzq-grid g21"><div class="cx-col">${panel('Pilote en formation', `<div class="gzq-form one">${gzqPickPilot('trp', list)}</div>` + (g.trained[p.id] ? `<div class="cx-hint">${ic('check', 'sm')}<span>Formation validée le ${dmy(g.trained[p.id])}.</span></div>` : ''))}
      ${panel('Modules', gzqChecks('tr-' + p.id, GZQ_MODULES))}</div>
    <div class="cx-col">${panel('Quiz d’accueil', GZQ_QUIZ.map(([q, os], i) => `<div class="gzq-q"><b>${esc(q)}</b><div class="gzq-seg wrap" role="group">${os.map((o, j) => `<button data-a="k_qQuiz" data-p="${p.id}" data-q="${i}" data-o="${j}" aria-pressed="${qz.a[i] === j}">${esc(o)}</button>`).join('')}</div></div>`).join('') +
      `<div class="gzq-acts gzq-foot">${gzqB('Valider la formation', 'k_qQuiz', { v: 'finish', p: p.id }, 'primary', 'check')}${gzqB('Recommencer le quiz', 'k_qQuiz', { v: 'reset', p: p.id })}</div><p class="cx-note">Il faut voir les cinq modules et donner au moins quatre bonnes réponses sur cinq.</p>`)}</div></div>`;
});

const GZQ_KIT = [['gilet', 'Gilet GOZEN'], ['casque', 'Casque homologué'], ['badge', 'Badge pilote'], ['sac', 'Sac de livraison'], ['support', 'Support téléphone']];
gzqPage('a_kit', 'helmet', 'Remise du matériel', () => {
  const g = gzqS(); const list = gzqPilots(); const p = gzqSelP('kp', list); if (!p) return head('Remise du matériel', '') + gzqEmpty('helmet', 'Aucun pilote', 'Inscrivez d’abord un pilote.');
  const kit = g.kit[p.id] || {};
  return head('Remise du matériel', 'Gilet, casque, badge et sac : chaque remise est signée et notée') +
    kpis(GZQ_KIT.map(([k, l]) => kc(l, g.stock[k], { ico: k === 'casque' ? 'helmet' : k === 'badge' ? 'idcard' : 'box', tone: g.stock[k] <= 5 ? 'warn' : '', sub: g.stock[k] <= 5 ? 'stock bas' : 'en stock' }))) +
    `<div class="gzq-grid g21"><div class="cx-col">${panel('Matériel du pilote', `<div class="gzq-form one">${gzqPickPilot('kp', list)}</div>` + `<div class="gzq-list">${GZQ_KIT.map(([k, l]) => gzqRow(k === 'casque' ? 'helmet' : 'box', kit[k] ? 'ok' : 'off', l, kit[k] ? 'Remis le ' + dmy(kit[k]) : 'Pas encore remis', kit[k] ? gzqB('Reprendre', 'k_qKit', { v: 'back', p: p.id, i: k }) : gzqB('Remettre', 'k_qKit', { v: 'give', p: p.id, i: k }, 'primary'))).join('')}</div>`)}</div>
    <div class="cx-col">${panel('Fiche de remise signée', `<div class="gzq-phs one">${gzqPhoto('kit-' + p.id, 'Fiche signée par ' + p.name)}</div>`)}
      ${panel('Commandes de stock', gzqIn(g.kitReq).slice(0, 4).map(x => gzqRow('box', 'info', esc(x.what), `${gzqWhen(x.ts)} · ${esc(x.by)}`)).join('') + `<div class="gzq-acts gzq-foot">${gzqB('Demander du stock à l’administration', 'k_qKit', { v: 'order' }, 'dark', 'send')}</div>`)}</div></div>`;
});

const GZQ_VCHK = ['Freins avant et arrière', 'Phares et clignotants', 'Pneus (usure et pression)', 'Rétroviseurs', 'Klaxon', 'Plaque lisible', 'Papiers du véhicule présents', 'Casque passager disponible'];
const GZQ_VPH = [['front', 'Avant de la moto'], ['back', 'Arrière de la moto'], ['plate', 'Plaque'], ['km', 'Compteur']];
gzqPage('a_vcheck', 'moto', 'Contrôle du véhicule', () => {
  const g = gzqS(); const list = gzqPilots().filter(p => p.status !== 'suspended'); const p = gzqSelP('vp', list);
  if (!p) return head('Contrôle du véhicule', '') + gzqEmpty('moto', 'Aucun pilote', 'Les pilotes de l’agence apparaissent ici.');
  const hist = gzqIn(g.vchecks).slice(0, 8);
  return head('Contrôle du véhicule', 'Quatre photos et huit points à vérifier avant d’activer un pilote, puis tous les trois mois') +
    `<div class="gzq-grid g21"><div class="cx-col">${panel('Moto contrôlée', `<div class="gzq-form one">${gzqPickPilot('vp', list)}</div><p class="cx-note">${esc(p.vehicle?.model || '—')} · plaque <span class="num">${esc(p.vehicle?.plate || '—')}</span></p><div class="gzq-phs">${GZQ_VPH.map(([k, l]) => gzqPhoto(`vc-${p.id}-${k}`, l)).join('')}</div>`)}
      ${panel('Points à vérifier', gzqChecks('vc-' + p.id, GZQ_VCHK) + `<div class="gzq-form one">${gzqInput('vcWhy', 'Ce qu’il faut corriger (si besoin)', 'Ex. clignotant gauche cassé')}</div><div class="gzq-acts gzq-foot">${gzqB('Véhicule conforme', 'k_qVcheck', { v: 'ok', p: p.id }, 'primary', 'check')}${gzqB('À corriger, nouveau contrôle', 'k_qVcheck', { v: 'ko', p: p.id }, 'light', 'alert')}</div>`)}</div>
    <div class="cx-col">${panel('Derniers contrôles', hist.map(x => gzqRow(x.ok ? 'check' : 'alert', x.ok ? 'ok' : 'warn', esc(gzqPname(x.pid)), `${gzqWhen(x.ts)} · ${x.ok ? 'Conforme' : 'À corriger : ' + esc(x.why || '')} · ${esc(x.by)}`)).join('') || gzqEmpty('moto', 'Aucun contrôle enregistré', 'Chaque contrôle validé s’affiche ici.'), { flush: true })}</div></div>`;
});

/* jours avant expiration d’une pièce (null si la date est inconnue) */
function gzqExpDays(p, k) { const e = S.gzq && S.gzq.exp[p.id]; if (!e || !e[k]) return null; return Math.floor((e[k] - now()) / 86400000); }
gzqPage('a_expiry', 'doc', 'Pièces qui expirent', () => {
  const g = gzqS(); const rows = [];
  gzqPilots().filter(p => p.status !== 'pending').forEach(p => Object.keys(g.exp[p.id] || {}).forEach(k => { const dd = gzqExpDays(p, k); if (dd !== null && dd <= 45) rows.push({ p, k, dd }); }));
  rows.sort((a, b) => a.dd - b.dd);
  const n = f => rows.filter(f).length;
  return head('Pièces qui expirent', 'Permis, assurance, carte grise : relancer le pilote avant la date pour qu’il ne soit pas bloqué') +
    kpis([kc('Déjà expirées', n(r => r.dd < 0), { ico: 'alert', tone: n(r => r.dd < 0) ? 'bad' : '' }), kc('Sous 15 jours', n(r => r.dd >= 0 && r.dd <= 15), { ico: 'clock', tone: 'warn' }), kc('Sous 45 jours', n(r => r.dd > 15), { ico: 'doc' }), kc('Relances envoyées', Object.keys(g.reminded).length, { ico: 'sms' })]) +
    panel('À relancer', rows.map(({ p, k, dd }) => { const rk = p.id + '-' + k; return gzqRow('doc', dd < 0 ? 'bad' : dd <= 15 ? 'warn' : 'info', `${esc(p.name)} · ${esc(DOC_TYPES[k]?.name || k)}`, `${dd < 0 ? 'Expirée depuis ' + -dd + ' jours' : dd === 0 ? 'Expire aujourd’hui' : 'Expire le ' + dmy(g.exp[p.id][k]) + ', dans ' + dd + ' jours'}${g.reminded[rk] ? ' · relancé ' + when(g.reminded[rk]) : ''}`, gzqB('Relancer par SMS', 'k_qExpiry', { v: 'remind', p: p.id, k }, 'light', 'sms') + gzqB('Pièce reçue', 'k_qExpiry', { v: 'got', p: p.id, k }, 'primary', 'check')); }).join('') || gzqEmpty('check', 'Aucune pièce n’expire bientôt', 'Les pièces qui expirent dans les 45 jours s’affichent ici.'), { flush: true });
});

const GZQ_SUSP_WHY = [['docs', 'Pièce expirée'], ['conduct', 'Comportement signalé'], ['safety', 'Conduite dangereuse'], ['fraud', 'Fraude ou paiement en plus'], ['request', 'À la demande du pilote']];
gzqPage('a_suspend', 'ban', 'Suspensions et retours', () => {
  const g = gzqS(); const act = gzqPilots().filter(p => p.status === 'active'); const sus = gzqPilots().filter(p => p.status === 'suspended');
  const last = id => gzqIn(g.susp).find(x => x.pid === id && x.status === 'active');
  return head('Suspensions et retours', 'Suspendre un pilote avec un motif clair, puis le réactiver quand tout est réglé') +
    kpis([kc('Pilotes suspendus', sus.length, { ico: 'ban', tone: sus.length ? 'bad' : '' }), kc('Pilotes actifs', act.length, { ico: 'check', tone: 'ok' }), kc('Signalements ouverts', gzqIn(g.flags).filter(x => x.status === 'todo' || x.status === 'suspend_req').length, { ico: 'alert' })]) +
    `<div class="gzq-grid g12"><div class="cx-col">${panel('Suspendre un pilote', act.length ? gzqForm(gzqPickPilot('sp', act) + gzqSelect('sw', 'Motif', GZQ_SUSP_WHY) + gzqSeg('sd', 'Durée', [['1', '1 jour'], ['3', '3 jours'], ['7', '7 jours'], ['0', 'Jusqu’à régularisation']]), gzqB('Suspendre et prévenir le pilote', 'k_qSuspend', { v: 'do' }, 'dark', 'ban')) : gzqEmpty('users', 'Aucun pilote actif', ''))}</div>
    <div class="cx-col">${panel('Pilotes suspendus', sus.map(p => { const s = last(p.id); return gzqRow('ban', 'bad', esc(p.name), s ? `${esc(s.why)} · depuis le ${dmy(s.ts)}${s.until ? ' · jusqu’au ' + dmy(s.until) : ''} · ${esc(s.by)}` : 'Suspendu', gzqB('Réactiver', 'k_qSuspend', { v: 'lift', p: p.id }, 'primary', 'check')); }).join('') || gzqEmpty('check', 'Aucun pilote suspendu', 'Les pilotes suspendus de l’agence s’affichent ici.'), { flush: true })}
      ${panel('Historique', gzqIn(g.susp).slice(0, 6).map(x => gzqRow(x.status === 'active' ? 'ban' : 'refresh', x.status === 'active' ? 'bad' : 'ok', esc(gzqPname(x.pid)), `${esc(x.why)} · ${gzqWhen(x.ts)}${x.liftTs ? ' · réactivé ' + when(x.liftTs) : ''}`)).join('') || gzqEmpty('clock', 'Aucun historique', 'Les suspensions et réactivations s’affichent ici.'), { flush: true })}</div></div>`;
});

/* ======================= Terrain et flotte ======================= */
gzqPage('a_hot', 'chart', 'Points chauds', () => {
  const g = gzqS(); const ag = byId(S.agencies, gzqAg()); const hr = new Date().getHours();
  const free = S.partners.filter(p => inScope(p.agency) && p.status === 'active' && p.online && !activeOf(p.id));
  const rows = Object.keys(ZONES).map(z => {
    const open = S.missions.filter(m => m.status === 'open' && m.from === z).length;
    const dem = open + (Math.abs(hashStr(z + hr)) % 6); const sup = free.filter(p => p.zone === z).length;
    return { z, dem, sup, gap: dem - sup };
  }).sort((a, b) => b.gap - a.gap).slice(0, 8);
  const max = Math.max(...rows.map(r => r.dem), 1);
  return head('Points chauds', 'Les quartiers où la demande dépasse les pilotes libres, heure par heure', `<span class="cx-live"><i></i>${free.length} pilotes libres</span>`) +
    `<div class="gzq-grid g21"><div class="cx-col">${panel('Demande et pilotes libres par quartier', rows.map(r => `<div class="gzq-hot"><div class="gzq-hot-t"><b>${esc(zoneName(r.z))}</b><span>${r.dem} demandes · ${r.sup} pilotes libres${g.hot[r.z] ? ' · prévenus à ' + hhmm(g.hot[r.z]) : ''}</span></div><div class="gzq-hot-b">${gzqBar(r.dem, max, r.gap > 2 ? 'bad' : r.gap > 0 ? 'warn' : 'ok')}</div>${r.gap > 0 ? gzqB('Prévenir les pilotes proches', 'k_qHot', { z: r.z }, r.gap > 2 ? 'primary' : 'light', 'send') : gzqChip('Équilibré', 'ok')}</div>`).join(''))}</div>
    <div class="cx-col">${ag && typeof gzrMap === 'function' ? panel('Votre secteur', gzrMap(260, ag), { flush: true }) : ''}${panel('Bon à savoir', `<ul class="gzq-tips"><li>La demande est estimée pour l’heure en cours, d’après les commandes ouvertes.</li><li>Prévenir les pilotes leur envoie une notification, sans les obliger à se déplacer.</li><li>Entre 17 h et 20 h, ACI 2000 et Hamdallaye sont souvent les plus demandés.</li></ul>`)}</div></div>`;
});

const GZQ_REP_ST = { open: ['Signalée', 'warn'], garage: ['Au garage', 'info'], done: ['Réparée', 'ok'] };
gzqPage('a_repairs', 'tool', 'Entretien et pannes', () => {
  const g = gzqS(); const motos = S.motos.filter(m => inScope(m.agency)); const L = gzqIn(g.repairs);
  const soon = motos.filter(m => m.status !== 'maintenance' && m.nextService != null && m.nextService < 600);
  const mName = id => { const m = byId(S.motos, id); return m ? `${m.model} · ${m.plate}` : 'Moto'; };
  return head('Entretien et pannes', 'Signaler une panne, suivre la réparation au garage, planifier l’entretien des 3 000 km') +
    kpis([kc('Pannes signalées', L.filter(x => x.status === 'open').length, { ico: 'alert', tone: 'warn' }), kc('Au garage', L.filter(x => x.status === 'garage').length, { ico: 'tool' }), kc('Entretien bientôt', soon.length, { ico: 'clock' }), kc('Réparées ce mois', L.filter(x => x.status === 'done').length, { ico: 'check', tone: 'ok' })]) +
    `<div class="gzq-grid g12"><div class="cx-col">${panel('Signaler une panne', motos.length ? gzqForm(gzqSelect('rm', 'Moto', motos.map(m => [m.id, `${m.plate} · ${m.model}`])) + gzqInput('ri', 'Panne constatée', 'Ex. frein arrière qui siffle') + gzqSeg('rg', 'Gravité', [['Légère', 'Légère'], ['Moyenne', 'Moyenne'], ['Grave', 'Grave : moto arrêtée']]) + `<div class="field gzq-span"><label>Photo</label><div class="gzq-phs one">${gzqPhoto('rp-new-' + K().email, 'Partie abîmée')}</div></div>`, gzqB('Signaler la panne', 'k_qRepair', { v: 'new' }, 'primary', 'alert')) : gzqEmpty('moto', 'Aucune moto GOZEN', 'Les motos de l’agence apparaissent ici.'))}
      ${panel('Entretien à prévoir', soon.map(m => gzqRow('clock', 'info', `${esc(m.plate)} · ${esc(m.model)}`, `Entretien dans ${fmt(m.nextService)} km`, gzqB('Planifier l’entretien', 'k_qRepair', { v: 'plan', m: m.id }))).join('') || gzqEmpty('check', 'Aucun entretien proche', 'Les motos à moins de 600 km de leur entretien s’affichent ici.'), { flush: true })}</div>
    <div class="cx-col"><div class="gzq-stack">${L.filter(x => x.status !== 'done').map(x => `<article class="gzq-card"><div class="gzq-card-h"><b>${esc(mName(x.moto))}</b>${gzqChip(GZQ_REP_ST[x.status][0], GZQ_REP_ST[x.status][1])}</div><p>${esc(x.issue)} · gravité ${esc(String(x.grav).toLowerCase())} · ${when(x.ts)} par ${esc(x.by)}${x.garage ? ' · ' + esc(x.garage) : ''}</p>
      ${x.status === 'open' ? `<div class="gzq-acts">${gzqB('Envoyer au garage Diallo', 'k_qRepair', { v: 'garage', id: x.id }, 'dark', 'tool')}</div>` : `<div class="gzq-form one">${gzqInput('cost_' + x.id, 'Coût de la réparation (FCFA)', 'Ex. 7500', true)}</div><div class="gzq-acts">${gzqB('Réparée, remettre en service', 'k_qRepair', { v: 'done', id: x.id }, 'primary', 'check')}</div>`}</article>`).join('') || gzqEmpty('check', 'Aucune panne en cours', 'Signalez une panne dès qu’un pilote la remonte.')}</div>
      ${panel('Réparées', L.filter(x => x.status === 'done').slice(0, 5).map(x => gzqRow('check', 'ok', esc(mName(x.moto)), `${esc(x.issue)} · ${x.cost ? fcfa(x.cost) : 'sans coût'} · ${when(x.doneTs || x.ts)}`)).join('') || gzqEmpty('tool', 'Aucune réparation terminée', 'Les réparations terminées s’affichent ici.'), { flush: true, cls: 'gzq-mt' })}</div></div>`;
});

const GZQ_CRASH_STEPS = ['Pilote joint et en sécurité', 'Photos de la scène prises', 'Police prévenue si quelqu’un est blessé', 'Assurance déclarée', 'Moto examinée', 'Rapport envoyé à l’administration'];
gzqPage('a_crash', 'alert', 'Accidents et constats', () => {
  const g = gzqS(); const L = gzqIn(g.crashes); const pil = gzqPilots().filter(p => p.status === 'active'); const k = K();
  return head('Accidents et constats', 'Déclarer un accident avec photos et gravité, puis suivre chaque étape jusqu’à la clôture') +
    kpis([kc('Ouverts', L.filter(x => x.status === 'open').length, { ico: 'alert', tone: L.some(x => x.status === 'open') ? 'bad' : '' }), kc('Graves', L.filter(x => x.grav === 'Grave').length, { ico: 'alert' }), kc('Clos', L.filter(x => x.status === 'closed').length, { ico: 'check', tone: 'ok' })]) +
    `<div class="gzq-grid g12"><div class="cx-col">${panel('Déclarer un accident', pil.length ? gzqForm(gzqPickPilot('cp2', pil) + gzqSelect('cz2', 'Lieu', gzqZoneOpts()) + gzqSeg('cg', 'Gravité', [['Léger', 'Léger'], ['Moyen', 'Moyen'], ['Grave', 'Grave']]) + gzqSeg('ch', 'Quelqu’un est blessé ?', [['Non', 'Non'], ['Oui', 'Oui']]) + gzqText('ct', 'Ce qui s’est passé', 'Lieu exact, véhicules, dégâts') +
      `<div class="field gzq-span"><label>Photos</label><div class="gzq-phs">${gzqPhoto(`cr-${k.email}-1`, 'La scène')}${gzqPhoto(`cr-${k.email}-2`, 'La moto')}${gzqPhoto(`cr-${k.email}-3`, 'L’autre véhicule et sa plaque')}</div></div>`, gzqB('Déclarer l’accident', 'k_qCrash', { v: 'new' }, 'primary', 'alert')) : gzqEmpty('users', 'Aucun pilote actif', ''))}</div>
    <div class="cx-col"><div class="gzq-stack">${L.filter(x => x.status === 'open').map(x => `<article class="gzq-card${x.grav === 'Grave' ? ' is-bad' : ''}"><div class="gzq-card-h"><b>${esc(gzqPname(x.pid))} · ${esc(zoneName(x.zone))}</b>${gzqChip(x.grav, x.grav === 'Grave' ? 'bad' : x.grav === 'Moyen' ? 'warn' : 'info')}</div><p>${esc(x.txt)} · blessé : ${esc(x.hurt.toLowerCase())} · ${gzqWhen(x.ts)}</p>${gzqChecks('cr-' + x.id, GZQ_CRASH_STEPS)}<div class="gzq-acts">${gzqB('Clore le constat', 'k_qCrash', { v: 'close', id: x.id }, 'dark', 'check')}</div></article>`).join('') || gzqEmpty('check', 'Aucun accident en cours', 'Déclarez tout accident, même léger.')}</div>
      ${panel('Constats clos', L.filter(x => x.status === 'closed').slice(0, 5).map(x => gzqRow('check', 'ok', esc(gzqPname(x.pid)), `${esc(x.grav)} · ${esc(zoneName(x.zone))} · clos ${when(x.closeTs || x.ts)}`)).join('') || gzqEmpty('alert', 'Aucun constat clos', 'Les constats terminés s’affichent ici.'), { flush: true, cls: 'gzq-mt' })}</div></div>`;
});

const GZQ_INSP = ['Gilet GOZEN porté', 'Casque attaché', 'Casque passager proposé', 'Téléphone sur son support', 'Moto propre et en bon état', 'Politesse avec le client'];
gzqPage('a_inspect', 'shield', 'Contrôles sur la route', () => {
  const g = gzqS(); const list = gzqPilots().filter(p => p.status === 'active'); const p = gzqSelP('ip', list);
  if (!p) return head('Contrôles sur la route', '') + gzqEmpty('shield', 'Aucun pilote actif', '');
  const docsOk = Object.keys(DOC_TYPES).filter(k => DOC_TYPES[k].req).every(k => p.docs[k] === 'valid');
  const L = gzqIn(g.inspections);
  return head('Contrôles sur la route', 'Contrôle surprise d’un pilote en service : équipement, moto et comportement') +
    kpis([kc('Contrôles ce mois', L.length, { ico: 'shield' }), kc('Conformes', L.filter(x => x.ok).length, { ico: 'check', tone: 'ok' }), kc('Avec remarque', L.filter(x => !x.ok).length, { ico: 'alert', tone: 'warn' })]) +
    `<div class="gzq-grid g21"><div class="cx-col">${panel('Pilote contrôlé', `<div class="gzq-form one">${gzqPickPilot('ip', list)}</div><div class="cx-hint">${ic(docsOk ? 'check' : 'alert', 'sm')}<span>${docsOk ? 'Pièces obligatoires à jour.' : 'Une pièce obligatoire n’est pas à jour : vérifiez le dossier.'}</span></div><div class="gzq-phs one">${gzqPhoto('in-' + p.id, 'Pilote et moto au contrôle')}</div>`)}
      ${panel('Points contrôlés', gzqChecks('in-' + p.id, GZQ_INSP) + `<div class="gzq-acts gzq-foot">${gzqB('Enregistrer le contrôle', 'k_qInspect', { p: p.id }, 'primary', 'check')}</div>`)}</div>
    <div class="cx-col">${panel('Derniers contrôles', L.slice(0, 8).map(x => gzqRow(x.ok ? 'check' : 'alert', x.ok ? 'ok' : 'warn', esc(gzqPname(x.pid)), `${gzqWhen(x.ts)} · ${x.ok ? 'Conforme' : 'Manque : ' + esc(x.miss.join(', '))} · ${esc(x.by)}`)).join('') || gzqEmpty('shield', 'Aucun contrôle', 'Les contrôles enregistrés s’affichent ici.'), { flush: true })}</div></div>`;
});

gzqPage('a_idle', 'phone', 'Pilotes à appeler', () => {
  const g = gzqS(); const agZone = byId(S.agencies, gzqAg())?.zone;
  const off = gzqPilots().filter(p => p.status === 'active' && !p.online).map(p => ({ p, why: 'Hors ligne', tone: 'warn' }));
  const far = gzqPilots().filter(p => p.status === 'active' && p.online && !activeOf(p.id) && p.zone !== agZone && Math.abs(hashStr(p.id)) % 3 === 0).map(p => ({ p, why: 'En ligne, loin du secteur', tone: 'info' }));
  const L = [...off, ...far]; const RES = { call: 'Appel passé', back: 'Revient en ligne', noans: 'Pas de réponse' };
  return head('Pilotes à appeler', 'Pilotes hors ligne ou loin du secteur aux heures de forte demande') +
    kpis([kc('Hors ligne', off.length, { ico: 'moto', tone: off.length ? 'warn' : '' }), kc('Loin du secteur', far.length, { ico: 'pin' }), kc('Appels aujourd’hui', Object.values(g.idleLog).filter(x => gzqToday(x.ts)).length, { ico: 'phone' })]) +
    panel('À appeler maintenant', L.map(({ p, why, tone }) => { const lg = g.idleLog[p.id]; return gzqRow('phone', tone, `${esc(p.name)} · <span class="num">${esc(p.phone || '')}</span>`, `${why} · ${esc(zoneName(p.zone))}${lg ? ' · ' + RES[lg.res] + ' à ' + hhmm(lg.ts) : ''}`, gzqB('Appeler', 'k_qIdle', { v: 'call', p: p.id }, 'dark', 'phone') + gzqB('Revient en ligne', 'k_qIdle', { v: 'back', p: p.id }, 'light', 'check') + gzqB('Pas de réponse', 'k_qIdle', { v: 'noans', p: p.id })); }).join('') || gzqEmpty('check', 'Personne à appeler', 'Tous les pilotes actifs sont en ligne dans le secteur.'), { flush: true });
});

/* ======================= Support client ======================= */
gzqPage('a_callbacks', 'phone', 'Rappels à faire', () => {
  const L = gzqIn(gzqS().callbacks); const todo = L.filter(x => x.status === 'todo').sort((a, b) => a.due - b.due); const late = todo.filter(x => x.due < now());
  return head('Rappels à faire', 'Clients et pilotes qui attendent un rappel') +
    gzcStrip([['en retard', late.length, late.length ? 'bad' : ''], ['à faire', todo.length], ['faits', L.filter(x => x.status === 'done').length, 'ok']]) +
    `<div class="gzq-grid g21"><div class="cx-col">${panel('À rappeler', todo.map(x => gzqRow('phone', x.due < now() ? 'bad' : 'info', `${esc(x.who)} · ${esc(x.kind)} · <span class="num">${esc(x.phone)}</span>`, `${esc(x.why)} · ${x.due < now() ? 'en retard, prévu à ' + hhmm(x.due) : 'avant ' + hhmm(x.due)}${x.tries ? ' · ' + x.tries + ' essai' + (x.tries > 1 ? 's' : '') : ''}`, gzqB('Appeler', 'k_qCallback', { v: 'call', id: x.id }, 'dark', 'phone') + gzqB('Rappel fait', 'k_qCallback', { v: 'done', id: x.id }, 'light', 'check') + gzqB('Pas de réponse', 'k_qCallback', { v: 'noans', id: x.id }))).join('') || gzqEmpty('check', 'Aucun rappel en attente', 'Ajoutez un rappel quand vous promettez de rappeler quelqu’un.'), { flush: true })}</div>
    <div class="cx-col">${panel('Nouveau rappel', gzqForm(gzqInput('cbw', 'Nom', 'Client ou pilote') + gzqInput('cbp', 'Téléphone', '+223', true) + gzqSeg('cbk', 'C’est un…', [['Client', 'Client'], ['Pilote', 'Pilote']]) + gzqInput('cby', 'Motif', 'Ex. suivi de remboursement') + gzqSeg('cbd', 'À rappeler', [['30', 'Dans 30 min'], ['60', 'Dans 1 h'], ['120', 'Dans 2 h'], ['1440', 'Demain']]), gzqB('Ajouter le rappel', 'k_qCallback', { v: 'new' }, 'primary', 'plus')))}</div></div>`;
});

gzqPage('a_offers', 'gift', 'Remboursements à proposer', () => {
  const L = gzqIn(gzqS().refunds).slice(0, 10);
  return head('Remboursements à proposer', 'Le support propose, le chef d’équipe valide (le directeur au-delà de 5 000 FCFA), le guichet verse') +
    `<div class="gzq-grid g12"><div class="cx-col">${panel('Proposer un remboursement', gzqForm(gzqSelect('oc', 'Client', S.clients.slice(0, 40).map(c => [c.id, `${c.name} · ${c.phone || ''}`])) + gzqInput('oa', 'Montant (FCFA)', 'Ex. 1500', true) + gzqSelect('ow', 'Motif', [['Course annulée après paiement', 'Course annulée après paiement'], ['Retard important', 'Retard important'], ['Colis abîmé', 'Colis abîmé'], ['Double paiement', 'Double paiement'], ['Prix différent de celui affiché', 'Prix différent de celui affiché']]) + gzqInput('or', 'Course concernée', 'Ex. GZ-1024') + gzqSeg('oh', 'Versement', [['Espèces au guichet', 'Espèces au guichet'], ['Orange Money', 'Orange Money']]), gzqType() === 'support' ? gzqB('Envoyer au chef pour validation', 'k_qRefund', { v: 'propose' }, 'primary', 'send') : '<p class="tiny">Proposition réservée au support client : vous suivez les décisions ci-contre.</p>'))}
      ${panel('Règles', `<ul class="gzq-tips"><li>Jusqu’à 5 000 FCFA : validation du chef d’équipe.</li><li>Au-delà : validation du directeur d’agence.</li><li>Toujours noter la course concernée.</li></ul>`)}</div>
    <div class="cx-col">${panel('Suivi des propositions', L.map(x => gzqRow('refresh', GZQ_REF_ST[x.status][1], `${esc(gzqCname(x.client))} · <span class="num">${fcfa(x.amount)}</span>`, `${esc(x.why)} · ${GZQ_REF_ST[x.status][0]}${x.no ? ' · ' + esc(x.no) : ''}`)).join('') || gzqEmpty('gift', 'Aucune proposition', 'Vos propositions et leur décision s’affichent ici.'), { flush: true })}</div></div>`;
});

gzqPage('a_reviews', 'star', 'Notes basses', () => {
  const L = gzqIn(gzqS().reviews); const ST = { todo: ['À traiter', 'warn'], called: ['Client rappelé', 'info'], closed: ['Clos', 'ok'] };
  return head('Notes basses', 'Les courses notées 1 ou 2 étoiles : rappeler le client, faire un geste, signaler le pilote si besoin') +
    kpis([kc('À traiter', L.filter(x => x.status === 'todo').length, { ico: 'star', tone: 'warn' }), kc('Rappelés', L.filter(x => x.status === 'called').length, { ico: 'phone' }), kc('Clos', L.filter(x => x.status === 'closed').length, { ico: 'check', tone: 'ok' })]) +
    `<div class="gzq-grid g3">${L.filter(x => x.status !== 'closed').map(x => `<article class="gzq-card"><div class="gzq-card-h"><b>${esc(gzqCname(x.client))}</b><span class="gzq-stars" aria-label="${x.stars} étoile${x.stars > 1 ? 's' : ''} sur 5">${'★'.repeat(x.stars)}<i>${'★'.repeat(5 - x.stars)}</i></span></div><p>« ${esc(x.txt)} »</p><p class="tiny">Pilote ${esc(gzqPname(x.pid))} · course <span class="num">${esc(x.mission)}</span> · ${when(x.ts)} · ${ST[x.status][0]}${x.gift ? ' · geste offert' : ''}</p>
      <div class="gzq-acts">${gzqB('Rappeler le client', 'k_qReview', { v: 'call', id: x.id }, 'dark', 'phone')}${x.gift ? '' : gzqB('Offrir 500 FCFA', 'k_qReview', { v: 'gift', id: x.id }, 'light', 'gift')}${gzqB('Signaler le pilote', 'k_qReview', { v: 'flag', id: x.id }, 'light', 'alert')}${gzqB('Clore', 'k_qReview', { v: 'close', id: x.id })}</div></article>`).join('') || gzqEmpty('star', 'Aucune note basse à traiter', 'Les courses notées 1 ou 2 étoiles arrivent ici.')}</div>`;
});

const GZQ_FLAG_ST = { todo: ['À traiter', 'warn'], warned: ['Averti', 'info'], suspend_req: ['Suspension demandée', 'bad'], suspended: ['Suspendu', 'bad'], cleared: ['Classé', 'ok'] };
gzqPage('a_flagged', 'alert', 'Pilotes signalés', () => {
  const L = gzqIn(gzqS().flags);
  return head('Pilotes signalés', 'Plaintes répétées contre un pilote : l’écouter, l’avertir ou demander une suspension au chef') +
    kpis([kc('À traiter', L.filter(x => x.status === 'todo').length, { ico: 'alert', tone: 'warn' }), kc('Avertis', L.filter(x => x.status === 'warned').length, { ico: 'sms' }), kc('Suspensions demandées', L.filter(x => x.status === 'suspend_req').length, { ico: 'ban' })]) +
    panel('Signalements', L.map(x => { const p = byId(S.partners, x.pid); const s = GZQ_FLAG_ST[x.status]; return gzqRow('alert', s[1], `${esc(p?.name || '—')} ${gzqChip(s[0], s[1])}`, `${esc(x.why)} · ${x.count} signalement${x.count > 1 ? 's' : ''} · ${when(x.ts)}${p && p.rating ? ' · note ' + String(p.rating).replace('.', ',') + ' sur 5' : ''}`, x.status === 'todo' || x.status === 'warned' ? gzqB('Appeler le pilote', 'k_qFlag', { v: 'call', id: x.id }, 'light', 'phone') + gzqB('Avertissement écrit', 'k_qFlag', { v: 'warn', id: x.id }, 'light', 'sms') + gzqB('Demander une suspension', 'k_qFlag', { v: 'susp', id: x.id }, 'dark', 'ban') + gzqB('Classer', 'k_qFlag', { v: 'clear', id: x.id }) : ''); }).join('') || gzqEmpty('check', 'Aucun pilote signalé', 'Les signalements des clients et du support arrivent ici.'), { flush: true });
});

const GZQ_REPLIES = [
  ['late', 'Retard', 'Bonjour, nous sommes désolés pour ce retard. Votre pilote arrive, vous pouvez le suivre en direct dans l’application. Merci de votre patience.'],
  ['cancel', 'Annulation', 'Bonjour, votre course a bien été annulée. Si vous avez payé en ligne, le montant vous est rendu automatiquement.'],
  ['refund', 'Remboursement', 'Bonjour, votre remboursement a été validé. Vous pouvez le retirer au guichet de l’agence avec votre pièce d’identité, ou le recevoir par Orange Money.'],
  ['lost', 'Objet perdu', 'Bonjour, nous avons noté votre objet perdu. Nous contactons le pilote et vous rappelons dès que possible.'],
  ['pay', 'Paiement', 'Bonjour, le prix affiché avant la course est le prix final. Le pilote ne doit rien demander de plus. Merci de nous signaler tout abus.'],
  ['pilot', 'Pilote signalé', 'Bonjour, merci pour votre signalement. Nous allons parler au pilote et prendre les mesures nécessaires.'],
];
gzqPage('a_replies', 'chat', 'Réponses rapides', () => {
  const g = gzqS(); const all = [...GZQ_REPLIES, ...g.myReplies.map(x => [x.id, x.t, x.txt])];
  return head('Réponses rapides', 'Des messages prêts à envoyer, en français simple, pour répondre vite et toujours de la même façon') +
    `<div class="gzq-grid g3">${all.map(([k, t, txt]) => `<article class="gzq-card"><div class="gzq-card-h"><b>${esc(t)}</b><span class="tiny num">${g.replyUse[k] || 0} utilisation${(g.replyUse[k] || 0) > 1 ? 's' : ''}</span></div><p>${esc(txt)}</p><div class="gzq-acts">${gzqB('Copier le message', 'k_qReply', { k }, 'light', 'share')}</div></article>`).join('')}</div>` +
    panel('Ajouter un modèle', gzqForm(gzqInput('rpt', 'Titre', 'Ex. Colis en retard') + gzqText('rpx', 'Message', 'Bonjour, …'), gzqB('Ajouter le modèle', 'k_qReply', { v: 'add' }, 'primary', 'plus')), { cls: 'gzq-mt' });
});

/* ======================= Chef d’équipe (son équipe) et directeur (toute l’agence) ======================= */
const gzqTeamSub = () => gzqIsDir() || K().role === 'admin' ? 'Toute l’agence, chefs d’équipe compris' : 'Les membres de votre équipe';
gzqPage('a_teamtasks', 'list', 'Tâches de l’équipe', () => {
  const staff = gzqStaffAg(); const mails = gzqTeamMails();
  const L = gzqIn(gzqS().tasks).filter(x => mails.has(x.who)); const todo = L.filter(x => x.status === 'todo').sort((a, b) => a.due - b.due);
  const nm = em => (S.staff || []).find(x => x.email === em)?.name || em;
  const load = staff.map(s => ({ s, n: todo.filter(x => x.who === s.email).length }));
  return head('Tâches de l’équipe', gzqTeamSub()) +
    gzcStrip([['en retard', todo.filter(x => x.due < now()).length, todo.some(x => x.due < now()) ? 'bad' : ''], ['en cours', todo.length], ['faites aujourd’hui', L.filter(x => x.status === 'done' && gzqToday(x.doneTs || 0)).length, 'ok']]) +
    `<div class="gzq-grid g21"><div class="cx-col">${panel('Tâches en cours', todo.map(x => gzqRow('list', x.due < now() ? 'bad' : 'info', esc(x.t), `${esc(nm(x.who))} · ${x.due < now() ? 'en retard' : 'avant ' + (gzqToday(x.due) ? hhmm(x.due) : dmy(x.due))} · donnée par ${esc(x.by)}${x.nudged ? ' · relancée' : ''}`, gzqB('Faite', 'k_qTask', { v: 'done', id: x.id }, 'light', 'check') + gzqB('Relancer', 'k_qTask', { v: 'nudge', id: x.id }))).join('') || gzqEmpty('check', 'Aucune tâche en cours', 'Donnez une tâche à un membre de l’équipe.'), { flush: true })}</div>
    <div class="cx-col">${panel('Nouvelle tâche', staff.length ? gzqForm(gzqInput('tt', 'Tâche', 'Ex. rappeler la cliente du colis RT-203') + gzqSelect('tw', 'Pour', staff.map(s => [s.email, `${s.name} · ${gzrName(gzrType(s.email), s.email)}`])) + gzqSeg('td', 'Pour quand', [['60', 'Dans 1 h'], ['240', 'Dans 4 h'], ['1440', 'Demain']]), gzqB('Donner la tâche', 'k_qTask', { v: 'new' }, 'primary', 'send')) : gzqEmpty('users', 'Aucun membre dans l’équipe', 'Les membres rattachés à vous apparaissent ici.'))}
      ${panel('Charge de chaque membre', load.map(({ s, n }) => `<div class="gzq-load" style="--gzr:${GZR_TYPES[gzrType(s.email)].c}"><span class="gzr-tag">${esc(s.name)}</span>${gzqBar(n, 4, n > 2 ? 'warn' : '')}<b class="num">${n}</b></div>`).join('') || gzqEmpty('users', 'Aucun membre', ''))}</div></div>`;
});

const GZQ_SLOTS = [['m', 'Matin', '6 h – 14 h'], ['a', 'Après-midi', '14 h – 22 h'], ['n', 'Nuit', '22 h – 6 h']];
const gzqDays = () => { const out = []; const d0 = new Date(); d0.setHours(12, 0, 0, 0); for (let i = 0; i < 7; i++) { const d = new Date(d0.getTime() + i * 86400000); out.push([d.toISOString().slice(0, 10), d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })]); } return out; };
function gzqPlanOf(ag) {
  const g = gzqS(); const p = g.plan[ag] || (g.plan[ag] = {});
  const st = (S.staff || []).filter(x => x.agency === ag && x.active !== false).map(x => x.email);
  gzqDays().forEach(([d], i) => GZQ_SLOTS.forEach(([s], j) => { if (!p[d + s]) p[d + s] = st.filter((_, n) => (n + i + j) % 3 === 0); }));
  return p;
}
gzqPage('a_planning', 'calendar', 'Planning H24', () => {
  const ag = gzqAg(); const plan = gzqPlanOf(ag); const staff = gzqStaffAg(true); const mails = new Set(staff.map(x => x.email));
  const who = gzqVal('plWho', staff[0] && staff[0].email);
  const days = gzqDays(); const vis = key => (plan[key] || []).filter(em => mails.has(em));
  const empty = days.reduce((s, [d]) => s + GZQ_SLOTS.filter(([sl]) => !vis(d + sl).length).length, 0);
  const total = days.length * GZQ_SLOTS.length;
  const full = em => staff.find(x => x.email === em)?.name || '—';
  const nm = em => full(em).split(' ')[0];
  const ini = em => full(em).split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const col = em => GZR_TYPES[gzrType(em)].c;
  const cnt = em => days.reduce((s, [d]) => s + GZQ_SLOTS.filter(([sl]) => vis(d + sl).includes(em)).length, 0);
  const dt = d => new Date(d + 'T12:00:00');
  const mo = d => dt(d).toLocaleDateString('fr-FR', { month: 'short' });
  const d0 = days[0][0], d6 = days[days.length - 1][0];
  const week = mo(d0) === mo(d6) ? `${dt(d0).getDate()} – ${dt(d6).getDate()} ${mo(d6)}` : `${dt(d0).getDate()} ${mo(d0)} – ${dt(d6).getDate()} ${mo(d6)}`;
  const av = em => `<i class="gzc-av" aria-hidden="true">${esc(ini(em))}</i>`;
  return head('Planning H24', gzqTeamSub()) +
    `<section class="gzc-cal" aria-label="Planning de la semaine">
      <div class="gzc-bar"><div class="gzc-bar-l"><h2 class="gzc-week num">${esc(week)}</h2>
        <div class="gzc-strip" role="list"><span role="listitem" class="${empty ? 't-bad' : 't-ok'}"><b class="num">${empty}</b> à pourvoir</span><span role="listitem"><b class="num">${total - empty}/${total}</b> créneaux couverts</span><span role="listitem"><b class="num">${staff.length}</b> personnes</span></div></div>
        ${gzqB('Envoyer le planning', 'k_qPlan', { v: 'send' }, 'primary', 'send')}</div>
      <div class="gzc-people"><span class="gzc-people-l" id="gzc-pl">Placer</span><div class="gzc-pick" role="group" aria-labelledby="gzc-pl">${staff.map(s => `<button data-a="k_qSet" data-k="plWho" data-v="${esc(s.email)}" aria-pressed="${who === s.email}" style="--gzr:${col(s.email)}" title="${esc(s.name)} · ${esc(gzrName(gzrType(s.email), s.email))}">${av(s.email)}<span>${esc(nm(s.email))}</span><b class="num" aria-label="${cnt(s.email)} créneaux">${cnt(s.email)}</b></button>`).join('')}</div></div>
      <div class="gzc-scroll"><div class="gzc-grid" role="grid" aria-label="Planning de la semaine ${esc(week)}">
        <div class="gzc-corner" role="columnheader"><span class="gzc-sr">Créneau</span></div>${days.map(([d], i) => `<div class="gzc-day${i === 0 ? ' is-today' : ''}" role="columnheader"><span>${esc(dt(d).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''))}</span><b class="num"${i === 0 ? ' aria-label="Aujourd’hui"' : ''}>${dt(d).getDate()}</b></div>`).join('')}
        ${GZQ_SLOTS.map(([s, l, hrs]) => `<div class="gzc-slot" role="rowheader"><b>${l}</b><span class="num">${hrs}</span></div>${days.map(([d, dl], i) => { const L = vis(d + s); return `<button class="gzc-cell${i === 0 ? ' is-today' : ''}${L.length ? '' : ' is-empty'}${L.includes(who) ? ' is-me' : ''}" data-a="k_qPlan" data-d="${d}" data-s="${s}" aria-label="${l}, ${esc(dl)} : ${L.length ? esc(L.map(nm).join(', ')) : 'à pourvoir'}. ${L.includes(who) ? 'Retirer' : 'Ajouter'} ${esc(nm(who))}">${L.map(em => `<span class="gzc-ev${em === who ? ' is-sel' : ''}" style="--gzr:${col(em)}">${av(em)}<span>${esc(nm(em))}</span></span>`).join('') || '<em>À pourvoir</em>'}</button>`; }).join('')}`).join('')}
      </div></div>
      <p class="gzc-hint">Touchez un créneau pour ajouter ou retirer ${esc(nm(who))}.</p>
    </section>`;
});

gzqPage('a_handover', 'doc', 'Passation de service', () => {
  const names = gzqTeamNames(); const L = gzqIn(gzqS().handover).filter(x => names.has(x.by)); const me = gzqMe();
  return head('Passation de service', `${gzqTeamSub()} : ce que l’équipe qui part transmet à celle qui arrive`) +
    `<div class="gzq-grid g21"><div class="cx-col"><div class="gzq-stack gzc-feed">${L.map(x => `<article class="gzq-card${x.prio === 'Importante' ? ' is-warn' : ''}"><div class="gzq-card-h"><b>${esc(x.by)} · équipe du ${esc(x.slot.toLowerCase())}</b>${x.prio === 'Importante' ? gzqChip('Importante', 'warn') : ''}</div><p>${esc(x.txt)}</p><p class="tiny">${gzqWhen(x.ts)} · lu par ${x.read.length ? esc(x.read.join(', ')) : 'personne'}</p>${x.read.includes(me) ? '' : `<div class="gzq-acts">${gzqB('Marquer comme lu', 'k_qHandover', { v: 'read', id: x.id }, 'light', 'check')}</div>`}</article>`).join('') || gzqEmpty('doc', 'Aucune passation', 'Écrivez la première note pour l’équipe suivante.')}</div></div>
    <div class="cx-col">${panel('Écrire une passation', gzqForm(gzqSeg('hs', 'Mon équipe', GZQ_SLOTS.map(([, l]) => [l, l])) + gzqSeg('hp', 'Importance', [['Normale', 'Normale'], ['Importante', 'Importante']]) + gzqText('ht', 'À transmettre', 'Caisse, colis, motos, clients à rappeler…'), gzqB('Publier la passation', 'k_qHandover', { v: 'add' }, 'primary', 'send')))}</div></div>`;
});

gzqPage('a_perf', 'chart', 'Performance', () => {
  const staff = gzqStaffAg(); const g = gzqS();
  const rows = staff.map(s => { const acts = S.audit.filter(a => a.who === s.name && gzqToday(a.ts)).length; const r = Math.abs(hashStr(s.email)); return { s, acts, served: 8 + r % 22 + acts, wait: 4 + r % 9, sat: (42 + r % 8) / 10, kudos: g.kudos[s.email] || 0 }; });
  const max = Math.max(1, ...rows.map(r => r.served));
  return head('Performance', `${gzqTeamSub()} : le travail de chacun aujourd’hui, pour encourager et aider`) +
    panel('', rows.length ? `<div class="tbl-wrap"><table class="tbl gzq-perf"><thead><tr><th>Membre</th><th>Poste</th><th>Demandes traitées</th><th class="r">Attente moyenne</th><th class="r">Satisfaction</th><th class="r">Actions au journal</th><th></th></tr></thead><tbody>${rows.map(r => `<tr style="--gzr:${GZR_TYPES[gzrType(r.s.email)].c}"><td><b>${esc(r.s.name)}</b></td><td><span class="gzr-tag">${gzrName(gzrType(r.s.email), r.s.email)}</span></td><td><div class="gzq-perf-b">${gzqBar(r.served, max)}<b class="num">${r.served}</b></div></td><td class="r num">${r.wait} min</td><td class="r num">${String(r.sat).replace('.', ',')} sur 5</td><td class="r num">${r.acts}</td><td class="r">${gzqB(r.kudos ? `Félicité (${r.kudos})` : 'Féliciter', 'k_qPerf', { e: r.s.email }, 'light', 'star')}</td></tr>`).join('')}</tbody></table></div><p class="cx-note pad">Demandes, attente et satisfaction : chiffres de démonstration. Les actions au journal sont réelles dans la maquette.</p>` : gzqEmpty('users', 'Aucun membre dans l’équipe', 'Les membres rattachés à vous apparaissent ici.'), { flush: true });
});

/* validation : le chef valide jusqu’à 5 000 FCFA, le directeur au-delà */
const gzqIsDir = () => K().role !== 'admin' && gzrType(K().email) === 'dir';
const gzqNeedsMe = x => { const k = K(); const t = k.role === 'admin' ? 'dir' : gzrType(k.email); if (x.status === 'proposed') return t === 'chef' || t === 'dir'; if (x.status === 'dir') return t === 'dir'; return false; };
const gzqCanBig = () => gzqIsDir() || K().role === 'admin';
gzqPage('a_approve', 'check', 'À valider', () => {
  const g = gzqS(); const ref = gzqIn(g.refunds).filter(gzqNeedsMe); const disc = gzqIn(g.discounts).filter(x => x.status === 'pending'); const sus = gzqIn(g.flags).filter(x => x.status === 'suspend_req');
  const diffs = (S.cashClosures || []).filter(x => inScope(x.agency) && x.diff && !g.closeSeen[x.id]).slice(0, 4); const big = gzqCanBig();
  return head('À valider', big ? 'Les décisions qui demandent votre accord de directeur' : 'Remboursements, remises et suspensions demandés par l’équipe') +
    
    `<div class="gzq-grid g2">${panel('Remboursements', ref.map(x => { const over = x.amount > 5000; const canMe = big || !over; return `<article class="gzq-card"><div class="gzq-card-h"><b>${esc(gzqCname(x.client))}</b><b class="num gzq-amt">${fcfa(x.amount)}</b></div><p>${esc(x.why)} · course <span class="num">${esc(x.ref)}</span> · ${esc(x.how || 'Espèces au guichet')}</p><p class="tiny">Proposé par ${esc(x.by)} ${when(x.ts)}${over && !big ? ' · au-delà de 5 000 FCFA : accord du directeur' : ''}</p>
      <div class="gzq-acts">${canMe ? gzqB('Valider', 'k_qRefund', { v: 'approve', id: x.id }, 'primary', 'check') : gzqB('Transmettre au directeur', 'k_qRefund', { v: 'up', id: x.id }, 'dark', 'send')}${gzqB('Refuser', 'k_qRefund', { v: 'refuse', id: x.id })}</div></article>`; }).join('') || gzqEmpty('check', 'Rien à valider', 'Les remboursements proposés par le support arrivent ici.'))}
      ${panel('Remises et gestes', disc.map(x => gzqRow('tag', 'warn', esc(x.what), `<span class="num">${fcfa(x.amount)}</span> · demandé par ${esc(x.by)} ${when(x.ts)}`, gzqB('Accepter', 'k_qDisc', { v: 'ok', id: x.id }, 'primary', 'check') + gzqB('Refuser', 'k_qDisc', { v: 'no', id: x.id }))).join('') || gzqEmpty('check', 'Aucune remise demandée', 'Les remises demandées par l’équipe arrivent ici.'), { flush: true })}
      ${panel('Suspensions demandées', sus.map(x => gzqRow('ban', 'bad', esc(gzqPname(x.pid)), esc(x.why) + ' · ' + x.count + ' signalement' + (x.count > 1 ? 's' : ''), gzqB('Suspendre 3 jours', 'k_qFlag', { v: 'suspok', id: x.id }, 'dark', 'ban') + gzqB('Refuser', 'k_qFlag', { v: 'suspno', id: x.id }))).join('') || gzqEmpty('check', 'Aucune suspension demandée', 'Les demandes du support arrivent ici.'), { flush: true })}
      ${panel('Écarts de caisse', diffs.map(x => gzqRow('alert', 'bad', `${dmy(x.ts)} · ${esc(x.by || '')}`, `Écart de ${fcfa(Math.abs(x.diff))} · ${esc(agencyName(x.agency))}`, gzqB('Écart vu et expliqué', 'k_qClose', { id: x.id }, 'light', 'check'))).join('') || gzqEmpty('check', 'Aucun écart à voir', 'Les clôtures de caisse avec écart s’affichent ici.'), { flush: true })}</div>`;
});

/* ======================= Directeur d’agence ======================= */
gzqPage('a_brief', 'chart', 'Bilan de l’agence', () => {
  const g = gzqS(); const ag = byId(S.agencies, gzqAg()); const c = typeof cashDay === 'function' ? cashDay(ag.id) : { cashIn: 0, mm: 0, out: 0 };
  const pil = gzqPilots(); const rated = pil.filter(p => p.rating); const rate = rated.length ? rated.reduce((s, p) => s + p.rating, 0) / rated.length : 0;
  const days = gzqDays().map(([, l], i) => [l, 40 + Math.abs(hashStr(ag.id + i)) % 45]);
  const max = Math.max(...days.map(x => x[1]));
  const watch = [
    [gzqIn(g.refunds).filter(x => x.status === 'dir').length, 'Remboursements qui attendent votre accord', 'a_approve'],
    [gzqIn(g.repairs).filter(x => x.status !== 'done').length, 'Motos en panne ou au garage', 'a_motos'],
    [gzqIn(g.callbacks).filter(x => x.status === 'todo' && x.due < now()).length, 'Rappels clients en retard', 'a_tickets'],
    [gzqIn(g.crashes).filter(x => x.status === 'open').length, 'Accidents non clos', 'a_ops'],
    [gzqIn(g.reports).filter(x => x.status !== 'sent').length, 'Rapports à envoyer', 'a_reports'],
  ].filter(x => x[0]);
  return head('Bilan de l’agence', `${esc(ag.name)} · chiffres du jour et de la semaine`) +
    kpis([kc('Encaissé au guichet', fcfa(c.cashIn + c.mm), { ico: 'register', tone: 'ok' }), kc('Remboursé', fcfa(c.out), { ico: 'refresh' }), kc('Pilotes actifs', pil.filter(p => p.status === 'active').length, { ico: 'moto', sub: pil.filter(p => p.online).length + ' en ligne' }), kc('Note des pilotes', String(rate.toFixed(1)).replace('.', ',') + ' sur 5', { ico: 'star' }), kc('Activations sur 30 jours', ag.activations || 0, { ico: 'check' })]) +
    `<div class="gzq-grid g21"><div class="cx-col">${panel('Courses par jour', `<div class="gzq-cols" role="img" aria-label="Courses par jour sur sept jours">${days.map(([l, v]) => `<div class="gzq-col"><b class="num">${v}</b><span style="height:${Math.round(v / max * 100)}%"></span><em>${esc(l)}</em></div>`).join('')}</div><p class="cx-note pad">Chiffres de démonstration.</p>`)}</div>
    <div class="cx-col">${panel('Points d’attention', watch.map(([n, l, p]) => gzqRow('alert', 'warn', `<span class="num">${n}</span> · ${l}`, '', gzqB('Voir', 'k_page', { p }))).join('') || gzqEmpty('check', 'Rien à signaler', 'Tout est à jour dans l’agence.'), { flush: true })}</div></div>`;
});

const GZQ_GOALS = [['rides', 'Courses de l’agence', 1500, 'courses'], ['zen', 'Ventes de Zen', 2500000, 'FCFA'], ['act', 'Nouveaux pilotes activés', 25, 'pilotes'], ['sat', 'Litiges résolus en moins de 24 h', 40, 'litiges'], ['cli', 'Comptes clients créés au guichet', 120, 'comptes']];
gzqPage('a_goals', 'trophy', 'Objectifs du mois', () => {
  const g = gzqS(); const ag = gzqAg(); const G = g.goals[ag] || {};
  const day = new Date().getDate(); const dim = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  return head('Objectifs du mois', `Jour ${day} sur ${dim} : où en est l’agence par rapport à ses objectifs`) +
    `<div class="gzq-grid g2">${GZQ_GOALS.map(([k, l, def, unit]) => { const target = G[k] || def; const done = Math.round(def * ((Math.abs(hashStr(ag + k)) % 50) + 55) / 100 * day / dim); const pace = done / Math.max(1, target) >= day / dim * 0.95; const v = unit === 'FCFA' ? fcfa(done) : fmt(done) + ' ' + unit; const tv = unit === 'FCFA' ? fcfa(target) : fmt(target) + ' ' + unit;
      return `<article class="gzq-card"><div class="gzq-card-h"><b>${l}</b>${gzqChip(pace ? 'Dans les temps' : 'En retard', pace ? 'ok' : 'warn')}</div><p class="gzq-goal"><b class="num">${v}</b><span>sur ${tv}</span></p>${gzqBar(done, target, pace ? 'ok' : 'warn')}<div class="gzq-acts">${gzqB('Baisser l’objectif', 'k_qGoal', { k, v: 'down' })}${gzqB('Monter l’objectif', 'k_qGoal', { k, v: 'up' })}</div></article>`; }).join('')}</div>` +
    `<div class="gzq-acts gzq-foot">${gzqB('Partager les objectifs avec l’équipe', 'k_qGoal', { v: 'share' }, 'primary', 'send')}</div><p class="cx-note">Résultats de démonstration, recalculés chaque jour.</p>`;
});

gzqPage('a_reports', 'doc', 'Rapports à envoyer', () => {
  const L = gzqIn(gzqS().reports); const ST = { todo: ['À préparer', 'warn'], ready: ['Prêt', 'info'], sent: ['Envoyé', 'ok'] };
  return head('Rapports à envoyer', 'Les rapports que l’agence doit envoyer à l’administration GOZEN') +
    kpis([kc('À préparer', L.filter(x => x.status === 'todo').length, { ico: 'doc', tone: 'warn' }), kc('Prêts', L.filter(x => x.status === 'ready').length, { ico: 'check' }), kc('Envoyés', L.filter(x => x.status === 'sent').length, { ico: 'send', tone: 'ok' })]) +
    `<div class="gzq-grid g3">${L.map(x => `<article class="gzq-card"><div class="gzq-card-h"><b>${esc(x.kind)}</b>${gzqChip(ST[x.status][0], ST[x.status][1])}</div><p>${esc(x.period)}${x.ts ? ' · ' + (x.status === 'sent' ? 'envoyé ' : 'préparé ') + when(x.ts) + ' par ' + esc(x.by || '') : ''}</p>
      ${x.status === 'ready' && x.lines ? `<div class="gzq-kv">${x.lines.map(([a, b]) => `<div class="kv"><span>${esc(a)}</span><b class="num">${esc(b)}</b></div>`).join('')}</div>` : ''}
      <div class="gzq-acts">${x.status === 'todo' ? gzqB('Préparer le rapport', 'k_qReport', { v: 'prep', id: x.id }, 'dark', 'doc') : x.status === 'ready' ? gzqB('Envoyer à l’administration', 'k_qReport', { v: 'send', id: x.id }, 'primary', 'send') : gzqB('Renvoyer', 'k_qReport', { v: 'send', id: x.id })}</div></article>`).join('')}</div>`;
});

/* ======================= Actions ======================= */
const gzqP = id => { const p = byId(S.partners, id); return p && inScope(p.agency) ? p : null; };
Object.assign(A, {
  /* saisie de formulaire : choix d’un bouton segmenté */
  k_qSet: d => { gzqF()[d.k] = d.v; commit(); },
  k_qPhoto: d => { const g = gzqS(); g.photos[d.k] = now(); commit(); toast('control', d.v === 'redo' ? 'Photo reprise (simulée)' : 'Photo prise (simulée)', 'info'); },
  k_qChk: d => { const g = gzqS(); const st = g.chk[d.k] || (g.chk[d.k] = {}); st[d.i] = !st[d.i]; commit(); },
  k_qShift: d => {
    const k = K(); const t = k.role === 'admin' ? 'dir' : gzrType(k.email); const L = (GZQ_SHIFT[t] || GZQ_SHIFT.cash)[d.v === 'open' ? 0 : 1];
    const key = `sh-${k.email}-${gzqDayKey()}-${d.v === 'open' ? 'o' : 'c'}`; const n = gzqChkCount(key, L.length);
    const g = gzqS(); g.shifts.unshift({ id: seq('PO'), ag: gzqAg(), who: gzqMe(), kind: d.v, ts: now(), n, total: L.length });
    const note = String(gzqF().shNote || '').trim(); const hr = new Date().getHours();
    if (d.v === 'close' && note) { g.handover.unshift({ id: seq('PS'), ag: gzqAg(), by: gzqMe(), slot: hr >= 6 && hr < 14 ? 'Matin' : hr >= 14 && hr < 22 ? 'Après-midi' : 'Nuit', ts: now(), txt: note, prio: 'Normale', read: [] }); gzqF().shNote = ''; }
    gzqOk(n < L.length ? `Enregistré : ${L.length - n} point${L.length - n > 1 ? 's' : ''} non coché${L.length - n > 1 ? 's' : ''}` : d.v === 'open' ? 'Bonne prise de poste' : 'Fin de poste enregistrée', d.v === 'open' ? 'Prise de poste' : 'Fin de poste', `${n} points sur ${L.length}`, n < L.length ? 'info' : 'ok');
  },
  k_qClient: d => {
    const f = gzqF(); const pk = `nc-${K().email}`;
    if (d.v === 'clear') { f.cn = ''; f.cp = ''; delete gzqS().photos[pk]; return commit(); }
    const name = String(f.cn || '').trim().replace(/\s+/g, ' '); const digits = String(f.cp || '').replace(/\D/g, '').replace(/^223(?=\d{8}$)/, '');
    if (name.length < 3 || !name.includes(' ')) return gzqNo('Écrivez le prénom et le nom du client.');
    if (digits.length !== 8) return gzqNo('Le numéro doit avoir 8 chiffres (sans le +223).');
    if (!gzqHasPh(pk)) return gzqNo('Prenez d’abord la photo du client.');
    const dup = S.clients.find(c => String(c.phone || '').replace(/\D/g, '').endsWith(digits)); if (dup) return gzqNo(`Ce numéro a déjà un compte : ${esc(dup.name)}.`);
    const c = { id: seq('C'), name, phone: '+223 ' + digits.replace(/(\d{2})(?=\d)/g, '$1 '), zone: gzqVal('cz', 'aci'), points: 0, status: 'active', joined: now(), orders: 0, piece: gzqVal('cpi', 'CNI') };
    S.clients.push(c); const g = gzqS(); g.newClients.unshift({ id: c.id, ag: gzqAg(), by: gzqMe(), ts: now() });
    notify('client:' + c.id, 'Bienvenue sur GOZEN', 'Votre compte a été créé à l’agence. Votre code de connexion arrive par SMS.', 'ok', 'sms');
    f.cn = ''; f.cp = ''; delete g.photos[pk];
    gzqOk(`Compte créé pour ${esc(name)} : code envoyé par SMS`, 'Compte client créé au guichet', name);
  },
  k_qPickup: d => {
    const g = gzqS(); const f = gzqF();
    if (d.v === 'find') { const code = String(f.pcode || '').replace(/\D/g, ''); const x = gzqIn(g.pickups).find(p => p.status === 'waiting' && p.code === code); f.pfound = x ? x.id : ''; if (!x) { audit('Code de retrait incorrect', 'Colis à retirer'); commit(); return gzqNo('Code incorrect ou colis déjà remis. Demandez le SMS au destinataire.'); } return commit(); }
    if (d.v === 'new') {
      const to = String(f.pto || '').trim(), ph = String(f.pph || '').trim(), from = String(f.pfrom || '').trim(), desc = String(f.pdesc || '').trim();
      if (!to || !from || !desc || ph.replace(/\D/g, '').length < 8) return gzqNo('Renseignez le destinataire, son téléphone, l’expéditeur et le contenu.');
      const x = { id: seq('RT'), ag: gzqAg(), to, phone: ph, from, desc, code: gzqCode(), ts: now(), status: 'waiting' }; g.pickups.unshift(x);
      f.pto = f.pph = f.pfrom = f.pdesc = '';
      return gzqOk(`Colis ${x.id} enregistré : code envoyé par SMS à ${esc(to)}`, 'Colis à retirer enregistré', x.id);
    }
    const x = gzqGet(gzqIn(g.pickups), d.id); if (!x) return gzqNo('Colis introuvable dans votre agence.');
    if (d.v === 'give') { if (x.status !== 'waiting') return gzqNo('Ce colis a déjà été remis.'); if (!gzqHasPh(`pk-${x.id}`)) return gzqNo('Photographiez d’abord la pièce du destinataire.'); x.status = 'given'; x.given = now(); x.by = gzqMe(); f.pfound = ''; f.pcode = ''; return gzqOk(`Colis remis à ${esc(x.to)}`, 'Colis remis au destinataire', x.id); }
    if (d.v === 'remind') { x.reminded = now(); return gzqOk(`Rappel envoyé par SMS à ${esc(x.to)}`, 'Relance colis à retirer', x.id); }
    if (d.v === 'return') { x.status = 'returned'; return gzqOk('Colis marqué pour retour à l’expéditeur', 'Colis retourné à l’expéditeur', x.id, 'info'); }
  },
  k_qLost: d => {
    const g = gzqS(); const f = gzqF(); const k = K();
    if (d.v === 'new') {
      const what = String(f.lw || '').trim(); if (!what) return gzqNo('Décrivez l’objet trouvé.');
      const pk = `lo-new-${k.email}`; const x = { id: seq('OT'), ag: gzqAg(), kind: 'found', what, where: String(f.lwh || '').trim() || 'Lieu non précisé', by: String(f.lby || '').trim() || gzqMe(), ts: now(), status: 'kept' };
      if (g.photos[pk]) { g.photos['lo-' + x.id] = g.photos[pk]; delete g.photos[pk]; }
      g.lost.unshift(x); f.lw = f.lwh = f.lby = ''; return gzqOk(`Objet ${x.id} enregistré et rangé au coffre`, 'Objet trouvé enregistré', x.id);
    }
    if (d.v === 'declare') {
      const what = String(f.dw || '').trim(), owner = String(f.down || '').trim(); if (!what || !owner) return gzqNo('Indiquez l’objet et le nom du client.');
      const x = { id: seq('OT'), ag: gzqAg(), kind: 'declared', what, owner, phone: String(f.dph || '').trim(), where: String(f.dwh || '').trim() || 'Lieu non précisé', ts: now(), status: 'declared' };
      g.lost.unshift(x); f.dw = f.down = f.dph = f.dwh = ''; return gzqOk('Déclaration enregistrée', 'Objet perdu déclaré', x.id);
    }
    const x = gzqGet(gzqIn(g.lost), d.id); if (!x) return gzqNo('Objet introuvable dans votre agence.');
    if (d.v === 'return') { const own = String(f['own_' + x.id] || '').trim(); if (!own) return gzqNo('Écrivez le nom du propriétaire après avoir vérifié sa pièce.'); x.status = 'returned'; x.owner = own; x.back = now(); delete f['own_' + x.id]; return gzqOk(`Objet rendu à ${esc(own)}`, 'Objet rendu au propriétaire', x.id + ' · ' + own); }
    if (d.v === 'match') { const y = gzqGet(gzqIn(g.lost), d.m); if (!y) return; f['own_' + x.id] = y.owner; y.status = 'matched'; y.match = x.id; return gzqOk(`${esc(y.owner)} est prévenu par SMS : son objet est à l’agence`, 'Objet perdu retrouvé', `${y.id} = ${x.id}`); }
    if (d.v === 'call') return gzqOk('Appel simulé vers le pilote de la course', 'Appel au pilote pour un objet perdu', x.id);
    if (d.v === 'close') { x.status = 'closed'; return gzqOk('Déclaration close', 'Déclaration d’objet perdu close', x.id, 'info'); }
  },
  k_qRefund: d => {
    const g = gzqS(); const f = gzqF();
    if (d.v === 'propose') {
      if (!gzqNeed(['support'], 'proposition de remboursement')) return;
      const amount = parseInt(String(f.oa || '').replace(/\D/g, ''), 10) || 0; if (amount < 100 || amount > 100000) return gzqNo('Montant entre 100 et 100 000 FCFA.');
      const ref = String(f.or || '').trim().toUpperCase(); if (!ref) return gzqNo('Indiquez la course concernée.');
      const cl = gzqVal('oc', S.clients[0] && S.clients[0].id);
      const x = { id: seq('RB'), ag: gzqAg(), client: cl, amount, why: gzqVal('ow', 'Course annulée après paiement'), ref, how: gzqVal('oh', 'Espèces au guichet'), status: 'proposed', by: gzqMe(), ts: now() };
      g.refunds.unshift(x); f.oa = ''; f.or = '';
      return gzqOk(`Proposition de ${fcfa(amount)} envoyée au chef d’équipe`, 'Remboursement proposé', `${x.id} · ${fcfa(amount)}`);
    }
    const x = gzqGet(gzqIn(g.refunds), d.id); if (!x) return gzqNo('Remboursement introuvable dans votre agence.');
    const me = gzqMe();
    if ((d.v === 'approve' || d.v === 'refuse') && (!gzqNeed(['chef', 'dir'], 'validation de remboursement') || (x.by === me && (gzqNo('Le valideur doit être différent de la personne qui a proposé.'), true)))) return;
    if (d.v === 'approve' && gzqType() === 'chef' && x.amount > 5000) return gzqNo('Au-delà de 5 000 FCFA, seul le directeur valide.');
    if (d.v === 'up' && !gzqNeed(['chef'], 'transmission de remboursement')) return;
    if ((d.v === 'pay' || d.v === 'paymm') && (!gzqNeed(['cash'], 'versement de remboursement') || ((x.by === me || x.ok === me) && (gzqNo('Le versement doit être fait par une autre personne que le proposeur et le valideur.'), true)))) return;
    if (d.v === 'approve') { if (!gzqNeedsMe(x)) return gzqNo('Cette décision ne vous revient pas.'); if (x.amount > 5000 && !gzqCanBig()) return gzqNo('Au-delà de 5 000 FCFA, seul le directeur valide.'); x.status = 'todo'; x.ok = gzqMe(); return gzqOk(`Validé : ${fcfa(x.amount)} à verser au guichet`, 'Remboursement validé', `${x.id} · ${fcfa(x.amount)}`); }
    if (d.v === 'up') { if (x.status !== 'proposed') return; x.status = 'dir'; return gzqOk('Transmis au directeur d’agence', 'Remboursement transmis au directeur', x.id); }
    if (d.v === 'refuse') { if (!gzqNeedsMe(x)) return gzqNo('Cette décision ne vous revient pas.'); x.status = 'refused'; x.no = 'Refusé par ' + gzqMe(); return gzqOk('Remboursement refusé', 'Remboursement refusé', x.id, 'info'); }
    if (d.v === 'pay' || d.v === 'paymm') {
      if (x.status !== 'todo') return gzqNo('Ce remboursement n’est pas à verser.');
      const method = d.v === 'pay' ? 'Espèces' : 'Orange Money'; x.status = 'paid'; x.paidBy = gzqMe(); x.paidTs = now();
      const op = { id: seq('CA'), ts: now(), agency: gzqAg(), dir: 'out', label: `Remboursement · ${gzqCname(x.client)}`, amount: x.amount, method, by: gzqMe(), ref: x.id }; S.cashOps.unshift(op);
      notify('client:' + x.client, 'Remboursement versé', `${fcfa(x.amount)} vous ont été versés (${method}).`, 'ok', 'sms');
      audit('Remboursement versé (' + method + ')', `${x.id} · ${fcfa(x.amount)}`); K().sheet = { type: 'receipt', kind: 'cash', id: op.id }; commit(); return toast('control', `${fcfa(x.amount)} versés : bon de remboursement prêt`);
    }
  },
  k_qReprint: d => {
    const ok = d.k === 'cash' ? (S.cashOps || []).some(x => x.id === d.id && inScope(x.agency)) : d.k === 'parcel' ? (S.parcels || []).some(x => x.id === d.id && inScope(x.agency)) : false;
    if (!ok) return gzqNo('Reçu introuvable dans votre agence.');
    const g = gzqS(); g.reprints[d.id] = (g.reprints[d.id] || 0) + 1; audit('Reçu réimprimé (duplicata)', d.id); K().sheet = { type: 'receipt', kind: d.k, id: d.id }; commit();
  },
  k_qQuiz: d => {
    const g = gzqS(); const p = gzqP(d.p); if (!p) return gzqNo('Pilote hors de votre agence.');
    const qz = g.quiz[p.id] || (g.quiz[p.id] = { a: {} });
    if (d.v === 'reset') { qz.a = {}; return commit(); }
    if (d.v === 'finish') {
      const score = GZQ_QUIZ.filter((_, i) => qz.a[i] === GZQ_QUIZ_OK[i]).length; const mods = gzqChkCount('tr-' + p.id, GZQ_MODULES.length);
      if (mods < GZQ_MODULES.length) return gzqNo(`Il reste ${GZQ_MODULES.length - mods} module${GZQ_MODULES.length - mods > 1 ? 's' : ''} à voir.`);
      if (score < 4) return gzqNo(`${score} bonne${score > 1 ? 's' : ''} réponse${score > 1 ? 's' : ''} sur 5 : il en faut au moins 4. Revoyez les réponses avec le pilote.`);
      g.trained[p.id] = now(); notify('partner:' + p.id, 'Formation validée', 'Bravo, votre formation d’accueil GOZEN est validée.', 'ok');
      return gzqOk(`Formation de ${esc(p.name)} validée`, 'Formation d’accueil validée', p.name);
    }
    const qi = Number(d.q), oi = Number(d.o); if (!GZQ_QUIZ[qi] || !GZQ_QUIZ[qi][1][oi]) return; qz.a[qi] = oi; commit();
  },
  k_qKit: d => {
    const g = gzqS();
    if (d.v === 'order') { const low = GZQ_KIT.filter(([k]) => g.stock[k] <= 5).map(([, l]) => l); const what = low.length ? 'Réassort : ' + low.join(', ') : 'Réassort du matériel pilote'; g.kitReq.unshift({ id: seq('ST'), ag: gzqAg(), what, by: gzqMe(), ts: now() }); return gzqOk('Demande de stock envoyée à l’administration', 'Demande de stock matériel', what); }
    const p = gzqP(d.p); if (!p) return gzqNo('Pilote hors de votre agence.'); const it = GZQ_KIT.find(x => x[0] === d.i); if (!it) return; const kit = g.kit[p.id] || (g.kit[p.id] = {});
    if (d.v === 'give') { if (kit[d.i]) return; if (g.stock[d.i] <= 0) return gzqNo(`Plus de stock pour : ${it[1]}. Demandez du stock.`); kit[d.i] = now(); g.stock[d.i]--; return gzqOk(`${it[1]} remis à ${esc(p.name)}`, 'Matériel remis : ' + it[1], p.name); }
    if (d.v === 'back') { if (!kit[d.i]) return; delete kit[d.i]; g.stock[d.i]++; return gzqOk(`${it[1]} repris`, 'Matériel repris : ' + it[1], p.name, 'info'); }
  },
  k_qVcheck: d => {
    const g = gzqS(); const p = gzqP(d.p); if (!p) return gzqNo('Pilote hors de votre agence.');
    const phs = GZQ_VPH.filter(([k]) => gzqHasPh(`vc-${p.id}-${k}`)).length; const n = gzqChkCount('vc-' + p.id, GZQ_VCHK.length);
    if (d.v === 'ok') { if (phs < GZQ_VPH.length) return gzqNo(`Il manque ${GZQ_VPH.length - phs} photo${GZQ_VPH.length - phs > 1 ? 's' : ''}.`); if (n < GZQ_VCHK.length) return gzqNo(`Encore ${GZQ_VCHK.length - n} point${GZQ_VCHK.length - n > 1 ? 's' : ''} à vérifier.`); }
    const why = String(gzqF().vcWhy || '').trim(); if (d.v === 'ko' && !why) return gzqNo('Écrivez ce qu’il faut corriger.');
    g.vchecks.unshift({ id: seq('VC'), ag: gzqAg(), pid: p.id, ts: now(), ok: d.v === 'ok', why, by: gzqMe() }); gzqF().vcWhy = ''; delete g.chk['vc-' + p.id];
    if (d.v === 'ko') notify('partner:' + p.id, 'Contrôle du véhicule', 'À corriger avant votre prochain passage : ' + why, 'warn', 'sms');
    gzqOk(d.v === 'ok' ? `Moto de ${esc(p.name)} conforme` : 'Corrections envoyées au pilote par SMS', d.v === 'ok' ? 'Contrôle du véhicule conforme' : 'Contrôle du véhicule à corriger', p.name);
  },
  k_qExpiry: d => {
    const g = gzqS(); const p = gzqP(d.p); if (!p || !DOC_TYPES[d.k]) return gzqNo('Pilote hors de votre agence.');
    if (d.v === 'remind') { g.reminded[p.id + '-' + d.k] = now(); notify('partner:' + p.id, 'Pièce à renouveler', `${DOC_TYPES[d.k].name} : passez à l’agence avec la nouvelle pièce avant la date.`, 'warn', 'sms'); return gzqOk(`Relance envoyée à ${esc(p.name)}`, 'Relance pièce à renouveler', `${p.name} · ${DOC_TYPES[d.k].name}`); }
    if (d.v === 'got') { p.docs[d.k] = 'pending'; (g.exp[p.id] ||= {})[d.k] = now() + 365 * 86400000; delete g.reminded[p.id + '-' + d.k]; return gzqOk('Pièce reçue : à vérifier dans les dossiers', 'Nouvelle pièce reçue', `${p.name} · ${DOC_TYPES[d.k].name}`); }
  },
  k_qSuspend: d => {
    const g = gzqS();
    if (!gzqNeed(['onboard', 'chef', 'dir'], 'suspension de pilote')) return;
    if (d.v === 'do') {
      const act = gzqPilots().filter(p => p.status === 'active'); const p = gzqSelP('sp', act); if (!p) return gzqNo('Choisissez un pilote.');
      const why = (GZQ_SUSP_WHY.find(x => x[0] === gzqVal('sw', 'docs')) || GZQ_SUSP_WHY[0])[1]; const days = Number(gzqVal('sd', '1')) || 0;
      p.status = 'suspended'; p.online = false; g.susp.unshift({ id: seq('SU'), ag: gzqAg(), pid: p.id, why, ts: now(), until: days ? now() + days * 86400000 : 0, by: gzqMe(), status: 'active' });
      notify('partner:' + p.id, 'Compte suspendu', `Motif : ${why}. ${days ? 'Durée : ' + days + ' jour' + (days > 1 ? 's' : '') + '.' : 'Passez à l’agence pour régulariser.'}`, 'bad', 'sms');
      return gzqOk(`${esc(p.name)} est suspendu et prévenu par SMS`, 'Pilote suspendu : ' + why, p.name);
    }
    const p = gzqP(d.p); if (!p || p.status !== 'suspended') return gzqNo('Pilote introuvable ou déjà actif.');
    p.status = 'active'; const s = g.susp.find(x => x.pid === p.id && x.status === 'active'); if (s) { s.status = 'lifted'; s.liftTs = now(); }
    notify('partner:' + p.id, 'Compte réactivé', 'Vous pouvez de nouveau recevoir des courses.', 'ok', 'sms');
    gzqOk(`${esc(p.name)} est réactivé`, 'Pilote réactivé', p.name);
  },
  k_qHot: d => {
    if (!ZONES[d.z]) return; const g = gzqS(); const L = (typeof nearPilots === 'function' ? nearPilots(d.z, 8) : []).filter(p => inScope(p.agency) && p.status === 'active');
    L.forEach(p => notify('partner:' + p.id, 'Forte demande près de vous', `Beaucoup de demandes à ${zoneName(d.z)} en ce moment.`, 'info'));
    g.hot[d.z] = now(); gzqOk(`${L.length} pilote${L.length > 1 ? 's' : ''} prévenu${L.length > 1 ? 's' : ''} pour ${esc(zoneName(d.z))}`, 'Alerte forte demande envoyée', zoneName(d.z));
  },
  k_qRepair: d => {
    const g = gzqS(); const f = gzqF();
    if (d.v === 'new' || d.v === 'plan') {
      const motos = S.motos.filter(m => inScope(m.agency)); const mid = d.v === 'plan' ? d.m : gzqVal('rm', motos[0] && motos[0].id); const m = motos.find(x => x.id === mid); if (!m) return gzqNo('Choisissez une moto de l’agence.');
      const issue = d.v === 'plan' ? 'Entretien des 3 000 km' : String(f.ri || '').trim(); if (!issue) return gzqNo('Décrivez la panne.');
      const grav = d.v === 'plan' ? 'Légère' : gzqVal('rg', 'Légère');
      g.repairs.unshift({ id: seq('PN'), ag: gzqAg(), moto: m.id, issue, grav, ts: now(), status: 'open', by: gzqMe() });
      if (m.status !== 'rented' && (grav === 'Grave' || d.v === 'plan')) { m.status = 'maintenance'; m.condition = issue; }
      f.ri = ''; delete g.photos['rp-new-' + K().email];
      return gzqOk(d.v === 'plan' ? `Entretien planifié pour ${esc(m.plate)}` : `Panne signalée sur ${esc(m.plate)}`, d.v === 'plan' ? 'Entretien planifié' : 'Panne de moto signalée', `${m.plate} · ${issue}`);
    }
    const x = gzqGet(gzqIn(g.repairs), d.id); if (!x) return gzqNo('Panne introuvable.'); const m = byId(S.motos, x.moto);
    if (d.v === 'garage') { x.status = 'garage'; x.garage = 'Garage Diallo, Badalabougou'; if (m && m.status !== 'rented') { m.status = 'maintenance'; m.condition = x.issue; } return gzqOk('Moto envoyée au garage', 'Moto envoyée au garage', m ? m.plate : x.id); }
    if (d.v === 'done') { x.status = 'done'; x.doneTs = now(); x.cost = parseInt(String(f['cost_' + x.id] || '').replace(/\D/g, ''), 10) || 0; delete f['cost_' + x.id]; if (m && m.status === 'maintenance') { m.status = 'available'; m.condition = ''; if (/3 000/.test(x.issue)) m.nextService = 3000; } return gzqOk('Moto réparée et remise en service', 'Moto réparée', `${m ? m.plate : x.id} · ${fcfa(x.cost)}`); }
  },
  k_qCrash: d => {
    const g = gzqS(); const f = gzqF(); const k = K();
    if (d.v === 'new') {
      const pil = gzqPilots().filter(p => p.status === 'active'); const p = gzqSelP('cp2', pil); const txt = String(f.ct || '').trim();
      if (!p || !txt) return gzqNo('Choisissez le pilote et décrivez ce qui s’est passé.');
      if (![1, 2, 3].some(i => gzqHasPh(`cr-${k.email}-${i}`))) return gzqNo('Prenez au moins une photo de la scène.');
      const x = { id: seq('AC'), ag: gzqAg(), pid: p.id, zone: gzqVal('cz2', Object.keys(ZONES)[0]), grav: gzqVal('cg', 'Léger'), hurt: gzqVal('ch', 'Non'), txt, ts: now(), status: 'open', by: gzqMe() };
      g.crashes.unshift(x); [1, 2, 3].forEach(i => { const pk = `cr-${k.email}-${i}`; if (g.photos[pk]) { g.photos[`cr-${x.id}-${i}`] = g.photos[pk]; delete g.photos[pk]; } }); g.chk['cr-' + x.id] = { 1: true };
      f.ct = '';
      const alarm = x.grav === 'Grave' || x.hurt === 'Oui'; if (alarm) S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'bad', text: `Accident ${x.grav.toLowerCase()} déclaré : ${p.name}, ${zoneName(x.zone)}` });
      return gzqOk(alarm ? 'Accident déclaré : l’administration est prévenue' : 'Accident déclaré', 'Accident déclaré (' + x.grav + ')', `${x.id} · ${p.name}`);
    }
    const x = gzqGet(gzqIn(g.crashes), d.id); if (!x) return gzqNo('Constat introuvable.');
    const n = gzqChkCount('cr-' + x.id, GZQ_CRASH_STEPS.length); if (n < 4) return gzqNo(`Faites au moins 4 étapes sur ${GZQ_CRASH_STEPS.length} avant de clore.`);
    x.status = 'closed'; x.closeTs = now(); gzqOk('Constat clos', 'Constat d’accident clos', x.id);
  },
  k_qInspect: d => {
    const g = gzqS(); const p = gzqP(d.p); if (!p) return gzqNo('Pilote hors de votre agence.');
    const st = g.chk['in-' + p.id] || {}; const miss = GZQ_INSP.filter((_, i) => !st[i]);
    g.inspections.unshift({ id: seq('CT'), ag: gzqAg(), pid: p.id, ts: now(), ok: !miss.length, by: gzqMe(), miss }); delete g.chk['in-' + p.id];
    if (miss.length) notify('partner:' + p.id, 'Contrôle sur la route', 'À corriger : ' + miss.join(', '), 'warn');
    gzqOk(miss.length ? `Contrôle enregistré : ${miss.length} remarque${miss.length > 1 ? 's' : ''} envoyée${miss.length > 1 ? 's' : ''} au pilote` : `${esc(p.name)} est conforme`, 'Contrôle sur la route', p.name);
  },
  k_qIdle: d => {
    const g = gzqS(); const p = gzqP(d.p); if (!p || !['call', 'back', 'noans'].includes(d.v)) return gzqNo('Pilote hors de votre agence.');
    g.idleLog[p.id] = { ts: now(), res: d.v };
    if (d.v === 'back') p.online = true;
    gzqOk(d.v === 'call' ? `Appel simulé vers ${esc(p.name)}` : d.v === 'back' ? `${esc(p.name)} revient en ligne` : 'Noté : pas de réponse', d.v === 'call' ? 'Appel à un pilote' : d.v === 'back' ? 'Pilote revenu en ligne' : 'Pilote injoignable', p.name, d.v === 'noans' ? 'info' : 'ok');
  },
  k_qCallback: d => {
    const g = gzqS(); const f = gzqF();
    if (d.v === 'new') {
      const who = String(f.cbw || '').trim(), phone = String(f.cbp || '').trim(), why = String(f.cby || '').trim(); if (!who || !why || phone.replace(/\D/g, '').length < 8) return gzqNo('Renseignez le nom, le téléphone et le motif.');
      g.callbacks.unshift({ id: seq('RP'), ag: gzqAg(), who, phone, kind: gzqVal('cbk', 'Client'), why, due: now() + (Number(gzqVal('cbd', '30')) || 30) * 60000, status: 'todo', tries: 0 }); f.cbw = f.cbp = f.cby = '';
      return gzqOk('Rappel ajouté', 'Rappel planifié', who);
    }
    const x = gzqGet(gzqIn(g.callbacks), d.id); if (!x) return gzqNo('Rappel introuvable.');
    if (d.v === 'call') { x.tries++; return gzqOk(`Appel simulé vers ${esc(x.who)}`, 'Appel de rappel', x.who); }
    if (d.v === 'done') { x.status = 'done'; x.doneTs = now(); return gzqOk('Rappel fait', 'Rappel fait', x.who); }
    if (d.v === 'noans') { x.tries++; x.due = now() + 30 * 60000; return gzqOk('Pas de réponse : nouveau rappel dans 30 minutes', 'Rappel sans réponse', x.who, 'info'); }
  },
  k_qReview: d => {
    const g = gzqS(); const x = gzqGet(gzqIn(g.reviews), d.id); if (!x) return gzqNo('Avis introuvable.');
    if (d.v === 'call') { x.status = 'called'; return gzqOk(`Appel simulé vers ${esc(gzqCname(x.client))}`, 'Client rappelé après une note basse', x.mission); }
    if (d.v === 'gift') { if (x.gift) return; x.gift = now(); notify('client:' + x.client, 'Un geste de GOZEN', '500 FCFA de réduction sur votre prochaine course. Merci de votre patience.', 'ok'); return gzqOk('Réduction de 500 FCFA offerte au client', 'Geste commercial (500 FCFA)', x.mission); }
    if (d.v === 'flag') { const fl = g.flags.find(y => y.pid === x.pid && ['todo', 'warned'].includes(y.status)); if (fl) { fl.count++; fl.ts = now(); } else g.flags.unshift({ id: seq('SG'), ag: x.ag, pid: x.pid, why: 'Note basse : ' + x.txt, count: 1, ts: now(), status: 'todo' }); return gzqOk('Pilote signalé', 'Pilote signalé après une note basse', gzqPname(x.pid)); }
    if (d.v === 'close') { x.status = 'closed'; return gzqOk('Avis clos', 'Note basse traitée', x.mission); }
  },
  k_qFlag: d => {
    if (!gzqNeed(['support', 'chef', 'dir'], 'traitement d’un signalement')) return;
    const g = gzqS(); const x = gzqGet(gzqIn(g.flags), d.id); if (!x) return gzqNo('Signalement introuvable.'); const p = gzqP(x.pid); const nm = p ? p.name : x.pid;
    if (d.v === 'call') return gzqOk(`Appel simulé vers ${esc(nm)}`, 'Appel au pilote signalé', nm);
    if (d.v === 'warn') { x.status = 'warned'; notify('partner:' + x.pid, 'Avertissement GOZEN', 'Un client a signalé un problème : ' + x.why + '. Merci de respecter les règles GOZEN.', 'warn', 'sms'); return gzqOk('Avertissement écrit envoyé au pilote', 'Avertissement au pilote', nm); }
    if (d.v === 'susp') { x.status = 'suspend_req'; x.req = gzqMe(); return gzqOk('Suspension demandée au chef d’équipe', 'Suspension demandée', nm); }
    if (d.v === 'clear') { x.status = 'cleared'; return gzqOk('Signalement classé', 'Signalement classé sans suite', nm, 'info'); }
    const t = K().role === 'admin' ? 'dir' : gzrType(K().email); if (t !== 'chef' && t !== 'dir') return gzqNo('Seuls le chef d’équipe et le directeur décident d’une suspension.');
    if (d.v === 'suspok') { if (!p || x.status !== 'suspend_req') return; x.status = 'suspended'; p.status = 'suspended'; p.online = false; g.susp.unshift({ id: seq('SU'), ag: x.ag, pid: p.id, why: x.why, ts: now(), until: now() + 3 * 86400000, by: gzqMe(), status: 'active' }); notify('partner:' + p.id, 'Compte suspendu', 'Motif : ' + x.why + '. Durée : 3 jours.', 'bad', 'sms'); return gzqOk(`${esc(p.name)} suspendu 3 jours`, 'Suspension validée', p.name); }
    if (d.v === 'suspno') { x.status = 'warned'; return gzqOk('Suspension refusée : le pilote reste averti', 'Suspension refusée', nm, 'info'); }
  },
  k_qReply: d => {
    const g = gzqS(); const f = gzqF();
    if (d.v === 'add') { const t = String(f.rpt || '').trim(), txt = String(f.rpx || '').trim(); if (!t || txt.length < 10) return gzqNo('Écrivez un titre et un message.'); g.myReplies.push({ id: seq('MR'), t, txt }); f.rpt = f.rpx = ''; return gzqOk('Modèle ajouté', 'Modèle de réponse ajouté', t); }
    const r = [...GZQ_REPLIES, ...g.myReplies.map(x => [x.id, x.t, x.txt])].find(x => x[0] === d.k); if (!r) return;
    try { if (navigator.clipboard) navigator.clipboard.writeText(r[2]).catch(() => {}); } catch (e) { /* presse-papiers indisponible */ }
    g.replyUse[d.k] = (g.replyUse[d.k] || 0) + 1; commit(); toast('control', 'Message copié : collez-le dans la réponse');
  },
  k_qTask: d => {
    if (!gzqNeed(['chef', 'dir', 'admin'], 'tâches d’équipe')) return;
    const g = gzqS(); const f = gzqF(); const mails = gzqTeamMails();
    if (d.v === 'new') { const t = String(f.tt || '').trim(); const staff = gzqStaffAg(); const who = gzqVal('tw', staff[0] && staff[0].email); if (!t || !who) return gzqNo('Écrivez la tâche et choisissez la personne.'); if (!staff.some(s => s.email === who)) return gzqNo('Cette personne ne fait pas partie de votre équipe.'); g.tasks.unshift({ id: seq('TC'), ag: gzqAg(), t, who, due: now() + (Number(gzqVal('td', '60')) || 60) * 60000, status: 'todo', by: gzqMe(), ts: now() }); f.tt = ''; return gzqOk('Tâche donnée', 'Tâche donnée', `${t} · ${who}`); }
    const x = gzqGet(gzqIn(g.tasks), d.id); if (!x || !mails.has(x.who)) return gzqNo('Tâche hors de votre équipe.');
    if (d.v === 'done') { x.status = 'done'; x.doneTs = now(); return gzqOk('Tâche terminée', 'Tâche terminée', x.t); }
    if (d.v === 'nudge') { x.nudged = now(); return gzqOk('Relance envoyée', 'Relance de tâche', x.t, 'info'); }
  },
  k_qPlan: d => {
    if (!gzqNeed(['chef', 'dir', 'admin'], 'planning d’équipe')) return;
    const ag = gzqAg(); const plan = gzqPlanOf(ag); const staff = gzqStaffAg(true);
    if (d.v === 'send') return gzqOk('Planning envoyé à l’équipe', 'Planning de la semaine envoyé', agencyName(ag));
    const who = gzqVal('plWho', staff[0] && staff[0].email); if (!who || !staff.some(s => s.email === who)) return gzqNo('Choisissez un membre de votre équipe.');
    if (!gzqDays().some(([x]) => x === d.d) || !GZQ_SLOTS.some(([s]) => s === d.s)) return;
    const key = d.d + d.s; const L = plan[key] || (plan[key] = []);
    const i = L.indexOf(who); if (i >= 0) L.splice(i, 1); else L.push(who); audit(i >= 0 ? 'Retiré du planning' : 'Ajouté au planning', `${who} · ${key}`); commit();
  },
  k_qHandover: d => {
    const g = gzqS(); const f = gzqF();
    if (d.v === 'add') { const txt = String(f.ht || '').trim(); if (txt.length < 5) return gzqNo('Écrivez ce qu’il faut transmettre.'); g.handover.unshift({ id: seq('PS'), ag: gzqAg(), by: gzqMe(), slot: gzqVal('hs', 'Matin'), ts: now(), txt, prio: gzqVal('hp', 'Normale'), read: [] }); f.ht = ''; return gzqOk('Passation publiée', 'Passation de service publiée', gzqVal('hs', 'Matin')); }
    const x = gzqGet(gzqIn(g.handover), d.id); if (!x) return; if (!x.read.includes(gzqMe())) x.read.push(gzqMe()); commit();
  },
  k_qPerf: d => { if (!gzqNeed(['chef', 'dir', 'admin'], 'félicitations d’équipe')) return; const s = gzqStaffAg().find(x => x.email === d.e); if (!s) return gzqNo('Cette personne ne fait pas partie de votre équipe.'); const g = gzqS(); g.kudos[d.e] = (g.kudos[d.e] || 0) + 1; gzqOk(`Félicitations envoyées à ${esc(s.name)}`, 'Félicitations à un membre de l’équipe', s.name); },
  k_qDisc: d => { const t = K().role === 'admin' ? 'dir' : gzrType(K().email); if (t !== 'chef' && t !== 'dir') return gzqNo('Seuls le chef d’équipe et le directeur valident une remise.'); const g = gzqS(); const x = gzqGet(gzqIn(g.discounts), d.id); if (!x || x.status !== 'pending') return; x.status = d.v === 'ok' ? 'approved' : 'refused'; x.dec = gzqMe(); gzqOk(d.v === 'ok' ? 'Remise acceptée' : 'Remise refusée', d.v === 'ok' ? 'Remise acceptée' : 'Remise refusée', x.what, d.v === 'ok' ? 'ok' : 'info'); },
  k_qClose: d => { const g = gzqS(); const x = (S.cashClosures || []).find(y => y.id === d.id && inScope(y.agency)); if (!x) return; g.closeSeen[x.id] = now(); gzqOk('Écart noté comme vu et expliqué', 'Écart de caisse vu', x.id); },
  k_qGoal: d => {
    if (!gzqNeed(['dir'], 'objectifs d’agence')) return;
    const g = gzqS(); const ag = gzqAg(); const G = g.goals[ag] || (g.goals[ag] = {});
    if (d.v === 'share') return gzqOk('Objectifs partagés avec l’équipe', 'Objectifs du mois partagés', agencyName(ag));
    const def = GZQ_GOALS.find(x => x[0] === d.k); if (!def) return; const cur = G[d.k] || def[2]; const step = Math.max(1, Math.round(def[2] / 10));
    G[d.k] = Math.max(step, cur + (d.v === 'up' ? step : -step)); gzqOk('Objectif mis à jour', 'Objectif modifié : ' + def[1], String(G[d.k]));
  },
  k_qReport: d => {
    if (!gzqNeed(['dir'], 'rapport d’agence')) return;
    const g = gzqS(); const x = gzqGet(gzqIn(g.reports), d.id); if (!x) return;
    if (d.v === 'prep') { const c = typeof cashDay === 'function' ? cashDay(gzqAg()) : { cashIn: 0, mm: 0, out: 0 }; x.lines = [['Encaissé', fcfa(c.cashIn + c.mm)], ['Remboursé', fcfa(c.out)], ['Accidents ouverts', String(gzqIn(g.crashes).filter(y => y.status === 'open').length)], ['Pilotes actifs', String(gzqPilots().filter(p => p.status === 'active').length)]]; x.status = 'ready'; x.ts = now(); x.by = gzqMe(); return gzqOk('Rapport prêt : relisez-le puis envoyez', 'Rapport préparé', x.kind); }
    if (d.v === 'send') { x.status = 'sent'; x.ts = now(); x.by = gzqMe(); return gzqOk('Rapport envoyé à l’administration', 'Rapport envoyé', x.kind); }
  },
});

/* Bloc 12 : pointage des heures de l'équipe. L'agence le gère et valide le mois ; l'Admin ne voit que le résumé. */
gzqPage('a_clock', 'clock', 'Pointage', () => {
  const staff = gzqStaffAg(true); const sel = K().clockSel; const ok = gzbClockOk(K().agency);
  const today = c => { const d = c.days.find(x => x.today); return !d ? 'Repos' : d.none ? '<span class="chip warn">Pas encore pointé</span>' : `Arrivé à ${gzbHm(d.inn)}${d.late ? ` <span class="chip warn">${d.late} min de retard</span>` : ''}${d.out != null ? ' · parti à ' + gzbHm(d.out) : ''}`; };
  const rows = staff.map(x => { const C = gzbClock(x); const open = sel === x.email; return `<tr><td><button class="gzb-who" data-a="k_clockSel" data-e="${esc(x.email)}" aria-expanded="${open}"><b>${esc(x.name)}</b><small>${esc(x.post || '')}</small></button></td><td>${today(C)}</td><td class="r num">${gzbHours(C.min)}</td><td class="r num">${C.worked}</td><td class="r num">${C.late}</td><td class="r num">${C.absent}</td></tr>${open ? `<tr class="gzb-det"><td colspan="6"><div class="gzb-days">${C.days.map(d => `<span class="${d.off ? 'off' : d.absent ? 'abs' : d.late ? 'late' : d.none ? 'none' : ''}"><b>${esc(d.l)}</b>${d.off ? 'Repos' : d.absent ? 'Absent' : d.none ? 'À pointer' : '<i>' + gzbHm(d.inn) + '</i><i>' + (d.out != null ? gzbHm(d.out) : 'en poste') + '</i>'}</span>`).join('')}</div></td></tr>` : ''}`; }).join('');
  return head('Pointage', `${gzqTeamSub()} · ${trMonthName()} · horaire prévu de 8 h à 17 h, du lundi au samedi`) +
    panel('', `<div class="tbl-wrap"><table class="tbl gzb-tbl"><thead><tr><th>Membre</th><th>Aujourd’hui</th><th class="r">Heures du mois</th><th class="r">Jours</th><th class="r">Retards</th><th class="r">Absences</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="gzq-acts gzq-foot">${ok ? `<span class="chip ok">Heures du mois validées le ${dmy(ok.ts)} par ${esc(ok.by)}</span>` : gzqB('Valider les heures du mois', 'k_clockOk', {}, 'primary', 'check')}</div>
      <p class="tiny gzb-lead">L’arrivée du jour vient de la prise de poste de chaque agent. Les jours passés sont simulés pour la maquette. Une fois validées, les heures servent à la prime d’assiduité.</p>`, { flush: true });
});
/* chacun voit ses propres heures du mois sur « Début et fin de poste » */
{
  const sh0 = PAGES.a_shift;
  PAGES.a_shift = function () {
    const h = sh0.apply(this, arguments); const x = gzrStaff(K().email); if (!x) return h; const C = gzbClock(x);
    const box = panel('Mes heures de ' + trMonthName(), `<div class="gzb-mine"><div><span>Heures</span><b class="num">${gzbHours(C.min)}</b></div><div><span>Jours travaillés</span><b class="num">${C.worked}</b></div><div><span>Retards</span><b class="num">${C.late}</b></div><div><span>Absences</span><b class="num">${C.absent}</b></div></div><p class="tiny gzb-lead">Votre responsable valide les heures en fin de mois. Jours passés simulés pour la maquette.</p>`);
    const i = h.lastIndexOf('</div>'); return i > 0 ? h.slice(0, i) + box + h.slice(i) : h + box;
  };
  PAGES.a_shift.gzpSec = sh0.gzpSec;
}
