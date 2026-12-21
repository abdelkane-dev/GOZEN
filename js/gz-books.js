/* GOZEN Control · Bloc 12 : les comptes de GOZEN.
   1. Livre de comptes de l'Admin : chaque jour, chaque semaine (lundi à dimanche), chaque mois, chaque année du calendrier,
      avec des chiffres exacts (aucun pourcentage) : argent payé par les clients, gagné, dépensé, ce qui reste, et le cumul.
   2. Primes automatiques des agents : calculées chaque mois selon des règles fixes et ajoutées à la paie.
   3. Mode de versement de la paie : par le fournisseur de paiement si son offre le permet, sinon depuis le compte
      bancaire de l'entreprise (à confirmer avec le fournisseur, voir docs/decisions.md).
   Maquette · données simulées : l'activité qui sert aux primes est tirée au hasard, de façon stable pour un mois donné. */
'use strict';
const GZB_DAY = 86400000;
const GZB_MAX_OFF = { day: 730, week: 104, month: 24, year: 2 };
const gzbD0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
const gzbAgo = d => Math.round((+gzbD0(now()) - +gzbD0(+d)) / GZB_DAY);
const gzbDm = (d, o) => d.toLocaleDateString('fr-FR', o);

/* une période du calendrier → jours couverts (jusqu'à aujourd'hui) et lignes du livre */
function gzbRange(per, off) {
  const t = gzbD0(now()); const y = t.getFullYear(), m = t.getMonth(); let a, b, label; const rows = [];
  if (per === 'day') { a = new Date(y, m, t.getDate() - off); b = a; label = off === 0 ? 'Aujourd’hui, ' + gzbDm(a, { day: 'numeric', month: 'long' }) : off === 1 ? 'Hier, ' + gzbDm(a, { day: 'numeric', month: 'long' }) : gzbDm(a, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
  else if (per === 'week') { const dow = (t.getDay() + 6) % 7; a = new Date(y, m, t.getDate() - dow - 7 * off); b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6); label = `Semaine du ${gzbDm(a, { day: 'numeric', month: a.getMonth() === b.getMonth() ? undefined : 'long' })} au ${gzbDm(b, { day: 'numeric', month: 'long', year: 'numeric' })}`; }
  else if (per === 'month') { a = new Date(y, m - off, 1); b = new Date(y, m - off + 1, 0); label = gzbDm(a, { month: 'long', year: 'numeric' }); label = label[0].toUpperCase() + label.slice(1); }
  else { a = new Date(y - off, 0, 1); b = new Date(y - off, 11, 31); label = 'Année ' + (y - off); }
  const end = +b > +t ? t : b; const partial = +b > +t;
  if (per === 'week' || per === 'month') for (let d = new Date(a); +d <= +end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) rows.push({ l: gzbDm(d, { weekday: 'short', day: 'numeric' }).replace('.', ''), fromAgo: gzbAgo(d), n: 1 });
  if (per === 'year') for (let i = 0; i < 12; i++) { const s = new Date(a.getFullYear(), i, 1); if (+s > +end) break; const e = new Date(a.getFullYear(), i + 1, 0); const ee = +e > +end ? end : e; rows.push({ l: gzbDm(s, { month: 'long' }), fromAgo: gzbAgo(ee), n: gzbAgo(s) - gzbAgo(ee) + 1 }); }
  const fromAgo = gzbAgo(end), n = gzbAgo(a) - fromAgo + 1;
  return { per, off, label, partial, fromAgo, n, rows, a, end };
}
/* livre : une ligne par jour (semaine, mois) ou par mois (année), avec le total et le cumul */
function gzbLedger(R) {
  const rows = R.rows.map(r => Object.assign(gzpFinSum(r.fromAgo, r.n), { l: r.l }));
  let cum = 0; for (const r of rows) { cum += r.net; r.cum = cum; }
  const tot = R.rows.length ? rows.reduce((t, r) => { t.rides += r.rides; t.volume += r.volume; t.zen += r.zen; t.g += r.g; t.p += r.p; for (const k in r.gains) t.gains[k] = (t.gains[k] || 0) + r.gains[k]; for (const k in r.loss) t.loss[k] = (t.loss[k] || 0) + r.loss[k]; return t; }, { rides: 0, volume: 0, zen: 0, g: 0, p: 0, gains: {}, loss: {} }) : gzpFinSum(R.fromAgo, R.n);
  tot.net = tot.g - tot.p; return { rows, tot };
}
const gzbSigned = v => `${v < 0 ? '−' : ''}${fcfa(Math.abs(v))}`;
function gzbNavHTML(R) {
  const max = GZB_MAX_OFF[R.per] || 0;
  return `<div class="gzb-nav" role="group" aria-label="Choisir la période"><button class="cx-ib" data-a="k_finOff" data-v="1" aria-label="Période précédente"${R.off >= max ? ' disabled' : ''}>${ic('back', 'sm')}</button><b>${esc(R.label)}</b><button class="cx-ib gzb-next" data-a="k_finOff" data-v="-1" aria-label="Période suivante"${R.off ? '' : ' disabled'}>${ic('back', 'sm')}</button>${R.off ? `<button class="btn sm" data-a="k_finOff" data-v="0">${R.per === 'day' ? 'Aujourd’hui' : 'Période en cours'}</button>` : ''}</div>`;
}
function gzbLedgerHTML(R, L) {
  if (!R.rows.length) return '';
  const head = R.per === 'year' ? 'Mois' : 'Jour';
  return `<div class="gzb-led"><div class="gzb-led-h"><h3>Livre de comptes · ${esc(R.label.toLowerCase().startsWith('semaine') ? R.label : 'détail par ' + (R.per === 'year' ? 'mois' : 'jour'))}</h3><button class="btn sm" data-a="k_finCsv">${ic('doc', 'sm')}Exporter ce livre (CSV)</button></div>
    <div class="tbl-wrap"><table class="tbl gzb-tbl"><thead><tr><th>${head}</th><th class="r">Courses</th><th class="r">Payé par les clients</th><th class="r">Gagné</th><th class="r">Dépensé</th><th class="r">Reste</th><th class="r">Cumul</th></tr></thead>
    <tbody>${L.rows.map(r => `<tr><td>${esc(r.l)}</td><td class="r num">${fmt(r.rides)}</td><td class="r num">${fcfa(r.volume)}</td><td class="r num in">+${fcfa(r.g)}</td><td class="r num out">−${fcfa(r.p)}</td><td class="r num"><b>${gzbSigned(r.net)}</b></td><td class="r num muted">${gzbSigned(r.cum)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td>Total</td><td class="r num">${fmt(L.tot.rides)}</td><td class="r num">${fcfa(L.tot.volume)}</td><td class="r num in">+${fcfa(L.tot.g)}</td><td class="r num out">−${fcfa(L.tot.p)}</td><td class="r num"><b>${gzbSigned(L.tot.net)}</b></td><td></td></tr></tfoot></table></div></div>`;
}

/* ---------- 2. primes automatiques ---------- */
const gzbHash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
/* règles fixes, en francs (jamais en pourcentage) */
const GZB_RULES = {
  cash: { act: 'clients servis au guichet', base: 400, rate: 100, unit: 'client' },
  onboard: { act: 'dossiers pilotes validés', base: 25, rate: 1000, unit: 'dossier' },
  ops: { act: 'contrôles terrain faits', base: 30, rate: 1500, unit: 'contrôle' },
  support: { act: 'réclamations résolues dans le délai', base: 120, rate: 250, unit: 'réclamation' },
  chef: { act: 'objectif de l’agence', team: 25000 },
  dir: { act: 'objectif de l’agence', team: 50000 },
};
const GZB_PRESENCE = 5000, GZB_TEAM = 10000;
const gzbType = em => typeof gzrType === 'function' ? gzrType(em) : 'cash';
function gzbBonus(x, month) {
  if (!x || !x.email || x.active === false) return { lines: [], total: 0 };
  month = month || trMonth(); const t = gzbType(x.email); const r = GZB_RULES[t] || GZB_RULES.cash; const lines = [];
  const goal = gzbHash(x.agency + month) % 3 !== 0; const present = gzbHash(x.email + month + 'p') % 5 !== 0;
  if (r.rate) {
    const done = Math.round(r.base * (0.8 + (gzbHash(x.email + month) % 70) / 100)); const extra = Math.max(0, done - r.base);
    lines.push({ l: `Activité : ${fmt(done)} ${r.act}`, why: `${fmt(r.rate)} F par ${r.unit} au-delà de ${fmt(r.base)}`, amt: extra * r.rate });
  }
  lines.push({ l: goal ? 'Objectif de l’agence atteint' : 'Objectif de l’agence non atteint', why: r.team ? `${fmt(r.team)} F pour le responsable si l’objectif est atteint` : `${fmt(GZB_TEAM)} F pour chaque agent si l’objectif est atteint`, amt: goal ? (r.team || GZB_TEAM) : 0 });
  lines.push({ l: present ? 'Aucun retard ni absence' : 'Retard ou absence ce mois', why: `${fmt(GZB_PRESENCE)} F de prime d’assiduité`, amt: present ? GZB_PRESENCE : 0 });
  return { t, lines, total: lines.reduce((s, l) => s + l.amt, 0) };
}
trPrime = x => gzbBonus(x).total;
const gzbMode = () => (S.settings && S.settings.payMode) === 'bank' ? 'bank' : 'provider';
const gzbModeL = () => gzbMode() === 'bank' ? 'par virement depuis le compte bancaire de l’entreprise' : 'par le fournisseur de paiement (LigdiCash)';

function gzbPrimesHTML() {
  const T = trState(); const staff = (S.staff || []).filter(x => x.active);
  const rows = staff.map(x => { const B = gzbBonus(x); const paid = T.pay[trMonth() + ':' + x.email]; return `<tr><td><b>${esc(x.name)}</b><small class="muted" style="display:block">${esc(typeof gzrName === 'function' ? gzrName(B.t, x.email) : x.post || '')} · ${esc(agencyName(x.agency))}</small></td>
    <td><ul class="gzb-pl">${B.lines.map(l => `<li><span>${esc(l.l)}<small>${esc(l.why)}</small></span><b class="num">${l.amt ? '+' + fcfa(l.amt) : '0 FCFA'}</b></li>`).join('')}</ul></td>
    <td class="r num">${fcfa(trBase(x))}</td><td class="r num">+${fcfa(B.total)}</td><td class="r num"><b>${fcfa(trBase(x) + B.total)}</b>${paid ? `<small class="muted" style="display:block">versé le ${dmy(paid.ts)}</small>` : ''}</td></tr>`; }).join('');
  const tb = staff.reduce((s, x) => s + trBase(x), 0), tp = staff.reduce((s, x) => s + gzbBonus(x).total, 0);
  return panel('Primes du mois · calculées automatiquement', `<p class="tiny gzb-lead">Chaque prime suit une règle fixe en francs et s’ajoute au salaire de base. Le total est versé avec la paie et inscrit au journal. Activité simulée pour la maquette.</p>
    <div class="tbl-wrap"><table class="tbl gzb-tbl"><thead><tr><th>Agent</th><th>Détail des primes</th><th class="r">Salaire de base</th><th class="r">Primes</th><th class="r">À verser</th></tr></thead><tbody>${rows}</tbody>
    <tfoot><tr><td>Total · ${staff.length} agents</td><td></td><td class="r num">${fcfa(tb)}</td><td class="r num">+${fcfa(tp)}</td><td class="r num"><b>${fcfa(tb + tp)}</b></td></tr></tfoot></table></div>`, { flush: true });
}
function gzbModeHTML() {
  const m = gzbMode();
  return panel('Versement de la paie', `<div class="seg sm" role="radiogroup" aria-label="Mode de versement"><button role="radio" aria-checked="${m === 'provider'}" aria-pressed="${m === 'provider'}" data-a="k_payMode" data-v="provider">Fournisseur</button><button role="radio" aria-checked="${m === 'bank'}" aria-pressed="${m === 'bank'}" data-a="k_payMode" data-v="bank">Compte entreprise</button></div>
    <p class="tiny gzb-lead">${m === 'provider' ? 'La paie part directement des revenus GOZEN vers le compte bancaire de chaque agent, par le fournisseur de paiement.' : 'Les revenus GOZEN sont d’abord virés sur le compte bancaire de l’entreprise, puis la paie part de ce compte vers chaque agent.'}</p>
    <p class="gzb-warn">${ic('alert', 'sm')}<span>À confirmer avec le fournisseur : le versement direct vers un compte bancaire est-il possible ? Sinon, passez par le compte de l’entreprise.</span></p>`);
}
{
  const tr0 = PAGES.d_treasury;
  PAGES.d_treasury = function () {
    let h = tr0.apply(this, arguments);
    const add = `<div class="gzb-pay">${gzbPrimesHTML()}${gzbModeHTML()}</div>`;
    const j = h.indexOf('<div class="cx-grid g-21">');
    return j > 0 ? h.slice(0, j) + add + h.slice(j) : h + add;
  };
  PAGES.d_treasury.gzpSec = tr0.gzpSec;
}

Object.assign(A, {
  k_finOff: d => {
    const k = K(); const per = GZP_PER[k.finPer] ? k.finPer : 'month'; const v = Number(d.v);
    if (![1, -1, 0].includes(v)) return;
    k.finOff = v === 0 ? 0 : Math.min(GZB_MAX_OFF[per], Math.max(0, (k.finOff | 0) + v)); commit();
  },
  k_finCsv: () => {
    if (K().role !== 'admin') { denyAccess('Livre de comptes'); commit(); return; }
    const k = K(); const per = GZP_PER[k.finPer] ? k.finPer : 'month'; const R = gzbRange(per, k.finOff | 0); const L = gzbLedger(R);
    const rows = [['Période', R.label], [], [R.per === 'year' ? 'Mois' : 'Jour', 'Courses', 'Payé par les clients (FCFA)', 'Gagné (FCFA)', 'Dépensé (FCFA)', 'Reste (FCFA)', 'Cumul (FCFA)'],
      ...L.rows.map(r => [r.l, r.rides, r.volume, r.g, r.p, r.net, r.cum]), ['Total', L.tot.rides, L.tot.volume, L.tot.g, L.tot.p, L.tot.net, ''], [], ['Maquette · données simulées']];
    csvDownload('gozen-comptes-' + R.label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.csv', rows);
    audit('Livre de comptes exporté', R.label); commit(); toast('control', 'Livre de comptes exporté : ' + R.label);
  },
  k_payMode: d => {
    if (K().role !== 'admin') { denyAccess('Mode de versement de la paie'); commit(); return; }
    if (!['provider', 'bank'].includes(d.v) || gzbMode() === d.v) return;
    requireBio('control', 'Changer le mode de versement de la paie', () => {
      S.settings.payMode = d.v; audit('Mode de versement de la paie : ' + gzbModeL(), 'Trésorerie'); commit(); toast('control', 'Paie versée désormais ' + gzbModeL());
    });
  },
});
/* changer de type de période revient à la période en cours */
{ const fp = A.k_finPer; A.k_finPer = d => { K().finOff = 0; fp(d); }; }

/* ---------- 4. pointage des heures : géré par l'agence, résumé pour l'Admin ----------
   Horaire prévu : 8 h à 17 h avec 1 h de pause, du lundi au samedi. Retard : arrivée plus de 10 minutes après l'heure.
   L'arrivée du jour vient de la vraie « prise de poste » de l'agent ; les jours passés sont simulés (stables).
   La directrice ou le chef valide les heures du mois ; l'Admin ne fait que voir le résumé, qui sert à la prime d'assiduité. */
const GZB_START = 8 * 60, GZB_END = 17 * 60, GZB_LATE = 10, GZB_PAUSE = 60;
const gzbHm = m => `${String(Math.floor(m / 60)).padStart(2, '0')} h ${String(m % 60).padStart(2, '0')}`;
const gzbBooks = () => (S.books || (S.books = { clockOk: {} }));
function gzbClockDays(x, month) {
  month = month || trMonth(); const [y, m] = month.split('-').map(Number); const t = gzbD0(now()); const days = [];
  const real = typeof gzqS === 'function' ? (gzqS().shifts || []) : [];
  for (let d = new Date(y, m - 1, 1); d.getMonth() === m - 1 && +d <= +t; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const key = d.toISOString().slice(0, 10); const l = gzbDm(d, { weekday: 'short', day: 'numeric' }).replace('.', '');
    if (d.getDay() === 0) { days.push({ key, l, off: true }); continue; }
    const today = +d === +t;
    if (today) {
      const o = real.filter(s => s.who === x.name && s.kind === 'open' && +gzbD0(s.ts) === +t).pop(); const c = real.find(s => s.who === x.name && s.kind === 'close' && +gzbD0(s.ts) === +t);
      if (!o) { days.push({ key, l, today: true, none: true }); continue; }
      const inn = new Date(o.ts).getHours() * 60 + new Date(o.ts).getMinutes(); const out = c ? new Date(c.ts).getHours() * 60 + new Date(c.ts).getMinutes() : null;
      days.push({ key, l, today: true, inn, out, late: Math.max(0, inn - GZB_START - GZB_LATE) ? inn - GZB_START : 0, min: out != null ? Math.max(0, out - inn - GZB_PAUSE) : 0 }); continue;
    }
    const h = gzbHash(x.email + key);
    if (h % 37 === 0) { days.push({ key, l, absent: true }); continue; }
    const late = h % 100 < 7 ? 11 + h % 25 : 0; const inn = late ? GZB_START + late : GZB_START - 12 + (h >> 3) % 20; const out = GZB_END + (h >> 6) % 30;
    days.push({ key, l, inn, out, late, min: out - inn - GZB_PAUSE });
  }
  return days;
}
function gzbClock(x, month) {
  const days = gzbClockDays(x, month); const work = days.filter(d => !d.off && !d.none);
  return { days, min: work.reduce((s, d) => s + (d.min || 0), 0), worked: work.filter(d => !d.absent).length, late: work.filter(d => d.late).length, lateMin: work.reduce((s, d) => s + (d.late || 0), 0), absent: work.filter(d => d.absent).length };
}
const gzbHours = min => `${fmt(Math.floor(min / 60))} h${min % 60 ? ' ' + String(min % 60).padStart(2, '0') : ''}`;
const gzbClockOk = (ag, month) => gzbBooks().clockOk[(month || trMonth()) + ':' + ag];
/* la prime d'assiduité suit le pointage : aucune absence et au plus 2 retards dans le mois */
{
  const b0 = gzbBonus;
  gzbBonus = function (x, month) {
    const B = b0(x, month); if (!B.lines.length) return B;
    const C = gzbClock(x, month); const ok = C.absent === 0 && C.late <= 2; const i = B.lines.length - 1;
    B.lines[i] = { l: `Pointage : ${gzbHours(C.min)}, ${C.late} retard${C.late > 1 ? 's' : ''}, ${C.absent} absence${C.absent > 1 ? 's' : ''}`, why: `${fmt(GZB_PRESENCE)} F si aucune absence et au plus 2 retards`, amt: ok ? GZB_PRESENCE : 0 };
    B.total = B.lines.reduce((s, l) => s + l.amt, 0); B.clock = C; return B;
  };
}
/* Admin : on voit si chaque agence a validé les heures du mois (lecture seule) */
{
  const p0 = gzbPrimesHTML;
  gzbPrimesHTML = function () {
    const ags = [...new Set((S.staff || []).filter(x => x.active).map(x => x.agency))];
    const st = ags.map(a => { const v = gzbClockOk(a); return `<span class="chip ${v ? 'ok' : 'warn'}">${esc(agencyName(a))} : ${v ? 'heures validées le ' + dmy(v.ts) : 'heures à valider par l’agence'}</span>`; }).join(' ');
    return p0().replace('<div class="tbl-wrap">', `<p class="gzb-lead gzb-chips">${st}</p><div class="tbl-wrap">`);
  };
}
A.k_clockOk = () => {
  const k = K(); if (k.role === 'admin' || !canAccess('a_clock')) { denyAccess('Pointage de l’équipe'); commit(); return; }
  const ag = k.agency; if (gzbClockOk(ag)) return;
  gzbBooks().clockOk[trMonth() + ':' + ag] = { ts: now(), by: currentActor().name };
  audit(`Heures de ${trMonthName()} validées`, agencyName(ag)); commit(); toast('control', 'Heures du mois validées et transmises pour la paie');
};
A.k_clockSel = d => { K().clockSel = (S.staff || []).some(x => x.email === d.e) && K().clockSel !== d.e ? d.e : ''; commit(); };
