'use strict';
/* GOZEN Control — hiérarchie stricte des droits (les « lois » de la plateforme).
   Admin > Agent > (Pilote, Client). Niveaux parmi les admins et parmi les agents ; agence mère et filiales.
   Le contrôle passe toujours par canAccess / inScope (js/sec.js) : ce fichier les resserre, il ne les élargit jamais. */

/* ---------- administrateurs : plusieurs personnes, un niveau chacune ---------- */
const ADM_LEVELS = {
  super: { n: 'Super-administration', d: 'Direction générale : tout, y compris les habilitations et les rôles.', pages: ['*'] },
  ops: { n: 'Opérations et réseau', d: 'Missions, flotte, agences, utilisateurs, litiges et réclamations.', pages: ['d_home', 'd_fleet', 'd_missions', 'd_analytics', 'd_users', 'd_agencies', 'd_agents', 'd_approvals', 'd_fiche', 'd_guide', 'd_disputes', 'd_tickets', 'd_notifs', 'd_roles', 'd_rights'] },
  fin: { n: 'Finances', d: 'Journal financier, trésorerie, paie, tarifs et remboursements.', pages: ['d_home', 'd_analytics', 'd_finance', 'd_treasury', 'd_pricing', 'd_approvals', 'd_audit', 'd_fiche', 'd_roles', 'd_rights'] },
  tech: { n: 'Technique', d: 'Développeur : sécurité, journal d’audit, accès des agents. Aucun accès à l’argent.', pages: ['d_home', 'd_security', 'd_audit', 'd_agents', 'd_notifs', 'd_fest', 'd_analytics', 'd_roles', 'd_rights'] },
};
const ADMIN_TEAM = [
  ['k.keita@gozen.ml', 'Kadiatou Keïta', 'super'],
  ['o.sangare@gozen.ml', 'Oumar Sangaré', 'ops'],
  ['m.dembele@gozen.ml', 'Mariam Dembélé', 'fin'],
  ['b.sidibe@gozen.ml', 'Boubacar Sidibé', 'tech'],
];
ADMIN_TEAM.forEach(([e, n, lv]) => { const acc = ACCOUNTS[e] || (ACCOUNTS[e] = {}); acc.role = 'admin'; acc.agency = null; acc.name = n; acc.level = lv; if (!LG_KNOWN.includes(e)) LG_KNOWN.push(e); });
const admLevel = em => ACCOUNTS[em]?.role === 'admin' ? (ACCOUNTS[em].level || 'super') : null;
const admCan = (em, p) => { const L = ADM_LEVELS[admLevel(em)]; return !!L && (L.pages[0] === '*' || L.pages.includes(p)); };

/* ---------- agences : une agence mère, des filiales ---------- */
const AG_PARENT = { 'AG-ACI': null, 'AG-BAD': 'AG-ACI', 'AG-FAL': 'AG-ACI', 'AG-HAM': 'AG-ACI' };
const agParent = id => AG_PARENT[id] === undefined ? 'AG-ACI' : AG_PARENT[id];
const agIsMother = id => agParent(id) === null;
/* ---------- agents : trois grades, en plus du poste (profil) ---------- */
const AGT_GRADES = {
  dir: { n: 'Direction de l’agence mère', d: 'Supervise les filiales (lecture), en plus de son agence.' },
  chef: { n: 'Chef d’agence', d: 'Responsable d’une filiale : son agence seulement.' },
  agent: { n: 'Agent', d: 'Son poste, dans son agence seulement.' },
};
const AGT_GRADE_OF = { 'awa.traore@gozen.ml': 'dir', 'r.samake@gozen.ml': 'chef' };
const agtGrade = em => AGT_GRADE_OF[em] || 'agent';

/* ---------- les lois, appliquées ---------- */
(() => {
  const can1 = canAccess;
  canAccess = p => {
    const k = K();
    if (k.role === 'admin') return p.startsWith('d_') ? admCan(k.email, p) : ['super', 'ops'].includes(admLevel(k.email));
    if (p === 'a_rights') return can1('a_home');
    if (p === 'a_network') return can1('a_home') && agtGrade(k.email) === 'dir' && agIsMother(k.agency);
    return can1(p);
  };
  const ctl = ADMIN_GROUPS.find(g => g[0] === 'Contrôle'); if (ctl && !ctl[1].some(x => x[0] === 'd_roles')) { ctl[1].unshift(['d_roles', 'shield', 'Rôles et lois d’accès']); ADMIN_NAV.push(['d_roles', 'shield', 'Rôles et lois d’accès']); }
  const sc = AGENT_GROUPS.find(g => g[0] === 'Service client'); if (sc && !sc[1].some(x => x[0] === 'a_rights')) { sc[1].push(['a_rights', 'shield', 'Mes droits']); AGENT_NAV.push(['a_rights', 'shield', 'Mes droits']); }
  const gu = AGENT_GROUPS.find(g => g[0] === 'Guichet'); if (gu && !gu[1].some(x => x[0] === 'a_network')) { gu[1].push(['a_network', 'building', 'Filiales']); AGENT_NAV.push(['a_network', 'building', 'Filiales']); }
})();

/* ---------- rendu ---------- */
const rlName = p => (ADMIN_NAV.concat(AGENT_NAV).find(x => x[0] === p) || [p, '', p])[2];
const rlChips = (list, tone) => `<div class="rl-chips">${list.map(p => `<span class="chip ${tone}">${esc(rlName(p))}</span>`).join('')}</div>`;
const RL_LAWS = [
  ['lock', 'Un agent n’ouvre jamais l’administration', 'GOZEN Admin est une application interne séparée, installée sur des appareils enrôlés.'],
  ['building', 'Chaque agent reste dans son agence', 'Pilotes, caisses, dossiers et positions des autres agences lui sont refusés. Toute tentative est journalisée.'],
  ['users', 'Clients et pilotes ne gèrent rien', 'Ils font seulement leurs propres actions : commander, payer, accepter une mission, recharger leurs Zen.'],
  ['shield', 'Chaque administrateur a un niveau', 'Finances, opérations ou technique : un niveau n’ouvre que ses pages. Seule la super-administration ouvre tout.'],
  ['check', 'Action sensible = motif + journal', 'Motif obligatoire, journal d’audit, et double signature au-delà du seuil.'],
];
const rlLaws = () => `<ol class="rl-laws">${RL_LAWS.map(([i, t, d], n) => `<li><span class="rl-no num">${n + 1}</span><span class="cx-li-ic">${ic(i, 'sm')}</span><span class="grow"><b>${t}</b><span>${d}</span></span></li>`).join('')}</ol>`;
const rlPyramid = () => `<div class="rl-pyr">
  <div class="rl-tier t-adm"><span class="rl-ic">${ic('shield')}</span><b>GOZEN Admin</b><span>Gère toutes les applications. Niveaux : super-administration, opérations, finances, technique.</span></div>
  <div class="rl-tier t-agt"><span class="rl-ic">${ic('desk')}</span><b>GOZEN Agent</b><span>Gère les clients et les pilotes de son agence. Grades : direction de l’agence mère, chef d’agence, agent.</span></div>
  <div class="rl-tier2"><div class="rl-tier t-usr"><span class="rl-ic">${ic('moto')}</span><b>GOZEN Pilote</b><span>Ses missions, ses Zen, sa moto. Ne gère personne.</span></div><div class="rl-tier t-usr"><span class="rl-ic">${ic('user')}</span><b>GOZEN Client</b><span>Ses courses, ses livraisons, ses paiements. Ne gère personne.</span></div></div></div>`;
const rlTree = () => { const mom = S.agencies.filter(a => agIsMother(a.id)); const staff = S.staff || [];
  const node = a => { const ag = staff.filter(x => x.agency === a.id); const lead = ag.find(x => agtGrade(x.email) !== 'agent'); return `<div class="rl-node"><span class="cx-li-ic">${ic('building', 'sm')}</span><span class="grow"><b>${esc(a.name)}</b><span>${agIsMother(a.id) ? 'Agence mère' : 'Filiale'} · ${lead ? esc(lead.name) + ' · ' + AGT_GRADES[agtGrade(lead.email)].n : 'Responsable : ' + esc(a.manager || '—')} · ${ag.length} agent${ag.length > 1 ? 's' : ''} en démo</span></span></div>`; };
  return `<div class="rl-tree">${mom.map(m => node(m) + `<div class="rl-kids">${S.agencies.filter(a => agParent(a.id) === m.id).map(node).join('')}</div>`).join('')}</div>`; };

PAGES.d_roles = () => {
  const me = K().email; const lv = admLevel(me); const all = ADMIN_NAV.map(x => x[0]);
  return head('Rôles et lois d’accès', `Vous : ${esc(ACCOUNTS[me]?.name || '')} · ${ADM_LEVELS[lv]?.n || ''}`) +
    `<div class="cx-grid g-21"><div class="cx-col">${panel('Qui gère quoi', rlPyramid())}
    ${panel('Niveaux des administrateurs', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Niveau</th><th>Personnes</th><th>Pages ouvertes</th></tr></thead><tbody>${Object.entries(ADM_LEVELS).map(([k, L]) => `<tr${k === lv ? ' class="rl-me"' : ''}><td><b>${L.n}</b><br><span class="tiny">${L.d}</span></td><td>${ADMIN_TEAM.filter(x => x[2] === k).map(x => esc(x[1])).join('<br>')}</td><td>${L.pages[0] === '*' ? '<span class="chip ok">Toutes</span>' : `<span class="num">${L.pages.length}</span> sur ${all.length}`}</td></tr>`).join('')}</tbody></table></div>`)}
    ${panel('Grades des agents', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Grade</th><th>Périmètre</th><th>Agents</th></tr></thead><tbody>${Object.entries(AGT_GRADES).map(([k, G]) => `<tr><td><b>${G.n}</b></td><td>${G.d}</td><td>${(S.staff || []).filter(x => agtGrade(x.email) === k).map(x => esc(x.name)).join(', ') || '—'}</td></tr>`).join('')}</tbody></table></div><p class="tiny">Le poste (caisse, dossiers, accueil, terrain) limite encore les pages de chaque agent.</p>`)}</div>
    <div class="cx-col">${panel('Les lois de la plateforme', rlLaws())}${panel('Réseau d’agences', rlTree())}
    ${lv !== 'super' ? panel('Ce que votre niveau n’ouvre pas', rlChips(all.filter(p => !admCan(me, p)), 'off')) : ''}</div></div>`;
};
PAGES.a_rights = () => {
  const k = K(); const st = (S.staff || []).find(x => x.email === k.email) || {}; const g = agtGrade(k.email);
  const pages = AGENT_NAV.map(x => x[0]).filter((p, i, a) => a.indexOf(p) === i && p !== 'a_rights');
  return head('Mes droits', `${esc(st.name || '')} · ${AGT_GRADES[g].n} · ${esc(st.post || '')} · ${esc(agencyName(k.agency))}`) +
    `<div class="cx-grid g-21"><div class="cx-col">${panel('Ce que je peux ouvrir', rlChips(pages.filter(p => canAccess(p)), 'ok'))}
    ${panel('Ce qui m’est fermé', rlChips(pages.filter(p => !canAccess(p)), 'off') + `<p class="tiny">Toute l’administration GOZEN m’est fermée. Pour un besoin hors de mes droits, je transmets à mon responsable.</p>`)}
    ${panel('Qui gère quoi', rlPyramid())}</div><div class="cx-col">${panel('Les lois de la plateforme', rlLaws())}${panel('Mon agence dans le réseau', rlTree())}</div></div>`;
};
PAGES.a_network = () => {
  const k = K(); const kids = S.agencies.filter(a => agParent(a.id) === k.agency);
  const row = a => { const pend = S.partners.filter(p => p.agency === a.id && p.status === 'pending').length; const tk = (S.tickets || []).filter(t => t.status !== 'closed' && t.agency === a.id).length; const ds = (S.disputes || []).filter(d => ['open', 'review'].includes(d.status) && d.agency === a.id).length;
    return `<tr><td><b>${esc(a.name)}</b><br><span class="tiny">${esc(a.manager || '—')} · ${esc(a.hours || '')}</span></td><td class="r num">${fcfa(a.sales || 0)}</td><td class="r num">${a.activations || 0}</td><td class="r num">${pend}</td><td class="r num">${tk + ds}</td></tr>`; };
  return head('Filiales', 'Supervision en lecture seule : chaque filiale traite ses propres clients et pilotes') +
    kpis([kc('Filiales', kids.length, { ico: 'building' }), kc('Ventes de Zen (mois)', fcfa(kids.reduce((s, a) => s + (a.sales || 0), 0)), { ico: 'wallet' }), kc('Activations', kids.reduce((s, a) => s + (a.activations || 0), 0), { ico: 'idcard' })]) +
    panel('Tableau des filiales', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Filiale</th><th class="r">Ventes</th><th class="r">Activations</th><th class="r">Dossiers à vérifier</th><th class="r">Litiges et réclamations</th></tr></thead><tbody>${kids.map(row).join('')}</tbody></table></div><p class="tiny">Vous ne pouvez pas agir à la place d’une filiale : ses clients, pilotes et caisse restent dans son périmètre.</p>`);
};

/* ======================= Droits individuels : un interrupteur par droit ======================= */
/* Qui peut gérer quels droits (la hiérarchie) :
   - Super-administration : tout le monde (agents, pilotes, clients, autres administrateurs non super).
   - Opérations : agents, pilotes, clients. Finances : pilotes et clients. Technique : agents.
   - Direction de l'agence mère : les agents de son agence et des filiales. Chef d'agence : les agents de son agence.
   - Un agent n'accorde jamais un droit qu'il n'a pas lui-même, ni à lui-même, ni à un grade égal ou supérieur. */
const RL_USER_PERMS = {
  partner: [['missions', 'Recevoir et accepter des missions'], ['zen', 'Acheter des Zen'], ['payout', 'Retirer ses gains'], ['rental', 'Louer une moto GOZEN']],
  client: [['order', 'Commander courses et livraisons'], ['promo', 'Utiliser des codes promo']],
};
const RL_TYPES = { agent: 'Agents', admin: 'Administrateurs', partner: 'Pilotes', client: 'Clients' };
const RL_ADM_MANAGES = { super: ['agent', 'admin', 'partner', 'client'], ops: ['agent', 'partner', 'client'], fin: ['partner', 'client'], tech: ['agent'] };
const RL_NOGRANT = ['a_rights', 'a_team', 'a_network', 'a_flow', 'd_roles', 'd_rights', 'a_home', 'd_home'];
const GRADE_RANK = { agent: 0, chef: 1, dir: 2 };
const rlGet = (type, id, perm) => S.rights?.[type]?.[id]?.[perm];
const rlPerms = type => type === 'agent' ? AGENT_NAV.map(x => x[0]).filter((p, i, a) => a.indexOf(p) === i && !RL_NOGRANT.includes(p)).map(p => [p, rlName(p)])
  : type === 'admin' ? ADMIN_NAV.map(x => x[0]).filter((p, i, a) => a.indexOf(p) === i && !RL_NOGRANT.includes(p)).map(p => [p, rlName(p)]) : RL_USER_PERMS[type] || [];
const rlPermName = (type, perm) => (rlPerms(type).find(x => x[0] === perm) || [perm, perm])[1];
const rlSubjectName = (type, id) => type === 'agent' ? ((S.staff || []).find(x => x.email === id)?.name || id) : type === 'admin' ? (ACCOUNTS[id]?.name || id) : (byId(type === 'partner' ? S.partners : S.clients, id)?.name || id);
/* droit effectif d'une autre personne : on évalue la même loi canAccess, sous son identité, sans rien enregistrer */
function rlHas(type, id, perm) {
  if (type === 'partner' || type === 'client') return rlGet(type, id, perm) !== false;
  const k = K(), r0 = k.role, e0 = k.email, g0 = k.agency;
  const st = (S.staff || []).find(x => x.email === id);
  k.role = type === 'admin' ? 'admin' : 'agent'; k.email = id; k.agency = st?.agency || null;
  try { return canAccess(perm); } finally { k.role = r0; k.email = e0; k.agency = g0; }
}
function rlCanGrant(type, id, perm) {
  const k = K(); if (!k.authed || k.email === id) return false;
  if (perm && !rlPerms(type).some(x => x[0] === perm)) return false;
  if (k.role === 'admin') {
    const lv = admLevel(k.email); if (!(RL_ADM_MANAGES[lv] || []).includes(type)) return false;
    if (type === 'admin') return lv === 'super' && admLevel(id) !== 'super';
    return true;
  }
  if (type !== 'agent') return false;
  const g = agtGrade(k.email); if (g === 'agent') return false;
  const t = (S.staff || []).find(x => x.email === id); if (!t) return false;
  if (GRADE_RANK[agtGrade(id)] >= GRADE_RANK[g]) return false;
  const inMine = t.agency === k.agency || (g === 'dir' && agIsMother(k.agency) && agParent(t.agency) === k.agency);
  if (!inMine) return false;
  return !perm || canAccess(perm);
}
const rlTypesFor = () => Object.keys(RL_TYPES).filter(t => K().role === 'admin' ? (RL_ADM_MANAGES[admLevel(K().email)] || []).includes(t) : t === 'agent');
const rlSubjects = type => (type === 'agent' ? (S.staff || []).map(x => [x.email, x.name, `${x.id} · ${AGT_GRADES[agtGrade(x.email)].n} · ${agencyName(x.agency).replace('Agence ', '')}`])
  : type === 'admin' ? ADMIN_TEAM.map(([e, n, lv]) => [e, n, ADM_LEVELS[lv].n])
  : (type === 'partner' ? S.partners : S.clients).map(u => [u.id, u.name, (type === 'partner' ? 'Pilote · ' + agencyName(u.agency).replace('Agence ', '') : 'Client') + (u.phone ? ' · ' + u.phone : '')])).filter(([id]) => rlCanGrant(type, id));

/* les lois des droits individuels, appliquées */
(() => {
  const can2 = canAccess;
  canAccess = p => {
    const k = K();
    if (p === 'a_team') return k.role !== 'admin' && agtGrade(k.email) !== 'agent' && can2('a_home');
    if (p === 'd_rights') return k.role === 'admin' && can2(p);
    if (p === 'a_flow' && k.role !== 'admin') return canAccess('a_desk');
    const base = can2(p); if (RL_NOGRANT.includes(p) || p === 'a_home' || p === 'd_home') return base;
    if (k.role === 'admin') { if (admLevel(k.email) === 'super' || !p.startsWith('d_')) return base; const ov = rlGet('admin', k.email, p); return ov === undefined ? base : ov; }
    if (!p.startsWith('a_')) return false; /* un agent n'ouvre jamais l'administration, quel que soit l'interrupteur */
    const ov = rlGet('agent', k.email, p); return ov === undefined ? base : ov;
  };
  const net = ADMIN_GROUPS.find(g => g[0] === 'Réseau'); if (net && !net[1].some(x => x[0] === 'd_rights')) { net[1].push(['d_rights', 'check', 'Droits et accès']); ADMIN_NAV.push(['d_rights', 'check', 'Droits et accès']); }
  const gu = AGENT_GROUPS.find(g => g[0] === 'Guichet'); if (gu && !gu[1].some(x => x[0] === 'a_team')) { gu[1].push(['a_team', 'users', 'Droits de mon équipe']); AGENT_NAV.push(['a_team', 'users', 'Droits de mon équipe']); }
  /* clients et pilotes : l'interrupteur coupe vraiment l'action */
  const off = (type, id, perm) => rlGet(type, id, perm) === false;
  const am = acceptMission; acceptMission = (mid, pid, auto) => off('partner', pid, 'missions') ? { err: 'Votre compte ne peut pas prendre de missions pour le moment. Contactez votre agence GOZEN.' } : am(mid, pid, auto);
  const rp = requestPayout; requestPayout = (pid, a, m) => off('partner', pid, 'payout') ? { err: 'Les retraits sont suspendus sur votre compte. Contactez votre agence GOZEN.' } : rp(pid, a, m);
  const rr = requestRental; requestRental = (pid, mo, pl) => off('partner', pid, 'rental') ? { err: 'La location de moto n’est pas ouverte sur votre compte.' } : rr(pid, mo, pl);
  const pb = A.p_buy; A.p_buy = d => off('partner', PU().current, 'zen') ? toast('partner', 'L’achat de Zen est suspendu sur votre compte. Contactez votre agence.', 'bad') : pb(d);
  const cc = A.c_confirm; A.c_confirm = d => off('client', C().current || S.ui.client.current, 'order') ? toast('client', 'Votre compte ne peut pas commander pour le moment. Contactez le service client GOZEN.', 'bad') : cc(d);
  const cp = A.c_promo; A.c_promo = d => off('client', C().current || S.ui.client.current, 'promo') ? toast('client', 'Les codes promo ne sont pas disponibles sur votre compte.', 'bad') : cp(d);
})();

const RLU = () => K().rl || {};
function rlManagerHTML(title, sub) {
  const types = rlTypesFor(); const u = RLU(); const t = types.includes(u.t) ? u.t : types[0];
  if (!t) return head(title, sub) + panel('', cxEmpty('lock', 'Aucun droit à gérer', 'Votre niveau ne permet pas de modifier les droits.'));
  const q = (u.q || '').toLowerCase().trim(); const qd = q.replace(/\D/g, '');
  const all = rlSubjects(t); const list = all.filter(([id, n, s]) => !q || n.toLowerCase().includes(q) || String(id).toLowerCase().includes(q) || (qd && String(s).replace(/\D/g, '').includes(qd))).slice(0, 40);
  const sel = all.find(x => x[0] === u.id) || list[0];
  const seg = types.length > 1 ? `<div class="rl-seg" role="group" aria-label="Type de compte">${types.map(x => `<button data-a="rl_type" data-v="${x}" aria-pressed="${x === t}">${RL_TYPES[x]}</button>`).join('')}</div>` : '';
  const left = `<div class="field rl-q">${ic('search', 'sm')}<input class="input" id="rl-q" placeholder="Nom, matricule ou téléphone" aria-label="Chercher une personne" autocomplete="off" data-bind="ui.control.rl.q" data-live value="${esc(u.q || '')}"></div>
    <div class="rl-list">${list.map(([id, n, s]) => `<button class="cx-li${sel && sel[0] === id ? ' on' : ''}" data-a="rl_sel" data-id="${esc(id)}" aria-pressed="${!!(sel && sel[0] === id)}"><span class="avatar sm">${initials(n)}</span><span class="grow"><b>${esc(n)}</b><span>${esc(s)}</span></span>${ic('chev', 'sm')}</button>`).join('') || cxEmpty('search', 'Personne trouvée', 'Aucun compte de votre périmètre ne correspond.')}</div>`;
  let right = cxEmpty('users', 'Choisissez une personne', 'Ses droits s’affichent ici, un interrupteur par droit.');
  if (sel) {
    const perms = rlPerms(t); const nOn = perms.filter(([p]) => rlHas(t, sel[0], p)).length;
    right = `<div class="rl-who"><span class="avatar">${initials(sel[1])}</span><span class="grow"><b>${esc(sel[1])}</b><span>${esc(sel[2])}</span></span><span class="chip ${nOn ? 'ok' : 'off'}"><span class="num">${nOn}</span> sur ${perms.length} actifs</span></div>
      <div class="rl-rows">${perms.map(([p, l]) => { const on = rlHas(t, sel[0], p); const can = rlCanGrant(t, sel[0], p); const ov = rlGet(t, sel[0], p) !== undefined;
        return `<div class="rl-row${can ? '' : ' is-ro'}"><span class="grow"><b>${esc(l)}</b><span>${!can ? 'Vous ne possédez pas ce droit : vous ne pouvez pas l’accorder' : ov ? 'Modifié à la main · journalisé' : (t === 'agent' || t === 'admin') ? 'Selon le poste et le niveau' : 'Par défaut'}</span></span><button class="toggle" role="switch" aria-checked="${on}" aria-label="${esc(l)}" data-a="rl_tog" data-t="${t}" data-id="${esc(sel[0])}" data-p="${p}"${can ? '' : ' disabled'}></button></div>`; }).join('')}</div>
      <p class="tiny rl-foot">${ic('shield', 'sm')}Chaque changement est appliqué tout de suite et inscrit au journal d’audit. ${t === 'agent' ? 'Un agent n’ouvre jamais l’administration, même avec tous ses interrupteurs actifs.' : ''}</p>`;
  }
  return head(title, sub) + `<div class="rl-top">${seg}<span class="tiny">${all.length} compte${all.length > 1 ? 's' : ''} dans votre périmètre</span></div>
    <div class="cx-grid g-12 rl-grid"><div class="cx-col">${panel(RL_TYPES[t], left, { flush: false })}</div><div class="cx-col">${panel('Droits', right)}</div></div>`;
}
PAGES.d_rights = () => rlManagerHTML('Droits et accès', `Vous : ${esc(ACCOUNTS[K().email]?.name || '')} · ${ADM_LEVELS[admLevel(K().email)]?.n || ''} · un interrupteur par droit`);
PAGES.a_team = () => rlManagerHTML('Droits de mon équipe', `${AGT_GRADES[agtGrade(K().email)].n} · ${esc(agencyName(K().agency))}${agtGrade(K().email) === 'dir' ? ' et filiales' : ''}`);
Object.assign(A, {
  rl_type: d => { K().rl = Object.assign(RLU(), { t: d.v, id: null, q: '' }); commit(); },
  rl_sel: d => { K().rl = Object.assign(RLU(), { id: d.id }); commit(); },
  rl_tog: d => { const r = setRight(d.t, d.id, d.p, !rlHas(d.t, d.id, d.p)); commit(); toast('control', r.err || r.msg, r.err ? 'bad' : 'ok'); },
});
/* une nouvelle session repart d'un écran de droits vierge (pas de recherche héritée d'un autre compte) */
(() => { const o = lgOpenSession; lgOpenSession = shift => { K().rl = {}; o(shift); }; })();
