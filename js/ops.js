/* GOZEN maquette — « backend » simulé : opérations métier atomiques partagées par Client, Partner et Control.
   Dans le vrai produit, ces fonctions deviennent des services Django (transaction.atomic + select_for_update). */
'use strict';

const ACTIVE = ['accepted', 'to_pickup', 'at_pickup', 'picked', 'delivering', 'at_dest'];
const STAGE_LABEL = { open: 'Recherche d’un partenaire', accepted: 'Mission acceptée', to_pickup: 'En route vers la collecte', at_pickup: 'Arrivé à la collecte', picked: 'Prise en charge effectuée', delivering: 'En livraison', at_dest: 'Arrivé à destination', done: 'Terminée', cancelled: 'Annulée' };
const activeOf = pid => S.missions.find(m => m.partnerId === pid && ACTIVE.includes(m.status));
const cid = () => S.ui.client.current;
const client = () => byId(S.clients, cid());

function createOrder(d) {
  const q = quote(d.service, d.from, d.to, d.veh, d.promo || '');
  const urgent = d.service === 'express';
  const m = {
    id: seq('GZ'), service: d.service, from: d.from, to: d.to, km: q.km, price: q.total, zenCost: zenCostFor(q.km, urgent), commission: commissionFor(q.total),
    priority: urgent ? 'urgent' : 'normal', vehicle: d.veh, status: 'open', clientId: cid(), partnerId: null, createdAt: now(), otp: code4(), payment: d.pay,
    note: d.note || '', recipient: { name: d.recName || '', phone: d.recPhone || '' }, size: d.size, budget: d.budget || '', progress: 0, log: [{ s: 'open', ts: now() }], proof: {}, chat: [], promo: q.promo, discount: q.disc,
  };
  S.missions.unshift(m);
  if (d.pay !== 'cash') S.tx.unshift({ id: seq('TX'), ts: now(), type: 'order_pay', clientId: cid(), fcfa: m.price, method: PAYMENTS[d.pay].name, ref: m.id, status: 'ok' });
  notify('client:' + m.clientId, 'Commande confirmée', `${SERVICES[m.service].name} · ${zoneName(m.from)} vers ${zoneName(m.to)} · ${fcfa(m.price)}`, 'ok');
  for (const p of S.partners.filter(p => p.status === 'active' && p.online)) notify('partner:' + p.id, 'Nouvelle mission disponible', `${m.id} · ${zoneName(m.from)} vers ${zoneName(m.to)} · ${zen(m.zenCost)}`, 'info');
  return m;
}

function acceptMission(mid, pid, auto = false) {
  const m = byId(S.missions, mid), p = byId(S.partners, pid);
  if (!m || m.status !== 'open') return { err: 'Cette mission vient d’être attribuée à un autre partenaire.' };
  if (p.status !== 'active') return { err: 'Votre compte doit être activé en agence avant de prendre des missions.' };
  if (!p.online) return { err: 'Passez en ligne pour accepter une mission.' };
  if (activeOf(pid)) return { err: 'Terminez votre mission en cours avant d’en accepter une autre.' };
  if (zenAvail(p) < m.zenCost) return { err: 'insufficient', need: m.zenCost - zenAvail(p) };
  // Verrou de la mission + réservation des Zen : les deux changent ensemble ou pas du tout.
  m.status = 'accepted'; m.partnerId = pid; m.auto = auto; m.progress = 0; m.acceptedAt = now();
  m.start = { x: p.pos.x, y: p.pos.y }; m.log.push({ s: 'accepted', ts: now() });
  p.reserved += m.zenCost;
  S.tx.unshift({ id: seq('TX'), ts: now(), type: 'zen_reserve', partnerId: pid, zen: m.zenCost, ref: m.id, status: 'ok' });
  notify('client:' + m.clientId, 'Partenaire trouvé', `${p.name} a accepté votre commande ${m.id}.`, 'ok');
  if (auto) m.wait = now() + 1500;
  return { ok: true, m };
}

function setStage(m, st) {
  m.status = st; if (st === 'to_pickup' || st === 'delivering') m.progress = 0;
  m.log.push({ s: st, ts: now() });
  const p = byId(S.partners, m.partnerId); const person = SERVICES[m.service].person;
  const msg = {
    to_pickup: [`${p.first} est en route`, `Vers le point de collecte à ${zoneName(m.from)}.`],
    at_pickup: [`${p.first} est arrivé`, `Au point de collecte, ${zoneName(m.from)}.`],
    picked: [person ? 'Course commencée' : 'Colis récupéré', person ? 'Bon trajet avec GOZEN.' : 'Votre envoi est pris en charge, photo à l’appui.'],
    delivering: [person ? 'En route vers votre destination' : 'En livraison', `Direction ${zoneName(m.to)}.`],
    at_dest: [`${p.first} est arrivé à destination`, person ? 'Confirmez votre arrivée.' : `Communiquez le code de réception ${m.otp} au partenaire.`],
  }[st];
  if (msg) notify('client:' + m.clientId, msg[0], msg[1], 'info', st === 'at_dest' ? 'sms' : 'push');
}

function completeMission(m) {
  const p = byId(S.partners, m.partnerId);
  m.status = 'done'; m.doneAt = now(); m.log.push({ s: 'done', ts: now() });
  // consommation définitive : les Zen réservés sortent du solde
  p.reserved = Math.max(0, p.reserved - m.zenCost); p.zen -= m.zenCost;
  S.tx.unshift({ id: seq('TX'), ts: now(), type: 'zen_consume', partnerId: p.id, zen: m.zenCost, ref: m.id, status: 'ok' });
  p.earn.push({ ts: now(), gross: m.price, commission: m.commission, net: m.price - m.commission, zen: m.zenCost, ref: m.id });
  p.missions++; p.points += 10;
  if (m.payment === 'cash') S.tx.unshift({ id: seq('TX'), ts: now(), type: 'order_pay', clientId: m.clientId, fcfa: m.price, method: 'Espèces', ref: m.id, status: 'ok' });
  const c = byId(S.clients, m.clientId); const pts = Math.floor(m.price / 100);
  if (c) { c.points += pts; c.orders++; m.pointsEarned = pts; }
  notify('client:' + m.clientId, SERVICES[m.service].person ? 'Vous êtes arrivé' : 'Livraison effectuée', `${m.id} terminée à ${hhmm(now())}. +${pts} points fidélité.`, 'ok', 'sms');
  notify('partner:' + p.id, 'Mission terminée', `${m.id} · revenu net ${fcfa(m.price - m.commission)} · ${zen(m.zenCost)} consommés`, 'ok');
}

function cancelMission(m, by, reason) {
  if (!m || ['done', 'cancelled'].includes(m.status)) return;
  if (m.partnerId) {
    const p = byId(S.partners, m.partnerId);
    p.reserved = Math.max(0, p.reserved - m.zenCost);
    S.tx.unshift({ id: seq('TX'), ts: now(), type: 'zen_release', partnerId: p.id, zen: m.zenCost, ref: m.id, note: 'Annulation : ' + by, status: 'ok' });
    notify('partner:' + p.id, 'Mission annulée', `${m.id} annulée (${by}). ${zen(m.zenCost)} vous sont rendus.`, 'warn');
  }
  m.status = 'cancelled'; m.cancelBy = by; m.cancelReason = reason || ''; m.log.push({ s: 'cancelled', ts: now() });
  if (by !== 'client') notify('client:' + m.clientId, 'Commande annulée', `${m.id} : ${reason || 'annulée par GOZEN'}. Remboursement en cours.`, 'warn');
}

function creditZen(pid, pack, method, by, ref) {
  const p = byId(S.partners, pid); const total = pack.zen;
  p.zen += total;
  S.tx.unshift({ id: seq('TX'), ts: now(), type: 'zen_buy', partnerId: pid, zen: total, fcfa: pack.price, method, by, ref: ref || seq('RC'), status: 'ok' });
  notify('partner:' + pid, 'Recharge confirmée', `${zen(total)} ajoutés (${fcfa(pack.price)}, ${method}).`, 'ok', 'sms');
  return S.tx[0];
}

/* ---------- simulation temps réel (GPS simulé, accéléré) ---------- */
let tickN = 0;
function tick() {
  tickN++; let changed = false;
  for (const m of S.missions) {
    if (m.status === 'to_pickup' || m.status === 'delivering') {
      const { l1, l2 } = legs(m); const L = polyLen(m.status === 'to_pickup' ? l1 : l2) * KM_PER_UNIT;
      m.progress = Math.min(1, m.progress + 0.085 / Math.max(L, .3));
      if (m.progress >= 1) { setStage(m, m.status === 'to_pickup' ? 'at_pickup' : 'at_dest'); if (m.auto) m.wait = now() + 2200; changed = true; }
    }
    if (m.auto && m.wait && now() >= m.wait && ACTIVE.includes(m.status)) {
      m.wait = null; changed = true;
      if (m.status === 'accepted') setStage(m, 'to_pickup');
      else if (m.status === 'at_pickup') { m.proof.pickupPhoto = true; setStage(m, 'picked'); m.wait = now() + 1500; }
      else if (m.status === 'picked') setStage(m, 'delivering');
      else if (m.status === 'at_dest') {
        if (SERVICES[m.service].person) { completeMission(m); }
        else { m.proof = { pickupPhoto: true, dropPhoto: true, code: true, signature: null, signName: m.recipient.name || 'Destinataire' }; completeMission(m); }
      }
    }
  }
  // dérive GPS des partenaires en ligne sans mission (toutes les ~2 s)
  if (tickN % 6 === 0) for (const p of S.partners) if (p.online && !activeOf(p.id)) { const z = ZONES[p.zone]; const nx = clamp(p.pos.x + (Math.random() - .5) * 12, z.x - 60, z.x + 60), ny = clamp(p.pos.y + (Math.random() - .5) * 12, z.y - 45, z.y + 45); if (bankOf({ x: nx, y: ny }) === z.bank) { p.pos.x = nx; p.pos.y = ny; } p.lastGps = now(); }
  // la marketplace vit : une nouvelle mission de démo toutes les ~45 s
  if (tickN % 150 === 0 && S.missions.filter(m => m.status === 'open').length < 8) spawnMission();
  // flotte de démo : des partenaires simulés gardent ~5 courses en cours pour animer la carte
  if (tickN % 10 === 3) changed = botFleet() || changed;
  if (changed) commit(); else liveUpdate();
}
function botFleet() {
  const me = S.ui.partner.current;
  const busy = S.missions.filter(m => m.auto && ACTIVE.includes(m.status)).length;
  if (busy >= 5) return false;
  const free = S.partners.filter(p => p.id !== me && p.id !== 'P-01' && p.status === 'active' && p.online && !activeOf(p.id) && zenAvail(p) >= 12);
  if (!free.length) return false;
  let open = S.missions.filter(m => m.status === 'open' && m.clientId !== S.ui.client.current && Date.now() - m.createdAt > 20000);
  if (open.length < 3) { spawnMission(); return true; }
  const m = open[open.length - 1];
  const p = free.reduce((a, b) => (Math.hypot(b.pos.x - ZONES[m.from].x, b.pos.y - ZONES[m.from].y) < Math.hypot(a.pos.x - ZONES[m.from].x, a.pos.y - ZONES[m.from].y) ? b : a));
  const r = acceptMission(m.id, p.id, true); if (r && r.err) return false;
  m.wait = now() + 1200; return true;
}
function spawnMission() {
  const zs = Object.keys(ZONES), svcs = ['colis', 'docs', 'express', 'courses', 'moto', 'colis'];
  const from = zs[Math.floor(Math.random() * zs.length)]; let to = from; while (to === from) to = zs[Math.floor(Math.random() * zs.length)];
  const svc = svcs[Math.floor(Math.random() * svcs.length)]; const cl = S.clients[1 + Math.floor(Math.random() * 6)];
  const q = quote(svc, from, to);
  S.missions.unshift({ id: seq('GZ'), service: svc, from, to, km: q.km, price: q.total, zenCost: zenCostFor(q.km, svc === 'express'), commission: commissionFor(q.total), priority: svc === 'express' ? 'urgent' : 'normal', vehicle: 'std', status: 'open', clientId: cl.id, partnerId: null, createdAt: now(), otp: code4(), payment: 'orange', note: '', recipient: { name: '', phone: '' }, progress: 0, log: [{ s: 'open', ts: now() }], proof: {}, chat: [] });
  notify('partner:' + S.ui.partner.current, 'Nouvelle mission disponible', `${zoneName(from)} vers ${zoneName(to)} · ${fcfa(q.total)}`, 'info');
  commit();
}
function liveUpdate() {
  for (const m of S.missions) {
    if (!ACTIVE.includes(m.status)) continue;
    const r = remainingKm(m);
    $$(`[data-eta="${m.id}"]`).forEach(el => el.textContent = etaMin(r) + ' min');
    $$(`[data-km="${m.id}"]`).forEach(el => el.textContent = km(r));
    $$(`[data-prog="${m.id}"]`).forEach(el => el.style.width = Math.round(m.progress * 100) + '%');
  }
  if (typeof updateMapMarkers === 'function') updateMapMarkers(); // motos sur la carte réelle (js/map.js)
  $$('[data-gps]').forEach(el => el.textContent = 'il y a ' + (1 + (tickN % 5)) + ' s');
}

/* ---- Partner : opérations ajoutées ---- */
/* Disponibilité : données créées à la demande, sans migration. */
const AVAIL_DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
function availOf(p) {
  if (!p.avail) p.avail = { days: AVAIL_DAYS.map((d, i) => ({ on: i < 6, from: '07:00', to: i === 5 ? '14:00' : '19:00' })), zones: Object.keys(ZONES), pauseUntil: 0 };
  return p.avail;
}
function setPause(pid, minutes) {
  const p = byId(S.partners, pid); const a = availOf(p);
  if (minutes) { a.pauseUntil = now() + minutes * 60000; p.online = false; audit(`Pause de ${minutes} min`, p.name); }
  else { a.pauseUntil = 0; p.online = true; }
  return a;
}
/* Refus d'une mission : sans pénalité, la mission reste ouverte pour les autres partenaires. */
function declineMission(mid, pid, reason) {
  const p = byId(S.partners, pid), m = byId(S.missions, mid);
  if (!p || !m || m.status !== 'open') return { err: 'Cette mission n’est plus disponible.' };
  (p.declined ||= []).unshift({ id: mid, reason, ts: now() });
  return { ok: true };
}
function restoreMission(mid, pid) {
  const p = byId(S.partners, pid); p.declined = (p.declined || []).filter(x => x.id !== mid);
}
/* Retrait : le montant disponible est le net des 30 derniers jours moins les retraits déjà demandés. */
function payoutAvailable(p) {
  const since = now() - 30 * 86400000;
  return Math.max(0, p.earn.filter(e => e.ts > since).reduce((s, e) => s + e.net, 0) - S.payouts.filter(x => x.partnerId === p.id && x.ts > since).reduce((s, x) => s + x.amount, 0));
}
function requestPayout(pid, amount, method) {
  const p = byId(S.partners, pid);
  if (!(amount >= 5000)) return { err: 'Le retrait minimum est de 5 000 FCFA.' };
  if (amount > payoutAvailable(p)) return { err: 'Montant supérieur à votre solde disponible.' };
  const x = { id: seq('PO'), partnerId: pid, amount, method, ts: now(), status: 'pending' };
  S.payouts.unshift(x); audit(`Demande de retrait ${x.id} : ${amount} FCFA`, p.name);
  notify('partner:' + pid, 'Retrait en traitement', `${x.id} : ${fcfa(amount)} vers ${method}. Délai habituel : 24 h.`, 'info');
  return { ok: true, x };
}
/* Location : demande avec choix de formule, annulation tant que l'agence n'a pas répondu. */
function requestRental(pid, motoId, plan) {
  if (S.rentals.some(r => r.partnerId === pid && r.status !== 'ended')) return { err: 'Vous avez déjà un dossier de location en cours.' };
  const r = { id: seq('LO'), partnerId: pid, motoId, plan, start: now(), status: 'pending', nextDue: now() + (plan === 'semaine' ? 7 : 1) * 86400000, paid: 0 };
  S.rentals.unshift(r); notify('partner:' + pid, 'Demande de location envoyée', `${r.id} : l’agence vous répond sous 24 h.`, 'info'); return { ok: true, r };
}
function cancelRental(rid) { const r = byId(S.rentals, rid); if (r && r.status === 'pending') r.status = 'ended'; }

/* ---- Client : opérations ajoutées ---- */
/* Portefeuille Zen Client (simulé). 1 Zen = 50 FCFA. Données créées à la demande, par client, dans S.cwallet. */
const ZEN_FCFA = 50;
const zenOfPrice = p => Math.ceil(p / ZEN_FCFA);
function walletOf(id) {
  S.cwallet = S.cwallet || {};
  if (!S.cwallet[id]) {
    const t = now(), d = 86400000, mv = [];
    if (id === 'C-01') {
      const done = S.missions.filter(m => m.clientId === id && m.status === 'done');
      const ref = i => (done[i] ? done[i].id : 'GZ-1000');
      mv.push({ id: 'ZW-4', ts: t - 2 * d, kind: 'out', label: 'Course payée en Zen', ref: ref(0), zen: 28, method: 'Portefeuille Zen' },
        { id: 'ZW-3', ts: t - 5 * d, kind: 'out', label: 'Course payée en Zen', ref: ref(1), zen: 12, method: 'Portefeuille Zen' },
        { id: 'ZW-2', ts: t - 8 * d, kind: 'in', label: 'Recharge', zen: 200, fcfa: 10000, method: 'Orange Money' },
        { id: 'ZW-1', ts: t - 30 * d, kind: 'in', label: 'Bonus de bienvenue', zen: 20, method: 'GOZEN offert' });
    }
    S.cwallet[id] = { moves: mv };
  }
  return S.cwallet[id];
}
const walletBalance = id => walletOf(id).moves.reduce((s, x) => s + (x.kind === 'in' ? x.zen : -x.zen), 0);
function walletTopup(id, zenAmt, methodKey) {
  const w = walletOf(id); const fcfa = zenAmt * ZEN_FCFA;
  if (!(zenAmt > 0) || !PAYMENTS[methodKey]) return { err: 'Choisissez un montant et un moyen de paiement.' };
  const mv = { id: seq('ZW'), ts: now(), kind: 'in', label: 'Recharge', zen: zenAmt, fcfa, method: PAYMENTS[methodKey].name };
  w.moves.unshift(mv);
  notify('client:' + id, 'Recharge confirmée', `${fmt(zenAmt)} Zen ajoutés à votre portefeuille (${fmt(fcfa)} FCFA, simulé).`, 'ok');
  return { ok: true, mv };
}
function walletPay(id, m) {
  const need = zenOfPrice(m.price);
  if (walletBalance(id) < need) return { err: 'Solde Zen insuffisant.' };
  walletOf(id).moves.unshift({ id: seq('ZW'), ts: now(), kind: 'out', label: 'Course payée en Zen', ref: m.id, zen: need, method: 'Portefeuille Zen' });
  return { ok: true };
}

/* ---- Control : opérations ajoutées ---- */
/* Postes de travail et accueil physique (simulés). Chaque fonction modifie S en une seule fois,
   journalise l'action et renvoie { err } ou l'objet modifié. L'interface appelle ensuite commit(). */
const DESK_REASONS = { insc_client: 'Inscription client', insc_partner: 'Inscription partenaire', assist: 'Assistance compte', docs: 'Documents', claim: 'Réclamation', pay: 'Paiement (simulé)', trip: 'Question course ou livraison', wallet: 'Portefeuille', rental: 'Location', other: 'Autre' };
const DESK_PRIO = { normal: ['Normale', 'off', 0], prio: ['Prioritaire', 'warn', 1], urgent: ['Urgente', 'bad', 2] };
const DESK_ISSUE = { solved: 'Demande réglée', routed: 'Orienté vers un autre service', later: 'À revoir (rendez-vous donné)', gone: 'Client parti sans attendre' };
const POST_FN = { accueil: 'Accueil', dossiers: 'Dossiers partenaires', caisse: 'Caisse et Zen', support: 'Réclamations et support', colis: 'Colis et dépôts', location: 'Motos et locations' };

function deskOrder(a, b) { return (DESK_PRIO[b.prio][2] - DESK_PRIO[a.prio][2]) || (a.ts - b.ts); }
function deskWaiting(agency) { return (S.visits || []).filter(v => v.agency === agency && v.status === 'waiting').sort(deskOrder); }
/* attente simulée : 5 minutes par personne devant soi, divisées par le nombre de postes ouverts */
function deskWaitEst(v) {
  const open = Math.max(1, (S.posts || []).filter(p => p.agency === v.agency && p.status === 'active' && p.agentId).length);
  const ahead = deskWaiting(v.agency).filter(x => deskOrder(x, v) < 0).length;
  return Math.max(2, Math.round((ahead + 1) * 5 / Math.min(open, 3)));
}
function deskCheckIn(d, actor) {
  S.visits ||= [];
  const reason = DESK_REASONS[d.reason] ? d.reason : 'other'; const prio = DESK_PRIO[d.prio] ? d.prio : 'normal';
  const name = String(d.name || '').trim(); if (!name) return { err: 'Indiquez ou choisissez la personne présente.' };
  const todayN = S.visits.filter(v => v.agency === d.agency && new Date(v.ts).toDateString() === new Date().toDateString()).length + 1;
  const v = { id: seq('AC'), no: (d.kind === 'partner' ? 'P-' : 'C-') + String(todayN).padStart(3, '0'), agency: d.agency, kind: d.kind === 'partner' ? 'partner' : 'client', personId: d.personId || null, name, reason, prio, ts: now(), status: 'waiting', by: actor.name, post: null, log: [{ s: 'waiting', ts: now(), who: actor.name }] };
  S.visits.unshift(v); v.est = deskWaitEst(v);
  audit(`Arrivée enregistrée, ticket ${v.no} (${DESK_REASONS[reason]})`, name);
  return v;
}
function deskTake(id, postId, actor) {
  const v = byId(S.visits || [], id), p = byId(S.posts || [], postId);
  if (!v || !p) return { err: 'Ticket ou poste introuvable.' };
  if (p.agency !== v.agency) return { err: 'Ce poste appartient à une autre agence.' };
  if (p.status !== 'active') return { err: 'Ce poste est désactivé.' };
  if (!['waiting', 'escalated'].includes(v.status)) return { err: 'Ce ticket est déjà pris en charge ou clôturé.' };
  if (S.visits.some(x => x.status === 'serving' && x.post === p.id)) return { err: 'Ce poste est déjà occupé par un autre ticket.' };
  v.status = 'serving'; v.post = p.id; v.startedTs = now(); v.servedBy = actor.name; v.log.push({ s: 'serving', ts: now(), who: actor.name, post: p.name });
  if (v.reason === 'claim' && !v.ticketId) { const t = { id: seq('TK'), type: 'reclamation', from: v.kind, who: v.name, missionId: '—', subject: 'Réclamation déposée à l’accueil (ticket ' + v.no + ')', status: 'progress', ts: now(), agent: actor.name, agency: v.agency }; S.tickets.unshift(t); v.ticketId = t.id; }
  audit(`Ticket ${v.no} pris en charge au ${p.name}`, v.name);
  return v;
}
function deskEscalate(id, note, actor) {
  const v = byId(S.visits || [], id); if (!v) return { err: 'Ticket introuvable.' };
  if (v.status !== 'serving') return { err: 'Seul un ticket en cours de traitement peut être transmis.' };
  if (!String(note || '').trim()) return { err: 'Le motif de transmission est obligatoire.' };
  const ag = byId(S.agencies, v.agency); const to = ag ? ag.manager : 'Responsable d’agence';
  v.status = 'escalated'; v.post = null; v.escalation = { by: actor.name, to, note: String(note).trim(), ts: now() }; v.log.push({ s: 'escalated', ts: now(), who: actor.name });
  audit(`Ticket ${v.no} transmis à ${to} : ${v.escalation.note}`, v.name);
  return v;
}
function deskClose(id, issue, note, actor) {
  const v = byId(S.visits || [], id); if (!v) return { err: 'Ticket introuvable.' };
  if (v.status === 'closed') return { err: 'Ticket déjà clôturé.' };
  if (!DESK_ISSUE[issue]) return { err: 'Choisissez l’issue de la visite.' };
  v.status = 'closed'; v.closedTs = now(); v.issue = issue; v.note = String(note || '').trim(); v.closedBy = actor.name; v.receipt = seq('RA'); v.log.push({ s: 'closed', ts: now(), who: actor.name });
  if (v.ticketId) { const t = byId(S.tickets, v.ticketId); if (t && t.status !== 'closed' && issue === 'solved') { t.status = 'closed'; t.agent = actor.name; } }
  audit(`Ticket ${v.no} clôturé : ${DESK_ISSUE[issue]} (reçu ${v.receipt})`, v.name);
  return v;
}
function postSave(d, actor) {
  S.posts ||= [];
  const name = String(d.name || '').trim(); if (!name) return { err: 'Donnez un nom au poste.' };
  if (!byId(S.agencies, d.agency)) return { err: 'Choisissez une agence.' };
  if (!POST_FN[d.fn]) return { err: 'Choisissez une fonction.' };
  if (!/^\d{1,2}:\d{2}$/.test(d.from || '') || !/^\d{1,2}:\d{2}$/.test(d.to || '')) return { err: 'Horaires invalides (exemple 07:30).' };
  if (S.posts.some(p => p.agency === d.agency && p.id !== d.id && p.name.toLowerCase() === name.toLowerCase())) return { err: 'Un poste porte déjà ce nom dans cette agence.' };
  const agent = d.agentId ? (S.staff || []).find(x => x.id === d.agentId) : null;
  if (d.agentId && (!agent || agent.agency !== d.agency)) return { err: 'L’agent doit appartenir à la même agence que le poste.' };
  let p = d.id && byId(S.posts, d.id); const isNew = !p;
  if (isNew) { p = { id: 'PO-' + d.agency.slice(3) + '-' + String(S.posts.filter(x => x.agency === d.agency).length + 1 + Math.floor(Math.random() * 90)), agency: d.agency, status: 'active' }; S.posts.push(p); }
  Object.assign(p, { name, fn: d.fn, hours: `${d.from} – ${d.to}`, agentId: agent ? agent.id : null, queue: d.fn });
  audit(isNew ? 'Poste de travail créé' : 'Poste de travail modifié', `${name} · ${byId(S.agencies, p.agency).name}${agent ? ' · ' + agent.name : ''}`);
  return p;
}
function postToggle(id) {
  const p = byId(S.posts || [], id); if (!p) return { err: 'Poste introuvable.' };
  if (p.status === 'active' && (S.visits || []).some(v => v.status === 'serving' && v.post === p.id)) return { err: 'Ce poste traite un ticket : clôturez ou transmettez-le d’abord.' };
  p.status = p.status === 'active' ? 'off' : 'active';
  audit(p.status === 'active' ? 'Poste de travail réactivé' : 'Poste de travail désactivé', `${p.name} · ${byId(S.agencies, p.agency).name}`);
  return p;
}
function postAssign(id, agentId) {
  const p = byId(S.posts || [], id); if (!p) return { err: 'Poste introuvable.' };
  const agent = agentId ? (S.staff || []).find(x => x.id === agentId) : null;
  if (agentId && (!agent || agent.agency !== p.agency)) return { err: 'L’agent doit appartenir à la même agence que le poste.' };
  p.agentId = agent ? agent.id : null;
  audit('Poste de travail réaffecté', `${p.name} · ${agent ? agent.name : 'aucun agent'}`);
  return p;
}
