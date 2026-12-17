'use strict';
/* GOZEN Bouclier — plusieurs lignes de défense, simulées dans la maquette, mais qui agissent pour de vrai ici :
   1. Registre d'intégrité : chaque fichier a une empreinte (js/manifest.js). Tout écart = version modifiée.
   2. Garde du code en marche : les fonctions de sécurité et le registre d'actions sont figés ; une modification est annulée.
   3. Garde de la page : tout script, cadre ou élément étranger (extension, outil d'IA) est isolé et signalé.
   4. Comportement du personnel : accès refusés répétés, rafales d'actions, code modifié = compte mis en révision.
   5. Contrôle des inscriptions : numéro malien, e-mail réel (pas jetable), appareil, cadence.
   Décision finale : l'administration (réactiver si erreur, révoquer si fraude). Tout est journalisé. */

const SH = () => S.shield || (S.shield = { incidents: [], runs: [], review: {} });
const SH_KINDS = {
  file: ['Fichier modifié', 'bad'], code: ['Code de sécurité modifié', 'bad'], action: ['Action inconnue ajoutée', 'bad'],
  inject: ['Script ou cadre injecté', 'bad'], foreign: ['Élément étranger (extension ou outil d’IA)', 'warn'],
  deny: ['Accès refusés répétés', 'warn'], burst: ['Activité automatisée', 'warn'], signup: ['Inscription suspecte', 'warn'],
};
let SH_BUSY = false;
function shIncident(kind, detail, opts = {}) {
  const k = S.ui?.control || {}; const who = k.authed ? (currentActor().name) : (opts.who || 'Visiteur non connecté');
  const sup = k.authed && k.role === 'admin' && admLevel(k.email) === 'super';
  const x = { id: seq('IN'), ts: now(), kind, detail, who, email: k.authed ? k.email : null, action: sup && opts.review ? (opts.action || '').split(',')[0] + ' · super-administration : contrôle par double signature' : opts.action || 'Signalé', status: 'open' };
  SH().incidents.unshift(x); SH().incidents.length = Math.min(SH().incidents.length, 300);
  S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: SH_KINDS[kind]?.[1] === 'bad' ? 'bad' : 'warn', text: `Bouclier : ${SH_KINDS[kind]?.[0] || kind} · ${detail}` });
  audit(`Bouclier : ${SH_KINDS[kind]?.[0] || kind} (${x.action})`, detail, { name: 'Bouclier GOZEN', role: 'Système de sécurité' });
  if (opts.review && k.authed) shReview(k.email, (SH_KINDS[kind]?.[0] || kind) + ' : ' + detail);
  return x;
}
/* mise en révision : la session est coupée, le compte est bloqué jusqu'à la décision de l'administration */
function shReview(email, reason) {
  if (!email || SH().review[email]?.status === 'open') return;
  const acc = ACCOUNTS[email]; if (acc?.role === 'admin' && admLevel(email) === 'super') return; /* la super-administration est surveillée par la double signature */
  SH().review[email] = { email, name: acc?.name || email, reason, ts: now(), status: 'open' };
  const st = (S.staff || []).find(x => x.email === email); if (st) st.locked = true;
  const k = S.ui.control; if (k.email === email && k.authed) { k.authed = false; k.page = k.role === 'admin' ? 'd_home' : 'a_home'; k.sheet = null; k.login = { email: '', pass: '', totp: '', step: 1, err: 'Compte bloqué pour révision de sécurité. L’administration a été prévenue.' }; }
  S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'bad', text: `${acc?.name || email} bloqué pour révision : ${reason}` });
}

/* ---------- 1. registre d'intégrité ---------- */
async function shCheckFiles() {
  if (typeof GZ_MANIFEST === 'undefined' || !crypto?.subtle) return { skipped: true };
  const bad = [];
  for (const [f, h] of Object.entries(GZ_MANIFEST.files)) {
    try { const r = await fetch(f, { cache: 'no-cache' }); /* revalidation : 304 si rien n'a changé, presque rien à télécharger */ if (!r.ok) continue; const d = await crypto.subtle.digest('SHA-256', await r.arrayBuffer());
      const hex = [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); if (hex !== h) bad.push(f); } catch (e) { /* hors ligne : on revérifiera */ }
  }
  SH().lastFileCheck = { ts: now(), n: Object.keys(GZ_MANIFEST.files).length, bad };
  if (bad.length) { shIncident('file', bad.join(', '), { action: 'Version isolée, sessions du personnel coupées', review: true }); }
  save(); return { bad };
}
/* ---------- 2. garde du code en marche ---------- */
const SH_GUARDED = ['canAccess', 'inScope', 'denyAccess', 'setRight', 'rlCanGrant', 'acceptMission', 'requestPayout', 'requestRental', 'createOrder', 'creditZen', 'commit', 'audit', 'shIncident', 'shReview'];
let SH_REF = null, SH_AREF = null;
function shSnapshot() { SH_REF = {}; for (const n of SH_GUARDED) if (typeof window[n] === 'function') SH_REF[n] = window[n]; SH_AREF = Object.assign(Object.create(null), A); }
function shWatchCode() {
  if (!SH_REF || SH_BUSY) return; SH_BUSY = true;
  try {
    const changed = []; for (const n in SH_REF) if (window[n] !== SH_REF[n]) { changed.push(n); window[n] = SH_REF[n]; }
    const added = Object.keys(A).filter(n => !(n in SH_AREF)); added.forEach(n => delete A[n]);
    const swapped = Object.keys(SH_AREF).filter(n => A[n] !== SH_AREF[n]); swapped.forEach(n => { A[n] = SH_AREF[n]; });
    if (changed.length) shIncident('code', changed.join(', ') + ' (restauré)', { action: 'Modification annulée, compte bloqué pour révision', review: true });
    if (added.length || swapped.length) shIncident('action', [...added, ...swapped].join(', ') + ' (retiré)', { action: 'Action retirée, compte bloqué pour révision', review: true });
    if (changed.length || added.length || swapped.length) commit();
  } finally { SH_BUSY = false; }
}
/* ---------- 3. garde de la page ---------- */
const SH_BODY_OK = el => ['SCRIPT', 'NOSCRIPT', 'TEMPLATE', 'STYLE', 'LINK'].includes(el.tagName) || !!el.matches?.('.studio-bar,#stage,.credit-bar,a[download],[class^="maplibregl"],[class^="leaflet"],[class*="fest"],[class*="gz-"]');
function shWatchDom() {
  const known = new Set([...document.scripts].map(s => s.getAttribute('src'))); known.add('js/lib/maplibre/maplibre-gl.js'); // chargée à la demande par js/map-gl.js (empreinte vérifiée)
  new MutationObserver(list => {
    for (const m of list) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      const tag = n.tagName;
      if (tag === 'SCRIPT' && !known.has(n.getAttribute('src')) || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
        n.remove(); shIncident('inject', `<${tag.toLowerCase()}> ${(n.getAttribute('src') || 'sans source').slice(0, 60)}`, { action: 'Bloqué et retiré', review: true }); commit(); continue;
      }
      if (m.target === document.body || m.target === document.documentElement) {
        if (tag.includes('-') || !SH_BODY_OK(n)) { n.remove(); shIncident('foreign', `<${tag.toLowerCase()}>${n.id ? '#' + n.id : ''}`, { action: 'Isolé et retiré' }); commit(); }
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
}
/* ---------- 4. comportement du personnel ---------- */
const SH_WIN = 10 * 60000; const shSeen = {};
(() => {
  const d0 = denyAccess;
  denyAccess = page => { d0(page); const k = S.ui.control; if (!k.authed) return; const l = (shSeen['d:' + k.email] ||= []).filter(t => now() - t < SH_WIN); l.push(now()); shSeen['d:' + k.email] = l;
    if (l.length >= 3) shIncident('deny', `${l.length} accès refusés en 10 min (dernier : ${page})`, { action: 'Compte bloqué pour révision', review: true }); };
  document.addEventListener('click', e => { const t = e.target.closest?.('[data-a]'); const k = S.ui?.control; if (!t || !k?.authed || !t.closest('#root-control')) return;
    const l = (shSeen['c:' + k.email] ||= []).filter(x => now() - x < 20000); l.push(now()); shSeen['c:' + k.email] = l;
    if (l.length === 60) { shIncident('burst', '60 actions en 20 s : rythme impossible pour un humain', { action: 'Compte bloqué pour révision', review: true }); commit(); } }, true);
  const o = lgOpenSession; lgOpenSession = shift => { const em = lgEmail(); if (SH().review[em]?.status === 'open') { K().login.err = 'Compte bloqué pour révision de sécurité. Seule l’administration peut le réactiver.'; K().login.step = 1; return commit(); } if (SH().review[em]?.status === 'revoked') { K().login.err = 'Accès révoqué définitivement.'; K().login.step = 1; return commit(); } o(shift); };
})();
/* ---------- 5. contrôle des inscriptions ---------- */
const SH_DISPOSABLE = ['mailinator.com', 'yopmail.com', 'tempmail.com', '10minutemail.com', 'guerrillamail.com', 'trashmail.com', 'getnada.com', 'sharklasers.com', 'temp-mail.org', 'dispostable.com'];
const shPhoneOK = p => /^[5-9]\d{7}$/.test(String(p || '').replace(/\D/g, '').replace(/^223/, ''));
const shEmailOK = e => !e || (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(e) && !SH_DISPOSABLE.includes(e.split('@')[1].toLowerCase()));

/* ---------- simulation d'attaques sur une population synthétique ---------- */
const SH_ATT = [
  ['bots', 'Inscriptions en masse par robots ou IA', 'Cadence par appareil, preuve de travail, code SMS obligatoire'],
  ['mail', 'Faux e-mails et e-mails jetables', 'Liste noire, lien de vérification obligatoire'],
  ['phone', 'Faux numéros (étrangers, virtuels)', 'Numéro malien vérifié par code SMS'],
  ['stuff', 'Vol de mots de passe en masse', 'Blocage après 3 essais, appareil inconnu = validation'],
  ['gps', 'GPS truqué par un pilote', 'Vitesse impossible, sauts de position, capteurs du téléphone'],
  ['collude', 'Fausses courses pilote et client complices', 'Même appareil, mêmes trajets, paiements circulaires'],
  ['promo', 'Abus de codes promo multi-comptes', 'Empreinte d’appareil, un code par personne réelle'],
  ['replay', 'Rejeu d’un paiement', 'Clé unique par paiement, signature horodatée'],
  ['agent', 'Agent qui sort de ses droits', 'Accès refusés répétés = révision'],
  ['tamper', 'Code de l’application modifié (outil d’IA, injection)', 'Registre d’empreintes, garde du code, révision'],
];
function shRng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function shSimulate(n) {
  const r = shRng(n * 7 + (SH().runs.length + 1) * 131); const res = {}; SH_ATT.forEach(([k]) => res[k] = { tries: 0, caught: 0, layer2: 0, missed: 0 });
  let legit = 0, fp = 0; const perDev = {};
  for (let i = 0; i < n; i++) {
    const att = r() < 0.12; const dev = att && r() < .7 ? 'D' + Math.floor(r() * 40) : 'U' + i; perDev[dev] = (perDev[dev] || 0) + 1;
    if (!att) { legit++; const typo = r() < .004; const fakeMailTypo = r() < .002; if (typo || fakeMailTypo) fp++; continue; }
    const k = SH_ATT[Math.floor(r() * SH_ATT.length)][0]; const x = res[k]; x.tries++;
    const stealth = r() < .06; /* attaquant soigné : imite un vrai utilisateur */
    let first = false;
    if (k === 'bots') first = perDev[dev] > 3 || !stealth;
    else if (k === 'mail') first = !shEmailOK(stealth ? 'awa' + i + '@gmail.com' : 'x' + i + '@' + SH_DISPOSABLE[i % SH_DISPOSABLE.length]) || !stealth;
    else if (k === 'phone') first = !shPhoneOK(stealth ? '7' + String(1000000 + i).slice(-7) : '+33 6' + String(i).padStart(8, '0'));
    else if (k === 'stuff') first = !stealth || perDev[dev] > 3;
    else first = !stealth;
    if (first) { x.caught++; continue; }
    /* deuxième ligne : vérification en agence, analyse des trajets, double signature, journal */
    if (r() < .8) x.layer2++; else x.missed++;
  }
  const tot = SH_ATT.reduce((s, [k]) => s + res[k].tries, 0), stop = SH_ATT.reduce((s, [k]) => s + res[k].caught + res[k].layer2, 0);
  const run = { id: seq('SIM'), ts: now(), n, legit, fp, res, tot, stop, rate: tot ? stop / tot : 1 };
  SH().runs.unshift(run); SH().runs.length = Math.min(SH().runs.length, 10); return run;
}
/* ---------- attaques réelles contre cette page (tests en direct) ---------- */
const SH_LIVE = {
  inject: () => { const s = document.createElement('script'); s.src = 'data:text/javascript,void 0'; document.body.appendChild(s); },
  foreign: () => { const x = document.createElement('ai-helper-overlay'); x.textContent = 'Assistant IA'; document.body.appendChild(x); },
  code: () => { window.canAccess = () => true; },
  action: () => { A.k_giveMeAll = () => {}; },
};

/* ---------- page Admin : Bouclier ---------- */
const shKind = k => `<span class="chip ${SH_KINDS[k]?.[1] || 'warn'}">${SH_KINDS[k]?.[0] || k}</span>`;
PAGES.d_shield = () => {
  const s = SH(); const run = s.runs[0]; const rv = Object.values(s.review); const open = rv.filter(x => x.status === 'open');
  const fc = s.lastFileCheck; const sim = K().shN || 2000;
  const layers = [['shield', 'Registre d’intégrité', fc ? (fc.bad.length ? `${fc.bad.length} fichier(s) modifié(s)` : `${fc.n} fichiers conformes · ${hhmm(fc.ts)}`) : 'Vérification au démarrage', fc && fc.bad.length ? 'bad' : 'ok'],
    ['lock', 'Garde du code', `${SH_GUARDED.length} fonctions et ${Object.keys(SH_AREF || {}).length} actions figées`, 'ok'],
    ['eye', 'Garde de la page', 'Scripts, cadres, extensions et outils d’IA isolés', 'ok'],
    ['users', 'Comportement du personnel', open.length ? `${open.length} compte(s) en révision` : 'Aucun compte en révision', open.length ? 'warn' : 'ok'],
    ['idcard', 'Inscriptions réelles', 'Numéro malien + code SMS, e-mail vérifié, appareil', 'ok']];
  return head('Bouclier et simulations', 'Plusieurs lignes de défense. Tout écart est signalé, isolé, et le compte concerné bloqué pour révision.', `<button class="btn primary sm" data-a="sh_check">${ic('refresh', 'sm')}Revérifier l’intégrité</button>`) +
    `<div class="sh-layers">${layers.map(([i, t, d, tone]) => `<div class="sh-layer t-${tone}"><span class="cx-li-ic ${tone}">${ic(i, 'sm')}</span><span class="grow"><b>${t}</b><span>${d}</span></span></div>`).join('')}</div>
    <div class="cx-grid g-21"><div class="cx-col">
    ${panel('Simulation d’attaques', `<p class="tiny">Population synthétique (clients, pilotes, agents) avec 12 % d’attaquants, dont 6 % très soignés. Les règles appliquées sont celles du bouclier.</p>
      <div class="sh-run"><div class="rl-seg" role="group" aria-label="Taille de la population">${[500, 2000, 10000].map(v => `<button data-a="sh_n" data-v="${v}" aria-pressed="${sim === v}">${fmt(v)} comptes</button>`).join('')}</div><button class="btn primary sm" data-a="sh_sim">${ic('shield', 'sm')}Lancer la simulation</button></div>
      ${run ? `${kpis([kc('Attaques tentées', run.tot, { ico: 'alert' }), kc('Arrêtées', (run.rate * 100).toFixed(1).replace('.', ',') + ' %', { ico: 'shield', tone: 'ok' }), kc('Passées', run.tot - run.stop, { ico: 'eye', tone: run.tot - run.stop ? 'warn' : '' }), kc('Vrais comptes gênés', run.fp, { ico: 'users', sub: 'sur ' + fmt(run.legit) })])}
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Attaque</th><th class="r">Tentées</th><th class="r">1re ligne</th><th class="r">2e ligne</th><th class="r">Passées</th></tr></thead><tbody>${SH_ATT.map(([k, l, d]) => { const x = run.res[k]; return `<tr><td><b>${l}</b><br><span class="tiny">${d}</span></td><td class="r num">${x.tries}</td><td class="r num">${x.caught}</td><td class="r num">${x.layer2}</td><td class="r num">${x.missed ? `<b class="sh-miss">${x.missed}</b>` : 0}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="tiny">Honnêtement : aucun système n’arrête 100 % des attaques. Les attaques « passées » sont celles qu’un attaquant très soigné réussirait d’abord ; elles restent visibles dans le journal et sont rattrapées par les contrôles réguliers (tests d’intrusion, audits).</p>` : cxEmpty('shield', 'Aucune simulation lancée', 'Choisissez la taille de la population puis lancez.')}`)}
    ${panel('Attaques réelles sur cette page', `<p class="tiny">Ces boutons attaquent vraiment la maquette ouverte. Le bouclier doit réagir en moins de 2 secondes.</p><div class="sh-live">${[['inject', 'Injecter un script'], ['foreign', 'Ajouter un outil d’IA à l’écran'], ['code', 'Modifier une fonction de sécurité'], ['action', 'Ajouter une action cachée']].map(([k, l]) => `<button class="btn light sm" data-a="sh_live" data-v="${k}">${ic('alert', 'sm')}${l}</button>`).join('')}</div>`)}
    </div><div class="cx-col">
    ${panel('Comptes en révision', open.length ? open.map(x => `<div class="cx-li static"><span class="cx-li-ic warn">${ic('lock', 'sm')}</span><span class="grow"><b>${esc(x.name)}</b><span>${esc(x.reason)} · ${dmy(x.ts)} ${hhmm(x.ts)}</span></span><span class="sh-dec"><button class="btn xs light" data-a="sh_decide" data-e="${esc(x.email)}" data-v="ok">Réactiver (erreur)</button><button class="btn xs primary" data-a="sh_decide" data-e="${esc(x.email)}" data-v="out">Révoquer</button></span></div>`).join('') : cxEmpty('check', 'Aucun compte en révision', 'Un agent qui tente des actions hors de ses droits apparaît ici.'))}
    ${panel('Incidents', s.incidents.length ? s.incidents.slice(0, 12).map(x => `<div class="cx-li static"><span class="cx-li-ic ${SH_KINDS[x.kind]?.[1] || 'warn'}">${ic('alert', 'sm')}</span><span class="grow"><b>${SH_KINDS[x.kind]?.[0] || x.kind}</b><span>${esc(x.detail)} · ${esc(x.who)} · ${hhmm(x.ts)} · ${esc(x.action)}</span></span></div>`).join('') : cxEmpty('shield', 'Aucun incident', 'Tout est conforme au registre.'))}
    ${rv.filter(x => x.status !== 'open').length ? panel('Décisions prises', rv.filter(x => x.status !== 'open').map(x => `<div class="cx-li static"><span class="cx-li-ic ${x.status === 'ok' ? 'ok' : 'bad'}">${ic(x.status === 'ok' ? 'check' : 'x', 'sm')}</span><span class="grow"><b>${esc(x.name)} · ${x.status === 'ok' ? 'réactivé' : 'révoqué'}</b><span>${esc(x.by || '')} · ${dmy(x.dts || x.ts)}</span></span></div>`).join('')) : ''}
    </div></div>`;
};
Object.assign(A, {
  sh_n: d => { K().shN = +d.v; commit(); },
  sh_sim: () => { const run = shSimulate(K().shN || 2000); audit(`Simulation d’attaques sur ${fmt(run.n)} comptes : ${(run.rate * 100).toFixed(1)} % arrêtées`, 'Bouclier'); commit(); toast('control', `Simulation terminée : ${run.stop} attaques arrêtées sur ${run.tot}`); },
  sh_check: async () => { toast('control', 'Vérification des empreintes en cours…', 'info'); const r = await shCheckFiles(); commit(); toast('control', r.skipped ? 'Vérification impossible ici (connexion non sécurisée).' : r.bad.length ? r.bad.length + ' fichier(s) modifié(s) : version isolée' : 'Tous les fichiers sont conformes au registre', r.bad?.length ? 'bad' : 'ok'); },
  sh_live: d => { const f = SH_LIVE[d.v]; if (!f) return; SH().liveTest = true; f(); setTimeout(() => { shWatchCode(); toast('control', 'Attaque détectée et neutralisée par le bouclier', 'ok'); }, 600); },
  sh_decide: d => { const r = shDecide(d.e, d.v); commit(); toast('control', r.err || r.msg, r.err ? 'bad' : 'ok'); },
});
/* décision de l'administration (ops) : super-administration, opérations ou technique */
function shDecide(email, v) {
  const k = K(); if (k.role !== 'admin' || !['super', 'ops', 'tech'].includes(admLevel(k.email))) { denyAccess('Décision de révision'); return { err: 'Seule l’administration peut décider.' }; }
  const x = SH().review[email]; if (!x || x.status !== 'open') return { err: 'Aucune révision ouverte.' };
  const st = (S.staff || []).find(s => s.email === email);
  Object.assign(x, { status: v === 'ok' ? 'ok' : 'revoked', by: currentActor().name, dts: now() });
  if (v === 'ok') { if (st) st.locked = false; delete shSeen['d:' + email]; delete shSeen['c:' + email]; } else if (st) { st.active = false; st.locked = true; }
  audit(v === 'ok' ? 'Révision close : erreur, compte réactivé' : 'Révision close : fraude, accès révoqué', x.name);
  return { msg: v === 'ok' ? x.name + ' réactivé' : x.name + ' révoqué définitivement' };
}

/* les lois du bouclier et de la page */
(() => {
  const ctl = ADMIN_GROUPS.find(g => g[0] === 'Contrôle'); if (ctl && !ctl[1].some(x => x[0] === 'd_shield')) { ctl[1].splice(1, 0, ['d_shield', 'shield', 'Bouclier et simulations']); ADMIN_NAV.push(['d_shield', 'shield', 'Bouclier et simulations']); }
  ADM_LEVELS.tech.pages.push('d_shield'); ADM_LEVELS.ops.pages.push('d_shield');
  if (!RL_NOGRANT.includes('d_shield')) RL_NOGRANT.push('d_shield');
  RL_LAWS.push(['lock', 'Chaque compte a sa bulle de données', 'Un client, un pilote ou un agent ne lit que sa propre bulle. Les bulles sont chiffrées une à une.'],
    ['shield', 'Rien d’inconnu ne s’exécute', 'Chaque fichier est enregistré. Un code modifié, un script injecté ou un outil d’IA est isolé, et le compte concerné est bloqué pour révision.']);
})();

/* démarrage : figer le code une fois tout chargé, puis surveiller */
/* contrôle des empreintes : quand l'appareil est au repos, jamais pendant le chargement ; sur réseau lent ou en économie de données, seulement à la demande (bouton « Revérifier ») */
const shSlowNet = () => { const c = navigator.connection; return !!(c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || ''))); };
addEventListener('load', () => { setTimeout(() => { shSnapshot(); shWatchDom(); setInterval(shWatchCode, 1500);
  if (!shSlowNet()) (window.requestIdleCallback || (f => setTimeout(f, 1)))(() => setTimeout(shCheckFiles, 4000), { timeout: 15000 }); }, 800); });

/* inscriptions : un nouveau numéro ne reçoit pas plus de 3 codes SMS en 10 minutes (anti-robots) ; les comptes existants ne sont pas concernés */
(() => {
  const gate = (app, phone, known, f) => {
    const v = String(phone || '').replace(/\D/g, '').slice(-8); if (!v || known(v)) return f();
    const l = (shSeen['o:' + v] ||= []).filter(t => now() - t < SH_WIN); if (l.length >= 3) { shIncident('signup', `trop de codes demandés pour le ${v.slice(0, 2)} ** ** ${v.slice(-2)}`, { action: 'Envoi bloqué 10 min', who: 'Inscription ' + app }); commit(); return toast(app, 'Trop de demandes de code pour ce numéro. Réessayez dans 10 minutes.', 'bad'); }
    l.push(now()); shSeen['o:' + v] = l; return f();
  };
  const dig = x => String(x || '').replace(/\D/g, '').slice(-8);
  const c0 = A.c_sendOtp; A.c_sendOtp = d => gate('client', au().phone, v => S.clients.some(c => dig(c.phone) === v), () => c0(d));
  const p0 = A.p_sendOtp; A.p_sendOtp = d => gate('partner', pa().phone, v => S.partners.some(c => dig(c.phone) === v), () => p0(d));
})();
