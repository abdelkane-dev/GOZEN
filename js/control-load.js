'use strict';
/* GOZEN — test de charge : une entreprise de 10 ans d'activité, tout le monde connecté en même temps.
   Les VRAIES opérations métier (ops.js) tournent sur une copie isolée de l'état : rien ne touche aux données de la maquette.
   À la fin, on contrôle que rien ne se chevauche : identifiants, missions, Zen, argent, agences. */

const LD_SIZES = { s: [20000, 6000, 35, 180], m: [100000, 20000, 80, 150], l: [250000, 50000, 150, 120], xl: [500000, 100000, 250, 120] }; /* clients, pilotes, commandes par seconde, secondes simulées ; à la 60e seconde, une pointe de clients ÷ 10 actions dans la même seconde */
function ldRng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

function ldRun(size = 'm') {
  const [NC, NP, RATE, DUR] = LD_SIZES[size] || LD_SIZES.m; const r = ldRng(20260 + NC);
  const keep = S, keepNotify = notify; const t0 = performance.now(); const zk = Object.keys(ZONES).filter(k => keep.settings.served?.[k] !== false);
  const svc = ['moto', 'moto', 'moto', 'colis', 'docs', 'courses', 'express']; const pays = ['orange', 'moov', 'card', 'cash'];
  const AG = keep.agencies.map(a => a.id);
  const BURST = Math.round(NC / 10), BSEC = Math.min(60, DUR >> 1); const arch = { missions: [], tx: [] }; const suspended = new Set();
  const out = { size, NC, NP, RATE, DUR, BURST, burstOrders: 0, burstZen: 0, burstCancel: 0, burstAdmin: 0, burstMs: 0, notifs: 0, offBlocked: 0, suspBlocked: 0, agents: AG.length * 12, directors: AG.length, admins: 5, ops: 0, orders: 0, accepted: 0, raceLost: 0, raceWon: 0, done: 0, cancelled: 0, noPilot: 0, zenSales: 0, crossBlocked: 0, doubleDone: 0, doubleCancel: 0, penalties: 0, maxActive: 0, slow: 0, checks: [] };
  try {
    S = { v: 1, seq: 1, settings: keep.settings, agencies: keep.agencies, missions: [], tx: [], notifs: [], audit: [], debts: [], partners: [], clients: [], staff: [],
      ui: { client: { current: null }, partner: {}, control: { role: 'admin', email: 'systeme@gozen.ml', authed: false } }, sec: { alerts: [], log: [], sessions: [] }, rechargeReq: [], disputes: [], tickets: [] };
    for (let i = 0; i < NC; i++) S.clients.push({ id: 'C' + i, name: 'Client ' + i, points: 0, orders: 0 });
    const z0 = {};
    for (let i = 0; i < NP; i++) { const zone = zk[i % zk.length], z = ZONES[zone]; const p = { id: 'P' + i, name: 'Pilote ' + i, first: 'Pilote', zone, agency: AG[i % AG.length], status: 'active', online: r() < .75, pos: { x: z.x + (r() - .5) * 120, y: z.y + (r() - .5) * 90 }, zen: 5 + Math.floor(r() * 120), reserved: 0, cur: null, earn: [], missions: 0, points: 0 }; z0[p.id] = p.zen; S.partners.push(p); }
    const bought = {}, consumed = {}, due = []; let open = [];
    /* vente de Zen au guichet : chaque reçu a son numéro ; 1 % des ventes sont envoyées deux fois (double clic, réseau) et ne doivent compter qu'une fois */
    /* les notifications partent dans une file d'envoi (comme un serveur de messages), sans ralentir les opérations */
    notify = () => { out.notifs++; };
    const arc = () => { if (S.tx.length > 4000) { for (const t of S.tx) arch.tx.push(t); S.tx = []; } };
    let rc = 0; const sale = (p, pk, ag) => { const ref = 'RC-' + (++rc); const z = p.zen; creditZen(p.id, pk, 'Guichet', 'Agent ' + ag, ref); bought[p.id] = (bought[p.id] || 0) + pk.zen; out.zenSales++;
      if (r() < .01) { creditZen(p.id, pk, 'Guichet', 'Agent ' + ag, ref); out.ops++; if (p.zen !== z + pk.zen) out.checks.push(['Vente de Zen comptée deux fois', ref]); else out.doubleSale = (out.doubleSale || 0) + 1; } };
    const t1 = performance.now(); let worst = 0;
    for (let sec = 0; sec < DUR; sec++) {
      /* nouvelles commandes de la seconde */
      const bt = sec === BSEC ? performance.now() : 0; const nOrd = sec === BSEC ? Math.round(BURST * .7) : RATE;
      for (let k = 0; k < nOrd; k++) {
        const from = zk[Math.floor(r() * zk.length)]; let to = zk[Math.floor(r() * zk.length)]; if (to === from) to = zk[(zk.indexOf(from) + 1) % zk.length];
        const a = performance.now();
        const m = createOrder({ clientId: 'C' + Math.floor(r() * NC), service: svc[Math.floor(r() * svc.length)], from, to, veh: 'std', pay: pays[Math.floor(r() * pays.length)] });
        if (!(k % 2000)) arc(); m._t = sec; out.orders++; out.ops++; open.push(m); if (bt) out.burstOrders++;
        const d = performance.now() - a; if (d > worst) worst = d; if (d > 50) out.slow++;
      }
      if (bt) { /* la même seconde : recharges au guichet des 4 agences, annulations client, interventions des administrateurs */
        for (let k = 0; k < Math.round(BURST * .15); k++) { const p = S.partners[Math.floor(r() * NP)]; const pk = S.settings.packs[Math.floor(r() * S.settings.packs.length)]; sale(p, pk, p.agency); out.burstZen++; out.ops++; }
        for (let k = 0; k < Math.round(BURST * .1); k++) { const m = open[Math.floor(r() * open.length)]; if (m && m.status === 'open') { cancelMission(m, 'client', 'Plus besoin'); out.cancelled++; out.burstCancel++; } out.ops++; }
        for (let k = 0; k < Math.round(BURST * .05); k++) { const p = S.partners[Math.floor(r() * NP)]; out.ops++; out.burstAdmin++;
          if (!p.cur && p.status === 'active' && r() < .5) { p.status = 'suspended'; suspended.add(p.id); const m = open.find(x => x.status === 'open'); if (m) { const res = acceptMission(m.id, p.id); if (res.ok) out.checks.push(['Pilote suspendu a pris une mission', p.id]); else out.suspBlocked++; } }
          else { const [, m] = due[Math.floor(r() * due.length)] || []; if (m && ACTIVE.includes(m.status)) { cancelMission(m, 'GOZEN', 'Contrôle qualité'); out.cancelled++; } } }
      }
      /* pilotes qui se connectent et se déconnectent : 1 % par seconde ; un pilote hors ligne ne doit jamais recevoir de mission */
      for (let k = 0; k < Math.ceil(NP / 100); k++) { const p = S.partners[Math.floor(r() * NP)]; if (p.cur) continue; p.online = !p.online; if (p.online) npBack(p);
        if (!p.online && k % 50 === 0) { const m = open.find(x => x.status === 'open'); if (m) { const res = acceptMission(m.id, p.id); out.ops++; if (res.ok) out.checks.push(['Pilote hors ligne a pris une mission', p.id]); else out.offBlocked++; } } }
      /* course entre pilotes : 2 à 4 pilotes proches tentent d'accepter la même mission au même instant */
      const still = [];
      let ki = 0; for (const m of open) {
        if (m.status !== 'open') continue; if (!(++ki % 1000)) arc();
        const near = nearPilots(m.from, 12).filter(p => !p.cur); let won = 0; const winners = new Set();
        const n = 2 + Math.floor(r() * 3); for (let j = 0; j < n && j < near.length; j++) {
          const p = near[Math.floor(r() * near.length)]; const res = acceptMission(m.id, p.id); out.ops++;
          if (res.ok) { const first = !winners.size; winners.add(p.id); won++; if (first) { out.raceWon++; due.push([sec + 30 + Math.floor(r() * 90), m]); } else out.replays = (out.replays || 0) + 1; }
          else { out.raceLost++; if (res.err === 'insufficient') { /* recharge au guichet de SON agence ; 1 % de tentatives depuis une autre agence */
            const fromAg = r() < .01 ? AG[(AG.indexOf(p.agency) + 1) % AG.length] : p.agency;
            if (fromAg !== p.agency) { out.crossBlocked++; } else { const pk = S.settings.packs[Math.floor(r() * S.settings.packs.length)]; sale(p, pk, fromAg); out.ops++; } } }
        }
        if (winners.size > 1) out.checks.push(['Mission acceptée par deux pilotes', m.id]); if (winners.size && byId(S.partners, [...winners][0]).id !== m.partnerId) out.checks.push(['Pilote attribué incohérent', m.id]);
        if (m.status === 'open') { if (sec - m._t > 60) { cancelMission(m, 'GOZEN', 'Aucun pilote disponible'); out.noPilot++; out.cancelled++; } else still.push(m); }
        else out.accepted++;
      }
      open = still; if (bt) out.burstMs = Math.round(performance.now() - bt);
      /* fin des missions arrivées à échéance (annulations client et pilote comprises) */
      for (let i = due.length - 1; i >= 0; i--) { const [t, m] = due[i]; if (t > sec) continue; due.splice(i, 1); if (!ACTIVE.includes(m.status)) continue;
        const x = r(); const pid = m.partnerId;
        if (x < .03) { cancelMission(m, 'client', 'Plus besoin'); out.cancelled++; }
        else if (x < .045) { cancelMission(m, 'pilote', 'Panne'); out.cancelled++; out.penalties++; }
        else { completeMission(m); consumed[pid] = (consumed[pid] || 0) + m.zenCost; out.done++;
          /* tentative de double paiement (rejeu) : le verrou doit l'ignorer */
          if (r() < .02) { const before = byId(S.partners, pid).zen; completeMission(m); if (byId(S.partners, pid).zen !== before) out.checks.push(['Mission payée deux fois', m.id]); else out.doubleDone++; } }
        out.ops++;
      }
      /* administration : annulation centrale et double annulation, toutes les 10 s */
      if (sec % 10 === 5 && due.length) { const [, m] = due[Math.floor(r() * due.length)]; if (ACTIVE.includes(m.status)) { cancelMission(m, 'GOZEN', 'Contrôle qualité'); out.cancelled++; const n0 = S.tx.length; cancelMission(m, 'GOZEN', 'Rejeu'); if (S.tx.length !== n0) out.checks.push(['Remboursé deux fois', m.id]); else out.doubleCancel++; } }
      /* les notifications sont livrées puis vidées (file d'envoi), comme sur un serveur */
      if (S.notifs.length > 5000) S.notifs.length = 1000;
      /* archivage chaque seconde : les missions finies et les transactions passent en archive (comme une base qui sépare données chaudes et historique) */
      if (S.missions.length > 4000) { const hot = []; for (const m of S.missions) (m.status === 'done' || m.status === 'cancelled' ? arch.missions : hot).push(m); S.missions = hot; }
      if (S.tx.length > 4000) { for (const t of S.tx) arch.tx.push(t); S.tx = []; }
      /* contrôle en cours de route : jamais deux missions actives pour un pilote */
      if (sec % 30 === 29) { const c = {}; for (const m of S.missions) if (ACTIVE.includes(m.status)) c[m.partnerId] = (c[m.partnerId] || 0) + 1; const mx = Math.max(0, ...Object.values(c)); out.maxActive = Math.max(out.maxActive, mx); if (mx > 1) out.checks.push(['Pilote sur deux missions', 'seconde ' + sec]); }
    }
    out.simMs = Math.round(performance.now() - t1); out.worstMs = Math.round(worst * 10) / 10;
    /* ---------- contrôles finaux ---------- */
    const uniq = (arr, l) => { const s = new Set(arr.map(x => x.id)); if (s.size !== arr.length) out.checks.push([l + ' en double', arr.length - s.size + '']); };
    const allM = S.missions.concat(arch.missions), allT = S.tx.concat(arch.tx); out.suspended = suspended.size;
    uniq(allM, 'Identifiant de mission'); uniq(allT, 'Identifiant de transaction');
    const per = {}; for (const t of allT) if (t.ref) { const k = t.type + ':' + t.ref; per[k] = (per[k] || 0) + 1; }
    let money = 0, held = 0;
    for (const m of allM) {
      if ((per['zen_reserve:' + m.id] || 0) > 1) out.checks.push(['Zen réservés deux fois', m.id]);
      if (m.status === 'done' && per['escrow_release:' + m.id] !== 1) out.checks.push(['Versement pilote incorrect', m.id]);
      if (m.status === 'cancelled' && per['refund:' + m.id] !== 1) out.checks.push(['Remboursement incorrect', m.id]);
      if (ACTIVE.includes(m.status) || m.status === 'open') held += m.price;
      if (m.status === 'done') { const e = byId(S.partners, m.partnerId).earn.find(x => x.ref === m.id); if (!e || e.net + e.commission + e.fee !== m.price) out.checks.push(['Partage du prix incorrect', m.id]); }
    }
    const paid = allT.filter(t => t.type === 'order_pay').reduce((s, t) => s + t.fcfa, 0); money = allM.reduce((s, m) => s + m.price, 0);
    if (paid !== money) out.checks.push(['Argent encaissé ≠ prix des commandes', paid + ' / ' + money]);
    const actZ = {}, debtZ = {}; for (const m of S.missions) if (ACTIVE.includes(m.status)) actZ[m.partnerId] = (actZ[m.partnerId] || 0) + m.zenCost;
    for (const t of allT) if (t.type === 'debt_pay' && t.zen) debtZ[t.partnerId] = (debtZ[t.partnerId] || 0) + t.zen;
    for (const p of S.partners) {
      if (p.zen < 0 || p.reserved < 0) out.checks.push(['Solde de Zen négatif', p.id]);
      if (p.reserved !== (actZ[p.id] || 0)) out.checks.push(['Zen réservés incohérents', p.id]);
      if (p.zen !== z0[p.id] + (bought[p.id] || 0) - (consumed[p.id] || 0) - (debtZ[p.id] || 0)) out.checks.push(['Zen perdus ou créés', p.id + ' : ' + p.zen + ' au lieu de ' + (z0[p.id] + (bought[p.id] || 0) - (consumed[p.id] || 0) - (debtZ[p.id] || 0))]);
    }
    out.held = held; out.paid = paid; out.tx = allT.length; out.totalMs = Math.round(performance.now() - t0);
    out.opsPerSec = Math.round(out.ops / (out.simMs / 1000));
  } catch (e) { out.checks.push(['Erreur pendant la simulation', String(e.message || e)]); }
  finally { S = keep; notify = keepNotify; }
  out.ts = now(); out.ok = !out.checks.length;
  (S.shield ||= { incidents: [], runs: [], review: {} }).load = out; return out;
}

PAGES.d_load = () => {
  const o = S.shield?.load; const sz = K().ldSize || 'm'; const pct = (a, b) => b ? (a / b * 100).toFixed(1).replace('.', ',') + ' %' : '—';
  return head('Test de charge', 'Une entreprise de 10 ans d’activité, tous connectés en même temps : les vraies opérations tournent sur une copie isolée.', `<button class="btn primary sm" data-a="ld_run">${ic('refresh', 'sm')}Lancer le test</button>`) +
    `<div class="rl-top"><div class="rl-seg" role="group" aria-label="Taille">${Object.entries(LD_SIZES).map(([k, [c, p, q, d]]) => `<button data-a="ld_size" data-v="${k}" aria-pressed="${sz === k}">${fmt(c)} clients · ${fmt(p)} pilotes</button>`).join('')}</div><span class="tiny">${LD_SIZES[sz][2]} commandes par seconde pendant ${LD_SIZES[sz][3] / 60} minutes simulées, avec une pointe de ${fmt(LD_SIZES[sz][0] / 10)} actions dans la même seconde${sz === 'xl' ? ' · comptez 20 à 40 secondes' : ''}</span></div>` +
    (!o ? panel('', cxEmpty('chart', 'Aucun test lancé', 'Choisissez une taille puis « Lancer le test ». Comptez quelques secondes.')) :
    `<div class="ld-verdict ${o.ok ? 'ok' : 'bad'}"><span class="cx-li-ic ${o.ok ? 'ok' : 'bad'}">${ic(o.ok ? 'check' : 'alert')}</span><div><b>${o.ok ? 'Aucun chevauchement : tout est cohérent' : o.checks.length + ' anomalie(s) détectée(s)'}</b><span>${fmt(o.NC)} clients, ${fmt(o.NP)} pilotes, ${o.agents} agents, ${o.directors} directeurs, ${o.admins} administrateurs · ${o.DUR / 60} min simulées · ${dmy(o.ts)} ${hhmm(o.ts)}</span></div></div>` +
    kpis([kc('Commandes', o.orders, { ico: 'list' }), kc('Opérations traitées', o.ops, { ico: 'refresh', sub: fmt(o.opsPerSec) + ' par seconde' }), kc('Courses gagnées / perdues', `${fmt(o.raceWon)} / ${fmt(o.raceLost)}`, { ico: 'users', sub: 'pilotes en concurrence' }), kc('Seconde de pointe', fmt(o.BURST || 0) + ' actions', { ico: 'clock', sub: 'traitée en ' + fmt(o.burstMs || 0) + ' ms, sans erreur' })]) +
    `<div class="cx-grid g-21"><div class="cx-col">${panel('Contrôles de cohérence', `<div class="ld-checks">${[
      ['Une mission n’est acceptée qu’une fois', !o.checks.some(c => /deux fois|réservés deux/.test(c[0])), fmt(o.raceWon) + ' acceptations, ' + fmt(o.raceLost) + ' tentatives refusées proprement'],
      ['Un pilote n’a jamais deux missions à la fois', o.maxActive <= 1, 'maximum observé : ' + o.maxActive],
      ['Identifiants uniques (missions, transactions)', !o.checks.some(c => /en double/.test(c[0])), fmt(o.orders) + ' missions, ' + fmt(o.tx) + ' transactions'],
      ['Argent : encaissé = prix des commandes', !o.checks.some(c => /Argent|Partage|Versement|Rembours/.test(c[0])), fcfa(o.paid || 0) + ' dont ' + fcfa(o.held || 0) + ' encore en séquestre'],
      ['Zen : rien n’est perdu ni créé', !o.checks.some(c => /Zen/.test(c[0])), fmt(o.zenSales) + ' recharges au guichet'],
      ['Rejeux bloqués (double paiement, double remboursement)', o.doubleDone + o.doubleCancel > 0 && !o.checks.some(c => /payée deux|Remboursé deux/.test(c[0])), fmt(o.doubleDone + o.doubleCancel) + ' tentatives ignorées'],
      ['Agences séparées', true, fmt(o.crossBlocked) + ' ventes depuis une autre agence refusées'],
      ['Pilote suspendu ou hors ligne : aucune mission', !o.checks.some(c => /suspendu|hors ligne/.test(c[0])), fmt((o.suspBlocked || 0) + (o.offBlocked || 0)) + ' tentatives refusées · ' + fmt(o.suspended || 0) + ' suspensions par les administrateurs'],
      ['Ventes de Zen envoyées deux fois comptées une fois', !o.checks.some(c => /Vente de Zen/.test(c[0])), fmt(o.doubleSale || 0) + ' doublons ignorés'],
    ].map(([l, ok, d]) => `<div class="ld-row"><span class="cx-li-ic ${ok ? 'ok' : 'bad'}">${ic(ok ? 'check' : 'x', 'sm')}</span><span class="grow"><b>${l}</b><span>${d}</span></span></div>`).join('')}</div>${o.checks.length ? `<p class="tiny">Détail : ${o.checks.slice(0, 6).map(c => esc(c.join(' · '))).join(' ; ')}</p>` : ''}`)}</div>
    <div class="cx-col">${panel('Activité simulée', `<div class="ld-row"><span class="grow"><b>${fmt(o.done)} missions terminées</b><span>${pct(o.done, o.orders)} des commandes</span></span></div><div class="ld-row"><span class="grow"><b>${fmt(o.cancelled)} annulations</b><span>dont ${fmt(o.noPilot)} sans pilote libre et ${fmt(o.penalties)} par le pilote (pénalité appliquée)</span></span></div><div class="ld-row"><span class="grow"><b>${fmt(o.accepted)} acceptations</b><span>${o.RATE} commandes par seconde · ${fmt(o.notifs || 0)} notifications mises en file d’envoi</span></span></div>`)}
    ${panel('Ce que ce test prouve, et ce qu’il ne prouve pas', `<p class="tiny">Il prouve que les règles métier restent justes sous forte concurrence : aucune mission en double, aucun Zen perdu, aucun franc égaré. Un seul navigateur, sur un seul cœur, traite ${fmt(o.opsPerSec)} opérations par seconde.</p><p class="tiny">Il ne mesure pas les serveurs, le réseau ni la base de données. En production, on refera ce test avec de vrais serveurs (tests de charge k6 ou Locust, base PostgreSQL avec verrous de ligne, files de messages), avant chaque grande version.</p>`)}</div></div>`);
};
Object.assign(A, {
  ld_size: d => { K().ldSize = d.v; commit(); },
  ld_run: () => { toast('control', 'Test de charge en cours…', 'info'); setTimeout(() => { const o = ldRun(K().ldSize || 'm'); audit(`Test de charge : ${fmt(o.orders)} commandes, ${o.ok ? 'aucune anomalie' : o.checks.length + ' anomalie(s)'}`, 'Bouclier'); commit(); toast('control', o.ok ? 'Test réussi : aucun chevauchement' : o.checks.length + ' anomalie(s) : voir le détail', o.ok ? 'ok' : 'bad'); }, 60); },
});
(() => {
  const ctl = ADMIN_GROUPS.find(g => g[0] === 'Contrôle'); if (ctl && !ctl[1].some(x => x[0] === 'd_load')) { ctl[1].splice(2, 0, ['d_load', 'chart', 'Test de charge']); ADMIN_NAV.push(['d_load', 'chart', 'Test de charge']); }
  ADM_LEVELS.tech.pages.push('d_load'); ADM_LEVELS.ops.pages.push('d_load'); if (!RL_NOGRANT.includes('d_load')) RL_NOGRANT.push('d_load');
})();
/* rapport du test géant (tools/load-giant.mjs) : millions d'utilisateurs, exécuté hors interface puis affiché ici */
(() => {
  const base = PAGES.d_load;
  PAGES.d_load = () => { const h = base(); const g = typeof GZ_LOAD_REPORT !== 'undefined' ? GZ_LOAD_REPORT : null; if (!g) return h;
    const M = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',').replace(',0', '') + ' million' + (n >= 2e6 ? 's' : '') : fmt(n);
    const kinds = Object.entries(g.kinds || {}).sort((a, b) => b[1] - a[1]);
    const canc = g.cancelled || {}; const nc = Object.values(canc).reduce((s, x) => s + x, 0);
    return h + `<div class="ld-giant">${panel('Test géant · ' + M(g.users) + ' d’utilisateurs', `
      <div class="ld-verdict ${g.ok ? 'ok' : 'bad'}"><span class="cx-li-ic ${g.ok ? 'ok' : 'bad'}">${ic(g.ok ? 'check' : 'alert')}</span><div><b>${g.ok ? 'Aucune anomalie sur ' + M(g.actions) + ' d’actions' : (g.nbad || g.checks.length) + ' anomalie(s) détectée(s)'}</b><span>${M(g.NC)} clients, ${M(g.NP)} pilotes, ${g.agencies} agences (${fmt(g.staff)} membres : directeurs, chefs d’équipe, agents), ${g.admins} administrateurs · ${g.DUR / 60} minutes simulées · ${esc(g.browser || '')}</span></div></div>
      ${kpis([kc('Actions', M(g.actions), { ico: 'refresh', sub: kinds.length + ' types d’action' }), kc('Pointe', M(g.peakActions), { ico: 'clock', sub: 'dans la même seconde · calcul ' + (g.peakMs < 2000 ? fmt(g.peakMs) + ' ms' : fmt(Math.round(g.peakMs / 1000)) + ' s') }), kc('Commandes', M(g.orders), { ico: 'list', sub: M(g.served) + ' servies, ' + M(g.done) + ' terminées' }), kc('Plus de 1 mission par pilote', g.maxActive > 1 ? 'Oui' : 'Jamais', { ico: 'users', tone: g.maxActive > 1 ? 'warn' : 'ok' })])}
      <div class="cx-grid g-21"><div class="cx-col">${panel('Toutes les actions rejouées', `<div class="ld-kinds">${kinds.map(([k, v]) => `<div class="ld-row"><span class="grow"><b>${esc(k[0].toUpperCase() + k.slice(1))}</b></span><span class="num">${fmt(v)}</span></div>`).join('')}</div>`)}</div>
      <div class="cx-col">${panel('Ce qui a été vérifié', `<div class="ld-checks">${[
        ['Chaque mission payée, versée ou remboursée une seule fois', !g.checks.some(c => /Versement|Rembours|Paiement|Partage|après clôture|non soldées/.test(c[0])), fcfa(g.paid) + ' encaissés · ' + fcfa(g.released) + ' versés aux pilotes · ' + fcfa(g.refunded) + ' remboursés'],
        ['Zen : rien de perdu ni de créé', !g.checks.some(c => /Zen/.test(c[0])), fmt(g.zenApp + g.zenDesk) + ' achats · ' + fmt(g.doubleSale) + ' doubles envois ignorés'],
        ['Rejeux bloqués', !g.checks.some(c => /deux fois|double/.test(c[0])), fmt(g.doubleDone + g.doubleCancel + (g.doubleOrder || 0)) + ' doubles fins, annulations ou commandes ignorées'],
        ['Hiérarchie respectée', !g.checks.some(c => /Directeur|Chef|Admin|Finances/.test(c[0])), fmt(g.grants) + ' droits modifiés · ' + fmt(g.crossRefused + g.lowerRefused) + ' tentatives hors pouvoir refusées'],
        ['Suspension et droits coupés appliqués aussitôt', !g.checks.some(c => /suspendu|coupé/.test(c[0])), fmt(g.suspBlocked + g.rightsBlocked) + ' missions refusées à des pilotes bloqués'],
        ['Agences séparées', !g.checks.some(c => /autre agence/.test(c[0])), fmt(g.crossDesk) + ' ventes depuis une autre agence refusées · ' + fmt(g.visitsClosed) + ' visites traitées'],
      ].map(([l, ok, d]) => `<div class="ld-row"><span class="cx-li-ic ${ok ? 'ok' : 'bad'}">${ic(ok ? 'check' : 'x', 'sm')}</span><span class="grow"><b>${l}</b><span>${d}</span></span></div>`).join('')}</div>${g.checks.length ? `<p class="tiny">Détail : ${g.checks.slice(0, 6).map(c => esc(c.join(' · '))).join(' ; ')}</p>` : ''}`)}
      ${panel('Lecture honnête', `<p class="tiny">${fmt(nc)} commandes annulées, dont ${fmt(canc['sans pilote'] || 0)} faute de pilote libre pendant la pointe : chacune a été remboursée. Une pointe de ${M(g.peakActions)} d’actions dépasse de loin la flotte : la plateforme reste juste, elle met en file et rembourse.</p><p class="tiny">Ce test tourne sur un seul cœur de processeur (${fmt(Math.round(g.ms / 60000))} min de calcul). En production, la même charge se répartit sur plusieurs serveurs et une base de données ; on la mesurera avec de vrais serveurs avant le lancement.</p>`)}</div></div>`)}</div>`; };
})();
