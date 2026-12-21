'use strict';
/* GOZEN · Garde central des actions (chargé en dernier, juste avant main.js).
   Chaque action de la console GOZEN Control (k_*, g_*, gzs_*, gzr_*, rl_*, sh_*, ld_*) est revérifiée AVANT de s'exécuter :
   session, espace (agence ou administration), page requise (canAccess), type de compte, niveau, et périmètre de l'objet visé
   (même agence, personne gérée). Une action de la console absente de la table est refusée (mode strict).
   Les applications Client et Pilote sont aussi gardées : chacun n'agit que sur ses propres commandes, missions et locations.
   Tout refus : message « Action non autorisée pour votre poste », ligne de journal, alerte au-delà de 3 refus en 5 minutes,
   et aucune modification des données. C'est une maquette : le vrai contrôle se fait côté serveur (docs/backend/api.md, § 16).
   Maquette · données simulées. */

/* ---------- 1. qui agit ? (toujours relu dans S.staff, jamais dans les champs modifiables de la session) ---------- */
const GZG2_LVL = { admin: 4, dir: 3, chef: 2, cash: 1, onboard: 1, ops: 1, support: 1 };
function gzg2Actor() {
  const k = S && S.ui && S.ui.control; if (!k || !k.authed || k.locked) return null;
  const acc = typeof ACCOUNTS === 'object' ? ACCOUNTS[k.email] : null;
  if (k.role === 'admin') {
    if (!acc || acc.role !== 'admin') return null;
    const acting = !!k.asAgency;
    if (acting && !byId(S.agencies, k.asAgency)) return null;
    return { sp: 'admin', email: k.email, type: acting ? 'dir' : 'admin', lvl: 4, agency: acting ? k.asAgency : null, acting, name: acc.name };
  }
  if (k.role !== 'agent') return null;
  const st = (S.staff || []).find(x => x.email === k.email);
  if (!st || !st.active || st.locked) return null;
  if (k.agency !== st.agency) return null; /* session incohérente : agence changée à la main */
  if (byId(S.agencies, st.agency)?.closed) return null;
  const type = typeof gzrType === 'function' ? gzrType(st.email) : 'cash';
  const lvl = typeof gzsLevel === 'function' ? gzsLevel(st.email) || GZG2_LVL[type] || 1 : GZG2_LVL[type] || 1;
  return { sp: 'agent', email: st.email, type, lvl, agency: st.agency, acting: false, name: st.name };
}
/* l'acteur peut-il gérer cette personne du personnel ? */
function gzg2Manage(a, em) {
  if (!a || !em || a.email === em) return false;
  const st = (S.staff || []).find(x => x.email === em); if (!st) return false;
  if (a.acting && st.agency !== a.agency) return false;
  if (typeof gzsCanManage === 'function') return gzsCanManage(a.email, em);
  if (a.sp === 'admin') return true;
  const lt = GZG2_LVL[typeof gzrType === 'function' ? gzrType(em) : 'cash'] || 1;
  if (st.agency !== a.agency || a.lvl < 2 || lt >= a.lvl) return false;
  return a.lvl === 3 || (st.chef === a.email && lt === 1);
}

/* ---------- 2. périmètre des objets visés ---------- */
const gzg2In = ag => !!ag && inScope(ag);
const gzg2Zone = () => byId(S.agencies, typeof myAgency === 'function' ? myAgency() : K().agency)?.zone;
function gzg2Mission(id, a) {
  const m = byId(S.missions, id); if (!m) return 'mission inconnue';
  if (a.sp === 'admin' && !a.acting) return null;
  const p = m.partnerId && byId(S.partners, m.partnerId);
  return (p ? gzg2In(p.agency) : m.from === gzg2Zone()) ? null : 'mission hors agence';
}
const gzg2Partner = id => { const p = byId(S.partners, id); return p && gzg2In(p.agency) ? null : 'pilote hors agence'; };
function gzg2Person(t, id, a) {
  if (!id) return null;
  if (t === 'client') return byId(S.clients, id) ? null : 'client inconnu';
  if (t === 'partner' || t === 'dossier') return gzg2Partner(id);
  return 'type de fiche inconnu';
}
const gzg2Rec = (arr, id, f = 'agency') => { if (!id) return null; const x = byId(arr || [], id); return x && gzg2In(x[f]) ? null : 'objet hors agence'; };
/* registres des postes (gz-posts.js) : tout porte le champ .ag */
function gzg2Gzq(id) {
  if (!id || !S.gzq) return null;
  for (const v of Object.values(S.gzq)) if (Array.isArray(v)) { const x = v.find(y => y && y.id === id); if (x) return x.ag && !gzg2In(x.ag) ? 'objet hors agence' : null; }
  return null;
}
function gzg2Receipt(kind, id, a) {
  if (a.sp === 'admin' && !a.acting) return null;
  if (kind === 'close') return gzg2Rec(S.cashClosures, id);
  if (kind === 'cash') return gzg2Rec(S.cashOps, id);
  if (kind === 'parcel') return gzg2Rec(S.parcels, id);
  if (kind === 'visit') return gzg2Rec(S.visits, id);
  if (kind === 'tx') { const t = byId(S.tx, id); if (!t) return 'reçu inconnu'; if (t.agency) return gzg2In(t.agency) ? null : 'reçu hors agence'; const p = t.partnerId && byId(S.partners, t.partnerId); return !p || gzg2In(p.agency) ? null : 'reçu hors agence'; }
  return 'reçu inconnu';
}
function gzg2Open(d, a) {
  const t = d.t, id = d.id; if (!id) return null;
  if (t === 'dispute') return gzg2Rec(S.disputes, id);
  if (t === 'partner' || t === 'dossier') return gzg2Partner(id);
  if (t === 'client') return byId(S.clients, id) ? null : 'client inconnu';
  if (t === 'mission') return gzg2Mission(id, a);
  if (t === 'ticket') { const x = byId(S.tickets, id); return x && ticketInScope(x) ? null : 'réclamation hors agence'; }
  if (t === 'moto') return gzg2Rec(S.motos, id);
  if (t === 'visit') return gzg2Rec(S.visits, id);
  return null; /* autres volets d'affichage : contenus propres à l'acteur */
}
const gzg2StaffE = em => a => em(a) ? (gzg2Manage(a, em(a)) ? null : 'personne hors de votre responsabilité') : null;

/* ---------- 3. la table de politique ----------
   sp   : 'nav' navigation pure (toujours permise) · 'pub' connexion (permise hors session)
          'agent' espace agence (agent ou Admin qui agit dans une agence) · 'admin' administration · 'both' les deux
   p    : pages requises : permise si canAccess d'au moins une de ces pages est vrai
   t    : types autorisés (dir, chef, cash, onboard, ops, support ; 'admin' = administration centrale)
   min  : niveau minimum (1 membre, 2 chef, 3 directeur, 4 Admin)
   tg   : (d, acteur) → raison du refus si l'objet visé est hors périmètre, sinon null */
const GZG2_AG = 'agent', GZG2_AD = 'admin', GZG2_BO = 'both', GZG2_NAV = { sp: 'nav' }, GZG2_PUB = { sp: 'pub' };
const GZG2_P_FICHE = ['a_fiche', 'd_fiche', 'd_approvals'], GZG2_P_DOSS = ['a_desk', 'a_dossiers', 'a_home', 'a_onboard', 'd_users'];
const GZG2_P_DISP = ['a_desk', 'a_disputes', 'a_home', 'd_disputes', 'd_home'], GZG2_P_DESK = ['a_desk', 'a_flow'], GZG2_P_POSTS = ['a_posts', 'd_people'];
const gzg2TgPartner = k => d => d[k] ? gzg2Partner(d[k]) : null;
const gzg2TgGzq = d => gzg2Gzq(d.id);
const gzg2TgVisit = d => gzg2Rec(S.visits, d.id);
const gzg2TgFiche = (d, a) => { const f = K().fiche; return f ? gzg2Person(f.t, f.id, a) : null; };
const gzg2GzqMeName = a => a.name;
/* H2 : remboursements, avec séparation des tâches (proposer ≠ valider ≠ verser) */
function gzg2Refund(d, a) {
  const T = a.type;
  if (d.v === 'propose') return T === 'support' ? null : 'proposition réservée au support client';
  const x = S.gzq && (S.gzq.refunds || []).find(y => y.id === d.id); if (!x) return null;
  if (x.ag && !gzg2In(x.ag)) return 'remboursement hors agence';
  const me = gzg2GzqMeName(a);
  if (d.v === 'approve' || d.v === 'refuse') {
    if (T !== 'chef' && T !== 'dir') return 'validation réservée au chef d’équipe et au directeur';
    if (d.v === 'approve' && T === 'chef' && x.amount > 5000) return 'au-delà de 5 000 FCFA, seul le directeur valide';
    if (x.by === me) return 'le valideur doit être différent du proposeur';
    return null;
  }
  if (d.v === 'up') return T === 'chef' ? null : 'transmission réservée au chef d’équipe';
  if (d.v === 'pay' || d.v === 'paymm') {
    if (T !== 'cash') return 'versement réservé au guichet';
    if (x.by === me || x.ok === me) return 'le payeur doit être différent du proposeur et du valideur';
    return null;
  }
  return 'opération inconnue';
}
function gzg2TaskT(d, a) {
  const f = K().gzqF || {};
  if (d.v === 'new') { const who = f.tw || (typeof gzqStaffAg === 'function' ? gzqStaffAg()[0]?.email : ''); return who && !gzg2Manage(a, who) ? 'personne hors de votre équipe' : null; }
  const x = S.gzq && (S.gzq.tasks || []).find(y => y.id === d.id); if (!x) return null;
  if (x.ag && !gzg2In(x.ag)) return 'tâche hors agence';
  if (d.v === 'done' && x.who === a.email) return null;
  return gzg2Manage(a, x.who) ? null : 'tâche hors de votre équipe';
}
function gzg2PlanT(d, a) {
  if (d.v === 'send') return null;
  const who = (K().gzqF || {}).plWho || (typeof gzqStaffAg === 'function' ? gzqStaffAg(true)[0]?.email : '');
  return !who || who === a.email || gzg2Manage(a, who) ? null : 'personne hors de votre équipe';
}

const GZG2_POLICY = {
  /* navigation, affichage, filtres, feuilles : sans condition sensible */
  ...Object.fromEntries(['k_page', 'k_nav', 'k_navFold', 'k_bell', 'k_theme', 'k_close', 'k_f', 'k_tkf', 'k_dst', 'k_utab', 'k_agTab', 'k_deskTab', 'k_gTab', 'k_gGo',
    'k_print', 'k_toast', 'k_zoom', 'k_mxBack', 'k_mxChip', 'k_mxFit', 'k_mxFollow', 'k_mxFs', 'k_mxFsTog', 'k_perOpen', 'k_perPick', 'k_perApply', 'k_repPer',
    'k_finPer', 'k_clockSel', 'k_finOff', 'k_finCsv', 'k_qSet', 'k_qChk', 'k_qPhoto', 'k_lock', 'k_unlock', 'k_logout', 'k_space', 'k_fs', 'k_auF', 'k_keys', 'k_vKind', 'k_vPrio', 'k_pack', 'k_obNew',
    'k_qrOpen', 'k_qrDemo', 'k_tBack', 'k_tNext', 'g_issue', 'g_zPack', 'g_zMethod', 'g_zStep', 'g_zNew', 'gzr_acct', 'gzs_form', 'gzs_fset', 'gzs_onceClose',
    'gzs_copy', 'gzs_leave', 'gzs_view', 'gzs_lay', 'gzs_fold', 'gzs_zoom', 'gzs_sort', 'gzs_agCancel', 'rl_type', 'k_festPrev'].map(n => [n, GZG2_NAV])),
  /* connexion : hors session uniquement (ou écran verrouillé) */
  ...Object.fromEntries(['k_login1', 'k_login2', 'k_login3', 'k_lspace', 'k_lView', 'k_lShow', 'k_lCh', 'k_lResend', 'k_lForgot', 'k_lDevCheck', 'k_lDevOk',
    'k_lDevNext', 'k_lBack', 'k_lCancel', 'k_lFac', 'k_lKey', 'k_lShAg', 'k_lShPost', 'k_lShift', 'k_lAdmOpen', 'k_fill'].map(n => [n, GZG2_PUB])),

  /* ----- dossiers pilotes ----- */
  k_activate: { sp: GZG2_BO, p: GZG2_P_DOSS, t: ['admin', 'dir', 'chef', 'onboard'], tg: gzg2TgPartner('id') },
  k_doc: { sp: GZG2_BO, p: GZG2_P_DOSS, t: ['admin', 'dir', 'chef', 'onboard'], tg: gzg2TgPartner('id') },
  k_correction: { sp: GZG2_BO, p: GZG2_P_DOSS, t: ['admin', 'dir', 'chef', 'onboard'], tg: gzg2TgPartner('id') },
  k_rejectAll: { sp: GZG2_BO, p: GZG2_P_DOSS, t: ['admin', 'dir', 'chef', 'onboard'], tg: gzg2TgPartner('id') },
  k_obStart: { sp: GZG2_AG, p: ['a_onboard'] },
  k_obScan: { sp: GZG2_AG, p: ['a_onboard'], tg: () => K().obId ? gzg2Partner(K().obId) : null },
  k_appt: { sp: GZG2_AG, p: ['a_onboard'], tg: () => K().apptP ? gzg2Partner(K().apptP) : null },
  k_apptDone: { sp: GZG2_AG, p: ['a_onboard', 'a_home'], tg: d => gzg2Rec(S.appts, d.id) },
  k_apptNo: { sp: GZG2_AG, p: ['a_onboard', 'a_home'], tg: d => gzg2Rec(S.appts, d.id) },
  /* ----- terrain, missions, motos ----- */
  k_assign: { sp: GZG2_BO, p: ['a_ops', 'a_home', 'd_missions', 'd_fleet'], tg: (d, a) => gzg2Mission(d.id, a) || (getPath(S, 'ui.control.assign.' + d.id) ? gzg2Partner(getPath(S, 'ui.control.assign.' + d.id)) : null) },
  k_reassign: { sp: GZG2_AD, p: ['d_missions', 'd_home', 'd_fleet'] },
  k_cancelM: { sp: GZG2_AD, p: ['d_missions', 'd_home', 'd_fleet'] },
  k_moto: { sp: GZG2_AG, p: ['a_motos'], tg: d => gzg2Rec(S.motos, d.id) },
  k_rentOk: { sp: GZG2_AG, p: ['a_motos'], tg: d => { const r = byId(S.rentals, d.id); return r ? gzg2Partner(r.partnerId) : 'location inconnue'; } },
  k_fleetSel: { sp: GZG2_BO, p: ['a_home', 'a_hot', 'a_map', 'a_ops', 'd_fleet', 'd_home'], tg: (d, a) => !d.id ? null : byId(S.missions, d.id) ? gzg2Mission(d.id, a) : gzg2Partner(d.id) },
  k_msel: { sp: GZG2_BO, p: [], tg: (d, a) => d.id ? gzg2Mission(d.id, a) : null },
  k_mxSel: { sp: GZG2_BO, p: ['a_map', 'd_fleet'], tg: (d, a) => !d.id ? null : d.t === 'mission' ? gzg2Mission(d.id, a) : d.t === 'partner' ? gzg2Partner(d.id) : d.t === 'agency' ? (a.sp === 'admin' && !a.acting ? null : gzg2In(d.id) ? null : 'agence hors périmètre') : null },
  k_mxCall: { sp: GZG2_BO, p: ['a_map', 'd_fleet'] },
  k_mxMsg: { sp: GZG2_BO, p: ['a_map', 'd_fleet'] },
  k_net: { sp: GZG2_AD, p: ['d_fleet'] },
  /* ----- caisse et Zen ----- */
  k_cashClose: { sp: GZG2_AG, p: ['a_cash'], t: ['cash', 'chef', 'dir'] },
  k_cashReq: { sp: GZG2_AG, p: ['a_zen'], tg: d => gzg2Rec(S.rechargeReq, d.id) },
  k_sel: { sp: GZG2_AG, p: ['a_zen', 'a_desk'], tg: gzg2TgPartner('id') },
  k_sell: { sp: GZG2_AG, p: ['a_zen'], tg: () => K().sel ? gzg2Partner(K().sel) : null },
  g_zPick: { sp: GZG2_AG, p: ['a_zen'], tg: gzg2TgPartner('id') },
  g_zSell: { sp: GZG2_AG, p: ['a_zen'], tg: () => K().zw && K().zw.pid ? gzg2Partner(K().zw.pid) : null },
  k_qrCheck: { sp: GZG2_AG, p: ['a_cash', 'a_desk', 'a_zen'] },
  k_receipt: { sp: GZG2_BO, p: [], tg: (d, a) => gzg2Receipt(d.k, d.id, a) },
  k_awWithdraw: { sp: GZG2_AG, p: ['a_wallet'] },
  /* ----- litiges et réclamations ----- */
  k_dMsg: { sp: GZG2_BO, p: GZG2_P_DISP, tg: d => gzg2Rec(S.disputes, d.id) },
  k_dReview: { sp: GZG2_BO, p: GZG2_P_DISP, tg: d => gzg2Rec(S.disputes, d.id) },
  k_escalate: { sp: GZG2_AG, p: GZG2_P_DISP, tg: d => gzg2Rec(S.disputes, d.id) },
  k_dReopen: { sp: GZG2_AD, p: ['d_disputes', 'd_home'] },
  k_dDecide: { sp: GZG2_AD, p: ['d_disputes', 'd_home'] },
  k_ticket: { sp: GZG2_BO, p: ['a_tickets', 'd_tickets'], tg: d => { const x = byId(S.tickets, d.id); return x && ticketInScope(x) ? null : 'réclamation hors agence'; } },
  /* ----- accueil, guichet, colis ----- */
  k_deskSel: { sp: GZG2_AG, p: GZG2_P_DESK },
  k_deskOrder: { sp: GZG2_AG, p: GZG2_P_DESK },
  k_deskReset: { sp: GZG2_AG, p: GZG2_P_DESK },
  k_parcel: { sp: GZG2_AG, p: GZG2_P_DESK },
  k_parcelSend: { sp: GZG2_AG, p: GZG2_P_DESK, tg: d => gzg2Rec(S.parcels, d.id) },
  k_vCheckIn: { sp: GZG2_AG, p: GZG2_P_DESK },
  k_vPick: { sp: GZG2_AG, p: GZG2_P_DESK, tg: d => d.id && (K().vd || {}).kind === 'partner' ? gzg2Partner(d.id) : null },
  k_vTake: { sp: GZG2_AG, p: GZG2_P_DESK, tg: gzg2TgVisit }, k_vOpen: { sp: GZG2_AG, p: GZG2_P_DESK, tg: gzg2TgVisit }, k_vEscalate: { sp: GZG2_AG, p: GZG2_P_DESK, tg: gzg2TgVisit },
  k_vClose: { sp: GZG2_AG, p: GZG2_P_DESK, tg: gzg2TgVisit }, k_vReceipt: { sp: GZG2_AG, p: GZG2_P_DESK, tg: gzg2TgVisit }, k_vFiche: { sp: GZG2_AG, p: GZG2_P_DESK, tg: gzg2TgVisit },
  g_next: { sp: GZG2_AG, p: GZG2_P_DESK }, g_take: { sp: GZG2_AG, p: GZG2_P_DESK, tg: gzg2TgVisit }, g_kiosk: { sp: GZG2_AG, p: GZG2_P_DESK }, g_start: { sp: GZG2_AG, p: GZG2_P_DESK },
  g_absent: { sp: GZG2_AG, p: GZG2_P_DESK }, g_tool: { sp: GZG2_AG, p: GZG2_P_DESK }, g_toClose: { sp: GZG2_AG, p: GZG2_P_DESK }, g_back: { sp: GZG2_AG, p: GZG2_P_DESK }, g_close: { sp: GZG2_AG, p: GZG2_P_DESK },
  /* ----- fiches et outils ----- */
  k_open: { sp: GZG2_BO, p: [], tg: gzg2Open },
  k_gopen: { sp: GZG2_BO, p: [], tg: gzg2Open },
  k_fOpen: { sp: GZG2_BO, p: [], tg: (d, a) => gzg2Person(d.t, d.id, a) },
  k_fSel: { sp: GZG2_BO, p: GZG2_P_FICHE, tg: (d, a) => gzg2Person(d.t, d.id, a) },
  k_fNote: { sp: GZG2_BO, p: GZG2_P_FICHE, tg: gzg2TgFiche },
  k_fCall: { sp: GZG2_BO, p: GZG2_P_FICHE, tg: gzg2TgFiche },
  k_tOpen: { sp: GZG2_BO, p: GZG2_P_FICHE, tg: gzg2TgFiche },
  k_tDo: { sp: GZG2_BO, p: GZG2_P_FICHE, tg: (d, a) => { const tl = K().tl; return tl ? gzg2Person(tl.pt, tl.pid, a) : null; } },
  /* ----- administration centrale ----- */
  k_apDo: { sp: GZG2_AD, p: ['d_approvals'] }, k_agOp: { sp: GZG2_AD, p: ['d_agents'] }, k_auCsv: { sp: GZG2_AD, p: ['d_audit'] },
  k_postOpen: { sp: GZG2_AD, p: ['d_agencies'] }, k_postSave: { sp: GZG2_AD, p: ['d_agencies'] }, k_postToggle: { sp: GZG2_AD, p: ['d_agencies'] }, k_postAssign: { sp: GZG2_AD, p: ['d_agencies'] },
  k_newAgency: { sp: GZG2_AD, p: ['d_agencies'] },
  k_staffProfile: { sp: GZG2_AD, p: ['d_staff'] }, k_staffAgency: { sp: GZG2_AD, p: ['d_staff'] }, k_staffToggle: { sp: GZG2_AD, p: ['d_staff'] },
  k_suspend: { sp: GZG2_AD, p: ['d_fleet', 'd_users'] }, k_payout: { sp: GZG2_AD, p: ['d_finance'] }, k_revoke: { sp: GZG2_AD, p: ['d_security'] },
  k_exportFinance: { sp: GZG2_AD, p: ['d_finance'] }, k_exportReport: { sp: GZG2_AD, p: ['d_analytics'] },
  k_savePricing: { sp: GZG2_AD, p: ['d_pricing'] }, k_prReset: { sp: GZG2_AD, p: ['d_pricing'] }, k_promo: { sp: GZG2_AD, p: ['d_pricing'] }, k_zone: { sp: GZG2_AD, p: ['d_pricing'] },
  k_nightForce: { sp: GZG2_AD, p: ['d_pricing'] }, k_nightOn: { sp: GZG2_AD, p: ['d_pricing'] }, k_nightRisk: { sp: GZG2_AD, p: ['d_pricing'] }, k_nightSave: { sp: GZG2_AD, p: ['d_pricing'] },
  k_adApprove: { sp: GZG2_AD, p: ['d_ads'] }, k_adPause: { sp: GZG2_AD, p: ['d_ads'] }, k_adReject: { sp: GZG2_AD, p: ['d_ads'] },
  k_admMsgOpen: { sp: GZG2_AD, p: ['d_notifs', 'd_home'] }, k_admMsgSend: { sp: GZG2_AD, p: ['d_notifs', 'd_home'] }, k_admNudge: { sp: GZG2_AD, p: ['d_home'] },
  k_admPo: { sp: GZG2_AD, p: ['d_finance'] }, k_admTx: { sp: GZG2_AD, p: ['d_finance'] }, k_ecoReset: { sp: GZG2_AD, p: ['d_finance'] }, k_ecoSave: { sp: GZG2_AD, p: ['d_finance'] },
  k_autoRun: { sp: GZG2_AD, p: ['d_auto'] }, k_autoSave: { sp: GZG2_AD, p: ['d_auto'] }, k_autoTog: { sp: GZG2_AD, p: ['d_auto'] },
  k_boardSave: { sp: GZG2_AD, p: ['d_board'] }, k_boardTop: { sp: GZG2_AD, p: ['d_board'] },
  k_festApply: { sp: GZG2_AD, p: ['d_fest'] }, k_festAsk: { sp: GZG2_AD, p: ['d_fest'] }, k_festForce: { sp: GZG2_AD, p: ['d_fest'] }, k_festLvl: { sp: GZG2_AD, p: ['d_fest'] },
  k_festMode: { sp: GZG2_AD, p: ['d_fest'] }, k_festReset: { sp: GZG2_AD, p: ['d_fest'] },
  k_trPay: { sp: GZG2_AD, p: ['d_treasury'] }, k_trPayAll: { sp: GZG2_AD, p: ['d_treasury'] }, k_trSign: { sp: GZG2_AD, p: ['d_treasury'] }, k_trWithdraw: { sp: GZG2_AD, p: ['d_treasury'] }, k_payMode: { sp: GZG2_AD, p: ['d_treasury'] },
  ld_run: { sp: GZG2_AD, p: ['d_load'] }, ld_size: { sp: GZG2_AD, p: ['d_load'] },
  sh_check: { sp: GZG2_AD, p: ['d_shield'] }, sh_decide: { sp: GZG2_AD, p: ['d_shield'] }, sh_live: { sp: GZG2_AD, p: ['d_shield'] }, sh_n: { sp: GZG2_AD, p: ['d_shield'] }, sh_sim: { sp: GZG2_AD, p: ['d_shield'] },
  /* ----- droits : le responsable ne touche qu'aux personnes qu'il gère ----- */
  rl_sel: { sp: GZG2_BO, p: ['a_team', 'd_rights'], min: 2, tg: (d, a) => (K().rl || {}).t === 'agent' && d.id && a.sp === 'agent' && !gzg2Manage(a, d.id) ? 'personne hors de votre responsabilité' : null },
  rl_tog: { sp: GZG2_BO, p: ['a_team', 'd_rights'], min: 2, tg: (d, a) => d.t === 'agent' && (a.sp === 'agent' || a.acting) && !gzg2Manage(a, d.id) ? 'personne hors de votre responsabilité' : d.t !== 'agent' && a.sp === 'agent' && d.t === 'partner' ? gzg2Partner(d.id) : null },
  /* ----- postes et comptes (gz-staffctl.js) ----- */
  gzs_act: { sp: GZG2_AD, p: ['d_agencies', 'd_people'], tg: (d, a) => a.acting ? 'déjà dans une agence' : byId(S.agencies, d.ag) ? null : 'agence inconnue' },
  gzs_agEdit: { sp: GZG2_AD, p: ['d_agencies'] }, gzs_agSave: { sp: GZG2_AD, p: ['d_agencies'] }, gzs_agClose: { sp: GZG2_AD, p: ['d_agencies'] },
  gzs_create: { sp: GZG2_BO, p: GZG2_P_POSTS, min: 2 },
  gzs_sel: { sp: GZG2_BO, p: GZG2_P_POSTS, min: 2, tg: gzg2StaffE(() => null) },
  gzs_orgAdd: { sp: GZG2_BO, p: GZG2_P_POSTS, min: 2, tg: (d, a) => (d.agency && a.agency && d.agency !== a.agency) ? 'agence hors périmètre' : d.chef && d.chef !== a.email && !gzg2Manage(a, d.chef) ? 'personne hors de votre responsabilité' : null },
  gzs_reqOk: { sp: GZG2_BO, p: [...GZG2_P_POSTS, 'a_team', 'a_home'], min: 2, tg: (d, a) => { const r = (S.gzsReq || []).find(x => x.id === d.id); if (!r) return null; const em = r.email || r.who || r.by; return em && !gzg2Manage(a, em) ? 'demande hors de votre responsabilité' : null; } },
  gzs_self: { sp: GZG2_AG, p: [] }, gzs_pwSet: { sp: GZG2_AG, p: [] }, gzs_req: { sp: GZG2_AG, p: [] },
  /* ----- postes d'agence (gz-posts.js) ----- */
  k_qShift: { sp: GZG2_AG, p: ['a_shift'] },
  k_qClient: { sp: GZG2_AG, p: ['a_newclient'] },
  k_qPickup: { sp: GZG2_AG, p: ['a_parcels'], tg: gzg2TgGzq },
  k_qLost: { sp: GZG2_AG, p: ['a_lost'], tg: gzg2TgGzq },
  k_qRefund: { sp: GZG2_AG, p: ['a_refunds', 'a_offers', 'a_approve'], t: ['support', 'chef', 'dir', 'cash'], tg: gzg2Refund },
  k_qReprint: { sp: GZG2_AG, p: ['a_receipts'] },
  k_qQuiz: { sp: GZG2_AG, p: ['a_training'], tg: gzg2TgPartner('p') },
  k_qKit: { sp: GZG2_AG, p: ['a_kit'], tg: gzg2TgPartner('p') },
  k_qVcheck: { sp: GZG2_AG, p: ['a_vcheck'], tg: gzg2TgPartner('p') },
  k_qExpiry: { sp: GZG2_AG, p: ['a_expiry'], tg: gzg2TgPartner('p') },
  k_qSuspend: { sp: GZG2_AG, p: ['a_suspend'], t: ['onboard', 'chef', 'dir'], tg: gzg2TgPartner('p') },
  k_qHot: { sp: GZG2_AG, p: ['a_hot'] },
  k_qRepair: { sp: GZG2_AG, p: ['a_repairs'], tg: d => gzg2TgGzq(d) || (d.m ? gzg2Rec(S.motos, d.m) : null) },
  k_qCrash: { sp: GZG2_AG, p: ['a_crash'], tg: gzg2TgGzq },
  k_qInspect: { sp: GZG2_AG, p: ['a_inspect'], tg: gzg2TgPartner('p') },
  k_qIdle: { sp: GZG2_AG, p: ['a_idle'], tg: gzg2TgPartner('p') },
  k_qCallback: { sp: GZG2_AG, p: ['a_callbacks'], tg: gzg2TgGzq },
  k_qReview: { sp: GZG2_AG, p: ['a_reviews'], tg: gzg2TgGzq },
  k_qFlag: { sp: GZG2_AG, p: ['a_flagged'], t: ['support', 'chef', 'dir'], tg: gzg2TgGzq },
  k_qReply: { sp: GZG2_AG, p: ['a_replies'] },
  k_qTask: { sp: GZG2_AG, p: ['a_teamtasks'], min: 2, tg: gzg2TaskT },
  k_qPlan: { sp: GZG2_AG, p: ['a_planning'], min: 2, tg: gzg2PlanT },
  k_qHandover: { sp: GZG2_AG, p: ['a_handover'], tg: gzg2TgGzq },
  k_clockOk: { sp: GZG2_AG, p: ['a_clock'], min: 2 },
  k_qPerf: { sp: GZG2_AG, p: ['a_perf'], min: 2, tg: (d, a) => gzg2Manage(a, d.e) ? null : 'personne hors de votre équipe' },
  k_qDisc: { sp: GZG2_AG, p: ['a_approve'], t: ['chef', 'dir'], tg: gzg2TgGzq },
  k_qClose: { sp: GZG2_AG, p: ['a_approve', 'a_cash'], t: ['chef', 'dir'], tg: d => gzg2Rec(S.cashClosures, d.id) },
  k_qGoal: { sp: GZG2_AG, p: ['a_goals'], t: ['dir'] },
  k_qReport: { sp: GZG2_AG, p: ['a_reports'], t: ['dir'], tg: gzg2TgGzq },
};
/* actions de personnel ciblées par adresse (d.e) : jamais une personne qu'on ne gère pas */
for (const n of ['gzs_toggle', 'gzs_unlock', 'gzs_reset', 'gzs_slot', 'gzs_post', 'gzs_team', 'gzs_task', 'gzs_taskAdd', 'gzs_remove'])
  GZG2_POLICY[n] = { sp: GZG2_BO, p: GZG2_P_POSTS, min: 2, tg: (d, a) => gzg2Manage(a, d.e) ? null : 'personne hors de votre responsabilité' };
GZG2_POLICY.gzs_sel.tg = (d, a) => !d.e || gzg2Manage(a, d.e) ? null : 'personne hors de votre responsabilité';
GZG2_POLICY.gzs_reqNo = GZG2_POLICY.gzs_reqOk;
/* familles de la console : toute action de ces familles absente de la table est refusée */
const GZG2_CONSOLE = /^(k_|g_|gzs_|gzr_|gzq_|rl_|sh_|ld_)/;

/* ---------- 4. applications Client et Pilote : chacun ses données ---------- */
const gzg2Cid = () => S.ui.client && S.ui.client.authed !== false ? S.ui.client.current : null;
const gzg2Pid = () => { const u = S.ui.partner; return u && u.current ? u.current : null; };
const gzg2CMine = d => { const m = byId(S.missions, d.id); return !d.id || (m && m.clientId === gzg2Cid()) ? null : 'commande d’un autre client'; };
const gzg2PMine = d => { const m = byId(S.missions, d.id); return m && m.partnerId && m.partnerId === gzg2Pid() ? null : 'mission d’un autre pilote'; };
const gzg2POpenOrMine = d => { const m = byId(S.missions, d.id); if (!m) return 'mission inconnue'; return (m.status === 'open' && !m.partnerId) || m.partnerId === gzg2Pid() ? null : 'mission d’un autre pilote'; };
const GZG2_APP = {
  c_track: gzg2CMine, c_cancel: gzg2CMine, c_sendRating: gzg2CMine,
  c_sheet: d => d.id && byId(S.missions, d.id) ? gzg2CMine(d) : null,
  c_readOne: d => { const n = byId(S.notifs, d.id); return !n || n.to === 'client:' + gzg2Cid() ? null : 'notification d’un autre client'; },
  p_stage: gzg2PMine, p_skip: gzg2PMine, p_photo: gzg2PMine, p_scanQR: gzg2PMine, p_clearSig: gzg2PMine, p_finish: gzg2PMine, p_chat: gzg2PMine, p_incident: gzg2PMine,
  p_detail: gzg2POpenOrMine, p_quickAccept: gzg2POpenOrMine, p_accept: gzg2POpenOrMine, p_decline: gzg2POpenOrMine, p_undecline: gzg2POpenOrMine,
  p_sheet: d => d.id && byId(S.missions, d.id) ? gzg2POpenOrMine(d) : null,
  p_rentCancel: d => { const r = byId(S.rentals, d.id); return r && r.partnerId === gzg2Pid() ? null : 'location d’un autre pilote'; },
  p_rent: () => gzg2Pid() ? null : 'aucun pilote connecté',
};

/* ---------- 5. décision ---------- */
function gzg2Root(el) { const r = el && el.closest && el.closest('#root-client, #root-partner, #root-control'); return r ? r.id.slice(5) : null; }
function gzg2Check(name, d, el) {
  const root = gzg2Root(el);
  if (GZG2_APP[name] || /^c_/.test(name) || /^p_/.test(name)) {
    const app = name[0] === 'c' ? 'client' : 'partner';
    if (root && root !== app) return { why: 'action ' + app + ' déclenchée depuis une autre application' };
    const f = GZG2_APP[name]; const why = f && f(d); return why ? { why, app } : null;
  }
  const rule = GZG2_POLICY[name];
  if (!rule) return GZG2_CONSOLE.test(name) ? { why: 'action inconnue de la table (refus par défaut)' } : null;
  if (root && root !== 'control') return { why: 'action de la console déclenchée depuis une autre application' };
  if (rule.sp === 'nav') return null;
  const k = S.ui.control;
  if (rule.sp === 'pub') return !k.authed || k.locked ? null : { why: 'étape de connexion hors connexion en cours' };
  const a = gzg2Actor(); if (!a) return { why: 'aucune session GOZEN Control valide' };
  if (rule.sp === 'agent' && a.sp !== 'agent' && !a.acting) return { why: 'action réservée à l’espace agence', a };
  if (rule.sp === 'admin' && a.sp !== 'admin') return { why: 'action réservée à l’administration centrale', a };
  if (rule.p && rule.p.length && !rule.p.some(p => { try { return canAccess(p); } catch (e) { return false; } })) return { why: 'page requise non accessible (' + rule.p.join(', ') + ')', a };
  if (rule.t && !rule.t.includes(a.type) && !(a.sp === 'admin' && !a.acting && rule.t.includes('admin'))) return { why: 'type de compte non autorisé', a };
  if (rule.min && a.lvl < rule.min) return { why: 'niveau insuffisant', a };
  if (rule.tg) { let why; try { why = rule.tg(d, a); } catch (e) { why = 'cible illisible'; } if (why) return { why, a }; }
  return null;
}

/* ---------- 6. refus : message, journal, alerte au-delà de 3 refus en 5 minutes ---------- */
const GZG2_SEEN = {};
function gzg2Deny(name, d, r) {
  const a = r.a || gzg2Actor();
  const who = a ? { name: a.name, role: a.sp === 'admin' ? 'Administration' + (a.acting ? ' · agit dans ' + agencyName(a.agency) : '') : (typeof GZR_TYPES === 'object' && GZR_TYPES[a.type] ? GZR_TYPES[a.type].n : 'Agent') + ' · ' + agencyName(a.agency) }
    : r.app === 'client' ? { name: 'Client ' + (gzg2Cid() || 'non connecté'), role: 'Application Client' }
    : r.app === 'partner' ? { name: 'Pilote ' + (gzg2Pid() || 'non connecté'), role: 'Application Pilote' } : { name: 'Session inconnue', role: 'Hors session' };
  const target = String(d.id || d.e || d.p || d.ag || d.pid || '').slice(0, 40) || '—';
  try {
    audit(`Action refusée : ${name} · ${r.why}`, target, who);
    const key = (a && a.email) || who.name; const L = (GZG2_SEEN[key] || []).filter(t => now() - t < 300000); L.push(now()); GZG2_SEEN[key] = L;
    if (L.length > 3 && !L.alerted) { S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'bad', text: `${who.name} : ${L.length} actions refusées en 5 minutes (dernière : ${name})` }); GZG2_SEEN[key].alerted = true; }
    commit();
  } catch (e) { /* journal indisponible : le refus reste appliqué */ }
  toast(r.app || 'control', 'Action non autorisée pour votre poste', 'bad');
  return false;
}

/* ---------- 7. pose du garde sur chaque action, y compris celles redéfinies plus tard ---------- */
function gzg2Wrap(name, fn) {
  if (typeof fn !== 'function' || fn.__gzg2) return fn;
  const w = function (d, el, ev) {
    const ds = d || {}; const r = gzg2Check(name, ds, el);
    if (r) return gzg2Deny(name, ds, r);
    if (name === 'k_login1') return gzg2Login(fn, this, arguments);
    const out = fn.apply(this, arguments);
    if (/^k_l|^k_login/.test(name) && name !== 'k_lShow') gzg2PwClear(name);
    return out;
  };
  w.__gzg2 = true; w.__inner = fn; return w;
}
function gzg2Install(name) {
  const d = Object.getOwnPropertyDescriptor(A, name); if (!d || d.get) return;
  let cur = gzg2Wrap(name, d.value);
  Object.defineProperty(A, name, { configurable: true, enumerable: true, get: () => cur, set: v => { cur = gzg2Wrap(name, v); } });
}
const gzg2InstallAll = () => Object.keys(A).forEach(gzg2Install);
gzg2InstallAll();
document.addEventListener('DOMContentLoaded', gzg2InstallAll);
/* une action ajoutée après coup est gardée avant le premier clic (phase de capture, avant la délégation de core.js) */
document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-a]'); if (el && A[el.dataset.a]) gzg2Install(el.dataset.a); }, true);

/* ---------- 8. mot de passe de connexion : jamais dans S ----------
   Le champ est lié à K().lgSecret (non énumérable, jamais sauvegardé). Pendant la vérification seulement, il est
   prêté à login.pass sous forme non énumérable, puis effacé. Il est vidé à chaque sortie d'étape. */
function gzg2Login(fn, self, args) {
  const k = K(); const l = k.login || (k.login = {}); const sec = typeof lgSecret === 'function' ? lgSecret() : {};
  const typed = l.pass || sec.pass || '';
  delete l.pass; Object.defineProperty(l, 'pass', { value: typed, writable: true, enumerable: false, configurable: true });
  const step0 = l.step;
  try { return fn.apply(self, args); }
  finally {
    const L = K().login || {}; const cleared = L.pass === '';
    delete L.pass; if (l !== L) delete l.pass;
    if (cleared || L.step !== step0 || K().authed) sec.pass = '';
    save();
  }
}
function gzg2PwClear(name) {
  const k = K(); if (typeof lgSecret !== 'function') return; const l = k.login || {};
  if (name === 'k_fill') return;
  if (k.authed || (l.step || 1) !== 1 || ['k_lCancel', 'k_lspace', 'k_lView', 'k_lBack'].includes(name)) lgSecret().pass = '';
  if (Object.prototype.propertyIsEnumerable.call(l, 'pass') && l.pass) { l.pass = ''; save(); }
}

/* outil de contrôle (tests, audit) : la table et la décision, en lecture seule */
window.gzg2 = Object.freeze({ policy: GZG2_POLICY, check: (n, d) => gzg2Check(n, d || {}, null), actor: gzg2Actor });
