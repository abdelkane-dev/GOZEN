'use strict';
/* GOZEN · Pages Admin rangées, sans doublons. Chargé après fest.js : surcharge les fonctions finales. */
/* GOZEN */

/* =====================================================================
   Admin : l'intérieur de chaque page est rangé comme une vraie console.
   - titre = nom de l'onglet ; une seule note « Maquette · données simulées » ;
   - plus de bouton, de chiffre ou de panneau qui répète un autre endroit ;
   - mots simples (Statistiques, droits…) ;
   - rien de fonctionnel n'est retiré : seules les répétitions disparaissent.
   Chaque page a UNE petite fonction `gzgXxx(c)` qui reçoit le HTML déjà découpé (template).
   ===================================================================== */

/* ---------- outils communs ---------- */

/* mots compliqués → mots simples (appliqué à tous les textes visibles) */
const GZG_WORDS = [
  [/Maquette\s*·\s*données simulées\s*:\s*aucun/g, 'Aucun'],
  [/\bAnalytics\b/g, 'Statistiques'],
  [/Habilitations opérationnelles/g, 'Droits'],
  [/Habilitez, réaffectez ou suspendez un membre\./g, 'Changez les droits, l’agence ou suspendez un membre.'],
  [/\bhabilitations\b/g, 'droits'],
  [/\bHabilitations\b/g, 'Droits'],
  [/\bPermissions\b/g, 'Droits'],
  [/\bpermissions\b/g, 'droits'],
  [/\b2FA\b/g, 'double vérification'],
  [/\bpay-in\b/g, 'encaissement'],
  [/\bpay-out\b/g, 'versement'],
  [/compté dans Finances/g, 'compté dans Résultats'],
  [/Les lois de la plateforme/g, 'Les règles de la plateforme'],
];

/* noms de boutons qui mènent vers un onglet : on reprend le nom exact de l'onglet */
const GZG_LABELS = [
  ['Équipe et habilitations', 'Équipe'], ['Équipe et droits', 'Équipe'],
  ['Sécurité et alertes', 'Sécurité'], ['Guide de résolution', 'Que faire si…'],
  ['Journal d’audit', 'Journal'], ['Fiche client et pilote', 'Chercher une personne'],
  ['Validations demandées', 'À valider'], ['Analytics', 'Statistiques'],
  ['Carte de flotte', 'Carte de la flotte'], ['Finances', 'Résultats'],
];

/* découpe une chaîne HTML en fragment (jamais le DOM vivant : le rendu passe par morphdom) */
function gzgTpl(h) { const t = document.createElement('template'); t.innerHTML = h; return t; }

/* applique une fonction à chaque texte du fragment */
function gzgEachText(c, fn) {
  const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); const L = [];
  while (w.nextNode()) L.push(w.currentNode);
  L.forEach(n => { const v = fn(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; });
}

/* barre d'onglets de la rubrique (même rendu que gozen-plus.js) pour les pages chargées trop tard pour être enveloppées */
function gzgTabBar(id) {
  const s = secOf(id); if (!s) return ''; const tabs = secTabs(s); if (tabs.length < 2) return ''; const n = secCounts();
  return `<nav class="cx-tabs gzp-navtabs gzp-sectabs" aria-label="${s[0]}">${tabs.map(([i, l]) => `<button data-a="k_page" data-p="${i}" aria-current="${i === id ? 'page' : 'false'}">${l}${n[i] ? `<span class="cnt num">${n[i]}</span>` : ''}</button>`).join('')}</nav>`;
}

/* retire une carte de chiffre par son libellé, puis recompte la rangée */
function gzgDropKpi(c, re) {
  c.querySelectorAll('.cx-kpi').forEach(k => { if (re.test((k.querySelector('.cx-kpi-l') || {}).textContent || '')) k.remove(); });
  c.querySelectorAll('.cx-kpis').forEach(r => r.style.setProperty('--n', r.children.length));
}
const gzgKpi = (c, re) => [...c.querySelectorAll('.cx-kpi')].find(k => re.test((k.querySelector('.cx-kpi-l') || {}).textContent || ''));
const gzgSetText = (el, t) => { if (el) el.textContent = t; };

/* retire un bouton du bandeau « Actions principales » ou de l'en-tête */
const gzgDropBtn = (c, sel) => c.querySelectorAll(sel).forEach(b => b.remove());

/* remplace une phrase du bandeau « Actions principales » */
function gzgBanner(c, re, by) { const s = c.querySelector('.adm-act-s'); if (s) s.textContent = s.textContent.replace(re, by).trim(); }

/* ---------- réglages communs à toutes les pages ---------- */
function gzgCommon(c, id) {
  /* 1. barre d'onglets absente (pages Bouclier et Fêtes) */
  if (!c.querySelector('.gzp-sectabs')) { const bar = gzgTpl(gzgTabBar(id)).content; if (bar.firstChild) c.prepend(bar); }
  /* 2. titre = nom de l'onglet */
  const s = secOf(id); const tab = s && s[2].find(x => x[0] === id);
  const h1 = c.querySelector('h1'); if (h1 && tab) h1.textContent = tab[1];
  /* 3. une seule note « Maquette · données simulées » : celle de l'en-tête (ou la première de la page) */
  const head = c.querySelector('header.cx-head .cx-demo');
  c.querySelectorAll('.cx-demo').forEach(d => { if (d !== head && (head || d !== c.querySelector('.cx-demo'))) d.remove(); });
  if (head) {
    const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); const L = [];
    while (w.nextNode()) if (/Maquette\s*·\s*données simulées/.test(w.currentNode.nodeValue) && !w.currentNode.parentElement.closest('.cx-demo')) L.push(w.currentNode);
    L.forEach(n => {
      let v = n.nodeValue.replace(/(?:\s*[·.:]\s*)?Maquette\s*·\s*données simulées\s*[.:]?/g, '').replace(/\s+$/, '');
      if (v && !/[.!?…:]$/.test(v)) v += '.';
      n.nodeValue = v;
    });
  }
  /* 4. mots simples + noms d'onglets sur les boutons */
  gzgEachText(c, v => GZG_WORDS.reduce((t, [re, by]) => t.replace(re, by), v));
  c.querySelectorAll('button.btn').forEach(b => {
    const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) {
      const t = n.nodeValue.trim(); const m = GZG_LABELS.find(([k]) => t === k || t.startsWith(k + ' ('));
      if (m) n.nodeValue = n.nodeValue.replace(m[0], m[1]);
    }
  });
  /* 5. les boutons qui mènent à un autre onglet de la rubrique ne sont pas répétés dans l'en-tête de page */
  if (s) { const ids = new Set(s[2].map(x => x[0])); c.querySelectorAll('.cx-head-r [data-a="k_page"]').forEach(b => { if (ids.has(b.dataset.p)) b.remove(); }); }
}

/* ---------- Accueil ---------- */

/* À valider : le bandeau dit déjà « un refus doit être motivé » */
function gzgApprovals(c) {
  const p = c.querySelector('header.cx-head p'); if (p) p.textContent = p.textContent.replace(/\s*Un refus doit être expliqué\.?/, '').trim();
  gzgBanner(c, /^\d+ demandes? à décider\.\s*/, 'Décidez chaque demande. ');
  gzgSetText(gzgKpi(c, /^Plafond agent$/)?.querySelector('.cx-kpi-l'), 'Plafond des agents');
}

/* Statistiques : un seul bouton d'export, un seul bouton « période », des chiffres sans icônes dépareillées */
function gzgAnalytics(c) {
  gzgDropBtn(c, '.cx-head-r [data-a="k_exportReport"]');
  gzgDropBtn(c, '.adm-act-b [data-a="k_perOpen"]');
  c.querySelectorAll('.cx-kpi').forEach(k => { k.classList.remove('has-ic'); k.querySelector('.cx-kpi-ic')?.remove(); });
  const L = { 'Taux de conversion': 'Visiteurs qui commandent', 'Taux d’annulation': 'Commandes annulées', 'Clients fidélisés (3+ commandes)': 'Clients fidèles (3 commandes ou plus)' };
  c.querySelectorAll('.cx-kpi-l').forEach(l => { const t = l.textContent.trim(); if (L[t]) l.textContent = L[t]; });
}

/* ---------- Opérations ---------- */

/* Carte de la flotte : la note « simulé » est en bas, pas dans le titre */
function gzgFleet(c) {
  gzgEachText(c, v => v.replace('GPS simulé · actualisé en continu', 'Actualisé en continu'));
}

/* Courses : on dit « courses » partout, comme dans l'onglet */
function gzgMissions(c) {
  c.querySelectorAll('header.cx-head p, h2').forEach(e => { e.textContent = e.textContent.replace(/\bmissions\b/g, 'courses').replace(/\bmission\b/g, 'course'); });
}

/* ---------- Personnes ---------- */

/* Clients et pilotes : le sous-titre ne répète plus le titre ; « Clients 7 » est déjà dans l'onglet du tableau */
function gzgUsers(c) {
  const p = c.querySelector('header.cx-head p'); if (p) p.textContent = 'Historique et actions de modération.';
  const k = gzgKpi(c, /^Clients$/);
  if (k) {
    const f = k.querySelector('.cx-kpi-f'); const v = k.querySelector('.cx-kpi-v'); const m = f && f.textContent.match(/(\d+)\s*actifs/);
    if (m && v) {
      const tot = v.textContent.trim(); v.textContent = m[1]; k.querySelector('.cx-kpi-l').textContent = 'Clients actifs';
      let t = f; while (t.firstElementChild) t = t.firstElementChild; t.textContent = `sur ${tot} inscrits`; /* garde le style du texte d'origine */
    }
  }
}

/* Chercher une personne : le sous-titre répétait le bandeau et « Comment ça marche » */
function gzgFiche(c) {
  c.querySelector('header.cx-head p')?.remove();
}

/* Agences : « Créer une agence » et « Postes de travail » sont déjà dans l'en-tête */
function gzgAgencies(c) {
  gzgDropBtn(c, '.cx-head-r [data-a="k_newAgency"]');
  gzgDropBtn(c, '.adm-act-b [data-a="k_agTab"]');
}

/* ---------- Argent ---------- */

/* Tarifs : enregistrer et annuler existent déjà dans la barre du bas (avec le motif) */
function gzgPricing(c) {
  gzgDropBtn(c, '.adm-act-b [data-a="k_savePricing"]');
  gzgDropBtn(c, '.adm-act-b [data-a="k_prReset"]');
  gzgEachText(c, v => v.replace(/,? comme chez Heetch/, ''));
  c.querySelectorAll('.cx-savebar b').forEach(b => { if (/Changement appliqué/.test(b.textContent)) b.textContent = 'Appliqué à toute la plateforme'; });
}

/* Publicités : les règles sont dites une seule fois, sous le tableau */
function gzgAds(c) {
  const p = c.querySelector('header.cx-head p'); if (p) p.textContent = 'Annonceurs locaux, validés un par un.';
  const n = c.querySelector('p.cx-note');
  if (n) n.textContent = n.textContent.replace(/^Règles\s*:\s*/, 'Règles : une seule annonce à la fois, bouton fermer toujours visible, aucun lien vers l’extérieur ; ').replace(/\s*·\s*$/, '');
}

/* ---------- Problèmes ---------- */

/* Litiges : « À traiter » et « Escaladés » sont déjà dans les filtres du tableau */
function gzgDisputes(c) {
  gzgDropKpi(c, /^(À traiter|Escaladés)$/);
  gzgBanner(c, /^\d+ litiges? ouverts?\.\s*/, '');
}

/* Réclamations : « Résolues » est déjà dans les filtres ; les boutons du tableau tiennent sur une ligne */
function gzgTickets(c) {
  gzgDropKpi(c, /^Résolues$/);
  gzgBanner(c, /^\d+ réclamations? sans agent\.\s*/, '');
  c.querySelectorAll('.tbl-wrap').forEach(t => t.classList.add('gzg-nowrap'));
}

/* Problèmes des agents : le rôle était écrit trois fois, les validations sont dans « À valider » */
function gzgAgents(c) {
  gzgDropKpi(c, /^Validations en attente$/);
  c.querySelectorAll('.kt-chips .chip.off').forEach(x => x.remove());
  c.querySelectorAll('.kt-agent-f button[data-op="profile"]').forEach(b => { b.textContent = 'Appliquer'; });
}

/* Que faire si… : les cas ne sont pas une suite, donc plus de numéros (voir le CSS) */
function gzgGuide() {}

/* ---------- Réglages ---------- */

/* Robot : une seule mention « simulé » (en-tête) */
function gzgAuto() {}

/* Équipe : boutons au nom clair (agence / droits) */
function gzgStaff(c) {
  const p = c.querySelector('header.cx-head p'); if (p) p.textContent = 'Six postes répartis entre les agences.';
  c.querySelectorAll('button[data-a="k_staffAgency"]').forEach(b => { b.textContent = 'Réaffecter'; });
  c.querySelectorAll('button[data-a="k_staffProfile"]').forEach(b => { b.textContent = 'Appliquer'; });
  c.querySelectorAll('.cx-ph h2').forEach(h => { if (h.textContent.trim() === 'Équipe opérationnelle') h.textContent = 'Les agents'; });
}

/* Droits : « Selon le poste et le niveau » était répété 13 fois, on le dit une fois */
function gzgRights(c) {
  let n = 0;
  c.querySelectorAll('.rl-row .grow > span').forEach(s => { if (s.textContent.trim() === 'Selon le poste et le niveau') { s.remove(); n++; } });
  const rows = c.querySelector('.rl-rows');
  if (n && rows) rows.insertAdjacentHTML('beforebegin', '<p class="gzg-hint">Les droits proposés dépendent du poste et du niveau de la personne.</p>');
  c.querySelectorAll('.rl-grid .cx-ph h2').forEach(h => { if (h.textContent.trim() === 'Droits') h.textContent = 'Droits accordés'; });
}

/* Rôles : le sous-titre répétait la personne connectée (déjà en haut) ; règles sans numéros */
function gzgRoles(c) {
  const p = c.querySelector('header.cx-head p'); if (p) p.textContent = 'Qui gère quoi, et les règles qui protègent la plateforme.';
  c.querySelectorAll('.rl-no').forEach(x => x.remove());
}

/* Sécurité : le journal complet est dans l'onglet « Journal » */
function gzgSecurity(c) {
  c.querySelectorAll('section.cx-panel').forEach(s => { if (/^Journal d’audit/.test((s.querySelector('.cx-ph h2') || {}).textContent || '')) s.remove(); });
  const p = c.querySelector('header.cx-head p'); if (p) p.textContent = 'Alertes, sessions ouvertes, échecs de connexion et règles de sécurité.';
}

/* Journal : l'export prend la place du bouton « accès refusés » (déjà dans les filtres) */
function gzgAudit(c) {
  const exp = c.querySelector('.cx-head-r [data-a="k_auCsv"]'); const ban = c.querySelector('.adm-act-b [data-a="k_auF"]');
  if (exp && ban) { exp.className = 'btn primary sm'; ban.replaceWith(exp); }
  const seg = c.querySelectorAll('.kt-filters .seg')[1]; const first = seg && seg.querySelector('button');
  if (first && first.textContent.trim() === 'Tout') first.textContent = 'Toute la période';
}

function gzgShield() {}
function gzgFest() {}
function gzgLoad() {}
function gzgBoard() {}

/* ---------- branchement ---------- */
const GZG_PAGES = {
  d_approvals: gzgApprovals, d_analytics: gzgAnalytics, d_fleet: gzgFleet, d_missions: gzgMissions, d_board: gzgBoard,
  d_users: gzgUsers, d_fiche: gzgFiche, d_agencies: gzgAgencies, d_pricing: gzgPricing, d_ads: gzgAds,
  d_disputes: gzgDisputes, d_tickets: gzgTickets, d_agents: gzgAgents, d_guide: gzgGuide,
  d_auto: gzgAuto, d_staff: gzgStaff, d_rights: gzgRights, d_roles: gzgRoles, d_security: gzgSecurity,
  d_audit: gzgAudit, d_shield: gzgShield, d_fest: gzgFest, d_load: gzgLoad,
};
/* enveloppe une page : rendu d'origine, puis réglages communs, puis réglages de la page */
function gzgWrap(id, base) {
  const f = function () {
    const h = base.apply(this, arguments); if (typeof h !== 'string' || !h) return h;
    try { const t = gzgTpl(h); gzgCommon(t.content, id); GZG_PAGES[id](t.content, id); return t.innerHTML; } catch (e) { return h; }
  };
  f.gzpSec = true; return f;
}
for (const id of Object.keys(GZG_PAGES)) {
  if (typeof PAGES[id] === 'function') { PAGES[id] = gzgWrap(id, PAGES[id]); continue; }
  /* page définie plus tard (ex. shield.js, chargé après ce fichier) : on l'enveloppe dès qu'elle arrive */
  let cur;
  Object.defineProperty(PAGES, id, { configurable: true, enumerable: true, get: () => cur, set: v => { cur = typeof v === 'function' ? gzgWrap(id, v) : v; } });
}
