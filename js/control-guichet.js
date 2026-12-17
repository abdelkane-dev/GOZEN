/* GOZEN Agent : « Mon guichet », le parcours guidé d'un client à l'agence (comme en agence Orange).
   1. Ticket : le client prend un ticket à l'entrée (borne simulée) ou l'agent enregistre son arrivée.
   2. Prise en charge : l'agent appelle le ticket suivant, vérifie l'identité.
   3. Traitement : l'agent ouvre directement l'outil qui règle la demande.
   4. Clôture : résumé et issue obligatoires, reçu signé.
   5. Avis client (simulé) : 1 à 5 étoiles, qui comptent pour la note et la prime de l'agent.
   Tant qu'un client est en cours, l'agent ne peut pas en appeler un autre.
   Aussi : vente de Zen en 3 étapes, clôtures de caisse passées, mode plein écran. Tout est simulé. */
'use strict';

Object.assign(ICONS, { fsOn: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', fsOff: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>' });
const GF_STEPS = [['ticket', 'Ticket'], ['take', 'Prise en charge'], ['work', 'Traitement'], ['close', 'Clôture'], ['rate', 'Avis client']];
/* motif de visite → page qui règle la demande */
const GF_TOOL = {
  insc_client: ['a_desk', 'Ouvrir le compte du client', 'client'], insc_partner: ['a_onboard', 'Ouvrir l’inscription pilote'],
  assist: ['a_desk', 'Ouvrir le compte du client', 'client'], docs: ['a_dossiers', 'Ouvrir la vérification des dossiers'],
  claim: ['a_tickets', 'Ouvrir les réclamations'], pay: ['a_zen', 'Ouvrir la vente de Zen'], trip: ['a_desk', 'Ouvrir les commandes du client', 'client'],
  wallet: ['a_zen', 'Ouvrir la vente de Zen'], rental: ['a_motos', 'Ouvrir motos et locations'], other: ['a_fiche', 'Ouvrir la fiche client et pilote']
};
const GF_PRIME = 30000; /* prime qualité mensuelle maximale (simulée) */
const gfMe = () => currentActor().name;
/* outil adapté : un client qui parle de paiement ou de portefeuille va sur son compte, un pilote sur la vente de Zen */
const gfTool = v => (v.kind === 'client' && ['pay', 'wallet'].includes(v.reason)) ? ['a_desk', 'Ouvrir le compte du client', 'client'] : (v.kind === 'partner' && ['assist', 'trip', 'insc_client'].includes(v.reason)) ? ['a_fiche', 'Ouvrir la fiche du pilote'] : (GF_TOOL[v.reason] || GF_TOOL.other);
/* client en cours de l'agent : ticket pris en charge, ou clôturé mais avis pas encore donné */
function gfMine() {
  if (K().role === 'admin' && !K().agency) return null;
  return (S.visits || []).find(v => v.servedBy === gfMe() && (v.status === 'serving' || (v.status === 'closed' && v.rateDue))) || null;
}
const gfStepOf = v => !v ? 'ticket' : v.status === 'closed' ? 'rate' : v.gf === 'work' ? 'work' : v.gf === 'close' ? 'close' : 'take';
const gfWait = v => Math.max(0, Math.round(((v.startedTs || now()) - v.ts) / 60000));
function gfStepper(steps, cur) {
  const idx = steps.findIndex(s => s[0] === cur);
  return `<ol class="gf-steps" aria-label="Étapes">${steps.map(([, l], i) => `<li class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"${i === idx ? ' aria-current="step"' : ''}><i>${i < idx ? ic('check', 'sm') : i + 1}</i><span>${l}</span></li>`).join('')}</ol>`;
}

/* ---------- note de l'agent (avis simulés) ---------- */
function gfScore(name) {
  const h = Math.abs(hashStr(name || 'x'));
  const base = { avg: 4.3 + (h % 50) / 100, n: 24 + h % 30 }; /* avis du mois déjà reçus (simulés) */
  const mine = (S.visits || []).filter(v => v.closedBy === name && v.rating);
  const n = base.n + mine.length; const avg = (base.avg * base.n + mine.reduce((s, v) => s + v.rating, 0)) / n;
  const tier = avg >= 4.5 ? [1, 'Excellent', 'ok'] : avg >= 4.2 ? [.7, 'Très bien', 'ok'] : avg >= 3.8 ? [.4, 'Correct', 'warn'] : [0, 'À améliorer', 'bad'];
  return { avg, n, mine, prime: Math.round(GF_PRIME * tier[0] / 500) * 500, pct: tier[0], label: tier[1], tone: tier[2], next: avg >= 4.5 ? null : avg >= 4.2 ? 4.5 : avg >= 3.8 ? 4.2 : 3.8 };
}
const gfStars = (n, sz = 'sm') => `<span class="gf-stars" aria-label="${n} sur 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= Math.round(n) ? 'on' : ''}">${ic('star', sz)}</i>`).join('')}</span>`;
function gfScoreCard() {
  const s = gfScore(gfMe());
  const last = s.mine.slice(0, 3);
  return panel('Ma note', `<div class="gf-score"><b class="gf-score-v num">${s.avg.toFixed(2).replace('.', ',')}</b><div>${gfStars(s.avg)}<span class="small muted">${s.n} avis ce mois · <span class="chip ${s.tone}">${s.label}</span></span></div></div>
    <div class="gf-prime"><div class="row between small"><span>Prime qualité du mois</span><b class="num">${fcfa(s.prime)} <span class="muted">/ ${fcfa(GF_PRIME)}</span></b></div><div class="cx-bar"><i style="width:${Math.round(s.pct * 100)}%"></i></div>
    <span class="tiny muted">${s.next ? `Atteignez ${String(s.next).replace('.', ',')} de moyenne pour passer au palier suivant.` : 'Palier maximal atteint : prime complète.'} Barème : 4,5 et plus = 100 %, 4,2 = 70 %, 3,8 = 40 %.</span></div>
    ${last.length ? `<div class="gf-revs">${last.map(v => `<div class="gf-rev">${gfStars(v.rating)}<span class="grow small">${esc(v.rateNote || 'Sans commentaire')}</span><span class="tiny muted num">${v.no}</span></div>`).join('')}</div>` : '<p class="tiny muted">Les avis de vos clients du jour s’ajouteront ici.</p>'}
    <p class="tiny muted">Avis du client (simulé) · Maquette · données simulées</p>`, { cls: 'gf-score-p' });
}

/* ---------- page « Mon guichet » ---------- */
PAGES.a_flow = () => {
  const k = K(); const ag = myAgency(); const v = gfMine(); const step = gfStepOf(v);
  const wait = deskWaiting(ag); const esc2 = (S.visits || []).filter(x => x.agency === ag && x.status === 'escalated' && x.escalation && x.escalation.to === gfMe());
  const doneMe = (S.visits || []).filter(x => x.closedBy === gfMe() && isToday(x.closedTs || 0)).sort((a, b) => b.closedTs - a.closedTs);
  const post = v && v.post ? byId(S.posts, v.post) : (S.posts || []).find(p => p.id === (k.shift && k.shift.post));
  const avgWait = doneMe.length ? Math.round(doneMe.reduce((s, x) => s + gfWait(x), 0) / doneMe.length) : 0;
  const person = v && v.personId ? byId(v.kind === 'partner' ? S.partners : S.clients, v.personId) : null;
  const card = v ? `<div class="gf-client"><b class="gf-tk num">${v.no}</b><div class="grow"><div class="row"><b class="gf-name">${esc(v.name)}</b><span class="chip off">${v.kind === 'partner' ? 'Pilote' : 'Client'}</span>${v.prio !== 'normal' ? `<span class="chip ${DESK_PRIO[v.prio][1]}">${DESK_PRIO[v.prio][0]}</span>` : ''}${person ? '' : '<span class="chip warn">Non inscrit</span>'}</div>
      <span class="small muted">${esc(DESK_REASONS[v.reason])} · arrivé à ${hhmm(v.ts)} · attente ${gfWait(v)} min${post ? ' · ' + esc(post.name) : ''}</span>${person && person.phone ? `<span class="small muted num">${esc(person.phone)}</span>` : ''}</div></div>` : '';
  let stage = '';
  if (step === 'ticket') {
    const nx = wait[0];
    stage = `<div class="gf-stage-h"><span class="gf-kick">Étape 1 · Ticket</span><h2>${nx ? 'Prochain client' : 'Personne n’attend'}</h2></div>
      ${nx ? `<div class="gf-client"><b class="gf-tk num">${nx.no}</b><div class="grow"><div class="row"><b class="gf-name">${esc(nx.name)}</b><span class="chip off">${nx.kind === 'partner' ? 'Pilote' : 'Client'}</span>${nx.prio !== 'normal' ? `<span class="chip ${DESK_PRIO[nx.prio][1]}">${DESK_PRIO[nx.prio][0]}</span>` : ''}</div><span class="small muted">${esc(DESK_REASONS[nx.reason])} · arrivé à ${hhmm(nx.ts)} · attend depuis ${Math.max(0, Math.round((now() - nx.ts) / 60000))} min</span></div></div>
        <div class="gf-cta"><button class="btn primary gf-big" data-a="g_next">${ic('bell', 'sm')}Appeler le ticket ${nx.no}</button><span class="small muted">${wait.length - 1 > 0 ? `${wait.length - 1} autre${wait.length > 2 ? 's' : ''} en attente après lui` : 'Dernier client de la file'}</span></div>`
      : `<p class="gf-lead">Les clients prennent un ticket à la borne de l’entrée. Il apparaîtra ici automatiquement.</p><div class="gf-cta"><button class="btn primary gf-big" data-a="g_kiosk">${ic('plus', 'sm')}Borne d’entrée : un client prend un ticket (simulé)</button><button class="btn light" data-a="k_page" data-p="a_desk">Enregistrer une arrivée au comptoir</button></div>`}`;
  } else if (step === 'take') {
    stage = `<div class="gf-stage-h"><span class="gf-kick">Étape 2 · Prise en charge</span><h2>Accueillez le client</h2></div>${card}
      <ul class="gf-check"><li>${ic('check', 'sm')}<span>Saluez le client et confirmez son ticket <b class="num">${v.no}</b>.</span></li><li>${ic('idcard', 'sm')}<span>${person ? 'Comparez sa pièce d’identité avec le compte.' : 'Personne non inscrite : notez son nom exact.'}</span></li><li>${ic('help', 'sm')}<span>Faites-lui préciser sa demande : <b>${esc(DESK_REASONS[v.reason])}</b>.</span></li></ul>
      <label class="cx-check"><input type="checkbox" data-bind="ui.control.gfId" ${k.gfId ? 'checked' : ''}> ${person ? 'J’ai vérifié l’identité du client' : 'J’ai noté le nom et la demande du client'}</label>
      ${k.gfErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(k.gfErr)}</div>` : ''}
      <div class="gf-cta"><button class="btn primary gf-big" data-a="g_start">${ic('desk', 'sm')}Commencer le traitement</button><button class="btn light" data-a="g_absent">Client absent à l’appel</button></div>`;
  } else if (step === 'work') {
    const t = gfTool(v); const okTool = canAccess(t[0]);
    stage = `<div class="gf-stage-h"><span class="gf-kick">Étape 3 · Traitement</span><h2>Réglez la demande</h2></div>${card}
      <div class="gf-tool"><span class="cx-kpi-ic">${ic('tool')}</span><div class="grow"><b>${esc(DESK_REASONS[v.reason])}</b><span class="small muted">${okTool ? 'L’outil adapté s’ouvre avec le client déjà sélectionné. Revenez ici avec la barre rouge en haut.' : 'Cette demande relève d’un autre poste : transmettez-la.'}</span></div>
      ${okTool ? `<button class="btn dark" data-a="g_tool">${t[1]}${ic('chev', 'sm')}</button>` : ''}</div>
      <label class="field"><span class="small">Notes de traitement (facultatif)</span><textarea class="input" rows="2" data-bind="ui.control.gfSum" placeholder="Ce que vous avez fait pour le client">${esc(k.gfSum || '')}</textarea></label>
      <div class="gf-cta"><button class="btn primary gf-big" data-a="g_toClose">${ic('check', 'sm')}Demande traitée : passer à la clôture</button><button class="btn light" data-a="k_vOpen" data-id="${v.id}" data-m="escalate">Transmettre au responsable</button></div>`;
  } else if (step === 'close') {
    stage = `<div class="gf-stage-h"><span class="gf-kick">Étape 4 · Clôture</span><h2>Clôturez la visite</h2></div>${card}
      <div class="field"><label for="gf-iss">Issue</label><div class="gf-issues" role="radiogroup" aria-label="Issue de la visite">${Object.entries(DESK_ISSUE).filter(([x]) => x !== 'gone').map(([x, l]) => `<button role="radio" aria-checked="${(k.gfIssue || 'solved') === x}" data-a="g_issue" data-v="${x}">${l}</button>`).join('')}</div></div>
      <div class="field"><label for="gf-sum">Résumé pour le dossier (obligatoire)</label><textarea id="gf-sum" class="input" rows="3" data-bind="ui.control.gfSum" placeholder="Ex. code d’accès réinitialisé après contrôle de la CNI">${esc(k.gfSum || '')}</textarea></div>
      ${k.gfErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(k.gfErr)}</div>` : ''}
      <div class="gf-cta"><button class="btn primary gf-big" data-a="g_close">${ic('lock', 'sm')}Clôturer et imprimer le reçu</button><button class="btn light" data-a="g_back">Retour au traitement</button></div>`;
  } else {
    const st = k.gfStars || 0;
    stage = `<div class="gf-stage-h"><span class="gf-kick">Étape 5 · Avis client (simulé)</span><h2>Le client note votre accueil</h2></div>${card}
      <p class="gf-lead">Tournez l’écran vers le client, ou tendez-lui la tablette. Sa note compte pour votre prime qualité.</p>
      <div class="gf-rate" role="radiogroup" aria-label="Note du client">${[1, 2, 3, 4, 5].map(i => `<button role="radio" aria-checked="${st === i}" class="${i <= st ? 'on' : ''}" data-a="g_star" data-v="${i}" aria-label="${i} étoile${i > 1 ? 's' : ''}">${ic('star', 'lg')}</button>`).join('')}<span class="gf-rate-l">${['Touchez une étoile', 'Très insatisfait', 'Insatisfait', 'Correct', 'Satisfait', 'Très satisfait'][st]}</span></div>
      <div class="field"><label for="gf-rc">Commentaire du client</label><input id="gf-rc" class="input" data-bind="ui.control.gfRateNote" value="${esc(k.gfRateNote || '')}" placeholder="Facultatif"></div>
      ${k.gfErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(k.gfErr)}</div>` : ''}
      <div class="gf-cta"><button class="btn primary gf-big" data-a="g_rate">${ic('check', 'sm')}Enregistrer l’avis</button><button class="btn light" data-a="g_rateSkip">Le client ne souhaite pas noter</button>${v.receipt ? `<button class="btn light" data-a="k_vReceipt" data-id="${v.id}">${ic('printer', 'sm')}Reçu ${v.receipt}</button>` : ''}</div>`;
  }
  const busy = !!v;
  const queue = [...esc2, ...wait];
  const qList = queue.length ? `<div class="gf-queue">${queue.slice(0, 8).map((x, i) => `<div class="gf-q${i === 0 && !busy ? ' is-next' : ''}"><b class="num">${x.no}</b><span class="grow"><b>${esc(x.name)}</b><span class="tiny muted">${esc(DESK_REASONS[x.reason])} · ${x.status === 'escalated' ? 'transmis à vous' : 'depuis ' + hhmm(x.ts)}</span></span>${x.prio !== 'normal' ? `<span class="chip ${DESK_PRIO[x.prio][1]}">${DESK_PRIO[x.prio][0]}</span>` : ''}<button class="btn xs ${busy ? 'light' : 'dark'}" data-a="g_take" data-id="${x.id}" ${busy ? 'disabled title="Terminez d’abord le client en cours"' : ''}>Appeler</button></div>`).join('')}</div>` : cxEmpty('users', 'File vide', 'Aucun client n’attend dans votre agence.');
  return head('Mon guichet', `${esc(agencyName(ag))}${post ? ' · ' + esc(post.name) : ''} · un client à la fois, du ticket à l’avis`, `<button class="btn light sm" data-a="g_kiosk">${ic('plus', 'sm')}Borne : nouveau ticket</button><button class="btn light sm" data-a="k_page" data-p="a_desk">${ic('users', 'sm')}Toute la file</button>`) +
    (busy && step !== 'ticket' ? `<div class="gf-lockbar" role="status">${ic('lock', 'sm')}<span><b>Terminez d’abord le client en cours.</b> L’appel du suivant est bloqué jusqu’à ${step === 'rate' ? 'l’avis du client' : 'la clôture'} du ticket ${v.no}.</span><button class="btn sm light" disabled>Appeler le suivant</button></div>` : '') +
    `<section class="cx-panel gf-flow">${gfStepper(GF_STEPS, step)}<div class="gf-body"><div class="gf-stage">${stage}</div>${gfAside(v, person, { wait, doneMe, avgWait })}</div></section>` +
    `<div class="cx-grid g-21"><div class="cx-col">${panel('File d’attente', qList, { right: `<span class="chip ${wait.length > 3 ? 'warn' : 'off'} num">${queue.length} en attente</span>` })}
      ${panel('Mes clients du jour', doneMe.length ? `<div class="gf-queue">${doneMe.slice(0, 6).map(x => `<button class="gf-q" data-a="k_vReceipt" data-id="${x.id}"><b class="num">${x.no}</b><span class="grow"><b>${esc(x.name)}</b><span class="tiny muted">${esc(DESK_ISSUE[x.issue] || '')} · ${hhmm(x.closedTs)}</span></span>${x.rating ? gfStars(x.rating) : '<span class="tiny muted">sans avis</span>'}${ic('printer', 'sm')}</button>`).join('')}</div>` : cxEmpty('check', 'Aucun client servi aujourd’hui', 'Chaque visite clôturée s’affiche ici avec son reçu et l’avis du client.'), { right: `<span class="small muted">Attente moyenne ${avgWait ? avgWait + ' min' : '—'}</span>` })}</div>
      <div class="cx-col">${gfScoreCard()}</div></div>`;
};

/* colonne de droite du parcours : dossier express du client en cours, sinon le point du jour */
function gfAside(v, u, o) {
  const kv = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`;
  if (!v) return `<aside class="gf-aside"><span class="gf-kick">Aujourd’hui</span><div class="gf-kv">${kv('En attente', `<span class="num">${o.wait.length}</span>`)}${kv('Clients servis', `<span class="num">${o.doneMe.length}</span>`)}${kv('Attente moyenne', o.avgWait ? o.avgWait + ' min' : '—')}${kv('Prochain prioritaire', o.wait.find(x => x.prio !== 'normal')?.no || 'aucun')}</div><p class="tiny muted">Un client à la fois : l’appel du suivant se débloque après l’avis du client.</p></aside>`;
  const prev = (S.visits || []).filter(x => x.id !== v.id && ((v.personId && x.personId === v.personId) || (!v.personId && x.name === v.name)) && x.status === 'closed');
  let rows = kv('Type', v.kind === 'partner' ? 'Pilote' : 'Client') + kv('Téléphone', u && u.phone ? `<span class="num">${esc(u.phone)}</span>` : '—');
  if (u && v.kind === 'partner') rows += kv('Statut', (chipStatus[u.status] || ['—'])[0]) + kv('Solde', `<span class="num">${fmt(zenAvail(u))} Zen</span>`) + kv('Missions', `<span class="num">${fmt(u.missions || 0)}</span>`);
  else if (u) rows += kv('Statut', (chipStatus[u.status] || ['—'])[0]) + kv('Commandes', `<span class="num">${fmt(u.orders || 0)}</span>`) + kv('Litiges ouverts', `<span class="num">${S.disputes.filter(d => d.clientId === u.id && ['open', 'review'].includes(d.status)).length}</span>`);
  else rows += kv('Compte', 'Non inscrit');
  rows += kv('Visites passées', `<span class="num">${prev.length}</span>`);
  return `<aside class="gf-aside"><span class="gf-kick">Dossier express</span><div class="gf-kv">${rows}</div>${prev[0] ? `<p class="tiny muted">Dernière visite : ${dmy(prev[0].closedTs)} · ${esc(DESK_ISSUE[prev[0].issue] || '')}</p>` : ''}${u ? `<button class="btn light sm block" data-a="k_open" data-t="${v.kind === 'partner' ? 'partner' : 'client'}" data-id="${u.id}">${ic('idcard', 'sm')}Voir la fiche complète</button>` : ''}</aside>`;
}

/* ---------- actions du guichet ---------- */
function gfTake(v) {
  const cur = gfMine(); if (cur) { toast('control', `Terminez d’abord le client en cours (${cur.no}).`, 'bad'); return null; }
  const pid = (K().shift && K().shift.post && !S.visits.some(x => x.status === 'serving' && x.post === K().shift.post) && byId(S.posts, K().shift.post)?.agency === v.agency) ? K().shift.post : deskDefaultPost(v);
  if (!pid) { toast('control', 'Aucun poste libre dans l’agence.', 'bad'); return null; }
  const r = deskTake(v.id, pid, currentActor()); if (r.err) { toast('control', r.err, 'bad'); return null; }
  r.gf = 'take'; Object.assign(K(), { gfId: false, gfSum: '', gfIssue: 'solved', gfErr: '', gfStars: 0, gfRateNote: '', page: 'a_flow', sheet: null });
  return r;
}
const GF_DEMO = [['client', 'C-02', 'assist'], ['partner', 'P-02', 'wallet'], ['client', '', 'insc_client', 'Mariam Sissoko'], ['client', 'C-03', 'claim'], ['partner', 'P-06', 'docs'], ['client', 'C-01', 'trip']];
Object.assign(A, {
  g_next: () => { const nx = deskWaiting(myAgency())[0]; if (!nx) return toast('control', 'Personne n’attend pour le moment.', 'info'); const r = gfTake(nx); if (!r) return; commit(); toast('control', `Ticket ${r.no} appelé : ${r.name}`); },
  g_take: d => { const v = byId(S.visits || [], d.id); if (!v || !inScope(v.agency)) return; const r = gfTake(v); if (!r) return; commit(); toast('control', `Ticket ${r.no} appelé : ${r.name}`); },
  g_kiosk: () => {
    const n = (K().gfDemo = ((K().gfDemo || 0) + 1)) % GF_DEMO.length; const [kind, pid, reason, nm] = GF_DEMO[n];
    const u = pid && byId(kind === 'partner' ? S.partners : S.clients, pid);
    const r = deskCheckIn({ agency: myAgency(), kind, personId: u ? u.id : '', name: u ? u.name : nm, reason, prio: 'normal' }, { name: 'Borne d’entrée' });
    if (r.err) return toast('control', r.err, 'bad'); commit(); toast('control', `Ticket ${r.no} pris à la borne par ${r.name} (simulé)`);
  },
  g_start: () => { const v = gfMine(); if (!v) return; if (!K().gfId) { K().gfErr = 'Cochez la vérification avant de commencer.'; return commit(); } K().gfErr = ''; v.gf = 'work'; v.log.push({ s: 'work', ts: now(), who: gfMe() }); commit(); },
  g_absent: () => { const v = gfMine(); if (!v) return; const r = deskClose(v.id, 'gone', 'Client absent à l’appel', currentActor()); if (r.err) return toast('control', r.err, 'bad'); commit(); toast('control', `Ticket ${r.no} clôturé : client absent`, 'info'); },
  g_tool: () => {
    const v = gfMine(); if (!v) return; const t = gfTool(v); const k = K();
    if (t[2] === 'client' && v.kind === 'client' && v.personId) { k.deskClient = v.personId; k.deskTab = 'client'; k.deskIdOk = false; }
    if (t[0] === 'a_zen' && v.kind === 'partner' && v.personId) k.zw = { step: 2, q: '', pid: v.personId, pack: 'p2', method: 'Espèces', given: '' };
    if (t[0] === 'a_onboard' && !v.personId) k.ob = Object.assign(k.ob || {}, { name: v.name });
    if (t[0] === 'a_fiche' && v.personId) k.fiche = { t: v.kind === 'partner' ? 'partner' : 'client', id: v.personId };
    audit(`Ticket ${v.no} : traitement dans « ${t[1].replace('Ouvrir ', '')} »`, v.name);
    A.k_page({ p: t[0] });
  },
  g_toClose: () => { const v = gfMine(); if (!v) return; v.gf = 'close'; K().gfErr = ''; commit(); },
  g_back: () => { const v = gfMine(); if (!v) return; v.gf = 'work'; K().gfErr = ''; commit(); },
  g_issue: d => { K().gfIssue = d.v; commit(); },
  g_close: () => {
    const v = gfMine(); if (!v) return; const sum = String(K().gfSum || '').trim();
    if (sum.length < 5) { K().gfErr = 'Écrivez un court résumé de ce qui a été fait (5 caractères au moins).'; commit(); return setTimeout(() => document.getElementById('gf-sum')?.focus(), 30); }
    const r = deskClose(v.id, K().gfIssue || 'solved', sum, currentActor()); if (r.err) { K().gfErr = r.err; return commit(); }
    r.rateDue = true; Object.assign(K(), { gfErr: '', gfSum: '', gfStars: 0, gfRateNote: '' }); commit(); toast('control', `Ticket ${r.no} clôturé · reçu ${r.receipt}`);
  },
  g_star: d => { K().gfStars = +d.v; K().gfErr = ''; commit(); },
  g_rate: () => {
    const v = gfMine(); if (!v || v.status !== 'closed') return; const st = K().gfStars | 0;
    if (st < 1 || st > 5) { K().gfErr = 'Le client doit choisir de 1 à 5 étoiles.'; return commit(); }
    v.rating = st; v.rateNote = String(K().gfRateNote || '').trim(); v.rateDue = false; v.ratedTs = now();
    audit(`Avis client (simulé) : ${st}/5 pour le ticket ${v.no}`, gfMe()); Object.assign(K(), { gfStars: 0, gfRateNote: '', gfErr: '' }); commit();
    toast('control', `Merci ! Note ${st}/5 enregistrée. Vous pouvez appeler le client suivant.`);
  },
  g_rateSkip: () => { const v = gfMine(); if (!v) return; v.rateDue = false; v.rateSkip = true; Object.assign(K(), { gfStars: 0, gfRateNote: '', gfErr: '' }); commit(); toast('control', 'Visite terminée sans avis. Client suivant possible.', 'info'); },
});
/* la file classique (Accueil clients) respecte la même règle : un client à la fois */
{
  const take0 = A.k_vTake; A.k_vTake = d => { const cur = gfMine(); if (cur && cur.id !== d.id) return toast('control', `Terminez d’abord le client en cours (${cur.no}).`, 'bad'); const r = take0(d); const v = byId(S.visits || [], d.id); if (v && v.status === 'serving' && v.servedBy === gfMe() && !v.gf) { v.gf = 'take'; save(); } return r; };
  const close0 = A.k_vClose; A.k_vClose = d => { close0(d); const v = byId(S.visits || [], d.id); if (v && v.status === 'closed' && v.closedBy === gfMe() && v.issue !== 'gone' && v.rating == null && !v.rateSkip) { v.rateDue = true; save(); } };
  const row0 = visitRow; visitRow = v => { const h = row0(v); const cur = gfMine(); return cur && cur.id !== v.id ? h.replace('data-a="k_vTake"', 'disabled title="Terminez d’abord le client en cours" data-a="k_vTake"') : h; };
}
/* droits : « Mon guichet » suit ceux de l'accueil ; l'agent qui a l'accueil arrive sur son guichet */
{
  const can0 = canAccess; canAccess = p => p === 'a_flow' ? can0('a_desk') : can0(p);
  const open0 = lgOpenSession; lgOpenSession = shift => { open0(shift); const k = K(); if (k.authed && k.role !== 'admin' && canAccess('a_flow')) { k.page = 'a_flow'; commit(); } };
  const g = AGENT_GROUPS.find(x => x[0] === 'Guichet'); if (g && !g[1].some(x => x[0] === 'a_flow')) { g[1].unshift(['a_flow', 'desk', 'Mon guichet']); AGENT_NAV.unshift(['a_flow', 'desk', 'Mon guichet']); }
}

/* ---------- vente de Zen en 3 étapes ---------- */
const ZW_METHODS = ['Espèces', 'Orange Money', 'Moov Money', 'Wave'];
const ZW = () => { const k = K(); if (!k.zw) k.zw = { step: 1, q: '', pid: '', pack: 'p2', method: 'Espèces', given: '' }; return k.zw; };
const zwNum = v => Math.round(Number(String(v || '').replace(/\s/g, '')) || 0);
PAGES.a_zen = () => {
  const k = K(); const z = ZW(); const q = (z.q || '').toLowerCase().trim(); const dg = q.replace(/\D/g, '');
  const pool = S.partners.filter(p => inScope(p.agency) && p.status === 'active');
  const lastBuy = id => (S.tx.find(t => t.type === 'zen_buy' && t.partnerId === id) || {}).ts || 0;
  const found = q.length ? pool.filter(p => (p.name || '').toLowerCase().includes(q) || p.id.toLowerCase() === q || (dg.length >= 2 && (p.phone || '').replace(/\D/g, '').includes(dg))) : pool.slice().sort((a, b) => lastBuy(b.id) - lastBuy(a.id));
  const sel = z.pid && byId(S.partners, z.pid); const pack = byId(S.settings.packs, z.pack) || S.settings.packs[1];
  const reqs = S.rechargeReq.filter(r => r.status === 'pending' && inScope(r.agency));
  const hist = S.tx.filter(t => t.type === 'zen_buy' && t.by && (k.role === 'admin' || t.by === currentActor().name)).slice(0, 8);
  const given = zwNum(z.given); const change = given - pack.price;
  const cur = z.step === 4 ? 4 : sel ? Math.max(2, z.step) : 1;
  const steps = [['p', 'Pilote'], ['m', 'Montant'], ['c', 'Confirmation'], ['r', 'Reçu']];
  const pRow = p => `<button class="cx-li${z.pid === p.id ? ' is-sel' : ''}" data-a="g_zPick" data-id="${p.id}"><span class="avatar sm">${initials(p.name)}</span><span class="grow"><b>${esc(p.name)}</b><span class="num">${esc(p.phone || '—')} · ${p.id} · ${esc(agencyName(p.agency))}</span></span><b class="num small">${fmt(zenAvail(p))} Zen</b>${ic('chev', 'sm')}</button>`;
  const selCard = sel ? `<div class="cx-idcard"><span class="avatar">${initials(sel.name)}</span><div class="grow"><b>${esc(sel.name)}</b><span class="num">${esc(sel.phone || '—')} · ${sel.id}</span><span>Solde actuel ${fmt(zenAvail(sel))} Zen</span></div>${cur < 4 ? '<button class="btn xs light" data-a="g_zPick" data-id="">Changer</button>' : ''}</div>` : '';
  let body = '';
  if (cur === 1) body = `<div class="field"><label for="k-zq">Rechercher un pilote actif (nom, téléphone ou identifiant)</label><div class="gf-search">${ic('search', 'sm')}<input id="k-zq" class="input" type="search" autocomplete="off" data-bind="ui.control.zw.q" data-live value="${esc(z.q)}" placeholder="Ex. Moussa, 76 45 ou P-01"></div></div>
    <div class="row between small muted"><span>${q ? `${found.length} résultat${found.length > 1 ? 's' : ''}` : 'Pilotes récents de votre agence'}</span></div>
    ${found.length ? `<div class="cx-list gf-results">${found.slice(0, 6).map(pRow).join('')}</div>` : cxEmpty('search', 'Aucun pilote actif trouvé', 'Vérifiez l’orthographe ou le numéro. Les comptes non activés ne peuvent pas acheter de Zen.')}`;
  else if (cur === 2) body = `${selCard}<div class="field"><span class="small">Forfait</span><div class="cx-packs" role="radiogroup" aria-label="Forfait">${S.settings.packs.map(p => `<button class="pack" role="radio" aria-checked="${pack.id === p.id}" data-a="g_zPack" data-id="${p.id}"><b class="num">${p.zen}</b><span>Zen${p.bonus ? ` · dont ${p.bonus} offerts` : ''}</span><em class="num">${fcfa(p.price)}</em></button>`).join('')}</div></div>
    <div class="field"><span class="small">Paiement reçu</span><div class="gf-issues" role="radiogroup" aria-label="Moyen de paiement">${ZW_METHODS.map(m => `<button role="radio" aria-checked="${z.method === m}" data-a="g_zMethod" data-v="${m}">${m}</button>`).join('')}</div></div>
    ${z.method === 'Espèces' ? `<div class="cx-form2"><div class="field"><label for="k-zg">Montant remis par le pilote (FCFA)</label><input id="k-zg" class="input num" inputmode="numeric" data-bind="ui.control.zw.given" data-live value="${esc(z.given)}" placeholder="${fmt(pack.price)}"></div><div class="field"><span class="small">Monnaie à rendre</span><b class="gf-change num ${given && change < 0 ? 'cx-neg' : ''}">${given ? (change < 0 ? 'Manque ' + fcfa(-change) : fcfa(change)) : '—'}</b></div></div>` : `<p class="cx-note">Paiement marchand ${esc(z.method)} : vérifiez le SMS de confirmation sur le téléphone de caisse (simulé).</p>`}
    ${k.zwErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(k.zwErr)}</div>` : ''}
    <div class="gf-cta"><button class="btn primary gf-big" data-a="g_zStep" data-v="3">Continuer · ${fcfa(pack.price)}${ic('chev', 'sm')}</button><button class="btn light" data-a="g_zPick" data-id="">Retour</button></div>`;
  else if (cur === 3) body = `${selCard}<div class="cx-quote gf-recap"><div><span>Forfait</span><b class="num">${pack.zen} Zen${pack.bonus ? ` (dont ${pack.bonus} offerts)` : ''}</b></div><div><span>Paiement</span><b>${esc(z.method)}</b></div>${z.method === 'Espèces' && given ? `<div><span>Remis</span><b class="num">${fcfa(given)}</b></div><div><span>Monnaie rendue</span><b class="num">${fcfa(Math.max(0, change))}</b></div>` : ''}<div><span>Agent</span><b>${esc(currentActor().name)}</b></div><div><span>Nouveau solde</span><b class="num">${fmt(zenAvail(sel) + pack.zen)} Zen</b></div><div class="tot"><span>À encaisser</span><b class="num">${fcfa(pack.price)}</b></div></div>
    <div class="gf-cta"><button class="btn primary gf-big" data-a="g_zSell">${ic('lock', 'sm')}Confirmer et encaisser ${fcfa(pack.price)}</button><button class="btn light" data-a="g_zStep" data-v="2">Modifier</button></div><p class="cx-note">Confirmation par Face ID, empreinte ou code. La vente entre dans la caisse du jour à votre nom et le pilote reçoit un SMS (simulé).</p>`;
  else { const t = byId(S.tx, z.tx); body = t ? `<div class="gf-done"><span class="cx-state-ic ok">${ic('check', 'lg')}</span><div><b>${t.zen} Zen crédités à ${esc(byId(S.partners, t.partnerId)?.name)}</b><span class="num">Reçu ${t.ref} · ${fcfa(t.fcfa)} · ${esc(String(t.method).split(' · ')[0])} · ${hhmm(t.ts)}</span></div></div>
    <div class="gf-cta"><button class="btn primary gf-big" data-a="k_receipt" data-k="tx" data-id="${t.id}">${ic('qr', 'sm')}Voir le reçu avec QR</button><button class="btn light" data-a="g_zNew">Nouvelle vente</button>${gfMine() ? '<button class="btn light" data-a="k_page" data-p="a_flow">Revenir au client en cours</button>' : ''}</div>` : ''; }
  return head('Vente de Zen', 'Trouvez le pilote, choisissez le montant, confirmez : le reçu QR est prêt', demoNote) +
    `<div class="cx-grid g-21"><div class="cx-col"><section class="cx-panel gf-flow">${gfStepper(steps, steps[cur - 1][0])}<div class="gf-stage">${body}</div></section>
    ${panel(`Historique des ventes ${k.role === 'admin' ? '(toutes agences)' : '(vos opérations)'}`, `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Reçu</th><th>Date</th><th>Pilote</th><th>Paiement</th><th class="r">Zen</th><th class="r">Montant</th><th></th></tr></thead><tbody>${hist.map(t => `<tr><td class="num"><b>${t.ref}</b></td><td class="num nw">${dmy(t.ts)} ${hhmm(t.ts)}</td><td>${esc(byId(S.partners, t.partnerId)?.name)}</td><td>${esc(payParts(t.method).m)}</td><td class="r">${t.zen}</td><td class="r nw">${fcfa(t.fcfa)}</td><td class="r"><button class="btn xs light" data-a="k_receipt" data-k="tx" data-id="${t.id}">${ic('qr', 'sm')}Reçu</button></td></tr>`).join('') || emptyRow(7, 'Aucune vente.')}</tbody></table></div>`, { flush: true })}</div>
    <div class="cx-col">${panel('Références à encaisser', reqs.map(r => { const p = byId(S.partners, r.partnerId), pk = byId(S.settings.packs, r.packId); return `<div class="cx-ref"><div class="row between"><b class="num">${r.id}</b><span class="tiny muted">${when(r.ts)}</span></div><div class="small">${esc(p.name)} · ${pk.zen} Zen</div><div class="row between"><b class="num">${fcfa(pk.price)}</b><button class="btn xs primary" data-a="k_cashReq" data-id="${r.id}">Encaisser et créditer</button></div></div>`; }).join('') || cxEmpty('receipt', 'Aucune référence en attente', 'Un pilote peut en créer une depuis Mes Zen, « En agence GOZEN ».'), { right: `<span class="chip ${reqs.length ? 'warn' : 'off'} num">${reqs.length}</span>` })}
    ${panel('Forfaits de Zen', `<div class="cx-packgrid">${S.settings.packs.map(p => `<div><b class="num">${p.zen} Zen</b><span>${p.bonus ? 'dont ' + p.bonus + ' offerts' : 'sans bonus'}</span><em class="num">${fcfa(p.price)}</em></div>`).join('')}</div>`)}</div></div>`;
};
Object.assign(A, {
  g_zPick: d => { const z = ZW(); K().zwErr = ''; if (!d.id) { Object.assign(z, { pid: '', step: 1, given: '' }); return commit(); } const p = byId(S.partners, d.id); if (!p || !inScope(p.agency)) { denyAccess('Vente Zen hors agence'); commit(); return toast('control', 'Pilote hors de votre agence.', 'bad'); } if (p.status !== 'active') return toast('control', 'Compte non activé : vente impossible.', 'bad'); Object.assign(z, { pid: p.id, step: 2, q: '' }); commit(); },
  g_zPack: d => { ZW().pack = d.id; ZW().given = ''; commit(); },
  g_zMethod: d => { ZW().method = ZW_METHODS.includes(d.v) ? d.v : 'Espèces'; K().zwErr = ''; commit(); },
  g_zStep: d => {
    const z = ZW(); const n = +d.v; const pack = byId(S.settings.packs, z.pack) || S.settings.packs[1];
    if (n === 3 && z.method === 'Espèces' && String(z.given || '').trim() && zwNum(z.given) < pack.price) { K().zwErr = `Montant remis insuffisant : il manque ${fcfa(pack.price - zwNum(z.given))}.`; return commit(); }
    K().zwErr = ''; z.step = n; commit();
  },
  g_zSell: () => {
    const z = ZW(); const p = byId(S.partners, z.pid); const pack = byId(S.settings.packs, z.pack) || S.settings.packs[1];
    if (!p || !inScope(p.agency)) { denyAccess('Vente Zen hors agence'); commit(); return toast('control', 'Vente impossible : pilote hors de votre agence.', 'bad'); }
    if (p.status !== 'active') return toast('control', 'Vente impossible : compte non activé.', 'bad');
    requireBio('control', `Encaisser ${fcfa(pack.price)} (${z.method}) et créditer ${pack.zen} Zen à ${p.name}`, () => {
      const tx = creditZen(p.id, pack, z.method + ' · ' + agencyName(myAgency()), currentActor().name, 'AG-' + Math.floor(55000 + Math.random() * 999));
      cashOp({ dir: 'in', label: `Vente de ${pack.zen} Zen · ${p.name}`, amount: pack.price, method: z.method === 'Espèces' ? 'Espèces' : z.method, ref: tx.ref });
      audit(`Vente de ${pack.zen} Zen (${fcfa(pack.price)}, ${z.method})`, p.name);
      Object.assign(z, { step: 4, tx: tx.id }); K().sheet = { type: 'receipt', kind: 'tx', id: tx.id }; commit();
      toast('control', `Reçu ${tx.ref} : ${pack.zen} Zen crédités. Le pilote reçoit un SMS (simulé).`);
    });
  },
  g_zNew: () => { K().zw = null; K().zwErr = ''; commit(); setTimeout(() => document.getElementById('k-zq')?.focus(), 40); },
});

/* ---------- caisse : clôtures des jours précédents (simulées) pour que l'historique ne soit pas vide ---------- */
function gfSeedClosures() {
  S.cashClosures ||= [];
  if (S.cashClosures.some(c => c.seed)) return;
  const d = 86400000; const t0 = today0() + 18.5 * 3600000; const who = { 'AG-ACI': 'Mamadou Diarra', 'AG-HAM': 'Fatou Koné', 'AG-BAD': 'Seydou Coulibaly', 'AG-FAL': 'Rokia Samaké' };
  S.agencies.forEach((a, i) => [1, 2, 3].forEach(n => { const exp = 50000 + ((hashStr(a.id + n) >>> 0) % 40) * 2500; const diff = (i + n) % 5 === 0 ? -1500 : 0; S.cashClosures.push({ id: 'CL-' + a.id.slice(3) + '-' + n, ts: t0 - n * d, agency: a.id, expected: exp, counted: exp + diff, diff, note: diff ? 'Rendu monnaie erroné (simulé)' : '', by: who[a.id] || a.manager || 'Agent', seed: true }); }));
  S.cashClosures.sort((a, b) => b.ts - a.ts);
}
/* réclamations d'agence (simulées) : la page n'est jamais vide en démonstration */
function gfSeedTickets() {
  S.tickets ||= []; if (S.tickets.some(t => t.seed)) return;
  const done = S.missions.filter(m => m.status === 'done'); const h = 3600000;
  const subj = [['client', 'Colis livré en retard, demande de geste commercial', 'open'], ['partner', 'Zen non recrédités après une annulation', 'progress'], ['client', 'Pilote injoignable au moment de la collecte', 'closed']];
  S.agencies.forEach((a, i) => subj.forEach(([from, sub, st], n) => {
    const m = done[(i * 3 + n) % Math.max(1, done.length)]; const who = from === 'client' ? (byId(S.clients, m?.clientId)?.name || S.clients[(i + n) % S.clients.length].name) : (S.partners.find(p => p.agency === a.id && p.status === 'active')?.name || 'Pilote');
    S.tickets.push({ id: 'TK-' + a.id.slice(3) + '-' + (n + 1), type: 'reclamation', from, who, missionId: m ? m.id : '—', subject: sub, status: st, ts: now() - (n + 1 + i) * 2 * h, agent: st === 'open' ? '' : (a.manager || 'Agent'), agency: a.id, seed: true });
  }));
}

/* ---------- plein écran : API Fullscreen, repli CSS (menu masqué) ---------- */
document.addEventListener('fullscreenchange', () => { const k = S.ui.control; if (k && k.fs && k.fsApi && !document.fullscreenElement) { k.fs = false; k.fsApi = false; commit(); } });
A.k_fs = () => {
  const k = K(); k.fs = !k.fs; k.fsApi = false;
  if (k.fs) { try { const el = document.documentElement; if (el.requestFullscreen && !document.fullscreenElement) { const r = el.requestFullscreen({ navigationUI: 'hide' }); k.fsApi = true; if (r && r.catch) r.catch(() => { k.fsApi = false; }); } } catch (e) { k.fsApi = false; } }
  else { try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { }); } catch (e) { } }
  commit();
};

/* ---------- habillage de la console : plein écran, bandeau du client en cours ---------- */
{
  const rc0 = R.control;
  R.control = function () {
    const k = K(); if (k.authed) { gfSeedClosures(); gfSeedTickets(); }
    let h = rc0();
    if (!k.authed) return h;
    const fsBtn = `<button class="cx-ib" data-a="k_fs" aria-pressed="${!!k.fs}" aria-label="${k.fs ? 'Quitter le plein écran' : 'Plein écran'}" title="${k.fs ? 'Quitter le plein écran' : 'Plein écran (masque le menu)'}">${ic(k.fs ? 'fsOff' : 'fsOn')}</button>`;
    h = h.replace('<button class="cx-ib" data-a="k_theme"', fsBtn + '<button class="cx-ib" data-a="k_theme"');
    h = h.replace('<div class="cx" data-space=', `<div class="cx" data-fs="${k.fs ? 'on' : 'off'}" data-space=`);
    const v = !k.locked && gfMine();
    if (v && k.page !== 'a_flow') {
      const st = GF_STEPS.find(s => s[0] === gfStepOf(v))[1];
      h = h.replace('<main class="cx-main', `<div class="gf-bar" role="status"><b class="num">${v.no}</b><span class="grow"><b>${esc(v.name)}</b> · ${esc(DESK_REASONS[v.reason])} · étape : ${st}</span><button class="btn sm" data-a="k_page" data-p="a_flow">${ic('back', 'sm')}Revenir au client en cours</button></div><main class="cx-main`);
    }
    return h;
  };
}
