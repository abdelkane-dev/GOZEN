/* GOZEN — décor de fête (réglé par l'admin seulement, appliqué à tout le monde : Client, Pilote, Agent, Admin).
   Règles reprises de SELLTIK et adaptées à l'identité GOZEN :
   - l'expérience d'abord : le décor n'est jamais devant le contenu ni un bouton, ne capte aucun clic, garde le contraste AA ;
   - guirlande dans sa propre bande, sous l'en-tête (téléphone) ou sous le logo de la barre de gauche (Agent, Admin) ;
   - décor des cartes en filigrane derrière le contenu, givre sur le bord haut des grandes cartes à Noël ;
   - ambiance (flocons, confettis, étoiles, lumières) derrière le contenu, seulement sur les écrans calmes :
     jamais pendant une feuille ouverte, une saisie, le suivi d'une course, un paiement ou la biométrie ;
   - trois intensités : discret (rien ne bouge), normal, festif ; mouvement en transform/opacity, coupé si le téléphone le demande.
   Le décor est porté par <html data-fest data-fxi data-fxa> et par les classes que les rendus produisent ;
   aucun nœud n'est ajouté à la main dans les zones rendues par morphdom. */
'use strict';

/* ---------- les fêtes ---------- */
// c : couleurs (principale, secondaire, accent) · g : guirlande · fx : ambiance · fixed : même date chaque année
const FESTS = {
  noel: { l: 'Noël', hi: 'Joyeux Noël', c: ['#B3123A', '#16794A', '#E2B34A'], g: 'lights', fx: 'snow', fixed: true, from: '2026-12-15', to: '2026-12-26', msg: 'Joyeux Noël de la part de toute l’équipe GOZEN' },
  nouvelan: { l: 'Nouvel An', hi: 'Bonne année 2027', c: ['#941F32', '#D9A441', '#F4E3B5'], g: 'baubles', fx: 'sparkle', fixed: true, from: '2026-12-27', to: '2027-01-03', msg: 'Bonne année 2027 ! Merci de rouler avec GOZEN' },
  korite: { l: 'Korité', hi: 'Bonne fête de Korité', c: ['#0E7A4B', '#D9A441', '#F6E7B8'], g: 'crescents', fx: 'stars', from: '2027-03-09', to: '2027-03-12', msg: 'Bonne fête de Korité à vous et à vos proches' },
  tabaski: { l: 'Tabaski', hi: 'Bonne fête de Tabaski', c: ['#0E7A4B', '#D9A441', '#F6E7B8'], g: 'stars', fx: 'motes', from: '2027-05-15', to: '2027-05-19', msg: 'Bonne fête de Tabaski, Barka Da Salla' },
  maouloud: { l: 'Maouloud', hi: 'Bonne fête de Maouloud', c: ['#1F6F5C', '#D9A441', '#F6E7B8'], g: 'lanterns', fx: 'motes', from: '2027-08-13', to: '2027-08-16', msg: 'Bonne fête de Maouloud' },
  independance: { l: 'Fête de l’Indépendance', hi: 'Bonne fête de l’Indépendance', c: ['#14B53A', '#FCD116', '#CE1126'], g: 'bunting', fx: 'confetti', fixed: true, from: '2027-09-20', to: '2027-09-23', msg: 'Bonne fête de l’Indépendance du Mali, 22 septembre' },
};
const FEST_SUB = { client: 'GOZEN vous accompagne pendant les fêtes : courses, livraisons et achats.', partner: 'Merci pour chaque mission. Bonne route et prudence pendant les fêtes.' };
const FEST_LEVELS = [['discret', 'Discret', 'Guirlande, décor des cartes et carte de vœux. Rien ne bouge.'], ['normal', 'Normal', 'Ajoute une légère ambiance animée derrière le contenu, sur les écrans calmes.'], ['festif', 'Festif', 'Ambiance plus riche sur deux couches, lumières qui scintillent davantage.']];
const FEST_MODES = [['auto', 'Automatique', 'Le décor change tout seul aux dates du calendrier.'], ['off', 'Désactivé', 'Aucun décor, même pendant les fêtes.'], ['force', 'Forcer une fête', 'Pour un lancement, une campagne ou une démonstration.']];
// écrans calmes où l'ambiance est permise (jamais : commande, paiement, suivi, feuilles, biométrie, saisie)
const FX_CALM = { client: ['home', 'profile', 'orders', 'addresses', 'loyalty', 'notifs'], partner: ['home', 'profile', 'earnings', 'progress', 'notifs'] };

/* ---------- réglage (stocké dans S, partagé par toutes les apps) ---------- */
function festDefaults() {
  return { mode: 'off', force: 'noel', level: 'normal', dates: Object.fromEntries(Object.entries(FESTS).map(([k, f]) => [k, [f.from, f.to]])), msg: Object.fromEntries(Object.entries(FESTS).map(([k, f]) => [k, f.msg])) };
}
function festNorm(c) {
  const d = festDefaults(); c = c || {};
  if (FESTS[c.mode]) { c.force = c.mode; c.mode = 'force'; } // ancien format : mode = clé de la fête
  if (!['auto', 'off', 'force'].includes(c.mode)) c.mode = 'off';
  if (!c.v2) { c.mode = 'off'; c.v2 = 1; } /* 20/12/2026 : décor coupé par défaut ; l'Admin le rallume dans Réglages › Fêtes */
  if (!FESTS[c.force]) c.force = 'noel';
  if (!['discret', 'normal', 'festif'].includes(c.level)) c.level = 'normal';
  c.dates = Object.assign(d.dates, c.dates || {}); c.msg = Object.assign(d.msg, c.msg || {});
  delete c.hidden; return c;
}
const festCfg = () => (S.fest = festNorm(S.fest));
const festClone = c => JSON.parse(JSON.stringify(c));
const isoDay = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function festIn(k, c, day) {
  const [a, b] = c.dates[k] || []; if (!a || !b) return false;
  if (!FESTS[k].fixed) return a <= day && day <= b;
  const md = day.slice(5), fa = a.slice(5), fb = b.slice(5); // fête à date fixe : revient chaque année
  return fa <= fb ? md >= fa && md <= fb : md >= fa || md <= fb;
}
function festActive(c = festCfg(), day = isoDay(new Date())) {
  if (c.mode === 'off') return null;
  if (c.mode === 'force') return c.force;
  return Object.keys(FESTS).find(k => festIn(k, c, day)) || null;
}
const festMsg = (k, c) => ((c.msg[k] || '').trim() || FESTS[k].msg);
const dShort = iso => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };

/* ---------- couleurs : contraste AA calculé ---------- */
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const rgbHex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
const lumOf = h => { const c = hexRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const onWhite = h => 1.05 / (lumOf(h) + 0.05);
const mixHex = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * t)); };
// assombrit une couleur jusqu'à un contraste suffisant avec un texte blanc (AA : 4,5)
function deepen(h, target = 5) { let t = 0, c = h; while (onWhite(c) < target && t < 0.9) { t += 0.04; c = mixHex(h, '#14080C', t); } return c; }

/* ---------- motifs SVG (guillemets doubles uniquement : ils passent dans url('…')) ---------- */
const FXP = {
  flake: c => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9.5 3.8 12 6.3l2.5-2.5M9.5 20.2 12 17.7l2.5 2.5M3 10.4l3.4.9-.9 3.4M21 13.6l-3.4-.9.9-3.4"/></svg>`,
  star4: c => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${c}"><path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12C7 11 11 7 12 0z"/></svg>`,
  star5: c => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${c}"><path d="m12 1.8 2.7 6.6 7 .6-5.3 4.6 1.6 6.9L12 16.8l-6 3.7 1.6-6.9L2.3 9l7-.6z"/></svg>`,
  star8: c => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${c}"><path d="M5.2 5.2h13.6v13.6H5.2z"/><path d="M12 2.4 21.6 12 12 21.6 2.4 12z"/></svg>`,
  crescent: c => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${c}"><path d="M14.5 2.5a9.5 9.5 0 1 0 7 16A8.2 8.2 0 0 1 14.5 2.5z"/></svg>`,
};
const fxInner = svg => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const fxAttrs = svg => (svg.match(/^<svg([^>]*)>/) || ['', ''])[1].replace(/\s(xmlns|viewBox|width|height|opacity)="[^"]*"/g, '');
const place = (svg, x, y, s, rot = 0, op = 1) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot}) translate(${(-s / 2).toFixed(1)} ${(-s / 2).toFixed(1)}) scale(${(s / 24).toFixed(3)})" opacity="${op}"${fxAttrs(svg)}>${fxInner(svg)}</g>`;
const uri = svg => `url('data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}')`;
// suite pseudo-aléatoire stable : le même décor à chaque affichage
const fxRng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- guirlande : une arche de 200 px, répétée sur toute la largeur (même espacement sur téléphone et sur PC) ---------- */
const GW = 200, GH = 24;
const wireY = x => { const t = x / GW; return 3 + 28 * t * (1 - t); };
function garlandSVG(k, glow) {
  const F = FESTS[k]; const [c1, c2, c3] = F.c;
  const wireCol = F.g === 'lights' ? '#2F4A3A' : F.g === 'bunting' ? '#6B5A3A' : '#B08A3A';
  let s = glow ? '' : `<path d="M0 3Q${GW / 2} 31 ${GW} 3" fill="none" stroke="${wireCol}" stroke-width="1.3" stroke-linecap="round"/>`;
  let defs = '';
  const n = { lights: 6, bunting: 10, baubles: 6, crescents: 5, stars: 5, lanterns: 5 }[F.g];
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * GW / n, y = wireY(x);
    if (F.g === 'lights') {
      const col = [c1, c3, c2, '#3E9BE0', c1, c3][i % 6]; const rot = i % 2 ? -12 : 10;
      if (glow) { if (i % 2) { defs += `<radialGradient id="g${i}"><stop offset="0" stop-color="${col}" stop-opacity=".95"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`; s += `<circle cx="${x.toFixed(1)}" cy="${(y + 9).toFixed(1)}" r="9" fill="url(#g${i})"/>`; } continue; }
      defs += `<radialGradient id="h${i}"><stop offset="0" stop-color="${col}" stop-opacity=".45"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`;
      s += `${i % 2 ? '' : `<circle cx="${x.toFixed(1)}" cy="${(y + 9).toFixed(1)}" r="7" fill="url(#h${i})"/>`}<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot})"><rect x="-2" y="0" width="4" height="3.4" rx=".8" fill="#3A3A44"/><path d="M0 2.6c3 0 4.2 2.8 4.2 6.2C4.2 12.6 2.2 15 0 15s-4.2-2.4-4.2-6.2C-4.2 5.4-3 2.6 0 2.6z" fill="${col}"/><ellipse cx="-1.5" cy="7.6" rx="1" ry="2.4" fill="#fff" opacity=".55"/></g>`;
    } else if (F.g === 'bunting') {
      const col = [c1, c2, c3][i % 3];
      if (glow) continue;
      s += `<path d="M${(x - 6).toFixed(1)} ${(y - .6).toFixed(1)}L${(x + 6).toFixed(1)} ${(y - .6).toFixed(1)}L${x.toFixed(1)} ${(y + 12).toFixed(1)}z" fill="${col}"/><path d="M${(x - 6).toFixed(1)} ${(y - .6).toFixed(1)}L${(x + 6).toFixed(1)} ${(y - .6).toFixed(1)}L${(x + 5).toFixed(1)} ${(y + 1.4).toFixed(1)}L${(x - 5).toFixed(1)} ${(y + 1.4).toFixed(1)}z" fill="#fff" opacity=".3"/>`;
    } else {
      const len = 2 + (i % 3) * 2.5, cy = y + len;
      const gold = '#D9A441';
      if (glow) { defs += `<radialGradient id="g${i}"><stop offset="0" stop-color="#FFE6A3" stop-opacity=".9"/><stop offset="1" stop-color="#FFE6A3" stop-opacity="0"/></radialGradient>`; if (i % 2 === 0) s += `<circle cx="${x.toFixed(1)}" cy="${(cy + 7).toFixed(1)}" r="9" fill="url(#g${i})"/>`; continue; }
      s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}V${cy.toFixed(1)}" stroke="${wireCol}" stroke-width=".9"/>`;
      if (F.g === 'baubles') {
        const col = [gold, c1, '#C9CED8'][i % 3];
        s += i % 2 ? place(FXP.star4(gold), x, cy + 6, 12) : `<circle cx="${x.toFixed(1)}" cy="${(cy + 6).toFixed(1)}" r="5.2" fill="${col}"/><circle cx="${(x - 1.6).toFixed(1)}" cy="${(cy + 4.4).toFixed(1)}" r="1.6" fill="#fff" opacity=".6"/><rect x="${(x - 1.6).toFixed(1)}" y="${(cy - .2).toFixed(1)}" width="3.2" height="1.6" rx=".5" fill="#8A6A2A"/>`;
      } else if (F.g === 'crescents') s += i % 2 ? place(FXP.star5(gold), x, cy + 5.5, 11) : place(FXP.crescent(gold), x, cy + 6.5, 13, -20);
      else if (F.g === 'stars') s += place(FXP.star8(i % 2 ? c1 : gold), x, cy + 6.5, 13);
      else if (F.g === 'lanterns') s += i % 2 ? place(FXP.star5(gold), x, cy + 5, 10) : `<g transform="translate(${x.toFixed(1)} ${cy.toFixed(1)})"><path d="M-2.5 0h5l1 2h-7z" fill="#8A6A2A"/><path d="M-4 2h8c1.2 2.6 1.6 5 1.6 7s-.4 4.4-1.6 7h-8c-1.2-2.6-1.6-5-1.6-7s.4-4.4 1.6-7z" fill="${gold}"/><path d="M-1.6 2.4c-.8 2.4-1 4.6-1 6.6s.2 4.2 1 6.6M1.6 2.4c.8 2.4 1 4.6 1 6.6s-.2 4.2-1 6.6" stroke="${c1}" stroke-width=".9" fill="none"/><ellipse cx="0" cy="9" rx="1.8" ry="3" fill="#FFF3C4" opacity=".85"/></g>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GW} ${GH}" width="${GW}" height="${GH}">${defs ? `<defs>${defs}</defs>` : ''}${s}</svg>`;
}

/* ---------- ambiance : une tuile de 360 px qui se répète et glisse (transform seulement) ---------- */
const AT = 360;
function ambSVG(k, layer, dark) {
  const F = FESTS[k]; const [c1, c2, c3] = F.c; const r = fxRng(k.length * 97 + layer * 13 + (dark ? 7 : 0));
  const n = layer === 1 ? 18 : 9; let s = '';
  const pos = () => [14 + r() * (AT - 28), 14 + r() * (AT - 28)];
  for (let i = 0; i < n; i++) {
    const [x, y] = pos(); const op = (0.55 + r() * 0.45).toFixed(2);
    if (F.fx === 'snow') {
      const big = layer === 2 || i % 3 === 0; const col = dark ? (i % 2 ? '#FFFFFF' : '#DCE9F8') : (i % 2 ? '#7E9FC8' : '#9DB8DA');
      s += big ? place(FXP.flake(col), x, y, layer === 2 ? 12 + r() * 5 : 8 + r() * 3, r() * 60, op) : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.3 + r() * 1.3).toFixed(1)}" fill="${col}" opacity="${op}"/>`;
    } else if (F.fx === 'confetti') {
      const col = [c1, c2, c3][i % 3]; const w = layer === 2 ? 4 : 3, h = layer === 2 ? 9 : 7;
      s += `<rect x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w}" height="${h}" rx="1" fill="${col}" opacity="${op}" transform="rotate(${Math.round(r() * 180)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    } else if (F.fx === 'sparkle') {
      if (layer === 2 && i < 3) { // petits feux d'artifice
        const col = i % 2 ? c2 : (dark ? '#F4E3B5' : c1); let rays = '';
        for (let a = 0; a < 12; a++) { const t = a * Math.PI / 6; rays += `<path d="M${(x + Math.cos(t) * 5).toFixed(1)} ${(y + Math.sin(t) * 5).toFixed(1)}L${(x + Math.cos(t) * 13).toFixed(1)} ${(y + Math.sin(t) * 13).toFixed(1)}" stroke="${col}" stroke-width="1.4" stroke-linecap="round"/><circle cx="${(x + Math.cos(t) * 16).toFixed(1)}" cy="${(y + Math.sin(t) * 16).toFixed(1)}" r="1.1" fill="${col}"/>`; }
        s += `<g opacity="${op}">${rays}</g>`;
      } else s += i % 4 === 3 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.6" fill="${dark ? '#F4E3B5' : c1}" opacity="${op}"/>` : place(FXP.star4(c2), x, y, 5 + r() * 7, 0, op);
    } else if (F.fx === 'stars') {
      s += i % 6 === 0 ? place(FXP.crescent(c2), x, y, 9 + r() * 4, -20, op) : place(FXP.star4(i % 3 ? c2 : (dark ? '#F6E7B8' : c1)), x, y, 4 + r() * 7, 0, op);
    } else { // motes : lumières dorées qui montent
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(layer === 2 ? 2.6 : 1.4 + r() * 1.4).toFixed(1)}" fill="${i % 3 ? c2 : (dark ? '#F6E7B8' : c1)}" opacity="${op}"/>${i % 4 === 0 ? place(FXP.star4(c2), x + 9, y - 7, 6, 0, op) : ''}`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${AT} ${AT}" width="${AT}" height="${AT}">${s}</svg>`;
}
const AMB_MOVE = { snow: ['fall', 'fall'], confetti: ['fall', 'fall'], sparkle: ['twinkle', 'twinkle'], stars: ['twinkle', 'rise'], motes: ['rise', 'twinkle'] };

/* ---------- décor des cartes : grand motif en filigrane coupé par le coin haut, givre à Noël ---------- */
function motifFor(k, col) { const F = FESTS[k]; return F.fx === 'snow' ? FXP.flake(col) : F.g === 'bunting' ? FXP.star5(col) : F.g === 'baubles' ? FXP.star4(col) : F.g === 'stars' ? FXP.star8(col) : FXP.crescent(col); }
const FROST = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 14" preserveAspectRatio="none"><path d="M0 0H200V6c-5 0-6 4-11 4s-6-3-11-3-5 5-10 5-7-4-13-4-5 3-10 3c-2.5 0-2.5 5-5 5s-2.5-5-5-5c-6 0-8-3-14-3s-7 4-13 4-6-3-11-3-5 3-10 3-6-4-11-4-5 3-10 3c-2.5 0-2.5 4-4.6 4S28 10 25.5 10c-5 0-7-3-11-3S4 9 0 9z" fill="#fff"/><path d="M0 0H200V3c-6 0-7 2-13 2S176 3 170 3s-7 2-13 2-8-2-14-2-7 2-13 2-7-2-13-2-7 2-13 2-7-2-13-2-7 2-13 2-7-2-13-2-7 2-13 2S6 3 0 3z" fill="#EAF2FC"/></svg>`;
const SPARKS = (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40">${place(FXP.star4(c), 10, 9, 9, 0, .9)}${place(FXP.star4(c), 26, 5, 5, 0, .7)}${place(FXP.star4('#FFFFFF'), 38, 13, 6, 0, .55)}</svg>`;

/* ---------- variables CSS d'une fête (pour <html> et pour l'aperçu admin) ---------- */
const FX_VARS = {};
function festVars(k) {
  if (FX_VARS[k]) return FX_VARS[k];
  const F = FESTS[k]; const [c1, c2, c3] = F.c;
  const h1 = deepen(c1), h2 = deepen(mixHex(c1, '#14080C', 0.35)), tc = deepen(c1, 4.6);
  const v = {
    '--fx1': c1, '--fx2': c2, '--fx3': c3, '--fxh1': h1, '--fxh2': h2, '--fxtc': tc, '--fxtcd': mixHex(c1, '#FFFFFF', 0.45),
    '--fx-g': uri(garlandSVG(k, false)), '--fx-gg': uri(garlandSVG(k, true)),
    '--fx-a1': uri(ambSVG(k, 1, false)), '--fx-a2': uri(ambSVG(k, 2, false)), '--fx-a1d': uri(ambSVG(k, 1, true)), '--fx-a2d': uri(ambSVG(k, 2, true)),
    '--fx-m1': 'gzFx' + AMB_MOVE[F.fx][0], '--fx-m2': 'gzFx' + AMB_MOVE[F.fx][1],
    '--fx-wm': uri(motifFor(k, c1).replace('<svg ', '<svg opacity="0.15" ')), '--fx-wmd': uri(motifFor(k, mixHex(c1, '#FFFFFF', 0.5)).replace('<svg ', '<svg opacity="0.2" ')),
    '--fx-ic': uri(motifFor(k, F.g === 'bunting' ? c2 : '#E2B34A')),
    '--fx-cap': F.fx === 'snow' ? uri(FROST) : uri(SPARKS(F.g === 'bunting' ? c2 : '#F2CF7A')),
    '--fx-hi': `'${FESTS[k].hi.replace(/'/g, '’')}'`,
  };
  return (FX_VARS[k] = v);
}
const varsCSS = v => Object.entries(v).map(([n, x]) => `${n}:${x}`).join(';');

/* ---------- application sur <html> après chaque rendu ---------- */
let FX_PAINTED = '';
function festCalmApps(c, k) {
  if (!k || c.level === 'discret') return '';
  const out = []; const sp = a => typeof splashOn === 'function' && splashOn(a);
  const cu = S.ui.client, pu = S.ui.partner;
  if (cu && cu.authed && !cu.locked && !cu.sheet && !sp('client') && FX_CALM.client.includes(cu.screen) && !S.missions.some(m => m.clientId === cu.current && (m.status === 'open' || ACTIVE.includes(m.status)))) out.push('client');
  if (pu && pu.authed && !pu.locked && !pu.sheet && !sp('partner') && FX_CALM.partner.includes(pu.screen) && !activeOf(pu.current)) out.push('partner');
  return out.join(' ');
}
function festPaint() {
  const c = festCfg(); const k = festActive(c); const r = document.documentElement;
  if (!k) { delete r.dataset.fest; delete r.dataset.fxi; delete r.dataset.fxa; return; }
  r.dataset.fest = k; r.dataset.fxi = c.level;
  const calm = festCalmApps(c, k); if (calm) r.dataset.fxa = calm; else delete r.dataset.fxa;
  if (FX_PAINTED !== k) {
    let st = document.getElementById('gz-fest-vars');
    if (!st) { st = document.createElement('style'); st.id = 'gz-fest-vars'; document.head.appendChild(st); }
    st.textContent = `html[data-fest]{${varsCSS(festVars(k))}}`; FX_PAINTED = k;
  }
}
const FEST_AFTER = window.afterRender;
window.afterRender = function () { if (FEST_AFTER) FEST_AFTER.apply(this, arguments); festPaint(); };

/* ---------- carte de vœux (accueil Client et Pilote) ---------- */
const FX_ART = {
  noel: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 6 10.5 18H15L8 27h7.5L9 35h22l-6.5-8H32l-7-9h4.5z" fill="#1E8A55"/><path d="M20 6 10.5 18H15L8 27h7.5L9 35h11z" fill="#fff" opacity=".12"/><rect x="18" y="35" width="4" height="3.5" rx="1" fill="#8A5A2B"/><circle cx="16" cy="22" r="1.7" fill="#F2CF7A"/><circle cx="24" cy="25.5" r="1.7" fill="#fff"/><circle cx="14.5" cy="31" r="1.7" fill="#fff"/><circle cx="25.5" cy="31.5" r="1.7" fill="#F2CF7A"/><circle cx="21" cy="15" r="1.5" fill="#fff"/><path d="m20 1.2 1.3 2.9 3.1.3-2.4 2.1.7 3.1L20 8l-2.7 1.6.7-3.1-2.4-2.1 3.1-.3z" fill="#F2CF7A"/></svg>`,
  nouvelan: `<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="#F2CF7A" stroke-width="2" stroke-linecap="round">${Array.from({ length: 12 }, (_, a) => { const t = a * Math.PI / 6; return `<path d="M${(20 + Math.cos(t) * 6).toFixed(1)} ${(18 + Math.sin(t) * 6).toFixed(1)}L${(20 + Math.cos(t) * 13).toFixed(1)} ${(18 + Math.sin(t) * 13).toFixed(1)}"/>`; }).join('')}</g><circle cx="20" cy="18" r="2.6" fill="#fff"/><g fill="#fff">${Array.from({ length: 12 }, (_, a) => { const t = (a + .5) * Math.PI / 6; return `<circle cx="${(20 + Math.cos(t) * 16).toFixed(1)}" cy="${(18 + Math.sin(t) * 16).toFixed(1)}" r="1"/>`; }).join('')}</g><path d="M20 31v8" stroke="#F2CF7A" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1.5 2.5"/></svg>`,
  korite: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M23 5a15 15 0 1 0 11 25.3A13 13 0 0 1 23 5z" fill="#F2CF7A"/><path d="m29.5 9.5 1.2 2.8 3 .3-2.3 2 .7 3-2.6-1.6-2.6 1.6.7-3-2.3-2 3-.3z" fill="#fff"/></svg>`,
  tabaski: `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="#F2CF7A"><rect x="9" y="8" width="22" height="22" rx="1.5"/><rect x="9" y="8" width="22" height="22" rx="1.5" transform="rotate(45 20 19)"/></g><circle cx="20" cy="19" r="7" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M21.6 15.2a4.2 4.2 0 1 0 3 6.8 3.6 3.6 0 0 1-3-6.8z" fill="#fff"/></svg>`,
  maouloud: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 1v5" stroke="#F2CF7A" stroke-width="1.6"/><path d="M15 6h10l2 3H13z" fill="#F2CF7A"/><path d="M13 9h14c2 4 3 8 3 12s-1 8-3 12H13c-2-4-3-8-3-12s1-8 3-12z" fill="#F2CF7A"/><path d="M17 9.5c-1.4 4-2 7.6-2 11.5s.6 7.5 2 11.5M23 9.5c1.4 4 2 7.6 2 11.5s-.6 7.5-2 11.5" stroke="#8A6A2A" stroke-width="1.2" fill="none"/><ellipse cx="20" cy="21" rx="3" ry="5.5" fill="#fff"/><path d="M15 33h10l-2 3h-6z" fill="#F2CF7A"/></svg>`,
  independance: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 4v33" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M8.2 6c5-2 9 2 14 0s8-2 12 0v17c-4-2-7-2-12 0s-9-2-14 0z" fill="#14B53A"/><path d="M16.8 5.4c1.9.5 3.6.9 5.4.6s4-1.3 5.8-1.6v17.3c-1.8.3-3.8 1.1-5.8 1.6s-3.5-.1-5.4-.6z" fill="#FCD116"/><path d="M28 4.4c2.1-.4 4 0 6 1.6v17c-2-1.6-3.9-2-6-1.6z" fill="#CE1126"/></svg>`,
};
function festCardHTML(k, c, app, preview) {
  const F = FESTS[k]; const v = festVars(k); const [a, b] = c.dates[k];
  const when = c.mode === 'force' ? '' : ` · du ${dShort(a).slice(0, 5)} au ${dShort(b).slice(0, 5)}`;
  return `<section class="gz-festcard" data-fest="${k}" style="--h1:${v['--fxh1']};--h2:${v['--fxh2']};--h3:${F.c[2]}" aria-label="Message de fête : ${esc(F.l)}">
    <span class="gz-festcard-art" aria-hidden="true">${FX_ART[k]}<i>${FXP.star4('#fff')}</i><i>${FXP.star4(F.c[2])}</i></span>
    <span class="gz-festcard-t"><small>${esc(F.l)}${when}</small><b>${esc(festMsg(k, c))}</b><span>${esc(FEST_SUB[app] || FEST_SUB.client)}</span></span>
    ${preview ? '' : `<button class="gz-festcard-x" data-a="festHide" data-app="${app}" aria-label="Masquer le message de fête">${ic('x', 'sm')}</button>`}</section>`;
}
function festCard(app) {
  const c = festCfg(); const k = festActive(c);
  if (!k || !S.ui[app] || S.ui[app].festHidden === k) return '';
  return festCardHTML(k, c, app, false);
}

/* ---------- page admin : Réglages > Décor de fête ---------- */
const festDraft = () => { const k = K(); if (!k.festDraft) k.festDraft = festClone(festCfg()); return (k.festDraft = festNorm(k.festDraft)); };
const festDirty = () => JSON.stringify(festNorm(festClone(festDraft()))) !== JSON.stringify(festCfg());
function festStatus(c, k) {
  if (!k) return c.mode === 'off' ? 'Désactivé par l’administration' : 'Aucune fête au calendrier aujourd’hui';
  if (c.mode === 'force') return 'Forcé par l’administration';
  const [a, b] = c.dates[k]; return `Automatique · du ${dShort(a)} au ${dShort(b)}`;
}
function festSummary(c) {
  const k = festActive(c); const lv = FEST_LEVELS.find(x => x[0] === c.level)[1];
  return (c.mode === 'off' ? 'Désactivé' : c.mode === 'force' ? 'Forcé : ' + FESTS[c.force].l : 'Automatique' + (k ? ' (' + FESTS[k].l + ' aujourd’hui)' : '')) + ' · intensité « ' + lv + ' »';
}
function festDayState(k, c) {
  const day = isoDay(new Date()); if (festIn(k, c, day)) return ['En cours', 'ok'];
  const [a] = c.dates[k]; let start = new Date(a + 'T00:00');
  if (FESTS[k].fixed) { start = new Date(day.slice(0, 4) + a.slice(4) + 'T00:00'); if (isoDay(start) < day) start.setFullYear(start.getFullYear() + 1); }
  const n = Math.round((start - new Date(day + 'T00:00')) / 864e5);
  return n >= 0 ? [n === 1 ? 'Demain' : `Dans ${n} jours`, 'info'] : ['Passée', 'off'];
}
function festPreview(d) {
  const k = festActive(d) || (d.mode === 'off' ? null : d.force); const dark = K().festPrevDark;
  if (!k) return `<div class="fxp off"><span class="cx-state-ic">${ic('ban', 'lg')}</span><b>Aucun décor</b><span>Les apps gardent leur apparence habituelle.</span></div>`;
  const v = festVars(k);
  return `<div class="fxp" data-theme="${dark ? 'dark' : 'light'}" data-fxi="${d.level}" style="${varsCSS(v)}">
    <div class="fxp-phone" aria-label="Aperçu de GOZEN Client" role="img"><span class="fxp-amb a1"></span>${d.level === 'festif' ? '<span class="fxp-amb a2"></span>' : ''}
      <div class="fxp-top"><img src="assets/${dark ? 'logo-white' : 'logo'}.svg" alt="" width="76" height="17"><i></i></div>
      <div class="fxp-body"><div class="fxp-hello"><b>Bonjour Aminata</b><span>Que souhaitez-vous faire ?</span></div>${festCardHTML(k, d, 'client', true)}<div class="fxp-tiles"><i></i><i></i><i></i><i></i></div><div class="fxp-card"></div></div>
      <div class="fxp-tab"><i></i><i></i><i></i><i></i></div></div>
    <div class="fxp-desk" aria-label="Aperçu de GOZEN Admin" role="img"><div class="fxp-side"><div class="fxp-brand"><img src="assets/logo-white.svg" alt="" width="70" height="16"></div><i></i><i class="on"></i><i></i><i></i></div>
      <div class="fxp-main"><div class="fxp-bar"></div><div class="fxp-kpis"><div class="fxp-kpi"><b>12 480</b><span>Clients</span></div><div class="fxp-kpi"><b>335</b><span>Pilotes actifs</span></div></div><div class="fxp-pill">${esc(FESTS[k].hi)}</div></div></div>
  </div>`;
}
PAGES.d_fest = () => {
  const c = festCfg(); const d = festDraft(); const live = festActive(c); const dirty = festDirty(); const dk = festActive(d);
  const radio = (act, on, v, t, s, extra = '') => `<button class="fx-opt" role="radio" aria-checked="${on}" data-a="${act}" data-v="${v}"><span class="fx-radio" aria-hidden="true"></span><span class="grow"><b>${t}</b><span>${s}</span></span>${extra}</button>`;
  const audits = S.audit.filter(a => /^(Décor de fête|Intensité du décor)/.test(a.action)).slice(0, 6);
  const right = `${dirty ? `<button class="btn light sm" data-a="k_festReset">Annuler les modifications</button>` : ''}<button class="btn primary sm" data-a="k_festAsk" ${dirty ? '' : 'disabled'}>${ic('check', 'sm')}Appliquer à toutes les apps</button>`;
  const now = `<div class="fx-now">${live ? `<span class="fx-now-ic" style="background:${festVars(live)['--fxh1']}">${FX_ART[live]}</span>` : `<span class="fx-now-ic off">${ic('ban')}</span>`}
    <div class="grow"><b>${live ? esc(FESTS[live].l) : 'Aucun décor'}</b><span>${esc(festStatus(c, live))} · intensité « ${FEST_LEVELS.find(x => x[0] === c.level)[1]} »</span></div>
    ${dirty ? '<span class="chip warn">Modifications non appliquées</span>' : '<span class="chip ok">En ligne pour tout le monde</span>'}</div>
    <p class="cx-note">Ce réglage vaut pour GOZEN Client, GOZEN Pilote, GOZEN Agent et GOZEN Admin. Les utilisateurs ne peuvent pas le changer.</p>`;
  const modes = `<div class="fx-opts" role="radiogroup" aria-label="Quand afficher le décor">${FEST_MODES.map(([v, t, s]) => radio('k_festMode', d.mode === v, v, t, s)).join('')}</div>
    ${d.mode === 'force' ? `<div class="fx-chips" role="radiogroup" aria-label="Fête à forcer">${Object.entries(FESTS).map(([k, f]) => `<button class="fx-chip" role="radio" aria-checked="${d.force === k}" data-a="k_festForce" data-v="${k}"><i style="background:${f.c[0]}"></i>${esc(f.l)}</button>`).join('')}</div>` : ''}`;
  const levels = `<div class="fx-opts three" role="radiogroup" aria-label="Intensité">${FEST_LEVELS.map(([v, t, s]) => radio('k_festLvl', d.level === v, v, t, s)).join('')}</div>`;
  const cal = `<div class="tbl-wrap"><table class="tbl fx-cal"><thead><tr><th>Fête</th><th>Du</th><th>Au</th><th>Message affiché</th><th>État</th></tr></thead><tbody>${Object.entries(FESTS).map(([k, f]) => { const [st, cl] = festDayState(k, d); return `<tr${k === dk ? ' class="on"' : ''}><td><span class="fx-dot" style="background:linear-gradient(135deg,${f.c[0]} 50%,${f.c[1]} 50%)"></span><b>${esc(f.l)}</b>${f.fixed ? '<br><span class="tiny muted">Chaque année</span>' : '<br><span class="tiny muted">Date à confirmer</span>'}</td>
      <td><input class="input sm" type="date" aria-label="${esc(f.l)} : début" data-bind="ui.control.festDraft.dates.${k}.0" data-live value="${d.dates[k][0]}"></td>
      <td><input class="input sm" type="date" aria-label="${esc(f.l)} : fin" data-bind="ui.control.festDraft.dates.${k}.1" data-live value="${d.dates[k][1]}"></td>
      <td><input class="input sm fx-msg" maxlength="80" aria-label="${esc(f.l)} : message" data-bind="ui.control.festDraft.msg.${k}" data-live value="${esc(d.msg[k])}"></td>
      <td><span class="chip ${cl}">${st}</span></td></tr>`; }).join('')}</tbody></table></div>
    <p class="cx-note pad">Les dates de Korité, Tabaski et Maouloud suivent la lune : vérifiez-les avant chaque saison. Message : 80 caractères au plus, en français simple.</p>`;
  const prev = `<div class="seg fx-prevseg"><button data-a="k_festPrev" data-v="light" aria-pressed="${!K().festPrevDark}">Clair</button><button data-a="k_festPrev" data-v="dark" aria-pressed="${!!K().festPrevDark}">Sombre</button></div>`;
  const rules = `<ul class="fx-rules">${['Jamais devant le contenu ni un bouton : la guirlande a sa propre bande, le reste passe derrière.', 'Aucune ambiance pendant une feuille ouverte, une saisie, le suivi d’une course, un paiement ou la biométrie.', 'Rien ne capte le clic. Le contraste des textes reste au niveau AA.', 'Le mouvement est coupé si le téléphone demande moins d’animations. En « Discret », rien ne bouge.', 'Agent et Admin : guirlande dans la barre de gauche et vœux dans la barre d’espace, sans ambiance animée.'].map(t => `<li>${ic('check', 'sm')}<span>${t}</span></li>`).join('')}</ul>`;
  const log = audits.length ? `<div class="fx-log">${audits.map(a => `<div><b>${esc(a.action)}</b><span>${esc(a.who)} · ${dmy(a.ts)} à ${hhmm(a.ts)}</span></div>`).join('')}</div>` : '<p class="cx-note">Aucun changement du décor pour l’instant.</p>';
  return head('Décor de fête', 'Réglé ici seulement, par l’administration. S’applique à toutes les apps GOZEN.', right) +
    `<div class="cx-grid g-21 fx-page"><div class="cx-col">` +
    panel('Décor en ce moment', now) +
    panel('Quand afficher le décor', modes) +
    panel('Intensité', levels) +
    panel('Règles du décor', rules) +
    `</div><div class="cx-col">` +
    panel('Aperçu' + (dirty ? ' des modifications' : ''), festPreview(d) + (dk || d.mode === 'force' ? `<p class="cx-note">${esc(festSummary(d))}</p>` : ''), { right: prev }) +
    panel('Journal du décor', log, { right: `<button class="btn xs light" data-a="k_page" data-p="d_audit">Tout le journal</button>` }) +
    `</div></div>` + panel('Calendrier et messages', cal, { flush: true, cls: 'fx-calp' });
};
(function festNav() {
  const g = ADMIN_GROUPS.find(x => x[0] === 'Pilotage') || ADMIN_GROUPS[ADMIN_GROUPS.length - 1];
  if (!g[1].some(x => x[0] === 'd_fest')) g[1].push(['d_fest', 'star', 'Décor de fête']);
  if (!ADMIN_NAV.some(x => x[0] === 'd_fest')) ADMIN_NAV.push(['d_fest', 'star', 'Décor de fête']);
})();

/* confirmation avant d'appliquer */
const FEST_DRAWER_BASE = ctlDrawer;
ctlDrawer = function (t) {
  if (t.type !== 'fest') return FEST_DRAWER_BASE(t);
  const d = festDraft(); const k = festActive(d);
  return `<div class="drawer-back cx-modal-back" data-a="k_close"><div class="cx-modal" role="dialog" aria-modal="true" aria-labelledby="fx-t" data-a="noop"><h2 class="h2" id="fx-t">Appliquer le décor à toutes les apps ?</h2>
    <p class="muted">Tous les clients, pilotes, agents et administrateurs verront ce décor dès maintenant.</p>
    <div class="cx-kv2 fx-kv"><div><span>Décor</span><b>${k ? esc(FESTS[k].l) : 'Aucun'}</b></div><div><span>Réglage</span><b>${esc(festSummary(d))}</b></div></div>
    <p class="cx-note">Le changement sera inscrit au journal d’audit à votre nom.</p>
    <div class="cx-actions end"><button class="btn light sm" data-a="k_close">Annuler</button><button class="btn primary sm" data-a="k_festApply">${ic('check', 'sm')}Appliquer</button></div></div></div>`;
};

/* ---------- actions ---------- */
const fxAdmin = () => K().role === 'admin';
Object.assign(A, {
  festHide: d => { S.ui[d.app].festHidden = festActive(); commit(); },
  k_festMode: d => { if (!fxAdmin()) return; festDraft().mode = d.v; commit(); },
  k_festForce: d => { if (!fxAdmin() || !FESTS[d.v]) return; Object.assign(festDraft(), { mode: 'force', force: d.v }); commit(); },
  k_festLvl: d => { if (!fxAdmin()) return; festDraft().level = d.v; commit(); },
  k_festPrev: d => { K().festPrevDark = d.v === 'dark'; commit(); },
  k_festReset: () => { if (!fxAdmin()) return; K().festDraft = festClone(festCfg()); commit(); },
  k_festAsk: () => { if (!fxAdmin()) return; if (!festDirty()) { toast('control', 'Aucune modification à appliquer', 'warn'); return; } K().sheet = { type: 'fest' }; commit(); },
  k_festApply: () => {
    if (!fxAdmin()) return;
    const d = festNorm(festClone(festDraft()));
    for (const k of Object.keys(FESTS)) { const [a, b] = d.dates[k]; if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || !/^\d{4}-\d{2}-\d{2}$/.test(b) || (!FESTS[k].fixed && a > b)) { toast('control', `Dates à corriger pour ${FESTS[k].l}`, 'bad'); return; } d.msg[k] = (d.msg[k] || '').trim().slice(0, 80) || FESTS[k].msg; }
    const before = festSummary(festCfg());
    S.fest = d; K().festDraft = festClone(d); K().sheet = null;
    for (const a of ['client', 'partner']) if (S.ui[a]) delete S.ui[a].festHidden; // nouvelle fête : la carte réapparaît
    audit('Décor de fête : ' + festSummary(d), 'Toutes les apps · avant : ' + before);
    commit(); toast('control', 'Décor appliqué à toutes les apps');
  },
});
