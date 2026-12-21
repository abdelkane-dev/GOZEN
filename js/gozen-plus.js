'use strict';
/* GOZEN+ (20/12/2026) : tarif du soir réglable par l'Admin.
   Chargé après les modules control-* : enrichit la page Tarifs sans toucher aux fichiers d'origine. */

/* ---------- Admin › Tarifs : panneau « Tarif du soir » ---------- */
const dPricingV1 = PAGES.d_pricing;
PAGES.d_pricing = function () {
  const html = dPricingV1();
  const c = nightCfg(); const k = K();
  if (!k.night) k.night = { pct: Math.round(c.pct * 100), riskPct: Math.round(c.riskPct * 100), from: c.from, to: c.to };
  const n = k.night; const lab = { from: 'Début du tarif du soir (heure)', to: 'Fin du tarif du soir (heure)', pct: 'Hausse partout en pourcentage', riskPct: 'Hausse en zone à risque en pourcentage' };
  const inp = (f, v, w = 70) => `<input class="input sm num" style="width:${w}px" data-bind="ui.control.night.${f}" value="${esc(v)}" inputmode="numeric" aria-label="${lab[f]}">`;
  const mode = c.force || 'auto';
  const panelHtml = panel('Tarif du soir', `<div class="kv"><span>Tarif du soir actif</span><button class="toggle" role="switch" aria-checked="${c.on}" aria-label="Activer le tarif du soir" data-a="k_nightOn"></button></div>
    <div class="kv"><span>De (heure)</span>${inp('from', n.from)}</div><div class="kv"><span>À (heure)</span>${inp('to', n.to)}</div>
    <div class="kv"><span>Hausse partout (%)</span>${inp('pct', n.pct)}</div><div class="kv"><span>Hausse zones à risque (%)</span>${inp('riskPct', n.riskPct)}</div>
    <div class="kv"><span></span><button class="btn sm primary" data-a="k_nightSave">Appliquer le tarif du soir</button></div>
    <div class="kv"><span>Démonstration</span><span class="seg sm" role="radiogroup" aria-label="Mode de démonstration">${[['auto', 'Selon l’heure'], ['on', 'Forcer le soir'], ['off', 'Forcer le jour']].map(([k, l]) => `<button role="radio" aria-checked="${mode === k}" aria-pressed="${mode === k}" data-a="k_nightForce" data-v="${k}">${l}</button>`).join('')}</span></div>
    <h3 class="cx-h3">Zones à risque le soir</h3><div class="gzp-chips">${Object.entries(ZONES).map(([k, z]) => `<button class="gzp-chip${c.risky.includes(k) ? ' on' : ''}" aria-pressed="${c.risky.includes(k)}" data-a="k_nightRisk" data-z="${k}">${esc(z.name)}</button>`).join('')}</div>
    <p class="cx-note">Le prix reste fixé avant la commande, comme chez Heetch. Liste de démonstration : à valider par GOZEN avec les agences.</p>`);
  return html.replace('<div class="cx-savebar"', panelHtml + '<div class="cx-savebar"');
};
const nightSave = patch => { S.settings.night = Object.assign(nightCfg(), patch); };
Object.assign(A, {
  k_nightOn: () => { if (K().role !== 'admin') { denyAccess('Modification des tarifs'); commit(); return; } nightSave({ on: !nightCfg().on }); audit('Tarif du soir ' + (nightCfg().on ? 'activé' : 'désactivé'), 'Tarifs'); commit(); },
  k_nightForce: d => { if (K().role !== 'admin') { denyAccess('Modification des tarifs'); commit(); return; } if (!['auto', 'on', 'off'].includes(d.v)) return; nightSave({ force: d.v }); commit(); toast('control', d.v === 'on' ? 'Démonstration : tarif du soir appliqué' : d.v === 'off' ? 'Démonstration : tarif de jour appliqué' : 'Tarif selon l’heure réelle', 'info'); },
  k_nightRisk: d => { if (K().role !== 'admin') { denyAccess('Modification des tarifs'); commit(); return; } if (!ZONES[d.z]) return; const r = new Set(nightCfg().risky); r.has(d.z) ? r.delete(d.z) : r.add(d.z); nightSave({ risky: [...r] }); audit(`Zone ${zoneName(d.z)} ${r.has(d.z) ? 'ajoutée aux' : 'retirée des'} zones à risque le soir`, 'Tarifs'); commit(); },
  k_nightSave: () => {
    if (K().role !== 'admin') { denyAccess('Modification des tarifs'); commit(); return; }
    const nd = K().night || {}; const h = v => Math.min(23, Math.max(0, Math.round(Number(v) || 0))); const p = v => Math.min(100, Math.max(0, Number(String(v).replace(',', '.')) || 0)) / 100;
    requireBio('control', 'Appliquer le tarif du soir', () => { nightSave({ from: h(nd.from), to: h(nd.to), pct: p(nd.pct), riskPct: p(nd.riskPct) }); K().night = null; audit(`Tarif du soir : +${Math.round(nightCfg().pct * 100)} % (zones à risque +${Math.round(nightCfg().riskPct * 100)} %) de ${nightCfg().from} h à ${nightCfg().to} h`, 'Tarifs'); commit(); toast('control', 'Tarif du soir appliqué aux nouvelles commandes'); });
  },
});

/* =====================================================================
   Bloc 2 : classement officiel des pilotes, historique, défis clients
   ===================================================================== */
const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const BOARD_DEFAULT = { top: 5, prizes: ['Moto neuve', '100 000 F de Zen', '50 000 F de Zen', 'Casque premium', 'Bon carburant 20 000 F', 'Bon carburant 10 000 F', '5 000 F de Zen', '5 000 F de Zen', '5 000 F de Zen', '5 000 F de Zen'] };
const boardCfg = () => Object.assign({}, BOARD_DEFAULT, S.settings.board || {});
const gzpMonthStart = (t = now()) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
const gzpMonthKey = (t = now()) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1); };
const gzpMonthLabel = (t = now()) => { const d = new Date(t); return MONTHS_FR[d.getMonth()] + ' ' + d.getFullYear(); };
const gzpDaysLeft = () => { const d = new Date(now()); return Math.max(1, Math.ceil((new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() - now()) / 86400000)); };
const gzpHashStr = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
/* état du classement : uniquement les courses simulées des autres pilotes (le reste est recalculé) */
function boardState() {
  if (!S.board || S.board.month !== gzpMonthKey()) S.board = { month: gzpMonthKey(), sim: {}, last: null };
  return S.board;
}
/* Score mixte : 10 pts par course du mois, bonus de note, ponctualité, malus d'annulation */
function pilotScore(p) {
  const ms = gzpMonthStart(); const b = boardState();
  /* courses du mois : historique réel du pilote s'il existe, sinon 6 à 11 courses par jour écoulé (simulé) */
  const own = (p.earn || []).filter(e => e.ts >= ms).reduce((x, e) => x + (e.n || 1), 0);
  const dd = Math.max(1, Math.ceil((now() - ms) / 86400000));
  const real = S.missions.filter(m => m.partnerId === p.id && m.status === 'done' && (m.doneAt || 0) >= ms).length;
  const base = own ? own : dd * (6 + gzpHashStr(p.id + gzpMonthKey()) % 6) + real;
  const rides = base + (b.sim[p.id] || 0);
  const m = p.metrics || {}; const note = Math.max(0, Math.round(((p.rating || 4) - 4) * 200));
  const punct = Math.round((m.punct || 0.9) * 100) - gzpHashStr(p.id + 'p') % 7; const cancel = Math.round((m.cancel || 0) * 1000) + (gzpHashStr(p.id + 'c') % 3) * 10; /* petite variation de démonstration */
  return { rides, note, punct, cancel, pts: rides * 10 + note + punct - cancel };
}
function boardRanking() {
  return S.partners.filter(p => p.status === 'active').map(p => Object.assign({ p }, pilotScore(p)))
    .sort((a, b) => b.pts - a.pts || b.rides - a.rides || a.p.id.localeCompare(b.p.id)).map((r, i) => Object.assign(r, { rank: i + 1 }));
}
/* mémoire d'affichage (pas une donnée métier) : sert à animer les dépassements */
const BOARD_MOVES = {};
function boardMoves(list) {
  const t = now();
  for (const r of list) { const o = BOARD_MOVES[r.p.id]; if (!o) BOARD_MOVES[r.p.id] = { rank: r.rank, at: 0, d: 0 }; else if (o.rank !== r.rank) { BOARD_MOVES[r.p.id] = { rank: r.rank, at: t, d: o.rank - r.rank }; } }
  return id => { const o = BOARD_MOVES[id]; return o && t - o.at < 6000 ? o.d : 0; };
}
const gzpShortName = n => { const [a, ...b] = String(n).split(' '); return a + (b.length ? ' ' + b[b.length - 1][0] + '.' : ''); };
const gzpAgo = ts => { const s = Math.max(1, Math.round((now() - ts) / 1000)); return s < 60 ? `il y a ${s} s` : `il y a ${Math.round(s / 60)} min`; };

function boardScreen(app, meId) {
  const list = boardRanking(); const mv = boardMoves(list); const cfg = boardCfg(); const b = boardState();
  const back = app === 'client' ? 'c_gzpBack' : 'p_gzpBack';
  const medal = ['gold', 'silver', 'bronze'];
  const pod = i => { const r = list[i]; if (!r) return ''; const d = mv(r.p.id);
    return `<div class="gzp-pod p${i + 1}${d > 0 ? ' mv' : ''}" data-key="pod-${i}">
      <span class="gzp-pod-av ${medal[i]}">${initials(r.p.name)}<i class="num">${i + 1}</i></span>
      <b>${esc(gzpShortName(r.p.name))}</b><span class="num">${fmt(r.pts)} pts</span>
      ${cfg.prizes[i] && i < cfg.top ? `<small>${esc(cfg.prizes[i])}</small>` : ''}
      <span class="gzp-step" aria-hidden="true"></span></div>`; };
  const row = r => { const d = mv(r.p.id); const mine = r.p.id === meId;
    return `<li class="gzp-row${mine ? ' me' : ''}${d > 0 ? ' mv up' : d < 0 ? ' dn' : ''}" data-key="br-${r.p.id}" style="--d:${d}">
      <span class="gzp-rk num">${r.rank}</span><span class="gzp-av">${initials(r.p.name)}</span>
      <span class="grow"><b>${esc(mine ? 'Vous' : gzpShortName(r.p.name))}</b><small><span class="num">${r.rides}</span> courses · ${esc(zoneName(r.p.zone))}</small></span>
      ${d > 0 ? `<span class="gzp-mv up" aria-label="Monte de ${d} place${d > 1 ? 's' : ''}">▲ ${d}</span>` : d < 0 ? `<span class="gzp-mv dn" aria-label="Descend de ${-d}">▼ ${-d}</span>` : ''}
      ${r.rank <= cfg.top ? `<span class="gzp-gift" title="${esc(cfg.prizes[r.rank - 1] || '')}">${ic('gift', 'sm')}</span>` : ''}
      <span class="gzp-pts num">${fmt(r.pts)}</span></li>`; };
  const mine = meId ? list.find(r => r.p.id === meId) : null;
  const target = mine && mine.rank > cfg.top ? list[cfg.top - 1] : mine && mine.rank > 1 ? list[mine.rank - 2] : null;
  const last = b.last && now() - b.last.ts < 20000 ? byId(S.partners, b.last.id) : null;
  return statusBar() + `<main class="gz-view gzp-board" data-key="${app}-board">
  <header class="v4-bar"><button class="v4-ib" data-a="${back}" aria-label="Retour">${ic('back')}</button><h1>Classement</h1><span class="gzp-live"><i></i>En direct</span></header>
  <section class="gzp-hero">
    <small>Classement officiel GOZEN · ${gzpMonthLabel()}</small>
    <h2>Les meilleurs pilotes de Bamako</h2>
    <p>Fin dans <b class="num">${gzpDaysLeft()}</b> jour${gzpDaysLeft() > 1 ? 's' : ''} · les ${cfg.top} premiers sont récompensés</p>
    <div class="gzp-podium">${pod(1)}${pod(0)}${pod(2)}</div>
  </section>
  ${last ? `<p class="gzp-tick" role="status">${ic('bolt', 'sm')}<span><b>${esc(gzpShortName(last.name))}</b> a terminé une course · +${b.last.pts} pts · ${gzpAgo(b.last.ts)}</span></p>` : ''}
  <div class="pad">
    <h2 class="v4-gh">Récompenses du mois</h2>
    <div class="gzp-prizes">${cfg.prizes.slice(0, cfg.top).map((x, i) => `<div><span class="num">${i + 1}<sup>${i ? 'e' : 'er'}</sup></span><b>${esc(x)}</b></div>`).join('')}</div>
    <h2 class="v4-gh">Tous les pilotes</h2>
    <ol class="gzp-list">${list.slice(3, 20).map(row).join('')}${mine && mine.rank > 20 ? row(mine) : ''}</ol>
    <h2 class="v4-gh">Comment gagner des points</h2>
    <div class="v4-group gzp-how">
      <div><b>+10</b><span>par course terminée ce mois</span></div>
      <div><b>+200</b><span>par point de note au-dessus de 4 (note 4,9 = +180)</span></div>
      <div><b>+1</b><span>par % de ponctualité</span></div>
      <div><b class="bad">−10</b><span>par % de courses annulées</span></div>
    </div>
    <p class="v4-fine">Le classement repart à zéro le 1er de chaque mois. Les cadeaux sont choisis par GOZEN. Courses des autres pilotes simulées pour la démonstration.</p>
    ${simNote()}<div class="gz-end"></div>
  </div>
  ${mine ? `<div class="gzp-mine"><span class="gzp-rk num">${mine.rank}</span><span class="grow"><b>Votre place</b><small>${target ? `Encore <span class="num">${fmt(target.pts - mine.pts + 1)}</span> pts pour ${mine.rank > cfg.top ? 'entrer dans le top ' + cfg.top : 'passer ' + (mine.rank - 1) + (mine.rank - 1 === 1 ? 'er' : 'e')}` : 'Vous êtes 1er : gardez votre place !'}</small></span><span class="gzp-pts num">${fmt(mine.pts)}</span></div>` : ''}
</main>`;
}

/* ---------- historique : trajets et argent, groupés par jour ---------- */
const gzpDayLabel = ts => { const d = new Date(ts), t = new Date(now()); const y = new Date(now() - 86400000);
  if (d.toDateString() === t.toDateString()) return 'Aujourd’hui'; if (d.toDateString() === y.toDateString()) return 'Hier';
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); };
const gzpHm = ts => new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
function histItems(app) {
  const out = [];
  if (app === 'client') {
    const id = cid();
    for (const m of S.missions.filter(x => x.clientId === id)) out.push({ ts: m.doneAt || m.createdAt, k: 'trip', ic: SERVICES[m.service]?.person ? 'moto' : 'box', t: `${SERVICES[m.service]?.name || 'Course'} · ${zoneName(m.from)} → ${zoneName(m.to)}`, s: `${m.status === 'done' ? 'Terminée' : m.status === 'cancelled' ? 'Annulée' : 'En cours'} · ${payLabel(m.payment)}`, v: '−' + fmt(m.price) + ' F', tone: m.status === 'cancelled' ? 'mut' : '' });
    for (const x of S.tx.filter(t => t.clientId === id && t.type !== 'order_pay')) out.push({ ts: x.ts, k: 'money', ic: 'receipt', t: x.type === 'refund' ? 'Remboursement' : 'Paiement', s: esc(x.ref || ''), v: (x.type === 'refund' ? '+' : '−') + fmt(x.fcfa || 0) + ' F', tone: x.type === 'refund' ? 'ok' : '' });
  } else {
    const p = me();
    for (const m of S.missions.filter(x => x.partnerId === p.id && x.status === 'done')) out.push({ ts: m.doneAt || m.createdAt, k: 'trip', ic: SERVICES[m.service]?.person ? 'moto' : 'box', t: `${SERVICES[m.service]?.name || 'Course'} · ${zoneName(m.from)} → ${zoneName(m.to)}`, s: `${m.payment === 'cash' ? 'Espèces encaissées' : 'Payé par GOZEN'} · ${m.zenCost} Zen`, v: '+' + fmt(m.price - (m.commission || 0)) + ' F', tone: 'ok' });
    for (const e of (p.earn || []).slice(-40)) out.push({ ts: e.ts, k: 'trip', ic: 'route', t: 'Course terminée', s: `Brut ${fmt(e.gross)} F · commission ${fmt(e.commission)} F`, v: '+' + fmt(e.net) + ' F', tone: 'ok' });
    const lbl = { zen_buy: 'Recharge de Zen', zen_consume: 'Zen utilisés', zen_reserve: 'Zen réservés', zen_release: 'Zen rendus' };
    for (const x of S.tx.filter(t => t.partnerId === p.id && lbl[t.type])) out.push({ ts: x.ts, k: 'money', ic: 'wallet', t: lbl[x.type], s: esc(x.method || x.ref || ''), v: (x.type === 'zen_buy' || x.type === 'zen_release' ? '+' : '−') + x.zen + ' Zen', tone: x.type === 'zen_buy' ? 'ok' : '' });
    for (const x of S.payouts.filter(t => t.partnerId === p.id)) out.push({ ts: x.ts, k: 'money', ic: 'cash', t: 'Retrait vers ' + esc(x.method), s: x.status === 'paid' ? 'Payé' : 'En attente', v: '−' + fmt(x.amount) + ' F', tone: '' });
  }
  return out.sort((a, b) => b.ts - a.ts);
}
function histScreen(app) {
  const u = app === 'client' ? C() : PU(); const tab = u.histTab || 'all'; const act = app === 'client' ? 'c_histTab' : 'p_histTab';
  const items = histItems(app).filter(x => tab === 'all' || x.k === tab).slice(0, 80);
  let cur = ''; let html = '';
  for (const x of items) { const dl = gzpDayLabel(x.ts); if (dl !== cur) { if (cur) html += '</div>'; cur = dl; html += `<h2 class="v4-gh">${dl}</h2><div class="v4-group">`; }
    html += `<div class="v4-row static gzp-h"><span class="v4-row-ic" aria-hidden="true">${ic(x.ic, 'sm')}</span><span class="grow"><b>${x.t}</b><small><span class="num">${gzpHm(x.ts)}</span> · ${x.s}</small></span><span class="gzp-hv num ${x.tone}">${x.v}</span></div>`; }
  if (cur) html += '</div>';
  return statusBar() + `<main class="gz-view v4-prof gzp-hist" data-key="${app}-hist"><header class="v4-bar"><button class="v4-ib" data-a="${app === 'client' ? 'c_gzpBack' : 'p_gzpBack'}" aria-label="Retour">${ic('back')}</button><h1>Historique</h1><span class="v4-step"></span></header><div class="pad">
  <div class="gzp-seg" role="tablist">${[['all', 'Tout'], ['trip', 'Trajets'], ['money', 'Argent']].map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" data-a="${act}" data-v="${k}">${l}</button>`).join('')}</div>
  ${html || `<p class="v4-fine">Rien pour l’instant. Vos ${tab === 'money' ? 'paiements' : 'trajets'} apparaîtront ici.</p>`}
  ${simNote()}<div class="gz-end"></div></div></main>`;
}

/* ---------- défis du mois (Client) ---------- */
/* seuils calculés pour rester rentables : une course moto rapporte environ 130 F de commission à GOZEN.
   15 courses = ~1 950 F de commission pour 700 F offerts ; 30 courses = ~3 900 F pour 1 000 F offerts. */
const GOALS = [
  { id: 'g15', n: 15, kind: 'all', t: '15 courses ce mois', r: 'Jusqu’à 700 F de réduction sur une course', code: 'DEFI15', pct: .3, max: 700 },
  { id: 'g30', n: 30, kind: 'all', t: '30 courses ce mois', r: 'Une course moto offerte (jusqu’à 1 000 F)', code: 'DEFI30', pct: 1, max: 1000 },
  { id: 'gc8', n: 8, kind: 'colis', t: '8 colis envoyés ce mois', r: 'Jusqu’à 1 000 F de réduction sur une livraison', code: 'COLIS8', pct: .5, max: 1000 },
  { id: 'g50', n: 50, kind: 'all', t: '50 courses ce mois', r: 'Tirage au sort : un smartphone', code: '', pct: 0, max: 0 },
];
function goalProgress(g) {
  const ms = gzpMonthStart(); const id = cid();
  const mine = S.missions.filter(m => m.clientId === id && m.status !== 'cancelled' && (m.createdAt || 0) >= ms && (g.kind === 'all' || m.service === g.kind)).length;
  const bonus = gzpHashStr(id + g.kind + gzpMonthKey()) % (g.kind === 'all' ? 9 : 3) + (g.kind === 'all' ? 4 : 1); /* courses plus anciennes du mois (démo) */
  return Math.min(g.n, mine + bonus);
}
const goalsClaimed = () => { const p = profOf(); if (!p.goals || p.goals.m !== gzpMonthKey()) p.goals = { m: gzpMonthKey(), got: [] }; return p.goals; };
function goalsScreen() {
  const got = goalsClaimed().got;
  const card = g => { const v = goalProgress(g); const done = v >= g.n; const has = got.includes(g.id);
    return `<div class="gzp-goal${done ? ' done' : ''}"><div class="gzp-goal-h"><b>${g.t}</b><span class="num">${v}/${g.n}</span></div>
    <span class="gzp-bar" aria-hidden="true"><i style="transform:scaleX(${v / g.n})"></i></span>
    <div class="gzp-goal-f"><span>${ic('gift', 'sm')}${g.r}</span>${has ? `<span class="gzp-ok">${g.code ? 'Code ' + g.code + ' ajouté' : 'Inscrit au tirage'}</span>` : done ? `<button class="btn sm gzp-claim" data-a="c_claim" data-id="${g.id}">Recevoir</button>` : ''}</div></div>`; };
  return statusBar() + `<main class="gz-view v4-prof gzp-goals" data-key="c-goals"><header class="v4-bar"><button class="v4-ib" data-a="c_gzpBack" aria-label="Retour">${ic('back')}</button><h1>Défis du mois</h1><span class="v4-step"></span></header><div class="pad">
  <section class="gzp-ghero"><small>${gzpMonthLabel()}</small><b>Plus vous roulez, plus vous gagnez</b><span>Défis remis à zéro le 1er du mois. Les codes s’utilisent au moment de payer.</span></section>
  ${GOALS.map(card).join('')}
  <h2 class="v4-gh">Inviter un ami</h2>
  <div class="v4-group">${v4row('share', 'Offrez 1 000 F à un ami', 'Vous recevez aussi 1 000 F après sa 5e course', 'c_wa')}</div>
  ${simNote()}<div class="gz-end"></div></div></main>`;
}
/* opération atomique (même règle que js/ops.js) : vérifie, puis ajoute le code au profil et aux codes actifs */
function opClaimGoal(id) {
  const g = GOALS.find(x => x.id === id); if (!g) return { ok: false, msg: 'Défi inconnu.' };
  const gs = goalsClaimed(); if (gs.got.includes(id)) return { ok: false, msg: 'Récompense déjà reçue.' };
  if (goalProgress(g) < g.n) return { ok: false, msg: 'Défi pas encore réussi.' };
  if (g.code && !S.settings.promos.some(p => p.code === g.code)) S.settings.promos.push({ code: g.code, pct: g.pct, max: g.max, active: true, desc: g.r });
  gs.got.push(id); return { ok: true, msg: g.code ? `Code ${g.code} ajouté : ${g.r}` : 'Vous êtes inscrit au tirage au sort' };
}

/* ---------- branchement dans les écrans existants ---------- */
const gzpTiles = () => { const list = boardRanking(); const top = list[0]; const g = GOALS.find(x => goalProgress(x) < x.n) || GOALS[0];
  return `<div class="gzp-tiles"><button class="gzp-tile dark" data-a="c_board">${ic('trophy', 'sm')}<span class="grow"><small>Classement</small><b>${top ? esc(gzpShortName(top.p.name)) : '—'}</b></span></button>
  <button class="gzp-tile" data-a="c_goals">${ic('gift', 'sm')}<span class="grow"><small>Défis du mois</small><b class="num">${goalProgress(g)}/${g.n} courses</b></span></button></div>`; };
const cHomeV4 = cHome;
cHome = function () {
  const v = C().gzp; if (v === 'board') return boardScreen('client', null); if (v === 'goals') return goalsScreen(); if (v === 'hist') return histScreen('client');
  const h = cHomeV4(); const sn = simNote(); const i = h.lastIndexOf(sn); const t = gzpTiles().replace('<small>Défis du mois</small>', '<small>Défis</small>').replace(' courses</b>', '</b>'); return i < 0 ? h : h.slice(0, i) + t + h.slice(i);
};
const cProfileV4 = cProfile;
cProfile = function () {
  const v = C().gzp; if (v === 'hist') return histScreen('client'); if (v === 'board') return boardScreen('client', null); if (v === 'goals') return goalsScreen();
  return cProfileV4();
};
const pHomeV4 = pHome;
pHome = function () {
  const v = PU().gzp; const p = me(); if (v === 'board') return boardScreen('partner', p.id); if (v === 'hist') return histScreen('partner');
  const h = pHomeV4(); if (p.status !== 'active' || !h.includes('v4-pstats')) return h;
  const r = boardRanking().find(x => x.p.id === p.id); if (!r) return h;
  const chip = `<button class="gzp-rankrow" data-a="p_board">${ic('trophy', 'sm')}<span class="grow"><b class="num">${r.rank}<sup>${r.rank === 1 ? 'er' : 'e'}</sup></b> au classement de ${MONTHS_FR[new Date(now()).getMonth()]} · <span class="num">${fmt(r.pts)}</span> pts</span>${ic('chev', 'sm')}</button>`;
  return h.replace(/(<div class="v4-pstats">[\s\S]*?<\/span><\/div>)/, '$1' + chip);
};
const pProfileV4 = pProfile;
pProfile = function () {
  const v = PU().gzp; if (v === 'hist') return histScreen('partner'); if (v === 'board') return boardScreen('partner', me().id);
  return pProfileV4();
};
const cGoV4 = A.c_go, pGoV4 = A.p_go;
const gzpOpen = (u, v, from) => { u.gzp = v; u.gzpFrom = from; commit(); const el = document.querySelector('.gzapp .gzp-board, .gzapp .gzp-hist, .gzapp .gzp-goals'); if (el) el.scrollTop = 0; };
Object.assign(A, {
  c_board: () => { const u = C(); if (u.screen !== 'home' && u.screen !== 'profile') u.screen = 'home'; gzpOpen(u, 'board'); },
  c_goals: () => { const u = C(); if (u.screen !== 'home' && u.screen !== 'profile') u.screen = 'home'; gzpOpen(u, 'goals'); },
  c_hist: () => { const u = C(); if (u.screen !== 'home' && u.screen !== 'profile') u.screen = 'profile'; gzpOpen(u, 'hist'); },
  c_gzpBack: () => { C().gzp = ''; commit(); },
  c_histTab: d => { if (!['all', 'trip', 'money'].includes(d.v)) return; C().histTab = d.v; commit(); },
  c_claim: d => { const r = opClaimGoal(d.id); if (r.ok) commit(); toast('client', r.msg, r.ok ? 'ok' : 'bad'); },
  c_go: d => { C().gzp = ''; cGoV4(d); },
  p_board: () => { const u = PU(); if (u.screen !== 'home' && u.screen !== 'profile') u.screen = 'home'; gzpOpen(u, 'board'); },
  p_hist: () => { const u = PU(); if (u.screen !== 'home' && u.screen !== 'profile') u.screen = 'profile'; gzpOpen(u, 'hist'); },
  p_gzpBack: () => { PU().gzp = ''; commit(); },
  p_histTab: d => { if (!['all', 'trip', 'money'].includes(d.v)) return; PU().histTab = d.v; commit(); },
  p_go: d => { PU().gzp = ''; pGoV4(d); },
});

/* ---------- classement en direct : courses des autres pilotes (simulées) ---------- */
function boardVisible() {
  const vis = sel => { const e = document.querySelector(sel); return !!(e && e.offsetParent !== null); };
  return vis('.gzp-board') || vis('.gzp-adm-board');
}
setInterval(() => {
  if (document.hidden || !S || !S.partners || !boardVisible()) return;
  const list = boardRanking(); if (list.length < 4) return;
  /* un pilote du milieu du classement fait une course : provoque des dépassements visibles */
  const pool = list.slice(1, 12); const r = pool[Math.floor(Math.random() * pool.length)];
  const n = 1 + (Math.random() < .35 ? 1 : 0); const b = boardState();
  b.sim[r.p.id] = (b.sim[r.p.id] || 0) + n; b.last = { id: r.p.id, ts: now(), pts: n * 10 };
  commit();
}, 4500);

/* ---------- Admin › Classement : cadeaux et suivi ---------- */
PAGES.d_board = function () {
  const list = boardRanking(); const mv = boardMoves(list); const cfg = boardCfg(); const k = K();
  if (!k.prizes) k.prizes = cfg.prizes.slice();
  return head('Classement des pilotes', `Classement officiel de ${gzpMonthLabel()} · fin dans ${gzpDaysLeft()} jours · visible par les clients et les pilotes`, '') +
  `<div class="cx-grid g-21 gzp-adm-board"><div class="cx-col">${panel('En direct', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Rang</th><th>Pilote</th><th class="r">Courses</th><th class="r">Note</th><th class="r">Ponctualité</th><th class="r">Annulations</th><th class="r">Points</th></tr></thead><tbody>${list.slice(0, 15).map(r => { const d = mv(r.p.id); return `<tr class="${d > 0 ? 'gzp-tr-up' : ''}" data-key="ab-${r.p.id}"><td class="num"><b>${r.rank}</b>${d > 0 ? ` <span class="gzp-mv up">▲ ${d}</span>` : d < 0 ? ` <span class="gzp-mv dn">▼ ${-d}</span>` : ''}</td><td>${esc(r.p.name)}<div class="tiny muted">${esc(zoneName(r.p.zone))}</div></td><td class="r num">${r.rides}</td><td class="r num">+${r.note}</td><td class="r num">+${r.punct}</td><td class="r num">${r.cancel ? '−' + r.cancel : '0'}</td><td class="r num"><b>${fmt(r.pts)}</b></td></tr>`; }).join('')}</tbody></table></div>`, { flush: true })}</div>
  <div class="cx-col">${panel('Cadeaux du mois', `<div class="kv"><span>Pilotes récompensés</span><span class="seg sm" role="radiogroup" aria-label="Nombre de pilotes récompensés">${[3, 5, 10].map(n => `<button role="radio" aria-checked="${cfg.top === n}" aria-pressed="${cfg.top === n}" data-a="k_boardTop" data-v="${n}">Top ${n}</button>`).join('')}</span></div>
    ${k.prizes.slice(0, cfg.top).map((x, i) => `<div class="kv"><span>${i + 1}${i ? 'e' : 'er'}</span><input class="input sm" style="width:220px" data-bind="ui.control.prizes.${i}" value="${esc(x)}" aria-label="Cadeau pour la place ${i + 1}" maxlength="40"></div>`).join('')}
    <div class="kv"><span></span><button class="btn sm primary" data-a="k_boardSave">Enregistrer les cadeaux</button></div>
    <p class="cx-note">Score : 10 pts par course du mois, + note (au-dessus de 4), + ponctualité, − annulations. Remise à zéro le 1er du mois.</p>`)}</div></div>`;
};
(function boardNav() {
  const g = ADMIN_GROUPS.find(x => x[0] === 'Pilotage') || ADMIN_GROUPS[0];
  if (!g[1].some(x => x[0] === 'd_board')) g[1].splice(2, 0, ['d_board', 'trophy', 'Classement des pilotes']);
  if (!ADMIN_NAV.some(x => x[0] === 'd_board')) ADMIN_NAV.push(['d_board', 'trophy', 'Classement des pilotes']);
  if (typeof ADM_LEVELS !== 'undefined') for (const lv of Object.values(ADM_LEVELS)) if (lv.pages && lv.pages.includes('d_missions') && !lv.pages.includes('d_board')) lv.pages.push('d_board');
})();
Object.assign(A, {
  k_boardTop: d => { if (K().role !== 'admin') { denyAccess('Cadeaux du classement'); commit(); return; } const n = +d.v; if (![3, 5, 10].includes(n)) return; S.settings.board = Object.assign(boardCfg(), { top: n }); audit(`Classement : top ${n} récompensé`, 'Classement'); commit(); },
  k_boardSave: () => { if (K().role !== 'admin') { denyAccess('Cadeaux du classement'); commit(); return; } const cfg = boardCfg(); const pr = (K().prizes || cfg.prizes).map((x, i) => String(x || '').trim().slice(0, 40) || cfg.prizes[i]); S.settings.board = Object.assign(cfg, { prizes: pr }); K().prizes = null; audit('Cadeaux du classement modifiés', 'Classement'); commit(); toast('control', 'Cadeaux enregistrés : visibles par les clients et les pilotes'); },
});

/* =====================================================================
   Admin › Finances : gains et pertes de GOZEN, par jour / semaine / mois / année.
   Modèle de démonstration (Maquette · données simulées) : volume journalier calculé de façon stable
   (même jour = mêmes chiffres), avec les règles réelles de la maquette (commission, frais LigdiCash,
   cadeaux du classement, défis). Comptabilité d'engagement : la commission compte dès que la course est
   finie, payée en Mobile Money (retenue sur le séquestre) ou en espèces (payée par le pilote en Zen).
   Les ventes de Zen sont de l'argent encaissé, pas encore gagné : elles ne s'ajoutent pas au résultat.
   ===================================================================== */
const GZP_DAY = 86400000;
/* ---------- modèle économique unique (Admin, Agence, Pilote, Client) ----------
   Tout part des vraies règles de la maquette : tarifs par km entre les vrais quartiers, commission,
   codes promo actifs, défis du mois, cadeaux du classement choisis par l'Admin, salaires des agents.
   Seules les HYPOTHÈSES ci-dessous sont supposées ; l'Admin peut les changer pour tester un scénario. */
const ECO_DEFAULT = { pilots: 180, pilots0: 60, rides: 9, colis: 0.15, mm: 0.55, night: 0.15, promo: 0.06, perClient: 6, newClients: 0.12, invited: 0.3, tech: 350000, rent: 150000, refunds: 0.002 };
function eco() { if (!S.settings.eco) S.settings.eco = Object.assign({}, ECO_DEFAULT); return Object.assign({}, ECO_DEFAULT, S.settings.eco); }
/* prix moyen réel : moyenne des tarifs entre tous les quartiers servis (trajets de 1 à 12 km) */
let ECO_PX = null;
function ecoPrices() {
  const sig = JSON.stringify(S.settings.tariffs) + Object.keys(ZONES).length; if (ECO_PX && ECO_PX.sig === sig) return ECO_PX;
  const avg = svc => { const t = S.settings.tariffs[svc] || S.settings.tariffs.moto; const ks = Object.keys(ZONES); let n = 0, sum = 0;
    for (const a of ks) for (const b of ks) { if (a === b) continue; const km = routeKm(a, b); if (km < 1 || km > 12) continue; sum += t.base + t.perKm * km; n++; } return n ? Math.round(sum / n) : t.base; };
  ECO_PX = { sig, moto: avg('moto'), colis: avg('colis') }; return ECO_PX;
}
/* valeur d'un cadeau du classement à partir de son libellé (« 100 000 F de Zen », « Moto neuve »…) */
function prizeValue(l) { const m = String(l).replace(/\s/g, '').match(/(\d{3,})F/); if (m) return +m[1]; if (/moto/i.test(l)) return 650000; if (/casque/i.test(l)) return 35000; if (/t[ée]l[ée]phone|smartphone/i.test(l)) return 90000; return 15000; }
/* part des clients qui atteignent k courses dans le mois (loi géométrique de moyenne m) */
const reachShare = (k, m) => Math.pow(1 - 1 / m, k - 1);
function ecoDay(t) {
  const E = eco(), PX = ecoPrices(), cfg = S.settings; const com = cfg.commission || .1;
  const d = new Date(t); d.setHours(12, 0, 0, 0); const age = Math.max(0, Math.round((now() - +d) / GZP_DAY));
  const h = gzpHashStr('eco' + d.toISOString().slice(0, 10)); const wd = d.getDay();
  const pilots = Math.round(E.pilots - (E.pilots - E.pilots0) * Math.min(age, 365) / 365);
  const day = (wd === 6 ? 1.12 : wd === 0 ? .78 : 1) * (.94 + (h % 13) / 100); /* samedi plus chargé, dimanche calme */
  const trips = Math.round(pilots * E.rides * day); const colis = Math.round(trips * E.colis), rides = trips - colis;
  const nightUp = 1 + E.night * ((nightCfg().pct) || .2);
  const volume = Math.round((rides * PX.moto + colis * PX.colis) * nightUp); const avg = trips ? volume / trips : 0;
  const cash = volume * (1 - E.mm);
  /* gains */
  const gains = { com: Math.round(volume * com), express: Math.round(colis * .25) * (cfg.urgentFee || 500), ads: typeof adsDay === 'function' ? adsDay(+d) : 0 };
  /* dépenses */
  const promos = cfg.promos.filter(p => p.active); const disc = promos.length ? promos.reduce((s, p) => s + Math.min(p.max, avg * p.pct), 0) / promos.length : 0;
  const clientsMonth = pilots * E.rides * 30 / E.perClient; /* clients actifs sur le mois */
  const goalsMonth = GOALS.reduce((s, g) => { const share = g.kind === 'colis' ? E.colis * reachShare(g.n, Math.max(1.2, E.perClient * E.colis)) : reachShare(g.n, E.perClient); const val = g.code ? Math.min(g.max, (g.kind === 'colis' ? PX.colis : PX.moto) * g.pct) : 0; return s + share * clientsMonth * val; }, 0) + 90000; /* + 1 smartphone tiré au sort */
  const inviteMonth = clientsMonth * E.newClients * E.invited * .5 * 2000; /* 1 000 F à l'ami + 1 000 F au parrain, si l'ami fait 5 courses */
  const cb = typeof boardCfg === 'function' ? boardCfg() : BOARD_DEFAULT; const prizesMonth = cb.prizes.slice(0, cb.top).reduce((s, l) => s + prizeValue(l), 0);
  const staffMonth = (S.staff || []).filter(x => x.active).reduce((s, x) => s + ((typeof TR_SALARY !== 'undefined' && TR_SALARY[x.profile]) || 130000), 0);
  const loss = { promo: Math.round(trips * E.promo * disc), goals: Math.round(goalsMonth / 30), invite: Math.round(inviteMonth / 30), prizes: Math.round(prizesMonth / 30),
    ligdi: Math.round(cash * com * (cfg.dcashIn || .02)), /* frais sur les achats de Zen (commission des courses en espèces) */
    refund: Math.round(volume * E.refunds), staff: Math.round(staffMonth / 30), rent: Math.round(E.rent * S.agencies.length / 30), tech: Math.round(E.tech / 30) };
  if (age === 0) gains.com += S.partners.reduce((s, p) => s + p.earn.filter(e => now() - e.ts < GZP_DAY && !e.sum).reduce((a, e) => a + (e.commission || 0), 0), 0); /* + vraies courses du jour dans la maquette */
  return { pilots, rides: trips, volume, avg, gains, loss, zen: Math.round(cash * com) };
}
const gzpFinDay = ecoDay;
const GZP_PER = { day: { n: 1, l: 'Aujourd’hui', prev: 'hier' }, week: { n: 7, l: '7 derniers jours', prev: 'la semaine d’avant' }, month: { n: 30, l: '30 derniers jours', prev: 'le mois d’avant' }, year: { n: 365, l: '12 derniers mois', prev: 'l’année d’avant' } };
function gzpFinSum(fromAgo, n) {
  const out = { rides: 0, volume: 0, zen: 0, gains: {}, loss: {} };
  for (let i = fromAgo; i < fromAgo + n; i++) {
    const x = gzpFinDay(now() - i * GZP_DAY); out.rides += x.rides; out.volume += x.volume; out.zen += x.zen;
    for (const k in x.gains) out.gains[k] = (out.gains[k] || 0) + x.gains[k];
    for (const k in x.loss) out.loss[k] = (out.loss[k] || 0) + x.loss[k];
  }
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  out.g = sum(out.gains); out.p = sum(out.loss); out.net = out.g - out.p; return out;
}
/* barres : gains et dépenses côte à côte, et le résultat de chaque période */
function gzpFinBars(per) {
  let buckets;
  if (per === 'day') buckets = [...Array(14)].map((_, i) => ({ a: 13 - i, n: 1, l: new Date(now() - (13 - i) * GZP_DAY).getDate() + '' }));
  else if (per === 'week') buckets = [...Array(7)].map((_, i) => ({ a: 6 - i, n: 1, l: new Date(now() - (6 - i) * GZP_DAY).toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 3) }));
  else if (per === 'month') buckets = [...Array(10)].map((_, i) => ({ a: (9 - i) * 3, n: 3, l: new Date(now() - (9 - i) * 3 * GZP_DAY).getDate() + '' }));
  else buckets = [...Array(12)].map((_, i) => ({ a: (11 - i) * 30, n: 30, l: new Date(now() - (11 - i) * 30 * GZP_DAY).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '').slice(0, 4) }));
  const rows = buckets.map(b => Object.assign(gzpFinSum(b.a, b.n), { l: b.l }));
  const W = 1000, H = 180, pb = 22, pt = 10, max = Math.max(...rows.map(r => Math.max(r.g, r.p)), 1) * 1.08, gw = W / rows.length, bw = Math.min(22, gw * .3);
  const y = v => H - pb - (v / max) * (H - pb - pt);
  const bars = rows.map((r, i) => { const x = i * gw + gw / 2; return `<rect x="${x - bw - 1}" y="${y(r.g)}" width="${bw}" height="${H - pb - y(r.g)}" rx="3" class="g"><title>${r.l} : gagné ${fcfa(r.g)}</title></rect><rect x="${x + 1}" y="${y(r.p)}" width="${bw}" height="${H - pb - y(r.p)}" rx="3" class="p"><title>${r.l} : dépensé ${fcfa(r.p)}</title></rect><text x="${x}" y="${H - 6}" text-anchor="middle">${esc(r.l)}</text>`; }).join('');
  return `<svg class="gzp-finbars" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gains et dépenses de GOZEN par période (données simulées)"><line x1="0" x2="${W}" y1="${H - pb}" y2="${H - pb}" class="ax"/>${bars}</svg>
  <div class="gzp-finleg"><span><i class="g"></i>Ce que GOZEN gagne</span><span><i class="p"></i>Ce que GOZEN dépense</span></div>`;
}
function ecoForm(cur) {
  const E = eco(); const k = K(); if (!k.eco) k.eco = Object.assign({}, E);
  const f = (key, l, unit) => `<label class="gzp-hyp"><span>${l}</span><span class="gzp-hyp-i"><input class="input sm num" inputmode="decimal" data-bind="ui.control.eco.${key}" value="${esc(String(k.eco[key]))}" aria-label="${esc(l)}"><small>${unit}</small></span></label>`;
  return `<details class="gzp-hyps"><summary>Hypothèses de la simulation (modifiables)</summary><div class="gzp-hyp-g">
    ${f('pilots', 'Pilotes actifs aujourd’hui', 'pilotes')}${f('pilots0', 'Pilotes actifs il y a un an', 'pilotes')}${f('rides', 'Courses par pilote et par jour', 'courses')}
    ${f('perClient', 'Courses par client et par mois', 'courses')}${f('mm', 'Part payée en Mobile Money', 'sur 1')}${f('colis', 'Part de colis', 'sur 1')}
    ${f('promo', 'Part des courses avec un code promo', 'sur 1')}${f('tech', 'Serveurs, SMS, cartes', 'F / mois')}${f('rent', 'Loyer d’une agence', 'F / mois')}</div>
    <p class="cx-note">Prix moyen réel calculé sur les tarifs entre ${Object.keys(ZONES).length} quartiers : moto ${fmt(ecoPrices().moto)} F, colis ${fmt(ecoPrices().colis)} F.</p>
    <button class="btn sm primary" data-a="k_ecoSave">Recalculer</button> <button class="btn sm light" data-a="k_ecoReset">Valeurs de départ</button></details>`;
}
function gzpFinPanel() {
  const per = GZP_PER[K().finPer] ? K().finPer : 'month'; const P = GZP_PER[per];
  const cur = gzpFinSum(0, P.n), prev = gzpFinSum(P.n, P.n); const diff = cur.net - prev.net;
  const pc = v => cur.g ? Math.round(v * 100 / cur.g) : 0;
  const line = (lbl, why, v, neg) => `<li><span class="grow"><b>${lbl}</b><small>${why}</small></span><b class="num ${neg ? 'cx-neg' : 'cx-pos'}">${neg ? '−' : '+'}${fcfa(v)}</b></li>`;
  const G = cur.gains, L = cur.loss;
  return `<section class="cx-panel gzp-fin"><div class="gzp-fin-h"><div><h2>Gains et pertes de GOZEN</h2><p>${P.l} · ${fmt(cur.rides)} courses et livraisons · ${fcfa(cur.volume)} payés par les clients</p></div>
    <div class="seg sm" role="radiogroup" aria-label="Période">${Object.entries({ day: 'Jour', week: 'Semaine', month: 'Mois', year: 'Année' }).map(([k, l]) => `<button role="radio" aria-checked="${per === k}" aria-pressed="${per === k}" data-a="k_finPer" data-v="${k}">${l}</button>`).join('')}</div></div>
    <div class="gzp-fin-top">
      <div class="gzp-fin-k"><small>GOZEN a gagné</small><b class="num cx-pos">${fcfa(cur.g)}</b></div>
      <div class="gzp-fin-k"><small>GOZEN a dépensé</small><b class="num cx-neg">${fcfa(cur.p)}</b></div>
      <div class="gzp-fin-k res ${cur.net >= 0 ? 'ok' : 'bad'}"><small>Il reste à GOZEN</small><b class="num">${cur.net >= 0 ? '' : '−'}${fcfa(Math.abs(cur.net))}</b><span>${fcfa(Math.abs(diff))} de ${diff >= 0 ? 'plus' : 'moins'} que ${P.prev}</span></div>
    </div>
    ${gzpFinBars(per)}
    <div class="gzp-fin-cols">
      <div><h3>Ce que GOZEN gagne</h3><ul class="gzp-fin-l">
        ${line('Commission sur chaque course', `GOZEN garde ${Math.round((S.settings.commission || .1) * 100)} sur 100 du prix : 130 F sur une course de 1 300 F`, G.com)}
        ${line('Frais express', `${fmt(S.settings.urgentFee || 500)} F payés par le client pour une livraison prioritaire`, G.express)}
        ${line('Publicités sponsorisées', 'Annonces locales validées par l’Admin, payées par jour', G.ads || 0)}
      </ul></div>
      <div><h3>Ce que GOZEN dépense</h3><ul class="gzp-fin-l">
        ${line('Codes promo', 'Réductions payées par GOZEN : le pilote touche le prix entier', L.promo, 1)}
        ${line('Défis du mois et parrainage', 'Courses offertes aux clients fidèles, 1 000 F par ami invité', L.goals + L.invite, 1)}
        ${line('Cadeaux du classement', 'Moto, Zen et bons pour les meilleurs pilotes du mois', L.prizes, 1)}
        ${line('Frais LigdiCash', 'Sur les achats de Zen des pilotes (les frais des courses sont payés par le pilote)', L.ligdi, 1)}
        ${line('Remboursements et gestes', 'Litiges gagnés par le client, payés par GOZEN', L.refund, 1)}
        ${line('Salaires des agents', `${(S.staff || []).filter(x => x.active).length} agents payés chaque mois`, L.staff, 1)}
        ${line('Agences', `Loyer et électricité de ${S.agencies.length} agences`, L.rent, 1)}
        ${line('Serveurs, SMS et cartes', 'Fonctionnement de l’application', L.tech, 1)}
      </ul></div>
    </div>
    ${(() => { const u = v => cur.rides ? Math.round(v / cur.rides) : 0; return `<div class="gzp-unit"><b>Sur une course moyenne de ${fmt(u(cur.volume))} F</b><span>le pilote garde <b class="num">${fmt(u(cur.volume - cur.g + G.express))} F</b></span><span>GOZEN gagne <b class="num cx-pos">${fmt(u(cur.g))} F</b></span><span>GOZEN dépense <b class="num cx-neg">${fmt(u(cur.p))} F</b></span><span>il reste <b class="num">${fmt(u(cur.net))} F</b></span></div>`; })()}
    <p class="gzp-fin-note">${ic('wallet', 'sm')}<span><b>Ventes de Zen : ${fcfa(cur.zen)} encaissés.</b> Cet argent n’est pas encore gagné : il appartient aux pilotes tant que leurs Zen ne sont pas utilisés. Il devient un gain (la commission) à chaque course faite.</span></p>
    ${ecoForm(cur)}<p class="cx-note">Maquette · données simulées, calculées avec les vrais tarifs, la vraie commission, les vrais codes promo, défis et cadeaux, et les hypothèses ci-dessus.</p></section>`;
}
{
  const finV0 = PAGES.d_finance;
  PAGES.d_finance = function () {
    const h = finV0(); const i = h.indexOf('<div class="cx-kpis"');
    return i < 0 ? h + gzpFinPanel() : h.slice(0, i) + gzpFinPanel() + h.slice(i);
  };
  Object.assign(A, { k_finPer: d => { if (!GZP_PER[d.v]) return; K().finPer = d.v; commit(); },
    k_ecoSave: () => { if (K().role !== 'admin') { denyAccess('Hypothèses financières'); commit(); return; } const k = K(); if (!k.eco) return; const out = {}; const lim = { pilots: [1, 20000], pilots0: [1, 20000], rides: [1, 30], perClient: [1, 60], mm: [0, 1], colis: [0, 1], promo: [0, 1], tech: [0, 1e8], rent: [0, 1e8] };
      for (const [key, [lo, hi]] of Object.entries(lim)) { const v = parseFloat(String(k.eco[key]).replace(',', '.')); if (!isFinite(v) || v < lo || v > hi) { toast('control', 'Valeur hors limites : ' + key, 'bad'); return; } out[key] = v; }
      S.settings.eco = Object.assign(eco(), out); audit('Hypothèses de simulation financière modifiées', 'finance'); commit(); toast('control', 'Simulation recalculée', 'ok'); },
    k_ecoReset: () => { if (K().role !== 'admin') { denyAccess('Hypothèses financières'); commit(); return; } S.settings.eco = Object.assign({}, ECO_DEFAULT); K().eco = null; commit(); toast('control', 'Valeurs de départ remises', 'ok'); } });
}

/* =====================================================================
   Bloc 4 : publicités sponsorisées (annonceurs FICTIFS, Maquette · données simulées).
   Règles : une seule annonce à la fois, toujours marquée « Sponsorisé », bouton fermer toujours visible
   (annonce cachée 24 h), aucune adresse web externe (l'offre s'ouvre dans GOZEN), affichage seulement
   après validation par l'Admin. Côté Pilote : seulement dans Argent, jamais pendant la conduite.
   ===================================================================== */
const ADS_SEED = [
  { id: 'AD-1', brand: 'Boulangerie Kanu (fictive)', short: 'BK', color: '#B5651D', text: 'Pain chaud dès 6 h à Hamdallaye', offer: 'Montrez cet écran : 2 croissants pour le prix d’un, avant 9 h.', slot: 'client', day: 3000, status: 'approved' },
  { id: 'AD-2', brand: 'Station Djoliba (fictive)', short: 'SD', color: '#1E6FB8', text: 'Essence : 50 F de moins par litre pour les pilotes', offer: 'Montrez votre badge Pilote GOZEN à la caisse. Offre limitée à 5 litres par jour.', slot: 'partner', day: 5000, status: 'approved' },
  { id: 'AD-3', brand: 'Pharmacie du Fleuve (fictive)', short: 'PF', color: '#1F8A4C', text: 'Livraison de vos médicaments en 30 min', offer: 'Commandez un colis GOZEN depuis la pharmacie : livraison suivie en temps réel.', slot: 'client', day: 3000, status: 'pending' },
  { id: 'AD-4', brand: 'Téléphones Sabalibougou (fictive)', short: 'TS', color: '#7A3FB0', text: 'Réparation d’écran en 1 heure', offer: 'Diagnostic offert sur présentation de l’application GOZEN.', slot: 'client', day: 2500, status: 'rejected', why: 'Prix non affiché' },
];
function adsState() { if (!S.ads) S.ads = ADS_SEED.map(a => Object.assign({ views: 0, clicks: 0, since: now() - 12 * GZP_DAY }, a)); return S.ads; }
function adFor(app) {
  const u = app === 'client' ? C() : PU(); const closed = u.adClosed || {};
  return adsState().find(a => a.slot === app && a.status === 'approved' && !(closed[a.id] && now() - closed[a.id] < GZP_DAY));
}
function adCard(app) {
  const a = adFor(app); if (!a) return ''; const u = app === 'client' ? C() : PU(); const open = u.adOpen === a.id; const px = app === 'client' ? 'c' : 'p';
  return `<aside class="gzp-ad${open ? ' open' : ''}" aria-label="Publicité sponsorisée : ${esc(a.brand)}">
    <button class="gzp-ad-main" data-a="${px}_adOpen" data-id="${a.id}" aria-expanded="${open}"><span class="gzp-ad-logo" style="background:${a.color}" aria-hidden="true">${esc(a.short)}</span><span class="grow"><small>Sponsorisé · ${esc(a.brand)}</small><b>${esc(a.text)}</b></span></button>
    <button class="gzp-ad-x" data-a="${px}_adClose" data-id="${a.id}" aria-label="Fermer la publicité">${ic('x', 'sm')}</button>
    ${open ? `<p class="gzp-ad-offer">${esc(a.offer)}<small>Annonceur fictif · Maquette · données simulées</small></p>` : ''}</aside>`;
}
{
  const cHomeAd = cHome;
  cHome = function () {
    let h = cHomeAd(); if (C().gzp) return h;
    /* carte d'abord : le « Bonjour » et son bouton d'écoute montent dans la barre flottante, le panneau du bas rétrécit */
    const m = h.match(/<div class="v4-hello"><span>[^<]*<\/span>(<button class="v4-ib" data-a="c_say"[\s\S]*?<\/button>)<\/div>/);
    if (m) { h = h.replace(m[0], ''); h = h.replace('<button class="v4-mic"', m[1].replace('class="v4-ib"', 'class="v4-mic v4-say-s"') + '<button class="v4-mic"'); }
    const ad = adCard('client'); return ad ? h.replace('</header>', '</header>' + `<div class="gzp-adwrap">${ad}</div>`) : h;
  };
  const pEarnAd = pEarnings;
  pEarnings = function () { const h = pEarnAd(); const ad = adCard('partner'); return ad ? h.replace('<section class="pv-split">', ad + '<section class="pv-split">') : h; };
  const opn = (u, d) => { const a = adsState().find(x => x.id === d.id && x.status === 'approved'); if (!a) return; if (u.adOpen !== a.id) a.clicks++; u.adOpen = u.adOpen === a.id ? '' : a.id; commit(); };
  const cls = (u, d) => { if (!adsState().some(x => x.id === d.id)) return; u.adClosed = Object.assign({}, u.adClosed, { [d.id]: now() }); u.adOpen = ''; commit(); };
  const setSt = (st) => d => { if (K().role !== 'admin') { denyAccess('Modération des publicités'); commit(); return; } const a = adsState().find(x => x.id === d.id); if (!a) return; const was = a.status; a.status = st; if (st === 'approved') { if (was !== 'approved') a.since = now(); a.why = ''; } if (st === 'rejected') a.why = 'Refusée par l’Admin'; audit(`Publicité ${a.id} : ${({ approved: 'validée', rejected: 'refusée', paused: 'mise en pause' })[st]}`, 'ads'); commit(); toast('control', `Publicité ${({ approved: 'validée', rejected: 'refusée', paused: 'mise en pause' })[st]}`, 'ok'); };
  Object.assign(A, { c_adOpen: d => opn(C(), d), p_adOpen: d => opn(PU(), d), c_adClose: d => cls(C(), d), p_adClose: d => cls(PU(), d), k_adApprove: setSt('approved'), k_adReject: setSt('rejected'), k_adPause: setSt('paused') });
}
/* revenu publicitaire d'un jour : prix par jour des annonces validées ce jour-là */
function adsDay(t) { return adsState().filter(a => a.status === 'approved' && (a.since || 0) <= t + GZP_DAY).reduce((s, a) => s + a.day, 0); }
PAGES.d_ads = function () {
  const ads = adsState(); const st = { approved: ['Visible', 'ok'], pending: ['À valider', 'warn'], paused: ['En pause', 'off'], rejected: ['Refusée', 'bad'] };
  const users = a => Math.round((typeof ecoDay === 'function' ? ecoDay(now()).rides : 1000) * (a.slot === 'client' ? 1.4 : .12));
  const rows = ads.map(a => `<tr><td><span class="gzp-ad-logo sm" style="background:${a.color}">${esc(a.short)}</span> <b>${esc(a.brand)}</b><br><small class="muted">${esc(a.text)}</small></td><td>${a.slot === 'client' ? 'Accueil Client' : 'Pilote › Argent'}</td><td class="r num">${fcfa(a.day)}</td><td class="r num">${a.status === 'approved' ? fmt(users(a)) : '—'}</td><td><span class="chip ${st[a.status][1]}">${st[a.status][0]}</span>${a.why ? `<br><small class="muted">${esc(a.why)}</small>` : ''}</td>
    <td class="nw">${a.status !== 'approved' ? `<button class="btn xs primary" data-a="k_adApprove" data-id="${a.id}">Valider</button>` : `<button class="btn xs light" data-a="k_adPause" data-id="${a.id}">Pause</button>`} ${a.status !== 'rejected' ? `<button class="btn xs light" data-a="k_adReject" data-id="${a.id}">Refuser</button>` : ''}</td></tr>`).join('');
  const live = ads.filter(a => a.status === 'approved');
  return head('Publicités sponsorisées', 'Annonceurs locaux, validés un par un. Une seule annonce à la fois, bouton fermer toujours visible, aucun lien vers l’extérieur.', '') +
    kpis([kc('Annonces visibles', live.length, { ico: 'eye' }), kc('À valider', ads.filter(a => a.status === 'pending').length, { ico: 'clock', tone: ads.some(a => a.status === 'pending') ? 'warn' : '' }), kc('Revenu par mois', fcfa(live.reduce((s, a) => s + a.day, 0) * 30), { ico: 'cash', sub: 'compté dans Finances' })]) +
    panel('Annonces', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Annonceur</th><th>Emplacement</th><th class="r">Prix par jour</th><th class="r">Vues par jour (estim.)</th><th>État</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="cx-note">Règles : contenu relu avant affichage (pas d’alcool, de jeux d’argent ni de crédit), « Sponsorisé » toujours affiché, annonce fermée cachée 24 h, jamais d’annonce pendant une course. Annonceurs fictifs · Maquette · données simulées.</p>`, { flush: false });
};
(function adsNav() {
  const g = ADMIN_GROUPS.find(x => x[0] === 'Finances') || ADMIN_GROUPS[0];
  if (!g[1].some(x => x[0] === 'd_ads')) g[1].push(['d_ads', 'tag', 'Publicités']);
  if (!ADMIN_NAV.some(x => x[0] === 'd_ads')) ADMIN_NAV.push(['d_ads', 'tag', 'Publicités']);
  if (typeof ADM_LEVELS !== 'undefined') for (const lv of Object.values(ADM_LEVELS)) if (lv.pages && lv.pages.includes('d_finance') && !lv.pages.includes('d_ads')) lv.pages.push('d_ads');
})();

/* =====================================================================
   Chiffres réels côté Agence et tableaux : mêmes règles que Admin › Finances (ecoDay), plus de séries au hasard.
   ===================================================================== */
/* série des n derniers jours d'un indicateur du modèle ; share = part d'une agence */
function ecoSpark(key, n = 14, share = 1) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) { const x = ecoDay(now() - i * GZP_DAY); const v = key === 'zen' ? x.zen : key === 'rides' ? x.rides : key === 'canc' ? x.rides * .04 : key === 'net' ? Object.values(x.gains).reduce((a, b) => a + b, 0) - Object.values(x.loss).reduce((a, b) => a + b, 0) : x.volume; out.push(Math.max(1, v * share)); }
  return out;
}
function ecoAgShare(agId) { const all = S.partners.filter(p => p.status === 'active').length; const mine = S.partners.filter(p => p.status === 'active' && p.agency === agId).length; return all && mine ? mine / all : 1 / Math.max(1, S.agencies.length); }
function ecoAgencyPanel(agId) {
  const sh = ecoAgShare(agId); const m = gzpFinSum(0, 30); const E = eco();
  const pilots = Math.round(ecoDay(now()).pilots * sh), rides = Math.round(m.rides * sh), zen = Math.round(m.zen * sh), com = Math.round(m.gains.com * sh);
  const staff = (S.staff || []).filter(x => x.active && x.agency === agId); const pay = staff.reduce((s, x) => s + (TR_SALARY[x.profile] || 130000), 0);
  const cost = pay + E.rent; const left = com - cost;
  const row = (l, v, cls = '') => `<div class="gzp-fin-line ${cls}"><span>${l}</span><b class="num">${fcfa(v)}</b></div>`;
  return panel('Votre agence sur 30 jours', `<div class="gzp-agency">
    <p class="cx-note" style="margin-top:0">${fmt(pilots)} pilotes rattachés · ${fmt(rides)} courses · ${fcfa(Math.round(rides ? m.volume * sh / rides : 0))} en moyenne par course.</p>
    ${row('Zen vendus aux pilotes (argent encaissé)', zen)}
    ${row('Commission GOZEN rapportée par vos pilotes', com, 'ok')}
    ${row(`Salaires de l’équipe (${staff.length} personne${staff.length > 1 ? 's' : ''})`, -pay, 'bad')}
    ${row('Loyer et charges de l’agence', -E.rent, 'bad')}
    ${row(left >= 0 ? 'Ce que l’agence rapporte à GOZEN' : 'Ce que l’agence coûte encore à GOZEN', left, left >= 0 ? 'ok tot' : 'bad tot')}
    <p class="cx-note">Calcul : mêmes règles que Admin › Finances, au prorata des pilotes de l’agence. Maquette · données simulées.</p></div>`);
}
{
  const aHomeEco = PAGES.a_home;
  PAGES.a_home = function () { const h = aHomeEco(); const agId = K().role === 'admin' ? 'AG-ACI' : K().agency; const i = h.indexOf('<div class="cx-grid g-21">'); return i < 0 ? h : h.slice(0, i) + ecoAgencyPanel(agId) + h.slice(i); };
}

/* =====================================================================
   Carte en plein écran (Agence et Admin) : la carte d'abord.
   Par défaut : seulement la recherche et une rangée « Liste · Filtres · Zones ». La liste, les filtres
   et les zones (cercles pointillés) ne s'ouvrent que si on les demande. Une fiche sélectionnée reste visible.
   ===================================================================== */
{
  const mxPanelBase = mxPanel, mxPadBase = mxPad;
  const fsOn = () => !!(MX().fs);
  mxPanel = function () {
    const x = MX(); const h = mxPanelBase(); if (!fsOn() || x.sel || (x.q || '').trim()) return h;
    const n = mxFiltered().length; const tg = (k, label, ico, pressed) => `<button class="mx-fchip" data-a="k_mxFsTog" data-k="${k}" aria-pressed="${!!pressed}">${ic(ico, 'sm')}${label}</button>`;
    const bar = `<div class="mx-chips gzp-fsbar" role="group" aria-label="Afficher sur la carte">${tg('list', `Liste <b class="num">${n}</b>`, 'list', x.fsList)}${tg('filt', 'Filtres', 'gear', x.fsFilt)}${mxAdmin() ? tg('zones', 'Zones', 'map', x.fsZones) : ''}</div>`;
    let out = h;
    if (!x.fsFilt) out = out.replace(/<div class="mx-chips" role="group" aria-label="Filtrer par statut">[\s\S]*?<div class="mx-body"/, '<div class="mx-body"');
    if (!x.fsList) out = out.replace(/<div class="mx-body" data-key="mx-body">[\s\S]*<\/div><\/section>$/, '<div class="mx-body" data-key="mx-body"></div></section>');
    out = out.replace('<section class="mx-panel', '<section class="gzp-fslite mx-panel');
    return out.replace(/(<div class="mx-search">[\s\S]*?<\/div>)/, '$1' + bar);
  };
  mxPad = function (fs) { const p = mxPadBase(fs); const x = MX(); if (fs && window.innerWidth > 860 && !x.sel && !x.fsList) return [p[0], p[1], p[2], 28]; return p; };
  const mapSVGfs = mapSVG;
  mapSVG = function (o = {}) { if (o.key === 'mx' && fsOn() && !MX().fsZones) o = Object.assign({}, o, { geofence: false }); return mapSVGfs(o); };
  Object.assign(A, { k_mxFsTog: d => { const x = MX(); const key = { list: 'fsList', filt: 'fsFilt', zones: 'fsZones' }[d.k]; if (!key) return; x[key] = !x[key]; commit(); } });
}

/* =====================================================================
   Bloc 5 : menus Agence et Admin simplifiés. Mêmes pages, mêmes droits ; seuls les groupes changent :
   Agence = 5 entrées (Aujourd'hui, Flotte, Pilotes, Problèmes, Caisse) + Réglages.
   Admin  = 6 entrées (Aujourd'hui, Flotte, Personnes, Problèmes, Argent, Chiffres) + Réglages.
   Toute page non classée (ajoutée plus tard) tombe dans Réglages : rien ne disparaît.
   ===================================================================== */
const NAV_PLAN = {
  agent: [['Aujourd’hui', ['a_home', 'a_flow', 'a_desk']], ['Flotte', ['a_map', 'a_ops', 'a_motos']], ['Pilotes', ['a_onboard', 'a_dossiers', 'a_fiche']],
    ['Problèmes', ['a_disputes', 'a_tickets', 'a_guide']], ['Caisse', ['a_zen', 'a_cash', 'a_wallet']], ['Réglages', ['a_team', 'a_rights']]],
  admin: [['Aujourd’hui', ['d_home', 'd_approvals']], ['Flotte', ['d_fleet', 'd_missions', 'd_board']], ['Personnes', ['d_users', 'd_agencies', 'd_staff']],
    ['Problèmes', ['d_disputes', 'd_tickets', 'd_fiche', 'd_guide']], ['Argent', ['d_finance', 'd_treasury', 'd_pricing', 'd_ads']], ['Chiffres', ['d_analytics', 'd_load']],
    ['Réglages', ['d_security', 'd_fest']]]
};
/* pages regroupées sous une seule entrée du menu, avec des onglets en haut de page (plus de doublons) */
const NAV_TABS = {
  d_staff: [['d_staff', 'Équipe'], ['d_rights', 'Droits et accès'], ['d_roles', 'Rôles'], ['d_agents', 'Problèmes des agents']],
  d_security: [['d_security', 'Alertes'], ['d_audit', 'Journal d’audit'], ['d_shield', 'Bouclier']],
  a_team: [['a_team', 'Mon équipe'], ['a_rights', 'Mes droits']],
};
const NAV_HIDE = ['d_notifs', 'd_rights', 'd_roles', 'd_agents', 'd_audit', 'd_shield']; /* Notifications : déjà la cloche en haut */
const navLeader = page => Object.keys(NAV_TABS).find(k => NAV_TABS[k].some(t => t[0] === page));
const NAV_LABEL = { a_home: 'Vue du jour', d_home: 'Vue du jour', d_fleet: 'Carte de la flotte', a_dossiers: 'Dossiers à vérifier', a_onboard: 'Inscrire un pilote', d_analytics: 'Statistiques', d_staff: 'Équipe et droits', a_team: 'Équipe et droits', d_security: 'Sécurité' };
let navSig = '';
function navRegroup() {
  for (const [groups, plan] of [[AGENT_GROUPS, NAV_PLAN.agent], [ADMIN_GROUPS, NAV_PLAN.admin]]) {
    const items = groups.flatMap(g => g[1]); const sig = items.map(x => x[0]).sort().join(',');
    if (navSig.includes('|' + sig + '|')) continue;
    const by = Object.fromEntries(items.map(x => [x[0], x])); const used = new Set();
    const out = plan.map(([name, ids]) => [name, ids.filter(id => by[id] && !used.has(id) && used.add(id)).map(id => { const x = by[id].slice(); if (NAV_LABEL[id]) x[2] = NAV_LABEL[id]; return x; })]);
    const rest = items.filter(x => !used.has(x[0]) && !NAV_HIDE.includes(x[0])); out[out.length - 1][1].push(...rest);
    groups.splice(0, groups.length, ...out.filter(g => g[1].length));
    navSig += '|' + groups.flatMap(g => g[1]).map(x => x[0]).sort().join(',') + '|';
  }
}
{ const rcNav = R.control; R.control = function () { navRegroup(); return rcNav.apply(this, arguments); }; }

/* chiffres de l'accueil Admin, tirés du modèle (mêmes règles que Finances) */
function ecoHome() {
  const E = eco(), t = now(), hr = new Date(t).getHours(), frac = Math.min(1, Math.max(0, (hr - 6) / 16));
  const d0 = ecoDay(t), d1 = ecoDay(t - GZP_DAY), d30 = ecoDay(t - 30 * GZP_DAY);
  const m = gzpFinSum(0, 30), mp = gzpFinSum(30, 30);
  const clients = Math.round(d0.pilots * E.rides * 30 / E.perClient), clientsPrev = Math.round(d30.pilots * E.rides * 30 / E.perClient);
  const pct = (a, b) => { if (!b) return '+0 %'; const v = Math.round((a / b - 1) * 1000) / 10; return (v >= 0 ? '+' : '−') + String(Math.abs(v)).replace('.', ',') + ' %'; };
  return { clients, dClients: pct(clients, clientsPrev), pilots: d0.pilots, dPilots: pct(d0.pilots, d30.pilots), volume: m.volume, dVolume: pct(m.volume, mp.volume),
    ridesNow: Math.round(d0.rides * frac), dRides: pct(d0.rides, d1.rides), cancNow: Math.round(d0.rides * frac * .04), zenNow: Math.round(d0.zen * frac), zen30: m.zen };
}

/* =====================================================================
   Automatisation (simulée) : un « robot GOZEN » fait seul les tâches répétitives, selon des règles que
   l'Admin règle et peut couper. Chaque geste est écrit dans le journal d'audit (« Robot GOZEN ») et dans
   le journal de la page Admin › Automatisation. Les cas hors règles restent aux humains.
   ===================================================================== */
const AUTO_DEFAULT = { on: true, dispatch: true, dispatchSec: 90, payout: true, payoutMax: 50000, remind: true, remindMin: 30, lowZen: true, lowZenMin: 20, payroll: true, payDay: 20, digest: true, digestHour: 20 };
const autoCfg = () => Object.assign({}, AUTO_DEFAULT, S.settings.auto || {});
const AUTO_MIN = { dispatch: 3, payout: 2, remind: 2, lowZen: 1, payroll: 30, digest: 20 }; /* minutes de travail humain évitées par geste (estimation) */
function autoLog(kind, text) { (S.autoLog ||= []).unshift({ ts: now(), kind, text }); if (S.autoLog.length > 80) S.autoLog.length = 80; audit('Automatique : ' + text, AUTO_LBL[kind], { name: 'Robot GOZEN', role: 'system' }); }
const AUTO_LBL = { dispatch: 'Attribution des courses', payout: 'Retraits des pilotes', remind: 'Recharges en attente', lowZen: 'Zen bas', payroll: 'Paie des agents', digest: 'Résumé du jour' };
function autoRun() {
  if (!S || !S.settings || !S.missions) return false;
  const c = autoCfg(); if (!c.on) return false; let n = 0; const t = now();
  /* 1. une course sans pilote depuis trop longtemps : le pilote libre le plus proche, qui a assez de Zen */
  if (c.dispatch) {
    const demoP = S.ui.partner.current && byId(S.partners, S.ui.partner.current);
    for (const m of S.missions.filter(x => x.status === 'open' && t - x.createdAt > c.dispatchSec * 1000)) {
      if (demoP && demoP.online && m.clientId === S.ui.client.current) continue; /* votre pilote de démo est en ligne : on lui laisse votre course */
      if (demoP && demoP.online && S.missions.filter(x => x.status === 'open').length <= 3) break; /* on garde toujours quelques courses à proposer au pilote de démo */
      const z = ZONES[m.from]; if (!z) continue;
      const free = S.partners.filter(p => p.status === 'active' && p.online && p.pos && p.id !== S.ui.partner.current && !activeOf(p.id) && zenAvail(p) >= (m.zenCost || 0));
      if (!free.length) break;
      const p = free.reduce((a, b) => Math.hypot(b.pos.x - z.x, b.pos.y - z.y) < Math.hypot(a.pos.x - z.x, a.pos.y - z.y) ? b : a);
      const r = acceptMission(m.id, p.id, true); if (r && r.err) continue;
      m.wait = t + 1200; m.autoAssigned = true; n++;
      autoLog('dispatch', `${m.id} (${zoneName(m.from)} vers ${zoneName(m.to)}) donnée à ${p.name}, le pilote libre le plus proche, après ${Math.round((t - m.createdAt) / 60000) || 1} min d’attente`);
      if (n >= 3) break;
    }
  }
  /* 2. retraits : payés seuls sous le plafond, si le pilote n'a pas de dette ; au-dessus, l'Admin décide */
  if (c.payout) for (const x of (S.payouts || []).filter(y => y.status === 'pending' && t - y.ts > 10000)) {
    const p = byId(S.partners, x.partnerId); if (!p) continue;
    const debt = debtsOf(p.id).some(d => d.status !== 'paid');
    if (x.amount <= c.payoutMax && !debt) { x.status = 'paid'; x.paidAt = t; x.auto = true; notify('partner:' + p.id, 'Retrait payé', `${fcfa(x.net || x.amount)} envoyés sur ${x.method}.`, 'ok', 'sms'); autoLog('payout', `Retrait ${x.id} de ${p.name} payé seul : ${fcfa(x.amount)} sur ${x.method}`); n++; }
    else if (!x.autoHold) { x.autoHold = debt ? 'dette en cours' : 'au-dessus du plafond'; autoLog('payout', `Retrait ${x.id} de ${p.name} (${fcfa(x.amount)}) laissé à l’Admin : ${x.autoHold}`); n++; }
  }
  /* 3. recharges demandées mais pas encaissées : un rappel au pilote et à l'agence */
  if (c.remind) for (const r of (S.rechargeReq || []).filter(y => y.status === 'pending' && !y.reminded && t - y.ts > c.remindMin * 60000)) {
    const p = byId(S.partners, r.partnerId); r.reminded = t;
    if (p) notify('partner:' + p.id, 'Recharge en attente', `Votre recharge ${r.id} attend à l’agence ${agencyName(r.agency)}. Passez la payer pour recevoir vos Zen.`, 'info', 'sms');
    autoLog('remind', `Rappel envoyé pour la recharge ${r.id}${p ? ' de ' + p.name : ''} (agence ${agencyName(r.agency)})`); n++;
  }
  /* 4. un pilote presque à court de Zen : prévenu une fois par jour, avant de rater des courses */
  if (c.lowZen) for (const p of S.partners.filter(y => y.status === 'active' && zenAvail(y) < c.lowZenMin && !(y.lowZenAt && t - y.lowZenAt < GZP_DAY))) {
    p.lowZenAt = t; notify('partner:' + p.id, 'Zen bientôt épuisés', `Il vous reste ${zenAvail(p)} Zen. Rechargez pour continuer à recevoir des courses.`, 'warn', 'sms');
    autoLog('lowZen', `${p.name} prévenu : plus que ${zenAvail(p)} Zen`); n++;
  }
  /* 5. paie des agents : préparée seule le jour de paie ; le versement reste validé par l'Admin (biométrie) */
  if (c.payroll && typeof trState === 'function') {
    const T = trState(); const mo = trMonth(); const d = new Date(t).getDate();
    const list = (S.staff || []).filter(x => x.active && !T.pay[mo + ':' + x.email]);
    if (d >= c.payDay && list.length && !(T.prepared || {})[mo]) { (T.prepared ||= {})[mo] = t; const tot = list.reduce((a, x) => a + (TR_SALARY[x.profile] || 130000), 0);
      autoLog('payroll', `Paie de ${trMonthName()} préparée : ${list.length} agents, ${fcfa(tot)}. Il reste à la valider dans Trésorerie et paie`); n++; }
  }
  /* 6. résumé du jour, chaque soir à l'heure choisie */
  if (c.digest) { const dt = new Date(t); const key = dt.toISOString().slice(0, 10); if (dt.getHours() >= c.digestHour && S.autoDigest !== key) { S.autoDigest = key; autoLog('digest', autoDigestText()); n++; } }
  return n > 0;
}
function autoDigestText() {
  const x = ecoDay(now()); const g = Object.values(x.gains).reduce((a, b) => a + b, 0), l = Object.values(x.loss).reduce((a, b) => a + b, 0);
  const bot = (S.autoLog || []).filter(y => now() - y.ts < GZP_DAY && y.kind !== 'digest').length;
  return `${fmt(x.rides)} courses, ${fcfa(g)} gagnés, ${fcfa(l)} dépensés, ${g - l >= 0 ? 'il reste ' + fcfa(g - l) : 'perte de ' + fcfa(l - g)} ; ${bot} gestes faits par le robot`;
}
setInterval(() => { try { if (autoRun()) commit(); } catch (e) { /* jamais bloquant pour l'interface */ } }, 3000);
Object.assign(A, {
  k_autoTog: d => { if (K().role !== 'admin') { denyAccess('Automatisation'); commit(); return; } if (!(d.k in AUTO_DEFAULT) || typeof AUTO_DEFAULT[d.k] !== 'boolean') return; const c = autoCfg(); c[d.k] = !c[d.k]; S.settings.auto = c; audit(`Automatisation : ${d.k === 'on' ? 'robot' : AUTO_LBL[d.k]} ${c[d.k] ? 'activé' : 'coupé'}`, 'Automatisation'); commit(); toast('control', c[d.k] ? 'Règle activée' : 'Règle coupée', 'ok'); },
  k_autoSave: () => {
    if (K().role !== 'admin') { denyAccess('Automatisation'); commit(); return; }
    const f = K().auto || {}; const c = autoCfg(); const B = { dispatchSec: [30, 900], payoutMax: [5000, 500000], remindMin: [5, 1440], lowZenMin: [5, 200], payDay: [1, 28], digestHour: [0, 23] };
    for (const k in B) if (f[k] != null && f[k] !== '') { const v = Math.round(+f[k]); if (!(v >= B[k][0] && v <= B[k][1])) return toast('control', `Valeur hors limites (${B[k][0]} à ${fmt(B[k][1])}).`, 'bad'); c[k] = v; }
    S.settings.auto = c; K().auto = null; audit('Automatisation : réglages modifiés', 'Automatisation'); commit(); toast('control', 'Réglages enregistrés', 'ok');
  },
  k_autoRun: () => { if (K().role !== 'admin') { denyAccess('Automatisation'); commit(); return; } const did = autoRun(); commit(); toast('control', did ? 'Le robot a traité ce qui attendait.' : 'Rien à traiter pour le moment.', 'info'); },
});
PAGES.d_auto = function () {
  const c = autoCfg(); const L = S.autoLog || []; const today = L.filter(x => now() - x.ts < GZP_DAY);
  const mins = today.reduce((s, x) => s + (AUTO_MIN[x.kind] || 1), 0);
  const sw = (k, on) => `<button class="gzp-sw" data-a="k_autoTog" data-k="${k}" role="switch" aria-checked="${on}"><i aria-hidden="true"></i><span>${on ? 'Activé' : 'Coupé'}</span></button>`;
  const num = (k, unit) => `<label class="gzp-hyp"><input type="number" inputmode="numeric" data-bind="ui.control.auto.${k}" value="${c[k]}" aria-label="${unit}"><small>${unit}</small></label>`;
  const rule = (k, title, what, setting) => `<div class="gzp-rule${c[k] ? '' : ' off'}"><div class="grow"><b>${title}</b><p>${what}</p>${setting ? `<div class="gzp-rule-set">${setting}</div>` : ''}</div>${sw(k, c[k])}</div>`;
  const log = L.slice(0, 25).map(x => `<li><span class="chip off">${AUTO_LBL[x.kind]}</span> ${esc(x.text)} <small class="muted">${new Date(x.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</small></li>`).join('');
  return head('Automatisation', 'Le robot GOZEN fait seul les tâches répétitives. Vous choisissez les règles ; les cas difficiles restent aux équipes.', `<button class="btn light sm" data-a="k_autoRun">${ic('refresh', 'sm')}Lancer maintenant</button>`) +
    kpis([kc('Robot', c.on ? 'En marche' : 'Arrêté', { ico: 'bolt', tone: c.on ? 'ok' : 'bad' }), kc('Gestes faits seuls (24 h)', today.length, { ico: 'check' }), kc('Travail évité (24 h)', mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`, { ico: 'clock', sub: 'estimation' }), kc('Retraits payés seuls', today.filter(x => x.kind === 'payout' && /payé/.test(x.text)).length, { ico: 'send' })]) +
    `<div class="cx-grid g-21"><div class="cx-col">${panel('Règles', `<div class="gzp-rule main"><div class="grow"><b>Robot GOZEN</b><p>Interrupteur général. Coupé, tout redevient manuel.</p></div>${sw('on', c.on)}</div>
      ${rule('dispatch', 'Attribuer les courses en attente', 'Une course sans pilote est donnée au pilote libre le plus proche, qui a assez de Zen.', `Après ${num('dispatchSec', 'secondes d’attente')}`)}
      ${rule('payout', 'Payer les retraits des pilotes', 'Payé seul sur Mobile Money si le montant est sous le plafond et que le pilote n’a pas de dette. Sinon, l’Admin décide.', `Plafond ${num('payoutMax', 'FCFA')}`)}
      ${rule('remind', 'Relancer les recharges non payées', 'Un SMS rappelle au pilote de passer à l’agence payer sa recharge de Zen.', `Après ${num('remindMin', 'minutes')}`)}
      ${rule('lowZen', 'Prévenir quand les Zen sont bas', 'Un SMS par jour au pilote, avant qu’il ne puisse plus accepter de courses.', `Sous ${num('lowZenMin', 'Zen')}`)}
      ${rule('payroll', 'Préparer la paie des agents', 'Le jour de paie, la liste et le total sont prêts. Le versement reste validé par l’Admin, avec la biométrie.', `Le ${num('payDay', 'du mois')}`)}
      ${rule('digest', 'Résumé du jour', 'Chaque soir : courses, argent gagné et dépensé, ce qu’il reste, gestes du robot.', `À ${num('digestHour', 'h')}`)}
      <div class="gzp-rule-foot"><button class="btn primary sm" data-a="k_autoSave">Enregistrer les réglages</button></div>`)}</div>
      <div class="cx-col">${panel('Résumé d’aujourd’hui', `<p class="gzp-digest">${esc(autoDigestText())}.</p><p class="cx-note">Envoyé chaque soir à ${c.digestHour} h · même calcul que Finances.</p>`)}${panel('Ce que le robot a fait', log ? `<ul class="gzp-autolog">${log}</ul>` : '<p class="cx-note">Rien pour l’instant.</p>')}</div></div>
      <p class="cx-note">Chaque geste du robot est aussi écrit dans le journal d’audit, au nom de « Robot GOZEN ». Maquette · données simulées : aucun vrai paiement ni SMS.</p>`;
};
NAV_PLAN.admin[0][1].splice(1, 0, 'd_auto');
(function autoNav() {
  const g = ADMIN_GROUPS[0]; if (!ADMIN_NAV.some(x => x[0] === 'd_auto')) { g[1].push(['d_auto', 'bolt', 'Automatisation']); ADMIN_NAV.push(['d_auto', 'bolt', 'Automatisation']); }
  if (typeof ADM_LEVELS !== 'undefined') for (const lv of Object.values(ADM_LEVELS)) if (lv.pages && lv.pages.includes('d_finance') && !lv.pages.includes('d_auto')) lv.pages.push('d_auto');
})();

/* =====================================================================
   GOZEN Admin et GOZEN Agent sont deux applications séparées : un compte Admin n'ouvre aucune page
   Agence (a_*), un agent n'ouvre aucune page Admin (d_*). Plus de bascule « Agence | Administration ».
   ===================================================================== */
{
  const canAccessBase = canAccess;
  canAccess = function (page) { const k = S.ui.control; if (k.role === 'admin') return String(page).startsWith('d_'); return canAccessBase(page); };
  const rcSep = R.control;
  R.control = function () { const k = K(); if (k.authed && k.role === 'admin' && !String(k.page || '').startsWith('d_')) k.page = 'd_home'; return rcSep.apply(this, arguments); };
}

{
  /* onglets en haut des pages regroupées ; l'entrée du menu reste allumée et le fil d'Ariane garde le bon nom */
  const tabBar = page => { const L = navLeader(page); if (!L) return ''; const tabs = NAV_TABS[L].filter(t => PAGES[t[0]] && canAccess(t[0])); if (tabs.length < 2) return '';
    return `<div class="cx-tabs gzp-navtabs" role="tablist">${tabs.map(([id, l]) => `<button role="tab" data-a="k_page" data-p="${id}" aria-pressed="${id === page}" aria-selected="${id === page}">${l}</button>`).join('')}</div>`; };
  for (const L of Object.keys(NAV_TABS)) for (const [id] of NAV_TABS[L]) { const base = PAGES[id]; if (typeof base !== 'function' || base.gzpTabs) continue; const f = function () { return tabBar(id) + base.apply(this, arguments); }; f.gzpTabs = true; PAGES[id] = f; }
  const rcTabs = R.control;
  R.control = function () {
    let h = rcTabs.apply(this, arguments); const k = K(); const page = k.page; const L = navLeader(page);
    if (L && L !== page) {
      h = h.replace(`data-p="${L}"  title=`, `data-p="${L}" aria-current="page" title=`);
      const t = NAV_TABS[L].find(x => x[0] === page); if (t) h = h.replace(/(<div class="cx-crumb">[\s\S]*?<b>)[^<]*(<\/b>)/, `$1${t[1]}$2`);
    }
    if (k.role !== 'admin' && canAccess('a_team')) h = h.replace(/<button class="cx-navi[^"]*" data-a="k_page" data-p="a_rights"[\s\S]*?<\/button>/, ''); /* « Mes droits » est un onglet de « Équipe et droits » */
    return h;
  };
}

/* Pilote : autour de lui, les autres pilotes en ligne (gris) et les clients (point vert), positions simulées */
function pAround(p) { return S.partners.filter(x => x.id !== p.id && x.online && x.status === 'active' && x.pos).slice(0, 14).map(x => ({ id: x.id, x: x.pos.x, y: x.pos.y, color: '#8A919C', label: x.name })); }
function pClients(p) { return S.clients.slice(0, 12).map((c, i) => { const z = ZONES[c.zone] || ZONES.aci; const h = gzpHashStr(c.id); return { id: c.id, x: z.x + (h % 30) - 15, y: z.y + ((h >> 4) % 24) - 12, label: 'Client GOZEN' }; }); }

/* ===== « Où allez-vous ? » : écrire, dire le lieu ou le choisir sur la carte =====
   Le départ par défaut est « Ma position actuelle ». Les mots changent selon la mission :
   une course (Départ / Arrivée) ou un colis (Récupérer à / Livrer à). Dictée simulée. */
const pickPerson = d => !!(d && SERVICES[d.service] && SERVICES[d.service].person);
const pickLbl = d => pickPerson(d)
  ? { a: 'Départ', b: 'Arrivée', t2: 'D’où partez-vous ?', t3: 'Où allez-vous ?', empty: 'Où allez-vous ?' }
  : { a: 'Récupérer à', b: 'Livrer à', t2: 'Où récupérer le colis ?', t3: 'Où livrer le colis ?', empty: 'Où livrer ?' };
const pickServed = d => Object.keys(ZONES).filter(k => S.settings.served[k] && !(d.step === 3 && k === d.from));
/* cadrage : le départ, le lieu choisi et les quartiers les plus proches, pour voir plusieurs choix */
const pickNear = (ref, sel) => [ref, sel, ...Object.keys(ZONES).filter(k => S.settings.served[k] && k !== ref).sort((a, b) => routeKm(ref, a) - routeKm(ref, b)).slice(0, 4)].filter(Boolean).map(k => ZONES[k]);
const pickMe = () => ({ x: ZONES.aci.x + 6, y: ZONES.aci.y + 4, label: 'Vous êtes ici (position simulée)' });
function pickMapView(d) {
  const st = d.step; const key = st === 2 ? 'from' : 'to'; const ref = st === 2 ? 'aci' : d.from;
  const sel = ZONES[C().mapSel] && pickServed(d).includes(C().mapSel) ? C().mapSel : '';
  const near = pickServed(d).filter(k => k !== ref).sort((a, b) => routeKm(ref, a) - routeKm(ref, b)).slice(0, 5);
  const map = mapSVG({ key: 'pick', theme: cTheme(), me: pickMe(), labels: false, aspect: 390 / 360, pxWidth: 390, noZoomUI: true,
    places: pickServed(d).map(k => ({ id: k, x: ZONES[k].x, y: ZONES[k].y, label: ZONES[k].name, action: 'c_mapSel', sel: k === sel, dot: k !== sel && !near.includes(k) })),
    focus: pickNear(ref, sel) });
  const card = sel
    ? `<div class="gzp-mapcard-row"><span class="gzp-mapcard-ic" aria-hidden="true">${ic('pin')}</span><span class="grow"><small>Lieu choisi</small><b>${esc(zoneName(sel))}</b><small class="num">${sel === ref ? 'Ici' : km(routeKm(ref, sel)) + (ref === 'aci' ? ' de vous' : ' depuis le départ')}</small></span>
        <button class="v4-ib" data-a="c_say" data-v="${esc(zoneName(sel))}" aria-label="Écouter le nom du lieu">${ic('speaker', 'sm')}</button></div>
       <button class="btn gz-btn v4-cta block gzp-mapok" data-a="c_pick" data-k="${key}" data-v="${sel}">${ic('check', 'sm')} Valider ce lieu</button>`
    : `<p class="gzp-mapcard-hint">${ic('pin', 'sm')}<span>Touchez un quartier sur la carte</span></p>`;
  return `<div class="gzp-pickmap mapbox">${map}</div><div class="gzp-mapcard" aria-live="polite">${card}</div>`;
}
const v4PickBase = v4Pick;
v4Pick = function (d) {
  const L = pickLbl(d); const st = d.step; const onMap = !!C().pickMap;
  let h = v4PickBase(d)
    .replace(`<h1>${STEP_TITLE[st]}</h1>`, `<h1>${st === 2 ? L.t2 : L.t3}</h1>`)
    .replace('<small>Départ</small>', `<small>${L.a}</small>`)
    .replace('<small>Arrivée</small>', `<small>${L.b}</small>`)
    .replace('<b>Où allez-vous ?</b>', `<b>${L.empty}</b>`)
    .split('<b>Ma position</b>').join('<b>Ma position actuelle</b>')
    .replace('placeholder="Rechercher un point de départ"', `placeholder="${pickPerson(d) ? 'Rechercher un point de départ' : 'Rechercher un quartier'}"`)
    .replace(/<button class="v4-ib" data-a="c_mic"[^>]*>[\s\S]*?<\/button>/, '');
  const ways = `<div class="gzp-ways" role="group" aria-label="Choisir le lieu autrement">
    <button class="gzp-way" data-a="c_mic"><span class="gzp-way-ic" aria-hidden="true">${ic('mic')}</span><b>Dire le lieu</b></button>
    ${onMap ? `<button class="gzp-way on" data-a="c_mapClose"><span class="gzp-way-ic" aria-hidden="true">${ic('list')}</span><b>Voir la liste</b></button>`
      : `<button class="gzp-way" data-a="c_mapOpen"><span class="gzp-way-ic" aria-hidden="true">${ic('map')}</span><b>Sur la carte</b></button>`}</div>`;
  h = h.replace('<div class="v4-places">', ways + '<div class="v4-places">');
  if (onMap) h = h.replace(/<div class="v4-places">[\s\S]*?<\/div>/, pickMapView(d));
  return h;
};
const cSheetPick = cSheet;
cSheet = function (t) {
  if (t.type === 'micok' && ZONES[t.v]) return sheetWrap(`<div class="gzp-heard" aria-hidden="true">${ic('mic', 'lg')}</div>
    <p class="gz-sub c">J’ai compris</p><h2 class="gz-h2 c gzp-heard-name">${esc(zoneName(t.v))}</h2><p class="gz-sub c">C’est bien ça ?</p>
    <button class="btn gz-btn v4-cta block" data-a="c_micOk">${ic('check', 'sm')} Oui, c’est ça</button>
    <div class="gzp-heard-2"><button class="gzp-way gzp-way-c" data-a="c_mic">${ic('refresh', 'sm')} Redire</button><button class="gzp-way gzp-way-c" data-a="c_micWrite">${ic('pen', 'sm')} Écrire</button></div>
    <p class="gz-fine c">Maquette : la dictée est simulée, aucun micro n’est utilisé.</p>`, 'c_closeSheet');
  return cSheetPick(t);
};
const pickBase = A.c_pick; const backPick = A.c_back;
Object.assign(A, {
  c_mic: () => {
    const dr0 = C().draft;
    if (C().screen !== 'order' || !dr0 || (dr0.step !== 2 && dr0.step !== 3)) { A.c_start({ svc: 'moto' }); C().draft.step = 3; }
    C().sheet = { type: 'mic' }; commit();
    setTimeout(() => {
      if (C().sheet?.type !== 'mic') return; const dr = C().draft; if (!dr) return;
      const opts = pickServed(dr).filter(k => k !== 'aci'); const v = opts[Math.floor(Math.random() * opts.length)] || 'centre';
      C().sheet = { type: 'micok', v, k: dr.step === 2 ? 'from' : 'to' }; commit();
      if (gzVoiceOn()) gzSay(`J’ai compris : ${zoneName(v)}. C’est bien ça ?`);
    }, 1600);
  },
  c_micOk: () => { const sh = C().sheet; C().sheet = null; if (!sh || sh.type !== 'micok') return commit(); A.c_pick({ k: sh.k, v: sh.v }); if (gzVoiceOn()) gzSay(zoneName(sh.v) + '. C’est noté.'); },
  c_micWrite: () => { C().sheet = null; C().pickMap = false; commit(); setTimeout(() => document.querySelector('.v4-pick .v4-input')?.focus(), 60); },
  c_mapOpen: () => { C().pickMap = true; C().mapSel = ''; commit(); },
  c_mapClose: () => { C().pickMap = false; C().mapSel = ''; commit(); },
  c_mapSel: d => { if (!ZONES[d.id]) return; C().mapSel = d.id; commit(); if (gzVoiceOn()) gzSay(zoneName(d.id)); },
  c_pick: d => { C().pickMap = false; C().mapSel = ''; pickBase(d); },
  c_back: d => { if (C().pickMap) { C().pickMap = false; C().mapSel = ''; return commit(); } backPick(d); },
});

/* =====================================================================
   Bloc 6 : Agent et Admin rangés comme une vraie console d'exploitation (façon Heetch, MOUV).
   - 6 rubriques seulement dans le menu, toujours au même endroit ; chaque rubrique a ses onglets en haut.
   - L'accueil commence par « À faire maintenant » : chaque tâche a un chiffre et un bouton qui y mène.
   - Plus de bandeau qui répète le fil d'Ariane. Mêmes pages, mêmes droits qu'avant.
   ===================================================================== */
const SECTIONS = {
  agent: [
    ['Accueil', 'grid', [['a_home', 'Vue du jour'], ['a_flow', 'Mon guichet'], ['a_desk', 'Clients au guichet']]],
    ['Carte', 'map', [['a_map', 'Carte en direct'], ['a_ops', 'Courses en cours'], ['a_motos', 'Motos et locations']]],
    ['Pilotes', 'users', [['a_dossiers', 'Dossiers à vérifier'], ['a_onboard', 'Inscrire un pilote'], ['a_fiche', 'Chercher un client ou pilote']]],
    ['Problèmes', 'help', [['a_disputes', 'Litiges'], ['a_tickets', 'Réclamations'], ['a_guide', 'Que faire si…']]],
    ['Caisse', 'cash', [['a_zen', 'Vendre des Zen'], ['a_cash', 'Caisse du jour']]],
    ['Mon compte', 'user', [['a_wallet', 'Mon profil'], ['a_team', 'Mon équipe'], ['a_rights', 'Mes droits']]],
  ],
  admin: [
    ['Accueil', 'grid', [['d_home', 'Vue du jour'], ['d_approvals', 'À valider'], ['d_analytics', 'Statistiques']]],
    ['Opérations', 'map', [['d_fleet', 'Carte de la flotte'], ['d_missions', 'Courses'], ['d_board', 'Classement des pilotes']]],
    ['Personnes', 'users', [['d_users', 'Clients et pilotes'], ['d_fiche', 'Chercher une personne'], ['d_agencies', 'Agences']]],
    ['Argent', 'cash', [['d_finance', 'Résultats'], ['d_treasury', 'Trésorerie et paie'], ['d_pricing', 'Tarifs'], ['d_ads', 'Publicités']]],
    ['Problèmes', 'help', [['d_disputes', 'Litiges'], ['d_tickets', 'Réclamations'], ['d_agents', 'Problèmes des agents'], ['d_guide', 'Que faire si…']]],
    ['Réglages', 'gear', [['d_auto', 'Robot'], ['d_staff', 'Équipe'], ['d_rights', 'Droits'], ['d_roles', 'Rôles'], ['d_security', 'Sécurité'], ['d_audit', 'Journal'], ['d_shield', 'Bouclier'], ['d_fest', 'Fêtes'], ['d_load', 'Test de charge']]],
  ],
};
const SEC_HIDE = ['d_notifs']; /* la cloche en haut suffit */
/* toute page oubliée tombe dans Réglages : rien ne disparaît */
(function secComplete() {
  for (const sp of ['agent', 'admin']) {
    const known = new Set(SECTIONS[sp].flatMap(s => s[2].map(t => t[0])));
    const pre = sp === 'admin' ? 'd_' : 'a_'; const nav = sp === 'admin' ? ADMIN_NAV : AGENT_NAV;
    for (const id of Object.keys(PAGES)) if (id.startsWith(pre) && !known.has(id) && !SEC_HIDE.includes(id)) { const n = nav.find(x => x[0] === id); SECTIONS[sp][SECTIONS[sp].length - 1][2].push([id, n ? n[2] : id]); }
  }
})();
const secSpace = page => String(page).startsWith('d_') ? 'admin' : 'agent';
/* rubriques vues par le compte connecté : une rubrique qui ne contient que des pages communes
   (recherche, « Que faire si… ») est rangée dans l'Accueil, pour ne pas montrer une rubrique presque vide */
const SEC_COMMON = ['a_fiche', 'a_guide'];
/* point d'accroche : gzMenuFor() (js/gz-posts.js) rend le menu propre au poste connecté, au même format que SECTIONS */
const secList = sp => {
  const own = sp === 'agent' && typeof gzMenuFor === 'function' ? gzMenuFor() : null;
  const all = own && own.length ? own : SECTIONS[sp]; if (sp !== 'agent') return all;
  const ok = id => PAGES[id] && canAccess(id);
  const thin = all.filter((s, i) => i > 0 && s[2].some(t => ok(t[0])) && s[2].filter(t => ok(t[0])).every(t => SEC_COMMON.includes(t[0])));
  if (!thin.length) return all;
  const home = [all[0][0], all[0][1], all[0][2].concat(thin.flatMap(s => s[2].filter(t => ok(t[0]))))];
  return [home, ...all.slice(1).filter(s => !thin.includes(s))];
};
const secOf = page => secList(secSpace(page)).find(s => s[2].some(t => t[0] === page));
const secTabs = s => s[2].filter(([id]) => PAGES[id] && canAccess(id));
/* files d'attente : même calcul que les pastilles du menu */
function secCounts() {
  const k = K(); const sc = a => inScope(a);
  return {
    a_dossiers: S.partners.filter(p => p.status === 'pending' && sc(p.agency)).length,
    a_zen: S.rechargeReq.filter(r => r.status === 'pending' && sc(r.agency)).length,
    a_tickets: S.tickets.filter(t => t.status !== 'closed' && ticketInScope(t)).length,
    a_desk: S.visits.filter(v => ['waiting', 'escalated'].includes(v.status) && sc(v.agency)).length,
    a_disputes: S.disputes.filter(d => ['open', 'review'].includes(d.status) && sc(d.agency)).length,
    d_security: k.role === 'admin' ? S.sec.alerts.length : 0,
    d_approvals: (S.approvals || []).filter(a => a.status === 'pending').length,
    d_agents: (S.staff || []).filter(x => x.locked).length,
    d_disputes: k.role === 'admin' ? S.disputes.filter(d => ['open', 'review', 'escalated'].includes(d.status)).length : 0,
    d_tickets: k.role === 'admin' ? S.tickets.filter(t => t.status === 'open').length : 0,
    d_ads: k.role === 'admin' ? adsState().filter(a => a.status === 'pending').length : 0,
  };
}
kSpaceBar = function () { return ''; }; /* le fil d'Ariane dit déjà où l'on est */
navRegroup = function () {}; /* remplacé par les rubriques */
for (const key of Object.keys(NAV_TABS)) delete NAV_TABS[key]; /* anciens onglets : remplacés par ceux des rubriques */
{
  /* onglets de la rubrique en haut de chaque page */
  const secTabBar = page => {
    const s = secOf(page); if (!s) return ''; const tabs = secTabs(s); if (tabs.length < 2) return ''; const n = secCounts();
    return `<nav class="cx-tabs gzp-navtabs gzp-sectabs" aria-label="${s[0]}">${tabs.map(([id, l]) => `<button data-a="k_page" data-p="${id}" aria-current="${id === page ? 'page' : 'false'}">${l}${n[id] ? `<span class="cnt num">${n[id]}</span>` : ''}</button>`).join('')}</nav>`;
  };
  for (const id of Object.keys(PAGES)) { const base = PAGES[id]; if (typeof base !== 'function' || base.gzpSec) continue; const f = function () { return secTabBar(id) + base.apply(this, arguments); }; f.gzpSec = true; PAGES[id] = f; }
  const rcSec = R.control;
  R.control = function () {
    const k = K(); if (!k.authed) return rcSec.apply(this, arguments);
    const page = k.page; const sp = k.role === 'admin' && !k.asAgency ? 'admin' : 'agent'; const n = secCounts(); /* k.asAgency : l'Admin agit dans une agence (js/gz-staffctl.js) */
    const entries = secList(sp).map(s => { const t = secTabs(s); return t.length ? [t[0][0], s[1], s[0]] : null; }).filter(Boolean);
    const groups = sp === 'admin' ? ADMIN_GROUPS : AGENT_GROUPS; groups.splice(0, groups.length, ['', entries]);
    let h = rcSec.apply(this, arguments);
    const cur = canAccess(page) && secSpace(page) === sp ? secOf(page) : null;
    for (const s of secList(sp)) {
      const t = secTabs(s); if (!t.length) continue; const lead = t[0][0];
      const sum = t.reduce((a, [id]) => a + (n[id] || 0), 0);
      h = h.replace(new RegExp(`(<button class="cx-navi[^"]*" data-a="k_page" data-p="${lead}" )[^>]*?(title="[^"]*">[\\s\\S]*?<span class="t">[^<]*</span>)(?:<span class="cnt num">\\d+</span>)?`),
        (m, a, b) => `${a}${cur === s ? 'aria-current="page" ' : ''}${b}${sum ? `<span class="cnt num">${sum}</span>` : ''}`);
    }
    if (cur) {
      /* bandeau « Actions principales » : pas de bouton qui répète un onglet de la même rubrique */
      const ids = new Set(cur[2].map(x => x[0]));
      h = h.replace(/<div class="adm-act-b">([\s\S]*?)<\/div><\/div>/, (m, inner) => `<div class="adm-act-b">${inner.replace(/<button class="btn[^"]*" data-a="k_page" data-p="([a-z_]+)"[^>]*>[\s\S]*?<\/button>/g, () => '')}</div></div>`);
      const tab = cur[2].find(x => x[0] === page); h = h.replace(/<div class="cx-crumb">[\s\S]*?<\/b><\/div>/, `<div class="cx-crumb"><span>${cur[0]}</span>${ic('chev', 'sm')}<b>${tab ? tab[1] : cur[0]}</b></div>`); }
    /* Bloc 11 : menu dépliable — chaque rubrique s'ouvre sur ses sous-pages (chevron), la rubrique en cours est ouverte */
    if (!k.navMini) {
      const fold = k.navFold || {}; const t = document.createElement('template'); t.innerHTML = h;
      for (const s of secList(sp)) {
        const tabs = secTabs(s); if (tabs.length < 2) continue;
        const btn = t.content.querySelector(`.cx-nav .cx-navi[data-p="${tabs[0][0]}"]`); if (!btn) continue;
        const open = fold[s[0]] !== undefined ? fold[s[0]] : cur === s;
        const wrap = document.createElement('div'); wrap.className = 'gzn-sec' + (open ? ' is-open' : '');
        btn.replaceWith(wrap); wrap.appendChild(btn);
        wrap.insertAdjacentHTML('beforeend', `<button class="gzn-fold" data-a="k_navFold" data-v="${esc(s[0])}" aria-expanded="${open}" aria-label="${open ? 'Replier' : 'Déplier'} ${esc(s[0])}">${ic('chev', 'sm')}</button>` +
          (open ? `<div class="gzn-sub" role="group" aria-label="${esc(s[0])}">${tabs.map(([id, l]) => `<button class="gzn-subi" data-a="k_page" data-p="${id}"${id === page ? ' aria-current="page"' : ''}><span>${esc(l)}</span>${n[id] ? `<span class="cnt num">${n[id]}</span>` : ''}</button>`).join('')}</div>` : ''));
      }
      h = t.innerHTML;
    }
    /* Bloc 10 : les liens vers une autre page doublent le menu ; un bandeau sans action réelle disparaît */
    h = h.replace(/<div class="adm-act-b">([\s\S]*?)<\/div><\/div>/, (m, inner) => `<div class="adm-act-b">${inner.replace(/<button class="btn[^"]*" data-a="k_page" data-p="[a-z_]+"[^>]*>[\s\S]*?<\/button>/g, '')}</div></div>`)
      .replace(/<div class="adm-act" role="region" aria-label="Actions principales">(?:(?!<div class="adm-act")[\s\S])*?<div class="adm-act-b">\s*<\/div><\/div>/, '');
    return h;
  };
}
/* Agent › Accueil : « À faire maintenant » en premier (même présentation que l'Admin), chiffres ensuite, bilan 30 jours en bas */
function agTodo() {
  const n = secCounts(); const k = K();
  const shiftOpen = !!(k.shift && k.shift.counted != null);
  const L = [
    { ic: 'users', n: n.a_desk, l: 'Clients au guichet', s: n.a_desk ? 'Ils attendent : recevez le premier' : 'Personne n’attend', b: 'Recevoir', p: 'a_desk', tone: 'bad' },
    { ic: 'idcard', n: n.a_dossiers, l: 'Dossiers pilotes à vérifier', s: n.a_dossiers ? 'Pièces et photos à contrôler' : 'Tous vérifiés', b: 'Vérifier', p: 'a_dossiers', tone: 'warn' },
    { ic: 'bolt', n: n.a_zen, l: 'Recharges de Zen à encaisser', s: n.a_zen ? 'Le pilote paie au guichet' : 'Toutes encaissées', b: 'Encaisser', p: 'a_zen', tone: 'info' },
    { ic: 'scale', n: n.a_disputes, l: 'Litiges à traiter', s: n.a_disputes ? 'Écouter les deux côtés, puis décider' : 'Aucun litige', b: 'Traiter', p: 'a_disputes', tone: 'warn' },
    { ic: 'help', n: n.a_tickets, l: 'Réclamations', s: n.a_tickets ? 'Répondre au client ou au pilote' : 'Aucune réclamation', b: 'Répondre', p: 'a_tickets', tone: 'warn' },
    { ic: 'cash', n: shiftOpen ? 0 : 1, show: shiftOpen ? '✓' : '!', l: 'Caisse du jour', s: shiftOpen ? 'Caisse ouverte et comptée' : 'Comptez la caisse avant d’encaisser', b: shiftOpen ? 'Voir' : 'Ouvrir', p: 'a_cash', tone: 'champ' },
  ].filter(x => canAccess(x.p));
  const tot = L.filter(x => x.n).length;
  return `<section class="adm-todo gzp-agtodo" aria-labelledby="ag-todo-h"><div class="adm-todo-h"><h2 id="ag-todo-h">À faire maintenant</h2><span class="adm-todo-n">${tot ? `${tot} sujet${tot > 1 ? 's' : ''} en attente` : 'Tout est à jour'}</span></div>
    <div class="adm-todo-g">${L.map(x => `<article class="adm-td${x.n ? ' is-on t-' + x.tone : ''}"><div class="adm-td-top"><span class="adm-td-ic" aria-hidden="true">${ic(x.ic, 'sm')}</span><b class="num">${x.show ?? x.n}</b></div><span class="adm-td-l">${x.l}</span><span class="adm-td-s">${esc(x.s)}</span><button class="btn ${x.n ? 'primary' : 'light'} sm" data-a="k_page" data-p="${x.p}">${x.b}${ic('chev', 'sm')}</button></article>`).join('')}</div></section>`;
}
{
  const aHomeSec = PAGES.a_home;
  PAGES.a_home = function () {
    let h = aHomeSec.apply(this, arguments); if (!canAccess('a_home')) return h;
    const agId = K().role === 'admin' ? 'AG-ACI' : K().agency; const pan = ecoAgencyPanel(agId);
    if (h.includes(pan)) h = h.replace(pan, '') + pan;
    /* les files d'attente sont déjà dans « À faire » : on ne garde que les chiffres d'activité */
    const t = document.createElement('template'); t.innerHTML = h; const c = t.content;
    const row = c.querySelector('.cx-kpis');
    if (row) {
      row.querySelectorAll(':scope > .cx-kpi').forEach(x => { if (/Dossiers à vérifier|Litiges ouverts/.test(x.querySelector('.cx-kpi-l')?.textContent || '')) x.remove(); });
      row.style.setProperty('--n', row.children.length);
      row.insertAdjacentHTML('beforebegin', agTodo());
    } else c.prepend(document.createRange().createContextualFragment(agTodo()));
    c.querySelectorAll('button.btn[data-p="a_flow"]').forEach(x => x.remove()); /* « Mon guichet » est déjà un onglet */
    return t.innerHTML;
  };
  PAGES.a_home.gzpSec = true;
}

/* Bloc 11 : plier / déplier une rubrique du menu latéral (état d'affichage seulement) */
Object.assign(A, { k_navFold: d => { const k = K(); const sp = k.role === 'admin' && !k.asAgency ? 'admin' : 'agent'; const s = secList(sp).find(x => x[0] === d.v); if (!s) return;
  const cur = secOf(k.page); const f = k.navFold = k.navFold || {}; const open = f[s[0]] !== undefined ? f[s[0]] : cur === s; f[s[0]] = !open; commit(); } });
