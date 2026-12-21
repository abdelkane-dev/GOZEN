/* GOZEN Control · trésorerie (Administration) et portefeuille des agents (Agence).
   Organisation de l'argent, en comptes séparés :
   1. Séquestre clients : l'argent payé par les clients via LigdiCash, bloqué jusqu'à la fin de la mission.
   2. Revenus GOZEN : commissions des missions accomplies et ventes de Zen. Seul compte d'où l'on peut payer.
   3. Caisses des agences : espèces du guichet, remises chaque soir (clôture de caisse).
   4. Portefeuilles : pilotes (gains) et agents (salaires et primes), retirables via LigdiCash.
   Toute sortie des revenus GOZEN exige Face ID ou empreinte, une liste blanche de comptes et une double signature
   au-delà du seuil. Tout est simulé. */
'use strict';

const TR_SEUIL = 500000;        // au-delà : deuxième signature obligatoire
const TR_PLAFOND = 5000000;     // plafond de sortie par jour
const TR_SALARY = { lead: 175000, cash: 140000, onboard: 140000, ops: 150000, support: 130000 };
/* paie d'un agent = salaire de base + primes automatiques du mois (calculées dans gz-books.js) */
let trPrime = () => 0;
const trBase = x => TR_SALARY[x && x.profile] || 130000;
const trAmount = x => trBase(x) + trPrime(x);

function trState() {
  if (!S.treasury) {
    const t = now(), d = 86400000;
    S.treasury = {
      banks: [{ id: 'BK-1', name: 'Compte courant GOZEN', bank: 'Banque partenaire (simulée)', num: 'ML•• •••• •••• 4821', ok: true }, { id: 'BK-2', name: 'Compte épargne GOZEN', bank: 'Banque partenaire (simulée)', num: 'ML•• •••• •••• 7730', ok: true }],
      out: [{ id: 'VR-1002', ts: t - 9 * d, kind: 'bank', label: 'Virement vers Compte courant GOZEN', amount: 2500000, status: 'done', by: 'Kadiatou Keïta', by2: 'Adama Sangaré (DAF)', seed: true }],
      pay: {}, journal: [
        { ts: t - 9 * d, label: 'Virement banque VR-1002', debit: 'Banque GOZEN', credit: 'Revenus GOZEN', amount: 2500000, by: 'Kadiatou Keïta' },
        { ts: t - 30 * d, label: 'Paie de novembre · 6 agents', debit: 'Portefeuilles agents', credit: 'Revenus GOZEN', amount: 855000, by: 'Kadiatou Keïta' }],
    };
  }
  return S.treasury;
}
const trMonth = () => new Date(now()).toISOString().slice(0, 7);
const trMonthName = () => new Date(now()).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
function trFigures() {
  const T = trState();
  const held = S.missions.filter(m => escrowOf(m) === 'held' && m.status !== 'cancelled').reduce((s, m) => s + m.price, 0);
  const com = S.missions.filter(m => m.status === 'done' && m.escrow === 'released').reduce((s, m) => s + m.commission, 0);
  const zenSales = S.tx.filter(x => x.type === 'zen_buy').reduce((s, x) => s + (x.fcfa || 0), 0);
  const recovered = S.tx.filter(x => x.type === 'debt_pay').reduce((s, x) => s + (x.fcfa || 0), 0);
  const outs = T.out.filter(o => !o.seed && (o.status === 'done' || o.status === 'pending2')).reduce((s, o) => s + o.amount, 0);
  const paid = Object.values(T.pay).reduce((s, x) => s + x.amount, 0);
  const avail = 6120000 + com + zenSales + recovered - outs - paid;
  const penalties = S.partners.reduce((s, p) => s + debtLeft(p.id), 0);
  const staff = (S.staff || []).filter(x => x.active);
  const due = staff.filter(x => !T.pay[trMonth() + ':' + x.email]).reduce((s, x) => s + (trAmount(x)), 0);
  const today = T.out.filter(o => o.ts > now() - 86400000 && o.status !== 'rejected').reduce((s, o) => s + o.amount, 0) + Object.values(T.pay).filter(x => x.ts > now() - 86400000).reduce((s, x) => s + x.amount, 0);
  return { held, avail, penalties, due, staff, today };
}
const trLog = (label, debit, credit, amount) => trState().journal.unshift({ ts: now(), label, debit, credit, amount, by: currentActor().name });

/* ---------- Administration : trésorerie et comptabilité ---------- */
const trTotal = acc => acc.reduce((t, a) => t + Math.max(0, a[2]), 0);
const trPct = (v, acc) => { const t = trTotal(acc); return t ? Math.round(Math.max(0, v) * 100 / t) : 0; };
const trPctL = (v, acc) => { const p = trPct(v, acc); return p === 0 && v > 0 ? '< 1' : p; }; /* libellé : jamais « 0 % » pour un compte non vide */
/* bandeau principal : total sous gestion, répartition entre les quatre comptes, entrées et sorties du mois */
function trHero(acc, F) {
  const T = trState(); const tot = trTotal(acc); const m0 = new Date(now()); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  const outM = T.journal.filter(j => j.ts >= +m0).reduce((t, j) => t + j.amount, 0) + T.out.filter(o => !o.seed && o.ts >= +m0 && o.status === 'done').reduce((t, o) => t + o.amount, 0);
  const inM = S.tx.filter(x => x.ts >= +m0 && ['zen_buy', 'order_pay', 'debt_pay'].includes(x.type)).reduce((t, x) => t + (x.fcfa || 0), 0);
  return `<section class="cx-panel cx-tr-hero"><div class="cx-tr-hero-main"><span class="cx-tr-eyebrow">Total sous gestion · 4 comptes séparés</span><b class="cx-tr-total num" title="${fcfa(tot)}">${fcfa(tot)}</b>
    <div class="cx-tr-split" role="img" aria-label="Répartition : ${acc.map(a => a[1] + ' ' + fcfa(Math.max(0, a[2]))).join(', ')}">${acc.map((a, n) => `<i class="trs${n}" style="width:${trPct(a[2], acc)}%"></i>`).join('')}</div>
    <div class="cx-tr-legend">${acc.map((a, n) => `<span><i class="cx-tr-dot trs${n}"></i>${a[1]}</span>`).join('')}</div></div>
    <div class="cx-tr-hero-side"><div><span>Entrées du mois</span><b class="num cx-pos">+${fcfa(inM)}</b></div><div><span>Sorties du mois</span><b class="num">−${fcfa(outM)}</b></div><div><span>Paie restant à verser</span><b class="num">${fcfa(F.due)}</b></div></div></section>`;
}
PAGES.d_treasury = () => {
  const T = trState(); const F = trFigures(); const f = K().trForm || (K().trForm = { amount: '1000000', bank: 'BK-1', note: '' });
  const accounts = [['shield', 'Séquestre clients', F.held, 'Bloqué. Versé au pilote à la fin de la mission, sinon remboursé au client.', 'warn'],
    ['cash', 'Revenus GOZEN', F.avail, 'Commissions et ventes de Zen. Seul compte d’où partent les paiements.', 'ok'],
    ['building', 'Caisses des agences', 1284500, 'Espèces des guichets, remises à chaque clôture.', ''],
    ['wallet', 'Portefeuilles', S.partners.reduce((s, p) => s + payoutAvailable(p), 0), 'Gains des pilotes et paie des agents, retirables via LigdiCash.', '']];
  const amt = Math.round(Number(String(f.amount).replace(/\s/g, '')) || 0);
  return head('Trésorerie et comptabilité', 'Quatre comptes séparés, chaque sortie signée et journalisée', demoNote) +
    trHero(accounts, F) +
    `<div class="cx-tr-acc">${accounts.map(([i, l, v, s, t], n) => `<div class="cx-tr-card${t ? ' t-' + t : ''}"><div class="cx-tr-top"><span class="cx-kpi-ic">${ic(i)}</span><span class="cx-tr-pc"><i class="cx-tr-dot trs${n}"></i></span></div><span class="cx-tr-l">${l}</span><b class="num">${fcfa(v)}</b><p>${s}</p></div>`).join('')}</div>
    <div class="cx-grid g-21"><div class="cx-col">
    ${panel('Paie du mois · ' + trMonthName(), `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Agent</th><th>Agence</th><th>Poste</th><th class="r">Montant</th><th>Statut</th><th></th></tr></thead><tbody>${F.staff.map(x => { const p = T.pay[trMonth() + ':' + x.email]; const a = trAmount(x); return `<tr><td><b>${esc(x.name)}</b></td><td>${esc(agencyName(x.agency))}</td><td>${esc(x.post || "")}</td><td class="r num">${fcfa(a)}${trPrime(x) ? `<small class="muted" style="display:block">dont ${fcfa(trPrime(x))} de primes</small>` : ""}</td><td>${p ? `<span class="chip ok">Payé ${dmy(p.ts)}</span>` : '<span class="chip warn">À payer</span>'}</td><td class="r">${p ? '' : `<button class="btn light sm" data-a="k_trPay" data-e="${esc(x.email)}">Payer</button>`}</td></tr>`; }).join('')}</tbody></table></div>
      <div class="cx-tr-foot"><span>Reste à verser : <b class="num">${fcfa(F.due)}</b></span>${F.due ? `<button class="btn primary sm" data-a="k_trPayAll">${ic('send', 'sm')}Payer tous les agents</button>` : ''}</div>`, { flush: true })}
    ${panel('Mouvements · journal comptable', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Écriture</th><th>Du compte → vers</th><th class="r">Montant</th><th>Par</th></tr></thead><tbody>${T.journal.slice(0, 12).map(j => `<tr><td class="num nw">${dmy(j.ts)}</td><td><div class="row" style="gap:10px;flex-wrap:nowrap"><span class="cx-mv-ic">${ic('refresh', 'sm')}</span><b>${esc(j.label)}</b></div></td><td class="small"><span class="nw">${esc(j.credit)}</span> → <span class="nw">${esc(j.debit)}</span></td><td class="r num"><b>${fcfa(j.amount)}</b></td><td class="nw">${esc(j.by)}</td></tr>`).join('') || emptyRow(5, 'Aucune écriture.')}</tbody></table></div><p class="cx-note pad">Écritures en partie double : chaque montant sort d’un compte et entre dans un autre. Aucune écriture ne peut être modifiée ou supprimée.</p>`, { flush: true })}
    </div><div class="cx-col">
    ${panel('Virement vers la banque', `<div class="field"><label for="tr-a">Montant (FCFA)</label><input id="tr-a" class="input num" inputmode="numeric" data-bind="ui.control.trForm.amount" value="${esc(f.amount)}"></div>
      <div class="field"><label for="tr-b">Compte de destination (liste blanche)</label><select id="tr-b" class="input" data-bind="ui.control.trForm.bank">${T.banks.map(b => `<option value="${b.id}" ${f.bank === b.id ? 'selected' : ''}>${esc(b.name)} · ${esc(b.num)}</option>`).join('')}</select></div>
      <div class="field"><label for="tr-n">Motif</label><input id="tr-n" class="input" data-bind="ui.control.trForm.note" value="${esc(f.note)}" placeholder="Ex. dépôt hebdomadaire"></div>
      <div class="cx-tr-rules">${[['lock', 'Face ID ou empreinte à chaque sortie'], ['users', `Deuxième signature au-delà de ${fcfa(TR_SEUIL)}`], ['shield', `Plafond : ${fcfa(TR_PLAFOND)} par jour (utilisé : ${fcfa(F.today)})`], ['check', 'Comptes de destination en liste blanche']].map(([i, t]) => `<span>${ic(i, 'sm')}${t}</span>`).join('')}</div>
      ${K().trErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(K().trErr)}</div>` : ''}
      <button class="btn primary block" data-a="k_trWithdraw">${amt > TR_SEUIL ? 'Demander le virement (2 signatures)' : 'Virer ' + fcfa(amt)}</button>`)}
    ${panel('Virements', T.out.map(o => `<div class="cx-li static"><span class="grow"><b class="num">${o.id} · ${fcfa(o.amount)}</b><span>${esc(o.label)} · ${dmy(o.ts)}</span><span>${esc(o.by)}${o.by2 ? ' + ' + esc(o.by2) : ''}</span></span>${o.status === 'pending2' ? `<button class="btn light sm" data-a="k_trSign" data-id="${o.id}">2e signature (DAF)</button>` : `<span class="chip ${o.status === 'done' ? 'ok' : 'bad'}">${o.status === 'done' ? 'Exécuté' : 'Refusé'}</span>`}</div>`).join('') || '<div class="cx-empty">Aucun virement.</div>')}
    ${panel('Pénalités pilotes à recouvrer', (S.debts ||= debtsSeed()).filter(d => d.status === 'open').map(d => `<div class="cx-li static"><span class="grow"><b>${esc(byId(S.partners, d.partnerId)?.name || '—')}</b><span>${esc(d.ref)} · ${esc(d.reason)}</span><span class="num">Reste ${fcfa(d.amount - d.paid)} sur ${fcfa(d.amount)} · ${fcfa(d.monthly)} par mois</span></span></div>`).join('') || '<div class="cx-empty">Aucune pénalité en cours.</div>')}
    </div></div>`;
};

/* ---------- Agence : mon portefeuille (paie versée par l'administration) ---------- */
function agentWallet(email) {
  S.agentWallet ||= {};
  if (!S.agentWallet[email]) { const t = now(), d = 86400000; const a = TR_SALARY[(S.staff || []).find(x => x.email === email)?.profile] || 130000;
    S.agentWallet[email] = { moves: [{ id: 'AW-' + email.length + '2', ts: t - 12 * d, kind: 'out', label: 'Retrait vers Orange Money', amount: a - 25000, fee: dcashOutFee(a - 25000) }, { id: 'AW-' + email.length + '1', ts: t - 15 * d, kind: 'in', label: 'Paie de novembre · GOZEN', amount: a }] }; }
  return S.agentWallet[email];
}
const agentBal = email => agentWallet(email).moves.reduce((s, x) => s + (x.kind === 'in' ? x.amount : -x.amount), 0);
PAGES.a_wallet = () => {
  const k = K(); const w = agentWallet(k.email); const bal = agentBal(k.email); const f = k.awForm || (k.awForm = { amount: String(Math.min(bal, 50000)), method: 'Orange Money' });
  const amt = Math.round(Number(String(f.amount).replace(/\s/g, '')) || 0);
  return head('Mon portefeuille', 'Votre paie et vos primes, versées par l’administration GOZEN', demoNote) +
    `<div class="cx-grid g-21"><div class="cx-col"><div class="cx-tr-card t-ok cx-aw-bal"><span class="cx-kpi-ic">${ic('wallet')}</span><span class="cx-tr-l">Solde disponible</span><b class="num">${fcfa(bal)}</b><p>Séparé de la caisse de l’agence : ce portefeuille est personnel.</p></div>
    ${panel('Mouvements', w.moves.map(x => `<div class="cx-li static"><span class="cx-li-ic ${x.kind === 'in' ? 'ok' : ''}">${ic(x.kind === 'in' ? 'down' : 'up', 'sm')}</span><span class="grow"><b>${esc(x.label)}</b><span class="num">${dmy(x.ts)}${x.fee ? ' · frais LigdiCash ' + fcfa(x.fee) : ''}</span></span><b class="num ${x.kind === 'in' ? 'cx-pos' : ''}">${x.kind === 'in' ? '+' : '−'}${fcfa(x.amount)}</b></div>`).join(''))}</div>
    <div class="cx-col">${panel('Retirer', `<div class="field"><label for="aw-a">Montant (FCFA)</label><input id="aw-a" class="input num" inputmode="numeric" data-bind="ui.control.awForm.amount" value="${esc(f.amount)}"></div>
      <div class="field"><label for="aw-m">Vers</label><select id="aw-m" class="input" data-bind="ui.control.awForm.method">${['Orange Money', 'Moov Money', 'Wave', 'Compte bancaire'].map(m => `<option ${f.method === m ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
      <div class="kv"><span>Frais LigdiCash (${pct(dcashRate('out'))})</span><b class="num">−${fcfa(dcashOutFee(amt))}</b></div><div class="kv"><span>Vous recevez</span><b class="num">${fcfa(Math.max(0, amt - dcashOutFee(amt)))}</b></div>
      ${k.awErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(k.awErr)}</div>` : ''}
      <button class="btn primary block" data-a="k_awWithdraw">Retirer ${fcfa(amt)}</button><p class="cx-note">Face ID ou empreinte demandé. Les retraits sont visibles par l’administration.</p>`)}</div></div>`;
};

Object.assign(A, {
  k_trPay: d => {
    if (K().role !== 'admin') { denyAccess('Paie des agents'); commit(); return; }
    const x = (S.staff || []).find(s => s.email === d.e); if (!x) return; const a = trAmount(x); const nm = ACCOUNTS[x.email]?.name || x.email;
    requireBio('control', `Payer ${fcfa(a)} à ${nm}`, () => {
      trState().pay[trMonth() + ':' + x.email] = { ts: now(), amount: a };
      agentWallet(x.email).moves.unshift({ id: seq('AW'), ts: now(), kind: 'in', label: 'Paie de ' + trMonthName() + ' · GOZEN', amount: a });
      trLog('Paie ' + nm, 'Portefeuille agent', 'Revenus GOZEN', a); audit(`Paie versée : ${fcfa(a)}`, nm); commit(); toast('control', `${fcfa(a)} versés à ${nm}`);
    });
  },
  k_trPayAll: () => {
    if (K().role !== 'admin') { denyAccess('Paie des agents'); commit(); return; }
    const T = trState(); const list = (S.staff || []).filter(x => x.active && !T.pay[trMonth() + ':' + x.email]); const tot = list.reduce((s, x) => s + (trAmount(x)), 0);
    requireBio('control', `Payer ${list.length} agents · ${fcfa(tot)}`, () => {
      for (const x of list) { const a = trAmount(x); T.pay[trMonth() + ':' + x.email] = { ts: now(), amount: a }; agentWallet(x.email).moves.unshift({ id: seq('AW'), ts: now(), kind: 'in', label: 'Paie de ' + trMonthName() + ' · GOZEN', amount: a }); }
      trLog(`Paie de ${trMonthName()} · ${list.length} agents`, 'Portefeuilles agents', 'Revenus GOZEN', tot); audit(`Paie versée à ${list.length} agents : ${fcfa(tot)}`, 'Trésorerie'); commit(); toast('control', `Paie versée : ${fcfa(tot)}`);
    });
  },
  k_trWithdraw: () => {
    if (K().role !== 'admin') { denyAccess('Virement de trésorerie'); commit(); return; }
    const T = trState(); const f = K().trForm; const F = trFigures(); const amt = Math.round(Number(String(f.amount).replace(/\s/g, '')) || 0); const b = T.banks.find(x => x.id === f.bank);
    const err = !(amt >= 10000) ? 'Montant minimum : 10 000 FCFA.' : amt > F.avail ? 'Montant supérieur aux revenus disponibles. Le séquestre clients ne peut pas être retiré.' : F.today + amt > TR_PLAFOND ? `Plafond journalier de ${fcfa(TR_PLAFOND)} dépassé.` : !b || !b.ok ? 'Compte hors liste blanche.' : !(f.note || '').trim() ? 'Indiquez le motif du virement.' : '';
    if (err) { K().trErr = err; return commit(); }
    K().trErr = '';
    requireBio('control', `Virer ${fcfa(amt)} vers ${b.name}`, () => {
      const two = amt > TR_SEUIL; const o = { id: seq('VR'), ts: now(), kind: 'bank', label: `Virement vers ${b.name} · ${f.note}`, amount: amt, status: two ? 'pending2' : 'done', by: currentActor().name };
      T.out.unshift(o); if (!two) trLog('Virement banque ' + o.id, 'Banque GOZEN', 'Revenus GOZEN', amt);
      audit(`Virement ${o.id} de ${fcfa(amt)} ${two ? 'en attente de 2e signature' : 'exécuté'}`, 'Trésorerie'); K().trForm = null; commit();
      toast('control', two ? 'Virement créé : en attente de la 2e signature' : `Virement de ${fcfa(amt)} exécuté`);
    });
  },
  k_trSign: d => {
    if (K().role !== 'admin') { denyAccess('Signature de virement'); commit(); return; }
    const o = trState().out.find(x => x.id === d.id); if (!o || o.status !== 'pending2') return;
    requireBio('control', `2e signature (Adama Sangaré, DAF, simulée) · ${fcfa(o.amount)}`, () => { o.status = 'done'; o.by2 = 'Adama Sangaré (DAF)'; trLog('Virement banque ' + o.id, 'Banque GOZEN', 'Revenus GOZEN', o.amount); audit(`Virement ${o.id} signé par le DAF`, 'Trésorerie'); commit(); toast('control', 'Virement exécuté (2 signatures)'); });
  },
  k_awWithdraw: () => {
    const k = K(); const bal = agentBal(k.email); const f = k.awForm; const amt = Math.round(Number(String(f.amount).replace(/\s/g, '')) || 0);
    if (!(amt >= 5000)) { k.awErr = 'Retrait minimum : 5 000 FCFA.'; return commit(); }
    if (amt > bal) { k.awErr = 'Montant supérieur à votre solde.'; return commit(); }
    k.awErr = '';
    requireBio('control', `Retirer ${fcfa(amt)} vers ${f.method}`, () => { agentWallet(k.email).moves.unshift({ id: seq('AW'), ts: now(), kind: 'out', label: 'Retrait vers ' + f.method, amount: amt, fee: dcashOutFee(amt) }); audit(`Retrait portefeuille agent : ${fcfa(amt)}`, currentActor().name); k.awForm = null; commit(); toast('control', `Retrait de ${fcfa(amt)} en cours`); });
  },
});

/* navigation : ajoutée aux groupes existants */
(() => {
  const fin = ADMIN_GROUPS.find(g => g[0] === 'Finances'); if (fin) { fin[1].splice(1, 0, ['d_treasury', 'wallet', 'Trésorerie et paie']); ADMIN_NAV.splice(ADMIN_NAV.findIndex(x => x[0] === 'd_finance') + 1, 0, ['d_treasury', 'wallet', 'Trésorerie et paie']); }
  const cash = AGENT_GROUPS.find(g => g[0] === 'Caisse'); if (cash) { cash[1].push(['a_wallet', 'wallet', 'Mon portefeuille']); AGENT_NAV.push(['a_wallet', 'wallet', 'Mon portefeuille']); }
})();
