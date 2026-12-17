/* GOZEN Control — boîte à outils (fiches, guide de résolution, validations, problèmes d'agents, audit).
   Les actions métier sont dans ops.js (bloc « Control outils », préfixe ctlT). Ici : interface seulement.
   Tout est simulé : aucun paiement, SMS ni appel réel. Identifiants globaux préfixés k. */
'use strict';

const kAct = () => { const a = currentActor(), adm = K().role === 'admin'; return { name: a.name, role: a.role, admin: adm, agency: adm ? null : K().agency }; };
const kPT = pt => pt === 'client' ? S.clients : S.partners;
const kPerson = f => f && byId(kPT(f.t), f.id);
const kPersonOK = (t, id) => { const u = byId(kPT(t), id); return !!u && (K().role === 'admin' || t === 'client' || inScope(u.agency)); };
const kFichePage = () => K().role === 'admin' && K().page.startsWith('d_') ? 'd_fiche' : 'a_fiche';
const kOpt = a => a.map(x => [x, x]);
const kMis = (c, f) => { const ms = S.missions.filter(m => (c.pt === 'client' ? m.clientId : m.partnerId) === c.u.id && (!f || f(m))).slice(0, 12); return ms.length ? ms.map(m => [m.id, `${m.id} · ${zoneName(m.from)} vers ${zoneName(m.to)} · ${fcfa(m.price)} · ${STAGE_LABEL[m.status]}`]) : [['', 'Aucune mission disponible']]; };
const kLive = m => !['done', 'cancelled'].includes(m.status);
const kPieceF = { k: 'piece', l: 'Pièce présentée', t: 'sel', o: () => kOpt(ctlTPieces) };
const kIdOk = { k: 'idOk', l: 'J’ai comparé la photo et le nom de la pièce avec le compte', t: 'chk', req: 1 };
const kReason = (l = 'Motif', ph = 'Expliquez en une phrase') => ({ k: 'reason', l, t: 'text', req: 1, ph });

/* g = groupe, pt = qui, f = champs (t : sel, text, num, chk, area ; req : obligatoire ; show : visibilité) */
const kTU = {
  reset: { l: 'Réinitialiser le code ou PIN', ic: 'refresh', g: 'Compte', d: 'Un code temporaire est envoyé par SMS (simulé).', f: [kPieceF, kIdOk] },
  unblock: { l: 'Débloquer le compte', ic: 'lock', g: 'Compte', d: 'Après trop d’essais ou une suspension de courte durée.', f: [{ k: 'reason', l: 'Motif (facultatif)', t: 'text' }] },
  verifyId: { l: 'Vérifier l’identité', ic: 'idcard', g: 'Compte', d: 'Comparez la pièce originale avec le compte.', f: [kPieceF, kIdOk] },
  contact: { l: 'Modifier les coordonnées', ic: 'pen', g: 'Compte', d: 'Nouveau numéro ou nouveau quartier.', f: [{ k: 'phone', l: 'Nouveau téléphone', t: 'text', ph: 'Ex. 76 12 34 56' }, { k: 'zone', l: 'Nouveau quartier', t: 'sel', pt: 'client', o: () => [['', 'Ne pas changer'], ...Object.entries(ZONES).map(([z, v]) => [z, v.name])] }, kReason('Motif du changement')] },
  refund: { l: 'Rembourser une course', ic: 'cash', g: 'Argent', pt: 'client', d: 'Total ou partiel. Plafond agent : ' + CTLT_CAP.refund.toLocaleString('fr-FR') + ' FCFA.', f: [{ k: 'kind', l: 'Objet', t: 'sel', o: () => [['course', 'Une course'], ['other', 'Autre débit (recharge, double débit)']] }, { k: 'mission', l: 'Course', t: 'sel', show: v => v.kind !== 'other', o: c => kMis(c) }, { k: 'mode', l: 'Remboursement', t: 'sel', show: v => v.kind !== 'other', o: () => [['total', 'Total (reste à rembourser)'], ['partial', 'Partiel']] }, { k: 'ref', l: 'Référence du débit', t: 'text', show: v => v.kind === 'other', ph: 'Ex. recharge du 12 déc.' }, { k: 'amount', l: 'Montant (FCFA)', t: 'num', req: 1, show: v => v.kind === 'other' || v.mode === 'partial', ph: 'Ex. 1500' }, { k: 'channel', l: 'Remboursé par', t: 'sel', o: () => kOpt(CTLT_CHANNELS) }, kReason()] },
  gesture: { l: 'Geste commercial en Zen', ic: 'gift', g: 'Argent', d: 'Zen offerts. Plafond agent : ' + CTLT_CAP.gesture + ' Zen.', f: [{ k: 'zen', l: 'Nombre de Zen', t: 'num', req: 1, ph: 'Ex. 20' }, kReason()] },
  payment: { l: 'Paiement non reçu ou retrait bloqué', ic: 'card', g: 'Argent', d: 'Ouvre une réclamation suivie par vous.', f: [{ k: 'kind', l: 'Problème', t: 'sel', o: () => [['nr', 'Paiement non reçu'], ['retrait', 'Retrait bloqué']] }, { k: 'ref', l: 'Référence (mission ou retrait)', t: 'text', ph: 'Ex. GZ-1042' }, { k: 'note', l: 'Description', t: 'text', req: 1, ph: 'Ce que dit la personne' }] },
  cancel: { l: 'Annuler une mission', ic: 'x', g: 'Missions', d: 'Les Zen réservés sont rendus au pilote.', f: [{ k: 'mission', l: 'Mission', t: 'sel', o: c => kMis(c, kLive) }, kReason()] },
  reassign: { l: 'Réassigner une mission', ic: 'navi', g: 'Missions', d: 'Confiez la mission à un pilote libre.', f: [{ k: 'mission', l: 'Mission', t: 'sel', o: c => kMis(c, kLive) }, { k: 'to', l: 'Nouveau pilote', t: 'sel', o: () => { const l = S.partners.filter(p => p.status === 'active' && p.online && !activeOf(p.id) && (K().role === 'admin' || p.agency === K().agency)); return l.length ? l.map(p => [p.id, `${p.name} · ${zoneName(p.zone)}`]) : [['', 'Aucun pilote libre']]; } }] },
  absent: { l: 'Client absent', ic: 'alert', g: 'Missions', d: 'Le pilote attend sur place.', f: [{ k: 'mission', l: 'Mission', t: 'sel', o: c => kMis(c, kLive) }, { k: 'wait', l: 'Attente (minutes)', t: 'num', ph: '10' }, { k: 'outcome', l: 'Suite', t: 'sel', o: () => [['retry', 'Relancer le client par SMS'], ['cancel', 'Annuler la mission']] }] },
  late: { l: 'Retard', ic: 'clock', g: 'Missions', d: 'Enregistre le retard et peut offrir 10 Zen.', f: [{ k: 'mission', l: 'Course', t: 'sel', o: c => kMis(c) }, { k: 'minutes', l: 'Retard (minutes)', t: 'num', req: 1, ph: '30' }, { k: 'zen', l: 'Offrir 10 Zen au client', t: 'chk', pt: 'client' }] },
  dispute: { l: 'Ouvrir un litige', ic: 'scale', g: 'Litiges et incidents', d: 'Le litige apparaît dans la liste de l’agence.', f: [{ k: 'kind', l: 'Motif', t: 'sel', o: () => Object.entries(DISPUTE_KIND).map(([k, v]) => [k, v[0]]) }, { k: 'mission', l: 'Course', t: 'sel', o: c => kMis(c) }, { k: 'amount', l: 'Montant contesté (FCFA)', t: 'num', ph: '0' }, { k: 'desc', l: 'Description', t: 'text', req: 1, ph: 'Les faits en une phrase' }] },
  escalate: { l: 'Escalader un litige', ic: 'send', g: 'Litiges et incidents', agent: 1, d: 'Transmet un litige ouvert pour arbitrage.', f: [{ k: 'dispute', l: 'Litige', t: 'sel', o: () => { const l = S.disputes.filter(d => ['open', 'review'].includes(d.status) && d.agency === K().agency); return l.length ? l.map(d => [d.id, `${d.id} · ${DISPUTE_KIND[d.kind][0]} · ${fcfa(d.amount)}`]) : [['', 'Aucun litige ouvert']]; } }, kReason('Motif de transmission')] },
  lost: { l: 'Objet perdu', ic: 'search', g: 'Litiges et incidents', d: 'Le pilote est prévenu.', f: [{ k: 'mission', l: 'Course', t: 'sel', o: c => kMis(c) }, { k: 'item', l: 'Objet', t: 'text', req: 1, ph: 'Ex. sac bleu, téléphone' }, { k: 'where', l: 'Où ? (facultatif)', t: 'text', ph: 'Ex. siège arrière' }] },
  damaged: { l: 'Colis endommagé ou perdu', ic: 'box', g: 'Litiges et incidents', d: 'Ouvre un dossier avec photos à joindre.', f: [{ k: 'mission', l: 'Course', t: 'sel', o: c => kMis(c) }, { k: 'state', l: 'État', t: 'sel', o: () => [['damaged', 'Endommagé'], ['lost', 'Perdu']] }, { k: 'amount', l: 'Valeur déclarée (FCFA)', t: 'num', ph: '0' }, { k: 'desc', l: 'Description', t: 'text', req: 1, ph: 'Ce qui est abîmé ou manquant' }] },
  behavior: { l: 'Mauvais comportement', ic: 'alert', g: 'Litiges et incidents', d: 'Avertissement ou suspension temporaire.', f: [{ k: 'sanction', l: 'Mesure', t: 'sel', o: () => [['warning', 'Avertissement'], ['suspend', 'Suspension temporaire'], ...(K().role === 'admin' ? [['ban', 'Suspension durable']] : []), ['lift', 'Lever la suspension']] }, { k: 'days', l: 'Durée', t: 'sel', show: v => v.sanction === 'suspend', o: () => [['1', '1 jour'], ['3', '3 jours'], ['7', '7 jours'], ...(K().role === 'admin' ? [['15', '15 jours'], ['30', '30 jours']] : [])] }, kReason('Motif (envoyé à la personne)')] },
  docRenew: { l: 'Renouvellement de documents', ic: 'doc', g: 'Pilote', pt: 'partner', d: 'Demande de renouvellement avec date limite.', f: [{ k: 'doc', l: 'Document', t: 'sel', o: () => Object.entries(DOC_TYPES).map(([k, v]) => [k, v.name]) }, { k: 'days', l: 'Délai', t: 'sel', o: () => [['7', '7 jours'], ['15', '15 jours'], ['30', '30 jours']] }] },
  inspect: { l: 'Inspection du véhicule', ic: 'moto', g: 'Pilote', pt: 'partner', d: 'Résultat et points à corriger.', f: [{ k: 'result', l: 'Résultat', t: 'sel', o: () => [['ok', 'Conforme'], ['fix', 'À corriger'], ['refuse', 'Refusé : hors ligne']] }, { k: 'notes', l: 'Points à corriger', t: 'text', req: 1, show: v => v.result !== 'ok', ph: 'Ex. feu arrière cassé' }] },
  note: { l: 'Note interne', ic: 'pen', g: 'Suivi', d: 'Visible seulement par le personnel GOZEN.', f: [{ k: 'text', l: 'Note', t: 'text', req: 1, ph: 'Ex. rappeler demain' }] },
  call: { l: 'Appel ou SMS (simulé)', ic: 'phone', g: 'Suivi', d: 'Aucun appel ni SMS réel n’est envoyé.', f: [{ k: 'mode', l: 'Type', t: 'sel', o: () => [['call', 'Appel'], ['sms', 'SMS']] }, { k: 'text', l: 'Message ou résumé', t: 'text', ph: 'Ex. client rappelé' }] },
};
const kGroups = ['Compte', 'Argent', 'Missions', 'Litiges et incidents', 'Pilote', 'Suivi'];
const kToolsFor = (pt, admin) => Object.entries(kTU).filter(([, t]) => (!t.pt || t.pt === pt) && (!t.agent || !admin));

/* ---------- bandeau d'espace : identité visuelle Agence / Administration ---------- */
function kSpaceBar(space, me) {
  const adm = K().role === 'admin';
  if (space === 'admin') return `<div class="cx-spacebar is-admin" role="note">${ic('shield', 'sm')}<b>Administration centrale</b><span>Toutes les agences · actions sensibles journalisées</span><i class="cx-sb-role">${esc(typeof ADM_LEVELS !== 'undefined' ? 'Niveau : ' + (ADM_LEVELS[admLevel(K().email)]?.n || '') : 'Rôle : Administration')}</i></div>`;
  return `<div class="cx-spacebar is-agency" role="note">${ic('building', 'sm')}<b>Espace Agence</b><span>${esc(agencyName(adm ? 'AG-ACI' : K().agency))} · guichet et service client</span><i class="cx-sb-role">${adm ? 'Vue de l’administration' : (typeof AGT_GRADES !== 'undefined' ? AGT_GRADES[agtGrade(K().email)].n : 'Agent')}</i></div>`;
}

/* ---------- fiche client / pilote ---------- */
function kFind(q) {
  q = q.toLowerCase().trim(); if (q.length < 2) return [];
  const dg = q.replace(/\D/g, ''); const hit = u => u.name.toLowerCase().includes(q) || u.id.toLowerCase().includes(q) || (dg.length >= 3 && (u.phone || '').replace(/\D/g, '').includes(dg));
  return [...S.clients.filter(hit).map(u => ['client', u]), ...S.partners.filter(p => (K().role === 'admin' || inScope(p.agency)) && hit(p)).map(u => ['partner', u])].slice(0, 8);
}
function kSuspTxt(u) { return u.status !== 'suspended' ? '' : u.suspendedUntil ? 'Suspendu jusqu’au ' + dmy(u.suspendedUntil) : 'Suspendu'; }
function kHistory(pt, id) { return (S.interactions || []).filter(i => i.pt === pt && i.pid === id); }
const kKind = { note: ['Note', 'off', 'pen'], call: ['Appel', 'info', 'phone'], sms: ['SMS', 'info', 'sms'], action: ['Action', 'ok', 'check'], case: ['Dossier', 'warn', 'scale'] };
function kFiche() {
  const k = K(); const q = k.fq || ''; const found = kFind(q); const f = k.fiche; const u = kPerson(f);
  const pend = k.pendTool && kTU[k.pendTool];
  const search = panel('Trouver une personne', `<div class="field"><label for="k-fq">Nom, téléphone ou identifiant</label><input id="k-fq" class="input" type="search" data-bind="ui.control.fq" data-live value="${esc(q)}" placeholder="Ex. Aminata, 76 12 34 56, C-01, P-01"></div>
    ${pend ? `<div class="cx-hint">${ic('info', 'sm')}<span>Outil choisi : <b>${pend.l}</b>. Sélectionnez la personne concernée.</span></div>` : ''}
    ${q.length > 1 ? `<div class="cx-list">${found.map(([t, x]) => `<button class="cx-li" data-a="k_fSel" data-t="${t}" data-id="${x.id}"><span class="avatar sm">${initials(x.name)}</span><span class="grow"><b>${esc(x.name)}</b><span>${t === 'client' ? 'Client' : 'Pilote'} · ${x.id} · ${esc(x.phone)}</span></span>${ic('chev', 'sm')}</button>`).join('') || '<div class="cx-empty">Aucun résultat. Essayez un autre nom ou numéro.</div>'}</div>` : `<p class="cx-note">Tapez au moins 2 lettres. Les pilotes affichés sont ceux de ${K().role === 'admin' ? 'toutes les agences' : 'votre agence'}.</p>`}`);
  let main;
  if (!u) {
    const rec = [...S.clients.slice(0, 3).map(x => ['client', x]), ...S.partners.filter(p => K().role === 'admin' || inScope(p.agency)).slice(0, 3).map(x => ['partner', x])];
    main = panel('Personnes récentes', `<div class="cx-list">${rec.map(([t, x]) => `<button class="cx-li" data-a="k_fSel" data-t="${t}" data-id="${x.id}"><span class="avatar sm">${initials(x.name)}</span><span class="grow"><b>${esc(x.name)}</b><span>${t === 'client' ? 'Client' : 'Pilote'} · ${x.id}</span></span>${ic('chev', 'sm')}</button>`).join('')}</div>`);
  } else {
    const pt = f.t, isP = pt === 'partner'; const ms = S.missions.filter(m => (isP ? m.partnerId : m.clientId) === u.id).slice(0, 5);
    const tools = kToolsFor(pt, K().role === 'admin'); const hist = kHistory(pt, u.id).slice(0, 12);
    const chips = [`<span class="chip ${chipStatus[u.status][1]}">${chipStatus[u.status][0]}</span>`, u.idVerified ? `<span class="chip ok">${ic('check', 'sm')}Identité vérifiée</span>` : '<span class="chip off">Identité non vérifiée</span>', u.locked ? '<span class="chip bad">Compte bloqué</span>' : '', u.warnings ? `<span class="chip warn">${u.warnings} avertissement${u.warnings > 1 ? 's' : ''}</span>` : '', kSuspTxt(u) ? `<span class="chip bad">${kSuspTxt(u)}</span>` : ''].join('');
    const solde = isP ? `${fmt(zenAvail(u))} Zen` : `${fmt(walletBalance(u.id))} Zen`;
    main = `<section class="cx-panel kt-id"><div class="cx-pb"><div class="row" style="gap:14px;align-items:flex-start;flex-wrap:wrap"><span class="avatar lg">${initials(u.name)}</span><div class="grow" style="min-width:200px"><h2 class="kt-name">${esc(u.name)}</h2><p class="num muted small" style="margin:2px 0 8px">${isP ? 'Pilote' : 'Client'} ${u.id} · ${esc(u.phone)} · ${isP ? agencyName(u.agency) : zoneName(u.zone)}</p><div class="kt-chips">${chips}</div></div>
      <div class="kt-quick"><button class="btn light sm" data-a="k_fCall" data-m="call">${ic('phone', 'sm')}Appeler (simulé)</button><button class="btn light sm" data-a="k_tOpen" data-act="call" data-m="sms">${ic('sms', 'sm')}Envoyer un SMS</button><button class="btn light sm" data-a="k_fSel" data-t="" data-id="">Changer de personne</button></div></div>
      <div class="cx-kv2" style="margin-top:14px"><div><span>${isP ? 'Missions' : 'Commandes'}</span><b class="num">${isP ? u.missions : u.orders}</b></div><div><span>Solde</span><b class="num">${solde}</b></div><div><span>${isP ? 'Note moyenne' : 'Niveau'}</span><b class="num">${isP ? u.rating || '—' : tierOf(u.points).n}</b></div><div><span>${isP ? 'Véhicule' : 'Inscrit depuis'}</span><b>${isP ? esc(u.vehicle.model) + (u.vehicle.inspection ? ' · inspection ' + { ok: 'conforme', fix: 'à corriger', refuse: 'refusée' }[u.vehicle.inspection.result] : '') : dmy(u.joined)}</b></div></div></div></section>
    ${panel('Outils', kGroups.map(g => { const l = tools.filter(([, t]) => t.g === g); return l.length ? `<div class="kt-grp"><h3 class="cx-h3">${g}</h3><div class="kt-tools">${l.map(([id, t]) => `<button class="kt-tool" data-a="k_tOpen" data-act="${id}"><span class="kt-tool-ic">${ic(t.ic, 'sm')}</span><span class="grow"><b>${t.l}</b><span>${t.d}</span></span></button>`).join('')}</div></div>` : ''; }).join(''), { right: demoNote })}
    ${panel('Dernières missions', `<div class="cx-list">${ms.map(m => `<div class="cx-li static"><b class="num">${m.id}</b><span class="grow">${routeTxt(m.from, m.to)}</span><span class="num small">${fcfa(m.price)}</span>${mChip(m.status)}</div>`).join('') || '<div class="cx-empty">Aucune mission.</div>'}</div>`)}`;
    var side = panel('Historique des interactions', `<div class="kt-note"><input class="input" aria-label="Note interne" placeholder="Ajouter une note interne" data-bind="ui.control.fnote" value="${esc(k.fnote || '')}"><button class="btn dark sm" data-a="k_fNote">${ic('pen', 'sm')}Noter</button></div>${hist.length ? `<ol class="cx-tl kt-tl">${hist.map(i => { const kd = kKind[i.kind] || kKind.action; return `<li class="t-${kd[1]}"><i></i><div class="grow"><b>${esc(i.text)}</b><span>${kd[0]} · ${esc(i.by)}</span></div><time class="num">${dmy(i.ts)} ${hhmm(i.ts)}</time></li>`; }).join('')}</ol>` : '<div class="cx-empty">Aucune interaction pour l’instant.</div>'}`);
    const mine = (S.approvals || []).filter(a => a.pid === u.id && a.pt === pt && !a.info);
    if (mine.length) side += panel('Demandes de validation', mine.slice(0, 4).map(a => `<div class="cx-li static"><span class="grow"><b>${esc(a.summary)}</b><span>${esc(a.by)} · ${when(a.ts)}${a.why ? ' · ' + esc(a.why) : ''}</span></span><span class="chip ${a.status === 'pending' ? 'warn' : a.status === 'approved' ? 'ok' : 'bad'}">${{ pending: 'En attente', approved: 'Approuvée', refused: 'Refusée' }[a.status]}</span></div>`).join(''));
  }
  return head('Fiche client et pilote', 'Un seul endroit pour résoudre un problème : retrouvez la personne, puis choisissez l’outil. Chaque action est confirmée et journalisée.', demoNote) +
    `<div class="cx-grid g-21 kt-fiche"><div class="cx-col">${u ? main : search + main}</div><div class="cx-col">${u ? search + (side || '') : panel('Comment ça marche', '<ol class="kt-steps"><li>Cherchez par nom, téléphone ou identifiant.</li><li>Ouvrez la fiche et choisissez un outil.</li><li>Confirmez : l’action est journalisée et la personne est prévenue (SMS simulé).</li></ol>')}</div></div>`;
}
PAGES.a_fiche = kFiche; PAGES.d_fiche = kFiche;
PAGES.d_disputes = () => PAGES.a_disputes(); PAGES.d_tickets = () => PAGES.a_tickets();

/* ---------- guide de résolution ---------- */
const kGuide = {
  client: [
    ['Code ou PIN oublié', 'Le client n’arrive plus à se connecter.', ['Demandez la pièce d’identité originale.', 'Comparez la photo et le nom.', 'Réinitialisez : un code temporaire part par SMS.'], 'reset'],
    ['Compte bloqué', 'Trop d’essais ou sécurité activée.', ['Vérifiez l’identité.', 'Débloquez le compte.', 'Notez la cause dans l’historique.'], 'unblock'],
    ['Débité deux fois ou course contestée', 'Le client demande un remboursement.', ['Ouvrez la course concernée.', 'Remboursez en total ou en partiel.', 'Au-dessus de 10 000 FCFA : demandez la validation.'], 'refund'],
    ['Course en retard', 'Le pilote est arrivé trop tard.', ['Notez le retard en minutes.', 'Offrez 10 Zen si le retard dépasse 20 minutes.', 'Ouvrez un litige si le client insiste.'], 'late'],
    ['Colis abîmé ou perdu', 'Le colis est arrivé cassé ou n’est jamais arrivé.', ['Demandez des photos.', 'Ouvrez le dossier colis.', 'Proposez un remboursement partiel selon la preuve.'], 'damaged'],
    ['Objet oublié dans le véhicule', 'Le client a perdu un objet.', ['Décrivez l’objet.', 'Déclarez-le : le pilote est prévenu.', 'Fixez un rendez-vous de remise à l’agence.'], 'lost'],
    ['Nouveau numéro de téléphone', 'Le client a changé de SIM.', ['Vérifiez l’identité.', 'Modifiez les coordonnées.', 'Réinitialisez le code si besoin.'], 'contact'],
    ['Pilote impoli ou dangereux', 'Le client se plaint du comportement.', ['Recueillez les faits.', 'Avertissez ou suspendez le pilote concerné.', 'Ouvrez un litige.'], 'dispute']],
  partner: [
    ['Retrait bloqué ou paiement non reçu', 'Le pilote attend son argent.', ['Demandez la référence.', 'Ouvrez la réclamation.', 'Suivez-la jusqu’à résolution.'], 'payment'],
    ['Document expiré', 'Assurance, permis ou carte grise à renouveler.', ['Choisissez le document.', 'Fixez un délai.', 'Le pilote reçoit un SMS simulé.'], 'docRenew'],
    ['Contrôle du véhicule', 'Visite régulière ou doute sur l’état.', ['Inspectez la moto à l’agence.', 'Enregistrez le résultat.', 'Refusez si dangereuse : le pilote passe hors ligne.'], 'inspect'],
    ['Client absent', 'Le pilote attend et personne ne répond.', ['Demandez depuis combien de temps il attend.', 'Relancez le client par SMS.', 'Annulez la mission si besoin.'], 'absent'],
    ['Mission à réassigner', 'Panne, accident ou retard important.', ['Ouvrez la mission.', 'Choisissez un pilote libre.', 'Prévenez le client.'], 'reassign'],
    ['Zen manquants', 'Le pilote dit qu’il manque des Zen.', ['Vérifiez le solde et l’historique.', 'Offrez un geste en Zen si la faute vient de GOZEN.', 'Au-dessus de 100 Zen : validation.'], 'gesture'],
    ['Avertissement ou suspension', 'Faute grave ou plaintes répétées.', ['Documentez les faits.', 'Avertissez, ou suspendez jusqu’à 7 jours.', 'Réassignez ses missions en cours.'], 'behavior'],
    ['Compte bloqué', 'Le pilote ne peut plus se connecter.', ['Vérifiez l’identité.', 'Débloquez le compte.', 'Réinitialisez le code si besoin.'], 'unblock']],
};
PAGES.a_guide = PAGES.d_guide = () => {
  const tab = K().gtab || 'client';
  return head('Guide de résolution', 'Les problèmes les plus fréquents, avec les étapes à suivre et le bouton qui ouvre directement le bon outil.', `<div class="seg"><button data-a="k_gTab" data-v="client" aria-pressed="${tab === 'client'}">Problèmes clients</button><button data-a="k_gTab" data-v="partner" aria-pressed="${tab === 'partner'}">Problèmes pilotes</button></div>`) +
    `<div class="cx-grid g-21"><div class="cx-col"><div class="kt-guide">${kGuide[tab].map(([t, s, steps, act]) => `<article class="cx-panel kt-gcard"><div class="cx-pb"><h2>${t}</h2><p class="muted small">${s}</p><ol class="kt-steps">${steps.map(x => `<li>${x}</li>`).join('')}</ol><button class="btn primary sm" data-a="k_gGo" data-act="${act}" data-pt="${tab}">${ic(kTU[act].ic, 'sm')}${kTU[act].l}</button></div></article>`).join('')}</div></div>
    <div class="cx-col kt-gside">${panel('Avant tout geste', `<ol class="cx-ctl-list">${[['idcard', 'Vérifiez l’identité', 'Pièce originale, photo et nom identiques au compte.'], ['pen', 'Notez ce que vous faites', 'Chaque outil laisse une trace à votre nom dans l’historique.'], ['shield', 'Ne demandez jamais un code', 'GOZEN ne demande jamais le PIN ni le code SMS d’un client.']].map(([i, t, d]) => `<li><span class="cx-ctl-ic">${ic(i, 'sm')}</span><span><b>${t}</b><small>${d}</small></span></li>`).join('')}</ol>`)}
    ${panel('Vos plafonds', `<div class="kt-caps"><div><span>Remboursement</span><b class="num">${fcfa(CTLT_CAP.refund)}</b><small>par demande</small></div><div><span>Geste commercial</span><b class="num">${CTLT_CAP.gesture} Zen</b><small>par client</small></div></div><p class="cx-note">${K().role === 'admin' ? 'Plafonds des agents. Vous n’êtes pas limitée.' : 'Au-delà, la demande part en validation à l’administration. Rien n’est appliqué avant la réponse.'}</p>`)}
    ${panel('Quand transmettre', `<div class="cx-list">${['Menace, violence ou accident', 'Montant au-dessus de votre plafond', 'Doute sur l’identité', 'Pilote à suspendre plus de 7 jours'].map(x => `<div class="cx-li static"><span class="cx-li-ic">${ic('alert', 'sm')}</span><span class="grow">${x}</span></div>`).join('')}</div><p class="cx-note">Transmettez au responsable de l’agence depuis l’accueil ou la fiche, avec un motif.</p>`)}</div></div>`;
};

/* ---------- tiroir « outil » : formulaire puis confirmation ---------- */
function kToolCtx() { const tl = K().tl; const pt = tl.pt, u = byId(kPT(pt), tl.pid); return { pt, u }; }
function kOptsOf(f, c) { return typeof f.o === 'function' ? f.o(c) : f.o; }
function kFieldVisible(f, c, vals) { return (!f.pt || f.pt === c.pt) && (!f.show || f.show(vals)); }
function kToolDrawer(t) {
  const tl = K().tl; if (!tl || !kTU[tl.act]) return ''; const c = kToolCtx(); if (!c.u || !kPersonOK(c.pt, c.u.id)) return ''; const T = kTU[tl.act]; const vals = tl.vals;
  const fs = T.f.filter(f => kFieldVisible(f, c, vals));
  const head2 = dHead(`<span class="muted small">${T.g} · ${c.pt === 'client' ? 'Client' : 'Pilote'}</span><h2>${T.l}</h2>`, `${esc(c.u.name)} · ${c.u.id}`);
  const err = tl.err ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(tl.err)}</div>` : '';
  if (tl.step === 'confirm') {
    const rows = fs.map(f => { let v = vals[f.k]; if (f.t === 'sel') v = (kOptsOf(f, c).find(o => o[0] === v) || [, '—'])[1]; if (f.t === 'chk') v = v ? 'Oui' : 'Non'; return `<div><span>${f.l}</span><b>${esc(v === '' || v == null ? '—' : v)}</b></div>`; }).join('');
    const over = K().role !== 'admin' && ((tl.act === 'refund' && kRefundAmount(c, vals) > CTLT_CAP.refund) || (tl.act === 'gesture' && +vals.zen > CTLT_CAP.gesture) || (tl.act === 'behavior' && vals.sanction === 'suspend' && +vals.days > 7));
    return head2 + `<div class="cx-hint">${ic('info', 'sm')}<span>Vérifiez avant de confirmer. Cette action sera journalisée à votre nom.</span></div><div class="cx-kv2">${rows}</div>
      ${over ? `<div class="cx-hint kt-over">${ic('alert', 'sm')}<span>Ce montant dépasse votre plafond. Une demande sera envoyée pour validation, rien ne sera appliqué avant la réponse.</span></div>` : ''}${err}
      <div class="cx-actions sticky"><button class="btn primary sm" data-a="k_tDo">${over ? 'Demander validation admin' : 'Confirmer'}</button><button class="btn light sm" data-a="k_tBack">Modifier</button></div>`;
  }
  const body = fs.map(f => {
    const id = 'kt-' + f.k, b = `ui.control.tl.vals.${f.k}`;
    if (f.t === 'chk') return `<label class="cx-check"><input type="checkbox" data-bind="${b}" ${vals[f.k] ? 'checked' : ''}> ${f.l}</label>`;
    if (f.t === 'sel') return `<div class="field"><label for="${id}">${f.l}</label><select id="${id}" class="input" data-bind="${b}">${kOptsOf(f, c).map(([v, l]) => `<option value="${esc(v)}" ${String(vals[f.k]) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
    return `<div class="field"><label for="${id}">${f.l}${f.req ? '' : ''}</label><input id="${id}" class="input${f.t === 'num' ? ' num' : ''}" ${f.t === 'num' ? 'inputmode="numeric"' : ''} data-bind="${b}" value="${esc(vals[f.k] ?? '')}" placeholder="${esc(f.ph || '')}"></div>`;
  }).join('');
  const refInfo = tl.act === 'refund' ? `<div class="cx-hint">${ic('info', 'sm')}<span>Plafond de remboursement d’un agent : <b>${fcfa(CTLT_CAP.refund)}</b>${K().role === 'admin' ? ' (sans objet pour vous).' : '. Au-delà, la demande part en validation.'}</span></div>` : '';
  return head2 + `<p class="cx-note">${T.d}</p>${refInfo}${body}${err}<div class="cx-actions sticky"><button class="btn primary sm" data-a="k_tNext">Continuer</button><button class="btn light sm" data-a="k_close">Annuler</button></div>`;
}
function kRefundAmount(c, v) { const m = byId(S.missions, v.mission); if (v.kind === 'other') return Math.round(+String(v.amount || '').replace(/\s/g, '')) || 0; if (!m) return 0; return v.mode === 'total' ? m.price - (m.refunded || 0) : Math.round(+String(v.amount || '').replace(/\s/g, '')) || 0; }
function kDefaults(act, c) { const v = {}; kTU[act].f.forEach(f => { if (f.t === 'sel') { const o = kOptsOf(f, c); v[f.k] = o.length ? o[0][0] : ''; } else if (f.t === 'chk') v[f.k] = false; else v[f.k] = ''; }); return v; }

/* ---------- validations demandées par les agents (administration) ---------- */
PAGES.d_approvals = () => {
  ctlToolsInit(); const all = S.approvals; const pend = all.filter(a => a.status === 'pending'); const done = all.filter(a => a.status !== 'pending');
  return head('Validations demandées', 'Remboursements et gestes au-dessus du plafond des agents, litiges à arbitrer. Un refus doit être expliqué.', demoNote) +
    kpis([kc('En attente', pend.length, { ico: 'clock', tone: pend.length ? 'warn' : '' }), kc('Approuvées', done.filter(a => a.status === 'approved').length, { ico: 'check', tone: 'ok' }), kc('Refusées', done.filter(a => a.status === 'refused').length, { ico: 'x' }), kc('Plafond agent', fmt(CTLT_CAP.refund), { ico: 'cash', sub: 'FCFA par remboursement' })]) +
    panel('À traiter', pend.length ? pend.map(a => { const u = byId(kPT(a.pt), a.pid); return `<div class="kt-apr"><div class="grow"><div class="row" style="gap:8px;flex-wrap:wrap"><span class="chip warn">${esc(a.kind)}</span><b>${esc(a.summary)}</b></div><p class="muted small" style="margin:4px 0 0">Demandé par ${esc(a.by)} · ${agencyName(a.agency)} · ${when(a.ts)}${u ? ' · ' + esc(u.name) : ''}</p>${a.v && a.v.reason ? `<p class="small" style="margin:4px 0 0">Motif de l’agent : ${esc(a.v.reason)}</p>` : ''}${K().apErr && K().apErr.id === a.id ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(K().apErr.t)}</div>` : ''}</div>
      <div class="kt-apr-a"><input class="input" aria-label="Motif du refus" placeholder="Motif en cas de refus" data-bind="ui.control.apWhy.${a.id}" value="${esc(getPath(S, 'ui.control.apWhy.' + a.id) || '')}"><button class="btn primary sm" data-a="k_apDo" data-id="${a.id}" data-ok="1">Approuver</button><button class="btn light sm cx-danger" data-a="k_apDo" data-id="${a.id}" data-ok="0">Refuser</button><button class="btn light sm" data-a="k_fOpen" data-t="${a.pt}" data-id="${a.pid}">Voir la fiche</button></div></div>`; }).join('') : cxEmpty('check', 'Aucune demande en attente', 'Quand un agent dépasse son plafond, sa demande arrive ici.')) +
    panel('Historique', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Demande</th><th>Agent</th><th>Résultat</th><th>Décidée par</th><th>Quand</th></tr></thead><tbody>${done.slice(0, 20).map(a => `<tr><td>${esc(a.summary)}</td><td>${esc(a.by)}</td><td><span class="chip ${a.status === 'approved' ? 'ok' : 'bad'}">${a.status === 'approved' ? 'Approuvée' : 'Refusée'}</span>${a.why ? `<br><span class="tiny muted">${esc(a.why)}</span>` : ''}</td><td>${esc(a.decidedBy || '—')}</td><td class="muted">${a.decidedTs ? when(a.decidedTs) : '—'}</td></tr>`).join('') || emptyRow(5, 'Rien pour l’instant.')}</tbody></table></div>`, { flush: true, style: 'margin-top:16px' });
};

/* ---------- problèmes des agents ---------- */
const kProfiles = { lead: 'Responsable d’accueil', cash: 'Caisse et Zen', onboard: 'Dossiers pilotes', ops: 'Opérations terrain', support: 'Accueil et support', multi: 'Polyvalent' };
PAGES.d_agents = () => {
  ctlToolsInit(); const staff = S.staff || []; const v = (id, k, d) => getPath(S, `ui.control.agv.${id}.${k}`) ?? d;
  return head('Problèmes des agents', 'Accès bloqué, mot de passe, double authentification, agence, permissions, suspension et performance.', demoNote) +
    kpis([kc('Agents', staff.length, { ico: 'users' }), kc('Accès bloqués', staff.filter(x => x.locked).length, { ico: 'lock', tone: staff.some(x => x.locked) ? 'bad' : '' }), kc('Suspendus', staff.filter(x => !x.active).length, { ico: 'alert', tone: 'warn' }), kc('Validations en attente', (S.approvals || []).filter(a => a.status === 'pending').length, { ico: 'clock' })]) +
    `<div class="kt-agents">${staff.map(x => { const pf = ctlAgentPerf(x); return `<article class="cx-panel kt-agent${x.locked ? ' is-bad' : ''}"><div class="cx-pb">
      <div class="row" style="gap:12px;align-items:flex-start;flex-wrap:wrap"><span class="avatar">${initials(x.name)}</span><div class="grow"><b>${esc(x.name)}</b><div class="muted small">${esc(x.email)} · ${esc(x.post)}</div><div class="kt-chips" style="margin-top:6px"><span class="chip ${x.active ? 'ok' : 'bad'}">${x.active ? 'Actif' : 'Suspendu'}</span>${x.locked ? '<span class="chip bad">Accès bloqué</span>' : ''}${x.pwReq && x.pwReq > (x.pwdReset || 0) ? `<span class="chip warn">Réinitialisation demandée · ${when(x.pwReq)}</span>` : ''}<span class="chip off">${kProfiles[x.profile]}</span><span class="chip info">${agencyName(x.agency)}</span></div></div></div>
      <div class="kt-perf"><div><b class="num">${pf.actions}</b><span>actions sur 7 jours</span></div><div><b class="num">${pf.asked}</b><span>validations demandées</span></div><div><b class="num">${pf.refused}</b><span>refusées</span></div><div><b class="num">${pf.denied}</b><span>accès refusés</span></div></div>
      <div class="kt-agent-a"><button class="btn light sm" data-a="k_agOp" data-id="${x.id}" data-op="unlock">${ic('lock', 'sm')}Débloquer l’accès</button><button class="btn light sm" data-a="k_agOp" data-id="${x.id}" data-op="pwd">${ic('refresh', 'sm')}Nouveau mot de passe</button><button class="btn light sm" data-a="k_agOp" data-id="${x.id}" data-op="tfa">${ic('shield', 'sm')}Réinitialiser la 2FA</button><button class="btn light sm cx-danger" data-a="k_agOp" data-id="${x.id}" data-op="toggle">${x.active ? 'Suspendre' : 'Réactiver'}</button></div>
      <div class="kt-agent-f"><div class="field"><label for="ag-${x.id}">Agence</label><select id="ag-${x.id}" class="input" data-bind="ui.control.agv.${x.id}.agency">${S.agencies.map(a => `<option value="${a.id}" ${v(x.id, 'agency', x.agency) === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div><button class="btn dark sm" data-a="k_agOp" data-id="${x.id}" data-op="agency">Réaffecter</button>
      <div class="field"><label for="pf-${x.id}">Permissions</label><select id="pf-${x.id}" class="input" data-bind="ui.control.agv.${x.id}.profile">${Object.entries(kProfiles).map(([p, l]) => `<option value="${p}" ${v(x.id, 'profile', x.profile) === p ? 'selected' : ''}>${l}</option>`).join('')}</select></div><button class="btn dark sm" data-a="k_agOp" data-id="${x.id}" data-op="profile">Enregistrer</button></div></div></article>`; }).join('')}</div>`;
};

/* ---------- journal d'audit filtrable ---------- */
const kAuK = { all: ['Tout', null], refus: ['Accès refusés', /Tentative/], argent: ['Argent', /Rembours|Geste|Validation|Paiement|Zen/i], sanctions: ['Sanctions', /suspen|Avertissement|Comportement|bloqu/i], conn: ['Connexions', /Connexion|Déconnexion/] };
function kAuditRows() {
  const f = K().au || {}; const kind = kAuK[f.kind || 'all'][1]; const [lim, hi] = kPerRange(f.per || 'all', f); const q = (f.q || '').toLowerCase();
  return S.audit.filter(a => a.ts >= lim && a.ts < hi && (!f.who || a.who === f.who) && (!kind || kind.test(a.action)) && (!q || (a.action + ' ' + a.target + ' ' + a.who).toLowerCase().includes(q)));
}
/* niveau d'une entrée : critique (accès refusé), sensible (argent, sanction, droits), information */
function kAuSev(a) { const t = a.action + ' ' + (a.target || ''); if (/Tentative|refus|bloqu|échec/i.test(t)) return ['crit', 'Critique', 'bad']; if (/Rembours|Geste|Validation|Paiement|Paie|Virement|suspen|Sanction|Commission|Tarif|droit|Habilit|Réaffect/i.test(t)) return ['sens', 'Sensible', 'warn']; return ['info', 'Info', 'off']; }
function kAuDays(list) {
  let day = ''; return list.map(a => { const d = dmy(a.ts); const sep = d !== day ? `<tr class="kt-au-day"><td colspan="5">${isToday(a.ts) ? 'Aujourd’hui' : d}</td></tr>` : ''; day = d; const sv = kAuSev(a);
    return sep + `<tr><td class="num nw">${hhmm(a.ts)}<div class="tiny muted">${a.id}</div></td><td><div class="row nw" style="gap:9px;flex-wrap:nowrap"><span class="avatar sm">${initials(a.who || '?')}</span><span><b>${esc(a.who)}</b><div class="tiny muted">${esc(a.role || '')}</div></span></div></td><td>${esc(a.action)}</td><td><span class="chip ${sv[2]}">${sv[1]}</span></td><td class="small">${esc(a.target || '—')}</td></tr>`; }).join('');
}
/* intégrité : chaque entrée est chaînée à la précédente (empreinte simulée, calculée dans le navigateur) */
function kAuChain() { let h = 'GENESIS'; const L = S.audit.slice().reverse(); L.forEach(a => { h = qrHash(h + '|' + a.id + '|' + a.ts + '|' + a.action + '|' + (a.target || '')); }); return { h, n: L.length }; }
function kAuSide() {
  const c = kAuChain(); const by = {}; S.audit.filter(a => a.ts >= now() - 7 * 86400000).forEach(a => { by[a.who] = (by[a.who] || 0) + 1; });
  const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return panel('Intégrité', `<div class="kt-chain"><span class="cx-state-ic ok">${ic('shield')}</span><div><b>Chaîne signée · intacte</b><span>${c.n} entrées liées l’une à l’autre. Modifier ou supprimer une ligne casserait la chaîne.</span></div></div><div class="kv"><span>Dernière empreinte</span><b class="num kt-hash">${c.h.slice(0, 4)}-${c.h.slice(4, 8)}-${c.h.slice(8, 12)}</b></div><div class="kv"><span>Conservation</span><b>5 ans, lecture seule</b></div><p class="cx-note">Empreinte simulée dans la maquette. En production, elle est calculée et signée par le serveur.</p>`) +
    panel('Auteurs les plus actifs (7 j)', top.length ? `<ol class="cx-rank">${top.map(([w, n], k) => `<li><span class="cx-rank-n num">${k + 1}</span><span class="avatar sm">${initials(w)}</span><span class="grow">${esc(w)}</span><b class="num">${n}</b></li>`).join('')}</ol>` : cxEmpty('users', 'Aucune activité', 'Rien n’a été journalisé ces 7 derniers jours.'));
}
PAGES.d_audit = () => {
  const f = K().au || (K().au = { kind: 'all', per: 'all', who: '', q: '' }); const rows = kAuditRows(); const who = [...new Set(S.audit.map(a => a.who))].sort();
  const wk = S.audit.filter(a => a.ts >= now() - 7 * 86400000);
  return head('Journal d’audit', 'Toutes les actions des agents et de l’administration. Lecture seule, non modifiable.', `${demoNote}<button class="btn light sm" data-a="k_auCsv">${ic('upload', 'sm')}Exporter en CSV</button>`) +
    kpis([kc('Entrées aujourd’hui', S.audit.filter(a => a.ts >= today0()).length, { ico: 'list' }), kc('Accès refusés (7 j)', wk.filter(a => kAuSev(a)[0] === 'crit').length, { ico: 'ban', tone: wk.some(a => kAuSev(a)[0] === 'crit') ? 'bad' : '' }), kc('Actions sensibles (7 j)', wk.filter(a => kAuSev(a)[0] === 'sens').length, { ico: 'shield', tone: 'warn' }), kc('Auteurs actifs (7 j)', new Set(wk.map(a => a.who)).size, { ico: 'users' })]) +
    `<div class="cx-toolbar kt-filters"><div class="seg">${Object.entries(kAuK).map(([k, [l]]) => `<button data-a="k_auF" data-k="kind" data-v="${k}" aria-pressed="${(f.kind || 'all') === k}">${l}</button>`).join('')}</div>
      ${kPeriodSeg('au', f.per || 'all', [['all', 'Tout'], ['today', 'Aujourd’hui'], ['week', '7 jours']])}
      <select class="input sm" aria-label="Auteur" data-bind="ui.control.au.who"><option value="">Tous les auteurs</option>${who.map(w => `<option ${f.who === w ? 'selected' : ''}>${esc(w)}</option>`).join('')}</select>
      <div class="cx-search inline">${ic('search', 'sm')}<input class="input" type="search" aria-label="Rechercher dans le journal" placeholder="Rechercher une action ou une cible" data-bind="ui.control.au.q" data-live value="${esc(f.q || '')}"></div></div>` +
    `<div class="cx-grid g-21"><div class="cx-col">` + panel('Entrées du journal', rows.length ? `<div class="tbl-wrap"><table class="tbl kt-au"><thead><tr><th>Heure</th><th>Auteur</th><th>Action</th><th>Niveau</th><th>Cible</th></tr></thead><tbody>${kAuDays(rows.slice(0, 150))}</tbody></table></div>` : cxEmpty('search', 'Aucune entrée pour ces filtres', 'Changez la période, l’auteur ou le type d’action.'), { flush: true, right: `<span class="chip off num">${rows.length} entrées</span>` }) + `</div>
    <div class="cx-col">${kAuSide()}</div></div>`;
};

/* ---------- actions ---------- */
Object.assign(A, {
  k_fOpen: d => {
    if (!kPersonOK(d.t, d.id)) { denyAccess('Fiche hors agence'); commit(); return toast('control', 'Accès refusé : cette personne dépend d’une autre agence.', 'bad'); }
    Object.assign(K(), { fiche: { t: d.t, id: d.id }, page: kFichePage(), sheet: null, bell: false, navOpen: false, fq: '' }); commit();
  },
  k_fSel: d => { if (!d.id) { K().fiche = null; K().pendTool = ''; return commit(); } if (!kPersonOK(d.t, d.id)) { denyAccess('Fiche hors agence'); commit(); return toast('control', 'Accès refusé : pilote hors de votre agence.', 'bad'); } K().fiche = { t: d.t, id: d.id }; K().fq = ''; const pa = K().pendTool; K().pendTool = ''; if (pa) return A.k_tOpen({ act: pa }); commit(); },
  k_fNote: () => { const f = K().fiche; if (!f) return; const r = ctlToolRun('note', f.t, f.id, { text: K().fnote }, kAct()); if (r.err) return toast('control', r.err, 'bad'); K().fnote = ''; commit(); toast('control', r.msg); },
  k_fCall: () => { const f = K().fiche; if (!f) return; const r = ctlToolRun('call', f.t, f.id, { mode: 'call' }, kAct()); commit(); toast('control', r.err || r.msg + ' (aucun appel réel)', r.err ? 'bad' : 'ok'); },
  k_tOpen: d => {
    const f = K().fiche; if (!f || !kTU[d.act]) return; if (kTU[d.act].pt && kTU[d.act].pt !== f.t) return toast('control', 'Cet outil ne concerne pas ce type de personne.', 'bad');
    const c = { pt: f.t, u: kPerson(f) }; const vals = kDefaults(d.act, c); if (d.m) vals.mode = d.m;
    K().tl = { act: d.act, pt: f.t, pid: f.id, vals, step: 'form', err: '' }; K().sheet = { type: 'tool' }; K().drawerErr = ''; commit();
  },
  k_tNext: () => {
    const tl = K().tl; const c = kToolCtx(); const T = kTU[tl.act];
    for (const f of T.f) { if (!kFieldVisible(f, c, tl.vals) || !f.req) continue; const v = tl.vals[f.k]; if (v === '' || v == null || v === false) { tl.err = `Complétez : ${f.l.replace(/^J’ai /, '')}.`; return commit(); } }
    if (T.f.some(f => f.k === 'mission' && kFieldVisible(f, c, tl.vals)) && !tl.vals.mission) { tl.err = 'Aucune mission disponible pour cette action.'; return commit(); }
    tl.err = ''; tl.step = 'confirm'; commit();
  },
  k_tBack: () => { K().tl.step = 'form'; K().tl.err = ''; commit(); },
  k_tDo: () => {
    const tl = K().tl; if (!tl) return; const r = ctlToolRun(tl.act, tl.pt, tl.pid, tl.vals, kAct());
    if (r.err) { tl.err = r.err; tl.step = 'form'; return commit(); }
    K().sheet = null; K().tl = null; commit(); toast('control', r.msg, r.pending ? 'info' : 'ok');
  },
  k_gTab: d => { K().gtab = d.v; commit(); },
  k_gGo: d => { K().gtab = d.pt; K().pendTool = d.act; if (K().fiche && kPersonOK(K().fiche.t, K().fiche.id) && K().fiche.t === d.pt) { K().page = kFichePage(); K().pendTool = ''; return A.k_tOpen({ act: d.act }); } K().fiche = null; K().page = kFichePage(); K().sheet = null; commit(); toast('control', 'Choisissez d’abord la personne concernée.', 'info'); },
  k_apDo: d => {
    const ok = d.ok === '1'; const why = getPath(S, 'ui.control.apWhy.' + d.id) || ''; const r = ctlToolDecide(d.id, ok, why, kAct());
    if (r.err) { K().apErr = { id: d.id, t: r.err }; return commit(); } K().apErr = null; commit(); toast('control', r.msg);
  },
  k_agOp: d => { const val = getPath(S, `ui.control.agv.${d.id}.${d.op}`); const x = (S.staff || []).find(s => s.id === d.id); const r = ctlAgentOp(d.id, d.op, val === undefined && x ? (d.op === 'agency' ? x.agency : x.profile) : val, kAct()); commit(); toast('control', r.err || r.msg, r.err ? 'bad' : 'ok'); },
  k_auF: d => { (K().au || (K().au = {}))[d.k] = d.v; commit(); },
  k_auCsv: () => { if (K().role !== 'admin') { denyAccess('Export du journal d’audit'); commit(); return; } const n = csvDownload('audit-gozen-' + csvStamp() + '.csv', [['Date', 'Réf.', 'Auteur', 'Rôle', 'Action', 'Cible'], ...kAuditRows().map(a => [dmy(a.ts) + ' ' + hhmm(a.ts), a.id, a.who, a.role, a.action, a.target])]); toast('control', `${n - 1} lignes exportées (fichier local)`); },
});
/* accès administration : garde supplémentaire sur chaque action réservée */
['k_apDo', 'k_agOp', 'k_auF', 'k_auCsv'].forEach(n => { const f = A[n]; A[n] = (d, el, e) => { if (K().role !== 'admin') { denyAccess('Action d’administration : ' + n); commit(); return toast('control', 'Action non disponible pour votre rôle.', 'bad'); } return f(d, el, e); }; });
/* connexion : le verrouillage après 3 erreurs et la demande de réinitialisation sont gérés dans ctlLogin (control.js) */

/* ---------- filtre de période unifié : contrôle segmenté + feuille « Personnalisé » (Analytics, Audit) ---------- */
const K_PRESETS = { rep: [['today', 'Aujourd’hui'], ['7', '7 jours'], ['30', '30 jours'], ['mois', 'Ce mois'], ['prev', 'Mois dernier']], au: [['today', 'Aujourd’hui'], ['week', '7 jours'], ['30', '30 jours'], ['mois', 'Ce mois'], ['prev', 'Mois dernier']] };
const kDayStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return +x; };
function kPerRange(per, o = {}) {
  const t0 = kDayStart(); const d = new Date(); const first = +new Date(d.getFullYear(), d.getMonth(), 1);
  if (per === 'today') return [t0, Infinity];
  if (per === '7' || per === 'week') return [Date.now() - 7 * 86400000, Infinity];
  if (per === '30') return [Date.now() - 30 * 86400000, Infinity];
  if (per === '90') return [Date.now() - 90 * 86400000, Infinity];
  if (per === 'mois') return [first, Infinity];
  if (per === 'prev') return [+new Date(d.getFullYear(), d.getMonth() - 1, 1), first];
  if (per === 'custom' && o.from && o.to) return [kDayStart(o.from), kDayStart(o.to) + 86400000];
  return [0, Infinity];
}
function perDays(per) {
  if (per === 'today') return 1; if (per === 'mois') return Math.max(1, new Date().getDate());
  if (per === 'prev') return new Date(new Date().getFullYear(), new Date().getMonth(), 0).getDate();
  if (per === 'custom') { const r = K().rep || {}; const [a, b] = kPerRange('custom', r); return Math.max(1, Math.round((b - a) / 86400000)); }
  return +per || 30;
}
const kPerLabel = (per, o = {}) => ({ today: 'Aujourd’hui', 7: '7 derniers jours', week: '7 derniers jours', 30: '30 derniers jours', 90: '3 derniers mois', mois: 'Ce mois', prev: 'Mois dernier', all: 'Toute la période' })[per] || (per === 'custom' && o.from && o.to ? `Du ${new Date(o.from).toLocaleDateString('fr-FR')} au ${new Date(o.to).toLocaleDateString('fr-FR')}` : 'Période personnalisée');
/* contrôle segmenté : les choix rapides + « Personnalisé » (actif quand la période n'est pas l'un des choix rapides) */
function kPeriodSeg(f, cur, quick) {
  const isQ = quick.some(([v]) => v === cur);
  return `<div class="seg" role="group" aria-label="Période">${quick.map(([v, l]) => `<button data-a="${f === 'rep' ? 'k_repPer' : 'k_auF'}" ${f === 'rep' ? '' : 'data-k="per" '}data-v="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}<button data-a="k_perOpen" data-f="${f}" aria-pressed="${!isQ}" aria-haspopup="dialog">${ic('clock', 'sm')}Personnalisé</button></div>`;
}
function kPeriodDrawer(t) {
  const f = t.f; const st = f === 'rep' ? (K().rep || {}) : (K().au || {}); const cur = st.per; const dr = K().perd || (K().perd = {});
  return `<div class="cx-dh"><div class="grow"><h2>Période personnalisée</h2><p>Choisissez un raccourci ou des dates précises.</p></div><button class="cx-ib" data-a="k_close" aria-label="Fermer">${ic('x')}</button></div>
  <div class="cx-perlist" role="group" aria-label="Raccourcis">${K_PRESETS[f].map(([v, l]) => `<button class="cx-perrow" data-a="k_perPick" data-f="${f}" data-v="${v}" aria-pressed="${cur === v}"><span>${l}</span>${cur === v ? ic('check', 'sm') : ''}</button>`).join('')}</div>
  <div class="cx-perdates"><div class="field"><label for="k-pf">Du</label><input id="k-pf" class="input" type="date" data-bind="ui.control.perd.from" value="${esc(dr.from || '')}"></div><div class="field"><label for="k-pt">Au</label><input id="k-pt" class="input" type="date" data-bind="ui.control.perd.to" value="${esc(dr.to || '')}"></div></div>
  ${dr.err ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(dr.err)}</div>` : ''}
  <div class="cx-actions sticky"><button class="btn primary sm" data-a="k_perApply" data-f="${f}">Appliquer les dates</button><button class="btn light sm" data-a="k_close">Annuler</button></div>`;
}
Object.assign(A, {
  k_repPer: d => { (K().rep || (K().rep = { ag: 'all', per: '30' })).per = d.v; commit(); },
  k_perOpen: d => { const o = d.f === 'rep' ? K().rep : K().au; K().perd = { from: o?.from || '', to: o?.to || '', err: '' }; K().sheet = { type: 'period', f: d.f }; commit(); },
  k_perPick: d => { const o = d.f === 'rep' ? (K().rep || (K().rep = { ag: 'all', per: '30' })) : (K().au || (K().au = {})); o.per = d.v; K().sheet = null; commit(); },
  k_perApply: d => {
    const p = K().perd || {}; const a = +new Date(p.from), b = +new Date(p.to);
    if (!p.from || !p.to) { p.err = 'Indiquez la date de début et la date de fin.'; return commit(); }
    if (a > b) { p.err = 'La date de début doit précéder la date de fin.'; return commit(); }
    const o = d.f === 'rep' ? (K().rep || (K().rep = { ag: 'all', per: '30' })) : (K().au || (K().au = {})); o.per = 'custom'; o.from = p.from; o.to = p.to; K().sheet = null; commit();
  },
});
