'use strict';
/* GOZEN · Postes, comptes et hiérarchie. Chargé après gz-posts.js et avant gz-tablet.js.
   - Agent › « Postes et comptes » (a_posts) : le directeur et le chef d'équipe créent et gèrent les postes placés sous eux.
   - Admin › Personnes › « Agents et postes » (d_people) : l'Admin voit et gère tout le monde, dans toutes les agences.
   - « Agir dans cette agence » : l'Admin ouvre la console d'une agence (menu du directeur), toutes ses actions restent à son nom.
   - Identifiant et mot de passe : provisoires à la création, changés une seule fois par la personne, puis par demande au supérieur.
   - Agences : création, modification, fermeture et réouverture par l'Admin.
   Hiérarchie : Admin > Directeur d'agence > Chef d'équipe > membres. Personne ne gère son égal ni son supérieur.
   Le contrôle d'accès passe toujours par canAccess / inScope. Maquette · données simulées : aucun SMS, e-mail ni vrai mot de passe. */

/* ---------- 1. repères ---------- */
const GZS_LVL = { admin: 4, dir: 3, chef: 2, cash: 1, onboard: 1, ops: 1, support: 1 };
const GZS_PROFILE = { dir: 'lead', chef: 'multi', cash: 'cash', onboard: 'onboard', ops: 'ops', support: 'support' };
const GZS_POSTNAME = { dir: 'Direction', chef: 'Chef d’équipe', cash: 'Guichet', onboard: 'Dossiers', ops: 'Terrain', support: 'Support' };
const GZS_POSTFN = { dir: 'accueil', chef: 'accueil', cash: 'caisse', onboard: 'dossiers', ops: 'location', support: 'support' };
const GZS_SLOTS = { matin: ['Matin', '7 h – 14 h', '07:00 – 14:00'], aprem: ['Après-midi', '14 h – 21 h', '14:00 – 21:00'], nuit: ['Nuit', '21 h – 7 h', '21:00 – 07:00'], h24: ['H24', 'relais 24 h sur 24', '00:00 – 24:00'] };
const GZS_WHY = [['org', 'Changement d’organisation'], ['renfort', 'Renfort ponctuel'], ['ask', 'Demande de la personne'], ['form', 'Formation terminée'], ['away', 'Absence ou congé'], ['secu', 'Sécurité du compte'], ['fix', 'Erreur corrigée']];
/* pages jamais attribuées ni retirées à la main : l'accueil, le compte personnel et la gestion de l'équipe */
const GZS_FIXED = ['a_home', 'a_rights', 'a_wallet', 'a_team', 'a_posts', 'a_pwfirst'];
const GZS_DEMO_TEAM = ['m.diarra@gozen.ml', 'd.sanogo@gozen.ml', 'b.konate@gozen.ml', 'n.sissoko@gozen.ml'];
const GZS_TEMP_OK = 'Gozen#2026'; /* mot de passe commun des comptes de démonstration d'origine */

/* le mot de passe provisoire n'est affiché qu'une fois : il vit seulement dans la mémoire de la page,
   jamais dans S (sauvegardé dans le localStorage). C'est la seule donnée hors de S, par sécurité. */
let GZS_ONCE = null;

const gzsT = em => gzrType(em);
const gzsLvl = t => GZS_LVL[t] || 1;
const gzsSt = em => (S.staff || []).find(x => x.email === em);
const gzsById = id => (S.staff || []).find(x => x.id === id);
const gzsAdmOk = () => K().role === 'admin' && typeof admLevel === 'function' && ['super', 'ops'].includes(admLevel(K().email));
const gzsActing = () => { const k = K(); return !!(k.authed && k.role === 'admin' && k.asAgency); };
const gzsWhy = () => (GZS_WHY.find(x => x[0] === G().why) || GZS_WHY[0])[1];
const gzsSlot = s => GZS_SLOTS[s] || GZS_SLOTS.matin;
const gzsOpen = a => !(byId(S.agencies, a) || {}).closed;
function G() {
  const k = K(); if (!k.gzs || typeof k.gzs !== 'object') k.gzs = {};
  const g = k.gzs; g.f ||= { type: 'cash', slot: 'matin' }; g.e ||= {}; g.me ||= {}; g.ag ||= {}; g.rno ||= {}; g.why ||= 'org';
  return g;
}
/* champs de mot de passe : objet non énumérable, donc jamais écrit dans le localStorage */
function gzsSecret() {
  const k = K(); if (!Object.getOwnPropertyDescriptor(k, 'gzsSecret')) Object.defineProperty(k, 'gzsSecret', { value: {}, writable: true, enumerable: false, configurable: true });
  return k.gzsSecret;
}
/* empreinte simulée (en production : Argon2id côté serveur, jamais dans le navigateur) */
function gzsHash(s) { let a = 0x811c9dc5, b = 0x9e3779b9; for (const c of 'gozen:' + String(s)) { a = Math.imul(a ^ c.charCodeAt(0), 16777619); b = Math.imul(b ^ c.charCodeAt(0), 2246822519); } return 'h' + (a >>> 0).toString(16) + (b >>> 0).toString(16); }
function gzsTempPw() {
  const al = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'; const r = new Uint32Array(12);
  for (;;) { crypto.getRandomValues(r); const s = [...r].map(x => al[x % al.length]).join(''); if (/\d/.test(s) && /[a-z]/.test(s) && /[A-Z]/.test(s)) return s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8); }
}
const gzsNorm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const gzsTaken = id => { const v = String(id).toLowerCase(); return !!ACCOUNTS[v] || (S.staff || []).some(x => x.email === v || x.id.toLowerCase() === v || (x.login || '') === v) || (S.gzsGone || []).some(x => x.email === v); };
function gzsMail(name) {
  const w = name.trim().split(/\s+/); const f = gzsNorm(w[0]); const l = gzsNorm(w.slice(1).join('')) || f;
  const base = (f[0] || 'a') + '.' + l; let em = base + '@gozen.ml', n = 2; while (gzsTaken(em)) em = base + n++ + '@gozen.ml'; return em;
}
const gzsNextId = () => 'AGT-' + String(Math.max(0, ...(S.staff || []).concat(S.gzsGone || []).map(x => +String(x.id).replace(/\D/g, '') || 0)) + 1).padStart(2, '0');
const gzsPhone = p => { const d = String(p || '').replace(/\D/g, '').replace(/^223/, ''); return d.length === 8 ? '+223 ' + d.replace(/(\d{2})(?=\d)/g, '$1 ') : null; };
const gzsName = st => esc(st.name);
const gzsTag = t => `<span class="gzr-tag" style="--gzr:${GZR_TYPES[t].c}">${GZR_TYPES[t].n}</span>`;
const gzsState = st => st.locked ? ['Verrouillé', 'bad'] : !st.active ? ['Suspendu', 'off'] : st.mustChange ? ['Accès à activer', 'warn'] : ['Actif', 'ok'];
/* dernière connexion : réelle après une connexion dans la maquette, sinon valeur simulée stable */
const gzsLast = st => st.lastLogin ? when(st.lastLogin) : st.gzs ? 'Jamais connecté' : when(now() - (Math.abs(hashStr(st.email)) % 600 + 25) * 60000) + ' (simulé)';

/* ---------- 2. synchronisation : comptes créés, grades, équipes, comptes retirés ---------- */
function gzsSync() {
  if (!S.staff) return;
  S.gzTasks ||= {}; S.gzsReq ||= []; S.gzsGone ||= [];
  if (S.gzsTeam !== 1) { GZS_DEMO_TEAM.forEach(e => { const s = gzsSt(e); if (s && s.chef === undefined) s.chef = 'i.traore@gozen.ml'; }); S.gzsTeam = 1; }
  for (const st of S.staff) {
    if (!ACCOUNTS[st.email]) ACCOUNTS[st.email] = { role: 'agent', agency: st.agency, name: st.name };
    ACCOUNTS[st.email].agency = st.agency; ACCOUNTS[st.email].name = st.name;
    if (st.grade === 'dir' || st.grade === 'chef') AGT_GRADE_OF[st.email] = st.grade; else if (st.grade === 'agent') delete AGT_GRADE_OF[st.email];
  }
  for (const x of S.gzsGone) delete ACCOUNTS[x.email];
}

/* ---------- 3. hiérarchie : qui voit et gère qui ---------- */
function gzsScope() {
  const k = K(); if (!k.authed) return null;
  if (k.role === 'admin') return gzsAdmOk() ? { who: 'admin', agency: k.asAgency || null } : null;
  const st = gzsSt(k.email); if (!st || !st.active || st.locked) return null;
  const t = gzsT(k.email); return t === 'dir' || t === 'chef' ? { who: t, agency: st.agency } : null;
}
/* supérieur direct : chef d'équipe, sinon directeur de l'agence, sinon l'Admin */
function gzsBoss(st) {
  const t = gzsT(st.email);
  if (gzsLvl(t) === 1 && st.chef && gzsSt(st.chef)?.active) return st.chef;
  if (t !== 'dir') { const d = (S.staff || []).find(x => x.agency === st.agency && x.email !== st.email && x.active && gzsT(x.email) === 'dir'); if (d) return d.email; }
  return 'admin';
}
const gzsBossName = st => { const b = gzsBoss(st); return b === 'admin' ? 'l’administration GOZEN' : (gzsSt(b)?.name || b); };
function gzsCanSee(st, sc = gzsScope()) {
  if (!sc || !st) return false; const k = K(); if (st.email === k.email) return false;
  if (sc.agency && st.agency !== sc.agency) return false;
  if (sc.who === 'admin') return true;
  const t = gzsT(st.email); if (gzsLvl(t) >= gzsLvl(sc.who)) return false;
  return sc.who === 'dir' || st.chef === k.email;
}
const gzsTypesFor = sc => !sc ? [] : GZR_ORDER.filter(t => gzsLvl(t) < gzsLvl(sc.who));
const gzsAgenciesFor = sc => !sc ? [] : sc.agency ? S.agencies.filter(a => a.id === sc.agency) : S.agencies;
const gzsCanTask = sc => !!sc;
/* un responsable n'attribue jamais une tâche qu'il n'a pas lui-même (l'Admin : toutes) */
const gzsCanGrant = (p, sc) => !!PAGES[p] && !GZS_FIXED.includes(p) && (sc.who === 'admin' || canAccess(p));
function gzsGuard(st, what) {
  if (gzsCanSee(st)) return true;
  denyAccess(what); commit(); toast('control', 'Cette personne n’est pas sous votre responsabilité.', 'bad'); return false;
}

/* ---------- 4. libellés et menus des postes ---------- */
function gzsMenus() {
  const out = []; if (typeof GZ_MENU === 'object' && GZ_MENU) for (const m of Object.values(GZ_MENU)) if (Array.isArray(m)) out.push(...m);
  return out.concat(SECTIONS.agent);
}
function gzsLabel(p) {
  for (const s of gzsMenus()) { const t = (s[2] || []).find(x => x[0] === p); if (t) return t[1]; }
  const n = AGENT_NAV.find(x => x[0] === p); return n ? n[2] : p;
}
/* menu d'une personne : celui de son poste (GZ_MENU), sinon les rubriques communes filtrées par son type */
function gzsMenuOf(st) {
  const t = gzsT(st.email);
  if (typeof GZ_MENU === 'object' && GZ_MENU && Array.isArray(GZ_MENU[t])) return GZ_MENU[t];
  const P = GZR_TYPES[t].pages; return SECTIONS.agent.map(s => [s[0], s[1], s[2].filter(x => !P || P.includes(x[0]))]).filter(s => s[2].length);
}
const gzsTasks = em => { const T = S.gzTasks[em] || (S.gzTasks[em] = { add: [], del: [] }); T.add ||= []; T.del ||= []; return T; };
function gzsOtherPages(st) {
  const mine = new Set(gzsMenuOf(st).flatMap(s => s[2].map(x => x[0]))); const T = gzsTasks(st.email); const seen = new Set();
  return gzsMenus().flatMap(s => s[2]).filter(([p]) => { if (seen.has(p) || mine.has(p) || T.add.includes(p) || GZS_FIXED.includes(p) || !PAGES[p] || !p.startsWith('a_')) return false; seen.add(p); return true; });
}

/* ---------- 5. accès : resserrer ou étendre seulement pour ce fichier ---------- */
(() => {
  const can0 = canAccess;
  canAccess = page => {
    const k = K(); const p = String(page);
    if (k.role === 'admin') {
      if (p === 'd_people') return gzsAdmOk();
      if (gzsActing() && p.startsWith('a_')) return gzsAdmOk() && !!PAGES[p] && !['a_wallet', 'a_rights', 'a_pwfirst'].includes(p);
      return can0(page);
    }
    const st = gzsSt(k.email);
    if (p === 'a_pwfirst') return !!(st && st.mustChange);
    if (p === 'a_posts') return !!gzsScope();
    if (!p.startsWith('a_') || !st) return can0(page);
    const T = S.gzTasks && S.gzTasks[k.email];
    if (T && !GZS_FIXED.includes(p)) {
      if ((T.del || []).includes(p)) return false;
      if ((T.add || []).includes(p) && PAGES[p] && st.active && !st.locked) return true;
    }
    return can0(page);
  };
  /* l'Admin qui agit dans une agence ne voit que cette agence */
  const sc0 = inScope; inScope = id => gzsActing() ? id === K().asAgency : sc0(id);
  const tk0 = ticketInScope;
  ticketInScope = t => { if (!gzsActing()) return tk0(t); if (t.agency) return inScope(t.agency); const m = byId(S.missions, t.missionId); if (!m) return false; const p = m.partnerId && byId(S.partners, m.partnerId); return p ? inScope(p.agency) : m.from === byId(S.agencies, K().asAgency)?.zone; };
  const ca0 = currentActor;
  currentActor = () => { const a = ca0(); return gzsActing() ? { name: a.name, role: a.role + ' · agit dans ' + agencyName(K().asAgency) } : a; };
  const ty0 = gzrType; gzrType = em => gzsActing() && em === K().email ? 'dir' : ty0(em);
  if (typeof gzMenuFor === 'function') {
    try {
      const mf0 = gzMenuFor;
      gzMenuFor = function () {
        if (gzsActing()) return typeof GZ_MENU === 'object' && GZ_MENU && Array.isArray(GZ_MENU.dir) ? GZ_MENU.dir : null;
        const m = mf0.apply(this, arguments); const k = K(); if (!m || !m.length || k.role === 'admin') return m;
        const have = new Set(m.flatMap(s => s[2].map(x => x[0])));
        const add = ((S.gzTasks || {})[k.email]?.add || []).filter(p => !have.has(p) && PAGES[p]).map(p => [p, gzsLabel(p)]);
        return add.length ? m.concat([['Tâches ajoutées', 'plus', add]]) : m;
      };
    } catch (e) { /* menu déclaré en constante : les pages ajoutées restent ouvertes par canAccess */ }
  }
  /* menus de repli : l'onglet n'est ajouté que s'il n'existe pas déjà */
  const has = (sec, p) => sec.some(s => s[2].some(x => x[0] === p));
  const acc = SECTIONS.agent.find(s => s[0] === 'Mon compte');
  if (acc && !has(SECTIONS.agent, 'a_posts') && !(typeof GZ_MENU === 'object' && GZ_MENU && Object.values(GZ_MENU).some(m => Array.isArray(m) && has(m, 'a_posts')))) acc[2].splice(1, 0, ['a_posts', 'Postes et comptes']);
  const ppl = SECTIONS.admin.find(s => s[0] === 'Personnes');
  if (ppl && !has(SECTIONS.admin, 'd_people')) ppl[2].splice(1, 0, ['d_people', 'Agents et postes']);
})();

/* ---------- 6. connexion : identifiant personnel, mot de passe provisoire, comptes retirés, agence fermée ---------- */
{
  const lg0 = A.k_login1;
  A.k_login1 = d => {
    const l = K().login; const raw = String(l.email || '').trim().toLowerCase();
    const st = (S.staff || []).find(x => x.email === raw || x.id.toLowerCase() === raw || (x.login && x.login === raw));
    if (st) {
      l.email = st.email;
      if (!gzsOpen(st.agency) && l.pass) { l.pass = ''; l.err = 'Votre agence est fermée pour le moment. Contactez l’administration GOZEN.'; return commit(); }
      if (st.pwH && l.pass) l.pass = gzsHash(l.pass) === st.pwH ? GZS_TEMP_OK : '\u2063' + l.pass;
      else if (st.gzs && !st.pwH && l.pass) l.pass = '\u2063';
    } else if ((S.gzsGone || []).some(x => x.email === raw) && l.pass) l.pass = '\u2063';
    return lg0(d);
  };
  const open0 = lgOpenSession;
  lgOpenSession = shift => { const em = lgEmail(); const st = gzsSt(em); if (st) st.lastLogin = now(); open0(shift); if (st && st.mustChange) { K().page = 'a_pwfirst'; commit(); } };
}

/* ---------- 7. actions communes sur une personne ---------- */
function gzsReveal(kind, st, pw) { GZS_ONCE = { kind, id: st.id, email: st.email, login: st.login || '', name: st.name, post: st.post, pw }; }
function gzsNewAccess(st) { const pw = gzsTempPw(); st.pwH = gzsHash(pw); st.mustChange = true; st.locked = false; st.selfUsed = false; return pw; }
function gzsCreate(o, sc) {
  const id = gzsNextId(); const email = gzsMail(o.name); const t = o.type;
  const st = { id, email, name: o.name, agency: o.agency, post: o.post, tasks: GZR_TYPES[t].d, profile: GZS_PROFILE[t], active: true, phone: o.phone, slot: o.slot, chef: o.chef || '', grade: t === 'dir' || t === 'chef' ? t : 'agent', gzs: 1, created: now(), by: currentActor().name };
  const pw = gzsNewAccess(st); S.staff.push(st);
  ACCOUNTS[email] = { role: 'agent', agency: o.agency, name: o.name };
  if (st.grade !== 'agent') AGT_GRADE_OF[email] = st.grade;
  /* poste de travail du guichet : choisi par défaut à l'ouverture de poste */
  if (S.posts) S.posts.push({ id: 'PO-' + o.agency.slice(3) + '-' + id.slice(4), agency: o.agency, name: o.post, fn: GZS_POSTFN[t], queue: GZS_POSTFN[t], hours: gzsSlot(o.slot)[2], agentId: id, status: 'active' });
  audit(`Poste créé : ${o.post} (${GZR_TYPES[t].n}, ${gzsSlot(o.slot)[0].toLowerCase()})`, `${o.name} · ${id} · ${agencyName(o.agency)}`);
  S.sec.log.unshift({ ts: now(), app: 'control', ev: 'Compte agent créé · ' + id + ' · mot de passe provisoire à changer' });
  gzsReveal('new', st, pw); return st;
}
function gzsCheckForm(f, sc) {
  const types = gzsTypesFor(sc); const ags = gzsAgenciesFor(sc).map(a => a.id);
  const agency = sc.agency || f.agency || ags[0];
  const name = String(f.name || '').trim().replace(/\s+/g, ' ');
  if (!types.includes(f.type)) return { err: 'Choisissez un type de poste que vous pouvez créer.' };
  if (!ags.includes(agency)) return { err: 'Choisissez une agence de votre périmètre.' };
  if (!gzsOpen(agency)) return { err: 'Cette agence est fermée : rouvrez-la avant d’y créer un poste.' };
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' ’-]{3,60}$/.test(name) || name.split(' ').length < 2) return { err: 'Saisissez le prénom et le nom de la personne.', fx: 'gzs-f-name' };
  const phone = gzsPhone(f.phone); if (!phone) return { err: 'Le téléphone malien a 8 chiffres, par exemple 76 12 34 56.', fx: 'gzs-f-phone' };
  if (!GZS_SLOTS[f.slot]) return { err: 'Choisissez un créneau.' };
  const post = String(f.post || '').trim() || gzsSuggest(f.type, agency);
  if (post.length > 40) return { err: 'Le nom du poste est trop long (40 caractères au plus).', fx: 'gzs-f-post' };
  if ((S.staff || []).some(x => x.agency === agency && (x.post || '').toLowerCase() === post.toLowerCase())) return { err: `« ${post} » existe déjà dans cette agence : choisissez un autre numéro.`, fx: 'gzs-f-post' };
  let chef = sc.who === 'chef' ? K().email : (f.chef || '');
  if (gzsLvl(f.type) > 1) chef = '';
  if (chef && !(S.staff || []).some(x => x.email === chef && x.agency === agency && gzsT(x.email) === 'chef')) chef = '';
  return { o: { type: f.type, name, phone, slot: f.slot, post, agency, chef } };
}
function gzsSuggest(t, ag) {
  const base = GZS_POSTNAME[t]; const used = new Set((S.staff || []).filter(x => x.agency === ag).map(x => (x.post || '').toLowerCase()));
  if (t === 'dir' || t === 'chef') { if (!used.has(base.toLowerCase())) return base; }
  let n = (S.staff || []).filter(x => x.agency === ag && gzsT(x.email) === t).length + 1; while (used.has((base + ' ' + n).toLowerCase())) n++; return base + ' ' + n;
}
/* amène la fiche sous les yeux sans faire défiler les conteneurs de la maquette (scrollIntoView les décalerait) */
function gzsShowDetail() {
  const el = document.getElementById('gzs-detail'); const m = document.getElementById('cx-main'); if (!el) return;
  const beh = REDUCED() ? 'auto' : 'smooth';
  if (m && m.scrollHeight > m.clientHeight + 4) { const d = el.getBoundingClientRect().top - m.getBoundingClientRect().top; if (d < 0 || d > m.clientHeight - 120) m.scrollTo({ top: m.scrollTop + d - 12, behavior: beh }); }
  else { const d = el.getBoundingClientRect().top; if (d < 0 || d > innerHeight - 120) window.scrollBy({ top: d - 72, behavior: beh }); }
}
const gzsFocus = id => setTimeout(() => document.getElementById(id)?.focus(), 40);

Object.assign(A, {
  /* formulaire de création */
  gzs_form: () => { const g = G(); g.form = !g.form; g.err = ''; commit(); if (g.form) gzsFocus('gzs-f-name'); },
  gzs_fset: d => { const g = G(); if (!['type', 'slot', 'h24', 'dmode'].includes(d.k)) return; if (d.k === 'h24' || d.k === 'dmode') g.ag[d.k] = d.v; else g.f[d.k] = d.v; g.err = ''; commit(); },
  gzs_create: () => {
    const sc = gzsScope(); const g = G(); if (!sc) { denyAccess('Création de poste'); return commit(); }
    const r = gzsCheckForm(g.f, sc); if (r.err) { g.err = r.err; commit(); return r.fx && gzsFocus(r.fx); }
    requireBio('control', `Créer le poste ${r.o.post} pour ${r.o.name}`, () => {
      const st = gzsCreate(r.o, sc); g.f = { type: g.f.type, slot: g.f.slot }; g.form = false; g.err = ''; g.sel = st.email; g.e = {}; commit(); toast('control', `Compte ${st.id} créé pour ${st.name}`);
    });
  },
  gzs_copy: () => { if (!GZS_ONCE) return; toast('control', 'Identifiants copiés (simulé) : rien n’est envoyé par SMS ni par e-mail.', 'info'); },
  gzs_onceClose: () => { GZS_ONCE = null; commit(); },
  gzs_sel: d => { const g = G(); g.sel = g.sel === d.e && d.t !== 'keep' ? '' : d.e; g.e = {}; commit(); if (g.sel) setTimeout(gzsShowDetail, 60); },
  gzs_toggle: d => {
    const st = gzsSt(d.e); if (!st || !gzsGuard(st, 'Suspension d’un agent')) return;
    const on = !st.active; const why = gzsWhy();
    const go = () => { st.active = on; if (on) st.locked = false; audit(on ? 'Poste réactivé' : 'Poste suspendu', `${st.name} · ${st.id} · motif : ${why}`); commit(); toast('control', on ? `${st.name} peut de nouveau se connecter` : `${st.name} est suspendu : connexion impossible`); };
    if (on) go(); else requireBio('control', `Suspendre ${st.name}`, go);
  },
  gzs_reset: d => {
    const st = gzsSt(d.e); if (!st || !gzsGuard(st, 'Réinitialisation d’un accès')) return; const why = gzsWhy();
    requireBio('control', `Nouveau mot de passe provisoire pour ${st.name}`, () => {
      const pw = gzsNewAccess(st); audit('Accès réinitialisé : mot de passe provisoire remis', `${st.name} · ${st.id} · motif : ${why}`); gzsReveal('reset', st, pw); commit();
    });
  },
  gzs_slot: d => {
    const st = gzsSt(d.e); if (!st || !GZS_SLOTS[d.v] || !gzsGuard(st, 'Changement de créneau')) return; if (st.slot === d.v) return;
    st.slot = d.v; (S.posts || []).filter(p => p.agentId === st.id && p.name === st.post).forEach(p => { p.hours = gzsSlot(d.v)[2]; });
    audit(`Créneau changé : ${gzsSlot(d.v)[0]}`, `${st.name} · ${st.id} · motif : ${gzsWhy()}`); commit(); toast('control', `${st.name} : créneau ${gzsSlot(d.v)[0].toLowerCase()}`);
  },
  gzs_post: d => {
    const st = gzsSt(d.e); const sc = gzsScope(); if (!st || !gzsGuard(st, 'Changement de poste')) return; const g = G(); const e = g.e;
    const t0 = gzsT(st.email); const t = e.type || t0; const post = String(e.post ?? st.post ?? '').trim(); const ag = sc.who === 'admin' && !sc.agency ? (e.agency || st.agency) : st.agency;
    if (!gzsTypesFor(sc).includes(t)) { g.derr = 'Vous ne pouvez pas attribuer un type égal ou supérieur au vôtre.'; return commit(); }
    if (!post || post.length > 40) { g.derr = 'Indiquez le nom du poste (40 caractères au plus).'; return commit(); }
    if ((S.staff || []).some(x => x !== st && x.agency === ag && (x.post || '').toLowerCase() === post.toLowerCase())) { g.derr = `« ${post} » existe déjà dans cette agence.`; return commit(); }
    if (!S.agencies.some(a => a.id === ag)) return;
    if (t === t0 && post === st.post && ag === st.agency) { g.derr = 'Rien à changer.'; return commit(); }
    const why = gzsWhy();
    requireBio('control', `Changer le poste de ${st.name}`, () => {
      const ch = [];
      if (t !== t0) { st.profile = GZS_PROFILE[t]; st.grade = t === 'dir' || t === 'chef' ? t : 'agent'; st.tasks = GZR_TYPES[t].d; if (st.grade === 'agent') delete AGT_GRADE_OF[st.email]; else AGT_GRADE_OF[st.email] = st.grade; if (t0 === 'chef') S.staff.forEach(x => { if (x.chef === st.email) x.chef = ''; }); if (gzsLvl(t) > 1) st.chef = ''; ch.push('type ' + GZR_TYPES[t].n); }
      if (ag !== st.agency) { st.agency = ag; st.chef = ''; ACCOUNTS[st.email].agency = ag; S.staff.forEach(x => { if (x.chef === st.email) x.chef = ''; }); ch.push('agence ' + agencyName(ag)); }
      if (post !== st.post) { (S.posts || []).filter(p => p.agentId === st.id && p.name === st.post).forEach(p => { p.name = post; p.agency = ag; }); st.post = post; ch.push('poste ' + post); }
      audit('Poste modifié : ' + ch.join(', '), `${st.name} · ${st.id} · motif : ${why}`); g.e = {}; g.derr = ''; commit(); toast('control', `${st.name} : ${ch.join(', ')}`);
    });
  },
  gzs_team: d => {
    const st = gzsSt(d.e); const sc = gzsScope(); if (!st || !gzsGuard(st, 'Changement d’équipe')) return;
    if (sc.who === 'chef') { denyAccess('Changement d’équipe'); return commit(); }
    const g = G(); const c = g.e.chef ?? st.chef ?? ''; const ok = !c || (S.staff || []).some(x => x.email === c && x.agency === st.agency && gzsT(x.email) === 'chef');
    if (!ok || gzsLvl(gzsT(st.email)) > 1 || c === (st.chef || '')) return;
    st.chef = c; audit(c ? `Équipe changée : avec ${gzsSt(c).name}` : 'Équipe changée : sans chef d’équipe', `${st.name} · ${st.id} · motif : ${gzsWhy()}`); g.e = {}; commit(); toast('control', c ? `${st.name} rejoint l’équipe de ${gzsSt(c).name}` : `${st.name} dépend directement du directeur`);
  },
  gzs_task: d => {
    const st = gzsSt(d.e); const sc = gzsScope(); if (!st || !gzsGuard(st, 'Tâches d’un agent')) return; const p = d.p;
    if (!gzsCanGrant(p, sc)) return toast('control', 'Vous ne possédez pas cette tâche : vous ne pouvez pas la donner ni la retirer.', 'bad');
    const T = gzsTasks(st.email); const inMenu = gzsMenuOf(st).some(s => s[2].some(x => x[0] === p)); let on;
    if (inMenu) { on = T.del.includes(p); T.del = on ? T.del.filter(x => x !== p) : T.del.concat(p); }
    else { on = false; T.add = T.add.filter(x => x !== p); }
    audit(`Tâche ${on ? 'rendue' : 'retirée'} : ${gzsLabel(p)}`, `${st.name} · ${st.id} · motif : ${gzsWhy()}`); commit(); toast('control', `${gzsLabel(p)} ${on ? 'rendue à' : 'retirée à'} ${st.name}`);
  },
  gzs_taskAdd: d => {
    const st = gzsSt(d.e); const sc = gzsScope(); if (!st || !gzsGuard(st, 'Tâches d’un agent')) return; const g = G(); const p = g.e.add;
    if (!p) return toast('control', 'Choisissez d’abord la tâche à ajouter.', 'bad');
    if (!gzsCanGrant(p, sc) || !gzsOtherPages(st).some(x => x[0] === p)) return toast('control', 'Cette tâche ne peut pas être ajoutée.', 'bad');
    const T = gzsTasks(st.email); T.add = T.add.concat(p); T.del = T.del.filter(x => x !== p);
    audit(`Tâche ajoutée d’un autre poste : ${gzsLabel(p)}`, `${st.name} · ${st.id} · motif : ${gzsWhy()}`); g.e.add = ''; commit(); toast('control', `${gzsLabel(p)} ajoutée à ${st.name}`);
  },
  gzs_remove: d => {
    const st = gzsSt(d.e); if (!st || !gzsGuard(st, 'Retrait d’un poste')) return; const why = gzsWhy();
    requireBio('control', `Retirer le poste ${st.post || ''} de ${st.name}`, () => {
      S.staff = S.staff.filter(x => x !== st); S.gzsGone.push({ id: st.id, email: st.email, name: st.name, agency: st.agency, ts: now(), by: currentActor().name });
      S.staff.forEach(x => { if (x.chef === st.email) x.chef = ''; }); (S.posts || []).forEach(p => { if (p.agentId === st.id) { p.agentId = null; if (p.name === st.post) p.status = 'off'; } });
      delete S.gzTasks[st.email]; delete ACCOUNTS[st.email]; delete AGT_GRADE_OF[st.email];
      audit('Poste retiré : compte fermé', `${st.name} · ${st.id} · ${st.post || ''} · motif : ${why}`); G().sel = ''; commit(); toast('control', `Poste retiré : ${st.name} ne peut plus se connecter`);
    });
  },
  /* demandes de changement d'accès adressées au supérieur */
  gzs_reqOk: d => {
    const r = (S.gzsReq || []).find(x => x.id === d.id && x.status === 'pending'); if (!r) return; const st = gzsSt(r.email);
    if (!st || !gzsCanDecide(r)) { denyAccess('Demande de changement d’accès'); return commit(); }
    requireBio('control', `Accepter la demande de ${st.name}`, () => {
      const pw = gzsNewAccess(st); Object.assign(r, { status: 'ok', decidedTs: now(), decidedBy: currentActor().name });
      audit('Demande de changement d’accès acceptée : nouveau provisoire remis', `${st.name} · ${st.id} · motif de la demande : ${r.why}`); gzsReveal('reset', st, pw); commit();
    });
  },
  gzs_reqNo: d => {
    const r = (S.gzsReq || []).find(x => x.id === d.id && x.status === 'pending'); if (!r) return;
    if (!gzsCanDecide(r)) { denyAccess('Demande de changement d’accès'); return commit(); }
    const g = G(); const ex = String(g.rno[r.id] || '').trim();
    if (ex.length < 5) { toast('control', 'Expliquez le refus en quelques mots : la personne le lira.', 'bad'); return gzsFocus('gzs-rno-' + r.id); }
    Object.assign(r, { status: 'no', answer: ex, decidedTs: now(), decidedBy: currentActor().name }); delete g.rno[r.id];
    audit('Demande de changement d’accès refusée', `${r.name} · explication : ${ex}`); commit(); toast('control', 'Refus envoyé avec votre explication');
  },
  /* l'Admin agit dans une agence */
  gzs_act: d => {
    const k = K(); if (!gzsAdmOk() || !byId(S.agencies, d.ag)) { denyAccess('Agir dans une agence'); return commit(); }
    k.gzsBack = { agency: k.agency, cashAg: k.cashAg ?? null }; Object.assign(k, { asAgency: d.ag, agency: d.ag, cashAg: d.ag, page: 'a_home', sheet: null, bell: false, navOpen: false });
    audit('Entrée dans une agence en mode Admin', agencyName(d.ag)); commit(); toast('control', `Vous agissez dans ${agencyName(d.ag)}`, 'info');
  },
  gzs_leave: () => { const k = K(); if (!k.asAgency) return; const ag = k.asAgency; audit('Sortie du mode agence', agencyName(ag)); gzsExit(k, 'd_home'); commit(); toast('control', 'Retour à l’administration'); },
});
function gzsExit(k, page) { const b = k.gzsBack || {}; k.asAgency = null; k.agency = b.agency || 'AG-ACI'; k.cashAg = b.cashAg ?? undefined; k.gzsBack = null; if (page) k.page = page; }
function gzsCanDecide(r) {
  const k = K(); const st = gzsSt(r.email); if (!st) return false;
  if (k.role === 'admin') return gzsAdmOk() && (!gzsActing() || st.agency === k.asAgency);
  return r.to === k.email && gzsCanSee(st);
}

/* ---------- 8. identifiant et mot de passe : un seul changement personnel ---------- */
function gzsPwRules(a, b, st) {
  if (!a || a.length < 10) return 'Le mot de passe compte au moins 10 caractères.';
  if (!/[A-Za-z]/.test(a) || !/\d/.test(a)) return 'Mélangez des lettres et des chiffres.';
  if (a === GZS_TEMP_OK || (st.pwH && gzsHash(a) === st.pwH)) return 'Choisissez un mot de passe différent de l’actuel.';
  if (a !== b) return 'Les deux mots de passe ne sont pas identiques.';
  return '';
}
function gzsLoginRules(v, st) {
  if (!v) return '';
  if (!/^[a-z][a-z0-9.\-]{3,23}$/.test(v)) return 'L’identifiant : 4 à 24 caractères, lettres minuscules, chiffres, point ou tiret, en commençant par une lettre.';
  if (v === st.login) return '';
  if (gzsTaken(v)) return 'Cet identifiant est déjà pris.';
  return '';
}
Object.assign(A, {
  gzs_pwSet: () => {
    const k = K(); const st = gzsSt(k.email); if (!st || !st.mustChange) return; const s = gzsSecret(); const g = G();
    const login = String(g.me.login || '').trim().toLowerCase();
    const e = gzsLoginRules(login, st) || gzsPwRules(s.a, s.b, st); if (e) { g.meErr = e; return commit(); }
    st.pwH = gzsHash(s.a); st.mustChange = false; st.selfUsed = true; st.selfTs = now(); if (login) st.login = login;
    k.gzsSecret = {}; g.me = {}; g.meErr = '';
    audit('Accès personnalisé à la première connexion' + (login ? ' (identifiant choisi)' : ''), `${st.name} · ${st.id}`); k.page = 'a_home'; commit(); toast('control', 'Votre mot de passe est enregistré. Gardez-le pour vous.');
  },
  gzs_self: () => {
    const k = K(); const st = gzsSt(k.email); if (!st) return; const s = gzsSecret(); const g = G();
    if (st.selfUsed) { g.meErr = 'Changement déjà utilisé : demandez à votre supérieur.'; return commit(); }
    const okCur = st.pwH ? gzsHash(s.c || '') === st.pwH : s.c === GZS_TEMP_OK; if (!okCur) { g.meErr = 'Mot de passe actuel incorrect.'; return commit(); }
    const login = String(g.me.login || '').trim().toLowerCase(); const wantPw = !!(s.a || s.b);
    if (!login && !wantPw) { g.meErr = 'Indiquez un nouvel identifiant, un nouveau mot de passe, ou les deux.'; return commit(); }
    const e = gzsLoginRules(login, st) || (wantPw ? gzsPwRules(s.a, s.b, st) : ''); if (e) { g.meErr = e; return commit(); }
    requireBio('control', 'Changer mon accès (une seule fois)', () => {
      if (login) st.login = login; if (wantPw) st.pwH = gzsHash(s.a); st.selfUsed = true; st.selfTs = now();
      k.gzsSecret = {}; g.me = {}; g.meErr = '';
      audit('Accès changé par la personne (changement unique utilisé)' + (login ? ' · nouvel identifiant' : '') + (wantPw ? ' · nouveau mot de passe' : ''), `${st.name} · ${st.id}`); commit(); toast('control', 'Accès changé. Un prochain changement passera par votre supérieur.');
    });
  },
  gzs_req: () => {
    const k = K(); const st = gzsSt(k.email); if (!st) return; const g = G(); const why = String(g.me.why || '').trim();
    if ((S.gzsReq || []).some(r => r.email === st.email && r.status === 'pending')) { g.meErr = 'Une demande est déjà en attente chez votre supérieur.'; return commit(); }
    if (why.length < 8) { g.meErr = 'Expliquez votre demande en une phrase (8 caractères au moins).'; commit(); return gzsFocus('gzs-me-why'); }
    const to = gzsBoss(st); S.gzsReq.unshift({ id: seq('DA'), email: st.email, name: st.name, agency: st.agency, to, why, ts: now(), status: 'pending' });
    g.me = {}; g.meErr = ''; audit('Demande de changement d’accès envoyée à ' + gzsBossName(st), `${st.name} · motif : ${why}`); commit(); toast('control', 'Demande envoyée à ' + gzsBossName(st));
  },
});

/* ---------- 9. rendu : morceaux communs ---------- */
const gzsTabs = page => {
  if (typeof secOf !== 'function') return ''; const s = secOf(page); if (!s) return ''; const tabs = secTabs(s); if (tabs.length < 2) return ''; const n = secCounts();
  return `<nav class="cx-tabs gzp-navtabs gzp-sectabs" aria-label="${esc(s[0])}">${tabs.map(([id, l]) => `<button data-a="k_page" data-p="${id}" aria-current="${id === page ? 'page' : 'false'}">${l}${n[id] ? `<span class="cnt num">${n[id]}</span>` : ''}</button>`).join('')}</nav>`;
};
const gzsSeg = (k, v, opts, label) => `<div class="gzs-seg" role="group" aria-label="${label}">${opts.map(([val, l, sub, col]) => `<button data-a="gzs_fset" data-k="${k}" data-v="${val}" aria-pressed="${v === val}"${col ? ` style="--gzr:${col}"` : ''}>${col ? '<i aria-hidden="true"></i>' : ''}<span><b>${l}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`).join('')}</div>`;
function gzsFormHTML(sc) {
  const g = G(); const f = g.f; const types = gzsTypesFor(sc); if (!types.includes(f.type)) f.type = types.includes('cash') ? 'cash' : types[0];
  const ags = gzsAgenciesFor(sc).filter(a => gzsOpen(a.id)); const agency = sc.agency || (ags.some(a => a.id === f.agency) ? f.agency : ags[0]?.id);
  const chefs = (S.staff || []).filter(x => x.agency === agency && x.active && gzsT(x.email) === 'chef');
  return panel('Nouveau poste', `<div class="gzs-form">
    <div class="field"><span class="gzs-lbl" id="gzs-l-type">Type de poste</span>${gzsSeg('type', f.type, types.map(t => [t, GZR_TYPES[t].n, '', GZR_TYPES[t].c]), 'Type de poste')}</div>
    ${!sc.agency ? `<div class="field"><label for="gzs-f-ag">Agence</label><select id="gzs-f-ag" class="input" data-bind="ui.control.gzs.f.agency">${ags.map(a => `<option value="${a.id}" ${a.id === agency ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></div>` : ''}
    <div class="gzs-f2"><div class="field"><label for="gzs-f-name">Prénom et nom</label><input id="gzs-f-name" class="input" autocomplete="off" data-bind="ui.control.gzs.f.name" value="${esc(f.name || '')}" placeholder="Ex. Aïssata Diakité"></div>
    <div class="field"><label for="gzs-f-phone">Téléphone</label><input id="gzs-f-phone" class="input num" inputmode="tel" autocomplete="off" data-bind="ui.control.gzs.f.phone" value="${esc(f.phone || '')}" placeholder="76 12 34 56"></div></div>
    <div class="field"><span class="gzs-lbl">Créneau</span>${gzsSeg('slot', f.slot, Object.entries(GZS_SLOTS).map(([s, v]) => [s, v[0], v[1]]), 'Créneau')}</div>
    <div class="gzs-f2"><div class="field"><label for="gzs-f-post">Numéro de poste</label><input id="gzs-f-post" class="input" autocomplete="off" data-bind="ui.control.gzs.f.post" value="${esc(f.post || '')}" placeholder="${esc(agency ? gzsSuggest(f.type, agency) : '')}"><small class="cx-lg-help">Laissez vide pour « ${esc(agency ? gzsSuggest(f.type, agency) : '')} ». Autant de postes que nécessaire.</small></div>
    ${gzsLvl(f.type) === 1 && sc.who !== 'chef' ? `<div class="field"><label for="gzs-f-chef">Équipe</label><select id="gzs-f-chef" class="input" data-bind="ui.control.gzs.f.chef"><option value="">Directement sous le directeur</option>${chefs.map(c => `<option value="${c.email}" ${f.chef === c.email ? 'selected' : ''}>Équipe de ${esc(c.name)}</option>`).join('')}</select></div>` : sc.who === 'chef' ? `<div class="field"><span class="gzs-lbl">Équipe</span><p class="gzs-fixed">Votre équipe</p></div>` : ''}</div>
    ${g.err ? `<div class="err" role="alert" id="gzs-err">${ic('alert', 'sm')}${esc(g.err)}</div>` : ''}
    <div class="gzs-note">${ic('shield', 'sm')}<span>Un identifiant (matricule et adresse) et un mot de passe provisoire sont créés. Ils s’affichent une seule fois, pour être remis en main propre. Aucun SMS ni e-mail n’est envoyé.</span></div>
    <div class="cx-actions"><button class="btn primary" data-a="gzs_create">${ic('plus', 'sm')}Créer le poste</button><button class="btn light" data-a="gzs_form">Annuler</button></div></div>`, { cls: 'gzs-formp' });
}
function gzsRow(st, g) {
  const t = gzsT(st.email); const [sl, sc] = gzsState(st); const on = g.sel === st.email;
  return `<div class="gzs-row${on ? ' is-on' : ''}" style="--gzr:${GZR_TYPES[t].c}">
    <button class="gzs-who" data-a="gzs_sel" data-e="${esc(st.email)}" aria-pressed="${on}" aria-label="Gérer ${esc(st.name)}"><span class="avatar sm">${initials(st.name)}</span><span class="grow"><b>${gzsName(st)}</b><span class="num">${st.id}${st.login ? ' · ' + esc(st.login) : ''}</span></span></button>
    <span class="gzs-c gzs-post"><b>${esc(st.post || '—')}</b>${gzsTag(t)}</span>
    <span class="gzs-c"><small>Créneau</small>${gzsSlot(st.slot)[0]}</span>
    <span class="gzs-c"><small>État</small><span class="chip ${sc}">${sl}</span></span>
    <span class="gzs-c"><small>Dernière connexion</small>${gzsLast(st)}</span>
    <span class="gzs-a"><button class="btn ${st.active ? 'light' : 'primary'} sm" data-a="gzs_toggle" data-e="${esc(st.email)}">${st.active ? 'Suspendre' : 'Réactiver'}</button><button class="btn ${on ? 'dark' : 'light'} sm" data-a="gzs_sel" data-e="${esc(st.email)}">${on ? 'Fermer' : 'Gérer'}</button></span></div>`;
}
/* rangement : Directeur › Chefs d'équipe › Membres, par agence */
function gzsTree(list, g, sc) {
  const byAg = new Map(); list.forEach(st => { if (!byAg.has(st.agency)) byAg.set(st.agency, []); byAg.get(st.agency).push(st); });
  if (!byAg.size) return cxEmpty('users', 'Personne à afficher', sc.who === 'chef' ? 'Votre équipe est vide : créez un premier poste.' : 'Aucun poste ne correspond à ces filtres.');
  return [...byAg.entries()].map(([ag, L]) => {
    const dirs = L.filter(x => gzsT(x.email) === 'dir'); const chefs = L.filter(x => gzsT(x.email) === 'chef');
    const mem = L.filter(x => gzsLvl(gzsT(x.email)) === 1); const loose = mem.filter(x => !chefs.some(c => c.email === x.chef));
    const grp = (title, sub, rows) => rows.length ? `<div class="gzs-grp"><div class="gzs-grp-h"><b>${title}</b><span>${sub}</span></div>${rows.map(r => gzsRow(r, g)).join('')}</div>` : '';
    const teamOf = c => mem.filter(x => x.chef === c.email);
    const body = grp('Direction', dirs.length > 1 ? dirs.length + ' personnes' : '', dirs) +
      chefs.map(c => `<div class="gzs-team">${gzsRow(c, g)}${teamOf(c).length ? `<div class="gzs-team-m" aria-label="Équipe de ${esc(c.name)}">${teamOf(c).map(r => gzsRow(r, g)).join('')}</div>` : `<p class="gzs-team-e">Aucun membre dans cette équipe.</p>`}</div>`).join('') +
      grp(sc.who === 'chef' ? 'Mon équipe' : chefs.length ? 'Sans chef d’équipe' : 'Membres', sc.who === 'chef' ? '' : 'rattachés directement au directeur', loose);
    const closed = !gzsOpen(ag);
    return `<section class="gzs-ag"><div class="gzs-ag-h"><span class="cx-li-ic">${ic('building', 'sm')}</span><b>${esc(agencyName(ag))}</b><span class="tiny">${L.length} poste${L.length > 1 ? 's' : ''}${closed ? ' · agence fermée' : ''}</span>${sc.who === 'admin' && !sc.agency ? `<button class="cx-link" data-a="gzs_act" data-ag="${ag}">Agir dans cette agence</button>` : ''}</div>${body}</section>`;
  }).join('');
}
function gzsDetail(st, sc) {
  const g = G(); const e = g.e; const t = gzsT(st.email); const T = gzsTasks(st.email); const [sl, scl] = gzsState(st);
  const types = gzsTypesFor(sc); const isAdm = sc.who === 'admin';
  const chefs = (S.staff || []).filter(x => x.agency === st.agency && x.active && gzsT(x.email) === 'chef' && x.email !== st.email);
  const menu = gzsMenuOf(st).map(s => [s[0], s[2].filter(x => !GZS_FIXED.includes(x[0]) && PAGES[x[0]])]).filter(s => s[1].length);
  const sw = (p, l, on, extra) => { const can = gzsCanGrant(p, sc); return `<div class="gzs-task${can ? '' : ' is-ro'}"><span class="grow"><b>${esc(l)}</b><span>${extra || (can ? (on ? 'Ouverte' : 'Retirée à la main · journalisé') : 'Vous ne possédez pas cette tâche')}</span></span><button class="toggle" role="switch" aria-checked="${on}" aria-label="${esc(l)}" data-a="gzs_task" data-e="${esc(st.email)}" data-p="${p}"${can ? '' : ' disabled'}></button></div>`; };
  const others = gzsOtherPages(st).filter(([p]) => gzsCanGrant(p, sc));
  const pend = (S.gzsReq || []).find(r => r.email === st.email && r.status === 'pending');
  return `<section class="cx-panel gzs-detail" id="gzs-detail" aria-label="Gérer ${esc(st.name)}" style="--gzr:${GZR_TYPES[t].c}">
    <div class="gzs-d-h"><span class="avatar">${initials(st.name)}</span><span class="grow"><b>${gzsName(st)}</b><span>${esc(st.post || '')} · ${esc(agencyName(st.agency))}</span><span class="num tiny">${st.id} · ${esc(st.email)}${st.login ? ' · identifiant ' + esc(st.login) : ''}${st.phone ? ' · ' + esc(st.phone) : ''}</span></span><span class="chip ${scl}">${sl}</span><button class="cx-ib" data-a="gzs_sel" data-e="${esc(st.email)}" aria-label="Fermer">${ic('x', 'sm')}</button></div>
    <div class="field gzs-why"><label for="gzs-why">Motif de vos changements</label><select id="gzs-why" class="input" data-bind="ui.control.gzs.why">${GZS_WHY.map(([v, l]) => `<option value="${v}" ${g.why === v ? 'selected' : ''}>${l}</option>`).join('')}</select><small class="cx-lg-help">Inscrit au journal avec chaque action, à votre nom.</small></div>
    <h3 class="gzs-h3">Poste</h3>
    <div class="gzs-f2"><div class="field"><label for="gzs-e-post">Nom du poste</label><input id="gzs-e-post" class="input" data-bind="ui.control.gzs.e.post" value="${esc(e.post ?? st.post ?? '')}"></div>
    <div class="field"><label for="gzs-e-type">Rôle</label><select id="gzs-e-type" class="input" data-bind="ui.control.gzs.e.type">${types.map(x => `<option value="${x}" ${(e.type || t) === x ? 'selected' : ''}>${GZR_TYPES[x].n}</option>`).join('')}</select></div></div>
    ${isAdm && !sc.agency ? `<div class="field"><label for="gzs-e-ag">Agence</label><select id="gzs-e-ag" class="input" data-bind="ui.control.gzs.e.agency">${S.agencies.map(a => `<option value="${a.id}" ${(e.agency || st.agency) === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></div>` : ''}
    ${g.derr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(g.derr)}</div>` : ''}
    <div class="cx-actions"><button class="btn dark sm" data-a="gzs_post" data-e="${esc(st.email)}">Enregistrer le poste</button></div>
    <h3 class="gzs-h3">Créneau</h3>
    <div class="gzs-seg" role="group" aria-label="Créneau">${Object.entries(GZS_SLOTS).map(([s, v]) => `<button data-a="gzs_slot" data-e="${esc(st.email)}" data-v="${s}" aria-pressed="${(st.slot || 'matin') === s}"><span><b>${v[0]}</b><small>${v[1]}</small></span></button>`).join('')}</div>
    ${gzsLvl(t) === 1 && sc.who !== 'chef' ? `<h3 class="gzs-h3">Équipe</h3><div class="gzs-inl"><select class="input" aria-label="Chef d’équipe" data-bind="ui.control.gzs.e.chef"><option value="">Directement sous le directeur</option>${chefs.map(c => `<option value="${c.email}" ${(e.chef ?? st.chef ?? '') === c.email ? 'selected' : ''}>Équipe de ${esc(c.name)}</option>`).join('')}</select><button class="btn light sm" data-a="gzs_team" data-e="${esc(st.email)}">Changer d’équipe</button></div>` : ''}
    <h3 class="gzs-h3">Tâches <span class="tiny">menu de son poste</span></h3>
    ${menu.length ? menu.map(([sec, tabs]) => `<div class="gzs-tsec"><span class="gzs-tsec-h">${esc(sec)}</span>${tabs.map(([p, l]) => sw(p, l, !T.del.includes(p))).join('')}</div>`).join('') : '<p class="tiny">Aucune tâche propre à ce poste.</p>'}
    ${T.add.length ? `<div class="gzs-tsec"><span class="gzs-tsec-h">Tâches ajoutées d’un autre poste</span>${T.add.map(p => sw(p, gzsLabel(p), true, 'Ajoutée à la main · journalisé')).join('')}</div>` : ''}
    ${others.length ? `<div class="gzs-inl"><select class="input" aria-label="Tâche d’un autre poste" data-bind="ui.control.gzs.e.add"><option value="">Ajouter une tâche d’un autre poste…</option>${others.map(([p, l]) => `<option value="${p}" ${e.add === p ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><button class="btn light sm" data-a="gzs_taskAdd" data-e="${esc(st.email)}">${ic('plus', 'sm')}Ajouter</button></div>` : ''}
    <h3 class="gzs-h3">Accès</h3>
    <div class="kv"><span>Dernière connexion</span><b>${gzsLast(st)}</b></div>
    <div class="kv"><span>Changement personnel</span><b>${st.mustChange ? 'À la première connexion' : st.selfUsed ? 'Déjà utilisé' + (st.selfTs ? ' le ' + dmy(st.selfTs) : '') : 'Encore disponible'}</b></div>
    ${pend ? `<div class="kv"><span>Demande en attente</span><b>${esc(pend.why)}</b></div>` : ''}
    <div class="cx-actions"><button class="btn light sm" data-a="gzs_reset" data-e="${esc(st.email)}">${ic('refresh', 'sm')}Nouveau mot de passe provisoire</button><button class="btn ${st.active ? 'light' : 'primary'} sm" data-a="gzs_toggle" data-e="${esc(st.email)}">${st.active ? 'Suspendre' : 'Réactiver'}</button>${isAdm && !sc.agency ? `<button class="btn light sm" data-a="gzs_act" data-ag="${st.agency}">${ic('building', 'sm')}Agir dans son agence</button>` : ''}</div>
    <div class="gzs-danger"><span class="grow"><b>Retirer le poste</b><span>Le compte est fermé, la connexion devient impossible. Le journal garde tout l’historique.</span></span><button class="btn light sm cx-danger" data-a="gzs_remove" data-e="${esc(st.email)}">Retirer</button></div>
  </section>`;
}
function gzsReqHTML() {
  const k = K(); const L = (S.gzsReq || []).filter(r => r.status === 'pending' && gzsCanDecide(r)); if (!L.length) return '';
  const g = G();
  return panel(`Demandes de changement d’accès <span class="chip warn num">${L.length}</span>`, L.map(r => `<div class="gzs-req"><span class="avatar sm">${initials(r.name)}</span><span class="grow"><b>${esc(r.name)}</b><span>${esc(agencyName(r.agency))} · ${when(r.ts)}${k.role === 'admin' && r.to !== 'admin' ? ' · adressée à ' + esc(gzsSt(r.to)?.name || '') : ''}</span><q>${esc(r.why)}</q>
    <span class="gzs-inl"><input class="input" id="gzs-rno-${r.id}" aria-label="Explication en cas de refus" placeholder="Explication si vous refusez" data-bind="ui.control.gzs.rno.${r.id}" value="${esc(g.rno[r.id] || '')}"><button class="btn light sm" data-a="gzs_reqNo" data-id="${r.id}">Refuser</button><button class="btn primary sm" data-a="gzs_reqOk" data-id="${r.id}">Accepter et réinitialiser</button></span></span></div>`).join(''), { cls: 'gzs-reqp' });
}
function gzsBoard(sc, list, title, sub, extraTop = '') {
  const g = G(); const sel = list.find(x => x.email === g.sel);
  return `${gzsReqHTML()}${g.form ? gzsFormHTML(sc) : ''}${extraTop}
    <div class="gzs-split${sel ? ' has-sel' : ''}"><div class="gzs-list">${gzsTree(list, g, sc)}</div>${sel ? gzsDetail(sel, sc) : ''}</div>`;
}

/* ---------- 10. pages ---------- */
PAGES.a_posts = () => {
  const sc = gzsScope(); if (!sc) return head('Postes et comptes', '') + panel('', cxEmpty('lock', 'Réservé aux responsables', 'Le directeur d’agence et le chef d’équipe gèrent les postes de leur périmètre.'));
  const ag = sc.agency || K().agency; const g = G(); const q = String(g.pq || '').toLowerCase().trim();
  const all = (S.staff || []).filter(x => gzsCanSee(x, sc)); const list = all.filter(x => !q || x.name.toLowerCase().includes(q) || x.id.toLowerCase().includes(q) || (x.post || '').toLowerCase().includes(q));
  const who = sc.who === 'chef' ? 'Votre équipe' : sc.who === 'dir' ? 'Chefs d’équipe et membres de l’agence' : 'Toute l’agence (mode Admin)';
  return gzsTabs('a_posts') + head('Postes et comptes', `${esc(agencyName(ag))} · ${who} · ${all.length} poste${all.length > 1 ? 's' : ''}`, `<button class="btn primary sm" data-a="gzs_form">${ic('plus', 'sm')}Créer un poste</button>`) +
    `<div class="cx-toolbar gzs-bar"><div class="cx-search inline">${ic('search', 'sm')}<input class="input" placeholder="Nom, matricule ou poste" aria-label="Chercher dans l’équipe" data-bind="ui.control.gzs.pq" data-live value="${esc(g.pq || '')}"></div><span class="tiny">${sc.who === 'chef' ? 'Vous gérez seulement les membres de votre équipe.' : 'Vous gérez les postes placés sous vous. Chaque action demande un motif et reste au journal.'}</span></div>` +
    gzsBoard(sc, list);
};
PAGES.d_people = () => {
  const sc = gzsScope(); const g = G(); if (!sc) return head('Agents et postes', '') + panel('', cxEmpty('lock', 'Niveau insuffisant', 'Réservé à la super-administration et aux opérations.'));
  const q = String(g.q || '').toLowerCase().trim(); const fa = g.fa || 'all'; const ft = g.ft || 'all';
  const all = S.staff || [];
  const list = all.filter(x => (fa === 'all' || x.agency === fa) && (ft === 'all' || gzsT(x.email) === ft) && (!q || x.name.toLowerCase().includes(q) || x.email.includes(q) || x.id.toLowerCase().includes(q) || (x.post || '').toLowerCase().includes(q) || (x.login || '').includes(q)));
  const pend = (S.gzsReq || []).filter(r => r.status === 'pending').length;
  return gzsTabs('d_people') + head('Agents et postes', 'Toutes les agences : directeurs, chefs d’équipe et membres. Vous gérez chaque personne et chaque poste.', `<button class="btn primary sm" data-a="gzs_form">${ic('plus', 'sm')}Créer un poste</button>`) +
    kpis([kc('Comptes d’agence', all.length, { ico: 'users', sub: S.agencies.length + ' agences' }), kc('Actifs', all.filter(x => x.active && !x.locked).length, { ico: 'check', tone: 'ok' }), kc('Suspendus ou verrouillés', all.filter(x => !x.active || x.locked).length, { ico: 'lock', tone: all.some(x => !x.active || x.locked) ? 'warn' : '' }), kc('Demandes d’accès', pend, { ico: 'shield', tone: pend ? 'warn' : '', sub: 'en attente' })]) +
    `<div class="cx-toolbar gzs-bar"><div class="cx-search inline">${ic('search', 'sm')}<input class="input" placeholder="Nom, matricule, identifiant ou poste" aria-label="Chercher une personne" data-bind="ui.control.gzs.q" data-live value="${esc(g.q || '')}"></div>
      <select class="input sm" aria-label="Agence" data-bind="ui.control.gzs.fa"><option value="all">Toutes les agences</option>${S.agencies.map(a => `<option value="${a.id}" ${fa === a.id ? 'selected' : ''}>${esc(a.name)}${a.closed ? ' (fermée)' : ''}</option>`).join('')}</select>
      <select class="input sm" aria-label="Type de poste" data-bind="ui.control.gzs.ft"><option value="all">Tous les types</option>${GZR_ORDER.map(t => `<option value="${t}" ${ft === t ? 'selected' : ''}>${GZR_TYPES[t].n}</option>`).join('')}</select>
      <span class="tiny">${list.length} sur ${all.length}</span></div>` +
    gzsBoard(sc, list);
};
/* première connexion : changement obligatoire du mot de passe provisoire */
PAGES.a_pwfirst = () => {
  const st = gzsSt(K().email) || {}; const g = G(); const s = gzsSecret();
  return head('Bienvenue ' + esc(String(st.name || '').split(' ')[0]), 'Avant de commencer, remplacez le mot de passe provisoire qui vous a été remis.') +
    `<div class="gzs-first">${panel('Mon accès personnel', `<div class="field"><label for="gzs-pw-l">Identifiant de connexion <span class="muted">(facultatif)</span></label><input id="gzs-pw-l" class="input" autocomplete="username" autocapitalize="none" spellcheck="false" data-bind="ui.control.gzs.me.login" value="${esc(g.me.login || '')}" placeholder="${esc(st.id || '')} reste valable"><small class="cx-lg-help">Vous pourrez toujours vous connecter avec votre matricule ${esc(st.id || '')}.</small></div>
      <div class="field"><label for="gzs-pw-a">Nouveau mot de passe</label><input id="gzs-pw-a" class="input" type="password" autocomplete="new-password" data-bind="ui.control.gzsSecret.a" value="${esc(s.a || '')}"></div>
      <div class="field"><label for="gzs-pw-b">Répétez le mot de passe</label><input id="gzs-pw-b" class="input" type="password" autocomplete="new-password" data-bind="ui.control.gzsSecret.b" value="${esc(s.b || '')}"></div>
      <ul class="cx-lg-list"><li>${ic('check', 'sm')}<span>10 caractères au moins, avec des lettres et des chiffres.</span></li><li>${ic('lock', 'sm')}<span>Ce choix compte comme votre changement personnel unique. Ensuite, un changement passe par votre supérieur.</span></li></ul>
      ${g.meErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(g.meErr)}</div>` : ''}
      <button class="btn primary block" data-a="gzs_pwSet">Enregistrer et commencer</button>`)}</div>`;
};
/* Mon compte › Mes droits : identifiant et mot de passe, changement unique puis demande au supérieur */
function gzsMeHTML() {
  const st = gzsSt(K().email); if (!st) return ''; const g = G(); const s = gzsSecret();
  const last = (S.gzsReq || []).find(r => r.email === st.email);
  const reqState = last ? (last.status === 'pending' ? `<div class="gzs-note">${ic('clock', 'sm')}<span>Demande envoyée à ${esc(gzsBossName(st))} ${when(last.ts)} : en attente de réponse.</span></div>` : last.status === 'no' ? `<div class="gzs-note bad">${ic('alert', 'sm')}<span>Demande refusée par ${esc(last.decidedBy || '')} : « ${esc(last.answer || '')} »</span></div>` : `<div class="gzs-note">${ic('check', 'sm')}<span>Demande acceptée par ${esc(last.decidedBy || '')} : un nouveau mot de passe provisoire vous a été remis.</span></div>`) : '';
  const body = st.selfUsed
    ? `<div class="gzs-used">${ic('lock', 'sm')}<span><b>Changement déjà utilisé : demandez à votre supérieur.</b><span>Vous avez choisi votre accès${st.selfTs ? ' le ' + dmy(st.selfTs) : ''}. Pour un nouveau changement, expliquez la raison à ${esc(gzsBossName(st))}.</span></span></div>${reqState}
      ${last && last.status === 'pending' ? '' : `<div class="field"><label for="gzs-me-why">Demande de changement</label><textarea id="gzs-me-why" class="input" rows="2" data-bind="ui.control.gzs.me.why" placeholder="Ex. mon téléphone a été volé, je dois changer mon mot de passe">${esc(g.me.why || '')}</textarea></div>${g.meErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(g.meErr)}</div>` : ''}<button class="btn dark" data-a="gzs_req">Envoyer la demande à ${esc(gzsBossName(st))}</button>`}`
    : `<p class="tiny">Vous pouvez changer votre identifiant et votre mot de passe <b>une seule fois</b> vous-même. Ensuite, chaque changement passe par ${esc(gzsBossName(st))}.</p>${reqState}
      <div class="field"><label for="gzs-me-c">Mot de passe actuel</label><input id="gzs-me-c" class="input" type="password" autocomplete="current-password" data-bind="ui.control.gzsSecret.c" value="${esc(s.c || '')}"></div>
      <div class="field"><label for="gzs-me-l">Nouvel identifiant <span class="muted">(facultatif)</span></label><input id="gzs-me-l" class="input" autocapitalize="none" spellcheck="false" data-bind="ui.control.gzs.me.login" value="${esc(g.me.login || '')}" placeholder="${esc(st.login || st.id)}"></div>
      <div class="gzs-f2"><div class="field"><label for="gzs-me-a">Nouveau mot de passe</label><input id="gzs-me-a" class="input" type="password" autocomplete="new-password" data-bind="ui.control.gzsSecret.a" value="${esc(s.a || '')}"></div><div class="field"><label for="gzs-me-b">Répétez-le</label><input id="gzs-me-b" class="input" type="password" autocomplete="new-password" data-bind="ui.control.gzsSecret.b" value="${esc(s.b || '')}"></div></div>
      ${g.meErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(g.meErr)}</div>` : ''}<button class="btn primary" data-a="gzs_self">Changer mon accès</button>`;
  return panel('Mon identifiant et mon mot de passe', `<div class="kv"><span>Matricule</span><b class="num">${st.id}</b></div><div class="kv"><span>Identifiant personnel</span><b>${esc(st.login || 'aucun, le matricule suffit')}</b></div><div class="kv"><span>Supérieur direct</span><b>${esc(gzsBossName(st))}</b></div>${body}`, { cls: 'gzs-me' });
}
{
  const r0 = PAGES.a_rights;
  PAGES.a_rights = function () { const h = r0.apply(this, arguments); const i = h.indexOf('<div class="cx-grid'); return i < 0 ? h + gzsMeHTML() : h.slice(0, i) + gzsMeHTML() + h.slice(i); };
  PAGES.a_rights.gzpSec = true;
  /* l'Admin agit dans une agence : l'accueil du directeur */
  const h0 = PAGES.a_home;
  PAGES.a_home = function () { return gzsActing() && typeof GZR_HOME === 'object' && GZR_HOME.dir ? gzsTabs('a_home') + GZR_HOME.dir() : h0.apply(this, arguments); };
  PAGES.a_home.gzpSec = true;
}

/* ---------- 11. agences : créer, modifier, fermer, rouvrir (Admin) ---------- */
const gzsAgId = name => { const b = 'AG-' + (gzsNorm(name).replace(/^agence/, '').slice(0, 3).toUpperCase() || 'NEW'); let id = b, n = 2; while (byId(S.agencies, id)) id = b + n++; return id; };
function gzsAgFormHTML() {
  const g = G(); const a = g.ag; const edit = a.edit && byId(S.agencies, a.edit);
  const cand = (S.staff || []).filter(x => x.active && gzsLvl(gzsT(x.email)) < 4);
  return panel(edit ? 'Modifier l’agence' : 'Nouvelle agence', `<div class="gzs-form">
    <div class="gzs-f2"><div class="field"><label for="gzs-a-name">Nom de l’agence</label><input id="gzs-a-name" class="input" data-bind="ui.control.gzs.ag.name" value="${esc(a.name || '')}" placeholder="Ex. Agence Kalaban Coura"></div>
    <div class="field"><label for="gzs-a-zone">Quartier</label><select id="gzs-a-zone" class="input" data-bind="ui.control.gzs.ag.zone">${Object.keys(ZONES).filter(z => z !== 'default').map(z => `<option value="${z}" ${(a.zone || 'kalaban') === z ? 'selected' : ''}>${esc(zoneName(z))}</option>`).join('')}</select></div></div>
    <div class="gzs-f2"><div class="field"><label for="gzs-a-addr">Adresse</label><input id="gzs-a-addr" class="input" data-bind="ui.control.gzs.ag.address" value="${esc(a.address || '')}" placeholder="Rue, porte, repère"></div>
    <div class="field"><label for="gzs-a-hours">Horaires</label><input id="gzs-a-hours" class="input" data-bind="ui.control.gzs.ag.hours" value="${esc(a.hours || '')}" placeholder="7 h – 21 h"${a.h24 === 'yes' ? ' disabled' : ''}></div></div>
    <div class="field"><span class="gzs-lbl">Ouverture</span>${gzsSeg('h24', a.h24 || 'no', [['no', 'Horaires fixes'], ['yes', 'H24', 'jour et nuit']], 'Ouverture')}</div>
    ${edit ? '' : `<div class="field"><span class="gzs-lbl">Directeur de l’agence</span>${gzsSeg('dmode', a.dmode || 'new', [['new', 'Nouveau compte'], ['old', 'Personne existante']], 'Directeur')}</div>
    ${(a.dmode || 'new') === 'new' ? `<div class="gzs-f2"><div class="field"><label for="gzs-a-dn">Prénom et nom</label><input id="gzs-a-dn" class="input" data-bind="ui.control.gzs.ag.dname" value="${esc(a.dname || '')}"></div><div class="field"><label for="gzs-a-dp">Téléphone</label><input id="gzs-a-dp" class="input num" inputmode="tel" data-bind="ui.control.gzs.ag.dphone" value="${esc(a.dphone || '')}" placeholder="76 12 34 56"></div></div>`
    : `<div class="field"><label for="gzs-a-do">Personne nommée directeur</label><select id="gzs-a-do" class="input" data-bind="ui.control.gzs.ag.dold"><option value="">Choisir…</option>${cand.map(x => `<option value="${x.email}" ${a.dold === x.email ? 'selected' : ''}>${esc(x.name)} · ${esc(GZR_TYPES[gzsT(x.email)].n)} · ${esc(agencyName(x.agency))}</option>`).join('')}</select><small class="cx-lg-help">La personne change d’agence et devient directeur. Son ancienne équipe est rattachée au directeur de son agence.</small></div>`}`}
    ${g.agErr ? `<div class="err" role="alert">${ic('alert', 'sm')}${esc(g.agErr)}</div>` : ''}
    <div class="cx-actions"><button class="btn primary" data-a="gzs_agSave">${edit ? 'Enregistrer l’agence' : ic('plus', 'sm') + 'Créer l’agence'}</button><button class="btn light" data-a="gzs_agCancel">Annuler</button></div></div>`, { cls: 'gzs-formp' });
}
Object.assign(A, {
  k_newAgency: () => { if (!gzsAdmOk()) { denyAccess('Création d’agence'); return commit(); } const g = G(); g.ag = { dmode: 'new', h24: 'no', zone: 'kalaban' }; g.agOpen = true; g.agErr = ''; K().agTab = 'agencies'; commit(); gzsFocus('gzs-a-name'); },
  gzs_agEdit: d => { const a = byId(S.agencies, d.ag); if (!a || !gzsAdmOk()) return; const g = G(); g.ag = { edit: a.id, name: a.name, zone: a.zone, address: a.address || '', hours: a.h24 ? '' : a.hours, h24: a.h24 ? 'yes' : 'no' }; g.agOpen = true; g.agErr = ''; commit(); gzsFocus('gzs-a-name'); },
  gzs_agCancel: () => { const g = G(); g.agOpen = false; g.agErr = ''; commit(); },
  gzs_agSave: () => {
    if (!gzsAdmOk()) { denyAccess('Création d’agence'); return commit(); }
    const g = G(); const a = g.ag; const name = String(a.name || '').trim(); const edit = a.edit && byId(S.agencies, a.edit);
    const fail = (m, fx) => { g.agErr = m; commit(); if (fx) gzsFocus(fx); };
    if (name.length < 4 || name.length > 50) return fail('Donnez un nom d’agence (4 à 50 caractères).', 'gzs-a-name');
    if (S.agencies.some(x => x !== edit && x.name.toLowerCase() === name.toLowerCase())) return fail('Une agence porte déjà ce nom.', 'gzs-a-name');
    const zone = ZONES[a.zone] ? a.zone : 'kalaban'; const h24 = a.h24 === 'yes'; const hours = h24 ? '24 h sur 24' : String(a.hours || '').trim();
    if (!hours) return fail('Indiquez les horaires, ou choisissez H24.', 'gzs-a-hours');
    if (String(a.address || '').trim().length < 4) return fail('Indiquez l’adresse de l’agence.', 'gzs-a-addr');
    if (edit) {
      Object.assign(edit, { name, zone, address: String(a.address).trim(), hours, h24 });
      audit('Agence modifiée', `${name} · ${zoneName(zone)} · ${hours}`); g.agOpen = false; g.agErr = ''; commit(); return toast('control', 'Agence enregistrée');
    }
    let dirO = null, dirOld = null;
    if ((a.dmode || 'new') === 'new') {
      const dn = String(a.dname || '').trim().replace(/\s+/g, ' '); const dp = gzsPhone(a.dphone);
      if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' ’-]{3,60}$/.test(dn) || dn.split(' ').length < 2) return fail('Saisissez le prénom et le nom du directeur.', 'gzs-a-dn');
      if (!dp) return fail('Le téléphone du directeur a 8 chiffres.', 'gzs-a-dp');
      dirO = { name: dn, phone: dp };
    } else { dirOld = gzsSt(a.dold); if (!dirOld) return fail('Choisissez la personne nommée directeur.', 'gzs-a-do'); }
    requireBio('control', `Créer ${name}`, () => {
      const id = gzsAgId(name); const ag = { id, name, zone, address: String(a.address).trim(), manager: dirO ? dirO.name : dirOld.name, agents: 1, phone: '+223 20 22 ' + String(40 + S.agencies.length) + ' ' + String(10 + S.agencies.length * 7).slice(-2), hours, h24, sales: 0, activations: 0, created: now() };
      S.agencies.push(ag);
      if (S.posts) S.posts.push({ id: 'PO-' + id.slice(3) + '-01', agency: id, name: 'Accueil 1', fn: 'accueil', queue: 'accueil', hours: h24 ? '00:00 – 24:00' : '07:00 – 14:00', agentId: null, status: 'active' });
      audit('Agence créée', `${name} · ${zoneName(zone)} · ${hours}`);
      if (dirO) gzsCreate({ type: 'dir', name: dirO.name, phone: dirO.phone, slot: h24 ? 'h24' : 'matin', post: 'Direction', agency: id, chef: '' }, gzsScope());
      else {
        const t0 = gzsT(dirOld.email); if (t0 === 'chef') S.staff.forEach(x => { if (x.chef === dirOld.email) x.chef = ''; });
        Object.assign(dirOld, { agency: id, grade: 'dir', profile: 'lead', post: 'Direction', chef: '', tasks: GZR_TYPES.dir.d }); AGT_GRADE_OF[dirOld.email] = 'dir'; ACCOUNTS[dirOld.email].agency = id;
        audit('Directeur nommé', `${dirOld.name} · ${name}`);
      }
      g.agOpen = false; g.agErr = ''; g.ag = {}; commit(); toast('control', `${name} est créée`);
    });
  },
  gzs_agClose: d => {
    const a = byId(S.agencies, d.ag); if (!a || !gzsAdmOk()) { denyAccess('Fermeture d’agence'); return commit(); }
    const open = !!a.closed;
    requireBio('control', `${open ? 'Rouvrir' : 'Fermer'} ${a.name}`, () => { a.closed = !open; audit(open ? 'Agence rouverte' : 'Agence fermée : connexions de ses agents suspendues', a.name); commit(); toast('control', `${a.name} ${open ? 'rouverte' : 'fermée'}`); });
  },
});
{
  const ag0 = PAGES.d_agencies;
  PAGES.d_agencies = function () {
    let h = ag0.apply(this, arguments); const g = G(); const k = K();
    if ((k.agTab || 'agencies') !== 'agencies') return h;
    let i = 0;
    h = h.replace(/<span class="chip ok">Ouverte<\/span>/g, m => {
      const a = S.agencies[i++]; if (!a) return m;
      const chip = a.closed ? '<span class="chip off">Fermée</span>' : `<span class="chip ok">${a.h24 ? 'Ouverte · H24' : 'Ouverte'}</span>`;
      return !gzsAdmOk() ? chip : chip + `<div class="gzs-agact"><button class="btn light sm" data-a="gzs_act" data-ag="${a.id}">${ic('building', 'sm')}Agir dans cette agence</button><button class="btn light sm" data-a="gzs_agEdit" data-ag="${a.id}">Modifier</button><button class="btn light sm${a.closed ? '' : ' cx-danger'}" data-a="gzs_agClose" data-ag="${a.id}">${a.closed ? 'Rouvrir' : 'Fermer'}</button></div>`;
    });
    if (g.agOpen) { const j = h.indexOf('</header>'); if (j > 0) h = h.slice(0, j + 9) + gzsAgFormHTML() + h.slice(j + 9); }
    return h;
  };
  PAGES.d_agencies.gzpSec = true;
}

/* ---------- 12. coquille : bandeau « mode agence », mot de passe provisoire, garde de page ---------- */
function gzsOnceHTML() {
  const o = GZS_ONCE; if (!o) return '';
  return `<div class="drawer-back cx-modal-back gzs-once-back"><div class="cx-modal gzs-once" role="alertdialog" aria-modal="true" aria-labelledby="gzs-once-h" aria-describedby="gzs-once-d">
    <span class="gzs-once-ic">${ic('lock')}</span>
    <h2 id="gzs-once-h">${o.kind === 'new' ? 'Compte créé : à remettre en main propre' : 'Nouvel accès : à remettre en main propre'}</h2>
    <p id="gzs-once-d">${esc(o.name)} · ${esc(o.post || '')}. Ce mot de passe provisoire s’affiche <b>une seule fois</b>. La personne devra le changer à sa première connexion.</p>
    <dl class="gzs-cred"><div><dt>Matricule</dt><dd class="num">${o.id}</dd></div><div><dt>Adresse de connexion</dt><dd>${esc(o.email)}</dd></div>${o.login ? `<div><dt>Identifiant personnel</dt><dd>${esc(o.login)}</dd></div>` : ''}<div class="pw"><dt>Mot de passe provisoire</dt><dd class="num" data-gzs-pw>${esc(o.pw)}</dd></div></dl>
    <p class="gzs-once-n">${ic('shield', 'sm')}Aucun SMS ni e-mail n’est envoyé. Ne l’écrivez pas sur un papier laissé au poste.</p>
    <div class="cx-actions end"><button class="btn light" data-a="gzs_copy">Copier</button><button class="btn primary" data-a="gzs_onceClose">J’ai remis les identifiants</button></div></div></div>`;
}
/* rcSep (gozen-plus.js) renvoie l'Admin vers d_home hors des pages d_* : pendant le mode agence, la page a_* est conservée */
function gzsKeepPage(fn) {
  const k = K(); let v = k.page;
  Object.defineProperty(k, 'page', { configurable: true, enumerable: true, get: () => v, set: x => { if (gzsActing() && String(v).startsWith('a_') && !String(x).startsWith('a_')) return; v = x; } });
  try { return fn(); } finally { delete k.page; k.page = v; }
}
{
  const rc0 = R.control;
  R.control = function () {
    const k = K(); gzsSync(); G(); gzsSecret();
    if (k.asAgency && (!k.authed || k.role !== 'admin' || !gzsAdmOk() || !byId(S.agencies, k.asAgency))) gzsExit(k, k.authed && k.role === 'admin' ? 'd_home' : null);
    if (gzsActing() && String(k.page || '').startsWith('d_')) { audit('Sortie du mode agence', agencyName(k.asAgency)); gzsExit(k); }
    if (k.authed && k.role !== 'admin' && !k.locked) { const st = gzsSt(k.email); if (st && st.mustChange) k.page = 'a_pwfirst'; else if (k.page === 'a_pwfirst') k.page = 'a_home'; }
    let h = gzsActing() ? gzsKeepPage(() => rc0.apply(this, arguments)) : rc0.apply(this, arguments);
    if (!k.authed) return h;
    if (gzsActing()) {
      const ag = agencyName(k.asAgency);
      h = h.replace(/<div class="cx-space"[\s\S]*?<\/div>/, '');
      h = h.replace('<div class="cx" ', `<div class="cx" data-gzs="act" data-gzr="dir" style="--gzr:${GZR_TYPES.dir.c}" `);
      h = h.replace('<div class="cx-body">', `<div class="cx-body"><div class="gzs-act" role="status">${ic('shield', 'sm')}<span class="grow">Vous agissez comme Admin dans <b>${esc(ag)}</b><span> · chaque action est journalisée à votre nom</span></span><button class="btn sm" data-a="gzs_leave">${ic('back', 'sm')}Revenir à l’administration</button></div>`);
    }
    if (GZS_ONCE) { const i = h.lastIndexOf('</div>'); h = h.slice(0, i) + gzsOnceHTML() + h.slice(i); }
    return h;
  };
}
