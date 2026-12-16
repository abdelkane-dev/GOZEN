// Audit GOZEN « aucun bouton mort » (lecture seule : ne modifie rien dans le dépôt).
// 1) statique : tous les data-a="..." de js/*.js et index.html comparés aux actions A définies (Object.assign(A,{...}) ou A.x = ...).
//    Les data-a construits dynamiquement (${...}) sont comptés à part et vérifiés en navigateur.
// 2) navigateur : ?app=client|partner|control|admin, session forcée « connectée » (comme tools/captures.js),
//    parcours des écrans principaux, chaque [data-a] visible doit avoir une fonction dans A.
// 3) erreurs de console / de page comptées (hors tuiles de carte, polices, tunnel).
// Usage : node tools/audit-front.mjs [url=http://localhost:8000/]   (serveur : python3 -m http.server 8000)
// Code de sortie : 1 s'il y a des boutons morts, 0 sinon.
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const URL_ = process.argv[2] || 'http://localhost:8000/';

// ---------- 1. Analyse statique ----------
const files = readdirSync(join(root, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f).concat('index.html');
const src = Object.fromEntries(files.map((f) => [f, readFileSync(join(root, f), 'utf8')]));

const defined = new Set();
for (const [f, t] of Object.entries(src)) {
  if (!f.endsWith('.js')) continue;
  for (const m of t.matchAll(/^\s*A\.([A-Za-z_]\w*)\s*=/gm)) defined.add(m[1]);
  // blocs Object.assign(A, { ... }) : on lit les clés de profondeur 1 (guillemets et gabarits neutralisés)
  let from = 0, at;
  while ((at = t.indexOf('Object.assign(A', from)) !== -1) {
    const open = t.indexOf('{', at); let depth = 0, i = open, q = null, key = '';
    const clean = [];
    for (; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '\\') i++; else if (c === q) q = null; if (depth === 1 && q === null) clean.push('"'); continue; }
      if (c === '"' || c === "'" || c === '`') { q = c; continue; }
      if (c === '/' && t[i + 1] === '/') { while (t[i] !== '\n' && i < t.length) i++; clean.push('\n'); continue; }
      if (c === '{' || c === '(' || c === '[') depth++;
      if (c === '}' || c === ')' || c === ']') { depth--; if (depth === 0) break; }
      if (depth === 1) clean.push(c);
    }
    const flat = clean.join('');
    for (const m of flat.matchAll(/(?:^|[,{]\s*)(?:async\s+)?([A-Za-z_]\w*)\s*(?::|\()/g)) defined.add(m[1]);
    from = i;
  }
}

// filet de sécurité : clés d'actions en début de ligne (le lecteur de blocs peut se perdre dans des gabarits imbriqués)
for (const [f, t] of Object.entries(src)) if (f.endsWith('.js')) for (const m of t.matchAll(/^  (?:async\s+)?([a-z]\w*)\s*(?::\s*(?:async\s*)?(?:\(|\w+\s*=>|function)|\()/gm)) defined.add(m[1]);
defined.add('noop'); // traité à part dans core.js (clic sans effet voulu)

const used = new Map(); let dynamic = 0; const dynSites = [];
for (const [f, t] of Object.entries(src)) {
  t.split('\n').forEach((line, n) => {
    if (/^\s*(\/\/|\/\*|\*)/.test(line) || /^const A = \{\}/.test(line)) return;
    for (const m of line.matchAll(/data-a=(["'])(.*?)\1/g)) {
      const v = m[2];
      if (v.includes('${')) { dynamic++; dynSites.push(`${f}:${n + 1}`); continue; }
      if (!used.has(v)) used.set(v, []);
      used.get(v).push(`${f}:${n + 1}`);
    }
  });
}
const staticDead = [...used].filter(([k]) => !defined.has(k));

// ---------- 2. Navigateur ----------
const LC = `const u=C(); u.current='C-01'; u.authed=true; u.locked=false; u.screen='home'; u.sheet=null;`;
const LP = `const u=PU(); u.current='P-01'; u.authed=true; u.locked=false; u.screen='home'; u.sheet=null;`;
const LK = (role, email, ag, page) => `Object.assign(K(),{authed:true,locked:false,role:'${role}',portal:'${role === 'admin' ? 'admin' : 'agent'}',agency:'${ag}',email:'${email}',page:'${page}',sheet:null,bell:false,navOpen:false});`;
const ADM = (p) => LK('admin', 'k.keita@gozen.ml', 'AG-ACI', p);
const AG = (p) => LK('agent', 'awa.traore@gozen.ml', 'AG-ACI', p);
const cs = (s, extra = '') => `${LC} C().screen='${s}'; ${extra}`;
const ps = (s, extra = '') => `${LP} PU().screen='${s}'; ${extra}`;

const SCEN = {
  client: [
    ['bienvenue', `C().authed=false; C().screen='welcome'`], ['connexion', `C().authed=false; C().screen='login'`],
    ['otp', `C().authed=false; C().auth.phone='76 12 34 56'; C().screen='otp'`], ['inscription', `C().authed=false; C().signup={first:'',last:''}; C().screen='signup'`],
    ['verrou', `${LC} C().locked=true`],
    ...['home', 'services', 'orders', 'addresses', 'loyalty', 'profile', 'notifs', 'wallet'].map((s) => [s, cs(s)]),
    ['commande-1', `${LC} A.c_start({svc:'colis'}); C().draft.to='badalabougou'; C().draft.recName='Awa'; C().draft.recPhone='70 11 22 33'; C().draft.step=1;`],
    ...[3, 5, 7, 8].map((n) => ['commande-' + n, `${LC} A.c_start({svc:'colis'}); C().draft.to='badalabougou'; C().draft.recName='Awa'; C().draft.recPhone='70 11 22 33'; C().draft.step=${n};`]),
    ['suivi', `${LC} const m=S.missions.find(m=>m.clientId==='C-01'&&m.status==='done'); C().active=m.id; C().screen='track';`],
    ...['menu', 'support', 'settings', 'payments', 'topup', 'zenhelp', 'pid', 'pemerg', 'psec', 'pdev', 'plog', 'privacy', 'pref', 'pbiz', 'pstats', 'plegal', 'pphoto'].map((t) => ['feuille-' + t, cs('profile', `C().sheet={type:'${t}'}`)]),
    ['profil-infos', cs('profile', `A.c_pOpen()`)], ['code-pin', cs('profile', `A.c_pinOpen()`)],
  ],
  partner: [
    ['connexion', `PU().authed=false; PU().screen='login'`], ['otp', `PU().authed=false; PU().auth.phone='76 45 12 08'; PU().screen='otp'`],
    ...[1, 3, 5, 7, 9].map((i) => ['inscription-' + i, `PU().authed=false; A.p_startOb(); PU().ob.step=${i}`]),
    ['verrou', `${LP} PU().locked=true`],
    ...['home', 'missions', 'wallet', 'earnings', 'progress', 'vehicles', 'dossier', 'profile', 'notifs', 'availability', 'pinfo', 'ppay', 'pperf', 'ptrain', 'psec', 'ppriv', 'phelp'].map((s) => [s, ps(s)]),
    ['detail-mission', ps('missions', `PU().sheet={type:'detail',id:S.missions.find(m=>m.status==='open').id}`)],
    ['refus-mission', ps('missions', `PU().sheet={type:'decline',id:S.missions.find(m=>m.status==='open').id}`)],
    ['achat', ps('wallet', `PU().sheet={type:'buy'}`)], ['retrait', ps('earnings', `PU().sheet={type:'payout'}`)],
    ['dette', ps('earnings', `PU().sheet={type:'debtpay'}`)],
    ['course', `${LP} const m=S.missions.find(m=>m.status==='open'); acceptMission(m.id,'P-01'); PU().screen='exec';`],
    ['course-livraison', `${LP} const m=S.missions.find(m=>m.status==='open'); acceptMission(m.id,'P-01'); PU().screen='exec'; setStage(S.missions.find(m=>m.partnerId==='P-01'&&m.status==='accepted'),'at_dest')`],
    ['dossier-doc', ps('dossier', `A.p_docOpen({k:'casier'}); A.p_docPhoto()`)],
  ],
  control: [
    ['connexion', `K().authed=false; K().portal='agent'; K().login={email:'',pass:'',totp:'',step:1};`],
    ...['a_home', 'a_desk', 'a_ops', 'a_cash', 'a_zen', 'a_dossiers', 'a_onboard', 'a_motos', 'a_tickets', 'a_disputes', 'a_wallet', 'a_guide'].map((p) => [p, AG(p)]),
    ['a_fiche-client', `${AG('a_fiche')} K().fiche={t:'client',id:'C-03'};`], ['a_fiche-partenaire', `${AG('a_fiche')} K().fiche={t:'partner',id:'P-01'};`],
    ['a_outil', `${AG('a_fiche')} K().fiche={t:'client',id:'C-03'}; A.k_tOpen({act:'refund'});`],
  ],
  admin: [
    ['connexion', `K().authed=false; K().portal='admin'; K().login={email:'',pass:'',totp:'',step:1};`],
    ...['d_home', 'd_fleet', 'd_missions', 'd_users', 'd_staff', 'd_agencies', 'd_finance', 'd_pricing', 'd_analytics', 'd_notifs', 'd_security', 'd_treasury', 'd_disputes', 'd_approvals', 'd_agents', 'd_audit', 'd_guide'].map((p) => [p, ADM(p)]),
    ['d_agences-postes', `${ADM('d_agencies')} K().agTab='posts';`], ['d_poste-form', `${ADM('d_agencies')} K().agTab='posts'; A.k_postOpen({});`],
    ['d_fiche', `${ADM('d_fiche')} K().fiche={t:'partner',id:'P-01'};`], ['d_mission-tiroir', `${ADM('d_missions')} K().sheet={type:'mission',id:S.missions[0].id}`],
    ['d_litige', `${ADM('d_disputes')} K().sheet={type:'dispute',id:S.disputes[0].id}`],
  ],
};

const IGN = /tile|cartocdn|openstreetmap|fonts\.g|ERR_TUNNEL|ERR_NAME|ERR_INTERNET|Failed to load resource/;
const b = await chromium.launch();
const dead = new Map(); const errs = []; let pages = 0, checked = 0; const setupFail = [];
for (const [app, list] of Object.entries(SCEN)) {
  const desktop = app === 'control' || app === 'admin';
  const ctx = await b.newContext({ viewport: desktop ? { width: 1440, height: 900 } : { width: 390, height: 844 }, isMobile: !desktop, hasTouch: !desktop, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(`${app}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !IGN.test(m.text())) errs.push(`${app} console: ${m.text().slice(0, 120)}`); });
  await p.goto(`${URL_}?app=${app}`); await p.waitForTimeout(700);
  if (!desktop) await p.evaluate(`S.ui.view='${app}'; typeof renderStage==='function' && renderStage()`).catch(() => {});
  else await p.evaluate(`S.ui.view='control'; typeof renderStage==='function' && renderStage()`).catch(() => {});
  for (const [name, setup] of list) {
    try { await p.evaluate(`(()=>{${setup}})(); commit();`); } catch (e) { setupFail.push(`${app}/${name}: ${e.message.split('\n')[0]}`); continue; }
    await p.waitForTimeout(350);
    const res = await p.evaluate(() => [...document.querySelectorAll('[data-a]')].filter((el) => {
      const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest('[hidden]');
    }).map((el) => ({ a: el.dataset.a, t: (el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40), ok: (typeof A[el.dataset.a] === 'function' || el.dataset.a === 'noop') })));
    pages++;
    for (const r of res) { checked++; if (!r.ok) { const k = r.a; if (!dead.has(k)) dead.set(k, []); dead.get(k).push(`${app}/${name} « ${r.t} »`); } }
  }
  await ctx.close();
}
await b.close();

// ---------- 3. Rapport ----------
const locate = (a) => (used.get(a) || ['(dynamique)']).slice(0, 3).join(', ');
console.log(`GOZEN audit-front : ${used.size} data-a statiques (${defined.size} actions A définies), ${dynamic} dynamiques ; ${pages} écrans parcourus, ${checked} boutons visibles vérifiés.`);
if (staticDead.length) { console.log(`Statique : ${staticDead.length} sans A.xxx`); staticDead.forEach(([k, w]) => console.log(`  - ${k} @ ${w.slice(0, 3).join(', ')}`)); }
if (dead.size) { console.log(`Navigateur : ${dead.size} bouton(s) mort(s)`); for (const [k, w] of dead) console.log(`  - ${k} @ ${locate(k)} ; vu dans ${[...new Set(w)].slice(0, 3).join(' | ')}`); }
if (setupFail.length) console.log(`Écrans non atteints (${setupFail.length}) :\n  ` + setupFail.join('\n  '));
const ue = [...new Set(errs)];
console.log(`Erreurs console/page : ${errs.length}${ue.length ? ' (distinctes : ' + ue.length + ')' : ''}`);
ue.slice(0, 8).forEach((e) => console.log('  - ' + e));
const bad = staticDead.length + dead.size;
console.log(bad ? `RÉSULTAT : ${bad} bouton(s) mort(s)` : 'RÉSULTAT : aucun bouton mort');
process.exit(bad ? 1 : 0);
