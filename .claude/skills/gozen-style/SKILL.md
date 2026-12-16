---
name: gozen-style
description: Goûts, règles et vérifications du porteur du projet GOZEN (mobilité et livraison à Bamako, FCFA, maquette pour un client d'Aken). À charger AVANT toute modification d'interface, de connexion, de console Agent/Admin, de logique d'argent ou de documentation, et avant chaque commit.
---

# GOZEN : travailler comme le porteur l'attend

## Le produit
- Courses à moto et livraisons à Bamako.
- Quatre apps : Client, Pilote (jamais « Partenaire »), GOZEN Agent (stores) et GOZEN Admin (interne, absent du lanceur, `?app=admin`).
- Un agent n'accède jamais à l'administration. Vérifier `canAccess` et `inScope` dans `sec.js`.
- Argent : LigdiCash, séquestre, commission seulement si la mission est faite, retenues sur le pilote fautif. Voir `CONTEXTE.md`.

## Style exigé (toujours, sans qu'il le redise)
- **Premium, international, ultra professionnel.**
  - Grand public : les meilleures applis de mobilité.
  - Agent et Admin : Stripe, Linear, Shopify admin.
- **Téléphone : le design plaît, ne pas le dénaturer.** Corriger seulement ce qui est bizarre : débordements, textes coupés, contrastes, alignements.
- **PC : dense, aucun espace perdu, vraie mise en page web.** Colonne de gauche, contenu, panneau de droite utile.
- **Boutons compacts.**
  - PC : 40 px de haut, 32 px pour les petits, jamais plus de 320 px de large.
  - Écran tactile : cible de 44 px minimum.
- **Couleurs**
  - Bordeaux GOZEN `#941F32` d'abord, rouge en mode clair.
  - Sidebar Agent bordeaux, Admin marine.
  - Mode clair par défaut, sombre au choix.
- Pas de lignes droites disgracieuses entre les zones. Séparer par l'espace et les fonds, pas par des traits.
- **Aucune animation gratuite.**
  - Pas de carrousel automatique, pas de chiffres qui défilent.
  - Mouvement seulement en réponse à une action, en `transform`/`opacity`.
  - Respecter `prefers-reduced-motion`.
- **Biométrie visible.** Face ID montre la caméra. L'empreinte se valide par appui maintenu, sans déclencher de capture d'écran.
- Texte en français simple. Données de démonstration marquées « Maquette · données simulées ». Contraste AA.
- Vrais logos des opérateurs (Orange, Moov, Wave, Mastercard). Voir `docs/marques.md`.

## Argent et sécurité
- Toute opération passe par `ops.js`, qui est atomique et journalisée.
- Le dispatcher de `core.js` ignore un second clic sur le même bouton pendant 700 ms (anti double-clic).
- Action admin sensible : motif obligatoire, journal d'audit, double signature au-delà du seuil.

## Façon de travailler
- Petites modifications. Ne pas réécrire un fichier JS entier. Ne pas toucher à `vendor/`.
- Économiser les jetons ; au plus 3 sous-agents en parallèle ; rapports courts.
- Prévenir avant une tâche coûteuse.
- Réponses en français simple, courtes, sans jargon.
- Vercel :
  - un seul projet, `gozen-maquette`, via le connecteur MCP ;
  - jamais de jeton ;
  - jamais de push en force.

## Vérifications avant chaque mise en ligne
1. `python3 -m http.server 8000`, puis `node tools/captures.js <dossier> all` : « aucune erreur » en 390×844 et 1440×900.
2. Relire les captures. Ne jamais valider un écran seulement parce que son code fonctionne.
3. Zéro erreur console en ligne pour Client, Pilote, Agent et Admin.
4. Mettre à jour `docs/decisions.md` (daté), `PROGRESS.md` et `CONTEXTE.md`.
