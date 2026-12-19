// Devis GOZEN (document client), même charte que le contrat.
const fs = require("fs");
const { d, P, H1, H2, H3, B, N, BR, SP, table, styles, numbering, footer, header, PAGE, logoRun, BLANK } = require("./lib");
const { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle } = d;

const f = (n) => n.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ");
const postes = [
  ["Phase 0 — Cadrage, maquette interactive, cahier des charges (déjà réalisée)", [
    ["Cadrage : besoins, utilisateurs, parcours", 50000],
    ["Design et identité visuelle de GOZEN", 70000],
    ["Maquette interactive des 4 applications", 110000],
    ["Contrat d'API (241 routes spécifiées)", 50000],
    ["Cahier des charges", 20000],
  ]],
  ["Application GOZEN Client (Android et iPhone)", [
    ["Écrans et design repris de la maquette", 100000],
    ["Inscription, connexion par code SMS (OTP) et biométrie", 90000],
    ["Commande (course, colis, documents, achats) avec prix avant commande", 160000],
    ["Suivi du pilote en temps réel sur la carte", 150000],
    ["Paiement LigdiCash (Orange Money, Moov Money, Wave, carte)", 100000],
    ["Code de réception, avis, historique, fidélité, support", 150000],
  ]],
  ["Application GOZEN Pilote (Android et iPhone)", [
    ["Inscription et dossier validé en agence", 90000],
    ["Missions en temps réel autour de soi", 130000],
    ["Navigation et partage de la position GPS en direct", 150000],
    ["Preuves de mission (photo, code, signature)", 90000],
    ["Portefeuille Zen et revenus", 140000],
    ["Retraits", 100000],
  ]],
  ["Application GOZEN Agent (Android et iPhone)", [
    ["Guichet clients et pilotes", 100000],
    ["Vente de Zen et caisse du jour", 130000],
    ["Dossiers et vérification des documents", 90000],
    ["Gestion des litiges", 90000],
    ["Carte de la flotte de l'agence", 80000],
    ["Droits par grade", 60000],
  ]],
  ["Socle commun : serveur, base de données, API, sécurité, paiement, SMS, notifications, carte, console GOZEN Admin", [
    ["Serveur et base de données", 60000],
    ["API (241 routes déjà spécifiées)", 90000],
    ["Temps réel (positions, statuts, notifications)", 60000],
    ["Cartographie : carte, géolocalisation, itinéraires, distances, zones", 60000],
    ["Intégration LigdiCash avec séquestre des fonds", 60000],
    ["SMS et notifications push", 30000],
    ["Sécurité : chiffrement, journal d'audit, droits", 40000],
    ["Console GOZEN Admin : utilisateurs, agences, finances, tarifs, sécurité", 100000],
  ]],
  ["Tests, recette, publication sur les stores, formation de l'équipe", [
    ["Tests sur téléphones Android et iPhone", 50000],
    ["Tests de charge", 30000],
    ["Recette avec le Client", 30000],
    ["Publication sur Google Play et l'App Store", 40000],
    ["Formation des agents et de l'équipe", 50000],
  ]],
];
const sum = (l) => l.reduce((a, x) => a + x[1], 0);
const total = postes.reduce((a, p) => a + sum(p[1]), 0);
const expected = [300000, 750000, 700000, 550000, 500000, 200000];
postes.forEach((p, i) => { if (sum(p[1]) !== expected[i]) throw new Error("Somme incorrecte : " + p[0] + " " + sum(p[1])); });
if (total !== 3000000) throw new Error("Total " + total);

const detail = [];
postes.forEach((p, i) => {
  detail.push(H2(`${i + 1}. ${p[0]} — ${f(sum(p[1]))} FCFA`));
  detail.push(table([["Ce que finance la somme", "Montant (FCFA)"], ...p[1].map((l) => [l[0], f(l[1])]), ["**Total du poste**", `**${f(sum(p[1]))}**`]], [7106, 2200]));
  detail.push(SP());
});

const children = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 500, after: 400 }, children: [logoRun(280)] }),
  new Paragraph({ alignment: AlignmentType.CENTER, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: "F06A1A", space: 1 } }, spacing: { after: 360 }, children: [] }),
  new Paragraph({ style: "Title", children: [new TextRun("DEVIS GOZEN")] }),
  P("Plateforme de mobilité et de livraison à Bamako", { align: AlignmentType.CENTER, run: { size: 28, bold: true } }),
  P("Applications Client, Pilote et Agent, console d'administration, serveur", { align: AlignmentType.CENTER, run: { italics: true } }),
  SP(), SP(),
  table([
    ["Client", "Préparé par"],
    [`GOZEN, représentée par ${BLANK}`, "Aken — Abdoul Karim Traoré\nakenkdev@gmail.com · +223 93 78 99 16 · akendev.com"],
  ], [4653, 4653]),
  SP(),
  P("Référence : AKN-DEV-2026-002 · Valable 30 jours à compter de sa date d'émission · Montants en FCFA, prix forfaitaire hors taxes", { align: AlignmentType.CENTER, run: { size: 18, color: "6B6158" } }),
  BR(),

  H1("1. Récapitulatif"),
  B("**4 applications** : GOZEN Client, GOZEN Pilote, GOZEN Agent (Android et iPhone, publiées sur les stores) et GOZEN Admin (console interne, incluse)."),
  B("**Technologies** : Flutter pour les applications ; serveur et base de données ; cartographie et suivi en temps réel ; paiement LigdiCash (Orange Money, Moov Money, Wave, carte) avec séquestre ; SMS et notifications."),
  B("**Référence** : la maquette interactive déjà réalisée (https://gozen-maquette.vercel.app) et le contrat d'API déjà écrit (241 routes)."),
  P("La console GOZEN Admin n'est pas facturée comme une application séparée : son coût est réparti dans le socle commun, car sans elle aucune application ne fonctionne en production."),

  H1("2. Prix par poste"),
  table([["Poste", "Montant (FCFA)"], ...postes.map((p) => [p[0], f(sum(p[1]))]), ["**TOTAL**", `**${f(total)} FCFA**`]], [7106, 2200]),
  SP(),
  P("Prix forfaitaire pour le périmètre décrit, hors taxes éventuelles et hors frais de services tiers (section 5)."),

  H1("3. Où va chaque franc"),
  P("Chaque poste est détaillé ci-dessous : la somme des lignes est égale au montant du poste."),
  ...detail,

  H1("4. Échéancier de paiement"),
  table([
    ["Étape", "Part", "Montant (FCFA)"],
    ["À la signature et à la validation du cahier des charges", "30 %", "900 000"],
    ["À la remise de la première version de test Client + Pilote", "30 %", "900 000"],
    ["À la remise de la version de test complète avec Agent et Admin", "25 %", "750 000"],
    ["À la mise en ligne sur les stores", "15 %", "450 000"],
    ["**Total**", "**100 %**", "**3 000 000**"],
  ], [5906, 1200, 2200]),
  SP(),
  P("Si la phase 0 (300 000 FCFA) a déjà été réglée, son montant est déduit de l'acompte à la signature."),
  P("Moyens de paiement : Orange Money, Wave, virement ou espèces contre reçu."),

  H1("5. Frais de services tiers (non compris)"),
  P("Ces frais sont payés par GOZEN directement ou sur justificatif. Les comptes sont ouverts au nom de GOZEN. Montants indicatifs, coût réel facturé par le fournisseur."),
  table([
    ["Service", "Montant indicatif"],
    ["Compte Google Play", "≈ 15 000 FCFA, une seule fois"],
    ["Compte Apple Developer", "≈ 60 000 FCFA par an"],
    ["Hébergement du serveur et de la base de données", "≈ 25 000 à 75 000 FCFA par mois selon l'usage"],
    ["SMS", "Selon le volume"],
    ["LigdiCash", "Frais prélevés sur chaque transaction"],
    ["Nom de domaine et adresses électroniques", "≈ 15 000 FCFA par an"],
    ["Cartographie", "Selon l'usage"],
  ], [5106, 4200]),

  H1("6. Ce qui est inclus"),
  B("Garantie de **90 jours** après la recette : corrections gratuites des anomalies."),
  B("Code source et droits cédés à GOZEN après paiement intégral."),
  B("**Option** : maintenance mensuelle, sur contrat séparé (montant sur demande)."),

  H1("7. Bon pour accord"),
  P("Le Client déclare accepter le présent devis n° AKN-DEV-2026-002 pour un montant total de 3 000 000 FCFA."),
  P(`Fait à Bamako, le ${BLANK}`),
  table([
    ["POUR LE CLIENT — GOZEN (Bon pour accord)", "POUR LE PRESTATAIRE — Aken"],
    ["Nom et prénom : ______________________\nQualité : ______________________\nMention manuscrite « Bon pour accord »\n\nSignature et cachet :\n\n\n\n", "Monsieur Abdoul Karim Traoré\nExerçant sous le nom commercial Aken\n\nSignature et cachet :\n\n\n\n"],
  ], [4653, 4653]),
];

const doc = new Document({
  creator: "Aken", title: "GOZEN — Devis",
  styles: styles(), numbering: numbering(),
  sections: [{
    properties: { page: PAGE },
    headers: { default: header("GOZEN — Devis AKN-DEV-2026-002") },
    footers: { default: footer("Aken · AKN-DEV-2026-002", false) },
    children,
  }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(__dirname + "/../client/Aken-Devis-GOZEN.docx", b); console.log("devis ok"); });
