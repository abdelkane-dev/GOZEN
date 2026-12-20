/* GOZEN Admin · actions principales mises en avant sur chaque page d_*, bandeau « À faire maintenant »,
   compléments Finances (retraits, remboursements, commissions, détail d'une transaction),
   envoi d'annonces (Notifications) et réclamations visibles par l'administration.
   Interface seulement : l'argent passe par les actions existantes (requireBio, audit). Tout est simulé. */
'use strict';

/* ---------- données de démo complémentaires (une seule fois, fictives) ---------- */
function admSeed() {
  if (S.admSeedV === 1 || !S.clients?.length || !S.partners?.length) return;
  S.admSeedV = 1;
  const ago = m => now() - m * 60000; const c = id => byId(S.clients, id) || S.clients[0]; const p = id => byId(S.partners, id) || S.partners[0];
  S.approvals ||= [];
  S.approvals.push(
    { id: seq('VA'), ts: ago(22), agency: 'AG-HAM', by: 'Modibo Kanté', kind: 'Geste commercial', act: 'gesture', pt: 'client', pid: c('C-05').id, v: { zen: '80', reason: 'Colis livré avec 40 min de retard (démo)' }, summary: `Geste de 80 Zen à ${c('C-05').name}`, status: 'pending' },
    { id: seq('VA'), ts: ago(64), agency: 'AG-FAL', by: 'Fatou Koné', kind: 'Remboursement', act: 'refund', pt: 'client', pid: c('C-06').id, v: { kind: 'other', ref: 'Course annulée', amount: '15000', channel: 'Wave', reason: 'Pilote absent, client débité (démo)' }, summary: `Remboursement de ${fcfa(15000)} à ${c('C-06').name} (course annulée)`, status: 'pending' });
  S.payouts ||= [];
  S.payouts.unshift(
    { id: 'PO-1044', partnerId: p('P-02').id, amount: 62000, method: 'Orange Money', ts: ago(35), status: 'pending' },
    { id: 'PO-1043', partnerId: p('P-03').id, amount: 41500, method: 'Wave', ts: ago(80), status: 'pending' });
  S.tickets ||= [];
  if (!S.tickets.some(t => t.status !== 'closed' && t.agency)) S.tickets.unshift(
    { id: 'TK-318', type: 'reclamation', from: 'client', who: c('C-04').name, missionId: 'GZ-1050', subject: 'Le pilote a demandé un supplément en espèces', status: 'open', ts: ago(18), agency: 'AG-ACI' },
    { id: 'TK-316', type: 'incident', from: 'partner', who: p('P-04').name, missionId: 'GZ-1049', subject: 'Adresse de livraison introuvable à Sogoniko', status: 'open', ts: ago(46), agency: 'AG-FAL' });
}

/* ---------- ce qui attend l'administration ---------- */
const admOpenDisp = () => (S.disputes || []).filter(d => ['open', 'review', 'escalated'].includes(d.status));
function admTodo() {
  const ap = (S.approvals || []).filter(a => a.status === 'pending');
  const disp = admOpenDisp(); const esc2 = disp.filter(d => d.status === 'escalated').length;
  const rch = (S.rechargeReq || []).filter(r => r.status === 'pending');
  const po = (S.payouts || []).filter(x => x.status === 'pending'); const poSum = po.reduce((s, x) => s + x.amount, 0);
  const F = typeof trFigures === 'function' ? trFigures() : { due: 0 }; F.unpaid = (F.staff || []).filter(x => !trState().pay[trMonth() + ':' + x.email]).length;
  const tk = (S.tickets || []).filter(t => t.status === 'open');
  const dos = (S.partners || []).filter(x => x.status === 'pending');
  return [
    { k: 'ap', ic: 'check', n: ap.length, l: 'Validations demandées', s: ap.length ? 'Remboursements et gestes au-dessus du plafond agent' : 'Aucune demande en attente', b: 'Traiter', a: 'k_page', p: 'd_approvals', tone: ap.length ? 'bad' : '' },
    { k: 'disp', ic: 'scale', n: disp.length, l: 'Litiges à arbitrer', s: esc2 ? `${esc2} escaladé${esc2 > 1 ? 's' : ''} par une agence` : 'Instruire et décider', b: 'Instruire', a: disp.length ? 'k_open' : 'k_page', t: 'dispute', id: disp[0]?.id, p: 'd_disputes', tone: disp.length ? 'warn' : '' },
    { k: 'pay', ic: 'send', n: po.length, l: 'Retraits pilotes à payer', s: po.length ? fcfa(poSum) + ' via LigdiCash' : 'Aucun retrait en attente', b: 'Payer', a: 'k_page', p: 'd_finance', tone: po.length ? 'warn' : '' },
    { k: 'paie', ic: 'wallet', n: F.unpaid || 0, l: 'Agents à payer', s: F.due ? fcfa(F.due) + ' restant ce mois' : 'Paie du mois versée', b: 'Verser', a: 'k_page', p: 'd_treasury', tone: F.due ? 'champ' : '' },
    { k: 'rch', ic: 'bolt', n: rch.length, l: 'Recharges de Zen en attente', s: rch.length ? 'À encaisser en agence' : 'Toutes encaissées', b: 'Relancer', a: 'k_admNudge', tone: rch.length ? 'info' : '' },
    { k: 'tk', ic: 'help', n: tk.length + dos.length, l: 'Réclamations et dossiers', s: `${tk.length} réclamation${tk.length > 1 ? 's' : ''} · ${dos.length} dossier${dos.length > 1 ? 's' : ''} pilote`, b: 'Ouvrir', a: 'k_page', p: tk.length ? 'd_tickets' : 'd_users', tone: tk.length ? 'warn' : '' },
  ];
}
const admBtnAttrs = x => `data-a="${x.a}"${x.p ? ` data-p="${x.p}"` : ''}${x.t ? ` data-t="${x.t}"` : ''}${x.id ? ` data-id="${x.id}"` : ''}${x.v ? ` data-v="${x.v}"` : ''}${x.e ? ` data-e="${x.e}"` : ''}${x.f ? ` data-f="${x.f}"` : ''}${x.k ? ` data-k="${x.k}"` : ''}`;
function admTodoHTML() {
  const L = admTodo(); const tot = L.filter(x => x.n).length;
  return `<section class="adm-todo" aria-labelledby="adm-todo-h"><div class="adm-todo-h"><h2 id="adm-todo-h">À faire maintenant</h2><span class="adm-todo-n">${tot ? `${tot} sujet${tot > 1 ? 's' : ''} en attente` : 'Tout est à jour'}</span></div>
    <div class="adm-todo-g">${L.map(x => `<article class="adm-td${x.n ? ' is-on t-' + (x.tone || 'off') : ''}"><div class="adm-td-top"><span class="adm-td-ic" aria-hidden="true">${ic(x.ic, 'sm')}</span><b class="num">${x.show ?? x.n}</b></div><span class="adm-td-l">${x.l}</span><span class="adm-td-s">${esc(x.s)}</span><button class="btn ${x.n ? 'primary' : 'light'} sm" ${admBtnAttrs(x)}${x.a === 'k_admNudge' && !x.n ? ' disabled' : ''}>${x.b}${ic('chev', 'sm')}</button></article>`).join('')}</div></section>`;
}

/* ---------- zone « Actions principales » de chaque page ---------- */
function admActs(page) {
  const k = K(); const ap = (S.approvals || []).filter(a => a.status === 'pending'); const disp = admOpenDisp();
  const po = (S.payouts || []).filter(x => x.status === 'pending'); const F = typeof trFigures === 'function' ? trFigures() : { due: 0 };
  const sign = (typeof trState === 'function' ? trState().out : []).filter(o => o.status === 'pending2');
  const dos = (S.partners || []).filter(x => x.status === 'pending'); const tk = (S.tickets || []).filter(t => t.status === 'open');
  const B = (l, i, o, pri) => ({ l, i, pri, ...o });
  const M = {
    d_approvals: [ap.length ? `${ap.length} demande${ap.length > 1 ? 's' : ''} à décider. Un refus doit être motivé.` : 'Aucune demande en attente.', [ap[0] && B('Voir la fiche de la plus ancienne', 'user', { a: 'k_fOpen', t: ap[ap.length - 1].pt, id: ap[ap.length - 1].pid }, 1), B('Guide de résolution', 'doc', { a: 'k_page', p: 'd_guide' }), B('Journal d’audit', 'list', { a: 'k_page', p: 'd_audit' })]],
    d_fiche: ['Trouvez la personne, puis utilisez les outils. Chaque action est journalisée.', [B('Changer de personne', 'search', { a: 'k_fSel' }, 1), B('Guide de résolution', 'doc', { a: 'k_page', p: 'd_guide' }), B('Validations demandées' + (ap.length ? ` (${ap.length})` : ''), 'check', { a: 'k_page', p: 'd_approvals' })]],
    d_guide: ['Choisissez le problème : la fiche s’ouvre sur le bon outil.', [B('Ouvrir une fiche', 'user', { a: 'k_page', p: 'd_fiche' }, 1), B('Litiges', 'scale', { a: 'k_page', p: 'd_disputes' })]],
    d_disputes: [disp.length ? `${disp.length} litige${disp.length > 1 ? 's' : ''} ouvert${disp.length > 1 ? 's' : ''}. Commencez par le plus ancien.` : 'Aucun litige ouvert.', [disp[0] && B('Instruire le plus urgent', 'scale', { a: 'k_open', t: 'dispute', id: (disp.find(d => d.status === 'escalated') || disp[0]).id }, 1), B('Réclamations' + (tk.length ? ` (${tk.length})` : ''), 'help', { a: 'k_page', p: 'd_tickets' }), B('Guide de résolution', 'doc', { a: 'k_page', p: 'd_guide' })]],
    d_tickets: [tk.length ? `${tk.length} réclamation${tk.length > 1 ? 's' : ''} sans agent. Prenez-les en charge.` : 'Aucune réclamation en attente.', [tk[0] && B('Prendre en charge la plus ancienne', 'help', { a: 'k_ticket', id: tk[tk.length - 1].id, v: 'progress' }, 1), B('Litiges', 'scale', { a: 'k_page', p: 'd_disputes' }), B('Fiche client et pilote', 'user', { a: 'k_page', p: 'd_fiche' })]],
    d_missions: ['Suivez les missions et intervenez : réassigner, annuler, rembourser.', [B('Carte de flotte', 'map', { a: 'k_page', p: 'd_fleet' }, 1), B('Litiges' + (disp.length ? ` (${disp.length})` : ''), 'scale', { a: 'k_page', p: 'd_disputes' }), B('Analytics', 'chart', { a: 'k_page', p: 'd_analytics' })]],
    d_analytics: ['Choisissez la période, puis exportez le rapport.', [B('Exporter le rapport (CSV)', 'doc', { a: 'k_exportReport' }, 1), B('Période personnalisée', 'clock', { a: 'k_perOpen', f: 'rep' }), B('Finances', 'cash', { a: 'k_page', p: 'd_finance' })]],
    d_users: [dos.length ? `${dos.length} dossier${dos.length > 1 ? 's' : ''} pilote à vérifier.` : 'Tous les dossiers pilotes sont vérifiés.', [dos[0] && B('Vérifier le dossier de ' + dos[0].name.split(' ')[0], 'idcard', { a: 'k_open', t: 'dossier', id: dos[0].id }, 1), B('Fiche client et pilote', 'user', { a: 'k_page', p: 'd_fiche' }), B('Équipe et habilitations', 'users', { a: 'k_page', p: 'd_staff' })]],
    d_agencies: ['Créez une agence ou ouvrez un poste de travail.', [B('Créer une agence', 'building', { a: 'k_newAgency' }, 1), B('Postes de travail', 'desk', { a: 'k_agTab', v: 'posts' }), B('Équipe et habilitations', 'users', { a: 'k_page', p: 'd_staff' })]],
    d_staff: ['Habilitez, réaffectez ou suspendez un membre. Motif et biométrie demandés.', [B('Problèmes des agents', 'alert', { a: 'k_page', p: 'd_agents' }, 1), B('Payer la paie', 'wallet', { a: 'k_page', p: 'd_treasury' }), B('Journal d’audit', 'list', { a: 'k_page', p: 'd_audit' })]],
    d_finance: [po.length ? `${po.length} retrait${po.length > 1 ? 's' : ''} pilote à payer (${fcfa(po.reduce((s, x) => s + x.amount, 0))}).` : 'Aucun retrait en attente.', [po[0] && B(`Payer le retrait de ${byId(S.partners, po[0].partnerId)?.name.split(' ')[0] || 'pilote'}`, 'send', { a: 'k_payout', id: po[0].id }, 1), B('Trésorerie et paie', 'wallet', { a: 'k_page', p: 'd_treasury' }), B('Modifier la commission', 'tag', { a: 'k_page', p: 'd_pricing' })]],
    d_treasury: [F.due || sign.length ? `${F.due ? 'Paie restante : ' + fcfa(F.due) + '. ' : ''}${sign.length ? sign.length + ' virement en attente de 2e signature.' : ''}` : 'Paie versée, aucun virement en attente.', [F.due && B('Payer tous les agents', 'send', { a: 'k_trPayAll' }, 1), sign[0] && B('Signer le virement ' + sign[0].id, 'shield', { a: 'k_trSign', id: sign[0].id }, !F.due), B('Retraits pilotes' + (po.length ? ` (${po.length})` : ''), 'cash', { a: 'k_page', p: 'd_finance' })]],
    d_pricing: [k.draft && JSON.stringify(k.draft) !== JSON.stringify(admPricingNow()) ? 'Modifications non enregistrées : indiquez le motif en bas, puis enregistrez.' : 'Modifiez un champ, puis enregistrez avec un motif.', [B('Enregistrer les changements', 'check', { a: 'k_savePricing' }, 1), B('Annuler les modifications', 'x', { a: 'k_prReset' }), B('Historique des changements', 'list', { a: 'k_page', p: 'd_audit' })]],
    d_security: [`${(S.sec?.alerts || []).length} alerte${(S.sec?.alerts || []).length > 1 ? 's' : ''} de sécurité. Révoquez toute session inconnue.`, [B('Problèmes des agents', 'alert', { a: 'k_page', p: 'd_agents' }, 1), B('Journal d’audit', 'list', { a: 'k_page', p: 'd_audit' }), B('Équipe et habilitations', 'users', { a: 'k_page', p: 'd_staff' })]],
    d_audit: ['Journal infalsifiable : filtrez, puis exportez.', [B('Voir les accès refusés', 'ban', { a: 'k_auF', k: 'kind', v: 'refus' }, 1), B('Sécurité et alertes', 'shield', { a: 'k_page', p: 'd_security' })]],
    d_agents: ['Débloquez un accès, réinitialisez la double authentification ou réaffectez un agent.', [B('Équipe et habilitations', 'users', { a: 'k_page', p: 'd_staff' }, 1), B('Sécurité et alertes', 'shield', { a: 'k_page', p: 'd_security' })]],
    d_notifs: ['Envoyez une annonce aux pilotes ou aux clients (simulé, aucun SMS réel).', [B('Envoyer une annonce', 'send', { a: 'k_admMsgOpen' }, 1), B('Sécurité et alertes', 'shield', { a: 'k_page', p: 'd_security' })]],
  };
  const m = M[page]; if (!m) return '';
  const list = m[1].filter(Boolean); if (!list.some(x => x.pri)) list[0].pri = 1;
  return `<div class="adm-act" role="region" aria-label="Actions principales"><div class="adm-act-t"><span class="adm-act-k">Actions principales</span><span class="adm-act-s">${esc(m[0])}</span></div><div class="adm-act-b">${list.map(x => `<button class="btn ${x.pri ? 'primary' : 'light'} sm" ${admBtnAttrs(x)}>${ic(x.i, 'sm')}${esc(x.l)}</button>`).join('')}</div></div>`;
}
function admPricingNow() { return JSON.parse(JSON.stringify({ tariffs: S.settings.tariffs, commission: S.settings.commission * 100, dcashIn: dcashRate('in') * 100, dcashOut: dcashRate('out') * 100, zenBase: S.settings.zenBase, zenPerKm: S.settings.zenPerKm, packs: S.settings.packs, rentDay: S.settings.rentDay, rentWeek: S.settings.rentWeek })); }

/* ---------- Finances : retraits, remboursements, commissions, transactions cliquables ---------- */
const ADM_TXL = { zen_buy: 'Achat de Zen', zen_consume: 'Consommation Zen', zen_reserve: 'Réservation Zen', zen_release: 'Remboursement Zen', order_pay: 'Paiement client (séquestre)', order_cash: 'Course payée en espèces', escrow_release: 'Versement au pilote', penalty: 'Pénalité pilote', debt_pay: 'Remboursement pilote', refund: 'Remboursement client', credit: 'Avoir client' };
function admFinanceExtra() {
  const pos = (S.payouts || []).slice().sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || b.ts - a.ts).slice(0, 8);
  const refunds = (S.tx || []).filter(t => ['refund', 'credit', 'zen_release'].includes(t.type)).slice(0, 6);
  const apRef = (S.approvals || []).filter(a => a.act === 'refund').slice(0, 4);
  const rate = S.settings.commission; const tot = S.agencies.reduce((s, a) => s + a.sales, 0);
  const com = S.agencies.map(a => ({ a, v: Math.round(a.sales * rate * 3.1) })); const comT = com.reduce((s, x) => s + x.v, 0);
  const poRow = x => { const pn = byId(S.partners, x.partnerId); return `<div class="cx-li static"><span class="cx-li-ic ${x.status === 'pending' ? 'warn' : 'ok'}">${ic(x.status === 'pending' ? 'clock' : 'check', 'sm')}</span><span class="grow"><b>${esc(pn?.name || '—')} · <span class="num">${fcfa(x.amount)}</span></b><span>${esc(x.method)} · ${dmy(x.ts)} · frais ${fcfa(dcashOutFee(x.amount))}</span></span>${x.status === 'pending' ? `<button class="btn xs primary" data-a="k_payout" data-id="${x.id}">Payer</button>` : `<button class="btn xs light" data-a="k_admPo" data-id="${x.id}">Détail</button>`}</div>`; };
  return `<div class="cx-grid g-3 adm-fin">
    ${panel('Retraits des pilotes', pos.length ? pos.map(poRow).join('') : cxEmpty('send', 'Aucun retrait', 'Les demandes de retrait des pilotes arrivent ici.'), { right: `<span class="cx-pill">${(S.payouts || []).filter(x => x.status === 'pending').length} à payer</span>` })}
    ${panel('Remboursements clients', (refunds.length || apRef.length) ? [...apRef.map(a => `<div class="cx-li static"><span class="cx-li-ic ${a.status === 'pending' ? 'warn' : a.status === 'approved' ? 'ok' : 'bad'}">${ic('refresh', 'sm')}</span><span class="grow"><b>${esc(a.summary)}</b><span>${esc(a.by)} · ${dmy(a.ts)} · ${a.status === 'pending' ? 'à valider' : a.status === 'approved' ? 'approuvé' : 'refusé'}</span></span>${a.status === 'pending' ? `<button class="btn xs primary" data-a="k_page" data-p="d_approvals">Décider</button>` : ''}</div>`), ...refunds.map(t => `<div class="cx-li static"><span class="cx-li-ic ok">${ic('refresh', 'sm')}</span><span class="grow"><b>${ADM_TXL[t.type] || t.type} · <span class="num">${t.fcfa ? fcfa(t.fcfa) : (t.zen || 0) + ' Zen'}</span></b><span>${esc(byId(S.clients, t.clientId)?.name || byId(S.partners, t.partnerId)?.name || '—')} · ${dmy(t.ts)}</span></span><button class="btn xs light" data-a="k_admTx" data-id="${t.id}">Détail</button></div>`)].join('') : cxEmpty('refresh', 'Aucun remboursement', 'Les remboursements validés apparaissent ici.'))}
    ${panel('Commissions par agence (30 j)', `<div class="adm-com"><div class="kv"><span>Taux appliqué</span><b class="num">${pct(rate)}</b></div>${com.map(x => `<div class="adm-com-r"><span>${esc(x.a.name.replace('Agence ', ''))}</span><div class="cx-bar sm"><i style="width:${Math.round(x.a.sales * 100 / tot)}%"></i></div><b class="num">${fcfa(x.v)}</b></div>`).join('')}<div class="kv adm-com-t"><span>Total</span><b class="num">${fcfa(comT)}</b></div><button class="btn light sm" data-a="k_page" data-p="d_pricing">${ic('tag', 'sm')}Modifier le taux</button></div>`)}
  </div>`;
}
function admTxDrawer(t) {
  const x = byId(S.tx, t.id); if (!x) return '';
  const who = x.partnerId ? byId(S.partners, x.partnerId) : byId(S.clients, x.clientId); const pt = x.partnerId ? 'partner' : 'client';
  const m = x.missionId && byId(S.missions, x.missionId);
  const led = { zen_buy: ['Caisse agence ou LigdiCash', 'Revenus GOZEN'], order_pay: ['LigdiCash', 'Séquestre clients'], escrow_release: ['Séquestre clients', 'Portefeuille pilote'], refund: ['Séquestre clients', 'Client'], penalty: ['Portefeuille pilote', 'Revenus GOZEN'], debt_pay: ['Pilote', 'Revenus GOZEN'] }[x.type] || ['Zen du pilote', 'Zen consommés'];
  const rows = [['Référence', x.ref || x.id], ['Date', dmy(x.ts) + ' ' + hhmm(x.ts)], ['Type', ADM_TXL[x.type] || x.type], [pt === 'partner' ? 'Pilote' : 'Client', who?.name || '—'], ['Moyen', x.method || '—'], ['Mission', m ? m.id + ' · ' + zoneName(m.from) + ' vers ' + zoneName(m.to) : (x.missionId || '—')], ['Zen', x.zen != null ? x.zen + ' Zen' : '—'], ['Montant', x.fcfa ? fcfa(x.fcfa) : '—'], ['Frais LigdiCash', x.fee ? fcfa(x.fee) : '—'], ['Saisi par', x.by || 'Plateforme (automatique)']];
  return dHead(`<h2>${ADM_TXL[x.type] || 'Transaction'}</h2>`, `<span class="num">${esc(x.id)}</span> · Maquette · données simulées`) +
    `<div class="adm-tx-amt"><b class="num">${x.fcfa ? fcfa(x.fcfa) : (x.zen || 0) + ' Zen'}</b><span class="chip ok">Enregistrée</span></div>
    <div class="adm-led"><div><span>Débit</span><b>${led[0]}</b></div>${ic('chev', 'sm')}<div><span>Crédit</span><b>${led[1]}</b></div></div>
    <div class="adm-kv">${rows.map(([a, b]) => `<div class="kv"><span>${a}</span><b>${esc(String(b))}</b></div>`).join('')}</div>
    <div class="cx-hint">${ic('shield', 'sm')}<span>Écriture inaltérable : une erreur se corrige par une écriture inverse, jamais par une modification.</span></div>
    <div class="cx-actions sticky">${who ? `<button class="btn primary sm" data-a="k_fOpen" data-t="${pt}" data-id="${who.id}">${ic('user', 'sm')}Ouvrir la fiche</button>` : ''}${m ? `<button class="btn light sm" data-a="k_open" data-t="mission" data-id="${m.id}">${ic('navi', 'sm')}Voir la mission</button>` : ''}${x.type === 'zen_buy' && x.by ? `<button class="btn light sm" data-a="k_receipt" data-k="tx" data-id="${x.id}">${ic('printer', 'sm')}Reçu</button>` : ''}</div>`;
}
function admPoDrawer(t) {
  const x = byId(S.payouts, t.id); if (!x) return ''; const pn = byId(S.partners, x.partnerId);
  return dHead(`<h2>Retrait ${esc(x.id)}</h2>`, 'Maquette · données simulées') +
    `<div class="adm-tx-amt"><b class="num">${fcfa(x.amount)}</b><span class="chip ${x.status === 'pending' ? 'warn' : 'ok'}">${x.status === 'pending' ? 'À payer' : 'Payé'}</span></div>
    <div class="adm-led"><div><span>Débit</span><b>Portefeuille pilote</b></div>${ic('chev', 'sm')}<div><span>Crédit</span><b>${esc(x.method)}</b></div></div>
    <div class="adm-kv">${[['Pilote', pn?.name || '—'], ['Téléphone', pn?.phone || '—'], ['Demandé le', dmy(x.ts) + ' ' + hhmm(x.ts)], ['Frais LigdiCash', fcfa(dcashOutFee(x.amount))], ['Reçu par le pilote', fcfa(x.amount - dcashOutFee(x.amount))]].map(([a, b]) => `<div class="kv"><span>${a}</span><b>${esc(String(b))}</b></div>`).join('')}</div>
    <div class="cx-actions sticky">${x.status === 'pending' ? `<button class="btn primary sm" data-a="k_payout" data-id="${x.id}">${ic('send', 'sm')}Payer</button>` : ''}${pn ? `<button class="btn light sm" data-a="k_fOpen" data-t="partner" data-id="${pn.id}">${ic('user', 'sm')}Ouvrir la fiche</button>` : ''}</div>`;
}

/* ---------- Notifications : envoyer une annonce (simulée) ---------- */
const ADM_AUD = { partners: 'Tous les pilotes actifs', clients: 'Tous les clients', both: 'Pilotes et clients' };
function admMsgDrawer() {
  const f = K().admMsg || (K().admMsg = { to: 'partners', ch: 'push', title: '', body: '' });
  const n = admRecipients(f.to).length;
  return dHead('<h2>Envoyer une annonce</h2>', 'Maquette · aucun SMS ni push réel') +
    `<div class="field"><label for="am-to">Destinataires</label><select id="am-to" class="input" data-bind="ui.control.admMsg.to">${Object.entries(ADM_AUD).map(([v, l]) => `<option value="${v}" ${f.to === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label for="am-ch">Canal</label><select id="am-ch" class="input" data-bind="ui.control.admMsg.ch"><option value="push" ${f.ch === 'push' ? 'selected' : ''}>Push et in-app</option><option value="sms" ${f.ch === 'sms' ? 'selected' : ''}>SMS</option></select></div>
    <div class="field"><label for="am-t">Titre</label><input id="am-t" class="input" data-bind="ui.control.admMsg.title" value="${esc(f.title)}" placeholder="Ex. Fermeture exceptionnelle"></div>
    <div class="field"><label for="am-b">Message</label><textarea id="am-b" class="input" rows="4" data-bind="ui.control.admMsg.body" placeholder="Une ou deux phrases claires">${esc(f.body)}</textarea></div>
    <div class="cx-hint">${ic('users', 'sm')}<span><b class="num">${n}</b> destinataire${n > 1 ? 's' : ''}. L’envoi est journalisé.</span></div>
    ${K().admMsgErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(K().admMsgErr)}</div>` : ''}
    <div class="cx-actions sticky"><button class="btn primary sm" data-a="k_admMsgSend">${ic('send', 'sm')}Envoyer</button><button class="btn light sm" data-a="k_close">Annuler</button></div>`;
}
const admRecipients = to => [...(to !== 'clients' ? S.partners.filter(p => p.status === 'active').map(p => 'partner:' + p.id) : []), ...(to !== 'partners' ? S.clients.filter(c => c.status !== 'suspended').map(c => 'client:' + c.id) : [])];

/* ---------- tiroirs ---------- */
{
  const base = ctlDrawer;
  ctlDrawer = function (t) {
    const wrap = h => h ? `<div class="drawer-back" data-a="k_close"><div class="drawer cx-drawer" role="dialog" aria-modal="true" data-a="noop">${h}</div></div>` : '';
    if (t.type === 'admtx') return wrap(admTxDrawer(t));
    if (t.type === 'admpo') return wrap(admPoDrawer(t));
    if (t.type === 'admmsg') return wrap(admMsgDrawer());
    return base(t);
  };
}

/* ---------- habillage des pages d_* ---------- */
{
  const inject = (h, add) => h.includes('</header>') ? h.replace('</header>', '</header>' + add) : add + h;
  for (const pg of ['d_approvals', 'd_fiche', 'd_guide', 'd_disputes', 'd_tickets', 'd_missions', 'd_analytics', 'd_users', 'd_agencies', 'd_staff', 'd_finance', 'd_treasury', 'd_pricing', 'd_security', 'd_audit', 'd_agents', 'd_notifs']) {
    const f0 = PAGES[pg]; if (typeof f0 !== 'function') continue;
    PAGES[pg] = () => {
      let h = f0(); if (K().role !== 'admin') return h;
      if (pg === 'd_tickets' || pg === 'd_disputes') h = h.replace(/data-p="a_disputes"/g, 'data-p="d_disputes"').replace(/data-p="a_tickets"/g, 'data-p="d_tickets"').replace(/<button class="btn [a-z ]*" data-a="k_page" data-p="a_flow">[\s\S]*?<\/button>/g, '');
      if (pg === 'd_finance') h = h.replace(/<section class="cx-panel ?"><div class="cx-ph"><h2>Retraits à valider<\/h2>[\s\S]*?<\/section>/, '').replace(/<tr><td class="num muted">([A-Z]+-\d+)<\/td>/g, '<tr class="adm-row" data-a="k_admTx" data-id="$1" tabindex="0" title="Voir le détail"><td class="num muted">$1</td>') + admFinanceExtra();
      return inject(h, admActs(pg));
    };
  }
  const home0 = PAGES.d_home;
  PAGES.d_home = () => { const h = home0(); if (K().role !== 'admin') return h; const i = h.indexOf('<div class="cx-bigkpis">'); return i < 0 ? admTodoHTML() + h : h.slice(0, i) + admTodoHTML() + h.slice(i); };
  const rc0 = R.control;
  R.control = function () { if (S.ui.control.authed && S.ui.control.role === 'admin') admSeed(); return rc0(); };
}

Object.assign(A, {
  k_admTx: d => { K().sheet = { type: 'admtx', id: d.id }; commit(); },
  k_admPo: d => { K().sheet = { type: 'admpo', id: d.id }; commit(); },
  k_admMsgOpen: () => { if (K().role !== 'admin') { denyAccess('Annonce à tous'); commit(); return; } K().admMsg = { to: 'partners', ch: 'push', title: '', body: '' }; K().admMsgErr = ''; K().sheet = { type: 'admmsg' }; commit(); },
  k_admMsgSend: () => {
    if (K().role !== 'admin') { denyAccess('Annonce à tous'); commit(); return; }
    const f = K().admMsg || {}; const title = (f.title || '').trim(), body = (f.body || '').trim();
    if (!title || !body) { K().admMsgErr = 'Indiquez un titre et un message.'; return commit(); }
    const to = admRecipients(f.to); to.forEach(r => notify(r, title, body, 'info', f.ch === 'sms' ? 'sms' : 'push'));
    audit(`Annonce envoyée (${f.ch === 'sms' ? 'SMS' : 'push'}) à ${to.length} destinataires : ${title}`, ADM_AUD[f.to] || 'Annonce');
    K().admMsg = null; K().admMsgErr = ''; K().sheet = null; commit(); toast('control', `Annonce envoyée à ${to.length} destinataires (simulé)`);
  },
  k_admNudge: () => {
    if (K().role !== 'admin') return;
    const rch = (S.rechargeReq || []).filter(r => r.status === 'pending'); if (!rch.length) return toast('control', 'Aucune recharge en attente.', 'info');
    const ags = [...new Set(rch.map(r => r.agency))];
    audit(`Relance des agences pour ${rch.length} recharge${rch.length > 1 ? 's' : ''} de Zen en attente`, ags.map(agencyName).join(', ')); commit();
    toast('control', `Agence${ags.length > 1 ? 's' : ''} relancée${ags.length > 1 ? 's' : ''} : ${ags.map(agencyName).join(', ')}`);
  },
});
