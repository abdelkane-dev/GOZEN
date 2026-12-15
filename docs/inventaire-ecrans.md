# Inventaire des écrans GOZEN (15 décembre 2026)

Relevé fait dans le navigateur (Playwright, 390 × 844 et 1440 × 900), écran par écran.
Écarts = ce que demande le cahier des charges et qui n'existe pas encore dans la maquette.

## GOZEN Client (26 vues + 10 feuilles)

| Écran | Code | État de départ |
|---|---|---|
| Découverte (3 diapositives) | `welcome` | Bon après lot 1 |
| Connexion, code SMS, inscription | `login`, `otp`, `signup` | Corrects, en-tête vide, grand vide sous le formulaire |
| Session verrouillée | lock | Correct |
| Accueil | `home` | Corrigé lot 1 ; promos et dernières commandes à finir |
| Tous les services | `services` | Correct |
| Commande, étapes 1 à 8 | `order` | Titre et texte collés dans les options ; carte de prix démesurée (étape 6) |
| Suivi en direct / terminé | `track` | Bon, carte grise sans tuiles hors ligne |
| Mes commandes | `orders` | Pas de filtres |
| Mes adresses, Fidélité, Profil, Notifications | `addresses`, `loyalty`, `profile`, `notifs` | Corrects, finitions à faire |
| Feuilles : menu, aide, paramètres, paiements, reçus, chat, paiement, biométrie, confidentialité | `sheet` | Correctes |

Écarts : portefeuille Zen Client (C06), filtres de l'historique et « commander à nouveau » (C07),
catégories et préférences de notifications (C09), FAQ et historique des réclamations (C10).

## GOZEN Partner (22 vues + 7 feuilles)

| Écran | Code | État de départ |
|---|---|---|
| Connexion, code SMS, verrouillage | `login`, `otp` | Corrigés lot 1 ; bande grise derrière le code |
| Inscription, étapes 1 à 9 | `ob` | Bouton « Continuer » sombre sur sombre, selfie mal mis en page |
| Accueil, Missions, détail de mission | `home`, `missions`, `detail` | Corrigés lot 1 |
| Mission en cours (7 étapes) | `exec` | Écran clairsemé, hiérarchie faible |
| Portefeuille, achat de Zen | `wallet`, `buy` | Forfaits illisibles (texte collé) |
| Revenus, Progression, Véhicule et location, Dossier, Profil, Notifications | `earnings`, `progress`, `vehicles`, `dossier`, `profile`, `notifs` | Corrects, statuts du dossier ressemblant à des champs |

Écarts : refuser une mission (P02), planning et zones de disponibilité (P05),
demande de retrait (P07), suivi de dossier de location (P09).

## GOZEN Control (24 pages + tiroirs)

Agence : tableau, accueil clients, inscription partenaire, vérification des dossiers, vente de Zen,
caisse du jour, opérations, motos et locations, litiges, réclamations.
Administration : vue d'ensemble, flotte en temps réel, missions, analytics, utilisateurs, agences,
équipe et habilitations, finances, tarifs et offres, sécurité et audit, notifications.
Tiroirs : mission, client, partenaire, dossier, litige, incident, reçu. Page « accès refusé ».

État de départ : le plus abouti visuellement. Débordements horizontaux relevés sur Agences,
Flotte, Tableau agence et tiroir de mission.

Écarts : gestion des postes de travail (A02), parcours complet d'accueil physique avec ticket,
file, prise en charge, escalade et reçu (A05, A16), rapports filtrables et export CSV local
(A11, A13).
