/* GOZEN maquette — « backend » simulé : opérations métier atomiques partagées par Client, Partner et Control.
   Dans le vrai produit, ces fonctions deviennent des services Django (transaction.atomic + select_for_update).
   Les opérations d'argent passent par js/api.js (table OPS_API en fin de fichier), seule couche à brancher sur le vrai serveur. */
'use strict';

const ACTIVE = ['accepted', 'to_pickup', 'at_pickup', 'picked', 'delivering', 'at_dest'];
const STAGE_LABEL = { open: 'Recherche d’un pilote', accepted: 'Mission acceptée', to_pickup: 'En route vers la collecte', at_pickup: 'Arrivé à la collecte', picked: 'Prise en charge effectuée', delivering: 'En livraison', at_dest: 'Arrivé à destination', done: 'Terminée', cancelled: 'Annulée' };
/* mission en cours d'un pilote : lue par l'index p.cur (accès direct), repli sur la recherche pour les anciennes données */
const activeOf = pid => { const p = byId(S.partners, pid); if (p && p.cur !== undefined) { const m = p.cur && byId(S.missions, p.cur); if (m && m.partnerId === pid && ACTIVE.includes(m.status)) return m; if (!p.cur) return undefined; } return S.missions.find(m => m.partnerId === pid && ACTIVE.includes(m.status)); };
/* prévenir seulement les pilotes proches (15 au plus), jamais tout le réseau : indispensable à grande échelle */
/* index géographique (grille) pour les grandes flottes : on ne parcourt que les cases proches au lieu de tous les pilotes */
const NP_GRID = new WeakMap(), NP_CELL = 10; const npKey = (cx, cy) => cx * 100003 + cy;
function npGrid(arr) { let g = NP_GRID.get(arr); if (g && g.len === arr.length && Date.now() - g.at < 5000) return g;
  const cell = arr.length >= 200000 ? 3 : NP_CELL; /* flotte très dense : cases plus fines */
  g = { cell, len: arr.length, at: Date.now(), cells: new Map(), in: new WeakSet(), minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9 };
  for (const p of arr) { const cx = Math.floor((p.pos?.x ?? 0) / cell), cy = Math.floor((p.pos?.y ?? 0) / cell), k = npKey(cx, cy); let c = g.cells.get(k); if (!c) g.cells.set(k, c = []); c.push(p); g.in.add(p);
    if (cx < g.minX) g.minX = cx; if (cx > g.maxX) g.maxX = cx; if (cy < g.minY) g.minY = cy; if (cy > g.maxY) g.maxY = cy; }
  NP_GRID.set(arr, g); return g; }
function npBack(p) { const g = NP_GRID.get(S.partners); if (!g || g.in.has(p)) return; const k = npKey(Math.floor((p.pos?.x ?? 0) / g.cell), Math.floor((p.pos?.y ?? 0) / g.cell)); let c = g.cells.get(k); if (!c) g.cells.set(k, c = []); c.push(p); g.in.add(p); }
function nearPilots(zoneKey, n = 15) { const z = ZONES[zoneKey] || {}; const zx = z.x ?? 0, zy = z.y ?? 0; const d = p => ((p.pos?.x ?? 0) - zx) ** 2 + ((p.pos?.y ?? 0) - zy) ** 2;
  if (S.partners.length >= 2000) { const g = npGrid(S.partners); const ox = Math.floor(zx / g.cell), oy = Math.floor(zy / g.cell); const out = [];
    const span = Math.max(ox - g.minX, g.maxX - ox, oy - g.minY, g.maxY - oy);
    for (let r = 0; r <= span; r++) {
      for (let cx = ox - r; cx <= ox + r; cx++) for (let cy = oy - r; cy <= oy + r; cy += (cx === ox - r || cx === ox + r || !r) ? 1 : 2 * r) { const c = g.cells.get(npKey(cx, cy)); if (!c) continue;
        for (let i = c.length - 1; i >= 0; i--) { const p = c[i]; if (p.status !== 'active' || !p.online || p.cur) { c[i] = c[c.length - 1]; c.pop(); g.in.delete(p); continue; } const v = d(p); if (out.length < n) { out.push([v, p]); if (out.length === n) out.sort((a, b) => a[0] - b[0]); } else if (v < out[n - 1][0]) { let j = n - 1; while (j > 0 && out[j - 1][0] > v) { out[j] = out[j - 1]; j--; } out[j] = [v, p]; } } } /* un pilote occupé sort de l'index ; il y revient quand il est libre (npBack) */
      if (out.length >= n && out[n - 1][0] <= (r * g.cell) ** 2) break; /* la case suivante est forcément plus loin que les n trouvés */
    }
    out.sort((a, b) => a[0] - b[0]); return out.slice(0, n).map(x => x[1]); }
  const out = []; for (const p of S.partners) { if (p.status !== 'active' || !p.online || p.cur) continue; const v = d(p); if (out.length < n) { out.push([v, p]); out.sort((a, b) => a[0] - b[0]); } else if (v < out[n - 1][0]) { out[n - 1] = [v, p]; out.sort((a, b) => a[0] - b[0]); } } return out.map(x => x[1]); }
const cid = () => S.ui.client.current;
const client = () => byId(S.clients, cid());

function createOrder(d) {
  const q = quote(d.service, d.from, d.to, d.veh, d.promo || '');
  const urgent = d.service === 'express';
  /* Espèces : le client paie le pilote en main propre, rien n'est conservé par GOZEN.
     La commission GOZEN est alors prélevée sur les Zen du pilote (modèle Heetch). */
  const cash = d.pay === 'cash'; const com = commissionFor(q.total);
  const m = {
    id: seq('GZ'), service: d.service, from: d.from, to: d.to, km: q.km, price: q.total, zenCost: zenCostFor(q.km, urgent) + (cash ? Math.ceil(com / S.settings.zenValue) : 0), commission: com, feeIn: cash ? 0 : dcashFee(q.total), escrow: cash ? 'cash' : 'held', cash,
    priority: urgent ? 'urgent' : 'normal', vehicle: d.veh, status: 'open', clientId: d.clientId || cid(), partnerId: null, createdAt: now(), otp: code4(), payment: d.pay,
    note: d.note || '', recipient: { name: d.recName || '', phone: d.recPhone || '' }, size: d.size, budget: d.budget || '', progress: 0, log: [{ s: 'open', ts: now() }], proof: {}, chat: [], promo: q.promo, discount: q.disc,
  };
  S.missions.unshift(m);
  if (cash) notify('client:' + m.clientId, 'Commande confirmée', `Vous paierez ${fcfa(m.price)} en espèces au pilote, à l’arrivée.`, 'ok');
  else {
    S.tx.unshift({ id: seq('TX'), ts: now(), type: 'order_pay', clientId: m.clientId, fcfa: m.price, fee: m.feeIn, method: PAYMENTS[d.pay].name + ' · LigdiCash', ref: m.id, note: 'Conservé par GOZEN (séquestre)', status: 'ok' });
    notify('client:' + m.clientId, 'Paiement reçu et protégé', `${fcfa(m.price)} conservés par GOZEN. Versés au pilote seulement quand la mission est terminée, sinon remboursés.`, 'ok');
  }
  for (const p of nearPilots(m.from)) notify('partner:' + p.id, 'Nouvelle mission disponible', `${m.id} · ${zoneName(m.from)} vers ${zoneName(m.to)} · ${zen(m.zenCost)}`, 'info');
  return m;
}

function acceptMission(mid, pid, auto = false) {
  const m = byId(S.missions, mid), p = byId(S.partners, pid);
  if (!m || m.status !== 'open') return { err: 'Cette mission vient d’être attribuée à un autre pilote.' };
  if (p.status !== 'active') return { err: 'Votre compte doit être activé en agence avant de prendre des missions.' };
  if (!p.online) return { err: 'Passez en ligne pour accepter une mission.' };
  if (activeOf(pid)) return { err: 'Terminez votre mission en cours avant d’en accepter une autre.' };
  if (zenAvail(p) < m.zenCost) return { err: 'insufficient', need: m.zenCost - zenAvail(p) };
  // Verrou de la mission + réservation des Zen : les deux changent ensemble ou pas du tout.
  m.status = 'accepted'; m.partnerId = pid; m.auto = auto; m.progress = 0; m.acceptedAt = now();
  m.start = { x: p.pos.x, y: p.pos.y }; m.log.push({ s: 'accepted', ts: now() });
  p.reserved += m.zenCost; p.cur = m.id;
  S.tx.unshift({ id: seq('TX'), ts: now(), type: 'zen_reserve', partnerId: pid, zen: m.zenCost, ref: m.id, status: 'ok' });
  notify('client:' + m.clientId, 'Pilote trouvé', `${p.name} a accepté votre commande ${m.id}.`, 'ok');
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
    at_dest: [`${p.first} est arrivé à destination`, person ? 'Confirmez votre arrivée.' : 'Montrez votre QR GOZEN au pilote quand le colis est dans vos mains.'],
  }[st];
  if (msg) notify('client:' + m.clientId, msg[0], msg[1], 'info', st === 'at_dest' ? 'sms' : 'push');
}

function completeMission(m) {
  if (!m || !ACTIVE.includes(m.status) || !m.partnerId) return; /* verrou : une mission n'est terminée et payée qu'une fois */
  const p = byId(S.partners, m.partnerId);
  m.status = 'done'; m.doneAt = now(); m.log.push({ s: 'done', ts: now() });
  // consommation définitive : les Zen réservés sortent du solde
  p.reserved = Math.max(0, p.reserved - m.zenCost); p.zen -= m.zenCost; if (p.cur === m.id) { p.cur = null; npBack(p); }
  S.tx.unshift({ id: seq('TX'), ts: now(), type: 'zen_consume', partnerId: p.id, zen: m.zenCost, ref: m.id, status: 'ok' });
  m.escrow = m.cash ? 'cash_paid' : 'released'; m.releasedAt = now();
  const owed = debtLeft(p.id); const hold = owed ? Math.min(owed, Math.round(pilotNet(m) * PENALTY_HOLD / 25) * 25) : 0;
  p.earn.push({ ts: now(), gross: m.price, commission: m.commission, fee: m.feeIn || 0, net: pilotNet(m), withheld: hold, zen: m.zenCost, ref: m.id, cash: !!m.cash });
  if (hold) debtRepay(p.id, hold, 'Retenue sur gains ' + m.id);
  if (m.cash) S.tx.unshift({ id: seq('TX'), ts: now(), type: 'order_cash', partnerId: p.id, clientId: m.clientId, fcfa: m.price, ref: m.id, method: 'Espèces', note: `Encaissé par le pilote · commission GOZEN ${fcfa(m.commission)} payée en Zen`, status: 'ok' });
  else S.tx.unshift({ id: seq('TX'), ts: now(), type: 'escrow_release', partnerId: p.id, fcfa: pilotNet(m), ref: m.id, note: `Commission GOZEN ${fcfa(m.commission)} · frais LigdiCash ${fcfa(m.feeIn || 0)}`, status: 'ok' });
  p.missions++; p.points += 10;
    const c = byId(S.clients, m.clientId); const pts = Math.floor(m.price / 100);
  if (c) { c.points += pts; c.orders++; m.pointsEarned = pts; }
  notify('client:' + m.clientId, SERVICES[m.service].person ? 'Vous êtes arrivé' : 'Livraison effectuée', `${m.id} terminée à ${hhmm(now())}. +${pts} points fidélité.`, 'ok', 'sms');
  notify('partner:' + p.id, 'Mission terminée', `${m.id} · ${fcfa(pilotNet(m))} versés dans votre portefeuille · ${zen(m.zenCost)} consommés`, 'ok');
}

function cancelMission(m, by, reason) {
  if (!m || ['done', 'cancelled'].includes(m.status)) return;
  if (m.partnerId) {
    const p = byId(S.partners, m.partnerId);
    p.reserved = Math.max(0, p.reserved - m.zenCost); if (p.cur === m.id) { p.cur = null; npBack(p); }
    S.tx.unshift({ id: seq('TX'), ts: now(), type: 'zen_release', partnerId: p.id, zen: m.zenCost, ref: m.id, note: 'Annulation : ' + by, status: 'ok' });
    notify('partner:' + p.id, 'Mission annulée', `${m.id} annulée (${by}). ${zen(m.zenCost)} vous sont rendus.`, 'warn');
  }
  m.status = 'cancelled'; m.cancelBy = by; m.cancelReason = reason || ''; m.log.push({ s: 'cancelled', ts: now() });
  // Règle de remboursement : le client qui annule récupère le prix moins les frais LigdiCash (déjà perçus par l'agrégateur).
  // Si l'annulation vient du pilote, le client est remboursé en entier et le pilote supporte les frais (pénalité).
  // Si GOZEN annule, GOZEN rembourse en entier et absorbe les frais.
  if (m.cash) notify('client:' + m.clientId, 'Commande annulée', `${m.id}${by !== 'client' ? ' : ' + (reason || 'annulée par GOZEN') : ''}. Paiement en espèces : rien n’a été débité.`, 'info');
  else if (m.escrow !== 'refunded') {
    const fee = m.feeIn ?? dcashFee(m.price); const amt = by === 'client' ? m.price - fee : m.price;
    m.escrow = 'refunded'; m.refundedAt = now(); m.refund = amt; m.refundFee = by === 'client' ? fee : 0;
    S.tx.unshift({ id: seq('TX'), ts: now(), type: 'refund', clientId: m.clientId, fcfa: amt, method: payName(m.payment) + ' · LigdiCash', ref: m.id, note: by === 'client' ? `Frais LigdiCash non remboursables : ${fcfa(fee)}` : 'Mission non accomplie', status: 'ok' });
    if (by === 'pilote' && m.partnerId) pilotPenalty(m.partnerId, fee + dcashOutFee(m.price), m.id, 1, 'Annulation par le pilote : frais LigdiCash à sa charge', 'Système', true);
    notify('client:' + m.clientId, 'Commande annulée, vous êtes remboursé', `${m.id}${by !== 'client' ? ' : ' + (reason || 'annulée par GOZEN') : ''}. ${fcfa(amt)} retournés sur ${payName(m.payment)}${by === 'client' && fee ? ` (frais de paiement LigdiCash de ${fcfa(fee)} non remboursables)` : ''}.`, 'warn');
  }
}

function creditZen(pid, pack, method, by, ref) {
  const p = byId(S.partners, pid); const total = pack.zen;
  p.zen += total;
  S.tx.unshift({ id: seq('TX'), ts: now(), type: 'zen_buy', partnerId: pid, zen: total, fcfa: pack.price, method, by, ref: ref || seq('RC'), status: 'ok' });
  notify('partner:' + pid, 'Recharge confirmée', `${zen(total)} ajoutés (${fcfa(pack.price)}, ${method}).`, 'ok', 'sms');
  return S.tx[0];
}

/* ---------- argent : LigdiCash + séquestre GOZEN ----------
   Le client paie chaque prestation via LigdiCash (Orange Money, Moov Money, Wave, carte).
   GOZEN conserve l'argent jusqu'à la fin de la mission : versé au pilote si accomplie, sinon remboursé au client.
   LigdiCash prend un pourcentage au pay-in et au pay-out ; GOZEN prend sa commission seulement si la mission est accomplie.
   Les Zen ne servent qu'aux pilotes, pour accéder aux missions. Taux simulés, à confirmer avec LigdiCash. */
const dcashRate = k => (k === 'out' ? S.settings.dcashOut : S.settings.dcashIn) ?? (k === 'out' ? 0.01 : 0.02);
const dcashFee = price => Math.round(price * dcashRate('in') / 25) * 25;
const dcashOutFee = amount => Math.round(amount * dcashRate('out') / 25) * 25;
/* Pénalité pilote : quand un litige ou une annulation est à sa charge, GOZEN rembourse le client puis récupère
   la somme auprès du pilote, frais LigdiCash compris, étalée sur 1 à 6 mois. Retenue automatique de 30 % sur chaque gain. */
const PENALTY_HOLD = 0.3;
const debtsSeed = () => [{ id: 'PN-1001', partnerId: 'P-01', ref: 'LT-104', amount: 3050, refund: 3000, fee: 50, paid: 1200, months: 3, monthly: 1025, ts: now() - 20 * 86400000, due: now() + 70 * 86400000, reason: 'Litige : colis remis abîmé, client remboursé', by: 'Kadiatou Keïta', status: 'open' }];
const debtsOf = pid => (S.debts ||= debtsSeed()).filter(d => d.partnerId === pid);
const debtLeft = pid => debtsOf(pid).reduce((s, d) => s + Math.max(0, d.amount - d.paid), 0);
function pilotPenalty(pid, amount, ref, months, reason, by, raw) {
  const p = byId(S.partners, pid); if (!p || !(amount > 0)) return null;
  const fee = raw ? 0 : dcashOutFee(amount); const total = amount + fee; months = [1, 3, 6].includes(+months) ? +months : 3;
  const d = { id: seq('PN'), partnerId: pid, ref, amount: total, refund: amount, fee, paid: 0, months, monthly: Math.ceil(total / months / 25) * 25, ts: now(), due: now() + months * 30 * 86400000, reason, by, status: 'open' };
  (S.debts ||= debtsSeed()).unshift(d);
  S.tx.unshift({ id: seq('TX'), ts: now(), type: 'penalty', partnerId: pid, fcfa: total, ref, note: reason, status: 'ok' });
  notify('partner:' + pid, 'Pénalité à rembourser à GOZEN', `${ref} : ${fcfa(total)} sur ${months} mois (${fcfa(d.monthly)} par mois). 30 % de vos gains sont retenus jusqu’au solde.`, 'bad');
  audit(`Pénalité ${d.id} de ${fcfa(total)} (${reason})`, p.name, { name: by || 'Système GOZEN', role: 'admin' });
  return d;
}
function debtRepay(pid, amount, how) {
  let left = Math.round(amount); if (!(left > 0)) return { err: 'Montant invalide.' };
  if (left > debtLeft(pid)) return { err: 'Montant supérieur à la somme due.' };
  for (const d of debtsOf(pid).filter(d => d.status === 'open').reverse()) {
    const k = Math.min(left, d.amount - d.paid); d.paid += k; left -= k; if (d.paid >= d.amount) { d.status = 'paid'; d.paidAt = now(); }
    if (!left) break;
  }
  S.tx.unshift({ id: seq('TX'), ts: now(), type: 'debt_pay', partnerId: pid, fcfa: Math.round(amount), method: how, status: 'ok' });
  return { ok: true };
}
/* espèces : le pilote garde tout le prix en main, la commission est déjà payée en Zen */
const pilotNet = m => m.cash ? m.price : m.price - m.commission - (m.feeIn ?? dcashFee(m.price));
const escrowOf = m => m.escrow || (m.status === 'done' ? 'released' : m.status === 'cancelled' ? 'refunded' : 'held');
const ESCROW_TXT = { held: ['Conservé par GOZEN', 'warn', 'Versé au pilote seulement quand la mission est terminée. Sinon, remboursé.'], released: ['Versé au pilote', 'ok', 'Mission accomplie : le pilote a été payé.'], refunded: ['Remboursé', 'info', 'Mission non accomplie : l’argent est retourné sur votre compte.'], cash: ['Espèces au pilote', 'info', 'Vous payez le pilote en main propre, à l’arrivée.'], cash_paid: ['Payé en espèces', 'ok', 'Vous avez payé le pilote en main propre.'] };

/* ---------- simulation temps réel (GPS simulé, accéléré) ---------- */
let tickN = 0;
/* Suspensions temporaires : levées automatiquement à l'échéance, avec notification et trace dans le journal. */
function liftSuspensions() {
  let n = 0;
  for (const [list, pt] of [[S.partners, 'partner'], [S.clients, 'client']]) for (const u of list || []) {
    if (u.status === 'suspended' && u.suspendedUntil && now() >= u.suspendedUntil) {
      u.status = 'active'; u.suspendedUntil = 0; u.suspendReason = ''; u.note = ''; n++;
      notify(pt + ':' + u.id, 'Suspension levée', 'Votre compte est de nouveau actif. Merci de respecter la charte GOZEN.', 'ok', 'sms');
      audit('Suspension levée automatiquement (échéance atteinte)', u.name, { name: 'Système GOZEN', role: 'system' });
    }
  }
  return n;
}
function tick() {
  if (liftSuspensions()) commit();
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
        else { m.proof = { pickupPhoto: true, dropPhoto: true, qr: true, qrBy: 'pilot', signName: m.recipient.name || 'Destinataire' }; completeMission(m); }
      }
    }
  }
  // dérive GPS des pilotes en ligne sans mission (toutes les ~2 s)
  if (tickN % 6 === 0) for (const p of S.partners) if (p.online && !activeOf(p.id)) { const z = ZONES[p.zone]; const nx = clamp(p.pos.x + (Math.random() - .5) * 12, z.x - 60, z.x + 60), ny = clamp(p.pos.y + (Math.random() - .5) * 12, z.y - 45, z.y + 45); if (bankOf({ x: nx, y: ny }) === z.bank) { p.pos.x = nx; p.pos.y = ny; } p.lastGps = now(); }
  // la marketplace vit : une nouvelle mission de démo toutes les ~45 s
  if (tickN % 150 === 0 && S.missions.filter(m => m.status === 'open').length < 8) spawnMission();
  // flotte de démo : des pilotes simulés gardent ~5 courses en cours pour animer la carte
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
/* Refus d'une mission : sans pénalité, la mission reste ouverte pour les autres pilotes. */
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
  return Math.max(0, p.earn.filter(e => e.ts > since && !e.cash).reduce((s, e) => s + e.net - (e.withheld || 0), 0) /* espèces : déjà dans la poche du pilote */ - S.payouts.filter(x => x.partnerId === p.id && x.ts > since).reduce((s, x) => s + x.amount, 0));
}
function requestPayout(pid, amount, method) {
  const p = byId(S.partners, pid);
  if (!(amount >= 5000)) return { err: 'Le retrait minimum est de 5 000 FCFA.' };
  if (amount > payoutAvailable(p)) return { err: 'Montant supérieur à votre solde disponible.' };
  const fee = dcashOutFee(amount);
  const x = { id: seq('PO'), partnerId: pid, amount, fee, net: amount - fee, method, ts: now(), status: 'pending' };
  S.payouts.unshift(x); audit(`Demande de retrait ${x.id} : ${amount} FCFA`, p.name);
  notify('partner:' + pid, 'Retrait en traitement', `${x.id} : ${fcfa(amount - fee)} reçus sur ${method} (frais LigdiCash ${fcfa(fee)}). Délai habituel : 24 h.`, 'info');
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
const DESK_REASONS = { insc_client: 'Inscription client', insc_partner: 'Inscription pilote', assist: 'Assistance compte', docs: 'Documents', claim: 'Réclamation', pay: 'Paiement (simulé)', trip: 'Question course ou livraison', wallet: 'Portefeuille', rental: 'Location', other: 'Autre' };
const DESK_PRIO = { normal: ['Normale', 'off', 0], prio: ['Prioritaire', 'warn', 1], urgent: ['Urgente', 'bad', 2] };
const DESK_ISSUE = { solved: 'Demande réglée', routed: 'Orienté vers un autre service', later: 'À revoir (rendez-vous donné)', gone: 'Client parti sans attendre' };
const POST_FN = { accueil: 'Accueil', dossiers: 'Dossiers pilotes', caisse: 'Caisse et Zen', support: 'Réclamations et support', colis: 'Colis et dépôts', location: 'Motos et locations' };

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
  const ag = byId(S.agencies, v.agency); let to = ag ? ag.manager : 'Responsable d’agence';
  if (to === actor.name) { const other = (S.staff || []).find(x => x.agency === v.agency && x.active && x.name !== actor.name && x.profile === 'lead'); to = other ? other.name : 'Support central GOZEN'; } // jamais vers soi-même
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

/* ===== Partner profil : données et opérations du profil pilote (simulées) ===== */
const PDOCS = { cni: 'Carte nationale d’identité', permis: 'Permis de conduire', carte_grise: 'Carte grise', assurance: 'Assurance du véhicule', casier: 'Casier judiciaire', photo: 'Photo d’identité' };
const PTRAIN = [['secu', 'Sécurité routière', 6, 'Casque, vitesse, conduite de nuit'], ['service', 'Service client', 5, 'Accueil, politesse, situations difficiles'], ['livr', 'Livraison', 4, 'Colis fragiles, preuve de livraison']];
const PHELP = { accident: 'Accident', absent: 'Client absent', colis: 'Colis endommagé', paiement: 'Paiement manquant', bloque: 'Compte bloqué' };
function pProfOf(p) {
  if (p.prof) return p.prof;
  const d = 86400000, t = now(), dt = ts => ts;
  const docs = {}; const st0 = { cni: ['valid', 300], permis: ['valid', 540], carte_grise: ['valid', 200], assurance: ['renew', 18], casier: ['expired', -12], photo: ['valid', 700] };
  Object.keys(PDOCS).forEach(k => { const [s, n] = st0[k]; const ds = p.docs && p.docs[k]; docs[k] = { st: ds && ds !== 'valid' && ds !== 'renew' && k !== 'casier' ? ds : s, exp: t + n * d }; });
  const names = (p.name || 'Pilote').split(' ');
  // données de démo propres à chaque pilote (dérivées de son identifiant)
  const h = [...String(p.id)].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7); const pick = (arr, k = 0) => arr[(h >> k) % arr.length];
  const QUART = ['Hamdallaye ACI', 'Badalabougou', 'Faladié', 'Kalaban Coura', 'Lafiabougou', 'Magnambougou', 'Djélibougou', 'Sébénikoro'];
  const EMERG = [['Fanta Diarra', 'Épouse'], ['Oumar Traoré', 'Frère'], ['Mariam Coulibaly', 'Sœur'], ['Bakary Keïta', 'Père'], ['Assitan Sidibé', 'Mère'], ['Salif Konaté', 'Cousin']];
  const REV = [['Aminata', 5, 'Très ponctuel, colis bien protégé.'], ['Ibrahim', 5, 'Poli et rapide, merci.'], ['Kadiatou', 4, 'Bonne livraison, un peu de retard sur la fin.'], ['Seydou', 5, 'Il a appelé avant d’arriver. Parfait.'], ['Fatoumata', 4, 'Conduite prudente, je recommande.'], ['Moussa', 5, 'Très aimable, course agréable.'], ['Awa', 3, 'Correct, il a cherché l’adresse un moment.'], ['Boubacar', 5, 'Rapide et professionnel.']];
  const em = pick(EMERG, 3); const off = h % REV.length;
  p.prof = {
    phone: p.phone, email: (names[0] + '.' + (names[1] || 'partner')).toLowerCase().replace(/[^a-z.]/g, '') + '@exemple.ml', birth: `${String(1 + h % 28).padStart(2, '0')}/${String(1 + (h >> 4) % 12).padStart(2, '0')}/${1985 + (h >> 6) % 15}`, addr: `Rue ${100 + (h >> 2) % 500}, ${pick(QUART, 5)}, Bamako`, lang: 'Français',
    emerg: [{ id: 'EC-1', name: em[0], rel: em[1], phone: `+223 ${pick(['66', '76', '70', '79'], 2)} ${String(10 + h % 89)} ${String(10 + (h >> 3) % 89)} ${String(10 + (h >> 7) % 89)}` }],
    docs, accept: [.84, .88, .91, .94, .97][h % 5], pin: { on: true }, bio: true, consent2: { offers: true, stats: false },
    pay: { method: pick(['Orange Money', 'Moov Money', 'Wave'], 1), number: String(p.phone || '').replace('+223 ', '') || '76 00 00 00' },
    vehicles: [{ id: 'V-1', brand: '', model: (p.vehicle && p.vehicle.model) || 'Jakarta JK125', plate: (p.vehicle && p.vehicle.plate) || '—', color: pick(['Rouge', 'Noire', 'Bleue', 'Grise', 'Blanche'], 4), year: 2017 + h % 7, insp: t + 40 * d }],
    reviews: [0, 1, 2, 3].map(i => { const r = REV[(off + i * 3) % REV.length]; return { who: r[0], r: r[1], text: r[2], ts: t - (1 + i * 2 + (h >> i) % 2) * d }; }),
    train: { secu: 2 + h % 3, service: (h >> 2) % 4, livr: (h >> 5) % 3 },
    devices: [{ id: 'D-1', name: 'Téléphone Android · Bamako', ts: t - 3600000, cur: true }, { id: 'D-2', name: 'Navigateur · Bamako', ts: t - 5 * d }, { id: 'D-3', name: 'Téléphone de secours', ts: t - 21 * d }],
  };
  return p.prof;
}
const pProfLevel = n => n >= 250 ? 'Platine' : n >= 100 ? 'Or' : n >= 50 ? 'Argent' : 'Bronze';
const pDocState = x => x.st === 'valid' && x.exp < now() ? 'expired' : (x.st === 'valid' && x.exp < now() + 30 * 86400000 ? 'renew' : x.st);
const pValidDmy = s => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s || '').trim()); if (!m) return false; const d = new Date(+m[3], +m[2] - 1, +m[1]); return d.getFullYear() === +m[3] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[1] && +m[3] > 1940 && d < new Date(); };
function pProfSave(p, d) {
  const f = pProfOf(p); const phone = String(d.phone || '').replace(/\D/g, '').replace(/^223/, '');
  if (phone.length !== 8) return { err: 'Le téléphone doit avoir 8 chiffres, par exemple 76 45 12 08.' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(d.email || '').trim())) return { err: 'Entrez un email valide, par exemple nom@exemple.ml.' };
  if (!pValidDmy(d.birth)) return { err: 'Date de naissance : écrivez JJ/MM/AAAA, par exemple 14/03/1994.' };
  if (!String(d.addr || '').trim()) return { err: 'Entrez votre adresse.' };
  Object.assign(f, { phone: '+223 ' + phone.replace(/(\d{2})(?=\d)/g, '$1 '), email: d.email.trim(), birth: d.birth.trim(), addr: d.addr.trim(), lang: d.lang || f.lang });
  audit('Profil pilote modifié', p.name, p.name); return f;
}
function pProfEmergency(p, d) {
  const f = pProfOf(p); const ph = String(d.phone || '').replace(/\D/g, '').replace(/^223/, '');
  if (!String(d.name || '').trim()) return { err: 'Entrez le nom du contact.' };
  if (ph.length !== 8) return { err: 'Le téléphone doit avoir 8 chiffres.' };
  if (f.emerg.length >= 3) return { err: 'Trois contacts au maximum.' };
  f.emerg.push({ id: seq('EC'), name: d.name.trim(), rel: (d.rel || 'Proche').trim(), phone: '+223 ' + ph.replace(/(\d{2})(?=\d)/g, '$1 ') }); return f;
}
function pProfEmergencyDel(p, id) { const f = pProfOf(p); f.emerg = f.emerg.filter(x => x.id !== id); return f; }
function pProfDocUpdate(p, k, photoTaken) {
  const f = pProfOf(p); if (!PDOCS[k]) return { err: 'Document inconnu.' };
  if (!photoTaken) return { err: 'Prenez d’abord la photo du document.' };
  f.docs[k].st = 'pending'; f.docs[k].exp = now() + 365 * 86400000; if (p.docs && k in p.docs) p.docs[k] = 'pending';
  notify('partner:' + p.id, 'Document envoyé', PDOCS[k] + ' : vérification par votre agence sous 24 h.', 'info'); audit('Document pilote mis à jour', PDOCS[k] + ' · ' + p.name, p.name); return f.docs[k];
}
function pProfPayAcct(p, method, number) {
  const n = String(number || '').replace(/\D/g, '').replace(/^223/, ''); if (n.length !== 8) return { err: 'Le numéro doit avoir 8 chiffres.' };
  if (!['Orange Money', 'Moov Money', 'Wave'].includes(method)) return { err: 'Choisissez un moyen de retrait.' };
  pProfOf(p).pay = { method, number: n.replace(/(\d{2})(?=\d)/g, '$1 ') }; audit('Compte de retrait modifié', method + ' · ' + p.name, p.name); return pProfOf(p).pay;
}
function pProfTrain(p, id) { const f = pProfOf(p); const t = PTRAIN.find(x => x[0] === id); if (!t) return { err: 'Module inconnu.' }; if (f.train[id] >= t[2]) return { err: 'Formation déjà terminée.' }; f.train[id]++; return f.train[id]; }
function pProfInspect(p, vid) { const v = pProfOf(p).vehicles.find(x => x.id === vid); if (!v) return { err: 'Véhicule introuvable.' }; v.insp = now() + 180 * 86400000; v.inspBooked = true; return v; }
function pProfPin(p, pin, pin2) {
  if (!/^\d{4}$/.test(String(pin || ''))) return { err: 'Le code PIN doit avoir 4 chiffres.' }; if (pin !== pin2) return { err: 'Les deux codes ne sont pas identiques.' };
  pProfOf(p).pin = { on: true, ts: now() }; audit('Code PIN pilote modifié', p.name, p.name); return true;
}
function pProfToggle(p, k) { const f = pProfOf(p); if (k === 'bio') f.bio = !f.bio; else if (k === 'pin') f.pin.on = !f.pin.on; else if (k === 'consent') p.consent = !p.consent; else f.consent2[k] = !f.consent2[k]; return f; }
function pProfDeviceOut(p, id) { const f = pProfOf(p); const d = f.devices.find(x => x.id === id); if (!d || d.cur) return { err: 'Cet appareil ne peut pas être déconnecté ici.' }; f.devices = f.devices.filter(x => x.id !== id); audit('Appareil déconnecté', d.name + ' · ' + p.name, p.name); return f; }
function pProfReport(p, kind, text) {
  if (!PHELP[kind]) return { err: 'Choisissez le type de problème.' };
  const t = { id: seq('TK'), type: 'incident', from: 'partner', who: p.name, missionId: '', subject: PHELP[kind] + (String(text || '').trim() ? ' : ' + String(text).trim().slice(0, 140) : ''), status: 'open', ts: now() };
  S.tickets.unshift(t); notify('partner:' + p.id, 'Signalement reçu', t.id + ' : ' + PHELP[kind] + '. Votre agence vous répond sous 24 h.', 'info'); return t;
}

/* ---------- profil Client : opérations simulées (aucune donnée réelle) ---------- */
const PROF_LANGS = { fr: 'Français', bm: 'Bambara', en: 'Anglais' };
const PROF_COLORS = ['#941F32', '#2D5A8C', '#18865B', '#7A4E9A', '#9A6B12', '#202A39'];
function profOf(id) {
  S.cprofile = S.cprofile || {}; const c = byId(S.clients, id || cid()); if (!c) return {};
  if (!S.cprofile[c.id]) {
    const parts = c.name.split(' '); const n = +c.id.slice(2) || 1; const recent = now() - c.joined < 30 * 86400000;
    S.cprofile[c.id] = {
      first: parts[0], last: parts.slice(1).join(' '), email: parts[0].toLowerCase().normalize('NFD').replace(/[^a-z]/g, '') + '.' + (parts[1] || 'client').toLowerCase().normalize('NFD').replace(/[^a-z]/g, '') + '@exemple.ml',
      dob: '', gender: '', lang: 'fr', color: '', idStatus: recent ? 'none' : 'verified', idDoc: 'Carte d’identité nationale', idDate: c.joined + 86400000,
      emerg: n === 1 ? [{ id: 'EM-1', name: 'Oumar Coulibaly', phone: '+223 66 20 11 47', rel: 'Frère' }] : [],
      bio: true, pin: '', loc: true, consent: { sms: false, email: true, partners: false }, biz: { on: false, name: '', nif: '' }, delAt: 0, exportAt: 0,
      devices: [{ id: 'DV-1', name: 'Ce téléphone', kind: 'Téléphone', place: 'Bamako, ACI 2000', ts: now(), here: true }, { id: 'DV-2', name: 'Tablette Samsung', kind: 'Tablette', place: 'Bamako, Badalabougou', ts: now() - 3 * 86400000 }, { id: 'DV-3', name: 'Navigateur Chrome', kind: 'Ordinateur', place: 'Kati', ts: now() - 19 * 86400000 }],
      logins: [{ ts: now() - 3600000, how: 'Face ID', ok: true, place: 'Bamako' }, { ts: now() - 2 * 86400000, how: 'Code SMS', ok: true, place: 'Bamako' }, { ts: now() - 5 * 86400000, how: 'Code SMS', ok: false, place: 'Lieu inconnu' }, { ts: now() - 9 * 86400000, how: 'Face ID', ok: true, place: 'Bamako' }],
    };
  }
  return S.cprofile[c.id];
}
function profileSave(d) {
  const c = client(), p = profOf(); const first = String(d.first || '').trim(), last = String(d.last || '').trim();
  if (!first || !last) return { err: 'Indiquez votre prénom et votre nom.' };
  const ph = String(d.phone || '').replace(/\D/g, '').replace(/^223/, '');
  if (ph.length !== 8) return { err: 'Le téléphone doit contenir 8 chiffres, sans l’indicatif +223.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(d.email || '').trim())) return { err: 'Cette adresse email n’est pas valide. Exemple : nom@exemple.ml' };
  const dob = String(d.dob || '').trim();
  if (dob) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dob); const dt = m && new Date(+m[3], +m[2] - 1, +m[1]);
    if (!m || dt.getDate() !== +m[1] || dt.getMonth() !== +m[2] - 1 || +m[3] < 1900 || dt > new Date()) return { err: 'Date de naissance invalide. Format attendu : JJ/MM/AAAA.' };
    if (new Date().getFullYear() - +m[3] < 16) return { err: 'GOZEN est réservé aux personnes de 16 ans et plus.' };
  }
  const old = c.name; c.name = first + ' ' + last; c.phone = '+223 ' + ph.replace(/(\d{2})(?=\d)/g, '$1 ');
  S.tickets.forEach(t => { if (t.from === 'client' && t.who === old) t.who = c.name; });
  Object.assign(p, { first, last, email: String(d.email).trim(), dob, gender: d.gender || '', lang: PROF_LANGS[d.lang] ? d.lang : 'fr' });
  notify('client:' + c.id, 'Profil mis à jour', 'Vos informations personnelles ont été enregistrées.', 'ok');
  return { ok: true };
}
function profileAvatar(color) { profOf().color = PROF_COLORS.includes(color) ? color : ''; return true; }
function idVerifySubmit(doc) {
  const p = profOf(); if (p.idStatus === 'verified' || p.idStatus === 'pending') return { err: 'Une vérification est déjà en cours ou terminée.' };
  p.idStatus = 'pending'; p.idDoc = doc || 'Carte d’identité nationale'; p.idDate = now();
  notify('client:' + cid(), 'Pièce reçue', 'Votre pièce d’identité est en cours de contrôle (simulé). Réponse sous 24 h.', 'info'); return { ok: true };
}
function emergencySave(d) {
  const p = profOf(); const name = String(d.name || '').trim(); const ph = String(d.phone || '').replace(/\D/g, '').replace(/^223/, '');
  if (!name) return { err: 'Indiquez le nom du contact.' };
  if (ph.length !== 8) return { err: 'Le numéro doit contenir 8 chiffres, sans l’indicatif +223.' };
  if (p.emerg.length >= 3) return { err: 'Vous pouvez enregistrer 3 contacts au maximum.' };
  if (p.emerg.some(e => e.phone.replace(/\D/g, '').endsWith(ph))) return { err: 'Ce numéro est déjà dans vos contacts.' };
  p.emerg.push({ id: seq('EM'), name, phone: '+223 ' + ph.replace(/(\d{2})(?=\d)/g, '$1 '), rel: String(d.rel || '').trim() || 'Proche' }); return { ok: true };
}
function emergencyRemove(id) { const p = profOf(); p.emerg = p.emerg.filter(e => e.id !== id); return true; }
function deviceSignOut(id) { const p = profOf(); const dv = p.devices.find(x => x.id === id); if (!dv || dv.here) return { err: 'Cet appareil est celui que vous utilisez.' }; p.devices = p.devices.filter(x => x.id !== id); notify('client:' + cid(), 'Appareil déconnecté', dv.name + ' n’a plus accès à votre compte.', 'info'); return { ok: true }; }
function devicesSignOutAll() { const p = profOf(); const n = p.devices.filter(x => !x.here).length; p.devices = p.devices.filter(x => x.here); return n; }
function pinSet(pin, again) {
  if (!/^\d{4}$/.test(pin || '')) return { err: 'Le code PIN doit contenir exactement 4 chiffres.' };
  if (pin !== again) return { err: 'Les deux codes ne sont pas identiques.' };
  if (/^(\d)\1{3}$/.test(pin) || pin === '1234' || pin === '0000') return { err: 'Code trop facile à deviner. Évitez 1234 ou quatre chiffres identiques.' };
  profOf().pin = pin; return { ok: true };
}
function profToggle(k, sub) { const p = profOf(); if (sub) p.consent[sub] = !p.consent[sub]; else p[k] = !p[k]; return true; }
function dataExportRequest() { const p = profOf(); p.exportAt = now(); notify('client:' + cid(), 'Export de vos données', 'Votre archive simulée est prête. Aucun fichier réel n’est créé dans la maquette.', 'ok'); return true; }
function accountDeleteRequest(word) {
  if (String(word || '').trim().toUpperCase() !== 'SUPPRIMER') return { err: 'Tapez le mot SUPPRIMER pour confirmer.' };
  const bal = typeof walletBalance === 'function' ? walletBalance(cid()) : 0; if (S.missions.some(m => m.clientId === cid() && ACTIVE.includes(m.status))) return { err: 'Une commande est en cours : attendez sa fin avant de supprimer votre compte.' };
  profOf().delAt = now() + 30 * 86400000; return { ok: true, bal };
}
function accountDeleteCancel() { profOf().delAt = 0; return true; }
/* Pilote : suppression du compte depuis l'application (exigée par Apple et Google), délai de 30 jours annulable */
function partnerDeleteRequest(p, word) {
  if (String(word || '').trim().toUpperCase() !== 'SUPPRIMER') return { err: 'Tapez le mot SUPPRIMER pour confirmer.' };
  if (S.missions.some(m => m.partnerId === p.id && ACTIVE.includes(m.status))) return { err: 'Une mission est en cours : terminez-la avant de supprimer votre compte.' };
  pProfOf(p).delAt = now() + 30 * 86400000; p.online = false; return { ok: true };
}
function partnerDeleteCancel(p) { pProfOf(p).delAt = 0; return true; }
/* Pilote : consentement explicite au partage de position en arrière-plan (exigé par Google Play) */
function partnerLocConsent(p) { pProfOf(p).locOk = now(); p.consent = true; return true; }
function bizSave(d) {
  const p = profOf(); if (!d.on) { p.biz = { on: false, name: '', nif: '' }; return { ok: true }; }
  const name = String(d.name || '').trim(); if (name.length < 2) return { err: 'Indiquez le nom de l’entreprise.' };
  p.biz = { on: true, name, nif: String(d.nif || '').trim() }; return { ok: true };
}
function profStats() {
  const done = S.missions.filter(m => m.clientId === cid() && m.status === 'done'); const c = client(); const n = Math.max(c.orders || 0, done.length);
  const km = Math.round(done.reduce((s, m) => s + (m.km || 0), 0) + Math.max(0, n - done.length) * 4.6);
  const parcels = done.filter(m => !SERVICES[m.service].person).length + Math.round(Math.max(0, n - done.length) * .55);
  const seed = +c.id.slice(2) || 1; const months = []; const d0 = new Date();
  for (let i = 5; i >= 0; i--) { const d = new Date(d0.getFullYear(), d0.getMonth() - i, 1); const real = done.filter(m => { const x = new Date(m.createdAt); return x.getMonth() === d.getMonth() && x.getFullYear() === d.getFullYear(); }).reduce((s, m) => s + m.price, 0); months.push({ l: d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''), v: real || Math.round((1200 + ((seed * 7 + i * 13) % 9) * 650) * Math.min(1, n / 6 + .2) / 50) * 50 }); }
  const rating = Math.round((4.6 + (seed % 4) / 10) * 10) / 10;
  const saved = done.reduce((s, m) => s + (m.discount || 0), 0) + Math.round(Math.max(0, n - done.length) * (typeof eco === 'function' ? eco().promo : .06) * 300); // anciennes commandes : part moyenne avec code promo × réduction moyenne (simulé)
  return { n, km, parcels, months, rating, saved };
}

/* ===== Control outils =====
   Boîte à outils Agence / Administration : fiches client et pilote, remboursements, sanctions, litiges,
   validations demandées par les agents, problèmes d'agents. Tout est simulé (aucun paiement, SMS ni appel réel).
   Identifiants globaux préfixés ctlT… pour éviter les collisions. */
const CTLT_CAP = { refund: 10000, gesture: 100 };       // plafonds d'un agent : FCFA / Zen
const CTLT_CHANNELS = ['Espèces au guichet', 'Orange Money', 'Moov Money', 'Portefeuille Zen'];
const ctlTCap = k => (S.settings && S.settings['agentCap_' + k]) || CTLT_CAP[k];
function ctlToolsInit() {
  if (S.ctlTv === 1) return;
  S.ctlTv = 1; S.interactions ||= []; S.approvals ||= [];
  const t0 = now(), ago = m => t0 - m * 60000;
  const cl = S.clients.find(c => c.id === 'C-03') || S.clients[0], pt = S.partners.find(p => p.id === 'P-01') || S.partners[0];
  const m0 = S.missions.find(m => m.clientId === cl.id && m.status === 'done') || S.missions.find(m => m.clientId === cl.id) || S.missions[0];
  S.interactions.push(
    { id: seq('IN'), ts: ago(300), pt: 'client', pid: cl.id, kind: 'call', text: 'Appel simulé : le client signale un colis abîmé.', by: 'Awa Traoré', agency: 'AG-ACI' },
    { id: seq('IN'), ts: ago(260), pt: 'client', pid: cl.id, kind: 'note', text: 'Note interne : client fidèle, traiter avec priorité.', by: 'Awa Traoré', agency: 'AG-ACI' },
    { id: seq('IN'), ts: ago(900), pt: 'partner', pid: pt.id, kind: 'sms', text: 'SMS simulé : rappel de renouvellement de l’assurance.', by: 'Mamadou Diarra', agency: 'AG-ACI' });
  S.approvals.push({ id: seq('VA'), ts: ago(95), agency: 'AG-ACI', by: 'Awa Traoré', kind: 'Remboursement', act: 'refund', pt: 'client', pid: cl.id, v: { kind: 'other', ref: 'Recharge Zen', amount: '18000', channel: 'Orange Money', reason: 'Recharge débitée deux fois, relevé reçu (démo)' }, summary: `Remboursement de ${fcfa(18000)} à ${cl.name} (Recharge Zen)`, status: 'pending' });
  S.approvals.push({ id: seq('VA'), ts: ago(2000), agency: 'AG-ACI', by: 'Mamadou Diarra', kind: 'Geste commercial', act: 'gesture', pt: 'client', pid: S.clients[0].id, v: { zen: '150', reason: 'Retard important (démo)' }, summary: `Geste de 150 Zen à ${S.clients[0].name}`, status: 'refused', decidedBy: 'Kadiatou Keïta', decidedTs: ago(1900), why: 'Montant trop élevé pour le retard constaté.' });
}
function ctlTLog(pt, pid, kind, text, actor) { ctlToolsInit(); S.interactions.unshift({ id: seq('IN'), ts: now(), pt, pid, kind, text, by: actor.name, agency: actor.agency || null }); }
function ctlTMissionOK(m, actor) {
  if (!m) return false; if (actor.admin) return true;
  const p = m.partnerId && byId(S.partners, m.partnerId); if (p) return p.agency === actor.agency;
  const ag = byId(S.agencies, actor.agency); return !!ag && m.from === ag.zone;
}
const ctlTMis = (u, pt, id) => { const m = byId(S.missions, id); return m && (pt === 'client' ? m.clientId : m.partnerId) === u.id ? m : null; };
function ctlTDispute(u, pt, kind, m, desc, actor, amount) {
  const d = { id: seq('LT'), kind, from: pt, clientId: pt === 'client' ? u.id : m.clientId, partnerId: pt === 'partner' ? u.id : m.partnerId, missionId: m.id, agency: actor.agency || (byId(S.partners, m.partnerId) || {}).agency || 'AG-ACI', amount: amount || 0, status: 'open', ts: now(), desc, msgs: [] };
  S.disputes.unshift(d); return d;
}
const ctlTPieces = ['Carte nationale d’identité', 'Passeport', 'Carte NINA', 'Permis de conduire'];
const ctlTNeed = (v, ...ks) => { for (const k of ks) if (!String(v[k] ?? '').trim() || v[k] === false) return k; return null; };
const CTLT = {
  reset: { l: 'Code ou PIN réinitialisé', run(u, v, a, pt) {
    if (!v.idOk) return { err: 'Confirmez d’abord avoir vérifié la pièce d’identité.' };
    u.pinResetAt = now(); u.locked = false; notify(pt + ':' + u.id, 'Code réinitialisé', 'Un nouveau code temporaire vous a été envoyé. Ne le communiquez à personne.', 'warn', 'sms');
    return { msg: 'Code réinitialisé : SMS simulé envoyé à ' + u.name, tgt: u.name + ' · ' + (v.piece || ctlTPieces[0]) }; } },
  unblock: { l: 'Compte débloqué', run(u, v, a, pt) {
    if (u.status === 'suspended' && u.suspendBy === 'admin' && !a.admin) return { err: 'Ce compte a été suspendu par le siège : demandez une validation.', approval: 'Levée de suspension' };
    const was = u.locked || u.status === 'suspended'; if (!was) return { err: 'Ce compte n’est pas bloqué.' };
    u.locked = false; if (u.status === 'suspended') { u.status = 'active'; u.suspendedUntil = 0; u.suspendReason = ''; u.note = ''; }
    notify(pt + ':' + u.id, 'Compte débloqué', 'Votre compte est de nouveau utilisable.', 'ok', 'sms'); return { msg: 'Compte débloqué : ' + u.name, tgt: u.name }; } },
  verifyId: { l: 'Identité vérifiée', run(u, v) {
    if (!v.idOk) return { err: 'Confirmez avoir comparé la photo et le nom de la pièce.' };
    u.idVerified = { piece: v.piece || ctlTPieces[0], ts: now() }; return { msg: 'Identité vérifiée : ' + u.name, tgt: u.name + ' · ' + u.idVerified.piece }; } },
  contact: { l: 'Coordonnées modifiées', run(u, v) {
    if (!String(v.phone || '').trim() && !v.zone) return { err: 'Indiquez un nouveau numéro ou un nouveau quartier.' };
    if (ctlTNeed(v, 'reason')) return { err: 'Le motif du changement est obligatoire.' };
    const old = u.phone; if (String(v.phone || '').trim()) { const dg = v.phone.replace(/\D/g, ''); if (dg.length < 8 || dg.length > 12) return { err: 'Numéro invalide (8 à 12 chiffres).' }; u.phone = '+223 ' + dg.replace(/^223/, '').replace(/(\d{2})(?=\d)/g, '$1 ').trim(); }
    if (v.zone && ZONES[v.zone]) u.zone = v.zone;
    return { msg: 'Coordonnées mises à jour pour ' + u.name, tgt: `${u.name} · ${old} vers ${u.phone}` }; } },
  refund: { l: 'Remboursement', run(u, v, a, pt, o) {
    if (pt !== 'client') return { err: 'Le remboursement concerne un client.' };
    const other = v.kind === 'other'; let m = null, left = 200000;
    if (!other) { m = ctlTMis(u, pt, v.mission); if (!m) return { err: 'Choisissez une course de ce client.' };
      if (!a.admin && !ctlTMissionOK(m, a)) return { err: 'Cette course dépend d’une autre agence.' };
      left = m.price - (m.refunded || 0); if (left <= 0) return { err: 'Cette course est déjà remboursée en totalité.' }; }
    const ref = m ? m.id : (String(v.ref || '').trim() || 'Débit à rectifier');
    const amt = !other && v.mode === 'total' ? left : Math.round(+String(v.amount || '').replace(/\s/g, ''));
    if (!(amt > 0)) return { err: 'Indiquez un montant en FCFA.' }; if (amt > left) return { err: `Le montant dépasse le reste à rembourser (${fcfa(left)}).` };
    if (ctlTNeed(v, 'reason')) return { err: 'Le motif est obligatoire.' };
    if (!a.admin && !o.force && amt > ctlTCap('refund')) return { approval: 'Remboursement', summary: `Remboursement de ${fcfa(amt)} à ${u.name} (${m ? 'course ' + m.id : ref})` };
    const ch = CTLT_CHANNELS.includes(v.channel) ? v.channel : CTLT_CHANNELS[0]; if (m) m.refunded = (m.refunded || 0) + amt;
    S.tx.unshift({ id: seq('TX'), ts: now(), type: 'refund', clientId: u.id, fcfa: amt, method: ch, ref, by: a.name, status: 'ok' });
    if (ch === 'Espèces au guichet') S.cashOps.unshift({ id: seq('CA'), ts: now(), agency: a.agency || 'AG-ACI', by: a.name, dir: 'out', label: `Remboursement · ${ref} · ${u.name}`, amount: amt, method: 'Espèces', ref });
    if (ch === 'Portefeuille Zen') walletOf(u.id).moves.unshift({ id: seq('ZW'), ts: now(), kind: 'in', label: 'Remboursement GOZEN', zen: Math.ceil(amt / ZEN_FCFA), method: 'GOZEN' });
    notify('client:' + u.id, 'Remboursement', `${fcfa(amt)} remboursés (${ch}) pour ${ref}.`, 'ok', 'sms');
    return { msg: `${fcfa(amt)} remboursés à ${u.name} (simulé)`, tgt: `${ref} · ${fcfa(amt)} · ${ch}` }; } },
  gesture: { l: 'Geste commercial', run(u, v, a, pt, o) {
    const z = Math.round(+v.zen); if (!(z > 0)) return { err: 'Indiquez un nombre de Zen.' }; if (ctlTNeed(v, 'reason')) return { err: 'Le motif est obligatoire.' };
    if (!a.admin && !o.force && z > ctlTCap('gesture')) return { approval: 'Geste commercial', summary: `Geste de ${z} Zen à ${u.name}` };
    if (pt === 'client') walletOf(u.id).moves.unshift({ id: seq('ZW'), ts: now(), kind: 'in', label: 'Geste commercial', zen: z, method: 'GOZEN offert' });
    else { u.zen += z; S.tx.unshift({ id: seq('TX'), ts: now(), type: 'zen_release', partnerId: u.id, zen: z, ref: 'Geste', note: 'Geste commercial', status: 'ok' }); }
    notify(pt + ':' + u.id, 'Geste commercial', `${z} Zen offerts par GOZEN. ${v.reason}`, 'ok', 'sms'); return { msg: `${z} Zen offerts à ${u.name}`, tgt: `${u.name} · ${z} Zen` }; } },
  payment: { l: 'Paiement ou retrait signalé', run(u, v, a, pt) {
    if (ctlTNeed(v, 'note')) return { err: 'Décrivez le problème en une phrase.' };
    const t = { id: seq('TK'), type: 'reclamation', from: pt, who: u.name, missionId: v.ref || '—', subject: (v.kind === 'retrait' ? 'Retrait bloqué : ' : 'Paiement non reçu : ') + v.note, status: 'progress', ts: now(), agent: a.name, agency: a.agency || u.agency || 'AG-ACI' };
    S.tickets.unshift(t); return { msg: `Réclamation ${t.id} ouverte et suivie par ${a.name}`, tgt: t.id + ' · ' + u.name }; } },
  cancel: { l: 'Mission annulée', run(u, v, a, pt) {
    const m = ctlTMis(u, pt, v.mission); if (!m || ['done', 'cancelled'].includes(m.status)) return { err: 'Choisissez une mission en cours ou ouverte.' };
    if (!ctlTMissionOK(m, a)) return { err: 'Cette mission dépend d’une autre agence.' }; if (ctlTNeed(v, 'reason')) return { err: 'Le motif est obligatoire.' };
    cancelMission(m, 'GOZEN', v.reason); return { msg: `Mission ${m.id} annulée, Zen rendus au pilote`, tgt: m.id + ' · ' + v.reason }; } },
  reassign: { l: 'Mission réassignée', run(u, v, a, pt) {
    const m = ctlTMis(u, pt, v.mission); if (!m || !['open', ...ACTIVE].includes(m.status)) return { err: 'Choisissez une mission à réassigner.' };
    if (!ctlTMissionOK(m, a)) return { err: 'Cette mission dépend d’une autre agence.' };
    const np = byId(S.partners, v.to); if (!np || np.status !== 'active' || !np.online || activeOf(np.id) || np.id === m.partnerId) return { err: 'Choisissez un pilote libre et en ligne.' };
    if (!a.admin && np.agency !== a.agency) return { err: 'Le pilote doit dépendre de votre agence.' };
    if (zenAvail(np) < m.zenCost) return { err: 'Ce pilote n’a pas assez de Zen.' };
    if (m.status === 'open') { const r = acceptMission(m.id, np.id); if (r && r.err) return r; }
    else { const old = byId(S.partners, m.partnerId); old.reserved = Math.max(0, old.reserved - m.zenCost); S.tx.unshift({ id: seq('TX'), ts: now(), type: 'zen_release', partnerId: old.id, zen: m.zenCost, ref: m.id, note: 'Réaffectation', status: 'ok' }); np.reserved += m.zenCost; m.partnerId = np.id; np.cur = m.id; if (old.cur === m.id) old.cur = null; m.start = { ...np.pos }; m.status = 'accepted'; m.progress = 0; m.wait = now() + 1000; m.log.push({ s: 'accepted', ts: now() }); notify('partner:' + old.id, 'Mission retirée', `${m.id} a été confiée à un autre pilote.`, 'warn'); }
    notify('partner:' + np.id, 'Mission réassignée', `${m.id} vous est confiée.`, 'info'); return { msg: `Mission ${m.id} confiée à ${np.name}`, tgt: m.id + ' vers ' + np.name }; } },
  dispute: { l: 'Litige ouvert', run(u, v, a, pt) {
    const m = ctlTMis(u, pt, v.mission); if (!m) return { err: 'Choisissez une mission de cette personne.' }; if (ctlTNeed(v, 'desc')) return { err: 'Décrivez le problème.' };
    const k = ['amount', 'late', 'behavior', 'damaged', 'lost'].includes(v.kind) ? v.kind : 'amount'; const d = ctlTDispute(u, pt, k, m, v.desc, a, Math.round(+v.amount) || 0);
    return { msg: `Litige ${d.id} ouvert`, tgt: d.id + ' · ' + m.id }; } },
  lost: { l: 'Objet perdu déclaré', run(u, v, a, pt) {
    const m = ctlTMis(u, pt, v.mission); if (!m) return { err: 'Choisissez la course concernée.' }; if (ctlTNeed(v, 'item')) return { err: 'Décrivez l’objet perdu.' };
    const d = ctlTDispute(u, pt, 'lost', m, 'Objet perdu : ' + v.item + (v.where ? ' (' + v.where + ')' : ''), a); const other = pt === 'client' ? m.partnerId : m.clientId;
    if (pt === 'client' && m.partnerId) notify('partner:' + m.partnerId, 'Objet oublié ?', `Un client cherche : ${v.item}. Vérifiez votre véhicule.`, 'warn', 'sms');
    return { msg: `Objet perdu déclaré, litige ${d.id}. Le pilote est prévenu.`, tgt: d.id + ' · ' + v.item }; } },
  damaged: { l: 'Colis endommagé ou perdu', run(u, v, a, pt) {
    const m = ctlTMis(u, pt, v.mission); if (!m) return { err: 'Choisissez la course concernée.' }; if (ctlTNeed(v, 'desc')) return { err: 'Décrivez l’état du colis.' };
    const d = ctlTDispute(u, pt, v.state === 'lost' ? 'lost' : 'damaged', m, (v.state === 'lost' ? 'Colis perdu : ' : 'Colis endommagé : ') + v.desc, a, Math.round(+v.amount) || 0);
    return { msg: `Dossier ${d.id} ouvert (photos à joindre)`, tgt: d.id + ' · ' + m.id }; } },
  absent: { l: 'Client absent signalé', run(u, v, a, pt) {
    const m = ctlTMis(u, pt, v.mission); if (!m) return { err: 'Choisissez la mission concernée.' }; if (!ctlTMissionOK(m, a)) return { err: 'Mission hors de votre agence.' };
    const t = { id: seq('TK'), type: 'incident', from: 'partner', who: byId(S.partners, m.partnerId)?.name || u.name, missionId: m.id, subject: 'Client absent' + (v.wait ? ' (' + v.wait + ' min d’attente)' : ''), status: 'progress', ts: now(), agent: a.name, agency: a.agency || 'AG-ACI' }; S.tickets.unshift(t);
    if (v.outcome === 'cancel') cancelMission(m, 'GOZEN', 'Client absent'); else notify('client:' + m.clientId, 'Votre pilote vous attend', 'Merci de rappeler votre pilote ou GOZEN rapidement.', 'warn', 'sms');
    return { msg: v.outcome === 'cancel' ? `Mission ${m.id} annulée : client absent` : 'Client relancé par SMS simulé', tgt: m.id }; } },
  late: { l: 'Retard traité', run(u, v, a, pt) {
    const m = ctlTMis(u, pt, v.mission); if (!m) return { err: 'Choisissez la course concernée.' }; if (!(+v.minutes > 0)) return { err: 'Indiquez le retard en minutes.' };
    const d = ctlTDispute(u, pt, 'late', m, `Retard de ${v.minutes} minutes constaté.`, a);
    if (v.zen && pt === 'client') walletOf(u.id).moves.unshift({ id: seq('ZW'), ts: now(), kind: 'in', label: 'Geste pour retard', zen: 10, method: 'GOZEN offert' });
    return { msg: `Retard enregistré (${d.id})${v.zen ? ', 10 Zen offerts' : ''}`, tgt: d.id + ' · ' + m.id }; } },
  behavior: { l: 'Comportement traité', run(u, v, a, pt, o) {
    if (ctlTNeed(v, 'reason')) return { err: 'Le motif est obligatoire.' }; const s = v.sanction || 'warning';
    if (s === 'warning') { u.warnings = (u.warnings || 0) + 1; notify(pt + ':' + u.id, 'Avertissement', v.reason, 'warn', 'sms'); return { msg: `Avertissement enregistré (n° ${u.warnings})`, tgt: u.name + ' · ' + v.reason }; }
    if (s === 'lift') { if (u.status !== 'suspended') return { err: 'Aucune suspension à lever.' }; if (u.suspendBy === 'admin' && !a.admin) return { err: 'Suspension décidée par le siège.' }; u.status = 'active'; u.suspendedUntil = 0; u.note = ''; return { msg: 'Suspension levée', tgt: u.name }; }
    const days = s === 'ban' ? 0 : Math.min(+v.days || 3, 7);
    if (s === 'ban' && !a.admin) return { err: 'La suspension durable est décidée par le siège.' };
    if (s === 'suspend' && +v.days > 7 && !a.admin && !o.force) return { approval: 'Suspension', summary: `Suspension de ${v.days} jours pour ${u.name}` };
    if (pt === 'partner' && activeOf(u.id)) return { err: 'Ce pilote a une mission en cours : réassignez-la d’abord.' };
    u.status = 'suspended'; u.online = false; u.suspendBy = a.admin ? 'admin' : 'agent'; u.suspendReason = v.reason; u.suspendedUntil = s === 'ban' ? 0 : now() + (a.admin ? +v.days || 3 : days) * 86400000;
    u.note = 'Suspendu : ' + v.reason; notify(pt + ':' + u.id, 'Compte suspendu', v.reason, 'bad', 'sms');
    return { msg: `${u.name} suspendu${s === 'ban' ? '' : ' jusqu’au ' + dmy(u.suspendedUntil)}`, tgt: u.name + ' · ' + v.reason }; } },
  docRenew: { l: 'Renouvellement de document demandé', run(u, v) {
    if (!DOC_TYPES || !DOC_TYPES[v.doc]) return { err: 'Choisissez un document.' }; const d = +v.days || 15; u.docs[v.doc] = 'renew'; u.docNotes = u.docNotes || {}; u.docNotes[v.doc] = 'À renouveler avant le ' + dmy(now() + d * 86400000);
    notify('partner:' + u.id, 'Document à renouveler', `${DOC_TYPES[v.doc].name} : à renouveler avant le ${dmy(now() + d * 86400000)}.`, 'warn', 'sms'); return { msg: `Demande envoyée à ${u.name}`, tgt: u.name + ' · ' + DOC_TYPES[v.doc].name }; } },
  inspect: { l: 'Inspection du véhicule', run(u, v, a) {
    if (!['ok', 'fix', 'refuse'].includes(v.result)) return { err: 'Choisissez le résultat de l’inspection.' }; if (v.result !== 'ok' && ctlTNeed(v, 'notes')) return { err: 'Notez ce qui doit être corrigé.' };
    u.vehicle.inspection = { result: v.result, notes: v.notes || '', ts: now(), by: a.name }; if (v.result === 'refuse') u.online = false;
    return { msg: 'Inspection enregistrée : ' + { ok: 'conforme', fix: 'à corriger', refuse: 'refusée' }[v.result], tgt: u.name + ' · ' + u.vehicle.plate }; } },
  note: { l: 'Note interne', run(u, v) { if (ctlTNeed(v, 'text')) return { err: 'Écrivez la note.' }; return { msg: 'Note enregistrée', tgt: u.name, log: ['note', v.text.trim()] }; } },
  call: { l: 'Appel ou SMS', run(u, v, a, pt) {
    if (v.mode === 'sms') { if (ctlTNeed(v, 'text')) return { err: 'Écrivez le message.' }; notify(pt + ':' + u.id, 'Message de GOZEN', v.text, 'info', 'sms'); return { msg: 'SMS simulé envoyé à ' + u.name, tgt: u.name, log: ['sms', 'SMS simulé : ' + v.text.trim()] }; }
    return { msg: 'Appel simulé vers ' + u.phone, tgt: u.name, log: ['call', 'Appel simulé' + (v.text ? ' : ' + v.text.trim() : '')] }; } },
  escalate: { l: 'Litige transmis', run(u, v, a) {
    if (a.admin) return { err: 'L’administration décide directement dans le litige.' }; const d = byId(S.disputes, v.dispute); if (!d || !['open', 'review'].includes(d.status) || d.agency !== a.agency) return { err: 'Choisissez un litige ouvert de votre agence.' };
    if (ctlTNeed(v, 'reason')) return { err: 'Le motif de transmission est obligatoire.' }; d.status = 'escalated'; S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'warn', text: `Litige ${d.id} escaladé par ${a.name}` });
    return { msg: `Litige ${d.id} transmis pour arbitrage`, tgt: d.id + ' · ' + v.reason, approval: 'Litige', summary: `Arbitrage du litige ${d.id} : ${v.reason}`, done: true }; } },
};
/* Exécute une action d'outil. actor = { name, role, admin, agency }. Renvoie { err } | { ok, msg } | { ok, pending, msg } */
function ctlToolRun(act, pt, pid, v, actor, o = {}) {
  ctlToolsInit(); const def = CTLT[act]; if (!def) return { err: 'Action inconnue.' };
  const u = byId(pt === 'client' ? S.clients : S.partners, pid); if (!u) return { err: 'Personne introuvable.' };
  if (!actor.admin && pt === 'partner' && u.agency !== actor.agency) return { err: 'Ce pilote dépend d’une autre agence.' };
  v = v || {}; const r = def.run(u, v, actor, pt, o); if (!r) return { err: 'Action impossible.' };
  if (r.err && !r.approval) return { err: r.err };
  if (r.approval && !r.done) {
    const ap = { id: seq('VA'), ts: now(), agency: actor.agency, by: actor.name, kind: r.approval, act, pt, pid, v: { ...v }, summary: r.summary || (r.approval + ' : ' + u.name), status: 'pending' };
    S.approvals.unshift(ap); audit('Validation demandée : ' + ap.summary, ap.id, actor); ctlTLog(pt, pid, 'case', 'Validation demandée à l’administration : ' + ap.summary, actor);
    return { ok: true, pending: true, msg: `Montant au-dessus de votre plafond : demande ${ap.id} envoyée à l’administration.` };
  }
  if (r.approval && r.done) { const ap = { id: seq('VA'), ts: now(), agency: actor.agency, by: actor.name, kind: r.approval, act, pt, pid, v: { ...v }, summary: r.summary, status: 'pending', info: true }; S.approvals.unshift(ap); }
  audit(def.l + (o.force ? ' (validé par l’administration)' : ''), r.tgt || u.name, actor);
  ctlTLog(pt, pid, r.log ? r.log[0] : 'action', r.log ? r.log[1] : `${def.l} : ${r.tgt || ''}`, actor);
  return { ok: true, msg: r.msg };
}
function ctlToolDecide(id, ok, why, actor) {
  ctlToolsInit(); if (!actor.admin) return { err: 'Réservé à l’administration.' }; const ap = byId(S.approvals, id); if (!ap || ap.status !== 'pending') return { err: 'Demande introuvable ou déjà traitée.' };
  if (ap.info) { ap.status = ok ? 'approved' : 'refused'; ap.decidedBy = actor.name; ap.decidedTs = now(); ap.why = why || ''; audit('Litige pris en charge par l’administration', ap.id, actor); return { ok: true, msg: 'Demande classée' }; }
  if (!ok) { if (!String(why || '').trim()) return { err: 'Indiquez le motif du refus : l’agent le verra.' }; ap.status = 'refused'; ap.why = why.trim(); ap.decidedBy = actor.name; ap.decidedTs = now(); audit('Validation refusée : ' + ap.summary, ap.id, actor); ctlTLog(ap.pt, ap.pid, 'case', 'Demande refusée par l’administration : ' + ap.why, actor); return { ok: true, msg: 'Demande refusée, l’agent est prévenu' }; }
  const r = ctlToolRun(ap.act, ap.pt, ap.pid, ap.v, actor, { force: true }); if (r.err) return r;
  ap.status = 'approved'; ap.decidedBy = actor.name; ap.decidedTs = now(); ap.why = why || ''; audit('Validation accordée : ' + ap.summary, ap.id, actor); return { ok: true, msg: 'Demande approuvée et appliquée (' + r.msg + ')' };
}
/* Problèmes d'agents (administration) : accès, mot de passe, 2FA, agence, profil, suspension */
function ctlAgentOp(id, op, val, actor) {
  ctlToolsInit(); if (!actor.admin) return { err: 'Réservé à l’administration.' }; const x = (S.staff || []).find(s => s.id === id); if (!x) return { err: 'Agent introuvable.' };
  const T = { unlock: () => { x.locked = false; return 'Accès débloqué : ' + x.name; }, pwd: () => { x.pwdReset = now(); x.locked = false; return 'Mot de passe temporaire envoyé (simulé) à ' + x.name; },
    tfa: () => { x.tfaReset = now(); return 'Double authentification réinitialisée : ' + x.name + ' devra la reconfigurer'; },
    agency: () => { if (!byId(S.agencies, val)) return null; x.agency = val; if (typeof ACCOUNTS !== 'undefined' && ACCOUNTS[x.email]) ACCOUNTS[x.email].agency = val; return `${x.name} rattaché à ${byId(S.agencies, val).name}`; },
    profile: () => { if (!['lead', 'cash', 'onboard', 'ops', 'support', 'multi'].includes(val)) return null; x.profile = val; return 'Permissions mises à jour : ' + x.name; },
    toggle: () => { x.active = !x.active; if (!x.active) S.sec.sessions = S.sec.sessions.filter(s => s.who !== x.name); return x.active ? 'Agent réactivé : ' + x.name : 'Agent suspendu : ' + x.name; } };
  const m = T[op] && T[op](); if (!m) return { err: 'Choix invalide.' };
  audit('Problème d’agent : ' + m, x.id, actor); return { ok: true, msg: m };
}
function ctlAgentPerf(x) {
  const mine = S.audit.filter(a => a.who === x.name), wk = now() - 7 * 86400000;
  return { actions: mine.filter(a => a.ts > wk).length, refunds: mine.filter(a => /Remboursement/.test(a.action)).length, asked: (S.approvals || []).filter(a => a.by === x.name).length, refused: (S.approvals || []).filter(a => a.by === x.name && a.status === 'refused').length, denied: mine.filter(a => /Tentative/.test(a.action)).length };
}

/* ---- Pont vers l'API (js/api.js, contrat docs/backend/api.md) ----
   Chaque opération d'argent est déclarée avec sa route et sa clé d'idempotence. api.js l'enveloppe :
   route vérifiée dans le registre, rejeu sans nouvel effet si la même opération revient, journal des appels.
   Clé nulle : signature des arguments, valable 1 s (anti double envoi). Le comportement visible ne change pas. */
const OPS_API = {
  createOrder: [() => 'POST /v1/missions', null],
  acceptMission: [() => 'POST /v1/pilot/missions/{id}/accept', (mid, pid) => `accept:${mid}:${pid}`],
  completeMission: [() => 'POST /v1/pilot/missions/{id}/complete', m => m && `complete:${m.id}:${m.createdAt}`],
  cancelMission: [(m, by) => by === 'client' ? 'POST /v1/missions/{id}/cancel' : by === 'pilote' ? 'POST /v1/pilot/missions/{id}/cancel' : 'POST /admin/v1/missions/{id}/cancel', m => m && `cancel:${m.id}:${m.createdAt}`],
  creditZen: [(pid, pack, method, by) => by ? 'POST /agent/v1/zen/sales' : 'POST /v1/pilot/zen/purchases', (pid, pack, method, by, ref) => ref ? `zen:${pid}:${ref}` : null],
  requestPayout: [() => 'POST /v1/pilot/payouts', null],
  debtRepay: [() => 'POST /v1/pilot/debts/repayments', null],
  pilotPenalty: [() => 'POST /admin/v1/pilots/{id}/penalties', null],
};

/* Droits individuels (interrupteurs) : la loi est vérifiée ici, jamais seulement dans l'interface.
   type : agent | admin | partner | client ; id : e-mail (agent, admin) ou identifiant (pilote, client). */
function setRight(type, id, perm, val, actor) {
  if (typeof rlCanGrant !== 'function' || !rlCanGrant(type, id, perm)) { denyAccess('Modification de droit refusée : ' + type + ' ' + perm); return { err: 'Vous n’avez pas le pouvoir de modifier ce droit. Tentative journalisée.' }; }
  S.rights ||= {}; ((S.rights[type] ||= {})[id] ||= {})[perm] = !!val;
  const who = rlSubjectName(type, id), what = rlPermName(type, perm);
  audit(`Droit ${val ? 'accordé' : 'retiré'} : ${what}`, who, actor);
  return { msg: `${what} : ${val ? 'activé' : 'désactivé'} pour ${who}` };
}

/* ---------- avis après une visite en agence ----------
   L'avis est demandé dans l'application de la personne servie (client ou pilote), jamais sur l'écran de l'agent :
   l'agent ne montre jamais son écran. Journal en ajout seul : un avis donné est figé, personne ne peut le modifier ni l'effacer. */
function visitReviewAsk(v) {
  S.visitReviews ||= [];
  if (!v || S.visitReviews.some(r => r.visitId === v.id)) return null;
  const r = { id: seq('AV'), visitId: v.id, no: v.no, receipt: v.receipt || '', agency: v.agency, agent: v.closedBy || '', kind: v.kind, personId: v.personId || null, name: v.name, reason: v.reason, ts: now(), status: 'pending', channel: v.personId ? 'app' : 'sms' };
  S.visitReviews.unshift(r);
  if (r.personId) notify((r.kind === 'partner' ? 'partner:' : 'client:') + r.personId, 'Comment s’est passée votre visite ?', `${agencyName(r.agency)} · ticket ${r.no}. Donnez votre avis dans l’application, en 10 secondes.`, 'info');
  return r;
}
function visitReviewSend(id, who, stars, note) {
  const r = byId(S.visitReviews || [], id);
  if (!r || r.personId !== who) return { err: 'Avis introuvable.' };
  if (r.status !== 'pending') return { err: 'Avis déjà donné : il ne peut plus être modifié.' };
  stars = Math.round(+stars); if (!(stars >= 1 && stars <= 5)) return { err: 'Choisissez de 1 à 5 étoiles.' };
  r.stars = stars; r.note = String(note || '').trim().slice(0, 280); r.status = 'done'; r.doneTs = now();
  Object.freeze(r); /* figé : aucune modification possible ensuite */
  audit(`Avis de visite reçu : ${stars}/5 · ticket ${r.no}`, r.agent || agencyName(r.agency));
  return { ok: true, r };
}
