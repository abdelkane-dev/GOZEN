// Devis GOZEN sur une page A4, même modèle que le devis SELLTIK.
// Usage : node devis-page.js  → docs/client/Aken-Devis-GOZEN.pdf (+ .html)
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const f = (n) => n.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ");
const img = (p) => "data:image/png;base64," + fs.readFileSync(path.join(__dirname, p)).toString("base64");

const postes = [
  ["Cadrage, maquette et design", [
    ["Atelier de cadrage, cahier des charges", 48250],
    ["Identité visuelle GOZEN", 74500],
    ["Maquette interactive des 4 applications", 157750],
    ["Contrat d'API (241 routes)", 56250],
    ["Design adaptatif Android, iPhone et PC", 66500],
  ]],
  ["Serveur, cartographie et temps réel", [
    ["Serveur, base de données, sauvegardes", 109250],
    ["Comptes, connexion SMS et biométrie", 142500],
    ["Cartographie : itinéraires, zones, prix", 219500],
    ["Suivi des pilotes en temps réel", 204500],
    ["Paiement LigdiCash et séquestre", 136750],
    ["Notifications push et SMS", 54250],
    ["Sécurité, chiffrement, journal d'audit", 72000],
  ]],
  ["Application Client", [
    ["Commande : course, colis, achats", 233500],
    ["Suivi du pilote sur la carte", 154000],
    ["Paiement et fidélité", 113250],
    ["Code de réception, avis, support", 83500],
    ["Profil, historique, réglages", 61500],
  ]],
  ["Application Pilote", [
    ["Inscription et dossier", 73500],
    ["Missions autour de soi", 159750],
    ["Navigation et GPS en direct", 175750],
    ["Preuves de mission", 77500],
    ["Portefeuille, revenus, retraits", 127250],
  ]],
  ["Application Agent et console Admin", [
    ["Guichet, vente de Zen, caisse", 167250],
    ["Dossiers et litiges", 115500],
    ["Carte de la flotte, droits par grade", 96500],
    ["Console Admin : agences, finances, tarifs", 211750],
  ]],
  ["Tests, stores et suivi", [
    ["Tests Android, iPhone et PC", 90500],
    ["Conformité et référencement des stores", 67500],
    ["Publication Google Play et App Store", 48500],
    ["Formation des agents et de l'équipe", 36500],
    ["Maintenance 30 jours", 61750],
  ]],
];

const sum = (l) => l.reduce((a, x) => a + x[1], 0);
const total = postes.reduce((a, p) => a + sum(p[1]), 0);
const TOTAL = 3497250;
const REMISE = 349725, NET = TOTAL - REMISE;
if (NET !== 3147525) throw new Error("Net");
if (total !== TOTAL) throw new Error("Total " + total);
const pay = [["À la signature", "30 %", 944250], ["Version test", "40 %", 1259025], ["Mise en ligne", "30 %", 944250]];
if (pay.reduce((a, p) => a + p[2], 0) !== NET) throw new Error("Échéancier");

const CACHET = `<svg class="cachet" viewBox="0 0 120 120" aria-label="Cachet Aken"><defs><path id="ring" d="M60,60 m-43,0 a43,43 0 1,1 86,0 a43,43 0 1,1 -86,0"/></defs>
<g fill="none" stroke="#F06A1A"><circle cx="60" cy="60" r="56" stroke-width="2.4"/><circle cx="60" cy="60" r="34" stroke-width="1.2"/></g>
<text font-family="Inter,Arial" font-size="9.4" font-weight="700" fill="#F06A1A" letter-spacing="1.6"><textPath href="#ring">TECHNOLOGY, EVOLVED ★ BAMAKO · MALI ★</textPath></text>
<rect x="30" y="50" width="60" height="20" rx="3" fill="#F06A1A"/><text x="60" y="65" text-anchor="middle" font-family="Inter,Arial" font-size="15" font-weight="800" fill="#fff" letter-spacing="2">AKEN</text>
<text x="60" y="44" text-anchor="middle" font-size="8" fill="#F06A1A">★</text><text x="60" y="83" text-anchor="middle" font-size="8" fill="#F06A1A">★</text></svg>`;
let n = 0;
const rows = postes.map((p, i) => {
  const L = String.fromCharCode(65 + i);
  return `<tr class="cat"><td>${L}</td><td>${p[0]}</td><td>${f(sum(p[1]))} FCFA</td></tr>` +
    p[1].map((l) => `<tr><td>${++n}</td><td>${l[0]}</td><td>${f(l[1])} FCFA</td></tr>`).join("");
}).join("");

const tiers = [
  ["Serveur VPS (4 proc., 8 Go)", "≈ 23 300 / mois"],
  ["Sauvegardes", "≈ 4 700 / mois"],
  ["Cartes et itinéraires", "≈ gratuit au départ, puis à l'usage"],
  ["Notifications push", "≈ inclus"],
  ["SMS de connexion", "≈ 20 à 35 / SMS"],
  ["LigdiCash (Mobile Money)", "≈ 2 à 3,5 % / paiement"],
  ["Compte Apple", "≈ 60 000 / an"],
  ["Compte Google Play", "≈ 15 000, une fois"],
  ["Nom de domaine", "≈ 8 000 / an"],
].map((t) => `<tr><td>${t[0]}</td><td>${t[1]}</td></tr>`).join("");

const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Devis GOZEN</title><style>
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,Arial,sans-serif;color:#1d1a17;font-size:8.1pt;width:210mm;height:297mm;position:relative;padding:11mm 12mm 0}
.top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:5mm}
.top img{height:12mm}
.title{text-align:right}.title h1{font-size:20pt;font-weight:800;letter-spacing:-.3px}.title h1 span{color:#F06A1A}
.title p{color:#6b6158;font-size:7.5pt;margin-top:1mm}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:7mm}
.box{background:#fdf1e8;border-radius:2mm;padding:2.2mm 3mm;margin-bottom:2.2mm}
.box.grey{background:#f3f1ef}
.lbl{color:#F06A1A;font-weight:700;font-size:7pt}
h2{color:#F06A1A;font-size:10pt;font-weight:800;margin:2.5mm 0 1.5mm}
table{width:100%;border-collapse:collapse}
.pr td{padding:.6mm 1.5mm;border-bottom:.2mm solid #ece7e2}
.pr td:first-child{width:6mm;color:#8a8079}.pr td:last-child{text-align:right;white-space:nowrap}
.pr tr.cat td{background:#fdf1e8;font-weight:700;color:#1d1a17;border-bottom:none}
.pr tr.cat td:first-child{color:#F06A1A}
.pr.sub{margin-top:1.5mm}.pr.sub td{font-weight:600}.pr tr.rem td{color:#F06A1A}
.total{background:#1d1a17;color:#fff;border-radius:2mm;display:flex;justify-content:space-between;align-items:center;padding:3mm 4mm;margin-top:2.5mm}
.total b{color:#F06A1A;font-size:15pt;font-weight:800}
.ti td{padding:.85mm 1.5mm;border-bottom:.2mm solid #ece7e2}.ti td:last-child{text-align:right;font-weight:600;white-space:nowrap}
.note{color:#6b6158;font-size:6.8pt;margin-top:1.2mm}
.pay{display:grid;grid-template-columns:repeat(3,1fr);gap:2mm}
.pay div{background:#f3f1ef;border-radius:1.5mm;padding:1.8mm 2mm;font-size:7pt;color:#6b6158}.pay b{display:block;color:#1d1a17;font-size:8.5pt;margin-top:.6mm}
ul{padding-left:3.5mm}li{margin-bottom:.9mm;line-height:1.3}
.sign{margin-top:3mm}.sign .date{font-weight:700;margin-bottom:3mm}
.sg{display:grid;grid-template-columns:1fr 1fr;gap:4mm;border-top:.3mm solid #1d1a17;padding-top:1.5mm}
.sg p{color:#6b6158;font-size:7pt}.sg b{color:#1d1a17;font-size:8pt;display:block}
.cachet{width:27mm;height:27mm;margin-top:1mm;opacity:.85}
.ti td:first-child{white-space:nowrap}
footer{position:absolute;left:12mm;right:12mm;bottom:7mm;display:flex;justify-content:space-between;color:#8a8079;font-size:6.8pt;border-top:.2mm solid #ece7e2;padding-top:1.5mm}
</style></head><body>
<div class="top"><img src="${img("logo.png")}" alt="Aken"><div class="title"><h1>Devis <span>GOZEN</span></h1><p>N° AKN-2026-12-002 · Valable 30 jours</p></div></div>
<div class="cols"><div>
<div class="box"><div class="lbl">De</div><b>Abdoul Karim Traoré</b> · Aken, Bamako, Mali<br>akenkdev@gmail.com · +223 93 78 99 16</div>
<div class="box grey"><div class="lbl">Pour</div><b>____________________, pour GOZEN</b> (société en cours de constitution)<br>[Adresse] · [Téléphone]</div>
<h2>Prestation</h2>
<table class="pr">${rows}</table>
<table class="pr sub"><tr><td></td><td>Total des prestations</td><td>${f(TOTAL)} FCFA</td></tr><tr class="rem"><td></td><td>Remise premier projet (10 %)</td><td>− ${f(REMISE)} FCFA</td></tr></table>
<div class="total"><span>Net à payer</span><b>${f(NET)} FCFA</b></div>
</div><div>
<h2 style="margin-top:0">Hébergement et services (à votre charge)</h2>
<table class="ti">${tiers}</table>
<p class="note">Montants en FCFA, prix fournisseurs de décembre 2026, susceptibles d'évoluer. Comptes ouverts au nom de GOZEN ; j'installe et règle ces services.</p>
<h2>Paiement en 3 fois</h2>
<div class="pay">${pay.map((p) => `<div>${p[0]}<br>${p[1]}<b>${f(p[2])} FCFA</b></div>`).join("")}</div>
<h2>Conditions</h2>
<ul>
<li><b>Délai : 2 mois au plus</b> à partir de l'acompte et de la remise des accès ; version test en semaine 6 (examen par Google et Apple en plus).</li>
<li>Signé par le client en son nom pour GOZEN en cours de création : tout appartient à la société dès son immatriculation.</li>
<li>Périmètre : 4 applications (Client, Pilote, Agent et la console Admin incluse), celui de la maquette ; toute fonction nouvelle fera l'objet d'un avenant.</li>
<li>Une seule application par profil, qui s'adapte toute seule à l'écran : téléphone, tablette et PC (version web).</li>
<li>Sur Android elle prend le style Android, sur iPhone le style iPhone (menus, boutons, gestes).</li>
<li>Conformité Google Play et App Store : fiches et mots-clés des stores, captures, politique de confidentialité, suppression de compte, déclaration des données.</li>
<li>Paiement des courses par LigdiCash, avec séquestre des fonds jusqu'à la fin de la mission.</li>
<li>Code source et accès remis après le paiement complet.</li>
<li>Garantie 30 jours après la recette : anomalies corrigées gratuitement.</li>
<li>Maintenance incluse 30 jours après la mise en ligne.</li>
</ul>
<div class="sign"><div class="date">Bamako, le ________________________ 20____</div>
<div class="sg"><div><b>Pour Aken</b><p>Cachet et signature</p>${CACHET}</div><div><b>Pour le client</b><p>Nom : ______________________<br>« Bon pour accord » et signature</p></div></div></div>
</div></div>
<footer><span>Aken · Technology, evolved.</span><span>akenkdev@gmail.com · WhatsApp +223 93 78 99 16</span></footer>
</body></html>`;

(async () => {
  const out = path.join(__dirname, "..", "client");
  fs.writeFileSync(path.join(out, "Aken-Devis-GOZEN.html"), html);
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent(html, { waitUntil: "load" });
  await p.pdf({ path: path.join(out, "Aken-Devis-GOZEN.pdf"), format: "A4", printBackground: true, preferCSSPageSize: true });
  await b.close();
  console.log("Total", f(total), "FCFA");
})();
