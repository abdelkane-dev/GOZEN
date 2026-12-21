# Décisions — GOZEN

Format : une entrée par décision, datée, avec la raison.

## 2026-12-14 — Nom de la monnaie interne : « Zen »

- Les crédits des partenaires s'appellent **Zen** (anciennement « UV » / « Crédits GOZEN »). 1 Zen = 50 FCFA.
- Raison : nom retenu pour la maquette (distinct des revenus, qui restent à part).

## 2026-12-14 — Règles des Zen

- Achat par Orange Money, Moov Money ou en agence.
- Réservés à l'acceptation d'une mission, consommés à la fin, rendus en cas d'annulation.
- Jamais de solde négatif. Distincts des revenus du partenaire.
- Raison : éviter qu'un partenaire accepte une mission sans les moyens de la couvrir, et séparer l'argent de service de ses gains.

## 2026-12-14 — Maquette en HTML/JS vanilla, sans dépendance

- Pas de framework ni de bundler. Ouverture directe de `index.html` ou serveur statique.
- Raison : maquette légère, facile à partager et à relire. Le produit réel sera fait ensuite avec le backend.

## 2026-12-14 — Palette de couleurs

- Bordeaux `#941F32` (couleur principale), Corail `#D83B48` (accent), Ivoire `#F7F5F1` (fond), Bleu nuit `#202A39` (texte et contrastes), Champagne `#C6A56B` (détails, point de destination).
- Raison : identité de marque retenue ; le bleu nuit sert aux textes pour garder un bon contraste.

## 2026-12-14 — Polices

- Bricolage Grotesque (titres) et Instrument Sans (texte).
- Raison : choix de l'identité visuelle ; Instrument Sans pour le texte courant.

## 2026-12-14 — Logo

- Un « G » tracé comme une route, avec un point champagne à l'arrivée (destination).
- Raison : le logo évoque le trajet (route) et l'arrivée (point champagne).

## 2026-12-14 — Architecture future (backend)

- Django + Django REST Framework, PostgreSQL, Redis, Celery, WebSockets (Django Channels).
- Domaines : accounts, customers, partners, agencies, missions, services, wallets, credits, transactions, payments, vehicles, rentals, tracking, notifications, rewards, support, analytics, audit.
- Transactions atomiques avec `select_for_update` pour tout mouvement de Zen.
- Raison : choix d'architecture cible, à valider avant le démarrage du backend.

## 2026-12-14 — Sécurité (cible backend)

- Client et Partner : OTP SMS + Face ID / empreinte pour les actions sensibles.
- Control : mot de passe + TOTP + passkey (WebAuthn).
- Confirmation biométrique pour paiements, achats de Zen, retraits, ventes en agence, activation de dossier, changement de tarifs.
- Permissions par rôle et par agence côté serveur. Tentative d'accès refusée journalisée. Journal d'audit.
- Documents d'identité chiffrés. Base séparée par rôle d'accès, ou row-level security.
- Isolation : un client ne voit que ses commandes ; un agent ne voit que son agence et ses pages.
- Raison : données d'identité et argent mobile. Ces contrôles ne peuvent être faits que côté serveur.

## 2026-12-14 — Sécurité dans la maquette

- Les contrôles sont simulés dans le navigateur (`js/sec.js`) pour montrer les parcours. Ils ne protègent rien.
- Raison : montrer le parcours utilisateur avant le backend réel.

- 2026-12-14 : Control en mode clair par défaut, sombre en option (demande client). Ajout des pages agence litiges/guichet/inscription/caisse, car les clients viennent physiquement en agence.
- 2026-12-14 : Déploiement Vercel par connexion Git (projet gozen-maquette), site statique sans build, en-têtes de sécurité stricts (CSP sans script inline).


## 2026-12-15 — Réseau d'agences et postes agents (maquette)

- Le réseau de démonstration comporte plusieurs agences et postes, avec une équipe cible de 5 à 6 agents répartis entre les sites.
- Un agent est rattaché à une agence et à un poste fonctionnel : accueil clients, vérification des dossiers partenaires, caisse et vente de Zen, opérations et flotte, ou service client et litiges.
- Les postes peuvent partager des tâches. Les droits de consultation et d'action doivent néanmoins rester limités au périmètre agence et aux responsabilités attribuées.
- L'administration centrale dispose d'une vue transversale sur les clients, partenaires, missions, agences, agents, opérations, finances et journaux d'audit. Elle seule conserve les actions sensibles globales (tarification, suspension/réactivation globale, paramètres, droits et arbitrages financiers).
- Les clients et partenaires peuvent être reçus au guichet : l'agent agit comme opérateur assisté, sélectionne le profil concerné, enregistre la demande et remet un reçu ou un numéro de suivi de démonstration.
- Toutes les actions d'agent sont journalisées dans la maquette avec l'identité de l'agent, l'agence, l'heure, l'objet concerné et le résultat. Les rôles et contrôles restent simulés côté navigateur.


## 2026-12-15 — Habilitations multi-agences GOZEN Control

- Six agents de démonstration répartis sur ACI 2000, Hamdallaye, Badalabougou et Faladié.
- Profils : accueil/responsable, caisse, dossiers partenaires, opérations terrain, support et polyvalent.
- L’administration peut réaffecter un agent, modifier son profil ou suspendre son accès. Les changements sont journalisés.
- Les agents voient les pages correspondant à leur profil et les données d’opération de leur agence. Les fonctions globales restent réservées à l’administrateur.
- Séparation simulée côté frontend, sans garantie de sécurité réelle avant un backend.


## 2026-12-15 — Décisions de design (refonte)

- Un seul produit : mêmes composants et même rythme pour Client, Partner et Control ; seul le thème change (ivoire, navy, clair/sombre). Raison : cohérence de marque.
- Bordeaux = action principale dans les trois applications ; or = sélection et état actif ; corail en accent seulement. Raison : une seule couleur d'action, lisible partout.
- Un seul bouton principal par écran, 52 px de haut ; zones tactiles de 44 px minimum. Raison : usage à une main, en extérieur.
- Texte de 11,5 px minimum, contraste AA, chiffres tabulaires. Raison : lisibilité au soleil et des montants.
- Listes : titre puis détail sur deux lignes, icône dans une pastille, valeur à droite. Raison : lecture rapide, plus de textes collés.
- Cartes de mission Partner lues de haut en bas (type, trajet, gain net, distance, action). Raison : décider en deux secondes.
- Barre d'onglets Partner à 5 entrées sur fond sombre, onglet actif souligné en or. Raison : cohérence avec le thème navy.
- Plein écran téléphone : l'application occupe tout l'écran, poignée discrète à droite pour revenir au choix des applis. Raison : rendu d'application native en démonstration.
- Photo du pilote recadrée (assets/rider-crop.jpg) sans le texte de l'affiche d'origine. Raison : image propre sur l'accueil.
- Cartes : tuiles OpenStreetMap adoucies par filtre CSS (ivoire / navy) au lieu de CARTO, qui exige désormais une clé d'API. Raison : le site en ligne affichait « API KEY REQUIRED » ; OSM est déjà permis par la CSP.
- Finitions dans des feuilles chargées en dernier (finish.css et une par application). Raison : petites modifications sans réécrire le design system existant.
- Control : détails dans un tiroir latéral, tableaux à chiffres alignés à droite et en-têtes collants. Raison : densité organisée, sans changer de page.

## 2026-12-15 — Plateformes, marques, outils agents

- Version Android distincte (Material 3 : barre à pastille, flèche de retour, puces à coche, onglets soulignés, boutons pilule) dans css/finish-platform.css ; iPhone garde les codes iOS. Raison : demande d'une vraie version Apple et Android.
- Mode téléphone : choix iPhone / Android sur le lanceur et paramètre ?os=. Raison : pouvoir présenter les deux versions sur un même téléphone.
- Logos de paiement officiels uniquement (Orange, Visa, Mastercard, Wave, Moov Africa), sources dans assets/pay/SOURCES.md. Raison : plus aucun faux badge.
- Favicons, icônes PWA et image de partage refaits depuis le logo officiel GOZEN.
- CSP : ajout de tile.openstreetmap.org (le joker *.tile... ne couvre pas le domaine nu). Raison : cartes bloquées en ligne sinon.
- Mentions « © GOZEN, propriété de GOZEN · conçu et développé par Aken » sur le lanceur, le studio, les profils et Control. Raison : Aken est l'agence qui réalise la maquette pour son client GOZEN.
- Control : fiche client/partenaire avec 19 outils, guide de résolution, plafond agent (10 000 FCFA, 100 Zen) puis validation admin ; espace Administration jamais visible pour un agent ; identités visuelles Agence et Administration distinctes.
- Profils Client et Partenaire complets (identité, sécurité, confidentialité, documents, performance, formation).
- Déploiement : gozen-maquette n'est plus relié à GitHub (le projet « gozen » reçoit les poussées) ; publication par le connecteur Vercel depuis ccr-fe13a414-6cigun-wip.

- 2026-12-15 — « Partenaire » devient « Pilote » (GOZEN Pilote) : mot courant pour les conducteurs de moto, couvre courses et livraisons. Mode clair par défaut dans les trois applications, rouge GOZEN en couleur principale ; mode sombre au choix.

## 2026-12-15 · Modèle d'argent : LigdiCash, séquestre GOZEN, Zen réservés aux pilotes
- Le client ne possède plus de Zen ni de portefeuille. Il paie chaque prestation via LigdiCash (Orange Money, Moov Money, Wave, carte). Le paiement en espèces est retiré du parcours client.
- GOZEN conserve l'argent (séquestre, `m.escrow` : held, released, refunded). Si la mission est accomplie, le pilote reçoit prix − commission GOZEN − frais LigdiCash pay-in. Sinon, le client est remboursé.
- Le retrait du pilote supporte les frais LigdiCash pay-out. Taux simulés : `settings.dcashIn` 2 %, `dcashOut` 1 %, modifiables par l'administration (Tarifs).
- Les Zen restent le droit d'accès des pilotes aux missions (achat en app ou en agence, consommés à chaque mission).
- Raison : demande du client GOZEN. Agrégateur confirmé par le client : LigdiCash.

## 2026-12-15 · Pages de connexion premium
- Client : bandeau rouge, carte de connexion, connexion Apple ou Google (simulée), mentions légales, comptes de démo repliables.
- Control : choix de l'espace « Espace Agence » ou « Administration » avant la connexion. Un compte agent qui choisit l'Administration est refusé, et la tentative est journalisée. Sur tablette et téléphone, le formulaire passe devant le visuel.

## 2026-12-15 · Remboursements, pénalités, trésorerie
- Annulation par le client : remboursement du prix moins les frais LigdiCash (déjà perçus par l'agrégateur, annoncés avant paiement).
- Litige ou annulation à la charge du pilote : GOZEN rembourse le client, puis le pilote rembourse GOZEN (montant + frais LigdiCash) sur 1, 3 ou 6 mois ; 30 % de chaque gain est retenu jusqu'au solde. Raison : GOZEN ne peut pas absorber les frais de l'agrégateur.
- Argent de l'entreprise en 4 comptes séparés : séquestre clients (bloqué), revenus GOZEN (seul compte payeur), caisses des agences, portefeuilles (pilotes et agents). Sorties : biométrie, liste blanche, plafond journalier, double signature au-delà de 500 000 FCFA, journal en partie double.
- La paie des agents est versée par l'Administration dans leur portefeuille personnel ; ils retirent via LigdiCash.

## 2026-12-15 · Deux applications : GOZEN Agent et GOZEN Admin
- GOZEN Agent est publiée sur les stores : connexion par matricule ou adresse professionnelle, sans inscription libre ni connexion Google. Aucune option d'administration n'y est visible.
- GOZEN Admin est interne, installée par GOZEN sur des appareils enrôlés ; elle n'apparaît pas dans le lanceur (`?app=admin`). Un compte agent y est refusé et signalé.
- Client et Pilote peuvent se connecter avec Apple ou Google (simulé) ; les pilotes ne prennent des missions qu'après vérification en agence.

## 2026-12-15 · Biométrie visible
- Face ID ouvre la caméra frontale (aucune image enregistrée ni envoyée) ; sans caméra, un visage animé la remplace. L'empreinte se valide par appui maintenu, sans menu contextuel.
- `Permissions-Policy` passe de `camera=()` à `camera=(self)` dans vercel.json : nécessaire pour afficher la caméra. Micro et géolocalisation restent bloqués.

## 2026-12-16 · Règles de travail SELLTIK adaptées à GOZEN
- **Méthode**
  - `CONTEXTE.md` est à lire en premier.
  - Le skill `.claude/skills/gozen-style` rassemble les goûts du porteur et les vérifications à faire avant chaque mise en ligne.
  - Crédits dans `CREDITS.md`, règles des logos dans `docs/marques.md`, audits dans `docs/securite-audit.md` et `docs/seo-audit.md`.
  - `.vercelignore` : la documentation et les outils ne sont pas publiés.
- **Mention Aken** : le nom seul, sans logo, dans les apps et le bas de page.
- **Devis**
  - Plus aucun délai écrit.
  - Passerelle LigdiCash avec séquestre.
  - Applications Pilote, Agent et Admin.
- **Aucune animation gratuite**
  - Les carrousels ne défilent plus tout seuls.
  - Les chiffres s'affichent directement, sans compteur animé.
- **Sécurité**
  - Anti double-clic global : un second clic sur le même bouton dans les 700 ms est ignoré.
  - Biométrie : repli « Valider avec le code PIN ». Une validation couvre les actions sensibles pendant 60 s.
  - Nouveaux en-têtes : COOP same-origin et X-Permitted-Cross-Domain-Policies.
  - La Permissions-Policy est élargie : passkeys et paiement autorisés sur le site seulement ; USB, série, Bluetooth, HID et MIDI coupés. La CSP est inchangée.
- **PWA et stores**
  - `sw.js` : écran « Pas de connexion » aux couleurs de GOZEN. Il ne met jamais en cache les autres origines ni l'API.
  - Nouveaux fichiers : `404.html`, `legal/` (conditions, confidentialité, suppression du compte) reliés depuis l'app Client, `llms.txt`, `humans.txt`, `robots.txt` (robots d'IA autorisés), `sitemap.xml`.
  - Dossier `store/` : fiches et checklist pour Client, Pilote et Agent, jamais pour Admin.
  - `assetlinks.json` n'est pas créé, car il faut d'abord la vraie clé de signature Android.
- **Réglages**
  - Apparence Clair / Sombre / Auto, clair par défaut.
  - Sons coupés et vibrations actives par défaut, dans Client et Pilote.
- **Décor de fête**
  - Réglé par l'admin seulement, dans Pilotage > Décor de fête : automatique, désactivé ou forcé, intensité discrète ou normale.
  - Il s'applique à toutes les apps : un liseré fin, plus une carte de vœux qu'on peut masquer.
  - Aucune animation, jamais devant le contenu. Les dates religieuses sont approximatives.
- **PC** : raccourcis clavier dans Agent et Admin.
  - `?` affiche l'aide, `/` va à la recherche, `T` change le thème.
  - `G` puis A, F, L, R ou P ouvre une page.
- **Outil** : `node tools/audit-front.mjs` vérifie qu'aucun bouton n'est mort. Résultat : 0 sur 2 749.

## 2026-12-16 · Finition visuelle : règles SELLTIK appliquées (`css/finish-rules.css`)
- **PC (≥ 1024 px, souris)** : boutons Agent/Admin 40 px, petits 32 px, jamais plus de 320 px ; champs 40 px ; colonne de connexion de 320 px. Raison : densité façon console web.
- **Traits** : plus de trait plein largeur sous les en-têtes de carte, les onglets, les en-têtes de tableau, le pied du menu et les barres d'action. L'espace et les fonds séparent.
- **Téléphone** : design inchangé. Corrigé : libellés et montants des indicateurs coupés, marges des cartes de l'accueil client, carte de fête collée, bouton Zen collé, contrastes AA (barre d'onglets client, textes gris d'Agent/Admin, frise d'étapes du Pilote en thème clair).
- **Tactile** : cibles de 44 px (boutons, champs, menu, onglets, icônes du haut, zoom de carte) ; liens, interrupteurs et pastilles gardent leur dessin avec une zone de toucher élargie.

## 2026-12-16 — Décor de fête refait (js/fest.js, css/fest.css)

- **Qui décide** : l'admin seul, dans Pilotage → « Décor de fête ». Le réglage vaut pour Client, Pilote, Agent et Admin.
  - Mode automatique (calendrier), désactivé ou fête forcée ; 3 intensités : discret (rien ne bouge), normal, festif.
  - Dates et messages modifiables ; aperçu clair et sombre ; confirmation avant d'appliquer ; journal d'audit.
- **Fêtes** : Noël, Nouvel An, Korité, Tabaski, Maouloud, Indépendance du Mali (vert, or, rouge). Dates religieuses à confirmer chaque année.
- **Rendu** : guirlande dans sa propre bande sous l'en-tête (téléphone) ou sous le logo (Agent, Admin) ; filigrane derrière le contenu des cartes ; givre à Noël ; carte de vœux ; ambiance derrière le contenu ; vœux dans la barre d'espace sur PC.
- **Raison** : règles reprises de SELLTIK (« l'expérience d'abord ») : jamais devant le contenu ni un bouton, aucun clic capté, contraste AA, aucune ambiance pendant une feuille, une saisie, un suivi, un paiement ou la biométrie, mouvement coupé si le téléphone le demande.
- Le décor est porté par `<html data-fest data-fxi data-fxa>` et par les classes des rendus : aucun nœud ajouté à la main (morphdom).

## 2026-12-16 · Contrat d'API du back-end (`docs/backend/`)
- `docs/backend/api.md` est la source unique du futur serveur (Django + DRF + PostgreSQL) : trois publics, `/v1` (Client, Pilote), `/agent/v1` (GOZEN Agent), `/admin/v1` (GOZEN Admin, domaine séparé). Un jeton agent est refusé sur toute route admin ; isolation par agence (`agency_id` + RLS).
- `node tools/build-api.mjs` génère `js/api-routes.js`, `openapi.json` (OpenAPI 3.1) et `couverture.md` ; `--strict` échoue s'il reste une action `data-a` sans route ni mention « locale ».
- `js/api.js` (`api.call`) est la seule couche à brancher sur le vrai serveur. Les opérations d'argent de `ops.js` (table `OPS_API`) passent déjà par lui : route vérifiée, rejeu sans double effet. Raison : une seconde fin de la même mission versait deux fois ; les montants visibles restent identiques.

## 2026-12-16 · Codes QR signés à la place des codes-barres
- Tout document qui prouve quelque chose porte un QR signé (`js/qr.js`, `secureQR`) : reçus client, preuve de livraison, suivi partagé, parrainage, code de réception ; reçus de Zen, retrait, badge et versement du pilote ; reçus de caisse, bons de remboursement, bordereau de clôture, étiquette de colis et passage à l'accueil côté agence.
- Format `GZ1.type.ref.montant.date.nonce.signature` : falsifier le montant ou la référence casse la signature. Aucune donnée personnelle dans le QR. Un code court XXXX-XXXX sert de secours lisible.
- Vérification : outil « Vérifier un QR » pour l'agent (journalisé) et scan simulé du QR client par le pilote à la livraison (la saisie du code reste possible).
- Raison : le code-barre était décoratif et copiable. Dans la maquette la signature est simulée (empreinte locale) ; le vrai serveur signera en HMAC-SHA256 avec une clé tenue côté serveur.
- Les codes promo ne sont pas en QR : ils sont communs à tous et ne prouvent rien.

## 2026-12-17 — Carte vectorielle MapLibre (Plan, Satellite, Relief 3D)

- Moteur : MapLibre GL JS 5 (BSD-3), copié dans `js/lib/maplibre/` (version UMD : la 6 n'existe plus qu'en module ES). Code dans `js/map-gl.js`.
- Fonds sans clé : OpenFreeMap « liberty » repeint (clair façon grandes applis de cartes, sombre marine), libellés en français ; Esri World Imagery pour « Satellite » avec rues et quartiers par-dessus ; « Relief 3D » = carte inclinée à 60° avec bâtiments en volume.
- Choix du fond mémorisé dans `S.ui.mapLayer`. Motos, voitures et tricycles vus de dessus, tournés selon le cap, déplacés en continu ; fiche pilote au survol ou au toucher ; regroupement en vue large ; itinéraire bordeaux avec flèches de direction, partie parcourue grisée ; mode « Suivre la course » (caméra inclinée derrière la moto).
- Repli : si WebGL ou le chargement des styles échoue (ou `?map=leaflet`), l'ancienne carte Leaflet de `js/map.js` reprend la main.
- CSP (`vercel.json`) : ajout de tiles.openfreemap.org et server.arcgisonline.com (img-src, connect-src) et de `worker-src blob:` / `child-src blob:` (MapLibre calcule les tuiles dans un worker).
- Raison : le porteur jugeait la carte grise « moche et inutile » ; il veut une vraie carte, en 3D et satellite, avec des véhicules animés. Positions toujours simulées (« GPS simulé »).

## 2026-12-17 · Agent et Admin sur téléphone : un seul conteneur qui défile
- Sous 860 px, la zone principale est le seul conteneur qui défile (100dvh), chaque nouvelle page revient en haut (`ctlScrollTop`) et la zone principale forme sa propre pile pour que le menu passe toujours devant.
- Raison : la zone principale ne défilait pas, le contenu passait au-dessus du menu et une page courte semblait vide après une page longue.

## 2026-12-17 · GOZEN Agent : « Mon guichet », un client à la fois
- Nouvelle page d'accueil de l'agent (`a_flow`, js/control-guichet.js) : Ticket → Prise en charge → Traitement → Clôture → Avis client (simulé). Une grande action par étape ; l'appel d'un autre client est bloqué tant que le client en cours n'a pas été noté (ou a refusé de noter). Un bandeau rouge ramène au client en cours depuis toutes les pages.
- La note des clients alimente « Ma note » et la prime qualité (barème simulé : 4,5 = 100 %, 4,2 = 70 %, 3,8 = 40 % de 30 000 FCFA).
- Vente de Zen en 3 étapes (pilote, montant et paiement, confirmation) puis reçu QR.
- Bouton plein écran dans la barre du haut (API Fullscreen, repli CSS qui masque le menu).
- Raison : le porteur veut un processus de guichet clair « comme en agence Orange », et la recherche de « Nouvelle vente » renvoyait au tableau de bord dès la 2e lettre (pilotes de démo sans téléphone : erreur de rendu, puis reprise vers l'accueil).

## 2026-12-17 · Admin : actions principales et argent vérifié
- Chaque page d_* a une zone « Actions principales » (1 bouton principal, 1 à 3 secondaires) ; le tableau de bord a un bandeau « À faire maintenant » (validations, litiges, retraits pilotes, paie des agents, recharges, réclamations et dossiers) avec un bouton direct (js/control-admin.js).
- Finances : lignes du journal cliquables (détail, débit/crédit, fiche, mission, reçu), retraits des pilotes (à payer et historique), remboursements clients, commissions par agence.
- Notifications : « Envoyer une annonce » (simulé, journalisé). Réclamations : l'administration voit tous les tickets ; liens vers les pages d_ (plus de saut vers l'espace agence).
- Données de démo ajoutées une fois (fictives) : 2 validations, 2 retraits pilotes, 2 réclamations.
- Plein écran : on réutilise le bouton de la barre du haut (js/control-guichet.js).
- Raison : le porteur ne voyait pas les actions principales et certaines zones d'argent semblaient vides ou inactives. Vérifié par un script qui clique tout (0 tiroir vide, 0 clic sans effet, 0 erreur) et un parcours argent de bout en bout.

## 2026-12-18 — Applications séparées et hiérarchie des droits
- Sur PC, la vue « Client + Pilote » et les onglets du haut sont supprimés. Chaque application a sa propre adresse ; la racine montre le choix des applications. Raison : le porteur veut une séparation conceptuelle, pas seulement visuelle.
- Hiérarchie stricte (js/control-roles.js) :
  - Admin : 4 niveaux. Super-administration (tout), Opérations, Finances, Technique (aucun accès à l'argent).
  - Agent : 3 grades. Directeur d'agence, Chef d'équipe, Agent. Les 4 agences sont totalement séparées : aucune ne voit les autres ; seul l'admin voit tout (le siège de l'administration est à ACI 2000).
  - Pilote et Client : leurs actions seulement.
- Interrupteurs de droits :
  - L'admin gère selon son niveau. Super : tous, dont les autres admins non super. Opérations : agents, pilotes, clients. Finances : pilotes, clients. Technique : agents.
  - Un directeur ou un chef gère seulement les agents de grade inférieur de sa propre agence, et seulement les droits qu'il possède.
  - Personne ne modifie ses propres droits.
  - La loi est vérifiée dans `setRight` (ops.js), pas seulement dans l'interface. Chaque changement est inscrit au journal d'audit.
- Un agent n'ouvre jamais l'administration, même avec tous ses interrupteurs actifs.
- Les interrupteurs Pilote et Client coupent vraiment l'action : missions, achat de Zen, retraits, location, commandes, codes promo.
- Le choix iPhone / Android est supprimé partout : l'habillage suit automatiquement le téléphone utilisé (`?os=` reste possible pour les tests).

## 2026-12-18 — Bouclier anti-fraude et anti-modification
- js/shield.js agit pour de vrai dans la maquette :
  - registre SHA-256 des fichiers (js/manifest.js) vérifié au démarrage ;
  - fonctions de sécurité et registre d'actions figés : une modification est annulée ;
  - tout script, cadre ou élément étranger (extension, outil d'IA) est retiré ;
  - 3 accès refusés en 10 min, ou 60 actions en 20 s, mettent le compte en révision : session coupée, connexion refusée.
- Décision finale par l'admin (super, opérations ou technique) : réactiver s'il s'agit d'une erreur, révoquer s'il s'agit d'une fraude. La super-administration n'est pas bloquée automatiquement : elle reste sous double signature.
- La simulation d'attaques montre honnêtement ce qui passe : environ 99 % arrêté, quelques attaques très soignées passent la première ligne, et quelques vrais comptes sont gênés.
- Raison : le porteur veut détecter, signaler et bloquer toute fraude ou modification, et tester avant la production.
- Limite : dans un navigateur, un attaquant déterminé peut tout contourner. En production, ces contrôles doivent aussi tourner sur le serveur et dans l'application native (voir docs/ia-et-securite.md).

## 2026-12-18 · Test de charge et passage à l'échelle

- **Décision** : page Admin « Test de charge » (`js/control-load.js`). Elle rejoue l'activité d'une entreprise installée (jusqu'à 50 000 clients, 10 000 pilotes, 4 agences) sur un état isolé, avec les vraies opérations de `ops.js`, puis vérifie les invariants (identifiants uniques, une seule mission active par pilote, argent et Zen conservés).
- **Raison** : prouver que les règles tiennent quand des milliers d'actions arrivent en même temps, sans toucher aux données de la démo.
- **Corrections trouvées par le test** : index de mission active par pilote (`p.cur`), alerte des 15 pilotes libres les plus proches au lieu de tous, garde contre une double clôture, index `byId` pour les grandes listes, cache d'idempotence borné à 5 000 clés.
- **Limite honnête** : c'est un seul navigateur. La vraie charge simultanée se mesurera sur le serveur (base, files, verrous).

## 2026-12-18 · Site public : navigateur seulement, clair et sombre

- **Décision** : `site.html` renvoie vers l'application dès qu'elle tourne installée (mode autonome). Le site suit le thème du système, avec un bouton clair / sombre mémorisé.
- **Raison** : une application installée ne doit jamais montrer la vitrine publique.

## 2026-12-18 · Test géant (millions d'utilisateurs) et index de passage à l'échelle

- **Décision** : `tools/load-giant.mjs` rejoue hors interface 20 millions d'utilisateurs (19 M clients, 1 M pilotes), les 4 agences avec toute la hiérarchie (directeurs, chefs d'équipe, agents) et 4 administrateurs, avec une pointe de 10 millions d'actions dans la même seconde. Les contrôles sont faits au fil de l'eau : chaque mission finie est vérifiée (payée, versée ou remboursée une seule fois) puis archivée. Le rapport est écrit dans `js/load-report.js` et affiché dans Admin > Contrôle > Test de charge.
- **Raison** : 20 millions de fiches ne tiennent pas dans un onglet ouvert à la main ; le même code métier tourne dans un Chromium sans écran avec une grande mémoire.
- **Corrections trouvées** : index géographique des pilotes libres (grille, un pilote occupé en sort et y revient à la fin de sa course), index des identifiants incrémental (`byId`), journal en ajout seul pendant le test (l'ajout en tête d'une liste de 300 000 lignes prenait 25 s), ventes de Zen identiques dans la même seconde : chaque reçu a désormais son numéro, un vrai double envoi reste bloqué.
- **Limite honnête** : un seul cœur de processeur. En production, la charge se répartit sur plusieurs serveurs et une base de données.

## 2026-12-18 · Navigateurs et conditions

- Testé avec Chromium et WebKit (moteur de Safari, WebKitGTK 2.52) : mêmes écrans, mêmes résultats au test de charge. Firefox n'a pas pu être lancé dans cet environnement (téléchargement refusé), à refaire sur un poste.
- Conditions : petits téléphones (360×640), grands téléphones, tablette, PC, réseau 3G lent, processeur ralenti ×4, mode sombre, animations réduites, téléphone en anglais, coupure réseau.

## 2026-12-18 · Avis de visite dans l'app du client, jamais sur l'écran de l'agent

- **Décision** : à la clôture d'un passage en agence, l'avis est demandé par une notification dans l'application du client ou du pilote (SMS si la personne n'a pas de compte). L'étape « tournez l'écran vers le client » est supprimée de l'écran Agent.
- **Raison** : l'agent ne doit jamais montrer son écran (données d'autres clients, caisse). Une note donnée devant l'agent n'est pas libre.
- **Règles** : un avis envoyé ne se modifie ni ne s'efface, par personne (stockage en ajout seul côté serveur, objet figé dans la maquette). L'agent voit sa moyenne et les commentaires, sans nom ni numéro de ticket.

## 2026-12-18 · Bouton clair/sombre dans l'en-tête des 4 applications

- Client et Pilote : bouton soleil/lune à côté de la cloche. Agent et Admin : bouton lune dans la barre du haut, sur PC comme sur téléphone. Le choix est gardé sur l'appareil.

## 2026-12-18 · Carte à l'échelle de millions de pilotes

- **Décision** : au-delà de quelques centaines de pilotes, la carte n'affiche plus un marqueur par pilote. Le serveur agrège les positions par cellule (≈ 650 m, grille ou H3 selon le zoom) et la carte dessine une densité (zoom ville) puis des pastilles chiffrées (zoom quartier). Route prévue : `GET /admin/v1/fleet/cells?z=&bbox=`.
- **Maquette** : bouton « Vue réseau · 1 M » sur la page Flotte de l'Admin, 1 000 000 de pilotes simulés répartis par quartier, rien sur le fleuve.

## 2026-12-18 · Bibliothèque de carte chargée à la demande

- **Décision** : `maplibre-gl.js` (1 Mo) n'est plus chargé au démarrage. Il se charge au premier écran qui montre une carte, avec contrôle d'empreinte SHA-256 (attribut `integrity`, valeur lue dans le registre `js/manifest.js`). Échec ou empreinte fausse : repli Leaflet.
- **Gain** : Client et Pilote démarrent avec 2,1 Mo au lieu de 3,1 Mo. Agent et Admin chargent la carte dès la connexion (carte en fond).
- **Bouclier** : ce fichier précis est déclaré comme script attendu, tout autre script ajouté reste bloqué.

## 2026-12-18 · Résultat du test géant (20 millions d'utilisateurs)

- 19 millions de clients, 1 million de pilotes, 4 agences avec toute leur hiérarchie, 4 administrateurs : **45,9 millions d'actions, 26 types d'action, 0 anomalie**.
- La pointe : 9,2 millions d'actions dans la même seconde simulée. Le calcul a pris 250 s sur un seul cœur, 117 min pour tout le test.
- Palier intermédiaire : 2 millions d'utilisateurs, 3,6 millions d'actions en 93 s, 0 anomalie.
- 1,4 million de commandes annulées faute de pilote libre pendant la pointe, toutes remboursées : la flotte simulée est volontairement trop petite pour cette pointe.

## 19/12/2026 — Préparation stores et référencement
- Pilote : suppression du compte dans l'appli (Profil, Confidentialité) et écran d'information avant le partage de position en arrière-plan. Raison : exigences Apple (5.1.1 v) et Google Play (position en arrière-plan).
- Site public : données structurées (Organisation, Service, questions fréquentes), adresses propres sans « .html » dans le sitemap, liens légaux en pied de page, `llms.txt` réécrit pour les assistants IA. Raison : visibilité Google et IA.
- Manifeste : orientation libre (téléphone, tablette, PC), « GOZEN Agent » au lieu de « Control ».
- `store/checklist.md` : liste complète de mise en production (Android 16 / API 36, Xcode 26, fiches, domaine, Search Console, Google Business Profile).

## 19/12/2026 — Téléphone et robustesse
- Accueil : la page défile au doigt sur téléphone (le cadre plein écran bloquait le défilement). Poignée « Revenir au choix des applications » retirée sur téléphone.
- Fin de la page « Un souci d'affichage » : une session enregistrée qui pointe vers un compte disparu renvoie à la connexion ; en dernier recours, l'espace se déconnecte puis, si besoin, les données de démo sont reconstruites, sans écran d'erreur. 27 états cassés testés sur iPhone, Android et PC.

## 20/12/2026 — Refonte Client façon MOUV (1er espace livré)
- **Mode sombre par défaut** (remplace « clair par défaut ») : migration unique `ui.client.v3`, le choix reste modifiable dans Moi.
- **3 onglets** : Accueil, Mes courses, Moi (« Mes adresses » passe dans Moi). Accueil = 3 grosses tuiles + lieux connus de Bamako + micro (dictée simulée).
- **Moto + voitures** : service `auto` avec Eco, Premium, VIP (photos Pixabay, licence commerciale libre, sources dans `assets/cars/SOURCES.md`). Tarif de secours `TARIFF_DEFAULT` pour les anciennes données.
- **Espèces + Mobile Money** : en espèces, rien n'est conservé par GOZEN (`escrow: 'cash'`), le pilote garde le prix, la commission est ajoutée en Zen à la mission (modèle Heetch). Mobile Money reste protégé (séquestre).
- **Couleurs qui ont un sens** : bouton principal vert (on y va), SOS rouge, attente orange ; le bordeaux reste la marque.
- **Voix** : statut lu à voix haute (synthèse vocale du téléphone, français), bouton « Écouter » sur les écrans clés.
- Code : `js/client-v3.js` et `css/client-v3.css` remplacent certains écrans sans réécrire `client.js`. Parcours : 5 étapes pour un trajet, 6 pour un colis.
- À faire au moment de l'Admin : compter les commissions des courses en espèces dans le modèle de revenus unique.

## 20/12/2026 — Refonte Pilote façon MOUV (2e espace livré)
- **Sombre par défaut** (migration unique `ui.partner.v3`), **3 onglets** : Route, Argent (revenus + Zen), Moi.
- **Interrupteur En ligne géant, deux touches pour changer** (la 1re l'arme pendant 4 s) : évite de passer hors ligne par erreur dans la poche ou sur la moto.
- **Carte « Nouvelle course »** : montant pour le pilote en très gros, distance jusqu'au départ, trajet, mode de paiement, coût en Zen ; Accepter (vert, plus large) et Refuser (rouge). Lue à voix haute.
- **Course** : un seul gros bouton vert par étape, encadré « Encaissez en espèces » pour les courses payées en espèces, bouton « J'ai encaissé · Terminer ».
- **Espèces côté argent** : non retirables (déjà dans la poche du pilote, `payoutAvailable` les exclut), commission affichée comme payée en Zen.
- Code : `js/partner-v3.js` et `css/partner-v3.css` habillent `partner.js` sans le réécrire.

## 20/12/2026 — Client et Pilote : design épuré façon Heetch / MOUV (reprise)
- Retour du client : la première refonte était trop chargée (cartes colorées, gros titres, boîtes d'info empilées).
- Décision : carte plein écran + un seul panneau en bas + une seule action principale, sur les deux apps.
  - Client : « Où allez-vous ? » avec micro dans le champ, 3 puces (Course, Colis, Plus), 3 lieux en liste. Choix du véhicule et du paiement en listes simples (photo, attente, places, prix). Récapitulatif en un seul bloc.
  - Pilote : gain du jour en pastille en haut, alerte en petite pastille, bouton rond GO (deux touches pour confirmer). Nouvelle course : montant, départ et arrivée, Refuser / Accepter.
- Jetons communs `--k-*` (sombre par défaut, clair disponible), une seule famille de texte (Instrument Sans), Bricolage pour les prix. Vert réservé à « on y va » ; plus de bandeau rouge en en-tête ; messages courts en petite bulle.
- La logique (espèces, voix, SOS, étapes) est inchangée : seul l'affichage change (`js/client-v3.js`, `js/partner-v3.js`, `css/client-v3.css`, `css/partner-v3.css`).

## 20/12/2026 — Clair par défaut, profils courts, commande en 2 écrans
- **Mode clair par défaut** sur Client et Pilote (remplace « sombre par défaut ») ; le sombre reste au choix dans Paramètres. Raison : demande du client, lisibilité en plein soleil.
- **Profils** Client et Pilote : une liste courte (5 lignes max) + une page « Paramètres » qui range le reste (thème, voix, compte, sécurité, badge). Raison : trop d'options répétées.
- **Commande Client** : « Où allez-vous ? » → choix de la course avec paiement et bouton « Commander » sur le même écran (plus d'étape paiement ni récapitulatif). Raison : aussi simple que Heetch / MOUV.
- **Écrans secondaires** (commandes, paiements, fidélité, revenus, Zen, missions) : cartes blanches sobres à la place des gros blocs rouges ou foncés.
- **Décor de fête** retiré des téléphones (il passait sur les titres) ; il reste sur l'espace Agence/Admin.
- Un seul message (toast) visible à la fois.

## 20/12/2026 — Quartiers réels, tarif du soir, classement, historique, défis
- **Quartiers** : 26 quartiers réels de Bamako ajoutés (communes I à VI + Kalaban Coro) ; « Centre-ville » remplacé par « Dabanani ». Raison : les gens ne connaissent pas « centre-ville ».
- **Prix** : toujours fixé avant la commande, sans négociation (comme Heetch). **Tarif du soir** : +20 % de 21 h à 6 h, +35 % si départ ou arrivée en zone à risque. Heures, pourcentages et zones réglables par l'Admin (Tarifs et offres). Liste des zones à risque = démonstration, à valider par GOZEN.
- **Classement officiel des pilotes** : mensuel, score mixte (10 pts/course + note + ponctualité − annulations), en direct, visible par clients, pilotes et Admin. Cadeaux top 3/5/10 choisis par l'Admin. Les courses des autres pilotes sont simulées pour montrer le direct.
- **Historique** Client et Pilote : trajets et argent groupés par jour, filtres Tout / Trajets / Argent.
- **Défis du mois** (Client) : 3 et 5 courses, 2 colis, 10 courses (tirage), parrainage ; récompense = code promo utilisable au paiement.
- Nouveau module `js/gozen-plus.js` + `css/gozen-plus.css` chargés après les modules d'origine.

## 20/12/2026 — Cartes visibles, défis rentables, montants au lieu de %, gains et pertes

- **Cartes** : la carte était déjà interactive (MapLibre, glisser et zoomer à deux doigts). Les captures « bizarres » venaient de l'environnement de test qui bloquait les serveurs de tuiles. Environnement « GOZEN » créé avec tiles.openfreemap.org et tile.openstreetmap.org pour vérifier la vraie carte. Accueils Client et Pilote : panneau du bas plus court, carte cadrée au-dessus des panneaux (`pad`), comme Heetch.
- **Défis du mois** : seuils relevés pour rester rentables (une course rapporte ~130 F de commission). 15 courses = jusqu'à 700 F ; 30 courses = course offerte (1 000 F max) ; 8 colis = jusqu'à 1 000 F ; 50 courses = tirage au sort. Parrainage versé après la 5e course de l'ami.
- **Pas de pourcentage pour les clients et les pilotes** : montants en FCFA (« Tarif du soir : +300 F », « 2 125 F de moins que la semaine passée »). Le pourcentage reste seulement en petit à côté.
- **Pilote › Argent** : filtre Jour / Semaine / Mois / Année.
- **Admin › Finances** : tableau « Gains et pertes de GOZEN » (jour, semaine, mois, année). Comptabilité d'engagement : la commission compte à la fin de chaque course, payée en Mobile Money ou en espèces (via Zen). Les ventes de Zen sont de l'argent encaissé mais pas encore gagné, donc hors résultat (sinon double comptage). La trésorerie (control-money) reste en comptabilité de caisse : elle n'est pas fausse, elle compte les ventes de Zen au lieu des commissions espèces. Modèle simulé, signalé comme tel.
- Bug corrigé : `gzpHash` inexistant cassait le classement (renommé `gzpHashStr`).
- `DATA_GEN` passé à `2026-12-20b` (nouvelles descriptions des codes promo).

## 20/12/2026 — Un seul modèle économique pour toute la maquette

- Fini les chiffres au hasard : `ecoDay()` (js/gozen-plus.js) calcule chaque jour à partir des vraies règles : prix moyen réel (tarif moto/colis entre les 35 quartiers, trajets de 1 à 12 km : 1 261 F et 1 633 F), commission, tarif du soir, frais express, codes promo actifs, défis du mois (part des clients qui atteignent chaque seuil, loi géométrique), parrainage, cadeaux du classement (valeur lue dans les libellés choisis par l'Admin), salaires réels des agents (TR_SALARY), loyers des agences, serveurs.
- Hypothèses affichées et modifiables dans Admin › Finances : 180 pilotes aujourd'hui (60 il y a un an), 9 courses par pilote et par jour, 6 courses par client et par mois, 55 % en Mobile Money, 15 % de colis, 6 % des courses avec un code promo.
- Résultat par défaut : ~7,2 M F gagnés, ~4,4 M F dépensés, ~2,7 M F de résultat par mois aujourd'hui ; perte d'environ 0,7 M F par mois il y a un an (60 pilotes). Une course moyenne est détaillée : part du pilote, gain et dépense de GOZEN.
- Frais LigdiCash des courses : payés par le pilote (comme affiché dans son écran). GOZEN ne paie que les frais sur les achats de Zen.
- Pilote Moussa : un an d'historique réaliste (6 à 12 courses par jour, vrais prix, 45 % espèces), retraits hebdomadaires. Classement : courses du mois réalistes (6 à 11 par jour). Accueil Admin branché sur le même modèle.

## 20/12/2026 — Bloc 3 : paiement simplifié

- Vérifié chez Heetch (heetch.com, guide chauffeur Mali ; support Heetch Côte d'Ivoire) : le passager paie en espèces ou en Mobile Money ; en espèces le chauffeur est payé tout de suite ; la commission Heetch est variable (10 à 25 %, moyenne annoncée 22,9 % en Côte d'Ivoire). GOZEN garde 10 % et fait payer sa part des courses en espèces d'avance avec les Zen.
- Deux modes clairs au paiement : **Mobile Money** (GOZEN garde l'argent, paie le pilote quand le QR est scanné à l'arrivée, rembourse si la course est annulée) et **Espèces** (le client paie le pilote ; la part GOZEN est déjà payée en Zen).
- Livraison de colis : photo au départ, photo à l'arrivée (envoyées à GOZEN), puis QR du destinataire scanné par le pilote, ou QR du pilote scanné par le client. Plus de code à 4 chiffres ni de signature. Les fiches Admin et Client montrent les photos reçues et qui a scanné.

## 20/12/2026 — Bloc 4 : publicités sponsorisées
- **Décision** : une seule annonce à la fois, toujours marquée « Sponsorisé », bouton ✕ toujours visible (cachée 24 h), aucun lien externe (l'offre s'ouvre dans GOZEN). Client : accueil. Pilote : seulement dans Argent, jamais pendant la conduite. Rien ne s'affiche sans validation Admin (page Admin › Publicités : valider, pause, refuser, journalisé).
- **Raison** : rapporter de l'argent sans gêner un public peu lettré ni distraire un pilote en route. Annonceurs fictifs (aucune vraie marque imitée).
- **Chiffres** : prix par jour (2 500 à 5 000 F) ; le revenu des annonces validées entre dans le modèle économique (`gains.ads`) et dans Admin › Finances.

## 20/12/2026 — Agence : vrais chiffres du modèle
- **Décision** : le tableau Agence affiche « Votre agence sur 30 jours » (pilotes, courses, Zen vendus, commission rapportée, salaires, loyer, ce que l'agence rapporte ou coûte). Les petites courbes des tableaux Agence et Admin viennent du modèle (`ecoSpark`), plus de séries au hasard.
- **Raison** : demande du porteur de projet : mêmes règles partout (Client, Pilote, Agence, Admin), pour voir ce que GOZEN gagne et perd.

## 20/12/2026 — Carte d'abord + menus simplifiés (bloc 5, 1re partie)
- **Carte plein écran (Agence, Admin)** : seulement la recherche et trois boutons « Liste · Filtres · Zones ». La liste, les filtres et les cercles des zones ne s'affichent que si on les demande. Raison : demande du porteur de projet, voir l'intérieur de la carte.
- **Téléphones (Client, Pilote)** : plus de boutons + et − (on zoome avec deux doigts, comme Heetch), « Bonjour » remonté dans la barre du haut avec le bouton d'écoute, tuiles Classement / Défis sur une ligne fine, pub à gauche pour ne pas cacher les boutons de la carte.
- **Menus** : Agence = Aujourd'hui, Flotte, Pilotes, Problèmes, Caisse + Réglages ; Admin = Aujourd'hui, Flotte, Personnes, Problèmes, Argent, Chiffres + Réglages. Mêmes pages et mêmes droits ; une page non classée tombe dans Réglages.
- **Accueil Admin** : clients, pilotes, courses, recharges et commission tirés du modèle économique (plus de 12 480 / 335 / 437 fixes).

## 20/12/2026 — Automatisation (bloc 5, 2e partie)
- **Décision** : un « robot GOZEN » (simulé, toutes les 3 s) applique 4 règles réglables dans Admin › Automatisation : attribuer une course en attente au pilote libre le plus proche qui a assez de Zen (après 90 s) ; payer seul un retrait sous un plafond (50 000 F) si le pilote n'a pas de dette, sinon le laisser à l'Admin ; relancer par SMS une recharge non payée (après 30 min) ; prévenir un pilote sous 20 Zen (1 fois par jour). Interrupteur général et une coupure par règle.
- **Garde-fous** : chaque geste est écrit dans le journal d'audit au nom de « Robot GOZEN » ; réglages bornés et réservés à l'Admin ; on laisse toujours quelques courses au pilote de démo en ligne, et sa propre course au client de démo.
- **Raison** : moins de travail répétitif pour les agences et l'Admin ; les cas difficiles (dettes, gros montants) restent humains. En production : tâche planifiée côté serveur, idempotente (routes `/admin/v1/automation`).

## 20/12/2026 — Admin et Agence séparés, menus sans doublons, « Vous êtes ici »
- **Admin ≠ Agence** : deux applications séparées. Un compte Admin n'ouvre aucune page Agence (et l'inverse) ; la bascule « Agence | Administration » est supprimée. Raison : demande du porteur de projet (applications complètement séparées).
- **Menus** : Notifications retirées du menu (déjà la cloche en haut). Pages qui se répétaient regroupées sous une entrée avec des onglets : Admin « Équipe et droits » (Équipe, Droits et accès, Rôles, Problèmes des agents), « Sécurité » (Alertes, Journal d'audit, Bouclier) ; Agence « Équipe et droits » (Mon équipe, Mes droits).
- **Ma position** : point bleu « Vous êtes ici » sur la carte du Client (avec les pilotes proches) et du Pilote (avec les autres pilotes en gris et les clients en vert). Positions simulées.
- **Accueil Client rangé** : en haut seulement le profil et la cloche ; la pub prend la largeur ; les boutons de la carte sont dessous ; le bouton d'écoute passe dans la barre de recherche, à côté du micro.
- **Prix** : la liste des services n'affiche plus de prix fixe (« dès … ») mais « Prix selon la distance » ; le prix exact reste montré avant validation.
- Rappel : seuls les clients lancent des courses (l'agence peut en lancer une au nom d'un client présent au guichet) ; les pilotes les prennent.

## 20/12/2026 — Automatisation : paie préparée et résumé du soir
- **Paie des agents** : le robot prépare la liste et le total le jour de paie (20 par défaut) ; le versement reste validé par l'Admin avec la biométrie (argent sensible : jamais versé seul).
- **Résumé du jour** : chaque soir (20 h par défaut) : courses, gagné, dépensé, reste, gestes du robot ; visible aussi en direct sur la page Automatisation.
- **Interrupteurs** : ne sont plus bloqués par l'anti double-touche (gardé pour les boutons de paiement).

### 20/12/2026 — « Où allez-vous ? » : écrire, dire ou choisir sur la carte
- Le départ par défaut est « Ma position actuelle ». Les mots suivent la mission : course (Départ / Arrivée, « Où allez-vous ? ») ou colis (Récupérer à / Livrer à, « Où récupérer / livrer le colis ? »).
- Deux gros boutons sous la recherche : « Dire le lieu » (dictée simulée, puis « J’ai compris : X. C’est bien ça ? » avec Oui / Redire / Écrire, lu à voix haute) et « Sur la carte » (quartiers touchables, nom affiché pour les plus proches, carte « Lieu choisi » + « Valider ce lieu »). Raison : utilisable sans savoir lire, sans retaper.
- Le micro en double dans la barre de recherche est retiré (une seule façon par action).

### 20/12/2026 — Bloc 6 : Agent et Admin rangés comme une console d'exploitation
- Le menu passe de 16 entrées (Agent) et 21 entrées (Admin) à **6 rubriques** de chaque côté. Agent : Accueil, Carte, Pilotes, Problèmes, Caisse, Réglages. Admin : Accueil, Opérations, Personnes, Argent, Problèmes, Réglages.
- Chaque rubrique montre ses pages en **onglets** en haut. Les pastilles du menu additionnent les attentes de la rubrique. Le fil d'Ariane indique « Rubrique › Onglet ».
- L'accueil Agent commence par « À faire maintenant » (clients au guichet, dossiers, recharges, litiges, réclamations, caisse), comme l'Admin. Les chiffres déjà présents dans « À faire » sont retirés de la rangée du dessous.
- Retirés car répétitifs : le bandeau « Espace Agence / Administration centrale », le bouton « Mon guichet » doublon et, dans « Actions principales », les boutons qui mènent à un onglet de la même rubrique.
- Raison : comme chez Heetch ou MOUV, une personne au bureau doit retrouver chaque chose en un ou deux clics, toujours au même endroit. Les pages, les droits et les journaux restent les mêmes.

### 20/12/2026 — Bloc 7 : règles absolues, rôles d'agence, argent, fêtes
- **Règles absolues** dans `docs/REGLES-ABSOLUES.md` (66 points : 20 protections de la vidéo, sécurité de production en plus, SEO, Play Store / App Store, méthode de travail avec agents en parallèle). Raison : une seule liste à vérifier avant toute mise en production, pour tous les projets.
- **Décor de fête désactivé par défaut** (migration une fois pour les données déjà enregistrées). L'Admin l'active dans Réglages › Fêtes.
- **Six types de comptes d'agence** (Directeur, Chef d'équipe, Guichet et caisse, Dossiers pilotes, Terrain et flotte, Support client) : accueil, couleur et pages propres ; l'accès est seulement resserré. Awa Traoré et Rokia Samaké deviennent directrices, Ibrahim Traoré chef d'équipe ; 3 comptes de démo ajoutés.
- Menu Agent : les rubriques qui n'auraient contenu que des pages communes sont repliées dans Accueil ; nouvelle rubrique « Mon compte » (Mon salaire, Mon équipe, Mes droits).
- **Salaire sur le compte personnel** : plus de solde ni de retrait dans la plateforme (« Mon salaire » montre le prochain versement, le compte masqué et l'historique). Raison : demande du client, et moins d'argent à garder côté plateforme. La route de retrait du contrat d'API est marquée désactivée.
- **Argent (Admin)** et panneaux « en ligne » redessinés : 3 chiffres en tête, courbe, colonnes alignées ; pastilles simples « 17 pilotes en ligne · 3 courses en cours ».

### 20/12/2026 — Bloc 8 : vrais postes d'agence, hiérarchie, contrôle total Admin, tablette
- **Chaque métier est un poste de travail complet** (`js/gz-posts.js`) : 5 à 6 rubriques par type, 29 pages nouvelles (file d'attente, colis à retirer avec code, objets trouvés, remboursements, contrôle véhicule en photos, matériel, papiers qui expirent, accidents, contrôles sur la route, points chauds, rappels, avis, réponses types, planning H24, passation, objectifs, rapports…). Photos simulées. Circuit des remboursements : support propose, chef valide jusqu'à 5 000 FCFA, directeur au-delà, guichet paie.
- **Hiérarchie stricte** (`js/gz-staffctl.js`) : Admin › Directeur › Chef › membres ; on ne gère que ceux qui sont sous soi, jamais un égal ou un supérieur, jamais un rôle égal ou supérieur au sien. Tout geste demande un motif et va au journal.
- **Identifiants** : mot de passe provisoire affiché une seule fois (jamais enregistré), changement obligatoire à la première connexion, puis un seul changement libre ; ensuite demande motivée au supérieur. Raison : éviter la confusion et respecter la vie privée, avec contrôle.
- **Admin** : page « Agents et postes » (toutes les agences, tâches de chacun à attribuer ou retirer), mode « Agir dans cette agence », création/modification/fermeture d'agences.
- **Tablette et PC** : menu en rail d'icônes sur tablette, cibles de 44 px au toucher, tableaux qui défilent dans leur cadre ; crédits de carte qui ne chevauchent plus.

### 21/12/2026 — Bloc 9 : entrée premium, organigramme, identité de rôle, garde central
- **Parcours d'entrée** (`js/gz-onboard.js`) : un seul écran d'accueil (langue en haut), conditions fusionnées dans le profil ; Client 6 étapes, Pilote 9 ; progression dessinée comme un trajet, bouton « Écouter », un seul bouton par écran ; écrans Face ID / empreinte et déverrouillage redessinés. OTP, PIN et biométrie gardés.
- **Organigramme** : Admin › Agents et postes en Arbre (Siège › agences › directeur › chefs › membres), Liste ou Par agence ; côté agence, seulement l'arbre de ce qu'on gère ; un membre n'a pas d'arbre. Bouton « + » sur chaque nœud gérable (poste placé sous ce nœud, nouvelle agence à la racine).
- **Identité du compte** façon grandes entreprises : bloc d'espace (« GOZEN Agence · ACI 2000 », « Siège · Super-administration »), badge et anneau de couleur du rôle, carte de compte (matricule, supérieur direct, session).
- **Garde central** (`js/gz-guard.js`) : chaque action revérifie au moment du geste espace, poste, niveau, agence et cible ; refus par défaut des actions console inconnues ; refus journalisés, alerte au-delà de 3 en 5 min. Séparation des tâches des remboursements (support propose, chef/directeur valide, guichet verse, jamais la même personne). Isolement Client/Pilote.
- **Correctifs d'audit** : échappement des noms saisis partout et toast en texte brut ; mot de passe de connexion jamais enregistré ; provisoire lié à son auteur, 60 s à l'écran, valable 72 h ; 3 essais puis 5 min ; tâches remises à zéro au changement de poste ; agence fermée coupe les sessions ; déblocage réservé à l'Admin ; routes d'API du personnel déplacées vers `/agent/v1` et `/admin/v1` avec `X-Step-Up`.

## 21/12/2026 — Bloc 10 : finition premium Agence + Admin
- Nouveau design system `css/gz-pro.css` (chargé en dernier), sur le modèle de shadcn/ui, Linear, Vercel et Stripe :
  - neutres froids, bordures fines, quasi aucune ombre ;
  - couleur bordeaux réservée à l'action ;
  - chiffres alignés.
  Raison : le porteur jugeait la console « enfantine ».
- Désencombrement :
  - « À faire maintenant » devient une liste (seulement ce qui attend vraiment) ;
  - chiffres clés sur une seule bande ;
  - les boutons qui doublaient le menu (« Actions principales ») sont retirés ;
  - une seule mention « Maquette » (barre du haut) ;
  - graphiques et tuiles en double retirés.
- Planning H24 refait en vrai calendrier de semaine (`css/gz-pro-cal.css`). Aucune nouvelle action.
- Identité par type de compte : liseré, onglet actif et anneau d'avatar à la couleur du poste (`--gzr`).

## 21/12/2026 — Bloc 11 : on ne voit que ce qu'on a le droit de faire
- `js/gz-hide.js` : après chaque rendu de la console, tout bouton, onglet ou lien qu'un compte n'a pas le droit d'utiliser est retiré de l'écran (même règle que le garde central `GZG2_POLICY`), au lieu d'être grisé. Toute tentative passée par le code reste refusée, journalisée et signalée.
- Pages de droits :
  - plus de « Ce qui m'est fermé », de « Ce que votre niveau n'ouvre pas » ni de pyramide des niveaux supérieurs ;
  - un chef ne voit que les droits qu'il peut accorder.
- Menus de chaque poste triés selon la fréquence des tâches dans la simulation de 20 M de comptes (vente de Zen et file du guichet, réclamations, courses, validations). « Début et fin de poste » (une fois par jour) passe dans « Mon compte ».
- « Mon salaire » devient « Mon profil » :
  - identité, compte bancaire enregistré par les RH (vérifié, en lecture seule) ;
  - notifications (salaire versé, annonces, rappels) et bulletins (brut, INPS, AMO, ITS, net) ;
  - aucun argent ni retrait sur la plateforme.
- Menu de gauche dépliable : chaque rubrique s'ouvre et se referme d'un clic (flèche), ses pages apparaissent dessous et s'ouvrent directement. La rubrique de la page en cours est ouverte par défaut ; le choix ouvert/fermé est gardé. Raison : le menu paraissait vide et obligeait à passer par les onglets.
- Piège noté : après toute modification de `js/` ou `css/`, reconstruire le registre (`node tools/build-manifest.mjs`), sinon le bouclier voit un « fichier modifié » et la session tourne en boucle (test staffctl/t2).

## 21/12/2026 — Bloc 12 : les comptes de l'Admin, les primes, une barre du haut aérée
- Finances Admin : livre de comptes par jour, semaine (lundi à dimanche), mois et année du calendrier, avec flèches pour remonter dans le temps (2 ans maximum en maquette). Chiffres exacts uniquement : payé par les clients, gagné, dépensé, reste, cumul, total. Export CSV de la période. Raison : faire les comptes chaque jour, semaine, mois, année.
- Plus aucun montant arrondi (« 62,7 M ») ni pourcentage dans l'Admin financier : tous les montants sont écrits en entier (`mfcT` renvoie le montant exact).
- Primes automatiques (`js/gz-books.js`) : règles fixes en francs par poste (activité au-delà d'un seuil, objectif d'agence, assiduité). Elles s'ajoutent au salaire de base (`trAmount = trBase + trPrime`) et partent avec la paie, inscrites au journal. Activité simulée, stable pour un mois.
- Versement de la paie : deux modes, « fournisseur de paiement » (LigdiCash verse directement sur le compte bancaire de l'agent) ou « compte entreprise » (les revenus sont d'abord virés sur le compte bancaire de GOZEN, puis la paie part de là). **Décision en attente : vérifier avec le fournisseur si le versement direct vers un compte bancaire est possible.**
- « À faire maintenant » de l'Admin : retrait des recharges de Zen à relancer et des dossiers pilotes. Raison : l'encaissement et les dossiers sont le travail des agences ; l'Admin suit leurs chiffres et ne garde que ce qu'il est seul à pouvoir faire (validations au-dessus du plafond, litiges escaladés, retraits pilotes, paie, réclamations qu'aucune agence n'a prises).
- Barre du haut (Agence et Admin) : seulement le menu, le fil d'Ariane, la recherche, la cloche et le compte. Retirés : « Temps réel », l'horloge, le plein écran, le thème, verrouiller et déconnexion, qui faisaient doublon avec la carte « Mon compte » (le thème et le plein écran y ont été ajoutés).
- Pointage des heures des agents : géré par l'agence. La directrice et le chef d'équipe voient les heures de toute l'équipe (page Équipe › Pointage, détail jour par jour, retards, absences) et valident le mois. Chaque agent voit ses propres heures dans son planning. L'Admin ne pointe rien et ne valide rien : il voit seulement le résumé par agence (heures validées ou à valider) dans la paie, qui sert à la prime d'assiduité (5 000 F si aucune absence et au plus 2 retards). Raison : c'est le responsable sur place qui sait qui était là ; l'Admin contrôle les chiffres.

## 21/12/2026 — Contrat, devis, téléphones
- Devis : postes ajustés à 3 497 250 FCFA, remise de 10 % « premier projet » (349 725), net à payer 3 147 525 FCFA, en 3 fois (944 250 / 1 259 025 / 944 250). Raison : le porteur accorde toujours 10 % sur un premier projet et veut un montant un peu au-dessus de 3,1 millions, pas un chiffre rond.
- Délai écrit : 2 mois au plus (version test en semaine 6), à partir de l'acompte, du cahier des charges validé et des accès ; l'examen par Google et Apple n'est pas compté. Remplace l'ancienne règle « jamais de délai écrit », à la demande du porteur. Raison : 4 applications à mettre en ligne, c'est ce qui fixe le délai et le prix.
- Contrat : la société GOZEN n'est pas encore immatriculée. Le client signe en son nom personnel et pour le compte de la société en formation (Acte uniforme OHADA sur les sociétés commerciales). Dès l'immatriculation, la société reprend le contrat et devient propriétaire de tout (codes, applications, comptes, données, marque) ; le client, propriétaire de la société, remet RCCM, NIF et reprise sous 30 jours. Si la société n'est pas créée, il reste personnellement propriétaire et tenu.
- Téléphones : image « GOZEN Agent » de l'accueil remplacée par une vraie capture de l'app sur téléphone (l'ancienne était la console PC, déformée) ; connexion Agent aérée en haut (zone de l'encoche respectée, étiquette en double retirée) ; tableaux en cartes avec le titre de chaque valeur (Pointage, Performance…) ; rangée d'onglets collée en haut opaque ; disponibilités du Pilote lisibles sur 320 px.

