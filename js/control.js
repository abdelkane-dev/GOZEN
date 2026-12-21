/* GOZEN Control — plateforme web : espace Agence (guichet) et Administration centrale.
   Desktop d'abord, thème clair par défaut, thème sombre « salle de commande » en option.
   Toutes les données affichées sont simulées. */
'use strict';

const K = () => S.ui.control;
Object.assign(ICONS, {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  minus: '<path d="M5 12h14"/>',
  target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  scale: '<path d="M12 3v18M6 7h12M6 7l-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0zM8 21h8"/>',
  printer: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><rect x="6" y="14" width="12" height="7"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>',
  desk: '<path d="M3 10h18M5 10v10M19 10v10"/><circle cx="12" cy="5.5" r="2.5"/>',
  register: '<rect x="3" y="12" width="18" height="8" rx="1.5"/><path d="M6 12V5h12v7M9 8h6M7 16h.01M11 16h.01M15 16h2"/>',
  userplus: '<circle cx="10" cy="8" r="4"/><path d="M3 21c1.4-4 4-6 7-6s5.6 2 7 6M19 8v6M16 11h6"/>',
});

/* navigation groupée (les identifiants de page sont inchangés) */
const AGENT_GROUPS = [['Guichet', [['a_home', 'grid', 'Tableau agence'], ['a_desk', 'desk', 'Accueil clients'], ['a_onboard', 'userplus', 'Inscription pilote'], ['a_dossiers', 'idcard', 'Vérification des dossiers']]],
  ['Caisse', [['a_zen', 'wallet', 'Vente de Zen'], ['a_cash', 'register', 'Caisse du jour']]],
  ['Terrain', [['a_map', 'map', 'Carte en direct'], ['a_ops', 'navi', 'Opérations'], ['a_motos', 'moto', 'Motos et locations']]],
  ['Service client', [['a_disputes', 'scale', 'Litiges'], ['a_tickets', 'help', 'Réclamations'], ['a_fiche', 'user', 'Fiche client et pilote'], ['a_guide', 'doc', 'Guide de résolution']]]];
const ADMIN_GROUPS = [['Service client', [['d_approvals', 'check', 'Validations demandées'], ['d_fiche', 'user', 'Fiche client et pilote'], ['d_guide', 'doc', 'Guide de résolution'], ['d_disputes', 'scale', 'Litiges'], ['d_tickets', 'help', 'Réclamations']]],
  ['Pilotage', [['d_home', 'grid', 'Vue d’ensemble'], ['d_fleet', 'map', 'Flotte en temps réel'], ['d_missions', 'list', 'Missions'], ['d_analytics', 'chart', 'Analytics']]],
  ['Réseau', [['d_users', 'users', 'Utilisateurs'], ['d_agencies', 'building', 'Agences'], ['d_staff', 'users', 'Équipe et habilitations']]],
  ['Finances', [['d_finance', 'cash', 'Finances'], ['d_pricing', 'tag', 'Tarifs et offres']]],
  ['Contrôle', [['d_security', 'shield', 'Sécurité et alertes'], ['d_audit', 'list', 'Journal d’audit'], ['d_agents', 'users', 'Problèmes des agents'], ['d_notifs', 'bell', 'Notifications']]]];
const AGENT_NAV = AGENT_GROUPS.flatMap(g => g[1]);
const ADMIN_NAV = ADMIN_GROUPS.flatMap(g => g[1]);
const ACCOUNTS = {
  'awa.traore@gozen.ml': { role: 'agent', agency: 'AG-ACI', name: 'Awa Traoré' },
  'm.diarra@gozen.ml': { role: 'agent', agency: 'AG-ACI', name: 'Mamadou Diarra' },
  'f.kone@gozen.ml': { role: 'agent', agency: 'AG-HAM', name: 'Fatou Koné' },
  's.coulibaly@gozen.ml': { role: 'agent', agency: 'AG-BAD', name: 'Seydou Coulibaly' },
  'r.samake@gozen.ml': { role: 'agent', agency: 'AG-FAL', name: 'Rokia Samaké' },
  'i.traore@gozen.ml': { role: 'agent', agency: 'AG-ACI', name: 'Ibrahim Traoré' },
  'k.keita@gozen.ml': { role: 'admin', agency: null, name: 'Kadiatou Keïta' }
};
const STAFF_SEED = [
  ['awa.traore@gozen.ml','AG-ACI','Responsable accueil','Accueil, dossiers, réclamations','lead'],
  ['m.diarra@gozen.ml','AG-ACI','Caisse et Zen','Vente de Zen, encaissements, clôture','cash'],
  ['f.kone@gozen.ml','AG-HAM','Dossiers pilotes','Inscription, documents, rendez-vous','onboard'],
  ['s.coulibaly@gozen.ml','AG-BAD','Opérations terrain','Missions, flotte, incidents','ops'],
  ['r.samake@gozen.ml','AG-FAL','Accueil et support','Accueil, réclamations, dépôts','support'],
  ['i.traore@gozen.ml','AG-ACI','Agent polyvalent','Accueil, caisse, opérations','multi']
];
const chipStatus = { active: ['Actif', 'ok'], pending: ['À vérifier', 'warn'], suspended: ['Suspendu', 'bad'] };
const mTone = s => s === 'done' ? 'off' : s === 'cancelled' ? 'bad' : s === 'open' ? 'warn' : 'ok';
const mChip = s => `<span class="chip ${mTone(s)}">${STAGE_LABEL[s]}</span>`;
const agencyName = id => byId(S.agencies, id)?.name || '—';
const isDark = () => K().theme === 'dark';
const bkoTime = () => new Date().toLocaleTimeString('fr-FR', { timeZone: 'Africa/Bamako' });
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return +d; };
const isToday = ts => ts >= today0();
const hashStr = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
const myAgency = () => K().role === 'admin' ? (K().cashAg || 'AG-ACI') : K().agency;

/* ---------- données de démonstration propres au guichet (simulées) ---------- */
function cxInit() {
  if (S.cxv === 1) {
    if (!S.staff) S.staff = STAFF_SEED.map((x, i) => ({ id: 'AGT-' + String(i + 1).padStart(2, '0'), email: x[0], name: ACCOUNTS[x[0]].name, agency: x[1], post: x[2], tasks: x[3], profile: x[4], active: true }));
    return;
  }
  S.cxv = 1; const t0 = now(), ago = m => t0 - m * 60000;
  const at = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return +d; };
  const done = S.missions.filter(m => m.status === 'done');
  const mid = i => (done[i] || S.missions[i] || {}).id || 'GZ-1036';
  S.disputes ||= [
    { id: 'LT-121', kind: 'damaged', from: 'client', clientId: 'C-03', partnerId: 'P-03', missionId: mid(0), agency: 'AG-ACI', amount: 6500, status: 'open', ts: ago(35), desc: 'Carton reçu écrasé, deux verres cassés à l’ouverture.', msgs: [{ from: 'client', who: 'Fatoumata Diallo', text: 'Le colis était abîmé à la livraison, j’ai des photos.', ts: ago(34) }] },
    { id: 'LT-119', kind: 'amount', from: 'client', clientId: 'C-05', partnerId: 'P-01', missionId: mid(1), agency: 'AG-ACI', amount: 1750, status: 'review', ts: ago(130), desc: 'Débitée deux fois pour la même course (Orange Money).', msgs: [{ from: 'client', who: 'Mariam Sangaré', text: 'Je vois deux débits de 1 750 FCFA à 14 h 02.', ts: ago(129) }, { from: 'agent', who: 'Awa Traoré', text: 'Nous vérifions avec le relevé marchand Orange Money.', ts: ago(110) }] },
    { id: 'LT-117', kind: 'late', from: 'client', clientId: 'C-02', partnerId: 'P-02', missionId: mid(2), agency: 'AG-HAM', amount: 1500, status: 'open', ts: ago(210), desc: 'Pli livré 40 minutes après l’heure annoncée, rendez-vous manqué.', msgs: [] },
    { id: 'LT-114', kind: 'behavior', from: 'partner', clientId: 'C-06', partnerId: 'P-03', missionId: mid(0), agency: 'AG-BAD', amount: 0, status: 'escalated', ts: ago(1500), desc: 'Client agressif à la remise, refus de payer en espèces.', msgs: [{ from: 'partner', who: 'Adama Konaté', text: 'Le client a refusé de payer et m’a menacé.', ts: ago(1490) }] },
    { id: 'LT-112', kind: 'lost', from: 'client', clientId: 'C-07', partnerId: 'P-04', missionId: mid(1), agency: 'AG-FAL', amount: 12000, status: 'decided', ts: ago(2900), desc: 'Sac de courses non remis, pilote affirme l’avoir déposé.', msgs: [], decision: { type: 'refund_part', amount: 6000, channel: 'Orange Money', note: 'Preuve de dépôt incomplète : remboursement de 50 %.', by: 'Rokia Samaké', ts: ago(2700) } },
  ];
  S.parcels ||= [
    { id: 'DP-2041', ts: ago(50), agency: 'AG-ACI', clientId: 'C-01', rec: { name: 'Awa Diallo', phone: '+223 76 00 11 22' }, to: 'badalabougou', desc: 'Sac de vêtements', weight: 3, status: 'stored', missionId: null },
    { id: 'DP-2038', ts: ago(200), agency: 'AG-ACI', clientId: 'C-02', rec: { name: 'Bintou Sow', phone: '+223 66 18 40 02' }, to: 'faladie', desc: 'Enveloppe A4', weight: 0.2, status: 'picked', missionId: null },
  ];
  S.appts ||= [
    { id: 'RV-301', ts: at(9, 0), agency: 'AG-ACI', who: 'Karim Diabaté', partnerId: null, kind: 'Vérification des originaux', status: 'done' },
    { id: 'RV-302', ts: at(10, 30), agency: 'AG-ACI', who: 'Hawa Touré', partnerId: 'P-08', kind: 'Vérification des originaux', status: 'planned' },
    { id: 'RV-303', ts: at(11, 15), agency: 'AG-HAM', who: 'Lassina Kouyaté', partnerId: 'P-09', kind: 'Nouveau permis à présenter', status: 'planned' },
    { id: 'RV-304', ts: at(15, 0), agency: 'AG-ACI', who: 'Oumar Sidibé', partnerId: 'P-02', kind: 'Remise de moto en location', status: 'planned' },
  ];
  S.cashOps ||= [
    { id: 'CA-501', ts: ago(30), agency: 'AG-ACI', dir: 'in', label: 'Vente de 110 Zen · Issa Maïga', amount: 5000, method: 'Espèces', by: 'Awa Traoré', ref: 'AG-55160' },
    { id: 'CA-498', ts: ago(95), agency: 'AG-ACI', dir: 'in', label: 'Vente de 240 Zen · Karim Diabaté', amount: 10000, method: 'Orange Money', by: 'Awa Traoré', ref: 'AG-55151' },
    { id: 'CA-495', ts: ago(140), agency: 'AG-ACI', dir: 'in', label: 'Commande payée au guichet · Aminata Coulibaly', amount: 2350, method: 'Espèces', by: 'Awa Traoré', ref: 'GZ-1031' },
    { id: 'CA-490', ts: ago(170), agency: 'AG-ACI', dir: 'out', label: 'Remboursement partiel · litige LT-109', amount: 1500, method: 'Espèces', by: 'Awa Traoré', ref: 'LT-109' },
    { id: 'CA-488', ts: ago(60), agency: 'AG-FAL', dir: 'in', label: 'Vente de 110 Zen · Kadiatou Dembélé', amount: 5000, method: 'Espèces', by: 'Rokia Samaké', ref: 'AG-55140' },
  ];
  S.cashClosures ||= [];
  if (!S.staff) S.staff = STAFF_SEED.map((x, i) => ({ id: 'AGT-' + String(i + 1).padStart(2, '0'), email: x[0], name: ACCOUNTS[x[0]].name, agency: x[1], post: x[2], tasks: x[3], profile: x[4], active: true }));
}

/* postes de travail et arrivées au guichet : créés au premier rendu s'ils sont absents (simulés) */
const DESK_QUEUE = { insc_client: 'accueil', insc_partner: 'dossiers', assist: 'accueil', docs: 'dossiers', claim: 'support', pay: 'caisse', trip: 'colis', wallet: 'caisse', rental: 'location', other: 'accueil' };
function pxInit() {
  if (S.posts && S.visits) return;
  const tpl = [['Accueil 1', 'accueil', '07:00 – 14:00'], ['Accueil 2', 'accueil', '14:00 – 20:00'], ['Dossiers pilotes', 'dossiers', '08:00 – 16:00'], ['Caisse et Zen', 'caisse', '08:00 – 17:00'], ['Réclamations', 'support', '09:00 – 17:00'], ['Colis et dépôts', 'colis', '08:00 – 16:00']];
  if (!S.posts) {
    S.posts = [];
    S.agencies.forEach(a => {
      const staff = (S.staff || []).filter(x => x.agency === a.id);
      tpl.forEach((t, i) => {
        if (a.id !== 'AG-ACI' && i === 5) return;
        const ag = [0, 1, 1, 2, null, null][i] == null ? null : staff[[0, 1, 1, 2, 0, 0][i]];
        S.posts.push({ id: 'PO-' + a.id.slice(3) + '-0' + (i + 1), agency: a.id, name: t[0], fn: t[1], queue: t[1], hours: t[2], agentId: ag ? ag.id : null, status: a.id === 'AG-HAM' && i === 1 ? 'off' : 'active' });
      });
    });
  }
  if (!S.visits) {
    const t0 = now(), ago = m => t0 - m * 60000; const cl = i => S.clients[i % S.clients.length];
    const pt = S.partners.find(p => p.status === 'pending') || S.partners[0];
    const mk = (id, no, agency, kind, who, reason, prio, min, status, o = {}) => Object.assign({ id, no, agency, kind, personId: who.id, name: who.name, reason, prio, ts: ago(min), status, by: 'Awa Traoré', post: null, log: [{ s: 'waiting', ts: ago(min), who: 'Awa Traoré' }] }, o);
    S.visits = [
      mk('AC-s1', 'C-004', 'AG-ACI', 'client', cl(2), 'assist', 'normal', 18, 'waiting', { est: 12 }),
      mk('AC-s2', 'P-002', 'AG-ACI', 'partner', pt, 'docs', 'prio', 9, 'waiting', { est: 6 }),
      mk('AC-s3', 'C-003', 'AG-ACI', 'client', cl(4), 'wallet', 'normal', 14, 'serving', { post: 'PO-ACI-01', startedTs: ago(4), servedBy: 'Awa Traoré' }),
      mk('AC-s4', 'C-001', 'AG-ACI', 'client', cl(1), 'insc_client', 'normal', 70, 'closed', { post: 'PO-ACI-01', startedTs: ago(62), closedTs: ago(51), issue: 'solved', closedBy: 'Awa Traoré', receipt: 'RA-s4', note: 'Compte créé, application installée.' }),
      mk('AC-s5', 'C-001', 'AG-HAM', 'client', cl(3), 'trip', 'normal', 12, 'waiting', { est: 5, by: 'Fatou Koné' }),
    ];
  }
}

/* ---------- petits composants ---------- */
function serie(seed, n = 16, base = 50, vol = .2, trend = .02) { const r = mapRng(Math.abs(seed)); let v = base; const out = []; for (let i = 0; i < n; i++) { v = Math.max(1, v * (1 + trend + (r() - .5) * vol)); out.push(v); } return out; }
function spark(vals, tone = 'accent', w = 84, h = 26) {
  const max = Math.max(...vals), min = Math.min(...vals), X = i => 1 + i * (w - 2) / (vals.length - 1), Y = v => h - 3 - (h - 6) * ((v - min) / ((max - min) || 1));
  const d = vals.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join('');
  return `<svg class="cx-spark t-${tone}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path class="a" d="${d}L${w - 1},${h}L1,${h}Z"/><path class="l" d="${d}"/><circle cx="${X(vals.length - 1)}" cy="${Y(vals[vals.length - 1])}" r="2.2"/></svg>`;
}
function ring(p, tone, sz = 44, label) {
  const r = sz / 2 - 4, C = 2 * Math.PI * r;
  return `<svg class="cx-ring t-${tone}" width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}" aria-hidden="true"><circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" class="tr"/><circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" class="v" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${sz / 2} ${sz / 2})"/><text x="50%" y="52%" text-anchor="middle" dominant-baseline="middle">${label ?? Math.round(p * 100)}</text></svg>`;
}
const demoNote = '<span class="cx-demo" title="Aucun paiement, SMS ni GPS réel">Maquette · données simulées</span>';
const head = (t, sub, right = '') => `<header class="cx-head"><div class="cx-head-t"><h1>${t}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="cx-head-r">${/cx-demo|demo-flag/.test(right) ? '' : demoNote}${right}</div></header>`;
/* export CSV local : Blob + lien de téléchargement, séparateur « ; » et BOM pour Excel (aucun envoi réseau) */
function csvDownload(name, rows) {
  const cell = v => { const t = String(v ?? ''); return /[";\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000); return rows.length;
}
const csvStamp = () => new Date().toISOString().slice(0, 10);
const mfcT = n => n >= 1e6 ? `<span title="${fcfa(n)}">${mfc(n)}</span>` : fcfa(n); /* montant compact, valeur exacte en infobulle */
const mfc = n => n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace('.', ',')} M <small>FCFA</small>` : fcfa(n);
const kc = (l, v, o = {}) => `<div class="cx-kpi${o.tone ? ' t-' + o.tone : ''}${o.ico ? ' has-ic' : ''}">${o.ico ? `<span class="cx-kpi-ic" aria-hidden="true">${ic(o.ico)}</span>` : ''}<div class="cx-kpi-l"><span>${l}</span></div><div class="cx-kpi-v num">${typeof v === 'number' ? `<span data-count="${Math.round(v)}">${fmt(v)}</span>` : v}</div><div class="cx-kpi-f">${o.d ? `<span class="cx-delta ${String(o.d).startsWith('−') ? (o.goodDown ? 'up' : 'down') : 'up'}">${o.d}</span>` : ''}${o.sub ? `<span class="cx-kpi-s">${o.sub}</span>` : ''}${o.spark ? spark(o.spark, o.sparkTone || 'accent') : ''}</div></div>`;
const kpis = cells => `<div class="cx-kpis" style="--n:${cells.length}">${cells.join('')}</div>`;
const kpi = (lbl, val, delta, ico) => kc(lbl, val, { d: delta, ico });
const panel = (title, body, o = {}) => `<section class="cx-panel ${o.cls || ''}"${o.style ? ` style="${o.style}"` : ''}>${title ? `<div class="cx-ph"><h2>${title}</h2>${o.right ? `<div class="cx-ph-r">${o.right}</div>` : ''}</div>` : ''}<div class="cx-pb${o.flush ? ' flush' : ''}">${body}</div></section>`;
const cxEmpty = (icon, title, txt, action = '') => `<div class="cx-empty cx-empty-rich"><span class="cx-empty-ic">${ic(icon, 'lg')}</span><b>${title}</b><p>${txt}</p>${action}</div>`;
const emptyRow = (cols, txt) => `<tr><td colspan="${cols}"><div class="cx-empty">${txt}</div></td></tr>`;
const routeTxt = (a, b) => `<span class="cx-route">${esc(zoneName(a))}${ic('chev', 'sm')}${esc(zoneName(b))}</span>`;
const dayLong = () => new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

function mProg(m) { switch (m.status) { case 'open': return 0; case 'accepted': return .08; case 'to_pickup': return .08 + .32 * (m.progress || 0); case 'at_pickup': return .42; case 'picked': return .5; case 'delivering': return .5 + .45 * (m.progress || 0); case 'at_dest': return .96; case 'done': return 1; default: return 0; } }

/* ---------- état de flotte ---------- */
const FLEET_COL = { light: { mission: '#23875C', free: '#B7791F', off: '#7C8798', alert: '#C8343F' }, dark: { mission: '#3DBE8B', free: '#E2A93B', off: '#5E6B80', alert: '#E5484D' } };
const FLEET_LBL = { mission: 'En mission', free: 'Disponible', off: 'Hors ligne', alert: 'Alerte' };
const FLEET_ALERTS = [['P-05', 'Arrêt prolongé', 'Bakary Sanogo, 18 min à Sogoniko sans mission', 'warn'], ['', 'Déviation de trajet', 'Mission GZ-1036, +1,4 km par rapport à l’itinéraire', 'warn'], ['P-07', 'GPS muet', 'Salif Coulibaly, aucune position depuis 6 min', 'bad']];
function fleetState(p) { if (activeOf(p.id)) return 'mission'; if (p.id === 'P-07') return 'alert'; if (!p.online) return 'off'; return 'free'; }
const fleetPool = () => S.partners.filter(p => p.status === 'active');
function fleetMarkers(sel, scopeAgency) {
  const f = K().f; const col = FLEET_COL[isDark() ? 'dark' : 'light'];
  return fleetPool().filter(p => (f.agency === 'all' || p.agency === f.agency) && (f.vtype === 'all' || p.vehicle.type === f.vtype) && (!scopeAgency || p.agency === scopeAgency))
    .map(p => { const m = activeOf(p.id); const st = fleetState(p); if ((f.fst || 'all') !== 'all' && f.fst !== st) return null; const pos = m ? posOf(m) : p.pos; return { id: m ? m.id : p.id, x: pos.x, y: pos.y, color: col[st], action: 'k_fleetSel', selected: sel === p.id }; }).filter(Boolean);
}
function fleetCounts() { const c = { mission: 0, free: 0, off: 0, alert: 0 }; fleetPool().forEach(p => c[fleetState(p)]++); return c; }

/* ---------- coquille ---------- */
let CX_LAST_PAGE = ''; // animation d'entrée seulement quand on change de page
R.control = function () {
  cxInit(); pxInit(); ctlToolsInit();
  const k = K();
  if (!k.theme) k.theme = 'light';
  if (!k.authed) return `<div class="cx cx-auth" data-theme="${k.theme}">${ctlLogin()}</div>`;
  const page = k.page;
  const blocked = !canAccess(page);
  if (blocked) { if (k.denyLogged !== page) { k.denyLogged = page; denyAccess(page); } } else k.denyLogged = '';
  const space = page.startsWith('d_') && !blocked ? 'admin' : 'agency';
  const groups = (space === 'admin' ? ADMIN_GROUPS : AGENT_GROUPS).map(([g, items]) => [g, items.filter(([id]) => canAccess(id))]).filter(([, items]) => items.length);
  const lockedNav = false;
  const pend = S.partners.filter(p => p.status === 'pending' && inScope(p.agency)).length;
  const counts = { a_dossiers: pend, a_zen: S.rechargeReq.filter(r => r.status === 'pending' && inScope(r.agency)).length, a_tickets: S.tickets.filter(t => t.status !== 'closed' && ticketInScope(t)).length, a_desk: S.visits.filter(v => ['waiting', 'escalated'].includes(v.status) && inScope(v.agency)).length, a_disputes: S.disputes.filter(d => ['open', 'review'].includes(d.status) && inScope(d.agency)).length, d_security: S.sec.alerts.length, d_approvals: (S.approvals || []).filter(a => a.status === 'pending').length, d_agents: (S.staff || []).filter(x => x.locked).length };
  const me = currentActor();
  const label = blocked ? 'Accès refusé' : (groups.flatMap(g => g[1]).find(n => n[0] === page) || [, , 'Tableau'])[2];
  const side = `<aside class="cx-side" aria-label="Navigation GOZEN Control">
    <div class="cx-brand"><img class="cx-brand-full" src="assets/logo-white.svg" width="113" height="25" alt="GOZEN"><img class="cx-brand-mini" src="assets/logo-mark-white.svg" width="38" height="28" alt="GOZEN"><span class="cx-brand-t">${K().portal === 'admin' ? 'Admin' : 'Agent'}</span></div>
    ${k.role === 'admin' && canAccess('a_home') ? `<div class="cx-space" role="group" aria-label="Espace de travail"><button data-a="k_space" data-v="agency" aria-pressed="${space === 'agency'}">${ic('building', 'sm')}<span>Agence</span></button><button data-a="k_space" data-v="admin" aria-pressed="${space === 'admin'}">${ic('shield', 'sm')}<span>Administration</span></button></div>` : ''}
    <nav class="cx-nav">${groups.map(([g, items]) => `<div class="cx-navg">${g}</div>${items.map(([id, i, l]) => `<button class="cx-navi${lockedNav ? ' is-locked' : ''}" data-a="k_page" data-p="${id}" ${page === id ? 'aria-current="page"' : ''} title="${l}">${ic(i)}<span class="t">${l}</span>${lockedNav ? ic('lock', 'sm') : counts[id] ? `<span class="cnt num">${counts[id]}</span>` : ''}</button>`).join('')}`).join('')}</nav>
    <div class="cx-side-foot"><div class="cx-sess">${ic('shield', 'sm')}<span class="t">${k.role === 'admin' ? 'Session sécurisée · appareil enrôlé' : k.shift ? esc(k.shift.postName) + (k.shift.counted != null ? ' · caisse ouverte' : '') + ' · depuis ' + hhmm(k.shift.ts) : 'Session sécurisée · 3 facteurs'}</span></div><span class="cx-demo t">Maquette · données simulées</span><span class="cx-aken t">Conçu et développé par <b class="aken-name">Aken</b></span></div></aside>`;
  const top = `<header class="cx-top">
    <button class="cx-ib" data-a="k_nav" aria-label="${k.navMini ? 'Déplier' : 'Replier'} le menu">${ic('sidebar')}</button>
    <div class="cx-crumb"><span>${space === 'admin' ? 'Administration' : esc(agencyName(k.role === 'admin' ? 'AG-ACI' : k.agency))}</span>${ic('chev', 'sm')}<b>${label}</b></div>
    ${globalSearch()}
    <div class="cx-top-r">
      <span class="cx-live" title="Flux simulé"><i></i>Temps réel</span>
      <div class="cx-clock"><b class="num" data-clock>${bkoTime()}</b><span>Bamako · GMT</span></div>
      <button class="cx-ib" data-a="k_theme" aria-label="${isDark() ? 'Passer en thème clair' : 'Passer en thème sombre'}" title="${isDark() ? 'Thème clair' : 'Thème sombre'}">${ic(isDark() ? 'sun' : 'moon')}</button>
      <button class="cx-ib" data-a="k_bell" aria-label="Notifications" aria-expanded="${!!k.bell}">${ic('bell')}${bellCount() ? `<i class="cx-badge num">${bellCount()}</i>` : ''}</button>
      <div class="cx-me"><div class="avatar sm">${initials(me.name)}</div><div class="t"><b>${esc(me.name)}</b><span>${esc(me.role)}</span></div></div>
      <button class="cx-ib" data-a="k_lock" aria-label="Verrouiller la session" title="Verrouiller">${ic('lock')}</button>
      <button class="cx-ib" data-a="k_logout" aria-label="Se déconnecter" title="Se déconnecter">${ic('logout')}</button>
    </div>${k.bell ? bellPop() : ''}</header>`;
  const pageKey = k.locked ? 'locked' : blocked ? 'blocked' : page; const enter = CX_LAST_PAGE !== pageKey; CX_LAST_PAGE = pageKey;
  let main;
  if (k.locked) main = `<div class="cx-state">${logoMark(56)}<h1>Session verrouillée</h1><p>Confirmez votre identité avec votre clé d’accès pour reprendre là où vous en étiez.</p><button class="btn dark" data-a="k_unlock">${ic('shield', 'sm')}Déverrouiller</button></div>`;
  else if (blocked) { const last = S.audit.find(a => a.action.startsWith('Tentative d’accès refusée')); main = `<div class="cx-state"><span class="cx-state-ic bad">${ic('lock', 'lg')}</span><h1>Accès refusé</h1><p>Votre rôle « ${esc(me.role)} » ne permet pas d’ouvrir cette page. La tentative a été enregistrée dans le journal d’audit${last ? ` (${last.id}, ${hhmm(last.ts)})` : ''} et signalée aux administrateurs.</p><button class="btn dark" data-a="k_page" data-p="a_home">Retour au tableau agence</button></div>`; }
  else main = (PAGES[page] || PAGES.a_home)();
  return tableLabels(`<div class="cx" data-space="${space}" data-theme="${k.theme}" data-nav="${k.navMini ? 'mini' : 'full'}" data-drawer="${k.navOpen ? 'open' : 'closed'}">${side}<button class="cx-scrim" data-a="k_nav" aria-label="Fermer le menu" tabindex="-1"></button><div class="cx-body">${top}${kSpaceBar(space, me)}<main class="cx-main${page === 'd_fleet' && !blocked && !k.locked ? ' is-bleed' : ''}" data-key="cx-main" id="cx-main"><div class="cx-page${enter ? ' is-enter' : ''}" data-key="page-${pageKey}">${main}</div></main></div>${k.sheet ? ctlDrawer(k.sheet) : ''}</div>`);
};
function globalSearch() {
  const q = (K().gq || '').trim().toLowerCase();
  let res = '';
  if (q.length > 1) {
    const ps = S.partners.filter(p => inScope(p.agency) && (p.name.toLowerCase().includes(q) || (p.phone || '').replace(/\D/g, '').includes(q.replace(/\D/g, '') || '§'))).slice(0, 4).map(p => ['partner', p.id, p.name, 'Pilote · ' + agencyName(p.agency), 'idcard']);
    const cs = S.clients.filter(c => c.name.toLowerCase().includes(q) || (c.phone || '').replace(/\D/g, '').includes(q.replace(/\D/g, '') || '§')).slice(0, 4).map(c => ['client', c.id, c.name, 'Client · ' + zoneName(c.zone), 'user']);
    const ms = S.missions.filter(m => m.id.toLowerCase().includes(q)).slice(0, 4).map(m => ['mission', m.id, m.id, SERVICES[m.service].short + ' · ' + zoneName(m.from) + ' vers ' + zoneName(m.to), 'box']);
    const all = [...ps, ...cs, ...ms];
    res = `<div class="cx-sres" role="listbox">${all.map(([t, id, n, s, i]) => `<button class="cx-sri" data-a="k_gopen" data-t="${t}" data-id="${id}">${ic(i, 'sm')}<span class="grow"><b>${esc(n)}</b><span>${esc(s)}</span></span></button>`).join('') || `<div class="cx-sri muted">Aucun résultat pour « ${esc(K().gq)} »</div>`}</div>`;
  }
  return `<div class="cx-search">${ic('search', 'sm')}<input type="search" data-bind="ui.control.gq" data-live value="${esc(K().gq || '')}" placeholder="Rechercher…" title="Rechercher un pilote, un client, une mission" aria-label="Recherche globale">${res}</div>`;
}
function bellItems() {
  const k = K(); const items = [];
  if (k.role === 'admin') S.sec.alerts.slice(0, 4).forEach(a => items.push([a.level === 'bad' ? 'bad' : 'warn', 'Alerte de sécurité', a.text, a.ts, 'd_security']));
  if (k.role === 'admin') (S.approvals || []).filter(a => a.status === 'pending').forEach(a => items.push(['warn', 'Validation demandée', a.by + ' · ' + a.summary, a.ts, 'd_approvals']));
  else (S.approvals || []).filter(a => a.by === currentActor().name && a.status !== 'pending' && !a.info && now() - a.decidedTs < 2 * 86400000).forEach(a => items.push([a.status === 'approved' ? 'info' : 'bad', a.status === 'approved' ? 'Demande approuvée' : 'Demande refusée', a.summary + (a.why ? ' · ' + a.why : ''), a.decidedTs, 'a_fiche']));
  S.partners.filter(p => p.status === 'pending' && inScope(p.agency)).forEach(p => items.push(['info', 'Dossier à vérifier', p.name + ' · ' + agencyName(p.agency), p.joined, 'a_dossiers']));
  S.rechargeReq.filter(r => r.status === 'pending' && inScope(r.agency)).forEach(r => items.push(['info', 'Recharge à encaisser', r.id + ' · ' + byId(S.partners, r.partnerId).name, r.ts, 'a_zen']));
  S.disputes.filter(d => d.status === 'open' && inScope(d.agency)).forEach(d => items.push(['warn', 'Nouveau litige', d.id + ' · ' + d.desc, d.ts, 'a_disputes']));
  return items.sort((a, b) => b[3] - a[3]);
}
const bellCount = () => bellItems().length;
function bellPop() {
  return `<div class="cx-pop" role="dialog" aria-label="Notifications"><div class="cx-pop-h"><b>Notifications</b><span class="muted small">${bellCount()} à traiter</span></div>${bellItems().slice(0, 7).map(([t, h, b, ts, p]) => `<button class="cx-pop-i" data-a="k_page" data-p="${p}"><i class="cx-sev ${t}"></i><span class="grow"><b>${esc(h)}</b><span>${esc(b)}</span></span><span class="tiny muted">${when(ts)}</span></button>`).join('') || '<div class="cx-empty">Rien à traiter pour l’instant.</div>'}</div>`;
}

/* sur téléphone, les tableaux deviennent des cartes : chaque cellule reçoit le titre de sa colonne */
function tableLabels(html) {
  if (!html.includes('class="tbl"')) return html;
  const t = document.createElement('template'); t.innerHTML = html;
  for (const tb of t.content.querySelectorAll('table.tbl')) {
    const hs = [...tb.querySelectorAll('thead th')].map(th => th.textContent.trim());
    for (const tr of tb.querySelectorAll('tbody tr')) [...tr.children].forEach((td, i) => { if (hs[i] && !td.hasAttribute('colspan')) td.setAttribute('data-label', hs[i]); });
  }
  return t.innerHTML;
}

/* ---------- connexion forte ----------
   Agent : identifiant (matricule ou e-mail) + mot de passe, code SMS ou application, appareil (approbation si nouveau),
           biométrie (repli code PIN), puis ouverture de poste (agence, poste du jour, fond de caisse).
   Admin : e-mail + mot de passe, TOTP, clé physique ou biométrie, contrôle de l'appareil et du lieu, rappel de session courte.
   L'étape 3 reste la biométrie : sec.js termine la connexion quand login.step === 3. Tout est simulé. */
const LG_KNOWN = ['awa.traore@gozen.ml', 'm.diarra@gozen.ml', 'i.traore@gozen.ml', 'k.keita@gozen.ml'];
const LG_MAX = 3;
const LG_FLOAT = 50000;
const lgSteps = sp => sp === 'admin' ? [[1, 'Accès'], [2, 'Code TOTP'], [3, 'Clé'], [5, 'Contrôle']] : [[1, 'Accès'], [2, 'Code'], [6, 'Appareil'], [3, 'Biométrie'], [4, 'Poste']];
const lgStaff = em => (S.staff || []).find(x => x.email === em);
const lgEmail = () => (K().login.email || '').trim().toLowerCase();
const lgKnown = em => (K().devices || LG_KNOWN).includes(em);
const lgPhone = em => '+223 •• •• •• ' + (Math.abs(hashStr(em)) % 90 + 10);
const lgSms = () => String(100000 + Math.floor(Math.random() * 900000));
const lgCashRole = st => !!st && ['lead', 'cash', 'multi'].includes(st.profile);
const lgFocus = id => setTimeout(() => document.getElementById(id)?.focus(), 40);
function lgDevice() { const ua = navigator.userAgent; const os = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'PC Windows' : 'Ordinateur Linux'; const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Navigateur'; return `${br} sur ${os}`; }
function ctlLogin() {
  const k = K(); const l = k.login; const sp = k.portal === 'admin' ? 'admin' : 'agent'; const step = l.step || 1; const em = lgEmail();
  const view = step === 1 ? (l.view || '') : ''; const steps = lgSteps(sp); const idx = Math.max(0, steps.findIndex(s => s[0] === step));
  const acc = ACCOUNTS[em]; const st = lgStaff(em); const left = 30 - Math.floor(Date.now() / 1000) % 30;
  const authApp = `<div class="cx-authapp">${ring(left / 30, 'champ', 40, '<tspan data-totp-left>' + left + '</tspan>')}<div class="grow"><span>Application d’authentification · démo</span><b class="num">${totpNow().replace(/(\d{3})(\d{3})/, '$1 $2')}</b></div></div>`;
  const otpField = `<div class="field"><label for="k-otp">Code à 6 chiffres</label><input id="k-otp" class="input num cx-otp" inputmode="numeric" maxlength="6" autocomplete="one-time-code" data-bind="ui.control.login.totp" value="${esc(l.totp || '')}" placeholder="000000" aria-describedby="k-otp-h"><small id="k-otp-h" class="cx-lg-help">Le code change toutes les 30 secondes${l.ch === 'sms' && sp === 'agent' ? ' dans l’application, il reste valable 5 minutes par SMS' : ''}.</small></div>`;
  const locked = sp === 'admin' && l.lockUntil && l.lockUntil > Date.now();
  let body, title, sub, back = '';
  if (view === 'forgot') {
    title = 'Mot de passe oublié'; sub = 'Votre demande part chez l’administrateur GOZEN. Il vérifie votre identité avant de vous remettre un mot de passe temporaire.';
    back = '<button class="cx-lg-back" data-a="k_lView" data-v="">' + ic('back', 'sm') + 'Retour à la connexion</button>';
    body = `<div class="field"><label for="k-fem">Matricule ou adresse professionnelle</label><input id="k-fem" class="input" autocomplete="username" autocapitalize="none" spellcheck="false" data-bind="ui.control.login.email" value="${esc(l.email || '')}" placeholder="AGT-01 ou prenom.nom@gozen.ml"></div>
      <div class="field"><label for="k-fwhy">Motif</label><select id="k-fwhy" class="input" data-bind="ui.control.login.fwhy">${[['forgot', 'J’ai oublié mon mot de passe'], ['locked', 'Mon accès est verrouillé'], ['phone', 'J’ai changé de téléphone'], ['other', 'Autre problème de connexion']].map(([v, t]) => `<option value="${v}" ${(l.fwhy || 'forgot') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <button class="btn dark block" data-a="k_lForgot" data-enter>Envoyer la demande</button>
      <ul class="cx-lg-list"><li>${ic('shield', 'sm')}<span>Aucun mot de passe n’est envoyé par e-mail.</span></li><li>${ic('phone', 'sm')}<span>Votre responsable vous rappelle pour vérifier votre identité.</span></li><li>${ic('sms', 'sm')}<span>Le mot de passe temporaire arrive par SMS, à changer à la première connexion.</span></li></ul>`;
  } else if (view === 'sent') {
    title = 'Demande envoyée'; sub = 'Référence ' + esc(l.fref || '') + '. Si ce compte existe, l’administrateur la traite pendant les heures d’ouverture.';
    body = `<div class="cx-lg-done">${ic('check', 'lg')}<div><b>L’administrateur est prévenu</b><small>Vous recevrez un SMS dès que votre accès sera prêt. Aucune autre démarche n’est nécessaire.</small></div></div><button class="btn dark block" data-a="k_lView" data-v="">Retour à la connexion</button>`;
  } else if (step === 1) {
    title = 'Connexion';
    sub = sp === 'admin' ? 'Application interne réservée à la direction GOZEN. Toute tentative d’un autre compte est refusée et journalisée.' : 'Avec les identifiants remis par GOZEN. Il n’y a pas d’inscription libre.';
    const n = (l.fails || {})[em] || 0;
    body = `${sp === 'admin' ? `<div class="cx-device ok">${ic('shield', 'sm')}<span><b>Appareil enrôlé par GOZEN</b><small>Application interne · non publiée sur les stores</small></span></div>` : ''}
    ${st && st.locked ? `<div class="cx-lg-lock" role="alert">${ic('lock', 'sm')}<div><b>Accès verrouillé</b><small>Trop d’erreurs de mot de passe. Seul l’administrateur peut débloquer ce compte.</small><button class="cx-link" data-a="k_lView" data-v="forgot">Demander le déblocage</button></div></div>` : ''}
    <div class="field"><label for="k-em">${sp === 'admin' ? 'Adresse e-mail' : 'Matricule ou adresse professionnelle'}</label><input id="k-em" class="input" autocomplete="username" autocapitalize="none" spellcheck="false" data-bind="ui.control.login.email" value="${esc(l.email || '')}" placeholder="${sp === 'admin' ? 'prenom.nom@gozen.ml' : 'AGT-01 ou prenom.nom@gozen.ml'}" ${l.err ? 'aria-invalid="true" aria-describedby="k-err"' : ''}></div>
    <div class="field"><div class="cx-lg-lrow"><label for="k-pw">Mot de passe</label>${sp === 'agent' ? '<button class="cx-link" data-a="k_lView" data-v="forgot">Mot de passe oublié ?</button>' : ''}</div><div class="cx-lg-pw"><input id="k-pw" class="input" type="${l.show ? 'text' : 'password'}" autocomplete="current-password" data-bind="ui.control.lgSecret.pass" data-secret value="${esc(lgSecret().pass || '')}" ${l.err ? 'aria-invalid="true" aria-describedby="k-err"' : ''}><button class="cx-lg-eye" data-a="k_lShow" aria-label="${l.show ? 'Masquer' : 'Afficher'} le mot de passe" aria-pressed="${!!l.show}">${ic('eye', 'sm')}</button></div></div>
    ${n && !l.err ? `<p class="cx-lg-help warn">Encore ${LG_MAX - n} essai${LG_MAX - n > 1 ? 's' : ''} avant le verrouillage.</p>` : ''}
    <button class="btn dark block" data-a="k_login1" data-enter ${locked ? 'disabled' : ''}>Continuer</button>
    <details class="cx-demo-acc" open><summary class="cx-demo-h">${ic('info', 'sm')}Comptes de démonstration · un clic remplit tout</summary>
      ${sp === 'agent' ? (S.staff || []).map(x => `<button data-a="k_fill" data-e="${x.email}"><span class="avatar sm">${initials(x.name)}</span><span class="grow"><b>${x.id} · ${x.email}</b><span>${esc(x.post)} · ${esc(agencyName(x.agency).replace('Agence ', ''))}${lgKnown(x.email) ? '' : ' · nouvel appareil'}</span></span>${ic('chev', 'sm')}</button>`).join('') : ADMIN_TEAM.map(([e, n, lv]) => `<button data-a="k_fill" data-e="${e}"><span class="avatar sm">${initials(n)}</span><span class="grow"><b>${e}</b><span>${esc(n)} · ${ADM_LEVELS[lv].n}</span></span>${ic('chev', 'sm')}</button>`).join('')}</details>`;
  } else if (step === 2) {
    title = sp === 'admin' ? 'Code TOTP' : 'Code à usage unique'; back = 1;
    sub = sp === 'admin' ? 'Ouvrez votre application d’authentification et saisissez le code GOZEN Admin.' : 'Choisissez comment recevoir votre code.';
    const ch = sp === 'admin' ? 'app' : (l.ch || 'sms');
    body = `${sp === 'agent' ? `<div class="cx-seg" role="radiogroup" aria-label="Recevoir le code par">${[['sms', 'sms', 'SMS'], ['app', 'shield', 'Application']].map(([v, i, t]) => `<button role="radio" aria-checked="${ch === v}" data-a="k_lCh" data-v="${v}">${ic(i, 'sm')}${t}</button>`).join('')}</div>
      <p class="cx-lead">${ch === 'sms' ? `Code envoyé par SMS au <b class="num">${lgPhone(em)}</b>.` : 'Saisissez le code affiché par votre application d’authentification (Google Authenticator, Microsoft Authenticator…).'}</p>` : ''}
      ${otpField}<button class="btn dark block" data-a="k_login2" data-enter>Vérifier le code</button>
      ${ch === 'sms' ? `<div class="cx-lg-demo">${ic('sms', 'sm')}<span class="grow">SMS simulé · code <b class="num">${String(l.sms || '').replace(/(\d{3})(\d{3})/, '$1 $2')}</b></span><button class="cx-link" data-a="k_lResend">Renvoyer</button></div>` : authApp}`;
  } else if (step === 6) {
    title = 'Nouvel appareil'; back = 2; const ag = byId(S.agencies, st?.agency); const mgr = ag?.manager || 'votre responsable';
    sub = 'Cet appareil n’a jamais été utilisé avec votre compte. Votre responsable doit l’approuver.';
    body = `<div class="cx-lg-dev"><span class="cx-lg-devic">${ic('phone')}</span><div class="grow"><b>${lgDevice()}</b><small>Bamako · ${esc(agencyName(st?.agency))} · ${hhmm(now())}</small></div><span class="chip ${l.devOk ? 'ok' : 'warn'}">${l.devOk ? 'Approuvé' : 'En attente'}</span></div>
      <ol class="cx-lg-track"><li class="done"><i>${ic('check', 'sm')}</i><span>Demande envoyée <small class="num">${esc(l.devReq || '')}</small></span></li><li class="${l.devOk ? 'done' : 'cur'}"><i>${l.devOk ? ic('check', 'sm') : '2'}</i><span>Approbation par ${esc(mgr)}</span></li><li class="${l.devOk ? 'cur' : ''}"><i>3</i><span>Appareil ajouté à votre compte</span></li></ol>
      ${l.info && !l.devOk ? `<p class="cx-lg-help warn" role="status">${esc(l.info)}</p>` : ''}
      ${l.devOk ? '<button class="btn dark block" data-a="k_lDevNext" data-enter>Continuer</button>' : `<button class="btn dark block" data-a="k_lDevCheck" data-enter>Vérifier l’approbation</button><button class="cx-lg-demolink" data-a="k_lDevOk">Démo : approuver en tant que ${esc(mgr)}</button>`}`;
  } else if (step === 3) {
    back = sp === 'admin' || lgKnown(em) && !l.devReq ? 2 : 6;
    const fac = sp === 'admin' ? (l.fac || 'key') : 'bio';
    title = sp === 'admin' ? 'Clé ou biométrie' : 'Biométrie'; sub = sp === 'admin' ? 'Dernier facteur : votre clé de sécurité, ou votre visage ou empreinte.' : 'Dernier facteur : votre visage ou votre empreinte. Le code PIN reste possible.';
    body = (sp === 'admin' ? `<div class="cx-seg" role="radiogroup" aria-label="Dernier facteur">${[['key', 'lock', 'Clé de sécurité'], ['bio', 'eye', 'Biométrie']].map(([v, i, t]) => `<button role="radio" aria-checked="${fac === v}" data-a="k_lFac" data-v="${v}" ${l.keyPh ? 'disabled' : ''}>${ic(i, 'sm')}${t}</button>`).join('')}</div>` : '') +
      (fac === 'key' ? `<div class="cx-lg-key${l.keyPh ? ' is-touch' : ''}" aria-live="polite"><span class="cx-lg-keyic">${ic('lock', 'lg')}</span><b>${l.keyPh ? 'Touchez votre clé…' : 'Insérez votre clé de sécurité'}</b><small>Clé FIDO2 enrôlée · YubiKey 5C · n° ••42</small></div><button class="btn dark block" data-a="k_lKey" data-enter ${l.keyPh ? 'disabled' : ''}>${l.keyPh ? 'Lecture de la clé…' : 'Utiliser ma clé'}</button>`
        : bioPanelHTML('control', sp === 'admin' ? 'Confirmez votre identité pour ouvrir GOZEN Admin.' : 'Confirmez votre identité pour ouvrir GOZEN Agent.', true));
  } else if (step === 4) {
    title = 'Ouverture de poste'; sub = 'Choisissez où vous travaillez aujourd’hui. Votre poste apparaît dans la file d’accueil.';
    const agId = l.shAg || st?.agency; const posts = (S.posts || []).filter(p => p.agency === agId && p.status === 'active'); const cash = lgCashRole(st);
    body = `<fieldset class="cx-lg-fs"><legend>Agence</legend><div class="cx-lg-opts" role="radiogroup" aria-label="Agence">${S.agencies.map(a => { const mine = a.id === st?.agency; return `<button class="cx-lg-opt" role="radio" aria-checked="${agId === a.id}" data-a="k_lShAg" data-v="${a.id}" ${mine ? '' : 'disabled'}><b>${esc(a.name.replace('Agence ', ''))}</b><small>${mine ? esc(a.hours) : 'Non habilité'}</small></button>`; }).join('')}</div></fieldset>
      <fieldset class="cx-lg-fs"><legend>Poste du jour</legend><div class="cx-lg-opts" role="radiogroup" aria-label="Poste du jour">${posts.map(p => `<button class="cx-lg-opt" role="radio" aria-checked="${l.shPost === p.id}" data-a="k_lShPost" data-v="${p.id}"><b>${esc(p.name)}</b><small>${(POST_FN[p.fn] || p.fn) === p.name ? '' : esc(POST_FN[p.fn] || p.fn) + ' · '}${esc(p.hours)}</small></button>`).join('') || '<p class="cx-lg-help">Aucun poste ouvert dans cette agence. Prévenez votre responsable.</p>'}</div></fieldset>
      ${cash ? `<fieldset class="cx-lg-fs"><legend>Caisse</legend><div class="cx-lg-cash"><span>Fond de caisse prévu</span><b class="num">${fcfa(LG_FLOAT)}</b></div>
      <div class="field"><label for="k-shc">Fond compté (FCFA)</label><input id="k-shc" class="input num" inputmode="numeric" data-bind="ui.control.login.shCount" data-live value="${esc(l.shCount || '')}" placeholder="${fmt(LG_FLOAT)}"></div>
      ${(() => { const c = Number(String(l.shCount || '').replace(/\s/g, '')); return String(l.shCount || '').trim() && c !== LG_FLOAT ? `<div class="field"><label for="k-shn">Écart de ${fcfa(Math.abs(c - LG_FLOAT))} : expliquez</label><input id="k-shn" class="input" data-bind="ui.control.login.shNote" value="${esc(l.shNote || '')}" placeholder="Ex. billets manquants dans l’enveloppe"></div>` : ''; })()}</fieldset>` : `<p class="cx-lg-help">${ic('info', 'sm')} Votre profil ne tient pas de caisse.</p>`}
      <button class="btn dark block" data-a="k_lShift" data-enter>${ic('check', 'sm')}${cash ? 'Ouvrir mon poste et ma caisse' : 'Ouvrir mon poste'}</button><button class="cx-lg-demolink" data-a="k_lCancel">Annuler et se déconnecter</button>`;
  } else {
    title = 'Appareil et lieu'; back = 3; sub = 'Derniers contrôles avant l’ouverture de la console.';
    const chk = [['Appareil enrôlé', 'GZ-ADM-02 · ' + lgDevice()], ['Réseau', 'Réseau du siège GOZEN · VPN actif'], ['Lieu', 'Bamako, ACI 2000 · habituel'], ['Dernière connexion', 'Hier · même appareil, même lieu']];
    body = `<ul class="cx-lg-checks">${chk.map(([a, b]) => `<li>${ic('check', 'sm')}<span class="grow"><b>${a}</b><small>${esc(b)}</small></span></li>`).join('')}</ul>
      <div class="cx-lg-sess">${ic('clock', 'sm')}<div><b>Vous restez connecté</b><small>Sur cet appareil enrôlé, la session reste ouverte jusqu’à ce que vous vous déconnectiez. Les actions sensibles demandent une confirmation.</small></div></div>
      <button class="btn dark block" data-a="k_lAdmOpen" data-enter>Ouvrir la console</button>`;
  }
  const backBtn = typeof back === 'number' && back ? `<button class="cx-lg-back" data-a="k_lBack" data-v="${back}" ${l.keyPh || k.bioPhase === 'scan' ? 'disabled' : ''}>${ic('back', 'sm')}Retour</button>` : back;
  const SPX = { agent: ['GOZEN Agent', 'Le guichet GOZEN, partout à Bamako.', 'Accueil des clients et des pilotes, vente de Zen, dossiers, assistance. Vos droits sont limités à votre agence.'], admin: ['GOZEN Admin · interne', 'Le centre de pilotage de la plateforme.', 'Finances, séquestre, agents, sécurité. Accès réservé à la direction GOZEN, sur appareil enrôlé.'] }[sp];
  const live = S.missions.filter(m => ACTIVE.includes(m.status));
  return `<div class="cx-login" data-space="${sp}">
  <section class="cx-login-art" aria-hidden="true">
    <div class="cx-login-map">${mapSVG({ key: 'login', theme: 'dark', noZoomUI: true, fleet: fleetPool().filter(p => p.online || activeOf(p.id)).map(p => { const m = activeOf(p.id); const pos = m ? posOf(m) : p.pos; return { id: m ? m.id : p.id, x: pos.x, y: pos.y, color: m ? '#FF4D5E' : '#8A97AD' }; }), routes: live, agencies: true, pad: [90, 40, 220, 40] })}</div>
    <div class="cx-login-veil"></div>
    <div class="cx-login-top">${logoFull(30, 'white')}<div><b>${sp === 'admin' ? 'Admin' : 'Agent'}</b><span>${sp === 'admin' ? 'Application interne' : 'Agences GOZEN'}</span></div></div>
    <div class="cx-login-copy"><span class="cx-login-kick">${SPX[0]}</span><h1>${SPX[1]}</h1><p>${SPX[2]}</p>
      <div class="cx-login-stats"><div><b class="num">${S.missions.filter(m => m.status !== 'done' && m.status !== 'cancelled').length}</b><span>missions ouvertes</span></div><div><b class="num">${fleetPool().filter(p => p.online).length}</b><span>pilotes en ligne</span></div><div><b class="num">${S.agencies.length}</b><span>agences à Bamako</span></div></div></div>
    <div class="cx-login-foot"><span>${ic('lock', 'sm')}Chiffrement TLS 1.3</span><span>${ic('shield', 'sm')}${sp === 'admin' ? 'Clé physique ou biométrie' : 'Code et biométrie'}</span><span>${ic('eye', 'sm')}Actions journalisées</span></div>
  </section>
  <section class="cx-login-form"><div class="cx-login-box" data-step="${view || step}">
    ${view ? '' : `<ol class="cx-steps" aria-label="Progression de la connexion">${steps.map(([, s], i) => `<li class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"${i === idx ? ' aria-current="step"' : ''}><i>${i < idx ? ic('check', 'sm') : i + 1}</i><span>${s}</span></li>`).join('')}</ol>`}
    <div class="cx-lg-head">${backBtn}${view ? '' : `<span class="cx-lg-count">Étape ${idx + 1} sur ${steps.length}</span>`}</div>
    <h2 tabindex="-1" id="k-lg-title">${title}</h2><p class="cx-login-sub">${sub}${step > 1 && em && !view ? ` <span class="cx-lg-who">${esc(em)}</span>` : ''}</p>
    ${l.err && !(step === 1 && !view && st && st.locked) ? `<div class="err" id="k-err" role="alert">${ic('alert', 'sm')}<span>${esc(l.err)}</span></div>` : ''}${body}
    <p class="cx-login-legal">Maquette · données simulées. Aucun mot de passe, SMS ni identifiant réel n’est transmis.</p>${akenCredit()}</div></section></div>`;
}

/* ---------- pages ---------- */
const PAGES = {};

PAGES.a_home = () => {
  const agId = K().role === 'admin' ? 'AG-ACI' : K().agency; const ag = byId(S.agencies, agId);
  const sales = S.tx.filter(t => t.type === 'zen_buy' && t.by && now() - t.ts < 86400000);
  const pend = S.partners.filter(p => p.status === 'pending' && inScope(p.agency));
  const live = S.missions.filter(m => ACTIVE.includes(m.status) && (K().role === 'admin' || (m.partnerId && inScope(byId(S.partners, m.partnerId)?.agency))));
  const motos = S.motos.filter(m => inScope(m.agency));
  const appts = S.appts.filter(a => inScope(a.agency) && isToday(a.ts)).sort((a, b) => a.ts - b.ts);
  const disp = S.disputes.filter(d => ['open', 'review'].includes(d.status) && inScope(d.agency));
  return head(esc(ag.name), `Bonjour ${currentActor().name.split(' ')[0]}, ${dayLong()}`, `${demoNote}<button class="btn light sm" data-a="k_page" data-p="a_flow">${ic('desk', 'sm')}Mon guichet</button><button class="btn primary sm" data-a="k_page" data-p="a_zen">${ic('wallet', 'sm')}Vendre des Zen</button>`) +
    kpis([kc('Dossiers à vérifier', pend.length, { ico: 'idcard', sub: 'dans votre périmètre', tone: pend.length ? 'warn' : '' }),
      kc('Ventes de Zen aujourd’hui', fcfa(sales.reduce((s, t) => s + t.fcfa, 0)), { ico: 'wallet', sub: sales.length + ' opérations', spark: ecoSpark('zen', 14, ecoAgShare(agId)), sparkTone: 'champ' }),
      kc('Litiges ouverts', disp.length, { ico: 'scale', sub: 'à traiter au guichet', tone: disp.length ? 'bad' : '' }),
      kc('Missions en cours', live.length, { ico: 'navi', sub: 'dans votre périmètre', spark: ecoSpark('rides', 14, ecoAgShare(agId)), sparkTone: 'ok' }),
      kc('Motos disponibles', `${motos.filter(m => m.status === 'available').length}<small> / ${motos.length}</small>`, { ico: 'moto', sub: motos.filter(m => m.status === 'maintenance').length + ' en maintenance' })]) +
    `<div class="cx-grid g-21">
      <div class="cx-col">${panel('File d’attente du guichet', queueTable(), { flush: true, right: `<span class="chip off num">${queueRows().length} demandes</span>` })}
      ${panel('Agenda du jour', appts.length ? `<div class="cx-agenda">${appts.map(a => `<div class="cx-ag-i ${a.status}"><b class="num">${hhmm(a.ts)}</b><i></i><div class="grow"><b>${esc(a.who)}</b><span>${esc(a.kind)} · ${esc(agencyName(a.agency))}</span></div>${a.status === 'planned' ? `<button class="btn xs light" data-a="k_apptDone" data-id="${a.id}">Marquer reçu</button>` : `<span class="chip ${a.status === 'done' ? 'ok' : 'bad'}">${a.status === 'done' ? 'Reçu' : 'Absent'}</span>`}</div>`).join('')}</div>` : cxEmpty('clock', 'Aucun rendez-vous aujourd’hui', 'Les vérifications planifiées depuis Inscription pilote apparaissent ici.'), { right: `<button class="cx-link" data-a="k_page" data-p="a_onboard">Planifier</button>` })}</div>
      <div class="cx-col">${panel('Votre secteur', `<div class="cx-mapbox" style="height:230px">${mapSVG({ theme: isDark() ? 'dark' : 'light', fleet: fleetMarkers(null, K().role === 'admin' ? null : K().agency), focus: [ZONES[ag.zone]], aspect: 1.55, pxWidth: 420, agencies: true })}</div>`, { flush: true, right: `<span class="cx-live"><i></i>${fleetPool().filter(p => p.online).length} en ligne</span>` })}
      ${panel('Mes dernières opérations', timeline(S.audit.filter(a => a.who === currentActor().name).slice(0, 6).map(a => ({ ts: a.ts, t: a.action, s: a.target, tone: 'ok' }))) || cxEmpty('receipt', 'Aucune opération aujourd’hui', 'Vos ventes, encaissements et clôtures s’afficheront ici, à votre nom.'))}</div></div>`;
};
function timeline(items) { return items.length ? `<ol class="cx-tl">${items.map(i => `<li class="t-${i.tone || 'off'}"><i></i><div class="grow"><b>${esc(i.t)}</b><span>${esc(i.s)}</span></div><time class="num">${hhmm(i.ts)}</time></li>`).join('')}</ol>` : ''; }
function queueRows(withVisits = true) {
  return [...(withVisits ? S.visits.filter(v => ['waiting', 'escalated'].includes(v.status) && inScope(v.agency)).map(v => ({ visit: true, t: v.status === 'escalated' ? 'Transmis' : 'Accueil', tone: v.status === 'escalated' ? 'warn' : 'info', who: v.name, ref: v.no, ts: v.ts, a: `<button class="btn xs dark" data-a="k_page" data-p="a_desk">${v.status === 'escalated' ? 'Reprendre' : 'Prendre en charge'}</button>` })) : []), ...S.partners.filter(p => p.status === 'pending' && inScope(p.agency)).map(p => ({ t: 'Activation', tone: 'info', who: p.name, ref: p.id, ts: p.joined, a: `<button class="btn xs dark" data-a="k_open" data-t="dossier" data-id="${p.id}">Vérifier</button>` })),
  ...S.rechargeReq.filter(r => r.status === 'pending' && inScope(r.agency)).map(r => ({ t: 'Recharge Zen', tone: 'champ', who: byId(S.partners, r.partnerId).name, ref: r.id, ts: r.ts, a: `<button class="btn xs primary" data-a="k_page" data-p="a_zen">Encaisser</button>` })),
  ...S.rentals.filter(r => r.status === 'pending' && inScope(byId(S.partners, r.partnerId)?.agency)).map(r => ({ t: 'Location moto', tone: 'off', who: byId(S.partners, r.partnerId).name, ref: r.id, ts: r.start, a: `<button class="btn xs dark" data-a="k_page" data-p="a_motos">Traiter</button>` })),
  ...S.disputes.filter(d => d.status === 'open' && inScope(d.agency)).map(d => ({ t: 'Litige', tone: 'bad', who: byId(S.clients, d.clientId)?.name || '—', ref: d.id, ts: d.ts, a: `<button class="btn xs dark" data-a="k_open" data-t="dispute" data-id="${d.id}">Instruire</button>` })),
  ...S.parcels.filter(p => p.status === 'stored' && inScope(p.agency)).map(p => ({ t: 'Colis déposé', tone: 'warn', who: byId(S.clients, p.clientId)?.name || '—', ref: p.id, ts: p.ts, a: `<button class="btn xs light" data-a="k_page" data-p="a_desk">Expédier</button>` }))].sort((a, b) => b.ts - a.ts);
}
function queueTable(rows = queueRows()) {
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Demande</th><th>Personne</th><th>Référence</th><th>Reçue</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td><span class="chip ${r.tone}">${r.t}</span></td><td><b>${esc(r.who)}</b></td><td class="num muted">${r.ref}</td><td class="muted">${when(r.ts)}</td><td class="r">${r.a}</td></tr>`).join('') || emptyRow(5, 'Aucune demande en attente. Les nouveaux dossiers, recharges et litiges arrivent ici.')}</tbody></table></div>`;
}

/* ----- accueil guichet : clients, commandes, accès, dépôt de colis ----- */
PAGES.a_desk = () => {
  const k = K(); const tab = k.deskTab || 'queue'; const q = (k.deskQ || '').toLowerCase().trim();
  const cl = k.deskClient && byId(S.clients, k.deskClient);
  const found = q.length > 1 ? S.clients.filter(c => c.name.toLowerCase().includes(q) || (c.phone || "").replace(/\D/g, '').includes(q.replace(/\D/g, '') || '§')).slice(0, 6) : [];
  const nWait = S.visits.filter(v => ['waiting', 'escalated'].includes(v.status) && v.agency === myAgency()).length;
  const agSel = k.role === 'admin' ? `<select class="input sm" aria-label="Agence" data-bind="ui.control.cashAg">${S.agencies.map(a => `<option value="${a.id}" ${myAgency() === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>` : '';
  const tabs = `${agSel}<button class="btn light sm" data-a="k_qrOpen">${ic('shield', 'sm')}Vérifier un QR</button><div class="seg"><button data-a="k_deskTab" data-v="queue" aria-pressed="${tab === 'queue'}">Arrivées et file${nWait ? ` <span class="num">${nWait}</span>` : ''}</button><button data-a="k_deskTab" data-v="client" aria-pressed="${tab === 'client'}">Client au guichet</button><button data-a="k_deskTab" data-v="parcel" aria-pressed="${tab === 'parcel'}">Dépôt de colis</button></div>`;
  let body = '';
  if (tab === 'queue') body = deskQueue();
  else if (tab === 'client') {
    const o = k.order || (k.order = { svc: 'colis', from: byId(S.agencies, myAgency())?.zone || 'aci', to: '', pay: 'cash', note: '' });
    const qt = o.to && o.to !== o.from ? quote(o.svc, o.from, o.to) : null;
    const orders = cl ? S.missions.filter(m => m.clientId === cl.id).slice(0, 6) : [];
    body = `<div class="cx-grid g-12">
      <div class="cx-col">${panel('Identifier le client', `<div class="field"><label for="k-dq">Nom ou numéro de téléphone</label><input id="k-dq" class="input" data-bind="ui.control.deskQ" data-live value="${esc(k.deskQ || '')}" placeholder="Ex. Aminata ou 76 12"></div>
        ${found.length && !cl ? `<div class="cx-list">${found.map(c => `<button class="cx-li" data-a="k_deskSel" data-id="${c.id}"><span class="avatar sm">${initials(c.name)}</span><span class="grow"><b>${esc(c.name)}</b><span>${esc(c.phone)} · ${zoneName(c.zone)}</span></span><span class="chip ${chipStatus[c.status][1]}">${chipStatus[c.status][0]}</span></button>`).join('')}</div>` : ''}
        ${cl ? `<div class="cx-idcard"><span class="avatar">${initials(cl.name)}</span><div class="grow"><b>${esc(cl.name)}</b><span>${esc(cl.phone)} · ${zoneName(cl.zone)}</span><span>${cl.orders} commandes · niveau ${tierOf(cl.points).n}</span></div><span class="chip ${chipStatus[cl.status][1]}">${chipStatus[cl.status][0]}</span></div>
          <div class="cx-actions"><button class="btn xs light" data-a="k_open" data-t="client" data-id="${cl.id}">Fiche complète</button><button class="btn xs light" data-a="k_deskSel" data-id="">Changer de client</button></div>` : !found.length ? '<div class="cx-empty">Recherchez le client présent au guichet pour consulter ses commandes, en créer une ou réinitialiser son accès.</div>' : ''}`)}
        ${cl ? panel('Réinitialiser l’accès', `<p class="cx-note">Le client a perdu l’accès à son compte (téléphone changé, code oublié). Vérifiez une pièce d’identité originale avant de réinitialiser.</p>
          <div class="field"><label for="k-dpid">Pièce présentée</label><select id="k-dpid" class="input" data-bind="ui.control.deskPiece">${['Carte nationale d’identité', 'Passeport', 'Carte NINA', 'Permis de conduire'].map(x => `<option ${k.deskPiece === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
          <label class="cx-check"><input type="checkbox" data-bind="ui.control.deskIdOk" ${k.deskIdOk ? 'checked' : ''}> J’ai comparé la photo et le nom de la pièce avec le compte</label>
          <button class="btn dark sm" data-a="k_deskReset" data-id="${cl.id}" style="margin-top:12px">${ic('refresh', 'sm')}Réinitialiser et envoyer un code par SMS</button>`) : ''}</div>
      <div class="cx-col">${panel('Créer une commande au guichet', `${!cl ? '<div class="cx-hint">' + ic('info', 'sm') + '<span>Identifiez d’abord le client : la commande sera rattachée à son compte et visible dans son application.</span></div>' : ''}
        <div class="cx-form2"><div class="field"><label for="k-osvc">Service</label><select id="k-osvc" class="input" data-bind="ui.control.order.svc">${Object.entries(SERVICES).filter(([s]) => s !== 'perso').map(([s, v]) => `<option value="${s}" ${o.svc === s ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="k-opay">Paiement</label><select id="k-opay" class="input" data-bind="ui.control.order.pay"><option value="cash" ${o.pay === 'cash' ? 'selected' : ''}>Espèces au guichet</option><option value="orange" ${o.pay === 'orange' ? 'selected' : ''}>Orange Money</option><option value="moov" ${o.pay === 'moov' ? 'selected' : ''}>Moov Money</option></select></div>
        <div class="field"><label for="k-ofrom">Collecte</label><select id="k-ofrom" class="input" data-bind="ui.control.order.from">${Object.entries(ZONES).map(([z, v]) => `<option value="${z}" ${o.from === z ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="k-oto">Destination</label><select id="k-oto" class="input" data-bind="ui.control.order.to"><option value="">Choisir…</option>${Object.entries(ZONES).filter(([z]) => S.settings.served[z] !== false).map(([z, v]) => `<option value="${z}" ${o.to === z ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div></div>
        <div class="field"><label for="k-onote">Consignes pour le pilote</label><input id="k-onote" class="input" data-bind="ui.control.order.note" value="${esc(o.note)}" placeholder="Ex. remettre à l’accueil, appeler avant"></div>
        <div class="cx-quote">${qt ? `<div><span>Distance</span><b class="num">${km(qt.km)}</b></div><div><span>Prise en charge</span><b class="num">${fcfa(qt.base)}</b></div><div><span>Distance</span><b class="num">${fcfa(qt.dist)}</b></div>${qt.urgent ? `<div><span>Express</span><b class="num">${fcfa(qt.urgent)}</b></div>` : ''}<div class="tot"><span>Total à payer</span><b class="num">${fcfa(qt.total)}</b></div>` : '<span class="muted small">Choisissez une destination pour calculer le prix.</span>'}</div>
        <button class="btn primary block" data-a="k_deskOrder" ${!cl || !qt ? 'disabled' : ''}>Confirmer la commande${qt ? ' · ' + fcfa(qt.total) : ''}</button>`)}
        ${cl ? panel('Commandes du client', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Mission</th><th>Trajet</th><th>Statut</th><th class="r">Prix</th><th></th></tr></thead><tbody>${orders.map(m => `<tr><td class="num"><b>${m.id}</b><br><span class="tiny muted">${dmy(m.createdAt)} ${hhmm(m.createdAt)}</span></td><td>${routeTxt(m.from, m.to)}</td><td>${mChip(m.status)}</td><td class="r">${fcfa(m.price)}</td><td class="r"><button class="btn xs light" data-a="k_open" data-t="mission" data-id="${m.id}">Détail</button></td></tr>`).join('') || emptyRow(5, 'Aucune commande pour ce client.')}</tbody></table></div>`, { flush: true }) : ''}</div></div>`;
  } else {
    const pc = k.parcel || (k.parcel = { clientId: '', name: '', phone: '', to: '', desc: '', weight: '1' });
    const list = S.parcels.filter(p => inScope(p.agency));
    const pst = { stored: ['En agence', 'warn'], sent: ['Expédié', 'ok'], picked: ['Retiré', 'off'] };
    body = `<div class="cx-grid g-12"><div class="cx-col">${panel('Enregistrer un dépôt', `<div class="field"><label for="k-pcl">Expéditeur</label><select id="k-pcl" class="input" data-bind="ui.control.parcel.clientId"><option value="">Choisir le client…</option>${S.clients.filter(c => c.status === 'active').map(c => `<option value="${c.id}" ${pc.clientId === c.id ? 'selected' : ''}>${esc(c.name)} · ${esc(c.phone)}</option>`).join('')}</select></div>
      <div class="cx-form2"><div class="field"><label for="k-pn">Destinataire</label><input id="k-pn" class="input" data-bind="ui.control.parcel.name" value="${esc(pc.name)}" placeholder="Nom complet"></div><div class="field"><label for="k-pp">Téléphone du destinataire</label><input id="k-pp" class="input num" data-bind="ui.control.parcel.phone" value="${esc(pc.phone)}" placeholder="+223 …"></div>
      <div class="field"><label for="k-pto">Quartier de livraison</label><select id="k-pto" class="input" data-bind="ui.control.parcel.to"><option value="">Choisir…</option>${Object.entries(ZONES).map(([z, v]) => `<option value="${z}" ${pc.to === z ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div><div class="field"><label for="k-pw2">Poids (kg)</label><input id="k-pw2" class="input num" inputmode="decimal" data-bind="ui.control.parcel.weight" value="${esc(pc.weight)}"></div></div>
      <div class="field"><label for="k-pd">Contenu déclaré</label><input id="k-pd" class="input" data-bind="ui.control.parcel.desc" value="${esc(pc.desc)}" placeholder="Ex. documents, vêtements, pièce détachée"></div>
      <div class="cx-hint">${ic('info', 'sm')}<span>Contrôlez visuellement le contenu. Les produits interdits (liquides inflammables, espèces, médicaments sans ordonnance) sont refusés.</span></div>
      <button class="btn primary block" data-a="k_parcel" style="margin-top:12px">${ic('box', 'sm')}Enregistrer et imprimer l’étiquette</button>`)}</div>
      <div class="cx-col">${panel('Colis déposés dans l’agence', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Dépôt</th><th>Expéditeur</th><th>Destinataire</th><th>Statut</th><th></th></tr></thead><tbody>${list.map(p => `<tr><td class="num"><b>${p.id}</b><br><span class="tiny muted">${when(p.ts)} · ${String(p.weight).replace('.', ',')} kg</span></td><td>${esc(byId(S.clients, p.clientId)?.name || '—')}</td><td>${esc(p.rec.name)}<br><span class="tiny muted">${zoneName(p.to)}</span></td><td><span class="chip ${pst[p.status][1]}">${pst[p.status][0]}</span></td><td class="r"><div class="cx-actions end">${p.status === 'stored' ? `<button class="btn xs dark" data-a="k_parcelSend" data-id="${p.id}">Expédier</button>` : ''}<button class="btn xs light" data-a="k_receipt" data-k="parcel" data-id="${p.id}" aria-label="Étiquette ${p.id}">${ic('printer', 'sm')}</button></div></td></tr>`).join('') || emptyRow(5, 'Aucun colis en agence.')}</tbody></table></div>`, { flush: true })}</div></div>`;
  }
  return head('Accueil clients', `${esc(agencyName(myAgency()))} · arrivées, file d’attente, commandes, accès au compte et dépôt de colis`, tabs) + body;
};

/* ----- accueil physique : arrivée, ticket, file, prise en charge, transmission, clôture, reçu ----- */
const V_ST = { waiting: ['En attente', 'warn'], serving: ['En cours', 'info'], escalated: ['Transmis', 'bad'], closed: ['Clôturé', 'ok'] };
const myStaffId = () => (S.staff || []).find(x => x.email === K().email)?.id;
function deskDefaultPost(v) {
  const posts = S.posts.filter(p => p.agency === v.agency && p.status === 'active'); const busy = id => S.visits.some(x => x.status === 'serving' && x.post === id);
  const free = posts.filter(p => !busy(p.id)); const mine = free.find(p => p.agentId && p.agentId === myStaffId() && p.fn === DESK_QUEUE[v.reason]);
  return (mine || free.find(p => p.fn === DESK_QUEUE[v.reason]) || free.find(p => p.agentId === myStaffId()) || free[0] || {}).id || '';
}
function visitRow(v) {
  const prio = DESK_PRIO[v.prio]; const [stL, stT] = V_ST[v.status]; const post = v.post && byId(S.posts, v.post); const agent = post?.agentId && (S.staff || []).find(x => x.id === post.agentId);
  const posts = S.posts.filter(p => p.agency === v.agency && p.status === 'active'); const busy = id => S.visits.some(x => x.status === 'serving' && x.post === id);
  const sel = getPath(S, 'ui.control.vpost.' + v.id) || deskDefaultPost(v);
  let act = '';
  if (['waiting', 'escalated'].includes(v.status)) act = `<select class="input sm" aria-label="Poste pour ${v.no}" data-bind="ui.control.vpost.${v.id}">${posts.map(p => `<option value="${p.id}" ${sel === p.id ? 'selected' : ''} ${busy(p.id) ? 'disabled' : ''}>${esc(p.name)}${busy(p.id) ? ' (occupé)' : ''}</option>`).join('') || '<option value="">Aucun poste ouvert</option>'}</select><button class="btn xs dark" data-a="k_vTake" data-id="${v.id}" ${sel ? '' : 'disabled'}>${v.status === 'escalated' ? 'Reprendre' : 'Prendre en charge'}</button>`;
  else if (v.status === 'serving') act = `${v.personId ? `<button class="btn xs light" data-a="k_vFiche" data-id="${v.id}">Ouvrir la fiche</button>` : ''}<button class="btn xs light" data-a="k_vOpen" data-id="${v.id}" data-m="escalate">Transmettre</button><button class="btn xs primary" data-a="k_vOpen" data-id="${v.id}" data-m="close">Clôturer</button>`;
  else act = `<button class="btn xs light" data-a="k_vReceipt" data-id="${v.id}">${ic('printer', 'sm')}Reçu ${v.receipt}</button>`;
  const meta = v.status === 'waiting' ? `Arrivé à ${hhmm(v.ts)} · attente estimée ≈ ${v.est || deskWaitEst(v)} min` : v.status === 'serving' ? `${post ? esc(post.name) : '—'}${agent ? ' · ' + esc(agent.name) : ''} · depuis ${hhmm(v.startedTs)}` : v.status === 'escalated' ? `Transmis à ${esc(v.escalation.to)} : ${esc(v.escalation.note)}` : `${DESK_ISSUE[v.issue]} · ${hhmm(v.ts)} à ${hhmm(v.closedTs)}`;
  return `<div class="cx-vt s-${v.status}"><b class="cx-vt-no num">${v.no}</b><div class="cx-vt-m"><div class="row"><b>${esc(v.name)}</b><span class="tiny muted">${v.kind === 'partner' ? 'pilote' : 'client'}</span>${v.prio !== 'normal' ? `<span class="chip ${prio[1]}">${prio[0]}</span>` : ''}<span class="chip ${stT}">${stL}</span></div><span class="small muted">${DESK_REASONS[v.reason]} · ${meta}</span></div><div class="cx-vt-a">${act}</div></div>`;
}
function deskQueue() {
  const k = K(); const ag = myAgency(); const vd = k.vd || (k.vd = { kind: 'client', q: '', personId: '', name: '', reason: 'assist', prio: 'normal' });
  const all = S.visits.filter(v => v.agency === ag); const today = all.filter(v => isToday(v.ts));
  const wait = all.filter(v => v.status === 'waiting').sort(deskOrder), srv = all.filter(v => v.status === 'serving'), esc2 = all.filter(v => v.status === 'escalated'), done = today.filter(v => v.status === 'closed');
  const avg = done.length ? Math.round(done.reduce((s, v) => s + ((v.startedTs || v.closedTs) - v.ts) / 60000, 0) / done.length) : 0;
  const q = (vd.q || '').toLowerCase().trim(); const dig = q.replace(/\D/g, '') || '§';
  const found = !vd.personId && q.length > 1 ? (vd.kind === 'partner' ? S.partners.filter(p => inScope(p.agency)) : S.clients).filter(c => c.name.toLowerCase().includes(q) || String(c.phone || '').replace(/\D/g, '').includes(dig)).slice(0, 5) : [];
  const chosen = vd.personId && byId(vd.kind === 'partner' ? S.partners : S.clients, vd.personId);
  const seg = (a, key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${vd[key] === v}">${l}</button>`).join('')}</div>`;
  const order = [...srv, ...esc2, ...wait], closed = done.sort((a, b) => b.closedTs - a.closedTs);
  return kpis([kc('En attente', wait.length, { ico: 'clock', tone: wait.length > 3 ? 'warn' : '', sub: wait.some(v => v.prio !== 'normal') ? 'dont des priorités' : 'file ordinaire' }), kc('En traitement', srv.length, { ico: 'desk', sub: `${S.posts.filter(p => p.agency === ag && p.status === 'active').length} postes ouverts` }), kc('Transmis au responsable', esc2.length, { ico: 'alert', tone: esc2.length ? 'bad' : '' }), kc('Clôturés aujourd’hui', done.length, { ico: 'check', tone: 'ok' }), kc('Attente moyenne', avg ? avg + ' min' : '—', { ico: 'clock', sub: 'avant prise en charge' })]) +
    `<div class="cx-grid g-12"><div class="cx-col">${panel('Enregistrer une arrivée', `
      <div class="field"><label>Qui se présente ?</label>${seg('k_vKind', 'kind', [['client', 'Client'], ['partner', 'Pilote']])}</div>
      ${chosen ? `<div class="cx-idcard"><span class="avatar">${initials(chosen.name)}</span><div class="grow"><b>${esc(chosen.name)}</b><span>${esc(chosen.phone)}</span></div><button class="btn xs light" data-a="k_vPick" data-id="">Changer</button></div>` : `<div class="field"><label for="k-vq">Rechercher ${vd.kind === 'partner' ? 'un pilote' : 'un client'} (nom ou téléphone)</label><input id="k-vq" class="input" data-bind="ui.control.vd.q" data-live value="${esc(vd.q)}" placeholder="Ex. Aminata ou 76 12"></div>
        ${found.length ? `<div class="cx-list">${found.map(c => `<button class="cx-li" data-a="k_vPick" data-id="${c.id}"><span class="avatar sm">${initials(c.name)}</span><span class="grow"><b>${esc(c.name)}</b><span>${esc(c.phone)}</span></span></button>`).join('')}</div>` : ''}
        <div class="field"><label for="k-vn">Ou nom d’une personne non inscrite</label><input id="k-vn" class="input" data-bind="ui.control.vd.name" value="${esc(vd.name)}" placeholder="Prénom et nom"></div>`}
      <div class="field"><label for="k-vr">Motif de la visite</label><select id="k-vr" class="input" data-bind="ui.control.vd.reason">${Object.entries(DESK_REASONS).map(([v, l]) => `<option value="${v}" ${vd.reason === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>Priorité</label>${seg('k_vPrio', 'prio', Object.entries(DESK_PRIO).map(([v, p]) => [v, p[0]]))}</div>
      ${K().vErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(K().vErr)}</div>` : ''}
      <button class="btn primary block" data-a="k_vCheckIn">${ic('plus', 'sm')}Délivrer un ticket</button><p class="cx-note">Ticket numéroté dans la file de ${esc(agencyName(ag))}. Attente estimée selon les postes ouverts. Les priorités passent devant.</p>`)}
      ${panel('Autres demandes de l’agence', queueTable(queueRows(false)), { flush: true, right: `<span class="chip off num">${queueRows(false).length}</span>` })}</div>
    <div class="cx-col">${panel('File d’accueil', order.length ? `<div class="cx-vts">${order.map(visitRow).join('')}</div>` : cxEmpty('users', 'Personne n’attend', 'Enregistrez l’arrivée d’un client ou d’un pilote pour lui délivrer un ticket.'), { flush: true, right: `<span class="chip off num">${order.length} ticket${order.length > 1 ? 's' : ''}</span>` })}
      ${closed.length ? panel('Clôturés aujourd’hui', `<div class="cx-vts">${closed.map(visitRow).join('')}</div>`, { flush: true }) : ''}</div></div>`;
}

/* ----- inscription pilote au guichet et rendez-vous ----- */
PAGES.a_onboard = () => {
  const k = K(); const ob = k.ob || (k.ob = { name: '', phone: '', zone: byId(S.agencies, myAgency())?.zone || 'aci', vtype: 'perso' });
  const cur = k.obId && byId(S.partners, k.obId);
  const appts = S.appts.filter(a => inScope(a.agency)).sort((a, b) => a.ts - b.ts);
  const slots = ['09:00', '09:30', '10:00', '11:00', '14:00', '15:30', '16:30'];
  const pendP = S.partners.filter(p => p.status === 'pending' && inScope(p.agency));
  const scanned = cur ? Object.keys(DOC_TYPES).filter(d => cur.docs[d] && cur.docs[d] !== 'missing').length : 0;
  return head('Inscription pilote au guichet', 'Démarrez un dossier pour une personne présente, numérisez ses documents, planifiez la vérification') +
    `<div class="cx-grid g-12"><div class="cx-col">${!cur ? panel('Nouveau dossier', `<div class="cx-form2"><div class="field"><label for="k-obn">Nom complet</label><input id="k-obn" class="input" data-bind="ui.control.ob.name" value="${esc(ob.name)}" placeholder="Prénom et nom"></div>
      <div class="field"><label for="k-obp">Téléphone</label><input id="k-obp" class="input num" data-bind="ui.control.ob.phone" value="${esc(ob.phone)}" placeholder="+223 …"></div>
      <div class="field"><label for="k-obz">Quartier d’activité</label><select id="k-obz" class="input" data-bind="ui.control.ob.zone">${Object.entries(ZONES).map(([z, v]) => `<option value="${z}" ${ob.zone === z ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="k-obv">Véhicule</label><select id="k-obv" class="input" data-bind="ui.control.ob.vtype"><option value="perso" ${ob.vtype === 'perso' ? 'selected' : ''}>Moto personnelle</option><option value="location" ${ob.vtype === 'location' ? 'selected' : ''}>Location d’une moto GOZEN</option></select></div></div>
      <button class="btn dark block" data-a="k_obStart">${ic('userplus', 'sm')}Démarrer le dossier</button><p class="cx-note" style="margin-top:10px">Le futur pilote reçoit un SMS pour finaliser son profil dans GOZEN Pilote.</p>`)
    : panel(`Dossier de ${esc(cur.name)}`, `<div class="cx-progress"><div class="row between small"><span>Documents numérisés</span><b class="num">${scanned} / ${Object.keys(DOC_TYPES).length}</b></div><div class="cx-bar"><i style="width:${scanned / Object.keys(DOC_TYPES).length * 100}%"></i></div></div>
      <div class="cx-docs">${Object.entries(DOC_TYPES).map(([d, dt]) => { const st = cur.docs[d] || 'missing'; const scanning = k.scanning === d; return `<div class="cx-doc"><div class="cx-doc-th${st === 'missing' ? ' empty' : ''}">${st === 'missing' ? ic(scanning ? 'scan' : 'doc') : docThumb(d)}</div><div class="grow"><b>${esc(dt.name)}</b><span class="chip ${DOC_STATUS[st][1] || 'off'}">${scanning ? 'Numérisation…' : DOC_STATUS[st][0]}</span></div>${st === 'missing' ? `<button class="btn xs dark" data-a="k_obScan" data-k="${d}" ${k.scanning ? 'disabled' : ''}>${ic('scan', 'sm')}Scanner</button>` : ''}</div>`; }).join('')}</div>
      <div class="cx-actions" style="margin-top:14px"><button class="btn primary sm" data-a="k_open" data-t="dossier" data-id="${cur.id}" ${scanned < 4 ? 'disabled' : ''}>Passer à la vérification</button><button class="btn light sm" data-a="k_obNew">Nouveau dossier</button></div>
      <p class="cx-note">Scanner simulé : aucune image réelle n’est capturée. Les 4 documents obligatoires doivent être numérisés avant la vérification.</p>`)}
    ${panel('Dossiers ouverts dans votre agence', pendP.map(p => `<div class="cx-li static"><span class="avatar sm">${initials(p.name)}</span><span class="grow"><b>${esc(p.name)}</b><span>${Object.values(p.docs).filter(s => s === 'valid').length} / ${Object.keys(DOC_TYPES).length} documents validés · depuis ${dmy(p.joined)}</span></span>${canAccess('a_dossiers') ? `<button class="btn xs light" data-a="k_open" data-t="dossier" data-id="${p.id}">Vérifier</button>` : ''}</div>`).join('') || cxEmpty('idcard', 'Aucun dossier ouvert', 'Les dossiers démarrés au guichet ou dans GOZEN Pilote apparaissent ici.'), { right: `<span class="chip ${pendP.length ? 'warn' : 'off'} num">${pendP.length}</span>` })}
    </div><div class="cx-col">${panel('Rendez-vous de vérification', `<div class="cx-form2"><div class="field"><label for="k-apw">Pilote</label><select id="k-apw" class="input" data-bind="ui.control.apptP"><option value="">Choisir…</option>${pendP.map(p => `<option value="${p.id}" ${k.apptP === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="k-aps">Créneau aujourd’hui</label><select id="k-aps" class="input" data-bind="ui.control.apptSlot">${slots.map(s => `<option ${k.apptSlot === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div></div>
      <button class="btn light sm" data-a="k_appt">${ic('calendar', 'sm')}Planifier et prévenir par SMS</button>
      <div class="cx-agenda" style="margin-top:14px">${appts.map(a => `<div class="cx-ag-i ${a.status}"><b class="num">${isToday(a.ts) ? hhmm(a.ts) : dmy(a.ts)}</b><i></i><div class="grow"><b>${esc(a.who)}</b><span>${esc(a.kind)} · ${esc(agencyName(a.agency))}</span></div>${a.status === 'planned' ? `<button class="btn xs light" data-a="k_apptDone" data-id="${a.id}">Reçu</button><button class="btn xs light" data-a="k_apptNo" data-id="${a.id}">Absent</button>` : `<span class="chip ${a.status === 'done' ? 'ok' : 'bad'}">${a.status === 'done' ? 'Reçu' : 'Absent'}</span>`}</div>`).join('') || '<div class="cx-empty">Aucun rendez-vous.</div>'}</div>`)}</div></div>`;
};
function docThumb(kind) {
  const photo = ['cni', 'permis', 'photo'].includes(kind);
  return `<svg viewBox="0 0 64 44" width="64" height="44" aria-hidden="true"><rect x=".5" y=".5" width="63" height="43" rx="4" class="dt-bg"/><rect x="0" y="0" width="64" height="7" rx="3" class="dt-band"/>${photo ? '<rect x="5" y="12" width="15" height="19" rx="2" class="dt-ph"/><circle cx="12.5" cy="19" r="3.4" class="dt-fg"/><path d="M7 29c1.5-3.5 9.5-3.5 11 0" class="dt-fg"/>' : ''}<g class="dt-ln"><rect x="${photo ? 24 : 6}" y="13" width="${photo ? 32 : 46}" height="2.4" rx="1"/><rect x="${photo ? 24 : 6}" y="19" width="${photo ? 26 : 40}" height="2.4" rx="1"/><rect x="${photo ? 24 : 6}" y="25" width="${photo ? 30 : 50}" height="2.4" rx="1"/><rect x="6" y="35" width="52" height="2" rx="1" opacity=".6"/></g></svg>`;
}

function dossierSide() {
  const ap = S.appts.filter(a => inScope(a.agency) && isToday(a.ts)).sort((a, b) => a.ts - b.ts);
  return panel('Rendez-vous du jour', ap.map(a => `<div class="cx-ag-i ${a.status}"><b class="num">${hhmm(a.ts)}</b><i></i><div class="grow"><b>${esc(a.who)}</b><span>${esc(a.kind)}</span></div><span class="chip ${a.status === 'done' ? 'ok' : a.status === 'planned' ? 'info' : 'bad'}">${a.status === 'done' ? 'Reçu' : a.status === 'planned' ? 'Prévu' : 'Absent'}</span></div>`).join('') || cxEmpty('calendar', 'Aucun rendez-vous aujourd’hui', 'Planifiez une vérification depuis « Inscription pilote ».'), { right: canAccess('a_onboard') ? '<button class="cx-link" data-a="k_page" data-p="a_onboard">Planifier</button>' : '' }) +
    panel('Contrôle avant activation', `<ol class="cx-ctl-list">${[['idcard', 'Pièce d’identité originale', 'Photo et nom identiques au compte'], ['doc', 'Permis et justificatif de domicile', 'Lisibles, en cours de validité'], ['camera', 'Photo du pilote', 'Visage net, sans lunettes'], ['shield', 'Vérification physique', 'Cochée dans le dossier, puis clé d’accès']].map(([i, a, b]) => `<li>${ic(i, 'sm')}<span><b>${a}</b><small>${b}</small></span></li>`).join('')}</ol>`);
}
PAGES.a_dossiers = () => {
  const list = S.partners.filter(p => inScope(p.agency) && (K().f.status === 'all' ? p.status === 'pending' : true));
  const all = S.partners.filter(p => inScope(p.agency));
  const docPend = all.reduce((s, p) => s + Object.values(p.docs).filter(x => x === 'pending').length, 0);
  const seg = st => ({ valid: 'ok', pending: 'info', refused: 'bad', renew: 'warn', missing: 'off' })[st] || 'off';
  return head('Vérification des dossiers', K().role === 'admin' ? 'Toutes les agences' : `Périmètre : ${esc(agencyName(K().agency))} uniquement`, `<div class="seg"><button data-a="k_f" data-k="status" data-v="all" aria-pressed="${K().f.status === 'all'}">À traiter</button><button data-a="k_f" data-k="status" data-v="every" aria-pressed="${K().f.status !== 'all'}">Tous</button></div>`) +
    kpis([kc('Dossiers à traiter', all.filter(p => p.status === 'pending').length, { ico: 'idcard', tone: 'warn' }), kc('Documents en attente', docPend, { ico: 'doc' }), kc('Activés sur 30 jours', K().role === 'admin' ? S.agencies.reduce((s, a) => s + a.activations, 0) : byId(S.agencies, K().agency).activations, { ico: 'check', spark: serie(21, 12, 20), sparkTone: 'ok' }), kc('Délai moyen de traitement', '1 h 40', { ico: 'clock', d: '−18 min', goodDown: true, sub: 'sur 7 jours' })]) +
    `<div class="cx-grid g-21"><div class="cx-col">` + panel('', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pilote</th><th>Téléphone</th>${K().role === 'admin' ? '<th>Agence</th>' : ''}<th>Documents</th><th>En attente depuis</th><th>Statut</th><th></th></tr></thead><tbody>${list.map(p => { const v = Object.values(p.docs).filter(s => s === 'valid').length; return `<tr><td><div class="row"><span class="avatar sm">${initials(p.name)}</span><div><b>${esc(p.name)}</b><div class="tiny muted num">${p.id}</div></div></div></td><td class="num nw">${esc(p.phone)}</td>${K().role === 'admin' ? `<td>${esc(agencyName(p.agency))}</td>` : ''}<td><div class="cx-segs" title="${v} / 6 validés">${Object.keys(DOC_TYPES).map(d => `<i class="t-${seg(p.docs[d] || 'missing')}"></i>`).join('')}</div><span class="tiny muted num">${v} / 6 validés</span></td><td class="muted">${when(p.joined)}</td><td><span class="chip ${chipStatus[p.status][1]}">${chipStatus[p.status][0]}</span></td><td class="r"><button class="btn xs ${p.status === 'pending' ? 'dark' : 'light'}" data-a="k_open" data-t="dossier" data-id="${p.id}">${p.status === 'pending' ? 'Vérifier' : 'Ouvrir'}</button></td></tr>`; }).join('') || emptyRow(7, 'Aucun dossier à traiter dans votre agence. Démarrez une inscription au guichet ou depuis GOZEN Pilote.')}</tbody></table></div>
    <div class="cx-legend pad"><span><i class="t-ok"></i>Validé</span><span><i class="t-info"></i>À vérifier</span><span><i class="t-bad"></i>Refusé</span><span><i class="t-warn"></i>À renouveler</span><span><i class="t-off"></i>Non fourni</span></div>`, { flush: true }) + `</div><div class="cx-col">${dossierSide()}</div></div>`;
};

PAGES.a_zen = () => {
  const k = K(); const q = (k.f.q || '').toLowerCase();
  const found = q.length > 1 ? S.partners.filter(p => inScope(p.agency) && p.status === 'active' && (p.name.toLowerCase().includes(q) || (p.phone || "").replace(/\D/g, '').includes(q.replace(/\D/g, '') || '§'))) : [];
  const sel = k.sel && byId(S.partners, k.sel); const pack = byId(S.settings.packs, k.pack || 'p2');
  const reqs = S.rechargeReq.filter(r => r.status === 'pending' && inScope(r.agency));
  const hist = S.tx.filter(t => t.type === 'zen_buy' && t.by && (k.role === 'admin' || t.by === currentActor().name)).slice(0, 8);
  const stepH = (n, t, done) => `<div class="cx-step${done ? ' done' : ''}"><i>${done ? ic('check', 'sm') : n}</i><b>${t}</b></div>`;
  return head('Vente de Zen au guichet', 'Paiement en espèces ou Mobile Money, reçu généré automatiquement', demoNote) +
    `<div class="cx-grid g-21"><div class="cx-col">${panel('Nouvelle vente', `${stepH(1, 'Pilote', !!sel)}<div class="cx-stepb">
    <div class="field"><label for="k-q">Rechercher un pilote actif (nom ou téléphone)</label><input id="k-q" class="input" data-bind="ui.control.f.q" data-live value="${esc(k.f.q)}" placeholder="Ex. Moussa ou 76 45"></div>
    ${found.length && !sel ? `<div class="cx-list">${found.slice(0, 5).map(p => `<button class="cx-li" data-a="k_sel" data-id="${p.id}"><span class="avatar sm">${initials(p.name)}</span><span class="grow"><b>${esc(p.name)}</b><span>${esc(p.phone)} · ${esc(agencyName(p.agency))}</span></span><b class="num small">${fmt(zenAvail(p))} Zen</b></button>`).join('')}</div>` : ''}
    ${sel ? `<div class="cx-idcard"><span class="avatar">${initials(sel.name)}</span><div class="grow"><b>${esc(sel.name)}</b><span>${esc(sel.phone)} · ${esc(agencyName(sel.agency))}</span><span>Solde ${fmt(zenAvail(sel))} Zen${sel.reserved ? ` (+${sel.reserved} réservés)` : ''}</span></div><button class="btn xs light" data-a="k_sel" data-id="">Changer</button></div>` : ''}</div>
    ${sel ? `${stepH(2, 'Forfait', true)}<div class="cx-stepb"><div class="cx-packs">${S.settings.packs.map(p => `<button class="pack" role="radio" aria-checked="${pack.id === p.id}" data-a="k_pack" data-id="${p.id}"><b class="num">${p.zen}</b><span>Zen${p.bonus ? ` · dont ${p.bonus} offerts` : ''}</span><em class="num">${fcfa(p.price)}</em></button>`).join('')}</div></div>
    ${stepH(3, 'Paiement', false)}<div class="cx-stepb"><div class="field"><label for="k-pm">Paiement reçu</label><select id="k-pm" class="input" data-bind="ui.control.payMethod"><option value="Espèces" ${k.payMethod === 'Espèces' ? 'selected' : ''}>Espèces</option><option value="Orange Money" ${k.payMethod === 'Orange Money' ? 'selected' : ''}>Orange Money (marchand)</option><option value="Moov Money" ${k.payMethod === 'Moov Money' ? 'selected' : ''}>Moov Money (marchand)</option></select></div>
    <div class="cx-quote"><div><span>${pack.zen} Zen crédités à</span><b>${esc(sel.name)}</b></div><div class="tot"><span>À encaisser</span><b class="num">${fcfa(pack.price)}</b></div></div>
    <button class="btn primary block" data-a="k_sell">Encaisser ${fcfa(pack.price)} et créditer ${pack.zen} Zen</button><p class="cx-note">Confirmation par clé d’accès. La vente est enregistrée à votre nom, dans la caisse du jour, et visible par l’administration.</p></div>` : '<p class="cx-note">Recherchez un pilote actif pour commencer. Les comptes non activés ne peuvent pas acheter de Zen.</p>'}`)}</div>
    <div class="cx-col">${panel('Références à encaisser', reqs.map(r => { const p = byId(S.partners, r.partnerId), pk = byId(S.settings.packs, r.packId); return `<div class="cx-ref"><div class="row between"><b class="num">${r.id}</b><span class="tiny muted">${when(r.ts)}</span></div><div class="small">${esc(p.name)} · ${pk.zen} Zen</div><div class="row between"><b class="num">${fcfa(pk.price)}</b><button class="btn xs primary" data-a="k_cashReq" data-id="${r.id}">Encaisser et créditer</button></div></div>`; }).join('') || cxEmpty('receipt', 'Aucune référence en attente', 'Un pilote peut en créer une depuis Mes Zen, « En agence GOZEN ».'), { right: `<span class="chip ${reqs.length ? 'warn' : 'off'} num">${reqs.length}</span>` })}${panel('Forfaits de Zen', `<div class="cx-packgrid">${S.settings.packs.map(p => `<div><b class="num">${p.zen} Zen</b><span>${p.bonus ? 'dont ' + p.bonus + ' offerts' : 'sans bonus'}</span><em class="num">${fcfa(p.price)}</em></div>`).join('')}</div><p class="cx-note">Prix fixés par l’administration. Un Zen est consommé par mission acceptée.</p>`)}</div></div>
    ${panel(`Historique des ventes ${k.role === 'admin' ? '(toutes agences)' : '(vos opérations)'}`, `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Reçu</th><th>Date</th><th>Pilote</th><th>Paiement</th><th>Agent</th><th class="r">Zen</th><th class="r">Montant</th><th></th></tr></thead><tbody>${hist.map(t => `<tr><td class="num"><b>${t.ref}</b></td><td class="num">${dmy(t.ts)} ${hhmm(t.ts)}</td><td>${esc(byId(S.partners, t.partnerId)?.name)}</td><td>${esc(payParts(t.method).m)}</td><td>${esc(t.by)}</td><td class="r">${t.zen}</td><td class="r">${fcfa(t.fcfa)}</td><td class="r"><button class="btn xs light" data-a="k_receipt" data-k="tx" data-id="${t.id}" aria-label="Reçu ${t.ref}">${ic('printer', 'sm')}</button></td></tr>`).join('') || emptyRow(8, 'Aucune vente.')}</tbody></table></div>`, { flush: true, style: 'margin-top:16px' })}`;
};

/* ----- caisse du jour ----- */
function cashDay(ag) {
  const ops = S.cashOps.filter(o => o.agency === ag && isToday(o.ts));
  const float = 50000;
  const cashIn = ops.filter(o => o.dir === 'in' && o.method === 'Espèces').reduce((s, o) => s + o.amount, 0);
  const mm = ops.filter(o => o.dir === 'in' && o.method !== 'Espèces').reduce((s, o) => s + o.amount, 0);
  const out = ops.filter(o => o.dir === 'out').reduce((s, o) => s + o.amount, 0);
  const outCash = ops.filter(o => o.dir === 'out' && o.method === 'Espèces').reduce((s, o) => s + o.amount, 0);
  const closed = S.cashClosures.find(c => c.agency === ag && isToday(c.ts));
  return { ops, float, cashIn, mm, out, expected: float + cashIn - outCash, closed };
}
PAGES.a_cash = () => {
  const k = K(); const ag = myAgency(); const c = cashDay(ag);
  const counted = Number(String(k.cashCount || '').replace(/\s/g, '').replace(',', '.'));
  const has = String(k.cashCount || '').trim() !== '' && !isNaN(counted);
  const diff = has ? counted - c.expected : 0;
  const agSel = k.role === 'admin' ? `<select class="input sm" aria-label="Agence" data-bind="ui.control.cashAg">${S.agencies.map(a => `<option value="${a.id}" ${ag === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>` : '';
  return head('Caisse du jour', `${esc(agencyName(ag))} · ${dayLong()} · ${k.shift && k.shift.counted != null && k.shift.agency === ag ? 'ouverte à ' + hhmm(k.shift.ts) + ' par ' + esc(currentActor().name) : 'ouverte à 07:00'}`, `${demoNote}${agSel}<button class="btn light sm" data-a="k_qrOpen">${ic('shield', 'sm')}Vérifier un QR</button>`) +
    kpis([kc('Fonds de caisse', fcfa(c.float), { ico: 'cash', sub: 'à l’ouverture' }), kc('Encaissements espèces', fcfa(c.cashIn), { ico: 'register', tone: 'ok', spark: serie(hashStr(ag), 12, 30), sparkTone: 'ok' }), kc('Mobile Money', fcfa(c.mm), { ico: 'phone', sub: 'Orange et Moov' }), kc('Remboursements', fcfa(c.out), { ico: 'refresh', tone: c.out ? 'bad' : '' }), kc('Espèces attendues', fcfa(c.expected), { ico: 'scale', tone: 'champ', sub: 'fonds + entrées − sorties' })]) +
    `<div class="cx-grid g-21"><div class="cx-col">${panel('Journal de caisse', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Heure</th><th>Opération</th><th>Moyen</th><th>Agent</th><th class="r">Montant</th><th></th></tr></thead><tbody>${c.ops.sort((a, b) => b.ts - a.ts).map(o => `<tr><td class="num">${hhmm(o.ts)}</td><td><b>${esc(o.label)}</b><br><span class="tiny muted num">${esc(o.ref || o.id)}</span></td><td class="nw">${esc(o.method)}</td><td class="nw">${esc(o.by)}</td><td class="r num ${o.dir === 'out' ? 'cx-neg' : 'cx-pos'}">${o.dir === 'out' ? '−' : '+'}${fcfa(o.amount)}</td><td class="r"><button class="btn xs light" data-a="k_receipt" data-k="cash" data-id="${o.id}" aria-label="Reçu ${o.id}">${ic('printer', 'sm')}</button></td></tr>`).join('') || emptyRow(6, 'Aucune opération de caisse aujourd’hui.')}</tbody></table></div>`, { flush: true })}</div>
    <div class="cx-col">${c.closed ? panel('Caisse clôturée', `<div class="cx-closed"><span class="cx-state-ic ${c.closed.diff ? 'warn' : 'ok'}">${ic(c.closed.diff ? 'alert' : 'check', 'lg')}</span><div><b>Clôture ${c.closed.id} à ${hhmm(c.closed.ts)}</b><span>par ${esc(c.closed.by)}</span></div></div><div class="kv"><span>Attendu</span><b>${fcfa(c.closed.expected)}</b></div><div class="kv"><span>Compté</span><b>${fcfa(c.closed.counted)}</b></div><div class="kv"><span>Écart</span><b class="${c.closed.diff < 0 ? 'cx-neg' : c.closed.diff > 0 ? 'cx-pos' : ''}">${c.closed.diff > 0 ? '+' : c.closed.diff < 0 ? '−' : ''}${fcfa(Math.abs(c.closed.diff))}</b></div>${c.closed.note ? `<p class="cx-note">${esc(c.closed.note)}</p>` : ''}<button class="btn light sm block" data-a="k_receipt" data-k="close" data-id="${c.closed.id}" style="margin-top:12px">${ic('printer', 'sm')}Imprimer le bordereau</button>`)
      : panel('Clôture de caisse', `<p class="cx-note">Comptez les espèces présentes dans le tiroir, billets et pièces, puis saisissez le total.</p>
      <div class="field"><label for="k-cc">Espèces comptées (FCFA)</label><input id="k-cc" class="input num cx-big" inputmode="numeric" data-bind="ui.control.cashCount" data-live value="${esc(k.cashCount || '')}" placeholder="${fmt(c.expected)}"></div>
      <div class="cx-quote"><div><span>Espèces attendues</span><b class="num">${fcfa(c.expected)}</b></div><div><span>Espèces comptées</span><b class="num">${has ? fcfa(counted) : '—'}</b></div><div class="tot ${has && diff ? (diff < 0 ? 'neg' : 'pos') : ''}"><span>Écart</span><b class="num">${has ? (diff > 0 ? '+' : diff < 0 ? '−' : '') + fcfa(Math.abs(diff)) : '—'}</b></div></div>
      ${has && diff ? `<div class="field"><label for="k-cn">Justification de l’écart (obligatoire)</label><input id="k-cn" class="input" data-bind="ui.control.cashNote" value="${esc(k.cashNote || '')}" placeholder="Ex. rendu monnaie erroné à 11 h"></div>` : ''}
      <button class="btn dark block" data-a="k_cashClose" ${has ? '' : 'disabled'}>${ic('lock', 'sm')}Clôturer la caisse</button><p class="cx-note">Clôture confirmée par clé d’accès. Un écart est signalé automatiquement à l’administration.</p>`)}
    ${panel('Dernières clôtures', S.cashClosures.filter(x => inScope(x.agency)).slice(0, 5).map(x => `<button class="cx-li" data-a="k_receipt" data-k="close" data-id="${x.id}" aria-label="Bordereau ${x.id}"><span class="cx-li-ic ${x.diff ? 'bad' : 'ok'}">${ic(x.diff ? 'alert' : 'check', 'sm')}</span><span class="grow"><b>${dmy(x.ts)} · ${esc(x.by || '')}</b><span class="num">${x.id} · ${esc(agencyName(x.agency))}</span></span><b class="num ${x.diff ? 'cx-neg' : ''}">${x.diff ? (x.diff > 0 ? '+' : '−') + fcfa(Math.abs(x.diff)) : 'Sans écart'}</b>${ic('chev', 'sm')}</button>`).join('') || '<div class="cx-empty">Aucune clôture enregistrée dans cette maquette.</div>')}</div></div>`;
};

/* ----- litiges ----- */
const DISPUTE_KIND = { damaged: ['Colis endommagé', 'box'], amount: ['Montant contesté', 'cash'], lost: ['Objet perdu', 'search'], late: ['Retard', 'clock'], behavior: ['Comportement', 'alert'] };
const DISPUTE_ST = { open: ['Nouveau', 'warn'], review: ['En instruction', 'info'], decided: ['Décidé', 'ok'], escalated: ['Escaladé', 'bad'] };
const DECISIONS = { refund_full: 'Remboursement total', refund_part: 'Remboursement partiel', credit: 'Avoir GOZEN', zen_back: 'Zen recrédités au pilote', warn: 'Avertissement au pilote', escalate: 'Escalade à l’administration', reject: 'Réclamation rejetée' };
PAGES.a_disputes = () => {
  const k = K(); const fs = k.dst || 'active';
  const all = S.disputes.filter(d => inScope(d.agency));
  const list = all.filter(d => fs === 'all' ? true : fs === 'active' ? ['open', 'review'].includes(d.status) : d.status === fs).sort((a, b) => b.ts - a.ts);
  const n = s => all.filter(d => s === 'active' ? ['open', 'review'].includes(d.status) : d.status === s).length;
  return head('Litiges', `Clients et pilotes, ${k.role === 'admin' ? 'toutes agences' : esc(agencyName(k.agency))}. Chaque décision est journalisée.`, demoNote) +
    kpis([kc('À traiter', n('active'), { ico: 'scale', tone: 'warn' }), kc('Escaladés', n('escalated'), { ico: 'alert', tone: n('escalated') ? 'bad' : '' }), kc('Montant contesté', fcfa(all.filter(d => ['open', 'review'].includes(d.status)).reduce((s, d) => s + d.amount, 0)), { ico: 'cash' }), kc('Délai moyen de décision', '26 h', { ico: 'clock', d: '−4 h', goodDown: true, sub: 'sur 30 jours' })]) +
    `<div class="cx-tabs">${[['active', 'À traiter'], ['escalated', 'Escaladés'], ['decided', 'Décidés'], ['all', 'Tous']].map(([v, l]) => `<button data-a="k_dst" data-v="${v}" aria-pressed="${fs === v}">${l}<span class="num">${v === 'all' ? all.length : n(v)}</span></button>`).join('')}</div>` +
    panel('', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Litige</th><th>Motif</th><th>Plaignant</th><th>Mission</th><th>Agence</th><th class="r">Montant</th><th>Statut</th><th>Ouvert</th><th></th></tr></thead><tbody>${list.map(d => { const c = byId(S.clients, d.clientId), p = byId(S.partners, d.partnerId); return `<tr><td class="num"><b>${d.id}</b></td><td><span class="cx-kind">${ic(DISPUTE_KIND[d.kind][1], 'sm')}${DISPUTE_KIND[d.kind][0]}</span></td><td>${esc(d.from === 'client' ? c?.name : p?.name)}<br><span class="tiny muted">${d.from === 'client' ? 'client' : 'pilote'} contre ${esc(d.from === 'client' ? p?.name : c?.name)}</span></td><td class="num">${d.missionId}</td><td>${esc(agencyName(d.agency))}</td><td class="r">${d.amount ? fcfa(d.amount) : '—'}</td><td><span class="chip ${DISPUTE_ST[d.status][1]}">${DISPUTE_ST[d.status][0]}</span></td><td class="muted">${when(d.ts)}</td><td class="r"><button class="btn xs ${['open', 'review'].includes(d.status) ? 'dark' : 'light'}" data-a="k_open" data-t="dispute" data-id="${d.id}">${['open', 'review'].includes(d.status) ? 'Instruire' : 'Ouvrir'}</button></td></tr>`; }).join('') || emptyRow(9, 'Aucun litige dans cette vue.')}</tbody></table></div>`, { flush: true });
};

PAGES.a_motos = () => {
  const motos = S.motos.filter(m => inScope(m.agency)); const st = { available: ['Disponible', 'ok'], rented: ['Louée', 'info'], maintenance: ['Maintenance', 'warn'] };
  const reqs = S.rentals.filter(r => r.status === 'pending' && inScope(byId(S.partners, r.partnerId)?.agency));
  return head('Motos et locations', `${motos.length} motos GOZEN dans votre périmètre`) +
    kpis([kc('Disponibles', motos.filter(m => m.status === 'available').length, { ico: 'moto', tone: 'ok' }), kc('En location', motos.filter(m => m.status === 'rented').length, { ico: 'route' }), kc('En maintenance', motos.filter(m => m.status === 'maintenance').length, { ico: 'tool', tone: 'warn' }), kc('Location / jour', fcfa(S.settings.rentDay), { ico: 'tag', sub: 'caution ' + fcfa(S.settings.deposit) })]) +
    (reqs.length ? panel('Demandes de location', reqs.map(r => `<div class="cx-li static"><span class="grow"><b>${esc(byId(S.partners, r.partnerId).name)}</b><span>${esc(byId(S.motos, r.motoId).model)} (${esc(byId(S.motos, r.motoId).plate)}) · ${fcfa(S.settings.rentDay)} / jour · caution ${fcfa(S.settings.deposit)}</span></span><button class="btn xs primary" data-a="k_rentOk" data-id="${r.id}">Signer le contrat et remettre</button></div>`).join(''), { style: 'margin-bottom:16px' }) : '') +
    `<div class="cx-grid g-21"><div class="cx-col">` + panel('', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Moto</th><th>Modèle</th>${K().role === 'admin' ? '<th>Agence</th>' : ''}<th>Statut</th><th>Affectée à</th><th class="r">Kilométrage</th><th>Entretien</th><th></th></tr></thead><tbody>${motos.map(m => `<tr><td class="num"><b>${esc(m.plate)}</b></td><td class="nw">${esc(m.model)}</td>${K().role === 'admin' ? `<td>${esc(agencyName(m.agency))}</td>` : ''}<td><span class="chip ${st[m.status][1]}">${st[m.status][0]}</span></td><td>${m.partnerId ? esc(byId(S.partners, m.partnerId).name) : '<span class="muted">—</span>'}</td><td class="r">${fmt(m.km)} km</td><td class="small">${m.status === 'maintenance' ? esc(m.condition) : '<span class="muted">dans ' + fmt(m.nextService) + ' km</span>'}</td><td class="r">${m.status === 'rented' ? `<button class="btn xs light" data-a="k_moto" data-id="${m.id}" data-v="return">Retour</button>` : m.status === 'maintenance' ? `<button class="btn xs light" data-a="k_moto" data-id="${m.id}" data-v="fixed">Remise en service</button>` : `<button class="btn xs light" data-a="k_moto" data-id="${m.id}" data-v="maint">Maintenance</button>`}</td></tr>`).join('')}</tbody></table></div>`, { flush: true }) + `</div><div class="cx-col">${panel('Règles de location', `<div class="kv"><span>Location par jour</span><b class="num">${fcfa(S.settings.rentDay)}</b></div><div class="kv"><span>Location par semaine</span><b class="num">${fcfa(S.settings.rentWeek)}</b></div><div class="kv"><span>Caution</span><b class="num">${fcfa(S.settings.deposit)}</b></div><div class="kv"><span>Entretien</span><b>tous les 3 000 km</b></div><p class="cx-note">Contrat signé au guichet, pièce d’identité vérifiée. La caution est rendue au retour de la moto en bon état.</p>`)}${panel('Pilotes en location', motos.filter(m => m.partnerId).map(m => `<div class="cx-li static"><span class="avatar sm">${initials(byId(S.partners, m.partnerId).name)}</span><span class="grow"><b>${esc(byId(S.partners, m.partnerId).name)}</b><span>${esc(m.model)} · ${esc(m.plate)}</span></span></div>`).join('') || cxEmpty('moto', 'Aucune moto louée', 'Les demandes de location des pilotes apparaissent en haut de cette page.'))}</div></div>`;
};

PAGES.a_ops = () => {
  const agZone = byId(S.agencies, myAgency())?.zone;
  const live = S.missions.filter(m => (ACTIVE.includes(m.status) || m.status === 'open') && ((K().role === 'admin' && !(typeof gzsActing === 'function' && gzsActing())) || (m.partnerId ? inScope(byId(S.partners, m.partnerId)?.agency) : m.from === agZone)));
  const freeP = S.partners.filter(p => inScope(p.agency) && p.status === 'active' && p.online && !activeOf(p.id));
  const inc = S.tickets.filter(t => t.type === 'incident' && ticketInScope(t));
  return head('Opérations en direct', 'Missions ouvertes et en cours, affectation manuelle et incidents', `<span class="cx-live"><i></i>${live.length} missions suivies</span>`) +
    kpis([kc('Missions suivies', live.length, { ico: 'navi', sub: 'ouvertes et en cours' }), kc('Sans pilote', live.filter(m => !m.partnerId).length, { ico: 'clock', tone: live.some(m => !m.partnerId) ? 'warn' : '', sub: 'à affecter à la main' }), kc('Pilotes libres', freeP.length, { ico: 'moto', tone: 'ok', sub: 'en ligne, sans mission' }), kc('Incidents ouverts', inc.filter(t => t.status !== 'closed').length, { ico: 'alert', tone: inc.some(t => t.status === 'open') ? 'bad' : '', sub: 'signalés par les pilotes' })]) +
    panel('', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Mission</th><th>Service</th><th>Trajet</th><th>Statut</th><th>Progression</th><th>Pilote</th><th class="r">Prix</th><th></th></tr></thead><tbody>${live.map(m => `<tr><td class="num"><button class="cx-idl" data-a="k_open" data-t="mission" data-id="${m.id}">${m.id}</button>${m.priority === 'urgent' ? ' <span class="chip bad">Urgent</span>' : ''}</td><td>${SERVICES[m.service].short}</td><td>${routeTxt(m.from, m.to)}</td><td>${mChip(m.status)}</td><td><div class="cx-bar sm"><i style="width:${Math.round(mProg(m) * 100)}%"></i></div></td><td>${m.partnerId ? esc(byId(S.partners, m.partnerId).name) : `<select class="input sm" aria-label="Affecter ${m.id}" data-bind="ui.control.assign.${m.id}"><option value="">Affecter à…</option>${freeP.map(p => `<option value="${p.id}">${esc(p.name)} (${fmt(zenAvail(p))} Zen)</option>`).join('')}</select>`}</td><td class="r">${fcfa(m.price)}</td><td class="r">${m.status === 'open' ? `<button class="btn xs dark" data-a="k_assign" data-id="${m.id}">Affecter</button>` : `<span class="small muted num" data-eta="${m.id}">${etaMin(remainingKm(m))} min</span>`}</td></tr>`).join('') || emptyRow(8, 'Aucune mission en cours.')}</tbody></table></div>`, { flush: true }) +
    `<div class="cx-grid g-21" style="margin-top:16px">${panel('Incidents signalés', inc.length ? ticketsTable(inc) : cxEmpty('shield', 'Aucun incident signalé', 'Un pilote peut signaler un incident pendant une mission (client injoignable, accident, colis refusé). Il apparaît ici avec l’agent responsable.'), { flush: true })}
    ${panel('Pilotes disponibles', freeP.length ? freeP.slice(0, 8).map(p => `<div class="cx-li static"><span class="avatar sm">${initials(p.name)}</span><span class="grow"><b>${esc(p.name)}</b><span>${zoneName(p.zone)} · ${esc(p.vehicle.model)}</span></span><b class="num small">${fmt(zenAvail(p))} Zen</b></div>`).join('') : cxEmpty('moto', 'Aucun pilote libre', 'Tous les pilotes en ligne de votre agence ont une mission en cours.'), { right: `<span class="chip ${freeP.length ? 'ok' : 'off'} num">${freeP.length}</span>` })}</div>`;
};
function ticketInScope(t) { if (K().role === 'admin') return true; if (t.agency) return inScope(t.agency); const m = byId(S.missions, t.missionId); if (!m) return false; const p = m.partnerId && byId(S.partners, m.partnerId); return p ? inScope(p.agency) : m.from === byId(S.agencies, myAgency())?.zone; }
function ticketsTable(list) {
  const st = { open: ['Ouvert', 'bad'], progress: ['En cours', 'warn'], closed: ['Résolu', 'ok'] };
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ticket</th><th>Type</th><th>Émis par</th><th>Mission</th><th>Objet</th><th>Statut</th><th>Agent</th><th></th></tr></thead><tbody>${list.map(t => `<tr><td class="num"><b>${t.id}</b></td><td>${t.type === 'incident' ? 'Incident' : 'Réclamation'}</td><td>${esc(t.who)} <span class="tiny muted">(${t.from === 'client' ? 'client' : 'pilote'})</span></td><td class="num">${t.missionId}</td><td>${esc(t.subject)}</td><td><span class="chip ${st[t.status][1]}">${st[t.status][0]}</span></td><td>${esc(t.agent || '—')}</td><td class="r">${t.status === 'open' ? `<button class="btn xs dark" data-a="k_ticket" data-id="${t.id}" data-v="progress">Prendre en charge</button>` : t.status === 'progress' ? `<button class="btn xs primary" data-a="k_ticket" data-id="${t.id}" data-v="closed">Résoudre</button>` : ''}</td></tr>`).join('') || emptyRow(8, 'Aucun ticket.')}</tbody></table></div>`;
}
PAGES.a_tickets = () => {
  const all = S.tickets.filter(ticketInScope); const fs = K().tkf || 'open'; const n = x => all.filter(t => x === 'all' ? true : x === 'open' ? t.status !== 'closed' : t.status === x).length;
  const list = all.filter(t => fs === 'all' ? true : fs === 'open' ? t.status !== 'closed' : t.status === fs);
  const empty = all.length ? cxEmpty('check', 'Rien à traiter dans cette vue', 'Changez de filtre pour retrouver les réclamations résolues.') : cxEmpty('help', 'Aucune réclamation dans votre périmètre', 'Les réclamations des clients et des pilotes arrivent ici, avec l’agent qui les suit. Une personne présente au guichet peut aussi en déposer une depuis « Accueil clients » (motif « Réclamation »).', `<div class="cx-actions" style="justify-content:center"><button class="btn dark sm" data-a="k_page" data-p="a_flow">${ic('desk', 'sm')}Mon guichet</button><button class="btn light sm" data-a="k_page" data-p="a_disputes">${ic('scale', 'sm')}Voir les litiges</button></div>`);
  return head('Réclamations et support', 'Clients et pilotes, avec suivi de l’agent responsable', `<button class="btn light sm" data-a="k_page" data-p="a_disputes">${ic('scale', 'sm')}Voir les litiges</button>`) +
    kpis([kc('À prendre en charge', n('open') - n('progress'), { ico: 'help', tone: n('open') - n('progress') ? 'bad' : '' }), kc('En cours', n('progress'), { ico: 'clock', tone: 'warn' }), kc('Résolues', n('closed'), { ico: 'check', tone: 'ok' }), kc('Délai de première réponse', '28 min', { ico: 'clock', sub: 'objectif 30 min', d: '−6 min', goodDown: true })]) +
    `<div class="cx-tabs">${[['open', 'À traiter'], ['closed', 'Résolues'], ['all', 'Toutes']].map(([v, l]) => `<button data-a="k_tkf" data-v="${v}" aria-pressed="${fs === v}">${l}<span class="num">${n(v)}</span></button>`).join('')}</div>` +
    panel('', list.length ? ticketsTable(list) : empty, { flush: true });
};

/* ---------- administration centrale ---------- */
PAGES.d_home = () => {
  const B = S.base; const today = S.missions.filter(m => now() - m.createdAt < 86400000);
  const ecoD = t => typeof ecoDay === 'function' ? ecoDay(t).rides : 520; const hr = new Date(now()).getHours(); /* modèle économique commun (js/gozen-plus.js) */
  const done = S.missions.filter(m => m.status === 'done' && now() - (m.doneAt || 0) < 86400000).length + Math.round(ecoD(now()) * Math.min(1, Math.max(0, (hr - 6) / 16)) * .92);
  const canc = S.missions.filter(m => m.status === 'cancelled').length + ecoHome().cancNow; const EH = ecoHome();
  const zenSold = S.tx.filter(t => t.type === 'zen_buy').reduce((s, t) => s + t.fcfa, 0);
  const zenUsed = S.tx.filter(t => t.type === 'zen_consume').reduce((s, t) => s + t.zen, 0);
  const days = [...Array(14)].map((_, i) => ecoD(now() - (13 - i) * 86400000));
  const prev = [...Array(14)].map((_, i) => ecoD(now() - (27 - i) * 86400000));
  const lbl = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return d.getDate() + '/' + (d.getMonth() + 1); });
  const dk = isDark();
  const svcSplit = [['colis', dk ? '#FF4D5E' : '#C8102E', 38], ['moto', dk ? '#8FA3BF' : '#1B2436', 27], ['docs', dk ? '#E8A0A8' : '#E7A3AC', 12], ['courses', dk ? '#B3263A' : '#8E0B24', 11], ['express', dk ? '#5E6B80' : '#6B7385', 8], ['objets', dk ? '#3A4558' : '#C9CED8', 4]].map(([k, c, v]) => ({ l: SERVICES[k].short, c, v }));
  const fc = fleetCounts(); const col = FLEET_COL[dk ? 'dark' : 'light'];
  const live = S.missions.filter(m => ACTIVE.includes(m.status));
  const feed = [...S.audit.slice(0, 8).map(a => ({ ts: a.ts, t: a.action, s: a.who + ' · ' + a.target, tone: a.action.startsWith('Tentative') ? 'bad' : 'champ' })),
    ...S.missions.filter(m => m.log?.length).map(m => { const l = m.log[m.log.length - 1]; return { ts: l.ts, t: `${m.id} · ${STAGE_LABEL[l.s]}`, s: `${zoneName(m.from)} vers ${zoneName(m.to)}`, tone: mTone(l.s) }; })].sort((a, b) => b.ts - a.ts).slice(0, 8);
  const week = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  const wLbl = week.map(d => d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''));
  const wVals = [...Array(7)].map((_, i) => ecoD(now() - (6 - i) * 86400000)); // modèle économique commun
  const recent = feed.slice(0, 6);
  const agN = S.agencies.length;
  return `<div class="cx-hello"><div><h1>Tableau de bord</h1><p>${dayLong()} · toutes agences · Bamako</p></div><div class="cx-head-r">${demoNote}<button class="btn light sm" data-a="k_page" data-p="d_missions">${ic('list', 'sm')}Missions</button><button class="btn primary sm" data-a="k_page" data-p="d_fleet">${ic('map', 'sm')}Carte de flotte</button></div></div>` +
    `<div class="cx-bigkpis">${[
      ['users', 'Clients actifs ce mois', EH.clients + S.clients.length, EH.dClients],
      ['moto', 'Pilotes actifs', EH.pilots, EH.dPilots],
      ['building', 'Agences', agN, `${agN} ouvertes`],
      ['wallet', 'Courses payées (30 j)', String((EH.volume / 1e6).toFixed(1)).replace('.', ',') + ' M', EH.dVolume, 'FCFA'],
    ].map(([i, l, v, d, u], n) => `<div class="cx-bk" style="--i:${n}"><span class="cx-bk-ic" aria-hidden="true">${ic(i)}</span><div class="cx-bk-m"><b class="num">${typeof v === 'number' ? `<span data-count="${Math.round(v)}">${fmt(v)}</span>` : v}${u ? ` <small>${u}</small>` : ''}</b><span>${l}</span>${d.startsWith('+') ? `<em class="cx-delta up">${d}</em>` : `<em class="cx-bk-s">${d}</em>`}</div></div>`).join('')}</div>` +
    kpis([kc('Missions du jour', today.length + EH.ridesNow, { ico: 'navi', d: EH.dRides, spark: days, sparkTone: 'accent' }),
      kc('Missions terminées', done, { ico: 'check', sub: 'les autres sont en route ou annulées', spark: ecoSpark('rides'), sparkTone: 'ok' }),
      kc('Missions annulées', canc, { ico: 'x', goodDown: true, sub: 'environ 4 sur 100', spark: ecoSpark('canc'), sparkTone: 'bad' }),
      kc('Recharges de Zen', mfc(zenSold + EH.zenNow), { ico: 'bolt', spark: ecoSpark('zen'), sparkTone: 'champ' }),
      kc('Commission prise en Zen (30 j)', mfc(EH.zen30), { ico: 'chart', sub: 'toutes agences' })]) +
  `<div class="cx-grid g-home">
    <section class="cx-panel cx-mapcard"><div class="cx-ph"><h2>Flotte en temps réel</h2><div class="cx-ph-r"><span class="cx-live"><i></i>${live.length} trajets actifs</span><button class="cx-link" data-a="k_page" data-p="d_fleet">Voir tout</button></div></div>
      <div class="cx-mapbox cx-home-map">${mapSVG({ key: 'home', noZoomUI: true, theme: dk ? 'dark' : 'light', fleet: fleetMarkers(), routes: live, agencies: true, pad: [24, 24, 52, 24] })}
      <div class="cx-legend cx-map-leg">${['mission', 'free', 'off', 'alert'].map(s => `<span><i style="background:${col[s]}"></i>${FLEET_LBL[s]} <b class="num">${fc[s]}</b></span>`).join('')}</div></div></section>
    ${panel('Activité récente', `<ol class="cx-feed">${recent.map(r => `<li class="t-${r.tone}"><span class="cx-feed-ic">${ic(r.tone === 'bad' ? 'alert' : r.tone === 'champ' ? 'shield' : r.tone === 'ok' ? 'moto' : 'box', 'sm')}</span><div class="grow"><b>${esc(r.t)}</b><span>${esc(r.s)}</span></div><time class="num">${when(r.ts).replace('il y a ', '')}</time></li>`).join('')}</ol>`, { right: `<button class="cx-link" data-a="k_page" data-p="d_security">Voir tout</button>`, cls: 'cx-feedp' })}
    ${panel('Graphique d’activité', `<div class="cx-actv"><b class="num">${fmt(wVals.reduce((a, b) => a + b, 0))}</b><span>commandes sur 7 jours</span><em class="cx-delta up">+9,4 %</em></div>` + areaChart(wVals, wLbl, { label: 'Commandes des 7 derniers jours', h: 196, w: 420 }), { right: '<span class="cx-pill">7 jours</span>' })}
  </div>
  <div class="cx-grid g-3" style="margin-top:16px">${panel('Commandes par jour', areaChart(days, lbl, { label: 'Commandes par jour', h: 190, vals2: prev }) + '<div class="cx-legend"><span><i style="background:var(--ch-accent)"></i>14 derniers jours</span><span><i class="dash"></i>Période précédente</span></div>', { cls: 'span2', right: '<span class="muted small">Toutes agences</span>' })}
  ${panel('Répartition des services', `<div class="cx-donut">${donut(svcSplit, { center: '100 %', sub: 'des commandes', size: 132, thick: 14 })}<div class="grow">${legendHTML(svcSplit.map(p => ({ ...p, show: p.v + ' %' })))}</div></div>`)}</div>
  <div class="cx-grid g-21" style="margin-top:16px">${panel('Agences', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Agence</th><th>Responsable</th><th class="r">Ventes de Zen (30 j)</th><th class="r">Activations</th><th>Tendance</th><th>Performance</th></tr></thead><tbody>${S.agencies.map(a => `<tr><td><b>${esc(a.name)}</b></td><td>${esc(a.manager)}</td><td class="r">${fcfa(a.sales)}</td><td class="r">${a.activations}</td><td>${spark(serie(hashStr(a.id), 12, 50), 'accent', 70, 22)}</td><td><div class="cx-bar sm"><i style="width:${Math.round(a.sales / 20000)}%"></i></div></td></tr>`).join('')}</tbody></table></div>`, { flush: true })}
  ${panel('Alertes', [...S.sec.alerts.slice(0, 2).map(a => [a.level === 'bad' ? 'bad' : 'warn', 'Sécurité', a.text, a.ts]), ...FLEET_ALERTS.slice(0, 2).map(([, h, b, t]) => [t, h, b, now() - 6 * 60000])].map(([t, h, b, ts]) => `<div class="cx-alert"><i class="cx-sev ${t}"></i><div class="grow"><b>${esc(h)}</b><span>${esc(b)}</span></div><span class="tiny muted">${when(ts)}</span></div>`).join(''), { right: `<button class="cx-link" data-a="k_page" data-p="d_security">Tout voir</button>` })}</div>`;
};

/* marges de la carte plein écran selon la place prise par les panneaux flottants */
function fleetPad() { const w = window.innerWidth; return w <= 860 ? [28, 16, 28, 16] : w <= 1240 ? [96, 322, 170, 20] : [96, 360, 170, 24]; }
PAGES.d_fleet = () => {
  const k = K(); const f = k.f; const selP = k.fleetSel && byId(S.partners, k.fleetSel); const m = selP && activeOf(selP.id);
  const dk = isDark(); const col = FLEET_COL[dk ? 'dark' : 'light'];
  const list = fleetPool().filter(p => p.online || activeOf(p.id));
  const fc = fleetCounts(); const z = k.zoom || 1;
  const selPos = selP ? (m ? posOf(m) : selP.pos) : null;
  const live = S.missions.filter(x => ACTIVE.includes(x.status));
  const recent = selP ? S.missions.filter(x => x.partnerId === selP.id && x.status === 'done').slice(0, 3) : [];
  const st = selP ? fleetState(selP) : null;
  return `<div class="cx-fleet">
    <div class="cx-fleet-map">${mapSVG({ key: 'fleet', theme: dk ? 'dark' : 'light', noZoomUI: true, fleet: fleetMarkers(selP?.id), routes: live.filter(x => x !== m), mission: m || undefined, keepView: true, agencies: true, geofence: true, pad: fleetPad(), follow: selPos, followId: selP ? selP.id : '' })}</div>
    <div class="cx-fl-top"><div class="cx-fl-title"><h1>Flotte en temps réel</h1><span class="cx-live"><i></i>GPS simulé · actualisé en continu</span></div>
      <div class="cx-fl-filters"><select class="input sm" aria-label="Agence" data-bind="ui.control.f.agency"><option value="all">Toutes les agences</option>${S.agencies.map(a => `<option value="${a.id}" ${f.agency === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select><select class="input sm" aria-label="Statut" data-bind="ui.control.f.fst"><option value="all">Tous les statuts</option>${Object.entries(FLEET_LBL).map(([v, l]) => `<option value="${v}" ${f.fst === v ? 'selected' : ''}>${l}</option>`).join('')}</select><select class="input sm" aria-label="Type de véhicule" data-bind="ui.control.f.vtype"><option value="all">Tous véhicules</option><option value="perso" ${f.vtype === 'perso' ? 'selected' : ''}>Véhicule personnel</option><option value="location" ${f.vtype === 'location' ? 'selected' : ''}>Moto GOZEN louée</option></select></div></div>
    <div class="cx-fl-right">
      <section class="cx-glass"><h2>Vue d’ensemble de la flotte</h2><div class="cx-fl-stats">${['mission', 'free', 'off', 'alert'].map(s => `<div><span><i style="background:${col[s]}"></i>${FLEET_LBL[s]}</span><b class="num">${fc[s]}</b></div>`).join('')}</div></section>
      <section class="cx-glass"><h2>Alertes de flotte <span class="chip bad num">${FLEET_ALERTS.length}</span></h2>${FLEET_ALERTS.map(([pid, h, b, t]) => `<button class="cx-alert" ${pid ? `data-a="k_fleetSel" data-id="${pid}"` : 'data-a="noop"'}><i class="cx-sev ${t}"></i><div class="grow"><b>${h}</b><span>${b}</span></div></button>`).join('')}</section>
      <section class="cx-glass grow"><h2>Pilotes actifs <span class="muted num">${list.length}</span></h2><div class="cx-fl-list" data-key="fl-list">${list.map(p => { const am = activeOf(p.id); const s = fleetState(p); return `<button class="cx-fl-li${selP?.id === p.id ? ' is-sel' : ''}" data-a="k_fleetSel" data-id="${am ? am.id : p.id}"><i style="background:${col[s]}"></i><span class="grow">${esc(p.name)}</span><span class="tiny muted num">${am ? am.id : zoneName(p.zone)}</span></button>`; }).join('')}</div></section>
    </div>
    <div class="cx-fl-zoom" role="group" aria-label="Zoom de la carte"><button data-a="k_zoom" data-v="in" aria-label="Zoomer">${ic('plus', 'sm')}</button><button data-a="k_zoom" data-v="out" aria-label="Dézoomer">${ic('minus', 'sm')}</button><button data-a="k_zoom" data-v="reset" aria-label="Recentrer">${ic('target', 'sm')}</button></div>
    <div class="cx-fl-bottom">${selP ? `<div class="cx-fl-sel"><div class="cx-fl-who"><span class="avatar">${initials(selP.name)}</span><div><b>${esc(selP.name)}</b><span>${esc(selP.vehicle.model)} · ${esc(selP.vehicle.plate)}</span></div></div>
      <div class="cx-fl-kv"><span>Statut</span><b><i class="cx-dot" style="background:${col[st]}"></i>${m ? STAGE_LABEL[m.status] : FLEET_LBL[st]}</b></div>
      ${m ? `<div class="cx-fl-kv"><span>Mission</span><b class="num">${m.id} · ${esc(zoneName(m.from))} vers ${esc(zoneName(m.to))}</b><div class="cx-bar sm"><i data-prog="${m.id}" style="width:${Math.round((m.progress || 0) * 100)}%"></i></div></div><div class="cx-fl-kv"><span>Restant</span><b class="num" data-km="${m.id}">${km(remainingKm(m))}</b></div><div class="cx-fl-kv"><span>Arrivée</span><b class="num" data-eta="${m.id}">${etaMin(remainingKm(m))} min</b></div>` : ''}
      <div class="cx-fl-kv"><span>Agence</span><b>${esc(agencyName(selP.agency))}</b></div><div class="cx-fl-kv"><span>Position GPS</span><b data-gps>il y a 2 s</b></div><div class="cx-fl-kv"><span>Zen</span><b class="num">${fmt(zenAvail(selP))}</b></div><div class="cx-fl-kv"><span>Missions</span><b class="num">${selP.missions}</b></div>
      ${recent.length ? `<div class="cx-fl-kv"><span>Trajets récents</span><b>${recent.map(r => `${esc(zoneName(r.from))} vers ${esc(zoneName(r.to))}`).join(' · ')}</b></div>` : ''}
      <div class="cx-actions end"><button class="btn xs light" data-a="k_open" data-t="partner" data-id="${selP.id}">Fiche pilote</button><button class="btn xs light" data-a="k_toast" data-m="Historique des trajets des 7 derniers jours exporté (démo)">Historique</button><button class="cx-ib sm" data-a="k_fleetSel" data-id="" aria-label="Fermer">${ic('x', 'sm')}</button></div></div>`
      : `<div class="cx-fl-sel empty">${ic('info', 'sm')}<span>Cliquez sur un marqueur ou un pilote pour afficher sa position, sa mission et ses trajets récents.</span><div class="cx-legend">${Object.entries(FLEET_LBL).map(([s, l]) => `<span><i style="background:${col[s]}"></i>${l}</span>`).join('')}<span><i class="sq"></i>Agence</span><span><i class="geo"></i>Zone desservie</span></div></div>`}
      <p class="cx-fl-note">Maquette · données simulées. Positions visibles uniquement pendant le service, avec consentement, conservées ${S.settings.gpsRetention} jours.</p></div>
  </div>`;
};

PAGES.d_users = () => {
  const tab = K().utab || 'partners'; const q = (K().f.q || '').toLowerCase();
  const rows = (tab === 'clients' ? S.clients : S.partners).filter(u => !q || u.name.toLowerCase().includes(q) || (u.phone || "").includes(q));
  const nP = st => S.partners.filter(p => p.status === st).length;
  return head('Utilisateurs', 'Clients et pilotes, avec historique et actions de modération') +
    kpis([kc('Pilotes actifs', nP('active'), { ico: 'helmet', tone: 'ok', sub: 'sur ' + S.partners.length + ' inscrits' }), kc('Dossiers à vérifier', nP('pending'), { ico: 'idcard', tone: nP('pending') ? 'warn' : '', sub: 'activation en agence' }), kc('Comptes suspendus', nP('suspended') + S.clients.filter(c => c.status === 'suspended').length, { ico: 'ban', tone: 'bad', sub: 'pilotes et clients' }), kc('Clients', S.clients.length, { ico: 'users', sub: S.clients.filter(c => c.status === 'active').length + ' actifs' })]) +
    `<div class="cx-toolbar"><div class="seg"><button data-a="k_utab" data-v="partners" aria-pressed="${tab === 'partners'}">Pilotes <span class="num">${S.partners.length}</span></button><button data-a="k_utab" data-v="clients" aria-pressed="${tab === 'clients'}">Clients <span class="num">${S.clients.length}</span></button></div><div class="cx-search inline">${ic('search', 'sm')}<input class="input" placeholder="Rechercher un nom ou un numéro" aria-label="Rechercher" data-bind="ui.control.f.q" data-live value="${esc(K().f.q)}"></div></div>` +
    panel('', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nom</th><th>Téléphone</th>${tab === 'partners' ? '<th>Agence</th><th class="r">Missions</th><th class="r">Note</th><th class="r">Zen</th>' : '<th>Quartier</th><th class="r">Commandes</th><th>Niveau</th>'}<th>Statut</th><th></th></tr></thead><tbody>${rows.map(u => `<tr><td><div class="row"><span class="avatar sm">${initials(u.name)}</span><b>${esc(u.name)}</b></div></td><td class="num">${esc(u.phone)}</td>${tab === 'partners' ? `<td>${esc(agencyName(u.agency))}</td><td class="r">${u.missions}</td><td class="r">${u.rating || '—'}</td><td class="r">${fmt(u.zen)}</td>` : `<td>${zoneName(u.zone)}</td><td class="r">${u.orders}</td><td>${tierOf(u.points).n}</td>`}<td><span class="chip ${chipStatus[u.status][1]}">${chipStatus[u.status][0]}</span></td><td class="r"><button class="btn xs light" data-a="k_open" data-t="${tab === 'clients' ? 'client' : 'partner'}" data-id="${u.id}">Fiche</button></td></tr>`).join('') || emptyRow(9, 'Aucun résultat.')}</tbody></table></div>`, { flush: true });
};
PAGES.d_staff = () => {
  const staff = S.staff || [];
  return head('Équipe et habilitations', 'Six postes de démonstration répartis entre les agences. Les droits et changements sont simulés.', demoNote) +
    kpis([kc('Agents enregistrés', staff.length, { ico: 'users' }), kc('En service', staff.filter(x => x.active).length, { ico: 'check', tone: 'ok' }), kc('Agences couvertes', new Set(staff.map(x => x.agency)).size, { ico: 'building' })]) +
    panel('Équipe opérationnelle', '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Agent</th><th>Poste principal</th><th>Agence</th><th>Habilitations opérationnelles</th><th>État</th><th></th></tr></thead><tbody>' + staff.map(x => '<tr><td><b>' + esc(x.name) + '</b><br><span class="tiny muted">' + esc(x.email) + '</span></td><td>' + esc(x.post) + '</td><td><div class="cx-inl"><select class="input sm" data-bind="ui.control.staffAgency.' + x.id + '"><option value="' + x.agency + '">' + esc(agencyName(x.agency)) + '</option>' + S.agencies.filter(a => a.id !== x.agency).map(a => '<option value="' + a.id + '">' + esc(a.name) + '</option>').join('') + '</select><button class="cx-link" data-a="k_staffAgency" data-id="' + x.id + '">Enregistrer</button></div></td><td class="small">' + esc(x.tasks) + '<br><div class="cx-inl"><select class="input sm" data-bind="ui.control.staffProfile.' + x.id + '"><option value="' + x.profile + '">' + (kProfiles[x.profile] || x.profile) + '</option>' + ['lead','cash','onboard','ops','support','multi'].filter(p => p !== x.profile).map(p => '<option value="' + p + '">' + (kProfiles[p] || p) + '</option>').join('') + '</select><button class="cx-link" data-a="k_staffProfile" data-id="' + x.id + '">Habiliter</button></div></td><td><span class="chip ' + (x.active ? 'ok' : 'bad') + '">' + (x.active ? 'Actif' : 'Suspendu') + '</span></td><td class="r"><button class="btn xs ' + (x.active ? 'light cx-danger' : 'primary') + '" data-a="k_staffToggle" data-id="' + x.id + '">' + (x.active ? 'Suspendre' : 'Réactiver') + '</button></td></tr>').join('') + '</tbody></table></div><p class="cx-note pad">Un agent travaille dans son agence et consulte uniquement les dossiers de son périmètre. Les tarifs, les droits globaux, la sécurité centrale et les arbitrages financiers restent réservés à l’administration.</p>', { flush: true });
};
PAGES.d_agencies = () => {
  const k = K(); const tab = k.agTab || 'agencies';
  const right = `<div class="seg"><button data-a="k_agTab" data-v="agencies" aria-pressed="${tab === 'agencies'}">Agences</button><button data-a="k_agTab" data-v="posts" aria-pressed="${tab === 'posts'}">Postes de travail <span class="num">${S.posts.length}</span></button></div><button class="btn primary sm" data-a="${tab === 'posts' ? 'k_postOpen' : 'k_newAgency'}">${ic('plus', 'sm')}${tab === 'posts' ? 'Créer un poste' : 'Créer une agence'}</button>`;
  return head('Agences', `${S.agencies.length} agences à Bamako${tab === 'posts' ? ` · ${S.posts.filter(p => p.status === 'active').length} postes ouverts sur ${S.posts.length}` : ''}`, right) + (tab === 'posts' ? postsView() : agenciesView());
};
function agenciesView() {
  return `<div class="cx-grid g-2">${S.agencies.map(a => `<section class="cx-panel"><div class="cx-ag-h"><div class="cx-mapbox sm">${mapSVG({ key: 'ag-' + a.id, lite: true, theme: isDark() ? 'dark' : 'light', focus: [ZONES[a.zone]], agencies: true })}</div><div class="grow"><h2>${esc(a.name)}</h2><p>${zoneName(a.zone)} · ${esc(a.hours)} · <span class="num">${esc(a.phone)}</span></p><span class="chip ok">Ouverte</span></div></div>
    <div class="cx-kv2"><div><span>Responsable</span><b>${esc(a.manager)}</b></div><div><span>Agents</span><b class="num">${a.agents}</b></div><div><span>Ventes de Zen (30 j)</span><b class="num">${fcfa(a.sales)}</b></div><div><span>Activations (30 j)</span><b class="num">${a.activations}</b></div><div><span>Motos rattachées</span><b class="num">${S.motos.filter(m => m.agency === a.id).length}</b></div><div><span>Litiges ouverts</span><b class="num">${S.disputes.filter(d => d.agency === a.id && ['open', 'review'].includes(d.status)).length}</b></div></div>
    <div class="row between small" style="margin-top:12px"><span class="muted">Performance relative au meilleur mois</span><b class="num">${Math.round(a.sales / 20000)} %</b></div><div class="cx-bar"><i style="width:${Math.round(a.sales / 20000)}%"></i></div></section>`).join('')}</div>`;
}
/* postes de travail : liste par agence, création, modification, désactivation, réaffectation (administration) */
function postsView() {
  const k = K(); const sel = k.agSel || 'all'; const list = S.agencies.filter(a => sel === 'all' || a.id === sel);
  const filter = `<div class="cx-toolbar"><select class="input sm" aria-label="Agence" data-bind="ui.control.agSel"><option value="all">Toutes les agences</option>${S.agencies.map(a => `<option value="${a.id}" ${sel === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select><span class="muted small">Un poste est tenu par un agent de la même agence. Chaque changement est journalisé.</span></div>`;
  return filter + list.map(a => {
    const posts = S.posts.filter(p => p.agency === a.id); const staff = (S.staff || []).filter(x => x.agency === a.id);
    const rows = posts.map(p => {
      const agent = staff.find(x => x.id === p.agentId); const cur = S.visits.find(v => v.status === 'serving' && v.post === p.id);
      const wait = S.visits.filter(v => v.agency === a.id && v.status === 'waiting' && DESK_QUEUE[v.reason] === p.fn).length;
      const st = p.status !== 'active' ? ['Désactivé', 'off'] : cur ? ['Occupé', 'info'] : !agent ? ['Non pourvu', 'warn'] : ['Ouvert', 'ok'];
      const cs = getPath(S, 'ui.control.postAgent.' + p.id);
      return `<tr><td><b>${esc(p.name)}</b><br><span class="tiny muted num">${p.id}</span></td><td>${POST_FN[p.fn]}</td><td class="num nw">${esc(p.hours)}</td><td><div class="cx-inl"><select class="input sm" aria-label="Agent du poste ${esc(p.name)}" data-bind="ui.control.postAgent.${p.id}"><option value="">Aucun agent</option>${staff.map(x => `<option value="${x.id}" ${(cs !== undefined ? cs : p.agentId) === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select><button class="cx-link" data-a="k_postAssign" data-id="${p.id}">Réaffecter</button></div></td><td><span class="chip ${st[1]}">${st[0]}</span></td><td class="r"><span>${cur ? `<span class="num">${cur.no}</span> en cours` : ''}${cur && wait ? ' · ' : ''}${wait ? `<span class="num">${wait}</span> en attente` : cur ? '' : '<span class="muted">Vide</span>'}</span></td><td class="r"><div class="cx-actions end"><button class="btn xs light" data-a="k_postOpen" data-id="${p.id}">Modifier</button><button class="btn xs ${p.status === 'active' ? 'light cx-danger' : 'primary'}" data-a="k_postToggle" data-id="${p.id}">${p.status === 'active' ? 'Désactiver' : 'Réactiver'}</button></div></td></tr>`;
    }).join('');
    return panel(`${esc(a.name)} <span class="muted num">· ${posts.filter(p => p.status === 'active').length} / ${posts.length} postes ouverts</span>`, `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Poste</th><th>Fonction</th><th>Horaires</th><th>Agent affecté</th><th>Statut</th><th class="r">File</th><th></th></tr></thead><tbody>${rows || emptyRow(7, 'Aucun poste : créez le premier poste de cette agence.')}</tbody></table></div>`, { flush: true, style: 'margin-bottom:16px', right: `<button class="cx-link" data-a="k_postOpen" data-ag="${a.id}">Ajouter un poste</button>` });
  }).join('');
}

PAGES.d_missions = () => {
  const k = K(); const f = k.f; let list = S.missions; const mst = f.mst || 'all';
  if (f.svc !== 'all') list = list.filter(m => m.service === f.svc);
  const cnt = s => list.filter(m => s === 'all' ? true : s === 'live' ? ACTIVE.includes(m.status) : m.status === s).length;
  const shown = list.filter(m => mst === 'all' ? true : mst === 'live' ? ACTIVE.includes(m.status) : m.status === mst);
  const sel = byId(S.missions, k.msel) || shown.find(m => ACTIVE.includes(m.status)) || shown[0];
  return head('Missions', `${shown.length} missions affichées sur ${S.missions.length}`, `<select class="input sm" aria-label="Service" data-bind="ui.control.f.svc"><option value="all">Tous les services</option>${Object.entries(SERVICES).map(([s, v]) => `<option value="${s}" ${f.svc === s ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>`) +
    `<div class="cx-tabs">${[['all', 'Toutes'], ['live', 'En cours'], ['open', 'Ouvertes'], ['done', 'Terminées'], ['cancelled', 'Annulées']].map(([v, l]) => `<button data-a="k_f" data-k="mst" data-v="${v}" aria-pressed="${mst === v}">${l}<span class="num">${cnt(v)}</span></button>`).join('')}</div>
    <div class="cx-tower"><section class="cx-mlist" data-key="mlist" aria-label="Liste des missions">${shown.slice(0, 40).map(m => { const t = mTone(m.status); const p = m.partnerId && byId(S.partners, m.partnerId); return `<button class="cx-mcard${sel && sel.id === m.id ? ' is-sel' : ''}" data-a="k_msel" data-id="${m.id}">${ring(mProg(m), t, 46)}<div class="grow"><div class="row between"><b class="num">${m.id}</b>${mChip(m.status)}</div><div class="cx-mroute">${routeTxt(m.from, m.to)}</div><div class="cx-mmeta">${ic(SERVICES[m.service].icon, 'sm')}${SERVICES[m.service].short} · ${p ? esc(p.name) : 'sans pilote'} · <span class="num">${hhmm(m.createdAt)}</span>${m.priority === 'urgent' ? ' · <b class="cx-urg">Urgent</b>' : ''}</div></div><div class="cx-mprice"><b class="num">${fcfa(m.price)}</b>${ACTIVE.includes(m.status) ? `<span class="num" data-eta="${m.id}">${etaMin(remainingKm(m))} min</span>` : `<span class="num">${m.zenCost} Zen</span>`}</div></button>`; }).join('') || cxEmpty('route', 'Aucune mission pour ces filtres', 'Élargissez la période ou retirez un filtre.')}</section>
    <aside class="cx-mdetail">${sel ? missionDetail(sel) : cxEmpty('route', 'Sélectionnez une mission', 'Son trajet, son pilote et son historique s’affichent ici.')}</aside></div>
    ${panel('Chronologie des missions', gantt(), { flush: true, style: 'margin-top:16px', right: '<div class="cx-legend"><span><i class="t-warn"></i>Recherche</span><span><i class="t-info"></i>Vers la collecte</span><span><i class="t-champ"></i>Collecte</span><span><i class="t-ok"></i>Livraison</span></div>' })}`;
};
function missionDetail(m) {
  const c = byId(S.clients, m.clientId), p = m.partnerId && byId(S.partners, m.partnerId);
  const dk = isDark(); const net = pilotNet(m); const fee = m.feeIn ?? dcashFee(m.price);
  return `<div class="cx-md-h"><div><span class="muted small">${SERVICES[m.service].name}</span><h2 class="num">${m.id}</h2></div>${mChip(m.status)}</div>
  <div class="cx-mapbox" style="height:190px">${mapSVG({ theme: dk ? 'dark' : 'light', mission: m, aspect: 380 / 190, pxWidth: 380 })}</div>
  <div class="cx-progress"><div class="row between small"><span>${routeTxt(m.from, m.to)}</span><b class="num">${Math.round(mProg(m) * 100)} %</b></div><div class="cx-bar"><i style="width:${Math.round(mProg(m) * 100)}%"></i></div></div>
  <div class="cx-kv2"><div><span>Client</span><b>${esc(c?.name || '—')}</b></div><div><span>Pilote</span><b>${p ? esc(p.name) : '—'}</b></div><div><span>Distance</span><b class="num">${km(m.km)}</b></div><div><span>${ACTIVE.includes(m.status) ? 'Arrivée estimée' : 'Coût en Zen'}</span><b class="num"${ACTIVE.includes(m.status) ? ` data-eta="${m.id}"` : ''}>${ACTIVE.includes(m.status) ? etaMin(remainingKm(m)) + ' min' : m.zenCost + ' Zen'}</b></div></div>
  <div class="cx-md-split">${donut([{ l: 'Pilote', v: net, c: dk ? '#3DBE8B' : '#23875C' }, { l: 'Commission GOZEN', v: m.commission, c: dk ? '#D83B48' : '#941F32' }, { l: 'Frais LigdiCash', v: fee, c: '#8A94A6' }], { size: 92, thick: 10, center: fmt(m.price), sub: 'FCFA' })}<div class="grow">${legendHTML([{ l: 'Rémunération pilote', c: dk ? '#3DBE8B' : '#23875C', show: fcfa(net) }, { l: 'Commission GOZEN', c: dk ? '#D83B48' : '#941F32', show: fcfa(m.commission) }, { l: 'Frais LigdiCash', c: '#8A94A6', show: fcfa(fee) }])}<div class="small muted" style="margin-top:6px">Argent client : <b>${ESCROW_TXT[escrowOf(m)][0]}</b></div></div></div>
  <h3 class="cx-h3">Historique</h3>${timeline([...m.log].reverse().map(l => ({ ts: l.ts, t: STAGE_LABEL[l.s], s: dmy(l.ts), tone: mTone(l.s) })))}
  <div class="cx-actions"><button class="btn dark sm" data-a="k_open" data-t="mission" data-id="${m.id}">Gérer la mission</button></div>`;
}
function gantt() {
  const rows = S.missions.filter(m => m.status !== 'cancelled' && (ACTIVE.includes(m.status) || m.status === 'open' || now() - (m.doneAt || m.createdAt) < 3 * 3600000)).slice(0, 10);
  if (!rows.length) return '<div class="cx-empty">Aucune mission récente.</div>';
  const t1 = now(), t0 = Math.max(t1 - 3 * 3600000, Math.min(...rows.map(m => m.createdAt)) - 5 * 60000, t1 - 3 * 3600000);
  const span = Math.max(t1 - t0, 30 * 60000), x = ts => clamp((ts - (t1 - span)) / span * 100, 0, 100);
  const tone = s => s === 'open' ? 'warn' : ['accepted', 'to_pickup'].includes(s) ? 'info' : ['at_pickup', 'picked'].includes(s) ? 'champ' : 'ok';
  const stepMin = span > 2 * 3600000 ? 30 : span > 3600000 ? 15 : 10; const ticks = [];
  for (let t = Math.ceil((t1 - span) / (stepMin * 60000)) * stepMin * 60000; t <= t1; t += stepMin * 60000) ticks.push(t);
  return `<div class="cx-gantt"><div class="cx-gt-axis"><span></span><div>${ticks.map(t => `<em style="left:${x(t)}%">${hhmm(t)}</em>`).join('')}<em class="now" style="left:100%">Maintenant</em></div></div>${rows.map(m => { const segs = m.log.map((l, i) => { if (['done', 'cancelled'].includes(l.s)) return ''; const end = m.log[i + 1]?.ts || (ACTIVE.includes(m.status) || m.status === 'open' ? t1 : l.ts); const a = x(l.ts), b = x(end); return b - a > 0.05 ? `<i class="t-${tone(l.s)}" style="left:${a}%;width:${Math.max(.6, b - a)}%" title="${STAGE_LABEL[l.s]}"></i>` : ''; }).join(''); return `<div class="cx-gt-row"><button data-a="k_msel" data-id="${m.id}"><b class="num">${m.id}</b><span>${esc(zoneName(m.from))}</span></button><div class="cx-gt-track">${ticks.map(t => `<s style="left:${x(t)}%"></s>`).join('')}${segs}</div></div>`; }).join('')}</div>`;
}

PAGES.d_finance = () => {
  const tx = S.tx; const sum = t => tx.filter(x => x.type === t).reduce((s, x) => s + (x.fcfa || 0), 0);
  const commissions = S.partners.reduce((s, p) => s + p.earn.reduce((a, e) => a + e.commission, 0), 0);
  const held = S.missions.filter(m => escrowOf(m) === 'held' && m.status !== 'cancelled').reduce((s, m) => s + m.price, 0);
  const dfees = tx.reduce((s, x) => s + (x.fee || 0), 0) + S.payouts.reduce((s, x) => s + (x.fee || 0), 0);
  const lbl = { zen_buy: 'Achat de Zen', zen_consume: 'Consommation Zen', zen_reserve: 'Réservation Zen', zen_release: 'Remboursement Zen', order_pay: 'Paiement client (séquestre)', order_cash: 'Course payée en espèces', escrow_release: 'Versement au pilote', penalty: 'Pénalité pilote', debt_pay: 'Remboursement pilote', refund: 'Remboursement client', credit: 'Avoir client' };
  const wk = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.']; const vals = serie(77, 7, 620, .3).map(v => Math.round(v));
  return head('Finances', 'Clients : paiement LigdiCash conservé par GOZEN jusqu’à la fin de la mission. Pilotes : Zen pour accéder aux missions.', `<button class="btn light sm" data-a="k_exportFinance">${ic('doc', 'sm')}Exporter le journal (CSV)</button>${demoNote}`) +
    kpis([kc('Paiements clients', mfcT(sum('order_pay') + 18400000), { ico: 'cash', spark: serie(31, 14, 100), d: '+11 %' }), kc('Ventes de Zen', mfcT(sum('zen_buy') + 4730000), { ico: 'wallet', spark: serie(32, 14, 100), sparkTone: 'champ' }), kc('Commissions GOZEN', mfcT(commissions + 1620000), { ico: 'tag', spark: serie(33, 14, 100), sparkTone: 'ok' }), kc('Retraits en attente', S.payouts.filter(p => p.status === 'pending').length, { ico: 'clock', tone: S.payouts.some(p => p.status === 'pending') ? 'warn' : '' })]) + kpis([kc('Conservé par GOZEN (séquestre)', mfcT(held), { ico: 'shield', tone: 'warn' }), kc('Remboursements clients', mfcT(sum('refund') + 86500), { ico: 'refresh' }), kc('Frais LigdiCash (pay-in et pay-out)', mfcT(dfees + 412000), { ico: 'cash' }), kc('Pénalités pilotes à recouvrer', mfcT(S.partners.reduce((s, p) => s + debtLeft(p.id), 0)), { ico: 'alert', tone: 'warn' }), kc('Versé aux pilotes', mfcT(sum('escrow_release') + 14300000), { ico: 'wallet', tone: 'ok' })]) +
    `<div class="cx-grid g-21"><div class="cx-col">${S.payouts.filter(p => p.status === 'pending').length ? panel('Retraits à valider', S.payouts.filter(p => p.status === 'pending').map(p => `<div class="cx-li static"><span class="grow"><b>${esc(byId(S.partners, p.partnerId).name)}</b><span>${fcfa(p.amount)} vers ${p.method}</span></span><button class="btn xs primary" data-a="k_payout" data-id="${p.id}">Valider le paiement</button></div>`).join('')) : ''}
    ${panel('Journal des transactions', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Réf.</th><th>Date</th><th>Type</th><th>Compte</th><th>Moyen</th><th class="r">Zen</th><th class="r">FCFA</th></tr></thead><tbody>${tx.slice(0, 30).map(t => `<tr><td class="num muted">${t.id}</td><td class="num">${dmy(t.ts)} ${hhmm(t.ts)}</td><td>${lbl[t.type] || t.type}</td><td class="nw">${esc(t.partnerId ? byId(S.partners, t.partnerId)?.name : byId(S.clients, t.clientId)?.name)}</td><td>${esc(t.method ? payParts(t.method).m : t.ref)}${t.by ? `<div class="tiny muted">${esc([payParts(t.method).ag, t.by].filter(Boolean).join(' · '))}</div>` : ''}</td><td class="r">${t.zen || ''}</td><td class="r">${t.fcfa ? fcfa(t.fcfa) : ''}</td></tr>`).join('')}</tbody></table></div><p class="cx-note pad">Chaque écriture est atomique et horodatée : réservation, consommation et remboursement de Zen ne peuvent jamais rendre un solde négatif.</p>`, { flush: true })}</div>
    <div class="cx-col">${panel('Ventes de Zen, 7 jours (milliers FCFA)', barChart(vals, wk, { w: 320, h: 170, label: 'Ventes de Zen sur 7 jours' }))}
    ${panel('Clôtures de caisse', S.cashClosures.slice(0, 6).map(x => `<div class="kv"><span>${dmy(x.ts)} · ${esc(agencyName(x.agency))}</span><b class="${x.diff ? 'cx-neg' : ''}">${x.diff ? (x.diff > 0 ? '+' : '−') + fcfa(Math.abs(x.diff)) : 'Sans écart'}</b></div>`).join('') || '<div class="cx-empty">Aucune clôture aujourd’hui.</div>')}</div></div>`;
};
PAGES.d_pricing = () => {
  const d = K().draft || (K().draft = JSON.parse(JSON.stringify({ tariffs: S.settings.tariffs, commission: S.settings.commission * 100, dcashIn: dcashRate('in') * 100, dcashOut: dcashRate('out') * 100, zenBase: S.settings.zenBase, zenPerKm: S.settings.zenPerKm, packs: S.settings.packs, rentDay: S.settings.rentDay, rentWeek: S.settings.rentWeek })));
  const inp = (path, v, w = 90) => `<input class="input sm num" style="width:${w}px" data-bind="ui.control.draft.${path}" value="${esc(v)}" inputmode="decimal" aria-label="${esc(path)}">`;
  return head('Tarifs et offres', 'Les changements s’appliquent aux nouvelles commandes, immédiatement dans les 3 applications', '') +
    `<div class="cx-grid g-2">${panel('Tarifs des services (FCFA)', `<table class="tbl"><thead><tr><th>Service</th><th>Prise en charge</th><th>Par km</th></tr></thead><tbody>${Object.entries(SERVICES).map(([k, s]) => `<tr><td>${esc(s.name)}</td><td>${inp(`tariffs.${k}.base`, d.tariffs[k].base)}</td><td>${inp(`tariffs.${k}.perKm`, d.tariffs[k].perKm)}</td></tr>`).join('')}</tbody></table>`, { flush: true })}
  <div class="cx-col">${panel('Zen et commission', `<div class="kv"><span>Commission sur la rémunération (%)</span>${inp('commission', d.commission, 70)}</div><div class="kv"><span>Frais LigdiCash pay-in (%)</span>${inp('dcashIn', d.dcashIn, 70)}</div><div class="kv"><span>Frais LigdiCash pay-out (%)</span>${inp('dcashOut', d.dcashOut, 70)}</div><div class="kv"><span>Coût d’accès de base (Zen)</span>${inp('zenBase', d.zenBase, 70)}</div><div class="kv"><span>Zen supplémentaires par km</span>${inp('zenPerKm', d.zenPerKm, 70)}</div><div class="kv"><span>Location moto / jour</span>${inp('rentDay', d.rentDay)}</div><div class="kv"><span>Location moto / semaine</span>${inp('rentWeek', d.rentWeek)}</div>`)}
  ${panel('Forfaits de Zen', `<table class="tbl"><thead><tr><th>Zen</th><th>Prix FCFA</th><th>Dont offerts</th></tr></thead><tbody>${d.packs.map((p, i) => `<tr><td>${inp(`packs.${i}.zen`, p.zen, 70)}</td><td>${inp(`packs.${i}.price`, p.price)}</td><td>${inp(`packs.${i}.bonus`, p.bonus, 70)}</td></tr>`).join('')}</tbody></table>`, { flush: true })}</div>
  ${panel('Codes promo', S.settings.promos.map((p, i) => `<div class="cx-li static"><span class="grow"><b class="num">${p.code}</b><span>${esc(p.desc)}</span></span><button class="toggle" role="switch" aria-checked="${p.active}" aria-label="Activer ${p.code}" data-a="k_promo" data-i="${i}"></button></div>`).join(''))}
  ${panel('Zones desservies', `<div class="cx-zones"><div class="cx-mapbox" style="height:200px">${mapSVG({ theme: isDark() ? 'dark' : 'light', geofence: true, aspect: 1.6, pxWidth: 300, zoom: 1.1 })}</div><div>${Object.entries(ZONES).map(([k, z]) => `<div class="cx-li static"><span class="grow">${esc(z.name)}</span><button class="toggle" role="switch" aria-checked="${S.settings.served[k]}" aria-label="Desservir ${esc(z.name)}" data-a="k_zone" data-z="${k}"></button></div>`).join('')}</div></div><p class="cx-note">Une zone désactivée disparaît des choix du client et des missions du pilote.</p>`)}</div>` + `<div class="cx-savebar" role="region" aria-label="Validation des changements">${ic('shield', 'sm')}<span class="grow"><b>Changement appliqué à toute la plateforme</b><small>Motif obligatoire, confirmation biométrique, entrée au journal d’audit.</small></span><input class="input sm" aria-label="Motif du changement" placeholder="Motif du changement" data-bind="ui.control.prWhy" value="${esc(K().prWhy || '')}"><button class="btn light sm" data-a="k_prReset">Annuler</button><button class="btn primary sm" data-a="k_savePricing">Enregistrer</button></div>`;
};
/* rapports : chiffres simulés mais cohérents avec l'agence et la période choisies (même graine = mêmes valeurs) */
const REP_PER = { '7': '7 derniers jours', '30': '30 derniers jours', '90': '3 derniers mois', today: 'Aujourd’hui', mois: 'Ce mois', prev: 'Mois dernier', custom: 'Période personnalisée' };
function reportData(ag, per) {
  const n = perDays(per); const tot = S.agencies.reduce((a, x) => a + x.sales, 0); const agObj = byId(S.agencies, ag);
  const share = agObj ? agObj.sales / tot : 1; const sd = hashStr(ag + per);
  const nb = n === 7 ? 7 : n === 1 ? 4 : 6; const days = n / nb; const daily = 25.6 / 30 * share;
  const labels = n === 7 ? [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''); }) : n === 30 ? ['0-5 j', '6-10 j', '11-15 j', '16-20 j', '21-25 j', '26-30 j'] : n === 90 ? ['Quinz. 1', 'Quinz. 2', 'Quinz. 3', 'Quinz. 4', 'Quinz. 5', 'Quinz. 6'] : n === 1 ? ['0-6 h', '6-12 h', '12-18 h', '18-24 h'] : [...Array(6)].map((_, i) => { const lo = Math.round(i * n / 6) + 1, hi = Math.max(lo, Math.round((i + 1) * n / 6)); return lo === hi ? `j ${lo}` : `${lo}-${hi} j`; });
  const ca = serie(sd, nb, daily * days, .1, .015).map(v => Math.round(v * 100) / 100);
  const f = n / 30 * share; const parts = S.partners.filter(p => p.status === 'active' && (!agObj || p.agency === ag));
  const rate = parts.length ? parts.reduce((x, p) => x + (p.rating || 0), 0) / parts.length : 0;
  const zones = Object.values(ZONES).map((z, i) => ({ l: z.name, v: Math.round(([420, 610, 980, 760, 540, 380, 470, 690, 300][i] ?? 150 + (i * 97) % 400) * f * (agObj ? 3 : 1)) }));
  return { n, share, labels, ca, caTotal: ca.reduce((a, b) => a + b, 0), missions: Math.round(431 * n * share), conv: 71 + (Math.abs(sd) % 5) - 2, cancel: 4.2 + ((Math.abs(sd) >> 3) % 7) / 10 - .3, loyal: 38 + (Math.abs(sd) >> 5) % 6 - 3, rating: rate, zones, ags: S.agencies.filter(a => !agObj || a.id === ag), parts: [...parts].sort((a, b) => b.missions - a.missions).slice(0, 6) };
}
const mFmt = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',') + ' M';
PAGES.d_analytics = () => {
  const rp = K().rep || (K().rep = { ag: 'all', per: '30' }); const R = reportData(rp.ag, rp.per);
  const agL = rp.ag === 'all' ? 'Toutes les agences' : agencyName(rp.ag);
  const filters = `<select class="input sm" aria-label="Agence" data-bind="ui.control.rep.ag"><option value="all">Toutes les agences</option>${S.agencies.map(a => `<option value="${a.id}" ${rp.ag === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>${kPeriodSeg('rep', rp.per, [['7', '7 j'], ['30', '30 j'], ['90', '90 j']])}<button class="btn light sm" data-a="k_exportReport">${ic('doc', 'sm')}Exporter (CSV)</button>`;
  return head('Analytics', `${esc(agL)} · ${kPerLabel(rp.per, rp)}. Tendances, performance des agences et des pilotes`, filters + demoNote) +
    kpis([kc('Chiffre d’affaires', mFmt(R.caTotal) + '<small> FCFA</small>', { ico: 'cash', d: '+11 %', spark: R.ca, sparkTone: 'accent' }), kc('Missions', fmt(R.missions), { ico: 'navi', sub: 'sur la période', spark: serie(hashStr(rp.ag) + 3, 12, 50), sparkTone: 'ok' }), kc('Taux de conversion', R.conv + ' %', { d: '+3 pts', spark: serie(41, 12, 60, .08), sparkTone: 'ok' }), kc('Taux d’annulation', String(R.cancel.toFixed(1)).replace('.', ',') + ' %', { d: '−0,6 pt', goodDown: true, spark: serie(42, 12, 6, .15, -.02), sparkTone: 'bad' }), kc('Clients fidélisés (3+ commandes)', R.loyal + ' %', { d: '+5 pts', spark: serie(43, 12, 30, .1), sparkTone: 'champ' }), kc('Note moyenne pilotes', R.rating ? String(R.rating.toFixed(1)).replace('.', ',') + ' / 5' : '—', { spark: serie(44, 12, 4.6, .02, 0), sparkTone: 'accent' })]) +
    `<div class="cx-grid g-21">${panel('Chiffre d’affaires (millions FCFA)', barChart(R.ca, R.labels, { w: 600, h: 220, label: 'Chiffre d’affaires sur la période', fmt: mFmt }), { right: `<span class="muted small">${kPerLabel(rp.per, rp)}</span>` })}
  ${panel('Activité par quartier', [...R.zones].sort((a, b) => b.v - a.v).map(z => `<div class="cx-hbar"><div class="row between small"><span>${z.l}</span><b class="num">${fmt(z.v)}</b></div><div class="cx-bar sm"><i style="width:${Math.min(100, z.v / Math.max(...R.zones.map(x => x.v), 1) * 100)}%"></i></div></div>`).join(''), { right: '<span class="muted small">commandes</span>' })}</div>
  <div class="cx-grid g-2" style="margin-top:16px">${panel('Performance des agences', `<table class="tbl"><thead><tr><th>Agence</th><th class="r">Ventes Zen (30 j)</th><th class="r">Activations</th></tr></thead><tbody>${R.ags.map(a => `<tr><td>${esc(a.name)}</td><td class="r">${fcfa(a.sales)}</td><td class="r">${a.activations}</td></tr>`).join('')}</tbody></table>`, { flush: true })}
  ${panel('Meilleurs pilotes', `<table class="tbl"><thead><tr><th>Pilote</th><th class="r">Missions</th><th class="r">Note</th><th class="r">Ponctualité</th></tr></thead><tbody>${R.parts.map(p => `<tr><td>${esc(p.name)}</td><td class="r">${p.missions}</td><td class="r">${p.rating}</td><td class="r">${pct(p.metrics.punct)}</td></tr>`).join('') || emptyRow(4, 'Aucun pilote actif pour cette agence.')}</tbody></table>`, { flush: true })}</div>`;
};
PAGES.d_security = () => {
  const roles = [['Administrateur central', [1, 1, 1, 1, 1, 1, 1]], ['Responsable d’agence', [1, 1, 1, 1, 0, 0, 0]], ['Agent d’agence', [1, 1, 1, 0, 0, 0, 0]], ['Support client', [0, 0, 0, 1, 0, 0, 0]], ['Finance', [0, 1, 0, 0, 1, 1, 0]]];
  const perms = ['Vérifier les dossiers', 'Vendre des Zen', 'Gérer les motos', 'Gérer les réclamations', 'Valider les paiements', 'Voir toutes les agences', 'Modifier tarifs et rôles'];
  return head('Sécurité et audit', 'Rôles, permissions, sessions, alertes et journal d’audit non modifiable', demoNote) +
    kpis([kc('Alertes ouvertes', S.sec.alerts.length, { ico: 'alert', tone: S.sec.alerts.length ? 'bad' : '' }), kc('Échecs de connexion (24 h)', S.sec.failed.length, { ico: 'lock', spark: serie(51, 12, 4, .5, 0), sparkTone: 'bad' }), kc('Sessions actives', S.sec.sessions.length, { ico: 'users' }), kc('Comptes avec 2FA', '100 %', { ico: 'shield', sub: 'obligatoire', tone: 'ok' })]) +
    `<div class="cx-grid g-21">${panel('Alertes de sécurité', S.sec.alerts.map(a => `<div class="cx-alert"><i class="cx-sev ${a.level === 'bad' ? 'bad' : 'warn'}"></i><div class="grow"><b>${a.level === 'bad' ? 'Critique' : 'À surveiller'}</b><span>${esc(a.text)}</span></div><span class="tiny muted">${when(a.ts)}</span></div>`).join('') || cxEmpty('shield', 'Aucune alerte', 'Connexions refusées, verrouillages et accès hors périmètre s’affichent ici.'))}
  ${panel('Politique de sécurité', [['Double authentification obligatoire (tous les rôles)', true], ['Biométrie pour paiements, achats de Zen et retraits', true], ['Clé d’accès (passkey) pour GOZEN Control', true], ['Verrouillage après 5 min d’inactivité', false], ['Blocage après 3 échecs (15 min)', true], ['Connexion Control limitée aux IP des agences', false]].map(([l, v]) => `<div class="cx-li static"><span class="grow small">${l}</span><span class="toggle" role="switch" aria-checked="${v}" aria-label="${l}"></span></div>`).join(''))}</div>
  ${panel('Rôles et permissions', `<div class="tbl-wrap"><table class="tbl matrix"><thead><tr><th>Rôle</th>${perms.map(p => `<th>${p}</th>`).join('')}</tr></thead><tbody>${roles.map(([r, v]) => `<tr><td><b>${r}</b></td>${v.map(x => `<td>${x ? `<span class="cx-yes" aria-label="Autorisé">${ic('check', 'sm')}</span>` : `<span class="cx-no" aria-label="Non autorisé"></span>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, { flush: true, style: 'margin-top:16px' })}
  <div class="cx-grid g-2" style="margin-top:16px">${panel('Sessions actives', `<table class="tbl"><thead><tr><th>Utilisateur</th><th>Application</th><th>Méthode</th><th></th></tr></thead><tbody>${S.sec.sessions.slice(0, 8).map(s => `<tr><td><b>${esc(s.who)}</b><br><span class="tiny muted">${esc(s.device)} · ${when(s.ts)}</span></td><td>${s.app}</td><td class="small">${s.method}</td><td class="r"><button class="btn xs light" data-a="k_revoke" data-id="${s.id}">Révoquer</button></td></tr>`).join('')}</tbody></table>`, { flush: true })}
  ${panel('Échecs de connexion', `<table class="tbl"><thead><tr><th>Quand</th><th>Application</th><th>Identifiant</th><th>Motif</th></tr></thead><tbody>${S.sec.failed.slice(0, 8).map(f => `<tr><td class="muted">${when(f.ts)}</td><td>${f.app}</td><td>${esc(f.who)}</td><td class="small">${esc(f.reason)}</td></tr>`).join('')}</tbody></table>`, { flush: true })}</div>
  ${panel('Journal d’audit', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Réf.</th><th>Auteur</th><th>Rôle</th><th>Action</th><th>Cible</th></tr></thead><tbody>${S.audit.slice(0, 40).map(a => `<tr><td class="num">${dmy(a.ts)} ${hhmm(a.ts)}</td><td class="num muted">${a.id}</td><td><b>${esc(a.who)}</b></td><td class="small muted">${esc(a.role)}</td><td>${esc(a.action)}</td><td>${esc(a.target)}</td></tr>`).join('')}</tbody></table></div>`, { flush: true, style: 'margin-top:16px', right: '<span class="chip off">Lecture seule</span>' })}`;
};
PAGES.d_notifs = () => {
  const all = S.notifs || []; const today = all.filter(n => isToday(n.ts)); const sms = all.filter(n => n.channel === 'sms').length; const push = all.length - sms;
  const who = new Set(all.map(n => n.to)).size; const top = {}; all.forEach(n => { top[n.title] = (top[n.title] || 0) + 1; });
  const topL = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5); const pc = x => all.length ? Math.round(x * 100 / all.length) : 0;
  const rows = all.slice(0, 50).map(n => { const [t, id] = n.to.split(':'); const w = t === 'client' ? byId(S.clients, id)?.name : byId(S.partners, id)?.name; return `<tr><td class="muted nw">${when(n.ts)}</td><td class="nw">${esc(w || n.to)} <span class="tiny muted">(${t === 'client' ? 'client' : 'pilote'})</span></td><td><span class="chip ${n.channel === 'sms' ? 'champ' : 'info'}">${n.channel === 'sms' ? 'SMS' : 'Push'}</span></td><td><b>${esc(n.title)}</b><div class="small muted">${esc(n.body)}</div></td></tr>`; }).join('');
  return head('Centre de notifications', 'Push, in-app et SMS envoyés par la plateforme (simulés)') +
    kpis([kc('Envoyées aujourd’hui', today.length, { ico: 'bell' }), kc('Notifications push', push, { ico: 'send', sub: pc(push) + ' % du total' }), kc('SMS', sms, { ico: 'sms', sub: pc(sms) + ' % du total', tone: sms ? 'champ' : '' }), kc('Destinataires', who, { ico: 'users', sub: 'clients et pilotes' })]) +
    `<div class="cx-grid g-21"><div class="cx-col">${panel('Derniers envois', all.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Quand</th><th>Destinataire</th><th>Canal</th><th>Message</th></tr></thead><tbody>${rows}</tbody></table></div>` : cxEmpty('bell', 'Aucune notification envoyée', 'Les messages envoyés aux clients et aux pilotes s’afficheront ici.'), { flush: true })}</div>
    <div class="cx-col">${panel('Répartition par canal', `<div class="cx-split"><div class="cx-split-bar" role="img" aria-label="Push ${pc(push)} %, SMS ${pc(sms)} %"><i style="width:${pc(push)}%"></i><i class="sms" style="width:${pc(sms)}%"></i></div><div class="kv"><span>${ic('send', 'sm')}Push et in-app</span><b class="num">${push}</b></div><div class="kv"><span>${ic('sms', 'sm')}SMS</span><b class="num">${sms}</b></div><p class="cx-note">Le SMS sert de secours quand l’application est fermée. Il coûte, la notification push non.</p></div>`)}
    ${panel('Messages les plus envoyés', topL.length ? `<ol class="cx-rank">${topL.map(([t, c], k) => `<li><span class="cx-rank-n num">${k + 1}</span><span class="grow">${esc(t)}</span><b class="num">${c}</b></li>`).join('')}</ol>` : cxEmpty('chart', 'Pas encore de données', 'Le classement apparaît après les premiers envois.'))}</div></div>`;
};

/* ---------- tiroirs (fiches) ---------- */
const dHead = (title, sub, extra = '') => `<div class="cx-dh"><div class="grow">${title}${sub ? `<p>${sub}</p>` : ''}${extra}</div><button class="cx-ib" data-a="k_close" aria-label="Fermer">${ic('x')}</button></div>`;
function ctlDrawer(t) {
  let h = '';
  if (t.type === 'bio') return `<div class="drawer-back cx-modal-back"><div class="cx-modal" role="dialog" aria-modal="true">${bioSheetHTML('control', t.purpose, true).replace('Confirmez avec Face ID', 'Confirmez avec votre clé d’accès').replace('Utiliser Face ID', 'Utiliser ma clé d’accès')}</div></div>`;
  if (t.type === 'receipt') return `<div class="drawer-back cx-modal-back" data-a="k_close"><div class="cx-modal wide" role="dialog" aria-modal="true" data-a="noop">${receiptHTML(t)}<div class="cx-actions end no-print"><button class="btn light sm" data-a="k_close">Fermer</button><button class="btn dark sm" data-a="k_print">${ic('printer', 'sm')}Imprimer</button></div></div></div>`;
  if (t.type === 'dossier') {
    const p = byId(S.partners, t.id);
    if (!inScope(p.agency)) return '';
    const req = ['cni', 'permis', 'residence', 'photo']; const okReq = req.filter(k => p.docs[k] === 'valid').length;
    h = dHead(`<div class="row"><span class="avatar lg">${initials(p.name)}</span><div><h2>${esc(p.name)}</h2><p class="num">${esc(p.phone)} · ${esc(agencyName(p.agency))} · inscrit ${dmy(p.joined)}</p><span class="chip ${chipStatus[p.status][1]}">${chipStatus[p.status][0]}</span></div></div>`) + `
    <div class="cx-hint">${ic('eye', 'sm')}<span>Consultation journalisée au nom de ${esc(currentActor().name)}. Ne copiez ni ne photographiez les documents.</span></div>
    <div class="cx-progress"><div class="row between small"><span>Documents obligatoires validés</span><b class="num">${okReq} / 4</b></div><div class="cx-bar"><i style="width:${okReq * 25}%"></i></div></div>
    <div class="cx-docs">${Object.entries(DOC_TYPES).map(([k, dt]) => { const st = p.docs[k] || 'missing'; const [l, c] = DOC_STATUS[st]; return `<div class="cx-doc"><div class="cx-doc-th${st === 'missing' ? ' empty' : ''}">${st === 'missing' ? ic('doc') : docThumb(k)}</div><div class="grow"><b>${esc(dt.name)}${dt.req ? '' : ' <span class="muted">(facultatif)</span>'}</b><span class="chip ${c || 'off'}">${l}</span>${p.docNotes?.[k] ? `<span class="cx-docnote">${esc(p.docNotes[k])}</span>` : ''}</div>${st === 'pending' ? `<div class="cx-actions"><button class="btn xs primary" data-a="k_doc" data-id="${p.id}" data-k="${k}" data-v="valid">Valider</button><button class="btn xs light" data-a="k_doc" data-id="${p.id}" data-k="${k}" data-v="refused">Refuser</button></div>` : ''}</div>`; }).join('')}</div>
    <div class="field" style="margin-top:14px"><label for="k-rr">Motif de refus ou de correction</label><input id="k-rr" class="input" data-bind="ui.control.rejectReason" value="${esc(K().rejectReason)}" placeholder="Ex. photo floue, document expiré"></div>
    <label class="cx-check"><input type="checkbox" data-bind="ui.control.idChecked" ${K().idChecked ? 'checked' : ''}> J’ai vérifié physiquement l’identité et les originaux de ce pilote</label>
    ${K().drawerErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(K().drawerErr)}</div>` : ''}
    <div class="cx-actions sticky"><button class="btn primary sm" data-a="k_activate" data-id="${p.id}" ${p.status === 'active' ? 'disabled' : ''}>Activer le compte</button><button class="btn light sm" data-a="k_correction" data-id="${p.id}">Demander une correction</button><button class="btn light sm cx-danger" data-a="k_rejectAll" data-id="${p.id}">Rejeter le dossier</button></div>`;
  }
  if (t.type === 'partner' || t.type === 'client') {
    const u = byId(t.type === 'partner' ? S.partners : S.clients, t.id); const isP = t.type === 'partner';
    const ms = S.missions.filter(m => (isP ? m.partnerId : m.clientId) === u.id).slice(0, 6);
    h = dHead(`<div class="row"><span class="avatar lg">${initials(u.name)}</span><div><h2>${esc(u.name)}</h2><p class="num">${esc(u.phone)} · ${isP ? 'Pilote' : 'Client'} depuis ${dmy(u.joined)}</p><span class="chip ${chipStatus[u.status][1]}">${chipStatus[u.status][0]}</span></div></div>`) +
    `<div class="cx-kv2">${isP ? `<div><span>Agence</span><b>${esc(agencyName(u.agency))}</b></div><div><span>Véhicule</span><b>${esc(u.vehicle.model)} · ${esc(u.vehicle.plate)}</b></div><div><span>Zen</span><b class="num">${fmt(zenAvail(u))} dispo · ${u.reserved} réservés</b></div><div><span>Missions / note</span><b class="num">${u.missions} · ${u.rating || '—'}</b></div>` : `<div><span>Quartier</span><b>${zoneName(u.zone)}</b></div><div><span>Commandes</span><b class="num">${u.orders}</b></div><div><span>Fidélité</span><b>${tierOf(u.points).n} · <span class="num">${fmt(u.points)}</span> pts</b></div><div><span>Litiges</span><b class="num">${S.disputes.filter(d => d.clientId === u.id).length}</b></div>`}</div>
    ${u.note ? `<div class="cx-hint">${ic('info', 'sm')}<span>${esc(u.note)}</span></div>` : ''}
    <h3 class="cx-h3">Dernières missions</h3>${ms.map(m => `<div class="cx-li static"><b class="num">${m.id}</b><span class="grow">${routeTxt(m.from, m.to)}</span>${mChip(m.status)}</div>`).join('') || '<div class="cx-empty">Aucune mission.</div>'}
    <div class="cx-actions sticky"><button class="btn primary sm" data-a="k_fOpen" data-t="${t.type}" data-id="${u.id}">${ic('user', 'sm')}Ouvrir la fiche et les outils</button></div>
    ${K().role === 'admin' ? `<div class="cx-actions sticky">${u.status === 'suspended' ? `<button class="btn primary sm" data-a="k_suspend" data-t="${t.type}" data-id="${u.id}" data-v="active">Réactiver</button>` : `<button class="btn light sm cx-danger" data-a="k_suspend" data-t="${t.type}" data-id="${u.id}" data-v="suspended">Suspendre</button>`}</div>` : '<p class="cx-note">Suspension réservée à l’administration centrale.</p>'}`;
  }
  if (t.type === 'mission') {
    const m = byId(S.missions, t.id); const freeP = S.partners.filter(p => p.status === 'active' && p.online && !activeOf(p.id) && p.id !== m.partnerId);
    h = dHead(`<span class="muted small">${SERVICES[m.service].name}</span><h2 class="num">Mission ${m.id}</h2>`, '', `<div style="margin-top:6px">${mChip(m.status)}</div>`) +
    `<div class="cx-mapbox" style="height:210px">${mapSVG({ theme: isDark() ? 'dark' : 'light', mission: m, aspect: 470 / 210, pxWidth: 470 })}</div>
    <div class="cx-kv2" style="margin-top:14px"><div><span>Client</span><b>${esc(byId(S.clients, m.clientId)?.name)}</b></div><div><span>Pilote</span><b>${m.partnerId ? esc(byId(S.partners, m.partnerId).name) : '—'}</b></div><div><span>Trajet</span><b>${routeTxt(m.from, m.to)}</b></div><div><span>Prix / commission</span><b class="num">${fcfa(m.price)} / ${fcfa(m.commission)}</b></div><div><span>Coût en Zen</span><b class="num">${m.zenCost}</b></div><div><span>Distance</span><b class="num">${km(m.km)}</b></div></div>
    <h3 class="cx-h3">Historique</h3>${timeline([...m.log].reverse().map(l => ({ ts: l.ts, t: STAGE_LABEL[l.s], s: dmy(l.ts), tone: mTone(l.s) })))}
    ${!['done', 'cancelled'].includes(m.status) ? `<div class="cx-actions sticky col">${ACTIVE.includes(m.status) && freeP.length ? `<div class="row"><select class="input sm grow" aria-label="Réaffecter" data-bind="ui.control.reassign">${freeP.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select><button class="btn xs dark" data-a="k_reassign" data-id="${m.id}">Réaffecter</button></div>` : ''}<button class="btn light sm cx-danger" data-a="k_cancelM" data-id="${m.id}">Annuler la mission (Zen rendus au pilote)</button></div>` : ''}`;
  }
  if (t.type === 'dispute') {
    const d = byId(S.disputes, t.id); if (!d || !inScope(d.agency)) return '';
    const c = byId(S.clients, d.clientId), p = byId(S.partners, d.partnerId), m = byId(S.missions, d.missionId);
    const dec = K().dDec || (K().dDec = { type: 'refund_part', amount: String(Math.round(d.amount / 2 / 50) * 50 || ''), channel: 'Espèces au guichet', note: '' });
    const open = ['open', 'review'].includes(d.status);
    h = dHead(`<span class="cx-kind">${ic(DISPUTE_KIND[d.kind][1], 'sm')}${DISPUTE_KIND[d.kind][0]}</span><h2 class="num">Litige ${d.id}</h2>`, `${d.from === 'client' ? 'Client' : 'Pilote'} · ${esc(agencyName(d.agency))} · ouvert ${when(d.ts)}`, `<div style="margin-top:6px"><span class="chip ${DISPUTE_ST[d.status][1]}">${DISPUTE_ST[d.status][0]}</span></div>`) +
    `<div class="cx-claim"><p>${esc(d.desc)}</p><div class="cx-kv2"><div><span>Client</span><b>${esc(c?.name || '—')}</b></div><div><span>Pilote</span><b>${esc(p?.name || '—')}</b></div><div><span>Mission</span><b class="num">${d.missionId}</b></div><div><span>Montant réclamé</span><b class="num">${d.amount ? fcfa(d.amount) : '—'}</b></div></div></div>
    <h3 class="cx-h3">Preuves de la mission</h3>${m ? `<div class="cx-proofs"><div>${fakePhoto('pickup', m)}</div><div>${fakePhoto('delivery', m)}</div></div>
      <div class="cx-kv2"><div><span>QR de réception</span><b>${m.status === 'done' ? (m.proof?.qrBy === 'client' ? 'Scanné par le client' : 'Scanné par le pilote') : 'Pas encore scanné'}</b></div><div><span>Photos reçues par GOZEN</span><b>${[m.proof?.pickupPhoto ? 'départ' : '', m.proof?.dropPhoto ? 'arrivée' : ''].filter(Boolean).join(' et ') || 'Aucune'}</b></div></div>
      <div class="cx-mapbox" style="height:150px;margin-top:10px">${mapSVG({ theme: isDark() ? 'dark' : 'light', mission: m, aspect: 470 / 150, pxWidth: 470 })}</div>` : '<div class="cx-empty">Mission introuvable dans la maquette.</div>'}
    <h3 class="cx-h3">Échanges</h3><div class="cx-msgs">${d.msgs.map(x => `<div class="cx-msg ${x.from}"><b>${esc(x.who)}</b><p>${esc(x.text)}</p><time class="num">${hhmm(x.ts)}</time></div>`).join('') || '<div class="cx-empty">Aucun échange pour l’instant.</div>'}</div>
    ${open ? `<div class="cx-reply"><input class="input" aria-label="Message" placeholder="Écrire au client et au pilote (SMS simulé)" data-bind="ui.control.dMsg" value="${esc(K().dMsg || '')}"><button class="btn dark sm" data-a="k_dMsg" data-id="${d.id}">${ic('send', 'sm')}Envoyer</button></div>
${K().role === 'admin' ? `<h3 class="cx-h3">Décision administrative</h3><div class="cx-form2"><div class="field"><label for="k-dt">Décision</label><select id="k-dt" class="input" data-bind="ui.control.dDec.type">${Object.entries(DECISIONS).map(([v, l]) => `<option value="${v}" ${dec.type === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${['refund_full', 'refund_part', 'credit', 'zen_back'].includes(dec.type) ? `<div class="field"><label for="k-da">${dec.type === 'zen_back' ? 'Zen à recréditer' : 'Montant (FCFA)'}</label><input id="k-da" class="input num" inputmode="numeric" data-bind="ui.control.dDec.amount" value="${esc(dec.type === 'refund_full' ? d.amount : dec.amount)}" ${dec.type === 'refund_full' ? 'disabled' : ''}></div>` : ''}
      ${['refund_full', 'refund_part'].includes(dec.type) ? `<div class="field"><label for="k-dc">Remboursé par</label><select id="k-dc" class="input" data-bind="ui.control.dDec.channel">${['Espèces au guichet', 'Orange Money', 'Moov Money'].map(x => `<option ${dec.channel === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>` : ''}</div>
    ${['refund_full', 'refund_part'].includes(dec.type) && d.partnerId ? `<div class="cx-form2"><div class="field"><label for="k-df">Responsabilité</label><select id="k-df" class="input" data-bind="ui.control.dDec.fault"><option value="pilot" ${dec.fault !== 'none' ? 'selected' : ''}>Faute du pilote : il rembourse GOZEN</option><option value="none" ${dec.fault === 'none' ? 'selected' : ''}>Sans faute : GOZEN prend en charge</option></select></div><div class="field"><label for="k-dmo">Échéancier du pilote</label><select id="k-dmo" class="input" data-bind="ui.control.dDec.months">${[1, 3, 6].map(n => `<option value="${n}" ${String(dec.months || 3) === String(n) ? 'selected' : ''}>${n} mois</option>`).join('')}</select></div></div><p class="cx-note">${dec.fault !== 'none' ? 'Le client est remboursé par GOZEN. Le pilote doit le montant remboursé plus les frais LigdiCash, retenus à 30 % sur ses gains.' : 'Le client est remboursé, GOZEN supporte le montant et les frais LigdiCash.'}</p>` : ''}
    <div class="field"><label for="k-dn">Motivation (visible par les parties)</label><input id="k-dn" class="input" data-bind="ui.control.dDec.note" value="${esc(dec.note)}" placeholder="Motif et éléments vérifiés"></div>
    ${K().drawerErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(K().drawerErr)}</div>` : ''}
    <div class="cx-actions sticky">${d.status === 'open' ? `<button class="btn light sm" data-a="k_dReview" data-id="${d.id}">Prendre en charge</button>` : ''}<button class="btn primary sm" data-a="k_dDecide" data-id="${d.id}">Appliquer la décision</button></div>` : `<h3 class="cx-h3">Transmission à l’administration</h3><p class="cx-note">Vous pouvez instruire le dossier, échanger avec les parties et transmettre le litige. Les remboursements, avoirs et arbitrages sont réservés à l’administration centrale.</p><div class="field"><label for="k-dn">Motif de transmission</label><input id="k-dn" class="input" data-bind="ui.control.dDec.note" value="${esc(dec.note)}" placeholder="Résumez les vérifications et le motif d’escalade"></div>${K().drawerErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(K().drawerErr)}</div>` : ''}<div class="cx-actions sticky">${d.status === 'open' ? `<button class="btn light sm" data-a="k_dReview" data-id="${d.id}">Prendre en charge</button>` : ''}<button class="btn primary sm" data-a="k_escalate" data-id="${d.id}">Transmettre à l’administration</button></div>`}`
      : d.decision ? `<h3 class="cx-h3">Décision</h3><div class="cx-claim"><b>${DECISIONS[d.decision.type]}${d.decision.amount ? ' · ' + (d.decision.type === 'zen_back' ? d.decision.amount + ' Zen' : fcfa(d.decision.amount)) : ''}</b><p>${esc(d.decision.note || '')}</p><span class="tiny muted">${esc(d.decision.by)} · ${dmy(d.decision.ts)} ${hhmm(d.decision.ts)}${d.decision.channel ? ' · ' + esc(d.decision.channel) : ''}</span></div>` : `<div class="cx-hint">${ic('info', 'sm')}<span>Litige escaladé : la décision revient à l’administration centrale.</span></div>${K().role === 'admin' && d.status === 'escalated' ? `<div class="cx-actions"><button class="btn dark sm" data-a="k_dReopen" data-id="${d.id}">Reprendre l’instruction</button></div>` : ''}`}`;
  }
  if (t.type === 'post') {
    if (K().role !== 'admin') return '';
    const d = K().postDraft; if (!d) return '';
    const staff = (S.staff || []).filter(x => x.agency === d.agency); const isNew = !d.id;
    if (d.agentId && !staff.some(x => x.id === d.agentId)) d.agentId = '';
    h = dHead(`<span class="muted small">Poste de travail</span><h2>${isNew ? 'Nouveau poste' : esc(d.name || 'Poste')}</h2>`, isNew ? 'Créez un poste et affectez-lui un agent de l’agence.' : `${esc(agencyName(d.agency))} · ${esc(d.id)}`) +
    `<div class="cx-form2"><div class="field"><label for="k-pn">Nom du poste</label><input id="k-pn" class="input" data-bind="ui.control.postDraft.name" value="${esc(d.name)}" placeholder="Ex. Accueil 3"></div>
      <div class="field"><label for="k-pag">Agence</label><select id="k-pag" class="input" data-bind="ui.control.postDraft.agency" ${isNew ? '' : 'disabled'}>${S.agencies.map(a => `<option value="${a.id}" ${d.agency === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="k-pfn">Fonction et file</label><select id="k-pfn" class="input" data-bind="ui.control.postDraft.fn">${Object.entries(POST_FN).map(([v, l]) => `<option value="${v}" ${d.fn === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label for="k-pas">Agent affecté</label><select id="k-pas" class="input" data-bind="ui.control.postDraft.agentId"><option value="">Aucun agent</option>${staff.map(x => `<option value="${x.id}" ${d.agentId === x.id ? 'selected' : ''}>${esc(x.name)} · ${esc(x.post)}</option>`).join('')}</select></div>
      <div class="field"><label for="k-pfr">Début de service</label><input id="k-pfr" class="input num" inputmode="numeric" maxlength="5" placeholder="07:30" data-bind="ui.control.postDraft.from" value="${esc(d.from)}"></div>
      <div class="field"><label for="k-pto2">Fin de service</label><input id="k-pto2" class="input num" inputmode="numeric" maxlength="5" placeholder="16:00" data-bind="ui.control.postDraft.to" value="${esc(d.to)}"></div></div>
    <div class="cx-hint">${ic('info', 'sm')}<span>Le poste reçoit les tickets de sa file : ${POST_FN[d.fn].toLowerCase()}. Désactiver un poste le retire de la file sans effacer son historique.</span></div>
    ${K().drawerErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(K().drawerErr)}</div>` : ''}
    <div class="cx-actions sticky"><button class="btn primary sm" data-a="k_postSave">${isNew ? 'Créer le poste' : 'Enregistrer'}</button><button class="btn light sm" data-a="k_close">Annuler</button></div>`;
  }
  if (t.type === 'visit') {
    const v = byId(S.visits, t.id); if (!v || !inScope(v.agency)) return '';
    const post = v.post && byId(S.posts, v.post); const esca = t.mode === 'escalate'; const ag = byId(S.agencies, v.agency);
    h = dHead(`<span class="muted small">${esca ? 'Transmettre à un responsable' : 'Clôturer la visite'}</span><h2 class="num">Ticket ${v.no}</h2>`, `${esc(v.name)} · ${DESK_REASONS[v.reason]}`, `<div style="margin-top:6px"><span class="chip ${DESK_PRIO[v.prio][1]}">${DESK_PRIO[v.prio][0]}</span></div>`) +
    `<div class="cx-kv2"><div><span>Arrivée</span><b class="num">${hhmm(v.ts)}</b></div><div><span>Poste</span><b>${post ? esc(post.name) : '—'}</b></div><div><span>Personne</span><b>${v.kind === 'partner' ? 'Pilote' : 'Client'}</b></div><div><span>Responsable de l’agence</span><b>${esc(ag.manager)}</b></div></div>
    ${esca ? `<p class="cx-note">Le responsable reçoit le ticket dans sa file avec votre motif. Le client reste dans la file, marqué « Transmis ».</p><div class="field" style="margin-top:12px"><label for="k-vn2">Motif de transmission (obligatoire)</label><input id="k-vn2" class="input" data-bind="ui.control.vNote" value="${esc(K().vNote || '')}" placeholder="Ex. remboursement à autoriser, document douteux"></div>`
      : `<div class="field" style="margin-top:12px"><label for="k-vi">Issue de la visite</label><select id="k-vi" class="input" data-bind="ui.control.vIssue">${Object.entries(DESK_ISSUE).map(([x, l]) => `<option value="${x}" ${(K().vIssue || 'solved') === x ? 'selected' : ''}>${l}</option>`).join('')}</select></div><div class="field"><label for="k-vn2">Note pour le dossier (facultatif)</label><input id="k-vn2" class="input" data-bind="ui.control.vNote" value="${esc(K().vNote || '')}" placeholder="Ce qui a été fait ou convenu"></div><p class="cx-note">Un reçu fictif est généré : il prouve la visite, sans valeur comptable.</p>`}
    ${K().drawerErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(K().drawerErr)}</div>` : ''}
    <div class="cx-actions sticky"><button class="btn primary sm" data-a="${esca ? 'k_vEscalate' : 'k_vClose'}" data-id="${v.id}">${esca ? 'Transmettre au responsable' : 'Clôturer et éditer le reçu'}</button><button class="btn light sm" data-a="k_close">Annuler</button></div>`;
  }
  if (t.type === 'tool') h = kToolDrawer(t);
  if (t.type === 'qr') h = kQrDrawer();
  if (t.type === 'period') h = kPeriodDrawer(t);
  return `<div class="drawer-back" data-a="k_close"><div class="drawer cx-drawer" role="dialog" aria-modal="true" data-a="noop">${h}</div></div>`;
}
function receiptHTML(t) {
  const { ag, lines, title, ref, total, ts, extra, qt, amt } = receiptData(t);
  return `<div class="cx-receipt"><div class="cx-rc-h">${logoMark(30)}<div><b>GOZEN</b><span>${esc(ag)} · Bamako</span></div></div><h2>${title}</h2><div class="cx-rc-ref num">${esc(ref)} · ${dmy(ts)} ${hhmm(ts)}</div>${lines.map(([a, b]) => `<div class="cx-rc-l"><span>${a}</span><b>${esc(b ?? '—')}</b></div>`).join('')}<div class="cx-rc-tot"><span>${extra || 'Total'}</span><b class="num">${esc(total)}</b></div><div class="cx-rc-qr">${secureQR(qt, String(ref), amt, ts, { px: 96, compact: true, title: title })}</div><p>Document simulé, sans valeur comptable · Maquette GOZEN</p></div>`;
}
/* moyen de paiement réel et agence, à partir du libellé enregistré (« Espèces · Agence ACI 2000 », « Agence Faladié »…) */
const PAY_METHODS = ['Espèces', 'Orange Money', 'Moov Money', 'Wave', 'Carte'];
function payParts(raw) { const parts = String(raw || '').split(' · '); const m = parts.find(x => PAY_METHODS.some(p => x.startsWith(p))); const ag = parts.find(x => /^Agence/.test(x)); return { m: m || (ag ? 'Espèces' : (raw || '—')), ag }; }
/* données d'un document imprimable (reçu, bon, bordereau, étiquette) et paramètres de son QR signé */
function receiptData(t) {
  const ag = agencyName(myAgency()); let lines = [], title = 'Reçu', ref = '', total = '', ts = now(), extra = '';
  if (t.kind === 'tx') { const x = byId(S.tx, t.id); ref = x.ref; ts = x.ts; title = 'Reçu de vente de Zen'; const pm = payParts(x.method); lines = [['Pilote', byId(S.partners, x.partnerId)?.name], ['Zen crédités', x.zen + ' Zen'], ['Paiement', pm.m], ...(pm.ag ? [['Agence', pm.ag]] : []), ['Agent', x.by]]; total = x.fcfa != null ? fcfa(x.fcfa) : '—'; }
  if (t.kind === 'cash') { const x = byId(S.cashOps, t.id); ref = x.ref || x.id; ts = x.ts; title = x.dir === 'out' ? 'Bon de remboursement' : 'Reçu d’encaissement'; lines = [['Opération', x.label], ['Moyen', x.method], ['Agence', agencyName(x.agency)], ['Agent', x.by]]; total = (x.dir === 'out' ? '−' : '') + fcfa(x.amount); }
  if (t.kind === 'close') { const x = byId(S.cashClosures, t.id); ref = x.id; ts = x.ts; title = 'Bordereau de clôture de caisse'; lines = [['Agence', agencyName(x.agency)], ['Espèces attendues', fcfa(x.expected)], ['Espèces comptées', fcfa(x.counted)], ['Agent', x.by], ...(x.note ? [['Justification', x.note]] : [])]; total = (x.diff > 0 ? '+' : x.diff < 0 ? '−' : '') + fcfa(Math.abs(x.diff)); extra = 'Écart'; }
  if (t.kind === 'parcel') { const x = byId(S.parcels, t.id); ref = x.id; ts = x.ts; title = 'Étiquette de dépôt'; lines = [['Expéditeur', byId(S.clients, x.clientId)?.name], ['Destinataire', x.rec.name + ' · ' + x.rec.phone], ['Livraison', zoneName(x.to)], ['Contenu', x.desc + ' · ' + String(x.weight).replace('.', ',') + ' kg'], ['Agence de dépôt', agencyName(x.agency)]]; total = x.missionId || 'En attente'; extra = 'Mission'; }
  if (t.kind === 'visit') { const x = byId(S.visits, t.id); const post = x.post && byId(S.posts, x.post); ref = x.receipt; ts = x.closedTs; title = 'Reçu de passage à l’accueil'; lines = [['Ticket', x.no], ['Personne', x.name + (x.kind === 'partner' ? ' (pilote)' : ' (client)')], ['Motif', DESK_REASONS[x.reason]], ['Poste', post ? post.name : '—'], ['Agent', x.closedBy || x.servedBy || '—'], ['Attente', Math.max(0, Math.round(((x.startedTs || x.closedTs) - x.ts) / 60000)) + ' min'], ['Issue', DESK_ISSUE[x.issue]], ...(x.escalation ? [['Transmis à', x.escalation.to]] : []), ...(x.note ? [['Note', x.note]] : [])]; total = x.no; extra = 'Ticket'; }
  const cashOut = t.kind === 'cash' && (byId(S.cashOps, t.id) || {}).dir === 'out';
  const qt = cashOut ? 'B' : ({ tx: 'Z', cash: 'C', close: 'K', parcel: 'E', visit: 'V' }[t.kind] || 'C');
  return { ag, lines, title, ref, total, ts, extra, qt, amt: parseInt(String(total).replace(/\D/g, '')) || 0 };
}
/* documents signés connus de l'agence : sert à retrouver un code court de vérification */
function kQrIndex() {
  const out = [], add = (kind, id) => { try { const d = receiptData({ kind, id }); if (!d.ref) return; out.push({ kind, id, d, tok: qrToken(d.qt, String(d.ref), d.amt, d.ts) }); } catch (e) { /* document incomplet : ignoré */ } };
  S.tx.filter(x => x.type === 'zen_buy' && x.by && x.ref).forEach(x => add('tx', x.id));
  (S.cashOps || []).filter(x => inScope(x.agency)).forEach(x => add('cash', x.id));
  (S.cashClosures || []).filter(x => inScope(x.agency)).forEach(x => add('close', x.id));
  (S.parcels || []).filter(x => inScope(x.agency)).forEach(x => add('parcel', x.id));
  (S.visits || []).filter(x => x.receipt && inScope(x.agency)).forEach(x => add('visit', x.id));
  return out;
}
function kQrCheck(raw) {
  const v = String(raw || '').trim(); if (!v) return { st: 'empty' };
  if (/^GZ1\./i.test(v)) {
    const tok = v.replace(/\s/g, ''); if (!qrVerify(tok)) return { st: 'bad', why: 'La signature ne correspond pas. Ce document a été modifié ou n’a pas été émis par GOZEN.' };
    const p = tok.split('.'); const hit = kQrIndex().find(x => x.tok === tok);
    return { st: 'ok', type: p[1], ref: p[2], amt: +p[3], ts: +p[4] * 1000, short: qrShort(tok), hit };
  }
  const code = v.toUpperCase().replace(/[^0-9A-F]/g, ''); if (code.length !== 8) return { st: 'bad', why: 'Format non reconnu. Saisissez le code de 8 caractères (ex. 3F2A-91C0) ou le texte complet lu dans le QR.' };
  const hit = kQrIndex().find(x => qrShort(x.tok).replace('-', '') === code);
  if (!hit) return { st: 'bad', why: 'Aucun document de votre agence ne porte ce code. Ne remettez rien et appelez un responsable.' };
  return { st: 'ok', type: hit.d.qt, ref: String(hit.d.ref), amt: hit.d.amt, ts: hit.d.ts, short: qrShort(hit.tok), hit };
}
function kQrDrawer() {
  const k = K(); const r = k.qrRes; const head2 = dHead(`<span class="muted small">Outil de l’agent</span><h2>Vérifier un QR</h2>`, 'Reçu, bon, étiquette ou ticket présenté par un client ou un pilote.');
  let res = '';
  if (r && r.st === 'ok') {
    const h = r.hit;
    res = `<div class="cx-qr-res ok" role="status"><span class="cx-state-ic ok">${ic('check')}</span><div class="grow"><b>Document authentique</b><span>Signature GOZEN valide · code ${esc(r.short)}</span></div></div>
    <div class="cx-kv2"><div><span>Type</span><b>${esc(QR_TYPES[r.type] || r.type)}</b></div><div><span>Référence</span><b class="num">${esc(r.ref)}</b></div><div><span>Montant signé</span><b class="num">${r.amt ? fcfa(r.amt) : '—'}</b></div><div><span>Émis le</span><b class="num">${dmy(r.ts)} ${hhmm(r.ts)}</b></div></div>
    ${h ? `<div class="cx-hint">${ic('info', 'sm')}<span>Document retrouvé dans votre agence : comparez avec le papier présenté.</span></div><div class="cx-actions"><button class="btn light sm" data-a="k_receipt" data-k="${h.kind}" data-id="${h.id}">${ic('doc', 'sm')}Voir le document d’origine</button></div>` : `<div class="cx-hint">${ic('info', 'sm')}<span>Signature valide, mais ce document vient d’une autre agence ou de l’application : vérifiez la référence avec le client.</span></div>`}`;
  } else if (r && r.st === 'bad') res = `<div class="cx-qr-res bad" role="alert"><span class="cx-state-ic bad">${ic('alert')}</span><div class="grow"><b>Document non reconnu</b><span>${esc(r.why)}</span></div></div>`;
  const samp = kQrIndex()[0];
  return head2 + `<p class="cx-note">Scannez le QR avec la douchette, ou saisissez le code de vérification imprimé sous le QR. La vérification se fait sans connexion : seule une signature GOZEN est acceptée.</p>
    <div class="field"><label for="k-qr">Code de vérification ou texte du QR</label><input id="k-qr" class="input num" autocomplete="off" spellcheck="false" placeholder="ex. 3F2A-91C0" data-bind="ui.control.qrIn" value="${esc(k.qrIn || '')}"></div>
    ${samp ? `<p class="cx-demo small">Démo : essayez <button class="btn xs light" data-a="k_qrDemo">${esc(qrShort(samp.tok))}</button> ou <button class="btn xs light" data-a="k_qrDemo" data-v="fake">un code falsifié</button></p>` : ''}
    ${res}
    <div class="cx-actions sticky"><button class="btn primary sm" data-a="k_qrCheck" data-enter>${ic('shield', 'sm')}Vérifier</button><button class="btn light sm" data-a="k_close">Fermer</button></div>`;
}

/* ---------- actions ---------- */
function cashOp(o) { S.cashOps.unshift(Object.assign({ id: seq('CA'), ts: now(), agency: myAgency(), by: currentActor().name }, o)); }
function orderFor(clientId, d) { const prev = S.ui.client.current; S.ui.client.current = clientId; try { return createOrder(d); } finally { S.ui.client.current = prev; } }
function lgFail(l, em, why) {
  const key = em || '(vide)'; const f = l.fails || (l.fails = {}); f[key] = (f[key] || 0) + 1;
  S.sec.failed.unshift({ ts: now(), app: K().portal === 'admin' ? 'GOZEN Admin' : 'GOZEN Agent', who: key, reason: why });
  return f[key];
}
/* mot de passe tapé : gardé seulement dans la mémoire de la page (propriété non énumérable, donc jamais écrite
   dans le localStorage par save()). js/gz-guard.js le passe à la vérification puis l'efface à chaque sortie d'étape. */
const lgSecret = () => { const k = K(); if (!Object.getOwnPropertyDescriptor(k, 'lgSecret')) Object.defineProperty(k, 'lgSecret', { value: {}, writable: true, enumerable: false, configurable: true }); return k.lgSecret; };
const lgBioReset = () => { bioStop('control'); Object.assign(K(), { bioPhase: 'idle', bioPin: false, bioPinErr: false, bioHold: false, bioCam: '', bioScan: false, bioFail: false }); };
Object.assign(A, {
  k_fill: d => { Object.assign(K().login, { email: d.e, err: '', view: '' }); lgSecret().pass = 'Gozen#2026'; commit(); lgFocus('k-pw'); },
  k_login1: () => {
    const k = K(), l = k.login, sp = k.portal === 'admin' ? 'admin' : 'agent';
    let em = lgEmail(); const byMat = (S.staff || []).find(x => x.id.toLowerCase() === em); if (byMat) { em = byMat.email; l.email = em; }
    if (!em || !l.pass) { l.err = 'Saisissez votre identifiant et votre mot de passe.'; commit(); return lgFocus(em ? 'k-pw' : 'k-em'); }
    if (l.lockUntil && l.lockUntil > Date.now()) { l.err = 'Connexion bloquée pendant 15 minutes après plusieurs erreurs.'; return commit(); }
    const acc = ACCOUNTS[em]; const st = lgStaff(em);
    if (st && st.locked) { l.err = 'Accès verrouillé après plusieurs erreurs. Demandez le déblocage à l’administrateur.'; l.pass = ''; return commit(); }
    if (!acc || (st && !st.active) || l.pass !== 'Gozen#2026') {
      const n = lgFail(l, em, 'Identifiant ou mot de passe incorrect'); l.pass = '';
      if (n >= LG_MAX) {
        l.fails[em] = 0;
        if (st) { st.locked = true; audit('Accès agent verrouillé après 3 erreurs', st.name, { name: 'Système', role: 'Sécurité' }); l.err = 'Trop d’erreurs : votre accès est verrouillé. Seul l’administrateur peut le débloquer.'; }
        else { l.lockUntil = Date.now() + 15 * 60000; l.err = 'Trop d’erreurs : connexion bloquée 15 minutes. Une alerte est envoyée.'; }
        S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'bad', text: `${LG_MAX} erreurs de connexion pour ${em} : accès verrouillé` });
      } else l.err = `Identifiant ou mot de passe incorrect. Encore ${LG_MAX - n} essai${LG_MAX - n > 1 ? 's' : ''} avant le verrouillage.`;
      commit(); return lgFocus('k-pw');
    }
    if (acc.role !== sp) {
      l.pass = '';
      if (acc.role === 'agent') {
        l.err = 'Accès refusé : un compte agent ne peut pas ouvrir GOZEN Admin. La tentative est enregistrée et signalée.';
        S.sec.failed.unshift({ ts: now(), app: 'GOZEN Admin', who: em, reason: 'Agent vers Administration refusé' });
        S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'warn', text: `${acc.name} (${em}) a tenté d’ouvrir GOZEN Admin : refusé` });
        audit('Tentative d’accès refusée : GOZEN Admin par un compte agent', acc.name, { name: acc.name, role: 'Agent hors session' });
      } else l.err = 'Identifiant ou mot de passe incorrect.';
      return commit();
    }
    if (l.fails) l.fails[em] = 0;
    Object.assign(l, { err: '', info: '', step: 2, totp: '', otpFails: 0, smsN: 1, devReq: '', devOk: false, keyPh: '', fac: sp === 'admin' ? 'key' : '', ch: sp === 'admin' ? 'app' : (l.ch || 'sms') });
    if (l.ch === 'sms') l.sms = lgSms();
    l.totp = l.ch === 'sms' ? l.sms : totpNow(); // maquette : le code est déjà rempli, il suffit de valider
    S.sec.log.unshift({ ts: now(), app: 'control', ev: 'Mot de passe vérifié · ' + em }); commit(); lgFocus('k-otp');
  },
  k_lspace: d => { K().lspace = d.v === 'admin' ? 'admin' : 'agent'; const l = K().login; l.err = ''; l.email = ''; l.pass = ''; commit(); },
  k_login2: () => {
    const k = K(), l = k.login, sp = k.portal === 'admin' ? 'admin' : 'agent'; const code = String(l.totp || '').replace(/\s/g, '');
    if (!/^\d{6}$/.test(code)) { l.err = 'Le code contient 6 chiffres.'; commit(); return lgFocus('k-otp'); }
    const good = sp === 'agent' && l.ch === 'sms' ? l.sms : totpNow();
    if (code !== good) {
      l.otpFails = (l.otpFails || 0) + 1; l.totp = '';
      if (l.otpFails >= LG_MAX) { lgFail(l, lgEmail(), 'Code à usage unique incorrect (3 fois)'); S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'warn', text: `3 codes incorrects pour ${lgEmail()} : connexion annulée` }); Object.assign(l, { step: 1, pass: '', otpFails: 0, err: 'Trois codes incorrects : la connexion est annulée par sécurité. Recommencez.' }); commit(); return lgFocus('k-pw'); }
      l.err = `Code incorrect ou expiré. Encore ${LG_MAX - l.otpFails} essai${LG_MAX - l.otpFails > 1 ? 's' : ''}.`; commit(); return lgFocus('k-otp');
    }
    Object.assign(l, { err: '', info: '', totp: '' }); S.sec.log.unshift({ ts: now(), app: 'control', ev: 'Code à usage unique validé (' + (sp === 'agent' && l.ch === 'sms' ? 'SMS' : 'application') + ')' });
    if (sp === 'agent' && !lgKnown(lgEmail())) {
      const st = lgStaff(lgEmail()); l.step = 6; l.devReq = seq('DV'); l.devOk = false;
      S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'warn', text: `Nouvel appareil pour ${st?.name || lgEmail()} : approbation demandée (${l.devReq})` });
      audit('Nouvel appareil : approbation demandée (' + lgDevice() + ')', st?.name || lgEmail(), { name: st?.name || lgEmail(), role: 'Agent hors session' });
    } else l.step = 3;
    commit(); lgFocus('k-lg-title');
  },
  k_login3: () => ctlLoginFinish(),
  k_lView: d => { const l = K().login; l.view = d.v || ''; l.err = ''; commit(); lgFocus(d.v === 'forgot' ? 'k-fem' : d.v === 'sent' ? 'k-lg-title' : 'k-em'); },
  k_lShow: () => { K().login.show = !K().login.show; commit(); },
  k_lCh: d => { const l = K().login; l.ch = d.v === 'app' ? 'app' : 'sms'; l.totp = ''; l.err = ''; if (l.ch === 'sms' && !l.sms) l.sms = lgSms(); l.totp = l.ch === 'sms' ? l.sms : totpNow(); commit(); lgFocus('k-otp'); },
  k_lResend: () => { const l = K().login; if ((l.smsN || 1) >= 3) { l.err = 'Trois SMS déjà envoyés. Utilisez l’application d’authentification ou attendez 10 minutes.'; return commit(); } l.smsN = (l.smsN || 1) + 1; l.sms = lgSms(); l.err = ''; commit(); toast('control', 'Nouveau code envoyé par SMS (simulé)'); },
  k_lForgot: () => {
    const l = K().login; let em = lgEmail(); const byMat = (S.staff || []).find(x => x.id.toLowerCase() === em); if (byMat) em = byMat.email;
    if (!em) { l.err = 'Indiquez votre matricule ou votre adresse professionnelle.'; commit(); return lgFocus('k-fem'); }
    const st = lgStaff(em); l.fref = seq('RST');
    if (st) { st.pwReq = now(); st.pwWhy = l.fwhy || 'forgot'; S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'warn', text: `${st.name} demande la réinitialisation de son mot de passe (${l.fref})` }); audit('Demande de réinitialisation du mot de passe (' + l.fref + ')', st.id, { name: st.name, role: 'Agent hors session' }); }
    l.view = 'sent'; l.err = ''; commit(); lgFocus('k-lg-title');
  },
  k_lDevCheck: () => { const l = K().login; l.info = 'Pas encore d’accord. Votre responsable a reçu la demande ; réessayez dans un instant.'; commit(); },
  k_lDevOk: () => {
    const l = K().login; const em = lgEmail(); const st = lgStaff(em); const mgr = byId(S.agencies, st?.agency)?.manager || 'Responsable';
    l.devOk = true; l.info = ''; K().devices = [...new Set([...(K().devices || LG_KNOWN), em])];
    audit('Appareil approuvé : ' + lgDevice() + ' (' + l.devReq + ')', st?.name || em, { name: mgr, role: 'Responsable d’agence' }); commit();
  },
  k_lDevNext: () => { const l = K().login; if (!l.devOk) return; l.step = 3; l.err = ''; commit(); lgFocus('k-lg-title'); },
  k_lBack: d => { const l = K().login; if (l.keyPh) return; lgBioReset(); Object.assign(l, { step: +d.v || 1, err: '', info: '', totp: '' }); if (l.step === 1) l.pass = ''; if (l.step === 2 && l.ch === 'sms' && !l.sms) l.sms = lgSms(); commit(); lgFocus(l.step === 1 ? 'k-pw' : l.step === 2 ? 'k-otp' : 'k-lg-title'); },
  k_lCancel: () => { lgBioReset(); K().login = { email: '', pass: '', totp: '', step: 1 }; S.sec.log.unshift({ ts: now(), app: 'control', ev: 'Connexion annulée avant l’ouverture du poste' }); commit(); },
  k_lFac: d => { const l = K().login; lgBioReset(); l.fac = d.v === 'bio' ? 'bio' : 'key'; l.err = ''; commit(); },
  k_lKey: () => {
    const l = K().login; if (l.keyPh || l.step !== 3) return; l.keyPh = 'touch'; commit();
    setTimeout(() => { const L = K().login; if (L.step !== 3 || !L.keyPh) return; L.keyPh = ''; L.f3 = 'Clé de sécurité'; S.sec.log.unshift({ ts: now(), app: 'control', ev: 'Clé de sécurité validée' }); ctlLoginFinish(); }, REDUCED() ? 250 : 1100);
  },
  k_lShAg: d => { const l = K().login; const st = lgStaff(lgEmail()); if (!st || d.v !== st.agency) return; l.shAg = d.v; commit(); },
  k_lShPost: d => { K().login.shPost = d.v; K().login.err = ''; commit(); },
  k_lShift: () => {
    const l = K().login; const em = lgEmail(); const st = lgStaff(em); if (!st) return;
    const post = byId(S.posts || [], l.shPost); if (!post || post.agency !== st.agency) { l.err = 'Choisissez votre poste du jour.'; return commit(); }
    let counted = null;
    if (lgCashRole(st)) {
      const raw = String(l.shCount || '').replace(/\s/g, ''); counted = Number(raw);
      if (!raw || isNaN(counted)) { l.err = 'Comptez le fond de caisse et saisissez le montant.'; commit(); return lgFocus('k-shc'); }
      if (counted !== LG_FLOAT && !String(l.shNote || '').trim()) { l.err = 'Le fond compté ne correspond pas : expliquez l’écart.'; commit(); return lgFocus('k-shn'); }
    }
    const shift = { agency: st.agency, post: post.id, postName: post.name, ts: now(), float: counted == null ? null : LG_FLOAT, counted, note: String(l.shNote || '').trim() };
    lgOpenSession(shift);
  },
  k_lAdmOpen: () => { const l = K().login; if (l.step !== 5) return; lgOpenSession(null); },
});
/* fin du dernier facteur (biométrie via sec.js, ou clé physique) : étape suivante selon l'application */
function ctlLoginFinish() {
  const k = K(), l = k.login; const em = lgEmail(); const acc = ACCOUNTS[em]; if (!acc) return;
  if (!l.f3) l.f3 = /PIN/.test(S.sec.log[0]?.ev || '') ? 'Code PIN' : 'Biométrie';
  l.err = '';
  if (k.portal === 'admin') { l.step = 5; commit(); return lgFocus('k-lg-title'); }
  const st = lgStaff(em); const ps = (S.posts || []).filter(p => p.agency === st?.agency && p.status === 'active');
  Object.assign(l, { step: 4, shAg: st?.agency, shPost: (ps.find(p => p.agentId === st?.id) || ps.find(p => p.fn === ({ cash: 'caisse', onboard: 'dossiers', support: 'support', ops: 'location' })[st?.profile]) || ps[0])?.id || '', shCount: '', shNote: '' });
  commit(); lgFocus('k-lg-title');
}
function lgOpenSession(shift) {
  const k = K(), l = k.login; const em = lgEmail(); const acc = ACCOUNTS[em]; if (!acc) return; const st = lgStaff(em); const adm = k.portal === 'admin';
  const method = 'Mot de passe + ' + (adm ? 'TOTP' : l.ch === 'app' ? 'code application' : 'code SMS') + ' + ' + (l.f3 || 'Biométrie').toLowerCase();
  Object.assign(k, { bioScan: false, authed: true, locked: false, role: acc.role, agency: st?.agency || acc.agency || 'AG-ACI', email: em, page: acc.role === 'admin' ? 'd_home' : 'a_home', sheet: null, sel: null, draft: null, bell: false, gq: '', shift: shift || null, sessAt: now() });
  k.login = { email: '', pass: '', totp: '', step: 1 };
  S.sec.sessions.unshift({ id: seq('SE'), who: acc.name, app: adm ? 'GOZEN Admin (interne)' : 'GOZEN Agent', device: (adm ? 'Appareil enrôlé GZ-ADM-02 · ' : lgDevice() + ' · ') + (st ? agencyName(st.agency) : 'Siège'), ts: now(), method });
  audit('Connexion réussie · ' + method, adm ? 'GOZEN Admin' : 'GOZEN Agent');
  if (shift) audit(`Ouverture de poste : ${shift.postName}${shift.counted != null ? ` · fond de caisse compté ${fcfa(shift.counted)}${shift.counted !== shift.float ? ' (écart : ' + shift.note + ')' : ''}` : ''}`, agencyName(shift.agency));
  if (shift && shift.counted != null && shift.counted !== shift.float) S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'warn', text: `Écart de fond de caisse à l’ouverture (${agencyName(shift.agency)}) : ${fcfa(Math.abs(shift.counted - shift.float))}` });
  commit(); toast('control', `Bienvenue ${acc.name}`);
}
/* Entrée dans un champ de connexion = bouton principal de l'étape */
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target.closest?.('.cx-login-box') || !e.target.matches('input')) return; const b = e.target.closest('.cx-login-box').querySelector('[data-enter]:not([disabled])'); if (b) { e.preventDefault(); b.click(); } });
Object.assign(A, {
  k_logout: () => {
    /* un clic par erreur sur l'icône voisine du cadenas ne déconnecte plus : il faut confirmer */
    if (!K().logoutAsk || Date.now() - K().logoutAsk > 4000) { K().logoutAsk = Date.now(); return toast('control', 'Appuyez encore sur Déconnexion pour quitter. Pour une pause, utilisez le cadenas.', 'warn'); }
    K().logoutAsk = 0; audit('Déconnexion', 'GOZEN Control'); Object.assign(K(), { authed: false, sheet: null, locked: false, bell: false }); commit();
  },
  k_lock: () => { K().locked = true; K().bell = false; commit(); },
  k_unlock: () => requireBio('control', 'Déverrouiller GOZEN Control', () => { K().locked = false; commit(); }),
  k_space: d => { if (d.v === 'admin' && K().role !== 'admin') { denyAccess('Administration centrale'); K().page = 'd_home'; K().sheet = null; commit(); return toast('control', 'Accès refusé : réservé à l’administration centrale. Tentative journalisée.', 'bad'); } K().page = d.v === 'admin' ? 'd_home' : 'a_home'; K().bell = false; K().navOpen = false; commit(); },
  k_page: d => { if (!canAccess(d.p)) { denyAccess(d.p); } K().page = d.p; K().sheet = null; K().draft = null; K().bell = false; K().navOpen = false; commit(); const mn = document.getElementById('cx-main'); if (mn) mn.scrollTop = 0; if (window.matchMedia('(max-width: 860px)').matches) window.scrollTo(0, 0); },
  k_f: d => { K().f[d.k] = d.v; commit(); },
  k_open: d => { if (d.t === 'dispute' && !inScope(byId(S.disputes, d.id)?.agency)) { denyAccess('Litige hors agence'); commit(); return toast('control', 'Accès refusé : litige hors de votre agence.', 'bad'); } if (['partner','dossier'].includes(d.t) && !inScope(byId(S.partners, d.id)?.agency)) { denyAccess('Fiche pilote hors agence'); commit(); return toast('control', 'Accès refusé : pilote hors de votre agence.', 'bad'); } if (d.t === 'mission') { const m = byId(S.missions, d.id); if (K().role !== 'admin' && !ticketInScope({ missionId: m?.id })) { denyAccess('Mission hors agence'); commit(); return toast('control', 'Accès refusé : mission hors de votre agence.', 'bad'); } } K().sheet = { type: d.t, id: d.id }; K().drawerErr = ''; K().idChecked = false; K().rejectReason = ''; K().dDec = null; K().dMsg = ''; if (d.t === 'dossier' || d.t === 'partner' || d.t === 'client') audit('Consultation de fiche' + (d.t === 'dossier' ? ' et documents' : ''), (d.t === 'client' ? byId(S.clients, d.id) : byId(S.partners, d.id)).name); if (d.t === 'dispute') audit('Consultation du litige', d.id); commit(); },
  k_gopen: d => { K().gq = ''; if (['client', 'partner'].includes(d.t)) return A.k_fOpen(d); A.k_open(d); },
  k_close: () => { K().sheet = null; commit(); },
  k_qrOpen: () => { const k = K(); k.qrIn = ''; k.qrRes = null; k.sheet = { type: 'qr' }; commit(); },
  k_qrCheck: () => { const k = K(); k.qrRes = kQrCheck(k.qrIn); if (k.qrRes.st === 'empty') { k.qrRes = { st: 'bad', why: 'Saisissez un code avant de vérifier.' }; } else audit(`Vérification QR ${k.qrRes.st === 'ok' ? 'valide' : 'refusée'}`, (k.qrRes.ref || k.qrIn || '').slice(0, 40)); commit(); },
  k_qrDemo: d => { const k = K(); const s0 = kQrIndex()[0]; if (!s0) return; k.qrIn = d.v === 'fake' ? s0.tok.slice(0, -3) + (s0.tok.endsWith('A00') ? 'B11' : 'A00') : qrShort(s0.tok); k.qrRes = kQrCheck(k.qrIn); commit(); },
  k_toast: d => toast('control', d.m, 'info'),
  k_theme: () => { K().theme = isDark() ? 'light' : 'dark'; commit(); },
  k_nav: () => { if (window.matchMedia('(max-width: 860px)').matches) K().navOpen = !K().navOpen; else { K().navMini = !K().navMini; K().navOpen = false; } commit(); },
  k_bell: () => { K().bell = !K().bell; commit(); },
  k_print: () => window.print(),
  k_receipt: d => { K().sheet = { type: 'receipt', kind: d.k, id: d.id }; commit(); },
  k_zoom: d => { if (d.v === 'reset') { K().fleetSel = null; commit(); } mapAction('fleet', d.v); },
  k_msel: d => { K().msel = d.id; if (window.matchMedia('(max-width: 860px)').matches) return A.k_open({ t: 'mission', id: d.id }); commit(); },  /* téléphone : le détail s'ouvre en volet, sinon il restait sous la liste, hors de vue */
  k_doc: d => { const p = byId(S.partners, d.id); if (!p || !inScope(p.agency)) { denyAccess('Document pilote hors agence'); commit(); return; } if (d.v === 'refused' && !K().rejectReason.trim()) { K().drawerErr = 'Indiquez le motif du refus : le pilote le verra dans Mon dossier.'; return commit(); } p.docs[d.k] = d.v; if (d.v === 'refused') { (p.docNotes ||= {})[d.k] = K().rejectReason; notify('partner:' + p.id, 'Document refusé', `${DOC_TYPES[d.k].name} : ${K().rejectReason}`, 'warn', 'sms'); } K().drawerErr = ''; audit(`Document ${d.v === 'valid' ? 'validé' : 'refusé'} : ${DOC_TYPES[d.k].name}`, p.name); commit(); },
  k_activate: d => {
    const p = byId(S.partners, d.id); if (!inScope(p.agency)) return;
    const req = ['cni', 'permis', 'residence', 'photo'];
    if (!req.every(k => p.docs[k] === 'valid')) { K().drawerErr = 'Validez d’abord les 4 documents obligatoires.'; return commit(); }
    if (!K().idChecked) { K().drawerErr = 'Cochez la vérification physique de l’identité : elle est obligatoire avant activation.'; return commit(); }
    requireBio('control', `Activer le compte de ${p.name}`, () => { p.status = 'active'; p.online = false; K().sheet = null; audit('Compte pilote activé après contrôle physique', p.name); notify('partner:' + p.id, 'Compte activé', 'Bienvenue chez GOZEN ! Passez en ligne pour voir les missions. Rechargez vos Zen pour commencer.', 'ok', 'sms'); const ag = byId(S.agencies, p.agency); ag.activations++; commit(); toast('control', `${p.name} est activé`); });
  },
  k_correction: d => { const p = byId(S.partners, d.id); if (!p || !inScope(p.agency)) { denyAccess('Correction dossier hors agence'); commit(); return; } if (!K().rejectReason.trim()) { K().drawerErr = 'Précisez la correction attendue.'; return commit(); } notify('partner:' + p.id, 'Correction demandée', K().rejectReason, 'warn', 'sms'); audit('Correction demandée : ' + K().rejectReason, p.name); K().sheet = null; commit(); toast('control', 'Demande de correction envoyée par SMS'); },
  k_rejectAll: d => { const p = byId(S.partners, d.id); if (!p || !inScope(p.agency)) { denyAccess('Rejet dossier hors agence'); commit(); return; } if (!K().rejectReason.trim()) { K().drawerErr = 'Le motif du rejet est obligatoire.'; return commit(); } requireBio('control', `Rejeter le dossier de ${p.name}`, () => { p.status = 'suspended'; p.note = 'Dossier rejeté : ' + K().rejectReason; audit('Dossier rejeté : ' + K().rejectReason, p.name); notify('partner:' + p.id, 'Dossier rejeté', K().rejectReason, 'warn', 'sms'); K().sheet = null; commit(); }); },
  k_sel: d => { const p = byId(S.partners, d.id); if (d.id && (!p || !inScope(p.agency))) { denyAccess('Pilote hors agence'); commit(); return toast('control', 'Pilote hors de votre agence.', 'bad'); } K().sel = d.id || null; if (!d.id) K().f.q = ''; commit(); },
  k_pack: d => { K().pack = d.id; commit(); },
  k_sell: d => {
    const p = byId(S.partners, K().sel); if (!p || !inScope(p.agency)) { denyAccess('Vente Zen hors agence'); commit(); return toast('control', 'Vente impossible : pilote hors de votre agence.', 'bad'); } const k = byId(S.settings.packs, K().pack || 'p2'); const method = K().payMethod || 'Espèces';
    if (p.status !== 'active') return toast('control', 'Vente impossible : compte non activé.', 'bad');
    requireBio('control', `Encaisser ${fcfa(k.price)} (${method}) et créditer ${k.zen} Zen à ${p.name}`, () => {
      const tx = creditZen(p.id, k, method + ' · ' + agencyName(K().agency), currentActor().name, 'AG-' + Math.floor(55000 + Math.random() * 999));
      cashOp({ dir: 'in', label: `Vente de ${k.zen} Zen · ${p.name}`, amount: k.price, method, ref: tx.ref });
      audit(`Vente de ${k.zen} Zen (${fcfa(k.price)}, ${method})`, p.name); K().sel = null; K().f.q = ''; commit(); toast('control', `Reçu ${tx.ref} généré · ${k.zen} Zen crédités. Le pilote reçoit un SMS.`);
    });
  },
  k_cashReq: d => {
    const r = byId(S.rechargeReq, d.id); const p = byId(S.partners, r.partnerId); const k = byId(S.settings.packs, r.packId);
    requireBio('control', `Encaisser la référence ${r.id} : ${fcfa(k.price)} pour ${p.name}`, () => { r.status = 'done'; creditZen(p.id, k, 'Espèces · ' + agencyName(r.agency), currentActor().name, r.id); cashOp({ dir: 'in', label: `Référence ${r.id} · ${k.zen} Zen · ${p.name}`, amount: k.price, method: 'Espèces', ref: r.id, agency: r.agency }); audit(`Référence ${r.id} encaissée : ${k.zen} Zen`, p.name); commit(); toast('control', `${k.zen} Zen crédités à ${p.name}`); });
  },
  k_rentOk: d => { const r = byId(S.rentals, d.id); if (!r || !inScope(byId(S.partners, r.partnerId)?.agency)) { denyAccess('Location hors agence'); commit(); return; } const m = byId(S.motos, r.motoId); const p = byId(S.partners, r.partnerId); requireBio('control', `Signer le contrat ${r.id} et remettre ${m.plate}`, () => { r.status = 'active'; m.status = 'rented'; m.partnerId = p.id; p.vehicle = { type: 'location', model: m.model, plate: m.plate, motoId: m.id }; audit(`Location ${r.id} : moto ${m.plate} remise, caution encaissée`, p.name); notify('partner:' + p.id, 'Location validée', `Moto ${m.plate} remise. Prochaine échéance demain.`, 'ok'); commit(); }); },
  k_moto: d => { const m = byId(S.motos, d.id); if (!m || !inScope(m.agency)) { denyAccess('Moto hors agence'); commit(); return; } if (d.v === 'return') { const r = S.rentals.find(x => x.motoId === m.id && x.status === 'active'); if (r) r.status = 'ended'; m.status = 'available'; m.partnerId = null; audit('Retour de moto, état contrôlé', m.plate); } if (d.v === 'maint') { m.status = 'maintenance'; m.condition = 'Révision programmée'; audit('Moto envoyée en maintenance', m.plate); } if (d.v === 'fixed') { m.status = 'available'; m.condition = 'Bon état'; m.nextService = 3000; audit('Moto remise en service', m.plate); } commit(); },
  k_assign: d => { const mission = byId(S.missions, d.id); const pid = getPath(S, 'ui.control.assign.' + d.id); const partner = byId(S.partners, pid); if (!mission || (K().role !== 'admin' && !(mission.partnerId ? inScope(byId(S.partners, mission.partnerId)?.agency) : mission.from === byId(S.agencies, myAgency())?.zone)) || !partner || !inScope(partner.agency)) { denyAccess('Affectation hors agence'); commit(); return toast('control', 'Affectation impossible hors de votre agence.', 'bad'); } if (!pid) return toast('control', 'Choisissez un pilote dans la liste.', 'bad'); const r = acceptMission(d.id, pid, true); if (r.err) return toast('control', r.err === 'insufficient' ? 'Ce pilote n’a pas assez de Zen.' : r.err, 'bad'); audit('Affectation manuelle de la mission ' + d.id, byId(S.partners, pid).name); commit(); toast('control', 'Mission affectée'); },
  k_reassign: d => { if (K().role !== 'admin') { denyAccess('Réaffectation centrale de mission'); commit(); return; } const m = byId(S.missions, d.id); const pid = K().reassign || S.partners.find(p => p.status === 'active' && p.online && !activeOf(p.id) && p.id !== m.partnerId)?.id; const np = byId(S.partners, pid); if (!np || zenAvail(np) < m.zenCost) return toast('control', 'Pilote indisponible ou solde de Zen insuffisant.', 'bad'); const old = byId(S.partners, m.partnerId); old.reserved -= m.zenCost; S.tx.unshift({ id: seq('TX'), ts: now(), type: 'zen_release', partnerId: old.id, zen: m.zenCost, ref: m.id, note: 'Réaffectation', status: 'ok' }); np.reserved += m.zenCost; m.partnerId = np.id; np.cur = m.id; if (old.cur === m.id) old.cur = null; m.auto = true; m.start = { ...np.pos }; m.status = 'accepted'; m.progress = 0; m.wait = now() + 1000; m.log.push({ s: 'accepted', ts: now() }); audit(`Mission ${m.id} réaffectée de ${old.name} à ${np.name}`, m.id); K().sheet = null; commit(); },
  k_cancelM: d => { if (K().role !== 'admin') { denyAccess('Annulation centrale de mission'); commit(); return; } const m = byId(S.missions, d.id); requireBio('control', `Annuler la mission ${m.id}`, () => { cancelMission(m, 'GOZEN', 'Annulée par le centre d’opérations'); audit('Mission annulée', m.id); K().sheet = null; commit(); }); },
  k_ticket: d => { const t = byId(S.tickets, d.id); if (!t || !ticketInScope(t)) { denyAccess('Ticket hors agence'); commit(); return; } t.status = d.v; t.agent = currentActor().name; audit(d.v === 'closed' ? 'Ticket résolu' : 'Ticket pris en charge', t.id); commit(); },
  k_fleetSel: d => { let pid = d.id; const m = byId(S.missions, d.id); if (m) pid = m.partnerId; K().fleetSel = pid || null; if (pid) audit('Consultation de la position GPS', byId(S.partners, pid).name); commit(); },
  k_utab: d => { K().utab = d.v; commit(); },
  k_suspend: d => { if (K().role !== 'admin') { denyAccess('Modération globale'); commit(); return toast('control', 'Action réservée à l’administration.', 'bad'); } const u = byId(d.t === 'client' ? S.clients : S.partners, d.id); requireBio('control', `${d.v === 'active' ? 'Réactiver' : 'Suspendre'} ${u.name}`, () => { u.status = d.v; if (d.v === 'suspended') { u.online = false; u.note = 'Suspendu par l’administration le ' + dmy(now()); } else u.note = ''; audit(d.v === 'active' ? 'Compte réactivé' : 'Compte suspendu', u.name); commit(); }); },
  k_staffProfile: d => { if (K().role !== 'admin') { denyAccess('Modification des habilitations'); commit(); return; } const x = (S.staff || []).find(v => v.id === d.id); const p = getPath(S, 'ui.control.staffProfile.' + d.id); if (!x || !['lead','cash','onboard','ops','support','multi'].includes(p)) return toast('control', 'Profil invalide.', 'bad'); x.profile = p; audit('Habilitations de l’agent modifiées', x.name + ' · ' + p); commit(); toast('control', 'Habilitations mises à jour pour ' + x.name); },
  k_staffAgency: d => { if (K().role !== 'admin') { denyAccess('Réaffectation d’agent'); commit(); return; } const x = (S.staff || []).find(v => v.id === d.id); const ag = getPath(S, 'ui.control.staffAgency.' + d.id); if (!x || !S.agencies.some(a => a.id === ag)) return toast('control', 'Choisissez une agence valide.', 'bad'); x.agency = ag; ACCOUNTS[x.email].agency = ag; audit('Affectation de l’agent modifiée', x.name + ' · ' + agencyName(ag)); commit(); toast('control', x.name + ' rattaché à ' + agencyName(ag)); },
  k_staffToggle: d => { if (K().role !== 'admin') { denyAccess('Suspension d’agent'); commit(); return; } const x = (S.staff || []).find(v => v.id === d.id); if (!x) return; requireBio('control', (x.active ? 'Suspendre ' : 'Réactiver ') + x.name, () => { x.active = !x.active; audit(x.active ? 'Compte agent réactivé' : 'Compte agent suspendu', x.name); if (!x.active) S.sec.sessions = S.sec.sessions.filter(s => s.who !== x.name); commit(); }); },
  k_newAgency: () => toast('control', 'Création d’agence : formulaire (nom, localisation, responsable) prévu dans la version suivante de la maquette', 'info'),
  k_prReset: () => { if (K().role !== 'admin') return; K().draft = null; K().prWhy = ''; commit(); toast('control', 'Modifications annulées', 'info'); },
  k_savePricing: () => K().role !== 'admin' ? (denyAccess('Modification des tarifs'), commit()) : !String(K().prWhy || '').trim() ? (toast('control', 'Indiquez le motif du changement avant d’enregistrer.', 'bad'), setTimeout(() => document.querySelector('[data-bind="ui.control.prWhy"]')?.focus(), 30)) : requireBio('control', 'Appliquer les nouveaux tarifs à toute la plateforme', () => {
    const d = K().draft; const n = v => Math.max(0, Number(String(v).replace(',', '.')) || 0);
    for (const k of Object.keys(d.tariffs)) S.settings.tariffs[k] = { base: n(d.tariffs[k].base), perKm: n(d.tariffs[k].perKm) };
    S.settings.commission = Math.min(.5, n(d.commission) / 100); S.settings.dcashIn = Math.min(.1, n(d.dcashIn) / 100); S.settings.dcashOut = Math.min(.1, n(d.dcashOut) / 100); S.settings.zenBase = n(d.zenBase); S.settings.zenPerKm = n(d.zenPerKm); S.settings.rentDay = n(d.rentDay); S.settings.rentWeek = n(d.rentWeek);
    S.settings.packs = d.packs.map(p => ({ id: p.id, zen: n(p.zen), price: n(p.price), bonus: n(p.bonus) }));
    audit('Tarifs, commission et forfaits de Zen modifiés · motif : ' + String(K().prWhy).trim(), 'Tarifs'); K().draft = null; K().prWhy = ''; commit(); toast('control', 'Tarifs enregistrés : appliqués aux nouvelles commandes');
  }),
  k_promo: d => { const p = S.settings.promos[+d.i]; p.active = !p.active; audit(`Code promo ${p.code} ${p.active ? 'activé' : 'désactivé'}`, 'Promotions'); commit(); },
  k_zone: d => { S.settings.served[d.z] = !S.settings.served[d.z]; audit(`Zone ${zoneName(d.z)} ${S.settings.served[d.z] ? 'ouverte' : 'fermée'}`, 'Zones'); commit(); },
  k_payout: d => { if (K().role !== 'admin') { denyAccess('Validation de retrait'); commit(); return; } const p = byId(S.payouts, d.id); requireBio('control', `Valider le paiement de ${fcfa(p.amount)}`, () => { p.status = 'paid'; audit(`Retrait ${p.id} payé (${fcfa(p.amount)})`, byId(S.partners, p.partnerId).name); notify('partner:' + p.partnerId, 'Retrait payé', `${fcfa(p.amount)} envoyés sur ${p.method}.`, 'ok', 'sms'); commit(); }); },
  k_revoke: d => { if (K().role !== 'admin') { denyAccess('Révocation de session'); commit(); return; } S.sec.sessions = S.sec.sessions.filter(s => s.id !== d.id); audit('Session révoquée', d.id); commit(); toast('control', 'Session révoquée : l’appareil doit se reconnecter'); },

  /* accueil guichet */
  k_deskTab: d => { K().deskTab = d.v; commit(); },
  k_deskSel: d => { K().deskClient = d.id || null; K().deskIdOk = false; if (d.id) { K().deskQ = ''; audit('Client reçu au guichet', byId(S.clients, d.id).name); } commit(); },
  k_deskOrder: () => {
    const k = K(); const c = byId(S.clients, k.deskClient); const o = k.order;
    if (!c || !o.to || o.to === o.from) return toast('control', 'Choisissez le client et une destination différente de la collecte.', 'bad');
    if (c.status !== 'active') return toast('control', 'Compte client suspendu : commande impossible.', 'bad');
    const m = orderFor(c.id, { service: o.svc, from: o.from, to: o.to, veh: 'std', pay: o.pay, note: o.note });
    if (o.pay === 'cash') { S.tx.unshift({ id: seq('TX'), ts: now(), type: 'order_pay', clientId: c.id, fcfa: m.price, method: 'Espèces · ' + agencyName(myAgency()), ref: m.id, status: 'ok', by: currentActor().name }); cashOp({ dir: 'in', label: `Commande ${m.id} payée au guichet · ${c.name}`, amount: m.price, method: 'Espèces', ref: m.id }); }
    c.orders++; audit(`Commande ${m.id} créée au guichet (${fcfa(m.price)})`, c.name); k.order = null; commit(); toast('control', `Commande ${m.id} créée : recherche d’un pilote en cours`);
  },
  k_deskReset: d => {
    const c = byId(S.clients, d.id);
    if (!K().deskIdOk) return toast('control', 'Vérifiez d’abord la pièce d’identité du client.', 'bad');
    requireBio('control', `Réinitialiser l’accès de ${c.name}`, () => { notify('client:' + c.id, 'Accès réinitialisé', 'Un nouveau code de connexion vous a été envoyé. Ne le communiquez à personne.', 'warn', 'sms'); audit(`Accès client réinitialisé (pièce : ${K().deskPiece || 'Carte nationale d’identité'})`, c.name); K().deskIdOk = false; commit(); toast('control', 'Accès réinitialisé : code envoyé par SMS au client'); });
  },
  k_parcel: () => {
    const pc = K().parcel; const c = byId(S.clients, pc.clientId);
    if (!c || !pc.name.trim() || !pc.to || !pc.desc.trim()) return toast('control', 'Renseignez l’expéditeur, le destinataire, le quartier et le contenu.', 'bad');
    const p = { id: seq('DP'), ts: now(), agency: myAgency(), clientId: c.id, rec: { name: pc.name.trim(), phone: pc.phone.trim() || '—' }, to: pc.to, desc: pc.desc.trim(), weight: Number(String(pc.weight).replace(',', '.')) || 1, status: 'stored', missionId: null };
    S.parcels.unshift(p); audit(`Colis ${p.id} déposé en agence`, c.name); notify('client:' + c.id, 'Colis déposé', `${p.id} enregistré à ${agencyName(p.agency)}.`, 'ok', 'sms');
    K().parcel = null; K().sheet = { type: 'receipt', kind: 'parcel', id: p.id }; commit();
  },
  k_parcelSend: d => {
    const p = byId(S.parcels, d.id); const from = byId(S.agencies, p.agency)?.zone || 'aci';
    const to = p.to === from ? Object.keys(ZONES).find(z => z !== from) : p.to;
    const m = orderFor(p.clientId, { service: 'colis', from, to, veh: 'std', pay: 'cash', note: `Dépôt ${p.id} : ${p.desc}`, recName: p.rec.name, recPhone: p.rec.phone });
    p.status = 'sent'; p.missionId = m.id; audit(`Colis ${p.id} expédié (mission ${m.id})`, p.rec.name); commit(); toast('control', `Mission ${m.id} créée pour le colis ${p.id}`);
  },
  /* inscription au guichet */
  k_obStart: () => {
    const o = K().ob; if (!o.name.trim() || o.phone.replace(/\D/g, '').length < 8) return toast('control', 'Indiquez le nom complet et un numéro de téléphone valide.', 'bad');
    const z = ZONES[o.zone]; const id = 'P-' + (40 + S.partners.length);
    S.partners.push({ id, name: o.name.trim(), first: o.name.trim().split(' ')[0], zone: o.zone, pos: { x: z.x, y: z.y }, status: 'pending', online: false, agency: myAgency(), rating: 0, reviews: 0, missions: 0, zen: 0, reserved: 0, points: 0, joined: now(), phone: o.phone.trim(), docs: Object.fromEntries(Object.keys(DOC_TYPES).map(k => [k, 'missing'])), metrics: { success: 0, punct: 0, cancel: 0, sat: 0 }, vehicle: { type: o.vtype, model: '—', plate: '—' }, consent: true, earn: [] });
    K().obId = id; K().ob = null; audit('Dossier pilote ouvert au guichet', o.name.trim()); notify('partner:' + id, 'Dossier ouvert', 'Votre inscription GOZEN a démarré en agence.', 'info', 'sms'); commit();
  },
  k_obScan: d => { K().scanning = d.k; commit(); setTimeout(() => { const p = byId(S.partners, K().obId); if (p) { p.docs[d.k] = 'pending'; audit('Document numérisé au guichet : ' + DOC_TYPES[d.k].name, p.name); } K().scanning = null; commit(); }, 900); },
  k_obNew: () => { K().obId = null; commit(); },
  k_appt: () => {
    const p = byId(S.partners, K().apptP); if (!p) return toast('control', 'Choisissez le pilote à recevoir.', 'bad');
    const [h, mi] = (K().apptSlot || '09:00').split(':').map(Number); const dt = new Date(); dt.setHours(h, mi, 0, 0);
    S.appts.push({ id: seq('RV'), ts: +dt, agency: p.agency, who: p.name, partnerId: p.id, kind: 'Vérification des originaux', status: 'planned' });
    notify('partner:' + p.id, 'Rendez-vous en agence', `Présentez vos originaux à ${agencyName(p.agency)} aujourd’hui à ${K().apptSlot || '09:00'}.`, 'info', 'sms'); audit('Rendez-vous de vérification planifié', p.name); K().apptP = ''; commit(); toast('control', 'Rendez-vous planifié, SMS envoyé');
  },
  k_apptDone: d => { const a = byId(S.appts, d.id); if (!a || !inScope(a.agency)) { denyAccess('Rendez-vous hors agence'); commit(); return; } a.status = 'done'; audit('Rendez-vous honoré : ' + a.kind, a.who); commit(); if (a.partnerId && byId(S.partners, a.partnerId)?.status === 'pending') A.k_open({ t: 'dossier', id: a.partnerId }); },
  k_apptNo: d => { const a = byId(S.appts, d.id); if (!a || !inScope(a.agency)) { denyAccess('Rendez-vous hors agence'); commit(); return; } a.status = 'noshow'; audit('Absence au rendez-vous', a.who); commit(); },
  /* caisse */
  k_cashClose: () => {
    const k = K(); const ag = myAgency(); const c = cashDay(ag); const counted = Number(String(k.cashCount || '').replace(/\s/g, '').replace(',', '.'));
    if (isNaN(counted)) return toast('control', 'Saisissez le montant compté.', 'bad');
    const diff = counted - c.expected;
    if (diff && !(k.cashNote || '').trim()) return toast('control', 'Justifiez l’écart avant de clôturer.', 'bad');
    requireBio('control', `Clôturer la caisse de ${agencyName(ag)} (${fcfa(counted)} comptés)`, () => {
      const cl = { id: seq('CL'), ts: now(), agency: ag, expected: c.expected, counted, diff, by: currentActor().name, note: (k.cashNote || '').trim() };
      S.cashClosures.unshift(cl); audit(`Caisse clôturée : ${diff ? 'écart de ' + fcfa(diff) : 'sans écart'}`, agencyName(ag));
      if (diff) S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'warn', text: `Écart de caisse de ${fcfa(Math.abs(diff))} à ${agencyName(ag)} (${cl.id})` });
      k.cashCount = ''; k.cashNote = ''; k.sheet = { type: 'receipt', kind: 'close', id: cl.id }; commit();
    });
  },
  /* litiges */
  k_dst: d => { K().dst = d.v; commit(); },
  k_dMsg: d => { const x = byId(S.disputes, d.id); if (!x || !inScope(x.agency)) { denyAccess('Message litige hors agence'); commit(); return; } const t = (K().dMsg || '').trim(); if (!t) { toast('control', 'Écrivez un message avant d’envoyer.', 'bad'); return; } x.msgs.push({ from: 'agent', who: currentActor().name, text: t, ts: now() }); if (x.status === 'open') x.status = 'review'; notify('client:' + x.clientId, 'Litige ' + x.id, t, 'info', 'sms'); audit('Message envoyé sur le litige', x.id); K().dMsg = ''; commit(); },
  k_dReview: d => { const x = byId(S.disputes, d.id); if (!x || !inScope(x.agency)) { denyAccess('Litige hors agence'); commit(); return; } x.status = 'review'; audit('Litige pris en charge', x.id); commit(); },
  k_dReopen: d => { if (K().role !== 'admin') { denyAccess('Réouverture de litige'); commit(); return; } const x = byId(S.disputes, d.id); x.status = 'review'; audit('Litige repris par l’administration', x.id); commit(); },
  k_escalate: d => { const x = byId(S.disputes, d.id); const note = (K().dDec?.note || '').trim(); if (K().role === 'admin' || !x || !inScope(x.agency)) return toast('control', 'Action réservée au personnel de l’agence.', 'bad'); if (!note) { K().drawerErr = 'Ajoutez un résumé avant transmission.'; return commit(); } x.status = 'escalated'; x.escalation = { by: currentActor().name, ts: now(), note }; S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'warn', text: 'Litige ' + x.id + ' transmis à l’administration par ' + currentActor().name }); audit('Litige transmis à l’administration : ' + note, x.id); K().sheet = null; commit(); toast('control', 'Litige transmis à l’administration centrale'); },
  k_dDecide: d => { if (K().role !== 'admin') { denyAccess('Décision financière sur litige'); commit(); return toast('control', 'Seule l’administration centrale peut appliquer un remboursement ou un avoir.', 'bad'); }
    const x = byId(S.disputes, d.id); const dec = K().dDec; const type = dec.type;
    const amount = type === 'refund_full' ? x.amount : Math.max(0, Math.round(Number(String(dec.amount).replace(/\s/g, '').replace(',', '.')) || 0));
    if (['refund_part', 'credit', 'zen_back'].includes(type) && !amount) { K().drawerErr = 'Indiquez le montant de la décision.'; return commit(); }
    if (!(dec.note || '').trim() && type !== 'escalate') { K().drawerErr = 'La motivation est obligatoire : elle est communiquée aux deux parties.'; return commit(); }
    K().drawerErr = '';
    const apply = () => {
      const c = byId(S.clients, x.clientId), p = byId(S.partners, x.partnerId);
      if (type === 'escalate') { x.status = 'escalated'; S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'warn', text: `Litige ${x.id} escaladé par ${currentActor().name}` }); audit('Litige escaladé à l’administration', x.id); K().sheet = null; commit(); return toast('control', 'Litige transmis à l’administration centrale'); }
      if (['refund_full', 'refund_part'].includes(type)) { S.tx.unshift({ id: seq('TX'), ts: now(), type: 'refund', clientId: x.clientId, fcfa: amount, method: dec.channel, ref: x.id, by: currentActor().name, status: 'ok' }); if (dec.channel === 'Espèces au guichet') cashOp({ dir: 'out', label: `Remboursement · litige ${x.id} · ${c?.name}`, amount, method: 'Espèces', ref: x.id, agency: x.agency }); }
      if (['refund_full', 'refund_part'].includes(type) && x.partnerId && dec.fault !== 'none') pilotPenalty(x.partnerId, amount, x.id, dec.months || 3, 'Litige à la charge du pilote', currentActor().name);
      if (type === 'credit') { S.tx.unshift({ id: seq('TX'), ts: now(), type: 'credit', clientId: x.clientId, fcfa: amount, method: 'Avoir GOZEN', ref: x.id, by: currentActor().name, status: 'ok' }); }
      if (type === 'zen_back' && p) { p.zen += amount; S.tx.unshift({ id: seq('TX'), ts: now(), type: 'zen_release', partnerId: p.id, zen: amount, ref: x.id, note: 'Litige', status: 'ok' }); notify('partner:' + p.id, 'Zen recrédités', `${amount} Zen recrédités suite au litige ${x.id}.`, 'ok', 'sms'); }
      if (type === 'warn' && p) notify('partner:' + p.id, 'Avertissement', `Litige ${x.id} : ${dec.note}`, 'warn', 'sms');
      x.status = 'decided'; x.decision = { type, amount: ['warn', 'reject'].includes(type) ? 0 : amount, channel: ['refund_full', 'refund_part'].includes(type) ? dec.channel : '', note: dec.note.trim(), by: currentActor().name, ts: now() };
      notify('client:' + x.clientId, 'Décision sur votre litige', `${DECISIONS[type]}${amount && !['warn', 'reject'].includes(type) ? ' · ' + (type === 'zen_back' ? amount + ' Zen' : fcfa(amount)) : ''}. ${dec.note}`, 'info', 'sms');
      audit(`Litige décidé : ${DECISIONS[type]}${amount && !['warn', 'reject'].includes(type) ? ' (' + (type === 'zen_back' ? amount + ' Zen' : fcfa(amount)) + ')' : ''}`, x.id); K().dDec = null; commit(); toast('control', 'Décision appliquée et communiquée aux parties');
    };
    if (['refund_full', 'refund_part', 'credit', 'zen_back'].includes(type)) requireBio('control', `${DECISIONS[type]} : ${type === 'zen_back' ? amount + ' Zen' : fcfa(amount)} (litige ${x.id})`, apply); else apply();
  },
});

/* postes de travail, accueil physique, exports (opérations métier dans ops.js) */
const needAdmin = what => { if (K().role === 'admin') return false; denyAccess(what); commit(); toast('control', 'Action réservée à l’administration centrale.', 'bad'); return true; };
const visitOK = id => { const v = byId(S.visits, id); if (v && inScope(v.agency)) return v; denyAccess('Ticket d’accueil hors agence'); commit(); toast('control', 'Ticket hors de votre agence.', 'bad'); return null; };
Object.assign(A, {
  k_tkf: d => { K().tkf = d.v; commit(); },
  k_agTab: d => { K().agTab = d.v; commit(); },
  k_postOpen: d => {
    if (needAdmin('Gestion des postes de travail')) return;
    const p = d.id && byId(S.posts, d.id); const h = p ? p.hours.match(/\d{1,2}:\d{2}/g) || [] : ['07:30', '16:00']; const pad = x => x.length < 5 ? '0' + x : x;
    K().postDraft = p ? { id: p.id, name: p.name, agency: p.agency, fn: p.fn, agentId: p.agentId || '', from: pad(h[0] || '07:30'), to: pad(h[1] || '16:00') } : { id: '', name: '', agency: d.ag || (K().agSel && K().agSel !== 'all' ? K().agSel : 'AG-ACI'), fn: 'accueil', agentId: '', from: '07:30', to: '16:00' };
    K().drawerErr = ''; K().sheet = { type: 'post', id: d.id || '' }; commit();
  },
  k_postSave: () => { if (needAdmin('Gestion des postes de travail')) return; const r = postSave(K().postDraft, currentActor()); if (r.err) { K().drawerErr = r.err; return commit(); } K().sheet = null; K().postDraft = null; K().drawerErr = ''; commit(); toast('control', `Poste « ${r.name} » enregistré`); },
  k_postToggle: d => { if (needAdmin('Désactivation de poste')) return; const r = postToggle(d.id); commit(); toast('control', r.err || `Poste « ${r.name} » ${r.status === 'active' ? 'réactivé' : 'désactivé'}`, r.err ? 'bad' : 'ok'); },
  k_postAssign: d => { if (needAdmin('Réaffectation de poste')) return; const v = getPath(S, 'ui.control.postAgent.' + d.id); const p = byId(S.posts, d.id); const r = postAssign(d.id, v === undefined ? p?.agentId : v); if (!r.err) setPath(S, 'ui.control.postAgent.' + d.id, undefined); commit(); toast('control', r.err || `Poste « ${r.name} » réaffecté`, r.err ? 'bad' : 'ok'); },
  k_vKind: d => { Object.assign(K().vd, { kind: d.v, personId: '', q: '', name: '' }); commit(); },
  k_vPrio: d => { K().vd.prio = d.v; commit(); },
  k_vPick: d => { const vd = K().vd; if (!d.id) { Object.assign(vd, { personId: '', name: '', q: '' }); return commit(); } const u = byId(vd.kind === 'partner' ? S.partners : S.clients, d.id); if (!u || (vd.kind === 'partner' && !inScope(u.agency))) { denyAccess('Pilote hors agence'); commit(); return toast('control', 'Pilote hors de votre agence.', 'bad'); } Object.assign(vd, { personId: u.id, name: u.name, q: '' }); commit(); },
  k_vCheckIn: () => {
    const vd = K().vd; const u = vd.personId && byId(vd.kind === 'partner' ? S.partners : S.clients, vd.personId);
    const r = deskCheckIn({ agency: myAgency(), kind: vd.kind, personId: vd.personId, name: u ? u.name : vd.name, reason: vd.reason, prio: vd.prio }, currentActor());
    if (r.err) { K().vErr = r.err; return commit(); }
    K().vErr = ''; Object.assign(vd, { personId: '', name: '', q: '', prio: 'normal' }); commit(); toast('control', `Ticket ${r.no} délivré · attente estimée ≈ ${r.est} min`);
  },
  k_vTake: d => { const v = visitOK(d.id); if (!v) return; const pid = getPath(S, 'ui.control.vpost.' + v.id) || deskDefaultPost(v); const r = deskTake(v.id, pid, currentActor()); if (r.err) return toast('control', r.err, 'bad'); setPath(S, 'ui.control.vpost.' + v.id, undefined); commit(); toast('control', `Ticket ${r.no} pris en charge`); },
  k_vOpen: d => { if (!visitOK(d.id)) return; Object.assign(K(), { sheet: { type: 'visit', id: d.id, mode: d.m }, vNote: '', vIssue: 'solved', drawerErr: '' }); commit(); },
  k_vEscalate: d => { if (!visitOK(d.id)) return; const r = deskEscalate(d.id, K().vNote, currentActor()); if (r.err) { K().drawerErr = r.err; return commit(); } K().sheet = null; K().vNote = ''; commit(); toast('control', `Ticket ${r.no} transmis à ${r.escalation.to}`); },
  k_vClose: d => { if (!visitOK(d.id)) return; const r = deskClose(d.id, K().vIssue || 'solved', K().vNote, currentActor()); if (r.err) { K().drawerErr = r.err; return commit(); } K().vNote = ''; K().sheet = { type: 'receipt', kind: 'visit', id: r.id }; commit(); },
  k_vReceipt: d => { if (!visitOK(d.id)) return; K().sheet = { type: 'receipt', kind: 'visit', id: d.id }; commit(); },
  k_vFiche: d => { const v = visitOK(d.id); if (!v) return; if (v.kind === 'client') { K().deskClient = v.personId; K().deskTab = 'client'; K().deskIdOk = false; audit('Client reçu au guichet (ticket ' + v.no + ')', v.name); commit(); } else A.k_open({ t: byId(S.partners, v.personId)?.status === 'pending' ? 'dossier' : 'partner', id: v.personId }); },
  k_exportFinance: () => { if (needAdmin('Export du journal des transactions')) return; const lbl = { zen_buy: 'Achat de Zen', zen_consume: 'Consommation Zen', zen_reserve: 'Réservation Zen', zen_release: 'Remboursement Zen', order_pay: 'Paiement client (séquestre)', order_cash: 'Course payée en espèces', escrow_release: 'Versement au pilote', penalty: 'Pénalité pilote', debt_pay: 'Remboursement pilote', refund: 'Remboursement client', credit: 'Avoir client' };
    const n = csvDownload(`gozen-transactions-${csvStamp()}.csv`, [['Réf.', 'Date', 'Heure', 'Type', 'Compte', 'Moyen', 'Agent', 'Zen', 'FCFA'], ...S.tx.map(t => [t.id, new Date(t.ts).toLocaleDateString('fr-FR'), hhmm(t.ts), lbl[t.type] || t.type, (t.partnerId ? byId(S.partners, t.partnerId)?.name : byId(S.clients, t.clientId)?.name) || '', t.method || t.ref || '', t.by || '', t.zen || '', t.fcfa || ''])]);
    audit('Export CSV du journal des transactions', `${n - 1} lignes (données simulées)`); commit(); toast('control', `Journal exporté : ${n - 1} transactions (fichier local, données simulées)`); },
  k_exportReport: () => { if (needAdmin('Export de rapport')) return; const rp = K().rep || { ag: 'all', per: '30' }; const R = reportData(rp.ag, rp.per); const agL = rp.ag === 'all' ? 'Toutes les agences' : agencyName(rp.ag);
    const rows = [['Rapport GOZEN (données simulées)'], ['Agence', agL], ['Période', kPerLabel(rp.per, rp)], ['Édité le', new Date().toLocaleDateString('fr-FR')], [], ['Indicateur', 'Valeur'], ['Chiffre d’affaires (M FCFA)', R.caTotal.toFixed(2)], ['Missions', R.missions], ['Taux de conversion (%)', R.conv], ['Taux d’annulation (%)', R.cancel.toFixed(1)], ['Clients fidélisés (%)', R.loyal], ['Note moyenne pilotes', R.rating.toFixed(1)], [], ['Tranche', 'Chiffre d’affaires (M FCFA)'], ...R.labels.map((l, i) => [l, R.ca[i].toFixed(2)]), [], ['Quartier', 'Commandes'], ...R.zones.map(z => [z.l, z.v]), [], ['Agence', 'Ventes Zen 30 j (FCFA)', 'Activations'], ...R.ags.map(a => [a.name, a.sales, a.activations]), [], ['Pilote', 'Missions', 'Note'], ...R.parts.map(p => [p.name, p.missions, p.rating])];
    csvDownload(`gozen-rapport-${rp.ag === 'all' ? 'toutes-agences' : rp.ag.slice(3).toLowerCase()}-${rp.per}j-${csvStamp()}.csv`, rows); audit('Export CSV du rapport Analytics', `${agL} · ${kPerLabel(rp.per, rp)}`); commit(); toast('control', 'Rapport exporté (fichier local, données simulées)'); },
});

/* horloge de Bamako et compte à rebours du code TOTP (mise à jour du texte seulement) */
setInterval(() => {
  const t = bkoTime(); document.querySelectorAll('[data-clock]').forEach(el => { el.textContent = t; });
  const left = 30 - Math.floor(Date.now() / 1000) % 30; document.querySelectorAll('[data-totp-left]').forEach(el => { el.textContent = left; });
  if (left === 30 && S?.ui?.control?.login?.step === 2 && !S.ui.control.authed) commit();
}, 1000);
