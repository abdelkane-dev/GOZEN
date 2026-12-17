// GOZEN — test de charge géant, hors interface (trop gros pour un onglet ouvert à la main).
// Lance Chromium sans écran avec une grande mémoire, ouvre ?app=admin et rejoue, avec les VRAIES opérations de ops.js,
// l'activité d'une entreprise installée : 20 millions d'utilisateurs, 4 agences et toute la hiérarchie, les administrateurs.
// Les contrôles sont faits au fil de l'eau : chaque mission finie est vérifiée puis archivée.
// Résultat : js/load-report.js (affiché dans Admin > Contrôle > Test de charge).
// Usage : python3 -m http.server 8000, puis node tools/load-giant.mjs [pilotes=1000000] [clients=19000000] [secondes=600] [pointe=10000000]
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [NP = 1e6, NC = 19e6, DUR = 600, PEAK = 1e7, TOTAL = 3e7] = process.argv.slice(2).map(Number);

function giant({ NP, NC, DUR, PEAK, TOTAL }) {
  /* journal en ajout seul, comme une table de base de données : l'ajout « en tête » devient un ajout en fin, en temps constant */
  class Log extends Array { unshift(...x) { return this.push(...x); } }
  const r = ldRng(424242); const keep = S, keepNotify = notify, keepK = S.ui.control, keepGrades = Object.assign({}, AGT_GRADE_OF);
  const T0 = performance.now(); const zk = Object.keys(ZONES).filter(k => keep.settings.served?.[k] !== false);
  const svc = ['moto', 'moto', 'moto', 'colis', 'colis', 'docs', 'courses', 'express', 'objets']; const pays = ['orange', 'moov', 'wave', 'card', 'cash'];
  const AG = keep.agencies.map(a => a.id); const PK = keep.settings.packs;
  const o = { NP, NC, users: NP + NC, DUR, PEAK, actions: 0, kinds: {}, peakActions: 0, peakMs: 0, orders: 0, served: 0, done: 0, doubleOrder: 0, cancelled: { client: 0, pilote: 0, GOZEN: 0, 'sans pilote': 0 }, raceWon: 0, raceLost: 0,
    declines: 0, stages: 0, zenApp: 0, zenDesk: 0, doubleSale: 0, doubleDone: 0, doubleCancel: 0, payouts: 0, payoutRefused: 0, debtPaid: 0, toggles: 0, pauses: 0, reads: 0,
    suspended: 0, suspBlocked: 0, rightsOff: 0, rightsBlocked: 0, grants: 0, crossRefused: 0, lowerRefused: 0, visits: 0, visitsClosed: 0, crossDesk: 0, maxActive: 0, staff: 0, checks: [], memMB: 0 };
  const act = (k, n = 1) => { o.actions += n; o.kinds[k] = (o.kinds[k] || 0) + n; };
  const bad = (l, d) => { if (o.checks.length < 50) o.checks.push([l, String(d)]); o.nbad = (o.nbad || 0) + 1; };
  try {
    S = { v: 1, seq: 1, settings: keep.settings, agencies: keep.agencies, missions: new Log(), tx: new Log(), notifs: new Log(), audit: new Log(), debts: [], partners: [], clients: [], visits: new Log(), rentals: [], rights: {}, payouts: [], approvals: [], interactions: [], cashOps: [],
      posts: (keep.posts || []).map(x => Object.assign({}, x, { status: 'active' })), staff: [], ui: { client: { current: null }, partner: {}, control: { role: 'admin', email: 'k.keita@gozen.ml', authed: true, agency: 'AG-ACI' } },
      sec: { alerts: [], log: [], sessions: [] }, rechargeReq: [], disputes: [], tickets: [], shield: { incidents: [], runs: [], review: {} } };
    notify = () => { o.notifs = (o.notifs || 0) + 1; };
    /* hiérarchie : par agence 1 directeur, 2 chefs d'équipe, 12 agents ; 5 administrateurs (super, opérations, finances, technique) */
    const AGS = {}; for (const ag of AG) { const sl = ag.toLowerCase(); AGS[ag] = { dir: 'dir.' + sl + '@gozen.ml', chefs: [], agents: [] };
      const add = (email, g) => { S.staff.push({ id: email, email, name: email.split('@')[0], agency: ag, status: 'active', active: true, profile: g === 'agent' ? ['cash', 'multi', 'support', 'onboard'][o.staff % 4] : 'multi' }); AGT_GRADE_OF[email] = g; o.staff++; };
      add(AGS[ag].dir, 'dir'); for (let i = 1; i <= 2; i++) { const e = `chef${i}.${sl}@gozen.ml`; add(e, 'chef'); AGS[ag].chefs.push(e); } for (let i = 1; i <= 12; i++) { const e = `agent${i}.${sl}@gozen.ml`; add(e, 'agent'); AGS[ag].agents.push(e); } }
    const ADM = ['k.keita@gozen.ml', 'o.sangare@gozen.ml', 'm.dembele@gozen.ml', 'b.sidibe@gozen.ml'];
    const as = (role, email, agency) => { S.ui.control = { role, email, agency, authed: true, portal: role === 'admin' ? 'admin' : 'agent' }; };
    /* flotte */
    for (let i = 0; i < NP; i++) { const zone = zk[i % zk.length], z = ZONES[zone]; const zen = 5 + Math.floor(r() * 120);
      S.partners.push({ id: 'P' + i, name: 'Pilote ' + i, first: 'Pilote', zone, agency: AG[i % AG.length], status: 'active', online: r() < .72, pos: { x: z.x + (r() - .5) * 120, y: z.y + (r() - .5) * 90 }, zen, reserved: 0, cur: null, earn: [{ ts: now(), gross: 0, commission: 0, fee: 0, net: Math.floor(r() * 1600) * 25, withheld: 0, zen: 0, ref: 'HIST' }], missions: 0, points: 0, _z0: zen, _b: 0, _c: 0, _d: 0 }); }
    const P = S.partners; const seen = new Uint8Array(NC); let active = 0;
    const per = new Map(); let lastTx = 0, lastGZ = 0, priceSum = 0, paidSum = 0, refundSum = 0, releaseSum = 0;
    const N = id => +id.slice(id.lastIndexOf('-') + 1);
    /* lecture des transactions au fil de l'eau (de la plus ancienne à la plus récente) */
    const ingest = () => { const t = S.tx; for (let i = 0; i < t.length; i++) { const x = t[i]; const n = N(x.id); if (n <= lastTx) bad('Transaction en double ou désordonnée', x.id); lastTx = n;
        if (x.type === 'zen_buy') continue; if (x.type === 'debt_pay') { if (x.zen) P[N2(x.partnerId)]._d += x.zen; continue; }
        if (!x.ref || !x.ref.startsWith('GZ')) continue; let e = per.get(x.ref);
        if (x.type === 'order_pay') { if (e) bad('Paiement en double', x.ref); per.set(x.ref, e = { pay: 1 }); paidSum += x.fcfa; continue; }
        if (!e) { bad('Transaction après clôture', x.type + ' ' + x.ref); continue; } e[x.type] = (e[x.type] || 0) + 1;
        if (x.type === 'refund') refundSum += x.fcfa; if (x.type === 'escrow_release') releaseSum += x.fcfa; }
      S.tx = new Log(); };
    const N2 = id => +id.slice(1);
    /* une mission finie est vérifiée puis archivée */
    const close = m => { ingest(); const e = per.get(m.id) || {};
      if (e.zen_reserve > 1) bad('Zen réservés deux fois', m.id);
      if (m.status === 'done') { if (e.escrow_release !== 1 || e.zen_consume !== 1) bad('Versement pilote incorrect', m.id);
        const p = P[N2(m.partnerId)]; const x = p.earn.find(y => y.ref === m.id); if (!x || x.net + x.commission + x.fee !== m.price) bad('Partage du prix incorrect', m.id); if (p.earn.length > 40) p.earn.splice(0, 20); }
      else if (e.refund !== 1) bad('Remboursement incorrect', m.id);
      per.delete(m.id); };
    const due = new Map(); const at = (t, m) => { let b = due.get(t); if (!b) due.set(t, b = []); b.push(m); };
    let open = []; let rc = 0;
    const sale = (p, ag, desk) => { const pk = PK[Math.floor(r() * PK.length)], ref = 'RC-' + (++rc), z = p.zen; if (desk && ag !== p.agency) { o.crossDesk++; act('vente refusée (autre agence)'); return; }
      creditZen(p.id, pk, desk ? 'Guichet' : 'Orange Money', desk ? 'Agent ' + ag : null, ref); p._b += pk.zen; act(desk ? 'vente de Zen au guichet' : 'achat de Zen dans l’app'); desk ? o.zenDesk++ : o.zenApp++;
      if (r() < .01) { creditZen(p.id, pk, 'Guichet', 'Agent ' + ag, ref); act('double envoi bloqué'); if (p.zen !== z + pk.zen) bad('Vente de Zen comptée deux fois', ref); else o.doubleSale++; } };
    const order = sec => { const from = zk[Math.floor(r() * zk.length)]; let to = zk[Math.floor(r() * zk.length)]; if (to === from) to = zk[(zk.indexOf(from) + 1) % zk.length];
      const ci = Math.floor(r() * NC); if (!seen[ci]) { seen[ci] = 1; active++; }
      const m = createOrder({ clientId: 'C' + ci, service: svc[Math.floor(r() * svc.length)], from, to, veh: 'std', pay: pays[Math.floor(r() * pays.length)] });
      const n = N(m.id); if (n <= lastGZ) { if (m._t === undefined) bad('Identifiant de mission en double', m.id); act('double commande bloquée'); o.doubleOrder = (o.doubleOrder || 0) + 1; return m; } lastGZ = n; m._t = sec; priceSum += m.price; o.orders++; act('commande'); open.push(m); return m; };
    const finish = (m, by, why) => { cancelMission(m, by, why); o.cancelled[by === 'GOZEN' && why === 'Aucun pilote disponible' ? 'sans pilote' : by]++; };
    const randP = () => P[Math.floor(r() * NP)];
    const BASE = Math.max(1, Math.round((TOTAL - PEAK) / DUR / 5.5)); const PEAKSEC = DUR >> 1; /* ≈ 5,5 actions par commande en régime normal */
    o.base = BASE;
    for (let sec = 0; sec < DUR; sec++) {
      const peak = sec === PEAKSEC; const a0 = o.actions, t0 = performance.now();
      const nOrd = peak ? Math.round(PEAK * .3) : BASE;
      for (let k = 0; k < nOrd; k++) order(sec);
      if (peak) { /* la même seconde : suivi de commande, achats de Zen, annulations, connexions et déconnexions */
        for (let k = 0; k < PEAK * .2; k++) { const m = open[Math.floor(r() * open.length)]; byId(S.missions, m.id); act('suivi de commande'); o.reads++; }
        for (let k = 0; k < PEAK * .1; k++) sale(randP(), null, false);
        for (let k = 0; k < PEAK * .05; k++) { const p = randP(); sale(p, r() < .01 ? AG[(AG.indexOf(p.agency) + 1) % AG.length] : p.agency, true); }
        for (let k = 0; k < PEAK * .1; k++) { const m = open[Math.floor(r() * open.length)]; if (m.status === 'open') { finish(m, 'client', 'Plus besoin'); close(m); } act('annulation client'); }
        for (let k = 0; k < PEAK * .1; k++) { const p = randP(); if (p.cur) continue; p.online = !p.online; if (p.online) npBack(p); act('pilote en ligne / hors ligne'); o.toggles++; }
      }
      /* régime normal : la vie de tous les rôles chaque seconde */
      const T = Math.max(1, Math.round(BASE / 20));
      for (let k = 0; k < T; k++) { const p = randP(); if (p.cur) continue; p.online = !p.online; if (p.online) npBack(p); act('pilote en ligne / hors ligne'); o.toggles++; }
      for (let k = 0; k < T; k++) sale(randP(), null, false);
      for (let k = 0; k < T / 2; k++) { const p = randP(); sale(p, r() < .01 ? AG[(AG.indexOf(p.agency) + 1) % AG.length] : p.agency, true); }
      for (let k = 0; k < T; k++) { const m = open[Math.floor(r() * open.length)]; if (m) { byId(S.missions, m.id); act('suivi de commande'); o.reads++; } }
      for (let k = 0; k < T / 4; k++) { const p = randP(); const av = payoutAvailable(p); if (av >= 5000) { const res = requestPayout(p.id, Math.floor(av / 2 / 25) * 25, 'orange'); act('demande de retrait'); res.err ? o.payoutRefused++ : o.payouts++; } }
      for (let k = 0; k < T / 4; k++) { const p = randP(); const left = debtLeft(p.id); if (left > 0) { debtRepay(p.id, Math.min(left, 500), 'Orange Money'); act('remboursement de pénalité'); o.debtPaid++; } }
      /* course entre pilotes : 2 à 4 pilotes proches tentent la même mission ; file d'attente quand la flotte est saturée */
      let empty = 0; const still = [];
      for (const m of open) {
        if (m.status !== 'open') continue;
        if (empty < 300) { const near = nearPilots(m.from, 12); if (!near.length) empty++; else empty = 0; let first = true;
          for (let j = 0, n = 2 + Math.floor(r() * 3); j < n && j < near.length; j++) { const p = near[Math.floor(r() * near.length)];
            if (r() < .04) { declineMission(m.id, p.id, 'Trop loin'); act('refus de mission'); o.declines++; continue; }
            const res = acceptMission(m.id, p.id); act('acceptation de mission');
            if (res.ok) { if (first) { o.raceWon++; first = false; at(sec + 30 + Math.floor(r() * 90), m); act('mission attribuée'); } }
            else { o.raceLost++; if (res.err === 'insufficient') sale(p, p.agency, r() < .5); } } }
        if (m.status === 'open') { if (sec - m._t >= 60) { finish(m, 'GOZEN', 'Aucun pilote disponible'); close(m); } else still.push(m); } else o.served++;
      }
      open = still;
      /* étapes, fins de mission, annulations */
      const b = due.get(sec); due.delete(sec);
      for (const m of b || []) { if (!ACTIVE.includes(m.status)) { continue; }
        setStage(m, 'to_pickup'); setStage(m, 'picked'); setStage(m, 'delivering'); act('étape de mission', 3); o.stages += 3;
        const x = r(); if (x < .03) finish(m, 'client', 'Plus besoin'); else if (x < .045) finish(m, 'pilote', 'Panne');
        else { const p = P[N2(m.partnerId)]; completeMission(m); p._c += m.zenCost; o.done++; act('mission terminée');
          if (r() < .02) { const z = p.zen; completeMission(m); act('double fin bloquée'); if (p.zen !== z) bad('Mission payée deux fois', m.id); else o.doubleDone++; } }
        close(m); }
      /* administrateurs : contrôle qualité, double annulation, suspension, coupure de droits ; directeurs et chefs : droits de leur équipe ; agences : accueil */
      for (let k = 0; k < 4; k++) { as('admin', ADM[k], 'AG-ACI'); const pick = [...due.values()].find(v => v.length); const m = pick && pick[Math.floor(r() * pick.length)];
        if (m && ACTIVE.includes(m.status) && r() < .5) { finish(m, 'GOZEN', 'Contrôle qualité'); const n0 = S.tx.length; cancelMission(m, 'GOZEN', 'Rejeu'); act('annulation admin', 2); if (S.tx.length !== n0) bad('Remboursé deux fois', m.id); else o.doubleCancel++; close(m); }
        const p = randP(); if (!p.cur && p.status === 'active') { if (k === 1) { p.status = 'suspended'; o.suspended++; act('suspension de pilote'); const t = open.find(x => x.status === 'open'); if (t) { act('acceptation de mission'); acceptMission(t.id, p.id).ok ? bad('Pilote suspendu a pris une mission', p.id) : o.suspBlocked++; } }
          else if (k === 0 || k === 2) { const res = setRight('partner', p.id, 'missions', false, 'Admin'); act('droit retiré (admin)'); if (res && res.err) bad('Admin refusé à tort', ADM[k]); else { o.rightsOff++; const t = open.find(x => x.status === 'open'); if (t) { act('acceptation de mission'); acceptMission(t.id, p.id).ok ? bad('Droit coupé mais mission prise', p.id) : o.rightsBlocked++; } setRight('partner', p.id, 'missions', true, 'Admin'); act('droit rendu (admin)'); } }
          else { if (rlCanGrant('admin', 'k.keita@gozen.ml', 'd_finance')) bad('Finances a touché un super administrateur', ADM[k]); else o.lowerRefused++; act('tentative refusée'); } }
        if (k === 3) { const ag = AG[sec % AG.length], e = AGS[ag].agents[sec % 12]; const res = setRight('agent', e, 'a_motos', sec % 2 === 1, 'Admin technique'); act('droit d’agent (admin technique)'); if (res && res.err) bad('Admin technique refusé à tort', e); else o.grants++;
          if (rlCanGrant('partner', 'P1', 'missions')) bad('Admin technique a touché un pilote', 'P1'); else o.lowerRefused++; act('tentative refusée'); } }
      for (const ag of AG) { const h = AGS[ag];
        as('agent', h.dir, ag); const tgt = h.agents[Math.floor(r() * 12)]; const pm = ['a_zen', 'a_cash', 'a_ops', 'a_tickets'][sec % 4];
        const res = setRight('agent', tgt, pm, sec % 2 === 0, h.dir); act('droit d’équipe (directeur)'); if (res && res.err) bad('Directeur refusé sur son agence', tgt); else o.grants++;
        const other = AGS[AG[(AG.indexOf(ag) + 1) % AG.length]].agents[0]; if (rlCanGrant('agent', other, pm)) bad('Directeur agit sur une autre agence', other); else o.crossRefused++; act('tentative refusée');
        as('agent', h.chefs[sec % 2], ag); if (rlCanGrant('agent', h.dir, pm)) bad('Chef agit sur son directeur', h.dir); else o.lowerRefused++; act('tentative refusée');
        as('agent', h.agents[sec % 12], ag); const actor = { name: h.agents[sec % 12], email: h.agents[sec % 12] };
        const v = deskCheckIn({ agency: ag, name: 'Visiteur ' + sec, reason: ['zen', 'docs', 'support', 'other'][sec % 4], prio: 'normal' }, actor); act('accueil en agence'); o.visits++;
        const post = S.posts.find(x => x.agency === ag); if (v && v.id && post) { deskTake(v.id, post.id, actor); deskClose(v.id, Object.keys(DESK_ISSUE)[0], 'Traité', actor); act('ticket traité', 2); o.visitsClosed++; } }
      as('admin', ADM[0], 'AG-ACI');
      if (S.visits.length > 500) S.visits = new Log(...S.visits.filter(v => v.status !== 'closed')); if (S.audit.length > 2000) S.audit = new Log();
      if (sec % 5 === 0) { ingest(); const hot = new Log(); for (const m of S.missions) if (m.status === 'open' || ACTIVE.includes(m.status)) hot.push(m); S.missions = hot; }
      if (sec % 30 === 29) { const c = new Map(); for (const m of S.missions) if (ACTIVE.includes(m.status)) c.set(m.partnerId, (c.get(m.partnerId) || 0) + 1); let mx = 0; for (const v of c.values()) if (v > mx) mx = v; o.maxActive = Math.max(o.maxActive, mx); if (mx > 1) bad('Pilote sur deux missions', 'seconde ' + sec); }
      if (peak) { o.peakActions = o.actions - a0; o.peakMs = Math.round(performance.now() - t0); }
    }
    /* clôture : les missions encore en cours sont terminées pour vérifier tous les comptes */
    for (const b of due.values()) for (const m of b) if (ACTIVE.includes(m.status)) { const p = P[N2(m.partnerId)]; completeMission(m); p._c += m.zenCost; o.done++; act('mission terminée'); close(m); }
    for (const m of open) if (m.status === 'open') { finish(m, 'GOZEN', 'Aucun pilote disponible'); close(m); }
    ingest(); if (per.size) bad('Missions non soldées', per.size);
    if (paidSum !== priceSum) bad('Argent encaissé ≠ prix des commandes', paidSum + ' / ' + priceSum);
    for (const p of P) { if (p.zen < 0 || p.reserved !== 0) bad('Zen négatifs ou réservés restants', p.id); if (p.zen !== p._z0 + p._b - p._c - p._d) bad('Zen perdus ou créés', p.id + ' ' + p.zen); }
    Object.assign(o, { activeClients: active, paid: paidSum, refunded: refundSum, released: releaseSum, ms: Math.round(performance.now() - T0), memMB: Math.round((performance.memory?.usedJSHeapSize || 0) / 1048576) });
  } catch (e) { bad('Erreur pendant la simulation', (e && e.stack || e).toString().slice(0, 300)); }
  finally { S = keep; notify = keepNotify; S.ui.control = keepK; for (const k of Object.keys(AGT_GRADE_OF)) if (!(k in keepGrades)) delete AGT_GRADE_OF[k]; }
  o.ok = !o.checks.length; o.ts = now(); o.agencies = AG.length; o.admins = 4; return o;
}

const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=12000'] });
const p = await b.newPage(); p.setDefaultTimeout(0);
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8000/?app=admin'); await p.waitForTimeout(1500);
const t = Date.now();
const o = await p.evaluate(`(${giant})(${JSON.stringify({ NP, NC, DUR, PEAK, TOTAL })})`);
o.wallMs = Date.now() - t; o.browser = 'Chromium ' + b.version();
await b.close();
writeFileSync(join(root, 'js/load-report.js'), "'use strict';\n/* Rapport du test de charge géant, généré par tools/load-giant.mjs (ne pas modifier à la main). */\nconst GZ_LOAD_REPORT = " + JSON.stringify(o) + ';\n');
console.log(JSON.stringify(Object.assign({}, o, { kinds: undefined })), '\nactions par type', o.kinds, '\nerreurs page', errs);
