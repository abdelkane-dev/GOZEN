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
  if (tickN % 6 === 0) for (const p of S.partners) if (p.online && !activeOf(p.id)) { const z = ZONES[p.zone]; p.pos.x = clamp(p.pos.x + (Math.random() - .5) * 14, z.x - 70, z.x + 70); p.pos.y = clamp(p.pos.y + (Math.random() - .5) * 14, z.y - 55, z.y + 55); p.lastGps = now(); }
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
    const p = posOf(m), r = remainingKm(m);
    $$(`[data-mk="${m.id}"],[data-mk="${m.partnerId}"]`).forEach(el => el.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`));
    $$(`[data-eta="${m.id}"]`).forEach(el => el.textContent = etaMin(r) + ' min');
    $$(`[data-km="${m.id}"]`).forEach(el => el.textContent = km(r));
    $$(`[data-prog="${m.id}"]`).forEach(el => el.style.width = Math.round(m.progress * 100) + '%');
  }
  for (const p of S.partners) if (p.online && !activeOf(p.id)) $$(`[data-mk="${p.id}"]`).forEach(el => el.setAttribute('transform', `translate(${p.pos.x.toFixed(1)} ${p.pos.y.toFixed(1)})`));
  $$('[data-gps]').forEach(el => el.textContent = 'il y a ' + (1 + (tickN % 5)) + ' s');
}
