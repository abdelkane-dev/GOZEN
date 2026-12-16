# GOZEN : préparer le back-end (vue d'ensemble)

Ce dossier est la **source unique** pour l'équipe serveur. La maquette (`index.html`, `js/*.js`) montre chaque parcours ; ces fichiers disent ce que le serveur doit faire pour le rendre réel.

## Les fichiers

| Fichier | Contenu |
|---|---|
| `api.md` | **Le contrat.** Chaque route : méthode, chemin, rôle, corps, réponse, erreurs, idempotence 🔁, double validation 🔐, actions `data-a` servies. |
| `modele-donnees.md` | Tables PostgreSQL, contraintes, index, isolation par agence. |
| `argent-securite.md` | Séquestre LigdiCash, grand livre, idempotence, rapprochement, anti-fraude. |
| `temps-reel-et-taches.md` | WebSocket (positions, statuts), webhooks, tâches planifiées. |
| `ecrans-vers-api.md` | Chaque écran et chaque action de la maquette, avec la route appelée. |
| `integration-front.md` | Brancher les apps sur le serveur avec `js/api.js`. |
| `openapi.json` | Généré : OpenAPI 3.1 (Swagger, génération de code, tests). |
| `couverture.md` | Généré : action par action, la route ou la mention « locale, sans serveur ». |

Après toute modification de `api.md` ou d'une action : `node tools/build-api.mjs` (ajouter `--strict` en CI : échec s'il reste une action non couverte).

## Quatre applications, trois publics d'API

| Application | Où | Base d'URL | Jeton |
|---|---|---|---|
| Client | téléphone (stores) | `/v1` | `aud=app`, OTP SMS, PIN, biométrie |
| Pilote | téléphone (stores) | `/v1` (`/v1/pilot/...`) | `aud=app`, OTP SMS, PIN, biométrie |
| GOZEN Agent | stores, comptes remis par GOZEN | `/agent/v1` | `aud=agent`, mot de passe, 2FA, appareil approuvé, poste ouvert |
| GOZEN Admin | interne, appareils enrôlés | `/admin/v1` (domaine séparé) | `aud=admin`, mot de passe, TOTP, WebAuthn |

**Un agent n'accède jamais aux routes admin** : audience du jeton, domaine séparé, contrôle construit dans `tools/build-api.mjs` (une route `/admin/` avec un rôle agent fait échouer la génération).

## Stack conseillée (à valider)

- Django 5 + Django REST Framework, PostgreSQL 16 (avec PostGIS pour les positions), Redis (cache, verrous courts, limites de débit), Celery + Celery Beat (tâches), Django Channels (WebSocket).
- Chaque opération de `js/ops.js` devient un service : `transaction.atomic()` + `select_for_update()` sur les lignes touchées (mission, portefeuille Zen, compte du grand livre).
- Stockage des pièces (documents, photos de preuve) : stockage objet privé, URL signées de 5 min.
- SMS : prestataire malien à choisir. Paiement : LigdiCash (encaissement et versement).

## Principes à respecter partout

1. **Le serveur calcule tout l'argent** : prix (devis à prix fixe), commission, frais LigdiCash, Zen, retenues. L'app n'envoie jamais un montant à faire confiance, sauf pour un retrait ou une vente au guichet, toujours revérifiés.
2. **Séquestre** : l'argent du client est bloqué jusqu'à la fin de la mission, puis versé au pilote ou remboursé. Commission seulement si la mission est faite.
3. **Idempotence** sur toutes les routes d'argent (🔁). Voir `argent-securite.md`.
4. **Isolation par agence** : chaque ligne d'agence porte `agency_id`, filtré par le serveur (gestionnaire Django par défaut + politique RLS PostgreSQL).
5. **Audit** : toute écriture d'un agent ou d'un admin est journalisée, en ajout seul, chaînée par empreinte.
6. **Sessions courtes, re-confirmation** des actions sensibles (biométrie ou PIN, `X-Step-Up`), verrouillage après 5 essais.
7. **Données de démo** : aucune donnée de la maquette n'est réelle ; les taux (2 % encaissement, 1 % versement), la commission (10 %), les plafonds (5 M par jour, double signature au-delà de 500 000) sont des **exemples** à confirmer.

## Points ouverts

- Vrais taux et API de LigdiCash (webhooks, signature, délais de versement, remboursement partiel possible ?).
- Prestataire SMS ; numéros masqués pour les appels client et pilote.
- Domaines définitifs (`api`, `agent-api`, `admin-api`).
- Durée de conservation des positions GPS (démo : 90 jours) et des pièces d'identité.
- Le Zen côté client (écran « portefeuille » de la maquette) est hors du modèle décidé : le client paie chaque mission par LigdiCash.
