'use strict';
/* GOZEN · Argent : finances Admin, paie versée sur le compte personnel, panneaux « en ligne ». Chargé après fest.js : surcharge les fonctions finales. */
/* GOZEN */

/* ---------- petits outils ---------- */
const gzmPl = (n, one, many) => fmt(n) + ' ' + (n > 1 ? many : one); /* français : 0 et 1 au singulier */
const gzmHash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const gzmCompact = v => { const a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace('.0', '').replace('.', ',') + ' M' : a >= 1e3 ? Math.round(v / 1e3) + ' k' : String(Math.round(v)); };
const gzmNice = max => { const p = Math.pow(10, Math.floor(Math.log10(max / 3))); const m = max / 3 / p; const s = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; return s; };

/* compte personnel de l'agent (renseigné dans sa fiche) : on ne montre jamais le numéro entier */
function gzmAcct(email) {
  const x = (S.staff || []).find(s => s.email === email) || {}; const h = gzmHash(email);
  const kind = (x.payAccount && x.payAccount.kind) || ['Orange Money', 'Moov Money', 'Wave', 'Compte bancaire'][h % 4];
  const n = String(1000 + (h % 9000)); const tail = x.payAccount && x.payAccount.tail ? x.payAccount.tail : (kind === 'Compte bancaire' ? n : n.slice(0, 2) + ' ' + n.slice(2));
  return { kind, tail, label: kind + ' ·· ' + tail };
}

/* ======================================================================
   1. Admin › Argent › Résultats : « Gains et pertes de GOZEN »
   ====================================================================== */
const GZM_BUCKETS = per => {
  const D = GZP_DAY, fm = (t, o) => new Date(t).toLocaleDateString('fr-FR', o).replace('.', '');
  if (per === 'day' || per === 'week') { const n = per === 'day' ? 14 : 7; return [...Array(n)].map((_, i) => { const a = n - 1 - i, t = now() - a * D; return { a, n: 1, l: per === 'week' ? fm(t, { weekday: 'short' }).slice(0, 3) : fm(t, { day: 'numeric', month: 'short' }), full: fm(t, { weekday: 'long', day: 'numeric', month: 'long' }) }; }); }
  if (per === 'month') return [...Array(10)].map((_, i) => { const a = (9 - i) * 3, t = now() - a * D; return { a, n: 3, l: fm(t, { day: 'numeric', month: 'short' }), full: 'Du ' + fm(t - 2 * D, { day: 'numeric', month: 'long' }) + ' au ' + fm(t, { day: 'numeric', month: 'long' }) }; });
  return [...Array(12)].map((_, i) => { const a = (11 - i) * 30, t = now() - a * D; return { a, n: 30, l: fm(t, { month: 'short' }).slice(0, 4), full: fm(t, { month: 'long', year: 'numeric' }) }; });
};

/* graphique : gagné et dépensé dans le temps (aire douce + ligne), montants exacts au survol */
function gzmChart(per) {
  const rows = GZM_BUCKETS(per).map(b => Object.assign(gzpFinSum(b.a, b.n), { l: b.l, full: b.full }));
  const W = 1000, H = 270, L = 58, R = 14, T = 14, B = 30, iw = W - L - R, ih = H - T - B;
  const peak = Math.max(...rows.map(r => Math.max(r.g, r.p)), 1); const step = gzmNice(peak * 1.05); const top = Math.ceil(peak * 1.05 / step) * step;
  const X = i => L + (rows.length === 1 ? iw / 2 : (i + .5) * iw / rows.length), Y = v => T + ih - (v / top) * ih;
  const ticks = []; for (let v = 0; v <= top + 1; v += step) ticks.push(v);
  const grid = ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gzm-gl${v === 0 ? ' z' : ''}"/><text x="${L - 10}" y="${Y(v) + 4}" text-anchor="end" class="gzm-tk">${v ? gzmCompact(v) : '0'}</text>`).join('');
  const pts = k => rows.map((r, i) => `${X(i).toFixed(1)},${Y(r[k]).toFixed(1)}`);
  const gp = pts('g'), pp = pts('p');
  const area = `M${X(0).toFixed(1)},${Y(0)} L${gp.join(' L')} L${X(rows.length - 1).toFixed(1)},${Y(0)}Z`;
  const dots = rows.length <= 14 ? rows.map((r, i) => `<circle cx="${X(i)}" cy="${Y(r.g)}" r="3.5" class="gzm-dg"/><circle cx="${X(i)}" cy="${Y(r.p)}" r="3.5" class="gzm-dp"/>`).join('') : '';
  const xl = rows.map((r, i) => `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="gzm-tk">${esc(r.l)}</text>`).join('');
  const hit = rows.map((r, i) => { const w = iw / rows.length; return `<g class="gzm-hit"><rect x="${X(i) - w / 2}" y="${T}" width="${w}" height="${ih}"><title>${esc(r.full)} : gagné ${fcfa(r.g)} · dépensé ${fcfa(r.p)} · reste ${r.net < 0 ? '−' : ''}${fcfa(Math.abs(r.net))}</title></rect><line x1="${X(i)}" x2="${X(i)}" y1="${T}" y2="${T + ih}"/></g>`; }).join('');
  const tot = rows.reduce((a, r) => ({ g: a.g + r.g, p: a.p + r.p }), { g: 0, p: 0 });
  return `<figure class="gzm-chart"><div class="gzm-leg"><span><i class="g"></i>Ce que GOZEN gagne</span><span><i class="p"></i>Ce que GOZEN dépense</span></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Courbes de ce que GOZEN gagne et dépense sur la période. Total affiché : gagné ${fcfa(tot.g)}, dépensé ${fcfa(tot.p)} (données simulées)">${grid}<path d="${area}" class="gzm-area"/><polyline points="${gp.join(' ')}" class="gzm-lg"/><polyline points="${pp.join(' ')}" class="gzm-lp"/>${dots}${xl}${hit}</svg></figure>`;
}

function gzmFinPanel() {
  const per = GZP_PER[K().finPer] ? K().finPer : 'month'; const P = GZP_PER[per];
  const cur = gzpFinSum(0, P.n), prev = gzpFinSum(P.n, P.n); const diff = cur.net - prev.net; const G = cur.gains, L = cur.loss;
  const com = S.settings.commission || .1;
  const mk = (lbl, why, v, neg, max) => `<li><div class="gzm-row"><span class="gzm-rl"><b>${lbl}</b><small>${why}</small></span><b class="num ${neg ? 'out' : 'in'}">${neg ? '−' : '+'}${fcfa(v)}</b></div><i class="gzm-bar ${neg ? 'p' : 'g'}" aria-hidden="true" style="--w:${max ? Math.max(2, Math.round(v * 100 / max)) : 0}%"></i></li>`;
  const gains = [['Commission sur chaque course', `GOZEN garde ${Math.round(com * 100)} F sur 100 F du prix : ${fmt(Math.round(1300 * com))} F sur une course de 1 300 F`, G.com], ['Frais express', `${fmt(S.settings.urgentFee || 500)} F payés par le client pour une livraison prioritaire`, G.express], ['Publicités sponsorisées', 'Annonces locales validées par l’Admin, payées par jour', G.ads || 0]];
  const loss = [['Codes promo', 'Réductions payées par GOZEN : le pilote touche le prix entier', L.promo], ['Défis du mois et parrainage', 'Courses offertes aux clients fidèles, 1 000 F par ami invité', L.goals + L.invite], ['Cadeaux du classement', 'Moto, Zen et bons pour les meilleurs pilotes du mois', L.prizes], ['Frais LigdiCash', 'Sur les achats de Zen des pilotes (les frais des courses sont payés par le pilote)', L.ligdi],
    ['Remboursements et gestes', 'Litiges gagnés par le client, payés par GOZEN', L.refund], ['Salaires des agents', `${(S.staff || []).filter(x => x.active).length} agents, payés chaque mois sur leur compte personnel`, L.staff], ['Agences', `Loyer et électricité de ${S.agencies.length} agences`, L.rent], ['Serveurs, SMS et cartes', 'Fonctionnement de l’application', L.tech]];
  const gMax = Math.max(...gains.map(x => x[2]), 1), lMax = Math.max(...loss.map(x => x[2]), 1);
  const u = v => cur.rides ? Math.round(v / cur.rides) : 0;
  const seg = Object.entries({ day: 'Jour', week: 'Semaine', month: 'Mois', year: 'Année' }).map(([k, l]) => `<button role="radio" aria-checked="${per === k}" aria-pressed="${per === k}" data-a="k_finPer" data-v="${k}">${l}</button>`).join('');
  return `<section class="cx-panel gzm-fin"><div class="gzm-fin-h"><div><h2>Gains et pertes de GOZEN</h2><p>${P.l} · ${gzmPl(cur.rides, 'course ou livraison', 'courses et livraisons')}</p></div><div class="seg sm" role="radiogroup" aria-label="Période">${seg}</div></div>
    <div class="gzm-kpis">
      <div class="gzm-k"><span class="gzm-k-l"><i class="dot c"></i>Argent payé par les clients</span><b class="num">${fcfa(cur.volume)}</b><small>Le pilote en garde la plus grande partie</small></div>
      <div class="gzm-k"><span class="gzm-k-l"><i class="dot g"></i>Ce que GOZEN a gagné</span><b class="num in">${fcfa(cur.g)}</b><small>Commissions, frais express et publicités</small></div>
      <div class="gzm-k res ${cur.net >= 0 ? 'ok' : 'bad'}"><span class="gzm-k-l"><i class="dot r"></i>Ce qu’il reste après dépenses</span><b class="num">${cur.net < 0 ? '−' : ''}${fcfa(Math.abs(cur.net))}</b><small>${fcfa(Math.abs(diff))} de ${diff >= 0 ? 'plus' : 'moins'} que ${P.prev}<br>Après ${fcfa(cur.p).replace(/ /g, '\u00a0')} de dépenses</small></div>
    </div>
    ${gzmChart(per)}
    <div class="gzm-cols">
      <div class="gzm-col"><div class="gzm-col-h"><h3>Ce que GOZEN gagne</h3><b class="num in">+${fcfa(cur.g)}</b></div><ul>${gains.map(x => mk(x[0], x[1], x[2], 0, gMax)).join('')}</ul><div class="gzm-eq"><div><span>Gagné</span><b class="num in">+${fcfa(cur.g)}</b></div><div><span>Dépensé</span><b class="num out">−${fcfa(cur.p)}</b></div><div class="t"><span>Il reste à GOZEN</span><b class="num ${cur.net >= 0 ? 'in' : 'out'}">${cur.net < 0 ? '−' : ''}${fcfa(Math.abs(cur.net))}</b></div></div></div>
      <div class="gzm-col"><div class="gzm-col-h"><h3>Ce que GOZEN dépense</h3><b class="num out">−${fcfa(cur.p)}</b></div><ul>${loss.map(x => mk(x[0], x[1], x[2], 1, lMax)).join('')}</ul></div>
    </div>
    <div class="gzm-unit"><b>Sur une course moyenne de ${fmt(u(cur.volume))} F</b><span>le pilote garde <b class="num">${fmt(u(cur.volume - cur.g + G.express))} F</b></span><span>GOZEN gagne <b class="num in">${fmt(u(cur.g))} F</b></span><span>GOZEN dépense <b class="num out">${fmt(u(cur.p))} F</b></span><span>il reste <b class="num">${fmt(u(cur.net))} F</b></span></div>
    <p class="gzm-note">${ic('wallet', 'sm')}<span><b>Ventes de Zen : ${fcfa(cur.zen)} encaissés.</b> Cet argent n’est pas encore gagné : il appartient aux pilotes tant que leurs Zen ne sont pas utilisés. Il devient un gain (la commission) à chaque course faite.</span></p>
    ${ecoForm(cur)}<p class="cx-note">Maquette · données simulées, calculées avec les vrais tarifs, la vraie commission, les vrais codes promo, défis et cadeaux, et les hypothèses ci-dessus.</p></section>`;
}

/* repère l'ancienne section dans le HTML rendu et la remplace (aucune section imbriquée dedans) */
function gzmSwap(h, startRe, endTag, repl) {
  const m = startRe.exec(h); if (!m) return null; const s = m.index; const e = h.indexOf(endTag, s); if (e < 0) return null;
  return h.slice(0, s) + repl + h.slice(e + endTag.length);
}
{
  const base = PAGES.d_finance;
  PAGES.d_finance = function () {
    const h = base.apply(this, arguments); let out = null;
    try { out = gzmSwap(h, /<section class="cx-panel gzp-fin">/, '</section>', gzmFinPanel()); } catch (e) { out = null; }
    return out == null ? h : out;
  };
}

/* ======================================================================
   2. Panneaux « en ligne » : titre, pastilles claires, carte bien cadrée
   ====================================================================== */
const gzmPills = (online, busy, tail) => `<div class="gzm-pills" role="status"><span class="gzm-pill ok"><i aria-hidden="true"></i><b class="num">${fmt(online)}</b> ${online > 1 ? 'pilotes en ligne' : 'pilote en ligne'}</span><span class="gzm-pill"><b class="num">${fmt(busy)}</b> ${busy > 1 ? 'courses en cours' : 'course en cours'}</span>${tail || ''}</div>`;
{
  const adm = PAGES.d_home;
  PAGES.d_home = function () {
    const h = adm.apply(this, arguments);
    const re = /<section class="cx-panel cx-mapcard"><div class="cx-ph"><h2>Flotte en temps réel<\/h2><div class="cx-ph-r"><span class="cx-live"><i><\/i>(\d+) trajets? actifs?<\/span>(<button class="cx-link"[^>]*>)[^<]*(<\/button>)<\/div><\/div>/;
    return h.replace(re, (all, n, b1, b2) => {
      const online = fleetPool().filter(p => p.online).length;
      return `<section class="cx-panel cx-mapcard gzm-live"><div class="cx-ph gzm-ph"><div class="gzm-ph-t"><h2>Flotte en temps réel</h2>${gzmPills(online, +n)}</div>${b1}Ouvrir la carte${b2}</div>`;
    });
  };
  const ag = PAGES.a_home;
  PAGES.a_home = function () {
    const h = ag.apply(this, arguments);
    const re = /<section class="cx-panel ?"><div class="cx-ph"><h2>Votre secteur<\/h2><div class="cx-ph-r"><span class="cx-live"><i><\/i>\d+ en ligne<\/span><\/div><\/div>/;
    return h.replace(re, () => {
      const scope = K().role === 'admin' ? null : K().agency; const pool = fleetPool().filter(p => !scope || p.agency === scope);
      const online = pool.filter(p => p.online).length, busy = pool.filter(p => activeOf(p.id)).length;
      return `<section class="cx-panel gzm-live"><div class="cx-ph gzm-ph"><div class="gzm-ph-t"><h2>Votre secteur</h2>${gzmPills(online, busy)}</div></div>`;
    });
  };
}

/* ======================================================================
   3. Salaire des agents : versé sur le compte personnel (plus de portefeuille GOZEN)
   ====================================================================== */
const gzmMonthName = d => d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
function gzmPayroll(email) {
  const x = (S.staff || []).find(s => s.email === email); const amount = TR_SALARY[x && x.profile] || 130000; const acct = gzmAcct(email); const T = trState(); const d0 = new Date(now());
  const hist = [];
  for (const [key, p] of Object.entries(T.pay)) if (key.endsWith(':' + email)) { const [y, m] = key.split(':')[0].split('-').map(Number); hist.push({ ts: p.ts, month: gzmMonthName(new Date(y, m - 1, 1)), amount: p.amount, acct: p.acct || acct.label }); }
  for (let i = 1; i <= 3; i++) { const d = new Date(d0.getFullYear(), d0.getMonth() - i, 28, 10, 0); const key = d.toISOString().slice(0, 7); if (!hist.some(r => r.month === gzmMonthName(new Date(d.getFullYear(), d.getMonth(), 1)))) hist.push({ ts: +d, month: gzmMonthName(new Date(d.getFullYear(), d.getMonth(), 1)), amount, acct: acct.label, seed: key }); }
  hist.sort((a, b) => b.ts - a.ts);
  const paidNow = !!T.pay[trMonth() + ':' + email]; const next = new Date(d0.getFullYear(), d0.getMonth() + (paidNow ? 1 : 0), 28);
  return { amount, acct, hist, paidNow, next };
}
PAGES.a_wallet = () => {
  const k = K(); const W = gzmPayroll(k.email); const nm = (currentActor() || {}).name || '';
  const nextTxt = W.next.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  return head('Mon salaire', 'Votre paie est versée directement sur votre compte personnel', demoNote) +
    `<section class="cx-panel gzm-pay"><div class="gzm-pay-hero"><span class="gzm-pay-ic">${ic('cash')}</span><div class="grow"><span class="gzm-pay-eyebrow">Prochain versement</span><b class="num gzm-pay-amt">${fcfa(W.amount)}</b><p>Prévu autour du ${nextTxt}${W.paidNow ? ' · la paie de ce mois est déjà versée' : ''}</p></div>
      <div class="gzm-pay-to"><span>Versé sur votre compte personnel</span><b>${esc(W.acct.label)}</b><small>Compte renseigné dans votre fiche${nm ? ', ' + esc(nm) : ''}</small></div></div>
      <p class="gzm-pay-info">${ic('shield', 'sm')}<span>GOZEN ne garde aucun solde à votre nom. Pour changer de compte de versement, demandez à l’administration.</span></p></section>` +
    panel('Salaires versés', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Paie de</th><th>Compte de destination</th><th class="r">Montant</th><th>Statut</th></tr></thead><tbody>${W.hist.map(r => `<tr><td class="num nw">${dmy(r.ts)}</td><td>${esc(r.month)}</td><td>${esc(r.acct)}</td><td class="r num"><b>${fcfa(r.amount)}</b></td><td><span class="chip ok">Versé</span></td></tr>`).join('')}</tbody></table></div>`, { flush: true });
};

/* retrait de l'ancien portefeuille agent : l'action reste connue (routes API) mais ne fait rien et n'apparaît plus */
Object.assign(A, { k_awWithdraw: () => { toast('control', 'Il n’y a plus de retrait : la paie arrive directement sur votre compte personnel.', 'info'); } });

/* paie versée par l'Admin : directement sur le compte personnel de l'agent */
Object.assign(A, {
  k_trPay: d => {
    if (K().role !== 'admin') { denyAccess('Paie des agents'); commit(); return; }
    const x = (S.staff || []).find(s => s.email === d.e); if (!x) return; const a = TR_SALARY[x.profile] || 130000; const nm = ACCOUNTS[x.email]?.name || x.email; const ac = gzmAcct(x.email);
    requireBio('control', `Verser ${fcfa(a)} à ${nm} · ${ac.label}`, () => {
      trState().pay[trMonth() + ':' + x.email] = { ts: now(), amount: a, acct: ac.label };
      trLog('Paie ' + nm, 'Compte personnel de l’agent', 'Revenus GOZEN', a); audit(`Paie versée sur le compte personnel : ${fcfa(a)}`, nm); commit(); toast('control', `${fcfa(a)} versés sur le compte personnel de ${nm}`);
    });
  },
  k_trPayAll: () => {
    if (K().role !== 'admin') { denyAccess('Paie des agents'); commit(); return; }
    const T = trState(); const list = (S.staff || []).filter(x => x.active && !T.pay[trMonth() + ':' + x.email]); const tot = list.reduce((s, x) => s + (TR_SALARY[x.profile] || 130000), 0);
    requireBio('control', `Verser la paie à ${gzmPl(list.length, 'agent', 'agents')} · ${fcfa(tot)}`, () => {
      for (const x of list) T.pay[trMonth() + ':' + x.email] = { ts: now(), amount: TR_SALARY[x.profile] || 130000, acct: gzmAcct(x.email).label };
      trLog(`Paie de ${trMonthName()} · ${gzmPl(list.length, 'agent', 'agents')}`, 'Comptes personnels des agents', 'Revenus GOZEN', tot); audit(`Paie versée sur les comptes personnels de ${gzmPl(list.length, 'agent', 'agents')} : ${fcfa(tot)}`, 'Trésorerie'); commit(); toast('control', `Paie versée : ${fcfa(tot)}`);
    });
  },
});

/* Admin › Trésorerie et paie : libellés « versé sur le compte personnel de l'agent » + colonne du compte */
{
  const tr = PAGES.d_treasury;
  PAGES.d_treasury = function () {
    let h = tr.apply(this, arguments);
    h = h.replace(/Portefeuilles agents?/g, 'Comptes personnels des agents').replace(/Gains des pilotes et paie des agents, retirables via LigdiCash\./g, 'Gains des pilotes, retirables via LigdiCash. La paie des agents ne passe pas par GOZEN : elle est versée sur leur compte personnel.')
      .replace(/\bPortefeuilles\b/g, 'Portefeuilles des pilotes').replace(/Payer tous les agents/g, 'Verser la paie à tous les agents').replace(/>Payer<\/button>/g, '>Verser</button>').replace(/>Paie du mois · /g, '>Paie du mois (versée sur le compte personnel) · ').replace(/\bPayé (\d)/g, 'Versé le $1');
    /* tableau de la paie : ajoute le compte de destination de chaque agent */
    const names = new Map((S.staff || []).map(s => [s.name, s.email]));
    const a = h.indexOf('<th>Agent</th>'); if (a < 0) return h; const e = h.indexOf('</table>', a); if (e < 0) return h;
    let seg = h.slice(a, e).replace('<th>Agent</th>', '<th>Agent et compte personnel</th>').replace(/<tr><td><b>([^<]+)<\/b><\/td>/g, (all, n) => { const em = names.get(n.replace(/&amp;/g, '&')); return em ? `<tr><td><b>${n}</b><small class="muted" style="display:block">${esc(gzmAcct(em).label)}</small></td>` : all; });
    return h.slice(0, a) + seg + h.slice(e);
  };
}

/* navigation et aide clavier : « Mon salaire » */
(() => {
  const ren = l => { if (Array.isArray(l)) for (const it of l) { if (Array.isArray(it) && it[0] === 'a_wallet' && typeof it[2] === 'string') it[2] = 'Mon salaire'; else if (Array.isArray(it)) ren(it); } };
  try { if (typeof AGENT_NAV !== 'undefined') ren(AGENT_NAV); if (typeof AGENT_GROUPS !== 'undefined') for (const g of AGENT_GROUPS) ren(g[1]); if (typeof KEYS_HELP !== 'undefined') for (const r of KEYS_HELP) if (r[1] === 'Portefeuille ou trésorerie') r[1] = 'Mon salaire ou trésorerie'; } catch (e) { /* navigation facultative */ }
})();
