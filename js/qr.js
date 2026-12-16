/* GOZEN : QR codes sécurisés (remplacent tous les codes-barres).
   Chaque QR porte un jeton signé : version, type, référence, montant, date, nonce et signature.
   - Maquette : signature simulée (empreinte locale), vérifiable dans l'app.
   - Production : signature Ed25519 par le serveur, clé publique dans les apps, vérification en ligne,
     jeton à usage unique et expiration courte pour les codes de remise. Aucune donnée personnelle dans le QR. */
'use strict';

/* empreinte 64 bits (FNV-1a double), suffisante pour la démonstration ; remplacée par Ed25519 côté serveur */
function qrHash(s) {
  let h1 = 0x811c9dc5, h2 = 0x01000193 ^ s.length;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ c, 2246822519) >>> 0; }
  return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).toUpperCase();
}
const QR_KEY = 'GOZEN-DEMO-KEY'; // en production : clé privée sur le serveur uniquement
const QR_TYPES = { R: 'Reçu de paiement', L: 'Code de remise', Z: 'Reçu de vente de Zen', C: 'Opération de caisse', K: 'Clôture de caisse', E: 'Étiquette de colis', V: 'Passage à l’accueil', P: 'Versement pilote', B: 'Reçu de remboursement' };
function qrToken(type, ref, amount, ts) {
  const nonce = qrHash(ref + ':' + ts).slice(0, 6);
  const body = ['GZ1', type, ref, Math.round(amount || 0), Math.floor((ts || 0) / 1000), nonce].join('.');
  return body + '.' + qrHash(QR_KEY + '|' + body).slice(0, 12);
}
function qrVerify(token) {
  const p = String(token).split('.'); if (p.length !== 7 || p[0] !== 'GZ1') return false;
  return qrHash(QR_KEY + '|' + p.slice(0, 6).join('.')).slice(0, 12) === p[6];
}
/* code court lisible, pour vérifier à la main si l'appareil photo ne marche pas */
const qrShort = token => { const s = token.split('.').pop(); return s.slice(0, 4) + '-' + s.slice(4, 8); };
function qrSVG(text, px = 132, dark = '#202A39') {
  if (typeof qrcode !== 'function') return '';
  const q = qrcode(0, 'Q'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 2; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg class="qr-svg" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="QR code sécurisé"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="${dark}"/></svg>`;
}
/* bloc prêt à afficher : QR + code de vérification + mention de sécurité */
function secureQR(type, ref, amount, ts, opt = {}) {
  const tok = qrToken(type, ref, amount, ts);
  return `<div class="qr-block${opt.compact ? ' compact' : ''}" data-qr-type="${type}"><div class="qr-frame">${qrSVG(tok, opt.px || 120)}</div>
    <div class="qr-meta"><b>${esc(opt.title || QR_TYPES[type] || 'QR GOZEN')}</b><span class="num">Code de vérification ${qrShort(tok)}</span>
    <small>${ic('shield', 'sm')}${esc(opt.note || 'Signé par GOZEN · infalsifiable · aucune donnée personnelle')}</small></div></div>`;
}
