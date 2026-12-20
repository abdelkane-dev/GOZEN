# CLAUDE.md — GOZEN

Maquette front-end interactive de GOZEN (mobilité et livraison à Bamako). Trois applications : Client (mobile), Partner (mobile), Control (web : Agence et Administration). Tout est simulé dans le navigateur.

## Stack

- HTML, CSS, JavaScript vanilla (ES2015+, mode `'use strict'`).
- Aucune dépendance npm, aucun bundler, aucun backend.
- Polices : Bricolage Grotesque, Instrument Sans (Google Fonts).
- Persistance : `localStorage`, clé `gozen-maquette-v1`.

## Commandes

- Lancer : ouvrir `index.html` ou `python3 -m http.server` puis http://localhost:8000.
- Tests : aucun pour l'instant (voir `PROGRESS.md`).
- Build : aucun. Avant chaque commit qui touche `js/` : `node tools/build-manifest.mjs` (registre d'intégrité lu par `js/shield.js` ; un registre périmé = fausse alerte « fichier modifié »).
- Réinitialiser les données : bouton « Réinitialiser » dans la barre du haut (ou vider le `localStorage`).

## Structure

- `index.html` : point d'entrée, charge les scripts dans l'ordre (core, data, ops, sec, client, partner, control, main).
- `css/gozen.css` : design system.
- `js/core.js` : état `S`, registre d'actions `A`, registre de rendus `R`, `commit()`, icônes, carte, graphiques.
- `js/data.js` : données de démo (fictives) et règles tarifaires.
- `js/ops.js` : opérations métier atomiques (commande, acceptation, étapes, fin, annulation, recharge), simulation GPS.
- `js/sec.js` : sécurité simulée (biométrie, verrouillage, droits, TOTP).
- `js/client.js`, `js/partner.js`, `js/control.js` : une application chacune.
- `js/main.js` : studio de présentation, `renderApps()`.

## Conventions

- **Actions** : un élément cliquable porte `data-a="nom"`. L'action est enregistrée dans le registre `A` (`A.nom = () => ...`).
- **Rendu** : le HTML est produit par les fonctions de rendu enregistrées dans `R`. Le rendu global passe par `renderApps()`. Ne pas modifier le DOM à la main.
- **État** : toutes les données vivent dans `S`. Pas de variable globale parallèle.
- **Mutation** : après toute modification de `S`, appeler `commit()` (sauvegarde et rendu).
- **Opérations métier** : passer par `ops.js`, jamais directement depuis l'interface. Elles simulent des transactions atomiques.
- **Langue** : tout texte visible est en français simple.
- **Données simulées** : toute donnée de démo est fictive et doit être signalée comme simulée (libellé « Maquette · données simulées »).
- **Pas de paiement, SMS, GPS ni biométrie réels** dans cette maquette.
- **Commits** : petits, messages clairs, branche dédiée pour les gros changements.
- **Mobile d'abord** : contenu visible sans JS, animations en `transform` / `opacity`, respect de `prefers-reduced-motion`.

## Règles absolues

- `docs/REGLES-ABSOLUES.md` : sécurité (20 protections + extras), SEO, stores, méthode de travail. À respecter pour la version de production.

## Reprise

- Nouvelle session : lire d'abord `REPRISE.md` (état du projet, règles, commandes, ce qui reste).

## Fichiers de mémoire

- `PROGRESS.md` : avancement et reste à faire.
- `docs/decisions.md` : décisions datées avec leur raison.
- `README.md` : lancement, comptes de démo, structure (à garder à jour si une commande ou une fonction visible change).
