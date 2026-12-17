# REPRISE — reprendre GOZEN dans une nouvelle session

À lire en premier par toute nouvelle session Claude Code, avec `CLAUDE.md`.

## Où en est le projet (18/12/2026)

- Maquette complète et en ligne : https://gozen-maquette.vercel.app
  - Client : `?app=client` · Pilote : `?app=pilote` · Agent : `?app=agent` · Admin (interne) : `?app=admin` · Site public : `site.html`
- Branche de la maquette : `ccr-fe13a414-6cigun-wip` (publiée sur Vercel). `main` est réservée à la future version en production : ne pas y publier la maquette.
- Vercel : projet `gozen-maquette` (`prj_MOcqz09ObITXmzolh7yRzROybtQo`), équipe `team_iIVgnEihFHXeSNHaT5z4Iwyv`. La production se déploie depuis `ccr-fe13a414-6cigun-wip`. Ne créer aucun autre projet Vercel.
- Tout est simulé (paiement, SMS, GPS, biométrie). Données marquées « Maquette · données simulées ».

## Fait et vérifié

- 4 applications séparées, hiérarchie stricte (admin : super, ops, fin, tech ; agence : directeur, chef, agent), agences séparées, droits activables.
- Bouclier (fraude, fichiers modifiés, scripts injectés), registre d'intégrité `js/manifest.js`.
- Avis de visite en agence : demandé dans l'app du client ou du pilote, jamais sur l'écran de l'agent, impossible à modifier ou effacer.
- Bouton clair/sombre dans les 4 applications ; site public clair/sombre.
- Carte : MapLibre chargée à la demande (empreinte vérifiée), repli Leaflet, « Vue réseau · 1 M » (cellules agrégées) pour des millions de pilotes.
- Test de charge simulé (comptes fictifs, aucun vrai utilisateur) : jusqu'à 20 millions de comptes et 45,9 millions d'actions rejouées, 0 anomalie (`tools/load-giant.mjs`, rapport dans `js/load-report.js`).
- Contrat d'API du futur serveur : `docs/backend/` (241 routes, OpenAPI), chaque bouton relié à sa route.

## Pas possible dans la maquette (à faire avec le vrai produit)

- Flutter (même design) + vrai serveur et base de données, en suivant `docs/backend/api.md` et `openapi.json`.
- Vrais paiements LigdiCash, SMS, notifications push, GPS.
- Traductions bambara et anglais.
- Test de charge sur de vrais serveurs ; test Firefox (impossible dans l'environnement cloud).
- Avis impossibles à effacer : garantis par le serveur (stockage en ajout seul), pas par la maquette.

## Avant chaque commit qui touche `js/`

```bash
node tools/build-manifest.mjs
```

```bash
node tools/audit-front.mjs
```
(attendu : 0 bouton mort, 0 erreur ; servir d'abord le site avec `python3 -m http.server 8000`)

```bash
node tools/build-api.mjs --strict
```
(attendu : 0 action non couverte ; toute nouvelle action `data-a` doit être dans `docs/backend/api.md`)

## Règles du porteur de projet

- Réponses en français simple. Petites modifications, jamais réécrire un fichier JS entier, ne pas toucher `vendor/`.
- Jamais de push forcé, ne supprimer aucune branche, ne pas modifier la CSP de `vercel.json` sans raison, aucun jeton dans le dépôt.
- Prévenir avant une tâche coûteuse. 3 sous-agents au plus.
- Contraste AA, cibles de 44 px, animations en transform/opacity, `prefers-reduced-motion`.
- Crédit Aken : le nom seul, sans logo. Documents client : jamais de retard affiché.
- Le skill `.claude/skills/gozen-style` résume les goûts et vérifications : le charger avant toute modification d'interface.

## Mémoire du projet

- `PROGRESS.md` : avancement. `docs/decisions.md` : décisions datées avec leur raison. `README.md` : lancement, comptes de démo.
- Comptes de démo : admins `k.keita` (super), `o.sangare` (ops), `m.dembele` (fin), `b.sidibe` (tech), mot de passe `Gozen#2026` ; agents AGT-01 à 06 ; PIN et code SMS `2580`.

## Pour reprendre

Ouvrir une session Claude Code sur le dépôt `abdelkane-dev/GOZEN`, branche `ccr-fe13a414-6cigun-wip`, et dire par exemple :
« Lis REPRISE.md et CLAUDE.md, puis continue GOZEN. »
