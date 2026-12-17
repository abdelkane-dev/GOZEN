'use strict';
/* GOZEN — avis après une visite en agence, côté client et côté pilote.
   L'agent clôture le ticket ; la demande d'avis arrive dans l'application de la personne servie (notification + carte sur l'accueil).
   L'agent ne voit jamais l'écran de notation et ne tourne jamais son écran. Un avis donné est figé (ops.js : visitReviewSend). */

/* démonstration : une visite récente à noter pour Aminata et pour Moussa, et des avis déjà reçus par les agents */
function vrAll() {
  if (!S.visitReviews) {
    const ago = m => now() - m * 60000;
    const mk = (o, done) => Object.assign({ id: seq('AV'), visitId: null, receipt: '', channel: 'app', ts: ago(o.m), status: done ? 'done' : 'pending' }, o, done ? { doneTs: ago(o.m - 5) } : {});
    S.visitReviews = [
      mk({ no: 'C-003', agency: 'AG-ACI', agent: 'Awa Traoré', kind: 'client', personId: 'C-01', name: 'Aminata Coulibaly', reason: 'wallet', m: 25 }),
      mk({ no: 'P-002', agency: 'AG-ACI', agent: 'Mamadou Diarra', kind: 'partner', personId: 'P-01', name: 'Moussa Diarra', reason: 'zen', m: 50 }),
      mk({ no: 'C-001', agency: 'AG-ACI', agent: 'Awa Traoré', kind: 'client', personId: 'C-03', name: 'Fatoumata Diallo', reason: 'pay', m: 240, stars: 5, note: 'Accueil rapide, problème réglé.' }, true),
      mk({ no: 'P-001', agency: 'AG-ACI', agent: 'Awa Traoré', kind: 'partner', personId: 'P-06', name: 'Issa Maïga', reason: 'docs', m: 420, stars: 4, note: '' }, true),
    ];
  }
  for (const r of S.visitReviews) if (r.status === 'done' && !Object.isFrozen(r)) Object.freeze(r); /* figés aussi après rechargement */
  return S.visitReviews;
}
const vrPending = (kind, pid) => vrAll().filter(r => r.kind === kind && r.personId === pid && r.status === 'pending');
const VR_WORDS = ['Touchez une étoile', 'Très déçu', 'Déçu', 'Correct', 'Satisfait', 'Excellent accueil'];

/* carte sur l'accueil : reste tant que l'avis n'est pas donné */
function vrCard(kind, pid, pre) {
  const r = vrPending(kind, pid)[0]; if (!r) return '';
  return `<button class="vr-card" data-a="${pre}_vrOpen" data-id="${r.id}"><span class="vr-card-ic" aria-hidden="true">${ic('star')}</span><span class="grow"><b>Comment s’est passée votre visite&nbsp;?</b><span>${esc(agencyName(r.agency))} · ticket ${esc(r.no)} · ${ago2(r.ts)}</span></span><span class="vr-card-go">Donner mon avis${ic('chev', 'sm')}</span></button>`;
}
const ago2 = ts => { const m = Math.max(1, Math.round((now() - ts) / 60000)); return m < 60 ? `il y a ${m} min` : `il y a ${Math.round(m / 60)} h`; };

/* fenêtre de notation, dans l'application de la personne */
function vrSheet(kind, pid, id, pre, u) {
  const r = byId(vrAll(), id);
  if (!r || r.personId !== pid) return `<div class="vr-sheet"><h2 class="gz-h2">Avis introuvable</h2></div>`;
  if (r.status === 'done') return `<div class="vr-sheet"><div class="vr-done">${ic('check', 'lg')}<h2 class="gz-h2">Merci pour votre avis</h2><p class="gz-sub">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)} · ticket ${esc(r.no)}. Il est enregistré et ne peut plus être modifié.</p></div></div>`;
  const st = (u.vr && u.vr.id === r.id && u.vr.stars) || 0;
  return `<div class="vr-sheet">
    <span class="vr-kick">${esc(agencyName(r.agency))} · ticket ${esc(r.no)}</span>
    <h2 class="gz-h2">Comment s’est passée votre visite&nbsp;?</h2>
    <p class="gz-sub">Votre avis aide GOZEN à bien former ses agents. L’agent voit la note, jamais votre nom.</p>
    <div class="vr-stars" role="radiogroup" aria-label="Votre note">${[1, 2, 3, 4, 5].map(i => `<button role="radio" aria-checked="${st === i}" class="${i <= st ? 'on' : ''}" data-a="${pre}_vrStar" data-v="${i}" data-id="${r.id}" aria-label="${i} étoile${i > 1 ? 's' : ''}">${ic('star', 'lg')}</button>`).join('')}</div>
    <p class="vr-word" aria-live="polite">${VR_WORDS[st]}</p>
    <label class="vr-lab" for="vr-note">Un mot pour nous (facultatif)</label>
    <textarea id="vr-note" class="input" rows="3" maxlength="280" data-bind="ui.${kind === 'partner' ? 'partner' : 'client'}.vr.note" placeholder="Ce qui vous a plu, ou ce qu’on peut améliorer">${esc((u.vr && u.vr.id === r.id && u.vr.note) || '')}</textarea>
    ${u.vr && u.vr.err ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(u.vr.err)}</div>` : ''}
    <button class="btn gz-btn ${kind === 'partner' ? 'red' : 'primary'} block" data-a="${pre}_vrSend" data-id="${r.id}">Envoyer mon avis</button>
    <p class="vr-fine">${ic('lock', 'sm')}Un avis envoyé ne peut plus être modifié ni effacé, par personne.</p>
  </div>`;
}

function vrActs(pre, U, who, app) {
  return {
    [pre + '_vrOpen']: d => { U().vr = { id: d.id, stars: 0, note: '' }; U().sheet = { type: 'vreview', id: d.id }; commit(); },
    [pre + '_vrStar']: d => { const v = (U().vr && U().vr.id === d.id) ? U().vr : (U().vr = { id: d.id, stars: 0, note: '' }); v.stars = +d.v; v.err = ''; commit(); },
    [pre + '_vrSend']: d => { const v = U().vr || {}; const res = visitReviewSend(d.id, who(), v.stars, v.note);
      if (res.err) { U().vr = Object.assign({}, v, { id: d.id, err: res.err }); return commit(); }
      U().vr = null; U().sheet = null; commit(); toast(app, 'Merci ! Votre avis est enregistré.'); },
  };
}
const VR_C = vrActs('c', C, () => C().current, 'client'), VR_P = vrActs('p', PU, () => PU().current, 'partner');
A.c_vrOpen = VR_C.c_vrOpen;
A.c_vrStar = VR_C.c_vrStar;
A.c_vrSend = VR_C.c_vrSend;
A.p_vrOpen = VR_P.p_vrOpen;
A.p_vrStar = VR_P.p_vrStar;
A.p_vrSend = VR_P.p_vrSend;
