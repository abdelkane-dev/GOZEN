/* GOZEN maquette — données de démonstration (fictives) et règles métier partagées. */
'use strict';

const SERVICES = {
  moto: { name: 'Moto-taxi', short: 'Moto-taxi', icon: 'moto', person: true, desc: 'Un trajet en moto, casque fourni' },
  auto: { name: 'Voiture', short: 'Voiture', icon: 'car', person: true, desc: 'Eco, Premium ou VIP, climatisée' },
  colis: { name: 'Livraison de colis', short: 'Colis', icon: 'box', desc: 'Jusqu’à 20 kg, remis en main propre' },
  docs: { name: 'Transport de documents', short: 'Documents', icon: 'doc', desc: 'Plis et dossiers, sous enveloppe scellée' },
  courses: { name: 'Courses et achats', short: 'Courses', icon: 'cart', desc: 'Le pilote achète et vous livre' },
  express: { name: 'Livraison express', short: 'Express', icon: 'bolt', desc: 'Prise en charge prioritaire' },
  objets: { name: 'Transport de petits objets', short: 'Petits objets', icon: 'bag', desc: 'Objets fragiles ou encombrants légers' },
  perso: { name: 'Service sur mesure', short: 'Sur mesure', icon: 'spark', desc: 'Décrivez votre besoin, on s’adapte' },
};
const VEHICLES = {
  std: { name: 'Moto standard', mult: 1, desc: 'Le plus rapide en ville' },
  cargo: { name: 'Moto avec coffre', mult: 1.2, desc: 'Coffre fermé, colis protégé' },
  tri: { name: 'Tricycle cargo', mult: 1.7, desc: 'Objets volumineux' },
  confort: { name: 'Moto confort', mult: 1.15, desc: 'Casque neuf et charlotte jetable' },
  eco: { name: 'Eco', mult: 1, seats: 4, desc: 'Berline hybride, climatisée', photo: 'assets/cars/eco.jpg' },
  premium: { name: 'Premium', mult: 1.4, seats: 4, desc: 'Berline récente, plus d’espace', photo: 'assets/cars/premium.jpg' },
  vip: { name: 'VIP', mult: 2, seats: 4, desc: 'Grande berline de luxe, eau offerte', photo: 'assets/cars/vip.jpg' },
};
const vehiclesFor = svc => svc === 'auto' ? ['eco', 'premium', 'vip'] : svc === 'moto' ? ['std', 'confort'] : svc === 'objets' || svc === 'perso' ? ['std', 'cargo', 'tri'] : ['std', 'cargo'];
const PAYMENTS = {
  orange: { name: 'Orange Money', icon: 'wallet', color: '#FF7900' },
  moov: { name: 'Moov Money', icon: 'wallet', color: '#0058A3' },
  wave: { name: 'Wave', icon: 'wallet', color: '#1DC8FF' },
  cash: { name: 'Espèces au pilote', icon: 'cash', color: '#2F7A56' },
  card: { name: 'Carte bancaire', icon: 'card', color: '#202A39' },
};
const DOC_TYPES = {
  cni: { name: 'Carte nationale d’identité', req: true },
  permis: { name: 'Permis de conduire', req: true },
  residence: { name: 'Certificat de résidence', req: true },
  photo: { name: 'Photo d’identité', req: true },
  carte_grise: { name: 'Carte grise du véhicule', req: false },
  assurance: { name: 'Assurance du véhicule', req: false },
};
const DOC_STATUS = { missing: ['Non fourni', ''], pending: ['En attente de vérification', 'info'], valid: ['Validé', 'ok'], refused: ['Refusé', 'bad'], renew: ['À renouveler', 'warn'] };
const TIERS = [{ n: 'Bronze', min: 0 }, { n: 'Silver', min: 500 }, { n: 'Gold', min: 1500 }, { n: 'Platinum', min: 4000 }];
const tierOf = pts => [...TIERS].reverse().find(t => pts >= t.min);
const nextTier = pts => TIERS.find(t => t.min > pts);

/* ---------- règles métier (identiques pour les 3 applications) ---------- */
/* tarif de secours pour les services ajoutés après coup (anciennes données enregistrées) */
const TARIFF_DEFAULT = { auto: { base: 1000, perKm: 300 } };
function quote(svc, from, to, veh = 'std', promo = '') {
  const t = S.settings.tariffs[svc] || TARIFF_DEFAULT[svc] || S.settings.tariffs.moto; const d = routeKm(from, to);
  const base = t.base, dist = t.perKm * d, mult = VEHICLES[veh]?.mult || 1;
  const urgent = svc === 'express' ? S.settings.urgentFee : 0;
  const nt = nightRate(from, to); const raw = (base + dist) * mult + urgent;
  const night = r50(raw * nt.pct); const sub = r50(raw + night);
  const pc = S.settings.promos.find(p => p.code === promo.trim().toUpperCase() && p.active);
  const disc = pc ? Math.min(pc.max, r50(sub * pc.pct)) : 0;
  return { km: d, base, dist: r50(dist * mult), urgent, night, nightPct: nt.pct, nightRisk: nt.risk, sub, disc, total: Math.max(r50(sub - disc), 300), promo: pc ? pc.code : '' };
}
/* Tarif du soir : prix toujours fixé avant la commande (comme Heetch), majoré la nuit.
   +20 % de 21 h à 6 h, +35 % si le départ ou l'arrivée est dans une zone à risque le soir. Réglable par l'Admin. */
const NIGHT_DEFAULT = { on: true, from: 21, to: 6, pct: 0.20, riskPct: 0.35, risky: ['banconi', 'sabalibougou', 'niamakoro', 'senou', 'kalabancoro'], force: 'auto' };
const nightCfg = () => Object.assign({}, NIGHT_DEFAULT, S.settings.night || {});
function isNightNow(c = nightCfg()) {
  if (!c.on || c.force === 'off') return false; if (c.force === 'on') return true;
  const h = new Date(now()).getHours(); return c.from > c.to ? (h >= c.from || h < c.to) : (h >= c.from && h < c.to);
}
function nightRate(from, to) {
  const c = nightCfg(); if (!isNightNow(c)) return { pct: 0, risk: false };
  const risk = c.risky.includes(from) || c.risky.includes(to); return { pct: risk ? c.riskPct : c.pct, risk };
}
const zenCostFor = (kmv, urgent) => S.settings.zenBase + Math.ceil(kmv * S.settings.zenPerKm) + (urgent ? S.settings.zenUrgent : 0);
const commissionFor = price => Math.round(price * S.settings.commission / 25) * 25;
const zenAvail = p => p.zen - p.reserved;

/* ---------- graine pseudo-aléatoire pour des données stables ---------- */
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

function seed() {
  const rnd = rng(20261214);
  const t0 = now();
  const day = 86400000;
  const s = {
    v: 1, gen: DATA_GEN, seq: 1047,
    settings: {
      tariffs: { moto: { base: 400, perKm: 125 }, colis: { base: 600, perKm: 150 }, docs: { base: 500, perKm: 140 }, courses: { base: 900, perKm: 150 }, express: { base: 900, perKm: 190 }, objets: { base: 700, perKm: 160 }, perso: { base: 1200, perKm: 175 }, auto: { base: 1000, perKm: 300 } },
      night: Object.assign({}, NIGHT_DEFAULT, { risky: [...NIGHT_DEFAULT.risky] }),
      urgentFee: 500, commission: 0.10, dcashIn: 0.02, dcashOut: 0.01, zenBase: 3, zenPerKm: 0.5, zenUrgent: 2, zenValue: 50,
      packs: [{ id: 'p1', zen: 50, price: 2500, bonus: 0 }, { id: 'p2', zen: 110, price: 5000, bonus: 10 }, { id: 'p3', zen: 240, price: 10000, bonus: 40 }, { id: 'p4', zen: 520, price: 20000, bonus: 120 }],
      rentDay: 2500, rentWeek: 15000, deposit: 25000,
      promos: [{ code: 'BIENVENUE', pct: .3, max: 1000, active: true, desc: 'Jusqu’à 1 000 F offerts sur la 1re commande' }, { code: 'BKO500', pct: .2, max: 500, active: true, desc: 'Jusqu’à 500 F de réduction' }],
      served: Object.fromEntries(Object.keys(ZONES).map(z => [z, true])),
      gpsRetention: 90, twofa: true, refundRule: 'Crédits réservés rendus si la mission est annulée par le client ou la plateforme.',
    },
    agencies: [
      { id: 'AG-ACI', name: 'Agence ACI 2000', zone: 'aci', manager: 'Awa Traoré', agents: 4, phone: '+223 20 22 41 10', hours: '7 h – 21 h', sales: 1840000, activations: 38 },
      { id: 'AG-BAD', name: 'Agence Badalabougou', zone: 'badalabougou', manager: 'Cheick Bagayoko', agents: 3, phone: '+223 20 22 57 33', hours: '7 h – 20 h', sales: 1210000, activations: 26 },
      { id: 'AG-FAL', name: 'Agence Faladié', zone: 'faladie', manager: 'Rokia Samaké', agents: 3, phone: '+223 20 20 18 64', hours: '7 h – 20 h', sales: 960000, activations: 19 },
      { id: 'AG-HAM', name: 'Agence Hamdallaye', zone: 'hamdallaye', manager: 'Modibo Kanté', agents: 2, phone: '+223 20 29 03 75', hours: '8 h – 19 h', sales: 720000, activations: 14 },
    ],
    clients: [
      { id: 'C-01', name: 'Aminata Coulibaly', phone: '+223 76 12 34 56', zone: 'aci', points: 1240, status: 'active', joined: t0 - 210 * day, orders: 23 },
      { id: 'C-02', name: 'Ibrahim Keïta', phone: '+223 66 41 22 90', zone: 'hamdallaye', points: 380, status: 'active', joined: t0 - 95 * day, orders: 9 },
      { id: 'C-03', name: 'Fatoumata Diallo', phone: '+223 79 05 61 18', zone: 'badalabougou', points: 2210, status: 'active', joined: t0 - 330 * day, orders: 41 },
      { id: 'C-04', name: 'Seydou Traoré', phone: '+223 75 88 30 02', zone: 'faladie', points: 90, status: 'active', joined: t0 - 12 * day, orders: 2 },
      { id: 'C-05', name: 'Mariam Sangaré', phone: '+223 70 14 77 45', zone: 'sogoniko', points: 640, status: 'active', joined: t0 - 150 * day, orders: 14 },
      { id: 'C-06', name: 'Boubacar Cissé', phone: '+223 65 20 49 81', zone: 'lafiabougou', points: 0, status: 'suspended', joined: t0 - 60 * day, orders: 3, note: 'Trois annulations abusives signalées' },
      { id: 'C-07', name: 'Djeneba Koné', phone: '+223 78 63 11 29', zone: 'kalaban', points: 4120, status: 'active', joined: t0 - 400 * day, orders: 88 },
    ],
    partners: [],
    motos: [],
    missions: [],
    tx: [], audit: [], notifs: [], tickets: [], rentals: [], rechargeReq: [], payouts: [],
    chats: {},
    sec: { log: [], failed: [], sessions: [], alerts: [] },
    base: { clients: 12480, partners: 1046, verified: 892, active: 318, ordersMonth: 18240, revenueMonth: 25600000 },
    ui: {
      view: 'duo',
      client: { screen: 'welcome', authed: false, current: null, locked: false, sheet: null, auth: { phone: '', otp: '' }, draft: null, active: null, search: '', rating: 0, ratingText: '', promoInput: '' },
      partner: { screen: 'login', authed: false, locked: false, auth: { phone: '', otp: '' }, current: 'P-01', sheet: null, filters: { type: 'all', urgent: false, sort: 'dist', zone: 'all' }, wallet: { tab: 'buy', pack: 'p2', hist: 'buy' }, earnTab: 'week', ob: null, proof: {} },
      control: { authed: false, login: { email: '', pass: '', totp: '', step: 1 }, role: 'agent', agency: 'AG-ACI', page: 'a_home', sheet: null, f: { q: '', status: 'all', agency: 'all', vtype: 'all', svc: 'all' }, sel: null, draft: null, rejectReason: '' },
    },
  };
  S = s; // les fonctions ci-dessous lisent S

  const P = (id, name, zone, o) => {
    const z = ZONES[zone];
    s.partners.push(Object.assign({ id, name, first: name.split(' ')[0], zone, pos: { x: z.x + (rnd() - .5) * 90, y: z.y + (rnd() - .5) * 70 }, status: 'active', online: true, agency: 'AG-ACI', rating: 4.7, reviews: 60, missions: 40, zen: 120, reserved: 0, points: 300, joined: t0 - 120 * day, docs: { cni: 'valid', permis: 'valid', residence: 'valid', photo: 'valid', carte_grise: 'valid', assurance: 'valid' }, metrics: { success: .96, punct: .92, cancel: .03, sat: .95 }, vehicle: { type: 'perso', model: 'Jakarta JK125', plate: 'AB ' + Math.floor(1000 + rnd() * 8999) + ' MD' }, consent: true, earn: [] }, o));
  };
  P('P-01', 'Moussa Diarra', 'aci', { phone: '+223 76 45 12 08', rating: 4.8, reviews: 124, missions: 87, zen: 250, points: 640, joined: t0 - 260 * day, docs: { cni: 'valid', permis: 'valid', residence: 'valid', photo: 'valid', carte_grise: 'valid', assurance: 'renew' }, metrics: { success: .97, punct: .94, cancel: .02, sat: .96 }, vehicle: { type: 'perso', model: 'Jakarta JK125', plate: 'AB 4521 MD' } });
  P('P-02', 'Oumar Sidibé', 'hamdallaye', { phone: '+223 66 70 21 43', zen: 18, rating: 4.6, missions: 152 });
  P('P-03', 'Adama Konaté', 'badalabougou', { phone: '+223 79 31 08 66', agency: 'AG-BAD', zen: 96, rating: 4.9, reviews: 210, missions: 301, vehicle: { type: 'location', model: 'Haojue DK125', plate: 'GZ-M03', motoId: 'M-03' } });
  P('P-04', 'Kadiatou Dembélé', 'faladie', { phone: '+223 75 02 94 17', agency: 'AG-FAL', zen: 140, rating: 4.9, missions: 118 });
  P('P-05', 'Bakary Sanogo', 'sogoniko', { phone: '+223 70 55 63 20', agency: 'AG-FAL', zen: 62, online: false, missions: 64 });
  P('P-06', 'Issa Maïga', 'centre', { phone: '+223 65 47 80 31', zen: 210, rating: 4.5, missions: 39, vehicle: { type: 'location', model: 'Sanili SL150', plate: 'GZ-M06', motoId: 'M-06' } });
  P('P-07', 'Salif Coulibaly', 'magnambougou', { phone: '+223 78 10 26 54', agency: 'AG-FAL', zen: 75, missions: 71 });
  P('P-08', 'Hawa Touré', 'kalaban', { phone: '+223 76 90 14 38', status: 'pending', online: false, zen: 0, missions: 0, rating: 0, reviews: 0, points: 0, joined: t0 - 2 * day, agency: 'AG-ACI', docs: { cni: 'pending', permis: 'pending', residence: 'pending', photo: 'pending', carte_grise: 'missing', assurance: 'missing' }, vehicle: { type: 'location', model: '—', plate: '—' } });
  P('P-09', 'Lassina Kouyaté', 'lafiabougou', { phone: '+223 66 23 57 09', status: 'pending', online: false, zen: 0, missions: 0, rating: 0, reviews: 0, points: 0, joined: t0 - 5 * day, agency: 'AG-HAM', docs: { cni: 'valid', permis: 'refused', residence: 'valid', photo: 'valid', carte_grise: 'pending', assurance: 'pending' }, docNotes: { permis: 'Photo floue : les dates sont illisibles.' }, vehicle: { type: 'perso', model: 'Haojue KA150', plate: 'AC 7781 MD' } });
  P('P-10', 'Souleymane Kanté', 'hamdallaye', { phone: '+223 75 66 08 12', status: 'suspended', online: false, zen: 34, agency: 'AG-HAM', missions: 22, rating: 3.9, note: 'Suspendu le ' + dmy(t0 - 3 * day) + ' : comportement signalé par 2 clients' });

  // flotte supplémentaire (démo) pour une carte vivante
  const extra = [['Ousmane Ballo', 'centre'], ['Aïssata Doumbia', 'aci'], ['Mamadou Fofana', 'faladie'], ['Yacouba Sylla', 'sogoniko'], ['Daouda Keïta', 'kalaban'], ['Nouhoum Diakité', 'lafiabougou'], ['Fanta Camara', 'badalabougou'], ['Tiémoko Bengaly', 'magnambougou'], ['Boureima Guindo', 'hamdallaye'], ['Sekou Dao', 'centre'], ['Abdoulaye Tangara', 'faladie'], ['Karim Diabaté', 'aci']];
  extra.forEach(([n, z], i) => P('P-' + (11 + i), n, z, { phone: '+223 7' + (i % 9) + ' ' + (20 + i * 3) + ' ' + (31 + i * 5) + ' ' + (10 + i * 4), agency: s.agencies[i % 4].id, zen: 40 + Math.floor(rnd() * 200), missions: 20 + Math.floor(rnd() * 250), rating: Math.round((4.4 + rnd() * .55) * 10) / 10, reviews: 30 + Math.floor(rnd() * 200), online: i !== 5, vehicle: i % 3 === 0 ? { type: 'location', model: 'Haojue DK125', plate: 'GZ-M' + (20 + i) } : { type: 'perso', model: ['Jakarta JK125', 'Sanili SL150', 'Haojue KA150'][i % 3], plate: 'A' + 'BCDE'[i % 4] + ' ' + Math.floor(1000 + rnd() * 8999) + ' MD' } }));

  // revenus réalistes de Moussa sur un an (simulés) : 6 à 12 courses par jour (moins le dimanche), prix calculés
  // avec le vrai tarif moto entre deux vrais quartiers, 55 % payées en Mobile Money (frais 2 % pour le pilote), 45 % en espèces.
  // 60 derniers jours : une ligne par course ; avant : une ligne par jour (sum: true, n = nombre de courses).
  const mo = s.partners[0]; const zk = Object.keys(ZONES); const tm = s.settings.tariffs.moto; let total = 0;
  const ride = () => { let a, b, km; do { a = zk[Math.floor(rnd() * zk.length)]; b = zk[Math.floor(rnd() * zk.length)]; km = a === b ? 0 : routeKm(a, b); } while (km < 1 || km > 12); return r50(tm.base + tm.perKm * km); };
  for (let d = 364; d >= 0; d--) {
    const wd = new Date(t0 - d * day).getDay(); const n = d === 0 ? 3 : wd === 0 ? 3 + Math.floor(rnd() * 4) : 6 + Math.floor(rnd() * 7); total += n;
    if (d >= 60) { let g = 0, c = 0, f = 0, net = 0; for (let i = 0; i < n; i++) { const x = ride(), cm = Math.round(x * .1 / 25) * 25, ff = rnd() < .55 ? Math.round(x * .02 / 25) * 25 : 0; g += x; c += cm; f += ff; net += x - cm - ff; } mo.earn.push({ ts: t0 - d * day - 6 * 3600000, gross: g, commission: c, fee: f, net, zen: n * 5, sum: true, n }); continue; }
    for (let i = 0; i < n; i++) { const g = ride(); const cash = rnd() < .45; const c = Math.round(g * .1 / 25) * 25; const f = cash ? 0 : Math.round(g * .02 / 25) * 25; mo.earn.push({ ts: t0 - d * day - (11 - i) * 3600000, gross: g, commission: c, fee: f, net: g - c - f, zen: 4 + Math.floor(rnd() * 4), cash }); }
  }
  mo.missions = total; mo.joined = Math.min(mo.joined || t0, t0 - 400 * day);
  // retraits hebdomadaires de la part Mobile Money (les espèces sont déjà dans sa poche)
  for (let w = 1; w <= 8; w++) { const from = t0 - (w + 1) * 7 * day, to = t0 - w * 7 * day; const amt = Math.floor(mo.earn.filter(e => e.ts >= from && e.ts < to && !e.cash && !e.sum).reduce((x, e) => x + e.net, 0) * .9 / 500) * 500; if (amt >= 5000) s.payouts.push({ id: 'PO-' + (1060 - w), partnerId: 'P-01', amount: amt, method: 'Orange Money', ts: to + 9 * 3600000, status: 'paid' }); }

  // motos GOZEN
  const models = ['Haojue DK125', 'Jakarta JK125', 'Sanili SL150'];
  for (let i = 1; i <= 10; i++) {
    const id = 'M-' + String(i).padStart(2, '0');
    const st = i === 3 || i === 6 ? 'rented' : i === 8 ? 'maintenance' : i === 10 ? 'rented' : 'available';
    s.motos.push({ id, plate: 'GZ-' + id.replace('-', ''), model: models[i % 3], agency: s.agencies[i % 4].id, status: st, km: Math.floor(1200 + rnd() * 9000), nextService: Math.floor(200 + rnd() * 1500), partnerId: i === 3 ? 'P-03' : i === 6 ? 'P-06' : i === 10 ? 'P-07' : null, condition: i === 8 ? 'Plaquettes de frein à remplacer' : 'Bon état' });
  }
  s.rentals.push({ id: 'LO-201', partnerId: 'P-03', motoId: 'M-03', plan: 'semaine', start: t0 - 40 * day, status: 'active', nextDue: t0 + 2 * day, paid: 5 }, { id: 'LO-207', partnerId: 'P-06', motoId: 'M-06', plan: 'jour', start: t0 - 9 * day, status: 'active', nextDue: t0 + 0.4 * day, paid: 9 });

  // missions ouvertes (marketplace)
  const mk = (from, to, svc, client, o = {}) => {
    const q = quote(svc, from, to, o.veh || 'std');
    const m = Object.assign({ id: seq('GZ'), service: svc, from, to, km: q.km, price: q.total, zenCost: zenCostFor(q.km, svc === 'express' || o.urgent), commission: commissionFor(q.total), priority: svc === 'express' || o.urgent ? 'urgent' : 'normal', vehicle: o.veh || 'std', status: 'open', clientId: client, partnerId: null, createdAt: t0 - (o.ago || 5) * 60000, otp: code4(), payment: o.pay || 'orange', note: o.note || '', recipient: o.rec || { name: '', phone: '' }, progress: 0, log: [{ s: 'open', ts: t0 - (o.ago || 5) * 60000 }], proof: {}, chat: [] }, o.extra || {});
    s.missions.push(m); return m;
  };
  mk('aci', 'faladie', 'colis', 'C-02', { ago: 3, note: 'Carton fragile : vaisselle', rec: { name: 'Awa Diallo', phone: '+223 76 00 11 22' } });
  mk('centre', 'badalabougou', 'docs', 'C-03', { ago: 6, note: 'Dossier à remettre à l’accueil de la banque' });
  mk('hamdallaye', 'aci', 'express', 'C-05', { ago: 1, note: 'Clé USB oubliée, réunion à 10 h' });
  mk('sogoniko', 'magnambougou', 'courses', 'C-07', { ago: 9, note: 'Pain, lait, 2 kg de riz (budget max 6 000 FCFA)' });
  mk('lafiabougou', 'centre', 'moto', 'C-04', { ago: 2 });
  mk('kalaban', 'aci', 'objets', 'C-03', { ago: 14, veh: 'cargo', note: 'Petit ventilateur sur pied' });

  // historique client Aminata (terminé)
  [['aci', 'badalabougou', 'colis', 3], ['aci', 'hamdallaye', 'moto', 6], ['centre', 'aci', 'courses', 11]].forEach(([f, t, sv, d], i) => {
    const m = mk(f, t, sv, 'C-01', { ago: d * 1440 });
    Object.assign(m, { status: 'done', partnerId: ['P-01', 'P-04', 'P-03'][i], rating: 5, doneAt: t0 - d * day + 1800000 });
    m.log.push({ s: 'done', ts: m.doneAt });
  });

  // transactions Zen (portefeuille Moussa et autres)
  const T = (o) => s.tx.push(Object.assign({ id: seq('TX'), status: 'ok' }, o));
  T({ ts: t0 - 6 * day, type: 'zen_buy', partnerId: 'P-01', zen: 240, fcfa: 10000, method: 'Orange Money', ref: 'OM-88213' });
  T({ ts: t0 - 3 * day, type: 'zen_buy', partnerId: 'P-01', zen: 110, fcfa: 5000, method: 'Agence ACI 2000', by: 'Awa Traoré', ref: 'AG-55102' });
  for (let i = 0; i < 6; i++) T({ ts: t0 - (i + 1) * 9 * 3600000, type: 'zen_consume', partnerId: 'P-01', zen: 4 + (i % 3), ref: 'GZ-10' + (20 + i) });
  T({ ts: t0 - 2 * day, type: 'zen_release', partnerId: 'P-01', zen: 5, ref: 'GZ-1019', note: 'Mission annulée par le client' });
  T({ ts: t0 - 1 * day, type: 'zen_buy', partnerId: 'P-03', zen: 240, fcfa: 10000, method: 'Moov Money', ref: 'MV-20931' });
  T({ ts: t0 - 5 * 3600000, type: 'zen_buy', partnerId: 'P-04', zen: 110, fcfa: 5000, method: 'Agence Faladié', by: 'Rokia Samaké', ref: 'AG-55140' });
  T({ ts: t0 - 2 * 3600000, type: 'order_pay', clientId: 'C-03', fcfa: 1750, method: 'Orange Money', ref: 'GZ-1040' });

  s.rechargeReq.push({ id: 'RCH-4471', partnerId: 'P-02', packId: 'p2', ts: t0 - 20 * 60000, status: 'pending', agency: 'AG-ACI' });

  s.tickets.push(
    { id: 'TK-311', type: 'reclamation', from: 'client', who: 'Fatoumata Diallo', missionId: 'GZ-1040', subject: 'Colis livré avec 25 min de retard', status: 'open', ts: t0 - 50 * 60000 },
    { id: 'TK-309', type: 'incident', from: 'partner', who: 'Adama Konaté', missionId: 'GZ-1036', subject: 'Destinataire injoignable à Kalaban-Coura', status: 'progress', ts: t0 - 3 * 3600000, agent: 'Awa Traoré' },
    { id: 'TK-302', type: 'reclamation', from: 'client', who: 'Mariam Sangaré', missionId: 'GZ-1022', subject: 'Montant débité deux fois (Orange Money)', status: 'closed', ts: t0 - 2 * day, agent: 'Kadiatou Keïta' });

  s.audit.push(
    { id: 'AU-1', ts: t0 - 30 * 60000, who: 'Awa Traoré', role: 'Agente · Agence ACI 2000', action: 'Vente de 110 Zen (5 000 FCFA, espèces)', target: 'Issa Maïga' },
    { id: 'AU-2', ts: t0 - 3 * 3600000, who: 'Kadiatou Keïta', role: 'Administratrice centrale', action: 'Commission modifiée : 12 % → 10 %', target: 'Tarifs' },
    { id: 'AU-3', ts: t0 - 3 * day, who: 'Modibo Kanté', role: 'Responsable · Agence Hamdallaye', action: 'Compte pilote suspendu', target: 'Souleymane Kanté' });

  s.notifs.push(
    { id: 'NT-1', to: 'client:C-01', title: 'Votre code BKO500 est actif', body: '−20 % sur vos 3 prochaines livraisons.', kind: 'info', channel: 'push', ts: t0 - 2 * 3600000, read: false },
    { id: 'NT-2', to: 'partner:P-01', title: 'Assurance à renouveler', body: 'Votre attestation expire dans 12 jours. Téléversez la nouvelle dans Mon dossier.', kind: 'warn', channel: 'push', ts: t0 - 5 * 3600000, read: false },
    { id: 'NT-3', to: 'partner:P-01', title: 'Recharge confirmée', body: '110 Zen ajoutés par l’Agence ACI 2000. Reçu AG-55102.', kind: 'ok', channel: 'sms', ts: t0 - 3 * day, read: true });

  s.sec.failed.push({ ts: t0 - 40 * 60000, app: 'GOZEN Control', who: 'inconnu@gmail.com', reason: 'Mot de passe incorrect (3 essais, IP bloquée 15 min)' }, { ts: t0 - 6 * 3600000, app: 'GOZEN Pilote', who: '+223 66 •• •• 12', reason: 'OTP incorrect' });
  s.sec.sessions.push({ id: 'SE-1', who: 'Rokia Samaké', app: 'GOZEN Control', device: 'Windows · Chrome · Agence Faladié', ts: t0 - 25 * 60000, method: 'Mot de passe + TOTP + clé d’accès' }, { id: 'SE-2', who: 'Adama Konaté', app: 'GOZEN Pilote', device: 'Tecno Spark · Badalabougou', ts: t0 - 70 * 60000, method: 'OTP SMS + empreinte' });
  s.sec.alerts.push({ id: 'AL-1', ts: t0 - 40 * 60000, level: 'bad', text: '3 échecs de connexion sur GOZEN Control depuis une IP inconnue : IP bloquée 15 min' }, { id: 'AL-2', ts: t0 - 2 * 3600000, level: 'warn', text: 'Vente de Zen inhabituelle : 4 recharges en 10 min pour un même pilote (Agence Hamdallaye)' });
  s.chats = {};
  return s;
}
