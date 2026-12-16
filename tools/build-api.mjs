// GOZEN : génère le registre des routes à partir du contrat docs/backend/api.md (source unique).
// Sorties :
//   js/api-routes.js            → API_ROUTES, lu par js/api.js (contrôle des routes, rôles, idempotence)
//   docs/backend/openapi.json   → OpenAPI 3.1 pour l'équipe serveur (Swagger, génération, tests)
//   docs/backend/couverture.md  → chaque action data-a de la maquette et la route qui la sert
//   docs/backend/ecrans-vers-api.md → bloc généré entre <!-- actions:debut --> et <!-- actions:fin -->
// Usage : node tools/build-api.mjs [--strict]   (à relancer après chaque modification de api.md ou d'une action)
//   --strict : code de sortie 1 s'il reste une action non couverte (pour la CI).
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = (f) => readFileSync(join(root, f), 'utf8');
const md = rd('docs/backend/api.md');
const fail = (msg) => { console.error('build-api : ' + msg); process.exit(1); };

/* ---------- 1. Lecture du contrat ---------- */
const METHODS = /^(GET|POST|PUT|PATCH|DELETE)$/;
const ticks = (s) => [...s.matchAll(/`([^`]+)`/g)].map((x) => x[1]);
const routes = []; const local = new Map(); let section = ''; let inLocal = false;
md.split('\n').forEach((line, n) => {
  const h = line.match(/^## (.+)$/);
  if (h) { inLocal = /^Actions locales/i.test(h[1]); section = h[1].replace(/^\d+\.\s*/, '').trim(); return; }
  if (inLocal) {
    const li = line.match(/^- \*\*(.+?)\*\*[^:]*:\s*(.+)$/);
    if (li) for (const a of ticks(li[2])) local.set(a, li[1].replace(/\s*\(.*\)$/, ''));
    return;
  }
  if (!/^\|\s*(GET|POST|PUT|PATCH|DELETE)\s*\|/.test(line)) return;
  // cellules séparées par « | » non échappé ; le contrat n'en met pas dans les cellules
  const cells = line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim());
  if (cells.length !== 7) fail(`api.md ligne ${n + 1} : 7 colonnes attendues, ${cells.length} trouvées.`);
  const [method, pathCell, role, body, out, errors, acts] = cells;
  if (!METHODS.test(method)) fail(`api.md ligne ${n + 1} : méthode inconnue ${method}.`);
  const path = (pathCell.match(/`([^`]+)`/) || [])[1];
  if (!path || !path.startsWith('/')) fail(`api.md ligne ${n + 1} : chemin manquant.`);
  routes.push({
    method, path, section, line: n + 1,
    role: role.replace(/`/g, ''),
    idem: pathCell.includes('🔁'), dual: pathCell.includes('🔐'),
    body: body.replace(/`/g, ''), out: out.replace(/`/g, ''), errors: errors.replace(/`/g, ''),
    actions: [...new Set(ticks(acts))],
  });
});
if (!routes.length) fail('aucune route lue dans api.md.');
const seen = new Set();
for (const r of routes) { const k = r.method + ' ' + r.path; if (seen.has(k)) fail(`route en double : ${k} (ligne ${r.line}).`); seen.add(k); }
// règles du contrat vérifiées à la construction
for (const r of routes) {
  if (r.path.startsWith('/admin/') && !/^(admin|public)/.test(r.role)) fail(`${r.method} ${r.path} : une route admin doit avoir un rôle admin (trouvé ${r.role}).`);
  if (r.path.startsWith('/admin/') && /agent/.test(r.role)) fail(`${r.method} ${r.path} : un agent ne peut pas être autorisé sur une route admin.`);
  if (r.path.startsWith('/agent/') && /^admin/.test(r.role)) fail(`${r.method} ${r.path} : rôle admin sur une route agent.`);
}

/* ---------- 2. Actions de la maquette (registre A et data-a de js/*.js) ---------- */
const files = readdirSync(join(root, 'js')).filter((f) => f.endsWith('.js') && !/^api(-routes)?\.js$/.test(f)).map((f) => 'js/' + f).concat('index.html');
const src = Object.fromEntries(files.map((f) => [f, rd(f)]));
const where = new Map(); // action → fichiers
const add = (a, f) => { if (!where.has(a)) where.set(a, new Set()); where.get(a).add(f.replace(/^js\//, '')); };
for (const [f, t] of Object.entries(src)) {
  if (f.endsWith('.js')) {
    for (const m of t.matchAll(/^\s*A\.([A-Za-z_]\w*)\s*=/gm)) add(m[1], f);
    // blocs Object.assign(A, { ... }) : clés de profondeur 1 (chaînes et gabarits neutralisés), même lecture que tools/audit-front.mjs
    let from = 0, at;
    while ((at = t.indexOf('Object.assign(A', from)) !== -1) {
      const open = t.indexOf('{', at); let depth = 0, i = open, q = null; const clean = [];
      for (; i < t.length; i++) {
        const c = t[i];
        if (q) { if (c === '\\') i++; else if (c === q) q = null; if (depth === 1 && q === null) clean.push('"'); continue; }
        if (c === '"' || c === "'" || c === '`') { q = c; continue; }
        if (c === '/' && t[i + 1] === '/') { while (t[i] !== '\n' && i < t.length) i++; clean.push('\n'); continue; }
        if (c === '{' || c === '(' || c === '[') depth++;
        if (c === '}' || c === ')' || c === ']') { depth--; if (depth === 0) break; }
        if (depth === 1) clean.push(c);
      }
      for (const m of clean.join('').matchAll(/(?:^|[,{]\s*)(?:async\s+)?([A-Za-z_]\w*)\s*(?::|\()/g)) add(m[1], f);
      from = i;
    }
    for (const m of t.matchAll(/^  (?:async\s+)?([a-z]\w*)\s*(?::\s*(?:async\s*)?(?:\(|\w+\s*=>|function)|\()/gm)) if (/^(c|p|k)_|^(bio|fs|fx|fest|lock|unlock|mark|theme|alt|view|os|reset|store)/.test(m[1])) add(m[1], f);
  }
  t.split('\n').forEach((l) => {
    if (/^\s*(\/\/|\/\*|\*)/.test(l) || /^const A = \{\}/.test(l)) return;
    for (const m of l.matchAll(/data-a=(["'])(.*?)\1/g)) {
      if (!m[2].includes('${')) add(m[2], f);
      else for (const x of m[2].matchAll(/[?:]\s*'([A-Za-z_]\w*)'/g)) add(x[1], f); // data-a="${cond ? 'k_a' : 'k_b'}"
    }
  });
}
const actions = [...where.keys()].sort();
const routeOf = new Map();
for (const r of routes) for (const a of r.actions) { if (!routeOf.has(a)) routeOf.set(a, []); routeOf.get(a).push(r); }
const uncovered = actions.filter((a) => !routeOf.has(a) && !local.has(a));
const stale = [...new Set([...routeOf.keys(), ...local.keys()])].filter((a) => !where.has(a)).sort();

/* ---------- 3. js/api-routes.js ---------- */
const compact = routes.map((r) => [r.method, r.path, r.role, (r.idem ? 1 : 0) | (r.dual ? 2 : 0), r.actions.join(' ')]);
writeFileSync(join(root, 'js/api-routes.js'), `/* GOZEN : registre des routes de l'API (FICHIER GÉNÉRÉ, ne pas modifier à la main).
   Source : docs/backend/api.md · Générateur : node tools/build-api.mjs · ${routes.length} routes.
   Entrée : [méthode, chemin, rôle, drapeaux (1 = Idempotency-Key obligatoire, 2 = double validation), actions data-a servies]. */
'use strict';
const API_ROUTES = Object.freeze(${JSON.stringify(compact).replace(/\],\[/g, '],\n[')});
`);

/* ---------- 4. docs/backend/openapi.json ---------- */
const opIds = new Set();
const paths = {};
const SERVERS = {
  app: [{ url: 'https://api.gozen.ml', description: 'Client et Pilote (domaine à confirmer)' }],
  agent: [{ url: 'https://agent-api.gozen.ml', description: 'GOZEN Agent (domaine à confirmer)' }],
  admin: [{ url: 'https://admin-api.gozen.ml', description: 'GOZEN Admin, appareils enrôlés seulement (domaine à confirmer)' }],
};
const scope = (p) => (p.startsWith('/admin/') ? 'admin' : p.startsWith('/agent/') ? 'agent' : 'app');
for (const r of routes) {
  const p = r.path.replace(/\?.*$/, '');
  const params = [...p.matchAll(/\{(\w+)\}/g)].map((x) => ({ name: x[1], in: 'path', required: true, schema: { type: 'string' } }));
  if (r.idem) params.push({ $ref: '#/components/parameters/IdempotencyKey' });
  if (/X-Step-Up/.test(r.body)) params.push({ $ref: '#/components/parameters/StepUp' });
  let id = (r.method.toLowerCase() + p.replace(/\{(\w+)\}/g, 'By_$1').replace(/[^a-zA-Z0-9]+/g, '_')).replace(/_+$/, '');
  while (opIds.has(id)) id += '_';
  opIds.add(id);
  const code = /^202\b/.test(r.out) ? '202' : /^201\b/.test(r.out) ? '201' : /^204\b/.test(r.out) ? '204' : '200';
  const responses = { [code]: { description: r.out.slice(0, 400) || 'OK' } };
  if (code !== '204' && code !== '202') responses[code].content = { 'application/json': { schema: { type: 'object' } } };
  if (r.dual && code !== '202') responses['202'] = { $ref: '#/components/responses/ApprovalPending' };
  responses.default = { $ref: '#/components/responses/Error' };
  const op = {
    tags: [r.section],
    summary: `${r.method} ${p}`,
    description: [`Rôle : ${r.role}`, r.body && r.body !== '—' ? `Entrée : ${r.body}` : '', `Sortie : ${r.out}`, r.errors && r.errors !== '—' ? `Erreurs : ${r.errors}` : '', r.idem ? 'Idempotente : en-tête Idempotency-Key obligatoire.' : '', r.dual ? 'Double validation au-delà du seuil (202 + approval_id).' : ''].filter(Boolean).join('\n\n'),
    operationId: id,
    'x-role': r.role,
    'x-idempotent': r.idem,
    'x-dual-approval': r.dual,
    'x-actions': r.actions,
    responses,
  };
  if (params.length) op.parameters = params;
  if (r.role === 'public') op.security = [];
  if (r.role === 'system') op.security = [{ webhookSignature: [] }];
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method) && r.body && r.body !== '—' && !/^\?/.test(r.body)) {
    const multipart = /multipart/.test(r.body);
    op.requestBody = { required: r.method !== 'DELETE', description: r.body, content: { [multipart ? 'multipart/form-data' : 'application/json']: { schema: { type: 'object' } } } };
  }
  const item = (paths[p] = paths[p] || {});
  if (!item.servers && scope(p) !== 'app') item.servers = SERVERS[scope(p)];
  item[r.method.toLowerCase()] = op;
}
const openapi = {
  openapi: '3.1.0',
  info: { title: 'GOZEN API', version: '1.0.0-draft', description: 'Généré depuis docs/backend/api.md (node tools/build-api.mjs). Montants en entiers FCFA, dates ISO 8601 UTC, pagination { items, next_cursor }. Trois publics : /v1 (Client, Pilote), /agent/v1 (GOZEN Agent), /admin/v1 (GOZEN Admin).' },
  servers: SERVERS.app,
  security: [{ bearer: [] }],
  tags: [...new Set(routes.map((r) => r.section))].map((name) => ({ name })),
  paths,
  components: {
    securitySchemes: {
      bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Jeton d\'accès court ; audience app, agent ou admin.' },
      webhookSignature: { type: 'apiKey', in: 'header', name: 'X-Signature', description: 'HMAC-SHA256 du corps brut avec le secret LigdiCash, plus horodatage (5 min de tolérance).' },
    },
    parameters: {
      IdempotencyKey: { name: 'Idempotency-Key', in: 'header', required: true, schema: { type: 'string', format: 'uuid' }, description: 'Même clé et même corps : même réponse rejouée. Corps différent : 409 IDEMPOTENCY_MISMATCH.' },
      StepUp: { name: 'X-Step-Up', in: 'header', required: true, schema: { type: 'string' }, description: 'Jeton de re-confirmation (biométrie ou PIN), 60 s, un seul usage.' },
    },
    schemas: {
      Error: { type: 'object', required: ['error'], properties: { error: { type: 'object', required: ['code', 'message'], properties: { code: { type: 'string' }, message: { type: 'string' }, field: { type: ['string', 'null'] }, details: { type: 'object' } } } } },
      Approval: { type: 'object', required: ['approval_id', 'status'], properties: { approval_id: { type: 'string' }, status: { type: 'string', enum: ['pending'] } } },
    },
    responses: {
      Error: { description: 'Erreur au format commun', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
      ApprovalPending: { description: 'Double validation requise : action en attente d\'une seconde signature', content: { 'application/json': { schema: { $ref: '#/components/schemas/Approval' } } } },
    },
  },
};
// contrôle de cohérence : chaque {param} du chemin est déclaré une fois
for (const [p, item] of Object.entries(paths)) for (const [m, op] of Object.entries(item)) {
  if (m === 'servers') continue;
  const names = (op.parameters || []).filter((x) => x.in === 'path').map((x) => x.name);
  const want = [...p.matchAll(/\{(\w+)\}/g)].map((x) => x[1]);
  if (names.join() !== want.join()) fail(`openapi : paramètres de chemin incohérents pour ${m.toUpperCase()} ${p}`);
}
writeFileSync(join(root, 'docs/backend/openapi.json'), JSON.stringify(openapi, null, 2) + '\n');

/* ---------- 5. docs/backend/couverture.md ---------- */
const fmtR = (r) => `\`${r.method} ${r.path}\`${r.idem ? ' 🔁' : ''}${r.dual ? ' 🔐' : ''}`;
const cell = (a) => (routeOf.has(a) ? routeOf.get(a).map(fmtR).join('<br>') : '') + (local.has(a) ? (routeOf.has(a) ? '<br>' : '') + `locale, sans serveur (${local.get(a).toLowerCase()})` : '') || '**non couverte**';
const byFile = {};
for (const a of actions) for (const f of where.get(a)) (byFile[f] = byFile[f] || []).push(a);
const nLocalOnly = actions.filter((a) => !routeOf.has(a) && local.has(a)).length;
const cov = [
  '# Couverture : actions de la maquette → routes de l\'API', '',
  `Fichier généré par \`node tools/build-api.mjs\` depuis \`api.md\` et \`js/*.js\`. Ne pas modifier à la main.`, '',
  `- Routes du contrat : **${routes.length}** (${routes.filter((r) => r.idem).length} idempotentes 🔁, ${routes.filter((r) => r.dual).length} en double validation 🔐).`,
  `- Routes par public : ${routes.filter((r) => scope(r.path) === 'app').length} Client et Pilote, ${routes.filter((r) => scope(r.path) === 'agent').length} Agent, ${routes.filter((r) => scope(r.path) === 'admin').length} Admin.`,
  `- Actions \`data-a\` trouvées dans la maquette : **${actions.length}**.`,
  `- Servies par au moins une route : **${actions.filter((a) => routeOf.has(a)).length}** · locales, sans serveur seulement : **${nLocalOnly}** · **non couvertes : ${uncovered.length}**.`, '',
];
if (uncovered.length) cov.push('## Actions non couvertes (à ajouter dans api.md)', '', uncovered.map((a) => `\`${a}\` (${[...where.get(a)].join(', ')})`).join(', '), '');
if (stale.length) cov.push('## Actions citées dans api.md mais absentes du code', '', 'À retirer du contrat ou à vérifier (action renommée ?) : ' + stale.map((a) => `\`${a}\``).join(', '), '');
for (const f of Object.keys(byFile).sort()) {
  cov.push(`## ${f}`, '', '| Action | Route ou traitement |', '|---|---|');
  for (const a of byFile[f]) cov.push(`| \`${a}\` | ${cell(a)} |`);
  cov.push('');
}
cov.push('## Routes sans action de la maquette', '', 'Appelées au chargement d\'un écran, par le système (webhooks, tâches) ou prévues pour la production :', '');
cov.push(routes.filter((r) => !r.actions.length).map(fmtR).join(' · '), '');
writeFileSync(join(root, 'docs/backend/couverture.md'), cov.join('\n'));

/* ---------- 6. bloc généré de ecrans-vers-api.md ---------- */
const evPath = join(root, 'docs/backend/ecrans-vers-api.md');
if (existsSync(evPath)) {
  const ev = readFileSync(evPath, 'utf8');
  const A0 = '<!-- actions:debut -->', A1 = '<!-- actions:fin -->';
  const i0 = ev.indexOf(A0), i1 = ev.indexOf(A1);
  if (i0 !== -1 && i1 > i0) {
    const APP = { 'client.js': 'Client', 'partner.js': 'Pilote', 'control.js': 'Agent et Admin', 'control-tools.js': 'Agent et Admin (outils)', 'control-money.js': 'Admin (trésorerie) et Agent (portefeuille)', 'fest.js': 'Admin (décor de fête)', 'sec.js': 'Toutes (sécurité)', 'finish-rules.js': 'Toutes (réglages)', 'main.js': 'Studio de présentation', 'core.js': 'Toutes', 'index.html': 'Studio de présentation' };
    const blk = [A0, '', `_Bloc généré par \`node tools/build-api.mjs\` : ${actions.length} actions, ${uncovered.length} non couverte(s)._`, ''];
    for (const f of Object.keys(byFile).sort()) {
      blk.push(`### ${f} · ${APP[f] || ''}`.trim(), '', '| Action `data-a` | Route appelée |', '|---|---|');
      for (const a of byFile[f]) blk.push(`| \`${a}\` | ${cell(a)} |`);
      blk.push('');
    }
    blk.push(A1);
    writeFileSync(evPath, ev.slice(0, i0) + blk.join('\n') + ev.slice(i1 + A1.length));
  }
}

console.log(`${routes.length} routes · ${routes.filter((r) => r.idem).length} idempotentes · ${routes.filter((r) => r.dual).length} en double validation · ${actions.length} actions, ${uncovered.length} non couverte(s)${stale.length ? ` · ${stale.length} action(s) du contrat absente(s) du code : ${stale.join(', ')}` : ''}`);
if (uncovered.length) { console.warn('Actions non couvertes : ' + uncovered.join(', ')); if (process.argv.includes('--strict')) process.exit(1); }
