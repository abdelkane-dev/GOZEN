/* GOZEN : client API unique. Contrat : docs/backend/api.md · registre : js/api-routes.js (généré).
   api.call('MÉTHODE /chemin/{param}', params, corps, options) → Promise.

   Maquette (config.base = null) :
     - la route doit exister dans le registre, sinon UNKNOWN_ROUTE ;
     - contrôle simulé du public : une route /admin/v1 refuse tout ce qui n'est pas une session admin (et l'audite) ;
     - latence simulée, anti double envoi (même appel en cours → même promesse) ;
     - idempotence des routes 🔁 : même clé + même corps → réponse rejouée, corps différent → IDEMPOTENCY_MISMATCH ;
     - puis délégation aux opérations existantes de ops.js et commit().
   Les opérations d'argent de ops.js (table OPS_API) sont enveloppées ici : même résultat, mais route vérifiée,
   rejeu sans double effet et journal (api.journal()).

   Production : api.configure({ base: 'https://api.gozen.ml' }) et le même appel part au vrai serveur
   (jeton court, rafraîchissement, Idempotency-Key, X-Step-Up). Aucun secret ici. */
'use strict';

const api = (() => {
  const config = { base: null, timeout: 15000, latency: [60, 180], strict: true };
  const REG = (typeof API_ROUTES !== 'undefined' ? API_ROUTES : []).map(([method, path, role, flags, acts]) => ({
    method, path, role, idem: !!(flags & 1), dual: !!(flags & 2), actions: acts ? acts.split(' ') : [],
    re: new RegExp('^' + path.replace(/[.*+^$()|[\]\\]/g, '\\$&').replace(/\{\w+\}/g, '[^/]+') + '$'),
  }));
  const byName = new Map(REG.map((r) => [r.method + ' ' + r.path, r]));
  const find = (method, path) => byName.get(method + ' ' + path) || REG.find((r) => r.method === method && r.re.test(path.replace(/\?.*$/, '')));

  class ApiError extends Error {
    constructor(status, code, message, details) { super(message); this.status = status; this.code = code; this.details = details || {}; }
  }
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
  const sigOf = (v) => { try { return JSON.stringify(v, (k, x) => (typeof x === 'function' ? undefined : x)); } catch (_) { return String(Math.random()); } };

  /* ---------- journal et idempotence (mémoire de la page, jamais dans localStorage) ---------- */
  const LOG = []; const IDEM = new Map(); const SIG_TTL = 1000;
  const log = (e) => { LOG.unshift(Object.assign({ ts: Date.now() }, e)); if (LOG.length > 80) LOG.length = 80; };

  /* ---------- pont synchrone : opérations d'argent de ops.js ---------- */
  const ORIG = {}; let depth = 0;
  function runSync(name, route, key, args, fn) {
    if (depth) return fn(); // déjà dans une opération : même transaction (ex. retenue de 30 % dans la fin de mission)
    const r = route && byName.get(route);
    if (!r) log({ route, op: name, err: 'UNKNOWN_ROUTE' });
    const k = key || route + '|' + sigOf(args);
    const hit = IDEM.get(k);
    if (hit && (key || Date.now() - hit.ts < SIG_TTL)) { log({ route, op: name, key: k, replay: true }); return hit.result; }
    depth++; let res; try { res = fn(); } finally { depth--; }
    if (!(res && res.err)) { IDEM.set(k, { ts: Date.now(), result: res }); if (IDEM.size > 5000) IDEM.delete(IDEM.keys().next().value); } /* mémoire bornée (en production : cache à durée de vie limitée) */
    log({ route, op: name, key: k, ok: !(res && res.err), idem: !!(r && r.idem) });
    return res;
  }
  function bridge() {
    if (typeof OPS_API === 'undefined') return;
    for (const [name, [routeFn, keyFn]] of Object.entries(OPS_API)) {
      const orig = window[name]; if (typeof orig !== 'function' || ORIG[name]) continue;
      ORIG[name] = orig;
      window[name] = function (...args) {
        let route = null, key = null;
        try { route = routeFn(...args); key = keyFn ? keyFn(...args) : null; } catch (_) { /* arguments inattendus : la fonction d'origine décide */ }
        return runSync(name, route, key, args, () => orig.apply(this, args));
      };
    }
  }
  const op = (name) => ORIG[name] || window[name];

  /* ---------- maquette : réponses au format du contrat, par les fonctions de ops.js ---------- */
  const fail = (r) => { if (r && r.err) throw new ApiError(422, r.err === 'insufficient' ? 'ZEN_INSUFFICIENT' : 'BUSINESS_RULE', r.err === 'insufficient' ? `Il vous manque ${r.need} Zen pour cette mission.` : r.err, r.need ? { need: r.need } : {}); return r; };
  const mission = (id) => { const m = byId(S.missions, id); if (!m) throw new ApiError(404, 'NOT_FOUND', 'Mission introuvable.'); return m; };
  const pilotId = () => S.ui.partner.current;
  const HANDLERS = {
    'POST /v1/quotes': (p, b) => quote(b.service, b.from_zone, b.to_zone, b.vehicle, b.promo_code || ''),
    'POST /v1/missions': (p, b) => { const m = op('createOrder')(b); return { mission: m, payment: { id: 'PAY-' + m.id, status: 'paid', method: b.pay } }; },
    'GET /v1/missions/{id}': (p) => ({ mission: mission(p.id), escrow: escrowOf(mission(p.id)) }),
    'POST /v1/missions/{id}/cancel': (p, b) => { const m = mission(p.id); op('cancelMission')(m, 'client', (b && b.reason) || 'Annulée par le client'); return { mission: m, refund: { amount: m.refund, fee_kept: m.refundFee } }; },
    'POST /v1/pilot/missions/{id}/accept': (p) => { const r = fail(op('acceptMission')(p.id, pilotId())); return { mission: r.m, zen_reserved: r.m.zenCost }; },
    'POST /v1/pilot/missions/{id}/stage': (p, b) => { const m = mission(p.id); setStage(m, b.stage); return { mission: m }; },
    'POST /v1/pilot/missions/{id}/complete': (p) => { const m = mission(p.id); if (m.status !== 'at_dest') throw new ApiError(409, 'INVALID_STATE', 'La mission n’est pas arrivée à destination.'); op('completeMission')(m); const e = byId(S.partners, m.partnerId).earn.slice(-1)[0]; return { mission: m, earning: e, zen_consumed: m.zenCost }; },
    'POST /v1/pilot/missions/{id}/cancel': (p, b) => { const m = mission(p.id); op('cancelMission')(m, 'pilote', (b && b.reason) || ''); return { mission: m }; },
    'POST /admin/v1/missions/{id}/cancel': (p, b) => { const m = mission(p.id); op('cancelMission')(m, 'GOZEN', b.reason); return { mission: m, refund: { amount: m.refund } }; },
    'POST /v1/pilot/zen/purchases': (p, b) => { const k = byId(S.settings.packs, b.pack_id); if (!k) throw new ApiError(404, 'NOT_FOUND', 'Pack introuvable.'); return { purchase: op('creditZen')(pilotId(), k, b.method, null, b.ref) }; },
    'POST /agent/v1/zen/sales': (p, b) => { const k = byId(S.settings.packs, b.pack_id); if (!k) throw new ApiError(404, 'NOT_FOUND', 'Pack introuvable.'); return { sale: op('creditZen')(b.pilot_id, k, b.method, b.by || 'Agent', b.ref) }; },
    'GET /v1/pilot/wallet': () => { const x = byId(S.partners, pilotId()); return { zen: x.zen, reserved: x.reserved, available: zenAvail(x) }; },
    'GET /v1/pilot/debts': () => ({ total_left: debtLeft(pilotId()), hold_rate_bps: PENALTY_HOLD * 10000, items: debtsOf(pilotId()) }),
    'POST /v1/pilot/payouts': (p, b) => ({ payout: fail(op('requestPayout')(pilotId(), b.amount, b.method)).x }),
    'POST /v1/pilot/debts/repayments': (p, b) => { fail(op('debtRepay')(pilotId(), b.amount, b.method)); return { repayment: { amount: b.amount }, total_left: debtLeft(pilotId()) }; },
    'POST /admin/v1/pilots/{id}/penalties': (p, b) => ({ penalty: op('pilotPenalty')(p.id, b.amount, b.ref, b.months, b.reason, b.by) }),
  };

  /* ---------- contrôle du public (simulé ; le vrai contrôle est sur le serveur) ---------- */
  function gate(r) {
    const k = S.ui.control;
    if (r.path.startsWith('/admin/') && r.role !== 'public' && !(k.authed && k.role === 'admin')) {
      audit('Tentative d’accès refusée : ' + r.method + ' ' + r.path, 'API admin');
      throw new ApiError(403, 'FORBIDDEN', 'Accès réservé à l’administration.');
    }
    if (r.path.startsWith('/agent/') && r.role !== 'public' && !k.authed) throw new ApiError(401, 'UNAUTHENTICATED', 'Session agent requise.');
  }

  /* ---------- mode serveur ---------- */
  let access = null, refreshing = null;
  const refresh = (pfx) => (refreshing ||= fetch(config.base + pfx + '/auth/refresh', { method: 'POST', credentials: 'include' })
    .then((x) => (x.ok ? x.json() : null)).then((j) => { access = j && j.access_token; return !!access; }).catch(() => false).finally(() => { refreshing = null; }));
  async function http(method, path, query, body, o, retry = true) {
    const url = new URL(config.base + path);
    Object.entries(query || {}).forEach(([k, v]) => { if (v != null && v !== '') url.searchParams.set(k, v); });
    const headers = { Accept: 'application/json', 'Accept-Language': 'fr' };
    if (body != null) headers['Content-Type'] = 'application/json';
    if (access) headers.Authorization = 'Bearer ' + access;
    if (o.idem) headers['Idempotency-Key'] = o.idem;
    if (o.stepUp) headers['X-Step-Up'] = o.stepUp;
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), config.timeout);
    let res;
    try { res = await fetch(url, { method, headers, body: body != null ? JSON.stringify(body) : undefined, credentials: 'include', signal: ctl.signal }); }
    catch (x) { throw new ApiError(0, x.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK', 'Connexion impossible. Vérifiez votre réseau.'); }
    finally { clearTimeout(tm); }
    const pfx = path.startsWith('/admin/') ? '/admin/v1' : path.startsWith('/agent/') ? '/agent/v1' : '/v1';
    if (res.status === 401 && retry && await refresh(pfx)) return http(method, path, query, body, o, false);
    const txt = await res.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (_) { j = null; }
    if (!res.ok) { const e = (j && j.error) || {}; throw new ApiError(res.status, e.code || 'HTTP_' + res.status, e.message || 'Service indisponible. Réessayez plus tard.', e.details); }
    return j;
  }

  /* ---------- appel public ---------- */
  const inflight = new Map();
  function call(route, params = {}, body = null, o = {}) {
    const [method, tpl] = String(route).trim().split(/\s+/);
    const r = byName.get(method + ' ' + tpl);
    if (!r && config.strict) return Promise.reject(new ApiError(0, 'UNKNOWN_ROUTE', `Route absente du contrat : ${route} (docs/backend/api.md)`));
    let path;
    try { path = tpl.replace(/\{(\w+)\}/g, (_, k) => { if (params[k] == null) throw new ApiError(0, 'MISSING_PARAM', `Paramètre manquant : ${k}`); return encodeURIComponent(params[k]); }); }
    catch (e) { return Promise.reject(e); }
    const bodySig = sigOf(body);
    const idem = r && r.idem ? (o.idem || method + ' ' + path + '|' + bodySig) : null;
    if (idem && IDEM.has(idem)) {
      const hit = IDEM.get(idem);
      if (hit.body !== undefined && hit.body !== bodySig) return Promise.reject(new ApiError(409, 'IDEMPOTENCY_MISMATCH', 'Cette clé a déjà servi pour une autre demande.'));
      if (o.idem || Date.now() - hit.ts < SIG_TTL) { log({ route: method + ' ' + tpl, key: idem, replay: true }); return Promise.resolve(hit.result); }
    }
    const sig = method + ' ' + path + '|' + bodySig;
    if (r && r.method !== 'GET' && inflight.has(sig)) return inflight.get(sig); // anti double envoi
    const run = async () => {
      if (config.base) return http(method, path, params.query, body, { idem: idem ? (o.idem || uuid()) : null, stepUp: o.stepUp });
      if (r) gate(r);
      const [a, b] = config.latency; await new Promise((ok) => setTimeout(ok, a + Math.random() * (b - a)));
      const h = HANDLERS[method + ' ' + tpl];
      if (!h) throw new ApiError(501, 'NOT_MOCKED', `Route du contrat non simulée dans la maquette : ${route}`);
      depth++; let out; try { out = h(params, body || {}); } finally { depth--; }
      commit();
      return out;
    };
    const pr = run().then((out) => { if (idem) IDEM.set(idem, { ts: Date.now(), body: bodySig, result: out }); log({ route: method + ' ' + tpl, key: idem, ok: true }); return out; },
      (e) => { log({ route: method + ' ' + tpl, ok: false, err: e.code }); throw e; });
    if (r && r.method !== 'GET') { inflight.set(sig, pr); pr.then(() => inflight.delete(sig), () => inflight.delete(sig)); }
    return pr;
  }

  bridge();
  return Object.freeze({
    call, ApiError, newIdemKey: uuid,
    configure: (x) => Object.assign(config, x || {}),
    isMock: () => !config.base,
    setToken: (t) => { access = t || null; },
    routes: () => REG.map(({ re, ...x }) => x),
    lookup: (method, path) => { const r = find(method, path); return r ? (({ re, ...x }) => x)(r) : null; },
    routesFor: (action) => REG.filter((r) => r.actions.includes(action)).map((r) => r.method + ' ' + r.path),
    journal: () => LOG.slice(),
    simulated: () => Object.keys(HANDLERS),
    message: (e) => (e && e.message) || 'Service indisponible. Réessayez plus tard.',
  });
})();
