# GOZEN — Maquette interactive

Maquette front-end de **GOZEN**, plateforme de mobilité et de livraison à Bamako. Elle montre trois applications :

- **GOZEN Client** (mobile) : commander un trajet, une livraison ou des courses.
- **GOZEN Pilote** (mobile) : application des « Pilotes GOZEN » (terrain).
- **GOZEN Agent** (publique, stores) : guichet, caisse, dossiers et service client des agences. Ouvrir avec `?app=control` (ou `?app=agent`). L'agent qui reçoit du public arrive sur « Mon guichet » : ticket, prise en charge, traitement, clôture, avis du client (simulé), un client à la fois. Bouton plein écran dans la barre du haut.
- **GOZEN Admin** (interne, non publiée) : administration centrale, finances, trésorerie, sécurité. Ouvrir avec `?app=admin` ; elle n'apparaît pas dans le lanceur.

> Données simulées. Aucun paiement (Orange Money, Moov Money), SMS, empreinte/Face ID ni GPS réel n'est utilisé. Tout tourne dans le navigateur.

## Lancer la maquette

Option 1 : ouvrir `index.html` dans un navigateur.

Option 2 (recommandée) :

```bash
python3 -m http.server
```

puis ouvrir http://localhost:8000.

Pas de dépendance, pas d'installation. Il faut une connexion internet seulement pour les polices (Google Fonts) et le fond de carte (OpenFreeMap, imagerie satellite Esri).

Captures de tous les écrans (Playwright) : `node tools/captures.js <dossier> <c|p|k|all> [largeur hauteur]`, puis `python3 tools/planche.py` pour une planche.

## Comptes de démo

| Application | Compte | Remarque |
|---|---|---|
| Client | `76 12 34 56` (Aminata) | Tout autre numéro crée un compte séparé |
| Partner | `76 45 12 08` (Moussa, vérifié) | |
| Partner | `76 90 14 38` (Hawa, en vérification) | Autre numéro = inscription en 9 étapes |
| Agent | `AGT-01` ou `awa.traore@gozen.ml` (responsable accueil, ACI 2000) | `Gozen#2026` |
| Agent | `AGT-02` ou `m.diarra@gozen.ml` (caisse et Zen, ACI 2000) | `Gozen#2026` |
| Agent | `AGT-03` ou `f.kone@gozen.ml` (dossiers, Hamdallaye) | `Gozen#2026` |
| Agent | `AGT-04` ou `s.coulibaly@gozen.ml` (opérations, Badalabougou) | `Gozen#2026` |
| Agent | `AGT-05` ou `r.samake@gozen.ml` (accueil et support, Faladié) | `Gozen#2026` |
| Agent | `AGT-06` ou `i.traore@gozen.ml` (polyvalent, ACI 2000) | `Gozen#2026` |
| Admin (interne) | `k.keita@gozen.ml` (super-administration : tout) | `Gozen#2026` |
| Admin (interne) | `o.sangare@gozen.ml` (opérations et réseau) | `Gozen#2026` |
| Admin (interne) | `m.dembele@gozen.ml` (finances) | `Gozen#2026` |
| Admin (interne) | `b.sidibe@gozen.ml` (technique, développeur) | `Gozen#2026` |

- Chaque application a sa propre adresse : `?app=client`, `?app=pilote`, `?app=agent`, `?app=admin`. Sur PC, la racine affiche le choix des applications (l'Admin n'y figure pas).
- Hiérarchie : Admin (super, opérations, finances, technique) > Agent (directeurs d'agence AGT-01 et AGT-05, agents ; agences séparées) > Pilote et Client. Droits par interrupteur : Admin « Droits et accès », Agent « Droits de mon équipe ». Lois : `js/control-roles.js`.
- Bouclier (`js/shield.js`, Admin > Contrôle > « Bouclier et simulations ») :
  - registre d'empreintes des fichiers, à régénérer avec `node tools/build-manifest.mjs` avant chaque commit ;
  - garde du code et de la page ;
  - mise en révision automatique d'un agent : 3 accès refusés en 10 min, ou code modifié ;
  - simulation d'attaques sur 500 à 10 000 comptes ;
  - boutons d'attaque réelle.
- Test de charge (`js/control-load.js`, Admin > Contrôle > « Test de charge ») : rejoue des minutes d'activité sur 20 000 à 500 000 clients, avec une pointe d'actions dans la même seconde, sur un état isolé, et vérifie qu'aucune donnée ne se chevauche.
- Test géant hors interface : `node tools/load-giant.mjs` (serveur local lancé ; 20 M d'utilisateurs, pointe de 10 M d'actions, environ 30 M d'actions ; plusieurs dizaines de minutes). Le rapport s'affiche ensuite dans la même page.
- Site public : `site.html`, navigateur seulement (une application installée est renvoyée vers l'application), mode clair et sombre. Connexion : redirige vers l'application sur téléphone.
- Code SMS : `2580` partout.
- Agent (5 étapes) : identifiant et mot de passe, code SMS ou application, contrôle de l'appareil (un nouvel appareil attend l'approbation du responsable), biométrie (repli PIN 2580), ouverture du poste et de la caisse. Mot de passe oublié : demande à l'admin. Verrouillage après 3 erreurs.
- Admin (4 étapes) : e-mail et mot de passe, TOTP, clé physique ou biométrie, contrôle de l'appareil et du lieu ; session de 15 min. Un agent est refusé et la tentative est journalisée.
- Biométrie : caméra frontale pour Face ID, ou empreinte à appui maintenu. Aucune image n'est enregistrée.
- Paiements : LigdiCash (Orange Money, Moov Money, Wave, carte), argent conservé par GOZEN jusqu'à la fin de la mission. Tout est simulé.
- Bouton **Réinitialiser** (barre du haut) : efface l'état enregistré.

## Fonctionnalités

- Parcours complets Client, Pilote et Control, reliés par un même état.
- Missions : commande, acceptation, étapes, fin, annulation, recharge.
- **Zen** (crédits internes des pilotes) : 1 Zen = 50 FCFA. Réservé à l'acceptation d'une mission, consommé à la fin, rendu en cas d'annulation. Jamais de solde négatif.
- Carte réelle de Bamako (MapLibre GL : Plan, Satellite, Relief 3D, bouton « Type de carte ») ; repli Leaflet si WebGL manque (`?map=leaflet` pour le forcer) ; positions des motos simulées (« GPS simulé »).
- Client : pas de Zen ni de portefeuille ; paiement direct LigdiCash protégé (séquestre), « Paiements et reçus », historique filtrable et « Commander à nouveau », notifications et préférences, FAQ et réclamations.
- Partner : mission en 7 étapes, refus de mission, disponibilité (planning, zones, pauses), retrait et location simulés.
- Control : postes de travail par agence, accueil physique (ticket, file, transmission, reçu), rapports filtrables et export CSV local.
- Sécurité simulée : OTP SMS, biométrie, verrouillage de session, droits par poste et par agence, journal d'audit, blocage après 3 échecs.
- **QR signés** sur les reçus, la preuve de livraison, le badge pilote et les documents d'agence ; l'agent vérifie un QR (outil « Vérifier un QR »), le pilote scanne celui du client à la livraison (simulé).
- Contrat d'API du futur serveur : `docs/backend/` (241 routes, OpenAPI).
- Avis de visite en agence : demandé dans l'app Client ou Pilote après le ticket, jamais sur l'écran de l'agent, impossible à effacer.
- Bouton clair/sombre dans l'en-tête des 4 applications.
- Flotte Admin : « Vue réseau · 1 M » pour afficher des millions de pilotes en densité (cellules agrégées).
- GOZEN Control : six profils agents de démonstration sur quatre agences, habilitations configurables par l'administration, suspension/réactivation et journal nominatif.

## Structure

```
index.html        Point d'entrée (studio de présentation)
css/gozen.css     Design system de base (palette, composants)
css/finish*.css   Finitions de la refonte (commun, Client, Partner, Control)
docs/design-system.md   Direction artistique
tools/captures.js Captures de tous les écrans
js/core.js        État partagé, actions, icônes, carte, graphiques
js/data.js        Données de démo (fictives) et règles tarifaires
js/ops.js         « Backend » simulé : opérations atomiques
js/sec.js         Sécurité simulée : biométrie, verrouillage, droits, TOTP
js/qr-lib.js      Générateur de QR (qrcode-generator, MIT)
js/qr.js          QR signés : secureQR, qrToken, qrVerify
js/api.js         Couche api.call (à brancher sur le vrai serveur)
js/client.js      GOZEN Client
js/partner.js     GOZEN Pilote
js/control.js     GOZEN Control
js/main.js        Studio : choix de l'application affichée
```

Voir `CLAUDE.md` pour les conventions de code et `docs/decisions.md` pour les choix techniques.

## Statut

Maquette v1 complète. La suite (backend Django, Orange Money / Moov, cartographie réelle, applications natives) est dans `PROGRESS.md`.


## Crédits

GOZEN est la marque et l'application de son propriétaire. Maquette conçue et développée par **Aken** (akendev.com), Bamako.

Version iPhone ou Android en mode téléphone : choix sur le lanceur, ou `?os=ios` / `?os=android` dans l'adresse.

## Règles et outils (repris de SELLTIK, adaptés)
- À lire d'abord : `CONTEXTE.md`, puis `.claude/skills/gozen-style/SKILL.md`.
- Audit des boutons : `node tools/audit-front.mjs` (serveur local lancé).
- Captures : `node tools/captures.js <dossier> all 390 844` et `... k 1440 900`.
- Pages publiques : `/legal/conditions.html`, `/legal/confidentialite.html`, `/legal/suppression-compte.html`, `/404.html`, écran hors ligne (`sw.js`).
- Admin : Pilotage > Décor de fête. Agent et Admin sur PC : touche `?` pour les raccourcis.
- Code PIN de démonstration (repli biométrie) : 2580.

## Parcours de connexion
- Client : accueil, langue, numéro +223, code SMS (2580), profil, autorisations, conditions, code PIN, biométrie, bienvenue. Compte existant : numéro, code, PIN ou biométrie.
- Pilote : idem, puis identité, moto, documents, agence et rendez-vous de vérification ; aucune mission avant la vérification en agence.
- Agent et Admin : identifiant GOZEN, mot de passe, code à usage unique, biométrie, contrôle de l'appareil (voir les comptes ci-dessus).
