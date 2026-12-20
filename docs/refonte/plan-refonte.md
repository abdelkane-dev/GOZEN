# Refonte GOZEN « façon MOUV » — audit, arborescence, spécification

Date : 20/12/2026. Statut : **à valider par le porteur de projet avant exécution.**

## 0. Ce que la recherche apprend

**MOUV (mouv-ml.com, Mouv Mali SARL)**
- Une seule appli client pour 3 usages : **Course** (Eco · Premium · VIP), **Colis**, **Repas**.
- Catégories montrées par **la photo réelle du véhicule** (Levin Hybride, Toyota 2018, RAV4) et un nom court.
- Prix au kilomètre **affiché avant de valider**. Majoration en forte demande, toujours affichée avant.
- **Aucun paiement dans l'appli** : on paie le chauffeur à l'arrivée, en espèces ou Mobile Money.
- Suivi du chauffeur en direct : nom, véhicule, plaque. Appel et message sans quitter l'appli.
- Support **WhatsApp** tous les jours de 8 h à 22 h. Devenir chauffeur : berline 2020 ou plus récente.

**Heetch (Afrique du Nord et de l'Ouest)**
- Paiement en espèces courant. Le chauffeur **recharge un crédit de commission** à l'avance : c'est exactement le principe de nos Zen.
- Aide au chauffeur sur la monnaie à rendre et sur les litiges de prix.

**À simplifier pour un public peu lettré**
- MOUV reste très textuel (titres, paragraphes). GOZEN fait l'inverse : une icône et une couleur d'abord, un mot ensuite, la voix en renfort.
- Les choix (catégorie, paiement) se font en **touchant une image**, jamais en lisant une liste.
- Les montants sont toujours en **gros chiffres FCFA**. Distances en km, temps en minutes.

## 1. Audit : doublons et frictions de la maquette actuelle

### Espace Agence (15 entrées de menu, 4 groupes)
| Doublon ou friction | Entrées concernées | Décision |
|---|---|---|
| 3 entrées pour un même problème client | Litiges · Réclamations · Guide de résolution | **1 seule** : « Problèmes », le guide s'affiche dans le dossier |
| 2 entrées pour trouver une personne | Accueil clients · Fiche client et pilote | **1 seule** : « Personnes » (recherche par numéro) |
| 3 entrées pour le terrain | Carte en direct · Opérations · Motos et locations | **1 seule** : « Flotte » (carte + liste à pastilles) |
| 2 entrées pour l'argent | Vente de Zen · Caisse du jour | **1 seule** : « Caisse » |
| Inscription et vérification séparées | Inscription pilote · Vérification des dossiers | **1 seule** : « Pilotes » (nouveaux, à valider, bloqués) |

### Panel Admin (21 entrées, 5 groupes)
| Doublon ou friction | Entrées concernées | Décision |
|---|---|---|
| Revenus calculés à 3 endroits | Vue d'ensemble · Analytics · Finances | **1 seule** source : « Argent », les autres écrans lisent ses chiffres |
| Personnes à 3 endroits | Utilisateurs · Fiche client et pilote · Validations demandées | **1 seule** : « Personnes » |
| Litiges à 3 endroits | Litiges · Réclamations · Guide | **1 seule** : « Problèmes » |
| Équipe à 2 endroits | Équipe et habilitations · Problèmes des agents | **1 seule** : « Agences et équipe » |
| Contrôle à 3 endroits | Sécurité · Journal d'audit · Notifications | **1 seule** : « Sécurité » (alertes + journal) |
| Flotte et missions séparées | Flotte en temps réel · Missions | **1 seule** : « Flotte et courses » |
| Réglages introuvables | Bouton de thème et préférences cachés | Menu « Réglages » toujours en bas du menu, visible |

### Applications Client et Pilote
- Trop de texte sur l'accueil, trop de choix au même niveau.
- Paiement imposé par Mobile Money uniquement : il faut ajouter les espèces.
- Moto uniquement : MOUV propose aussi des voitures.
- Pilote : plusieurs boutons d'action visibles en même temps pendant la course. Il en faut un seul.

## 2. Arborescence unifiée (aucun doublon)

### Client : 3 onglets
1. **Accueil** : Aller quelque part · Colis · Mes courses, recherche avec repères et micro.
2. **Mes courses** : en cours, passées, reçus.
3. **Moi** : paiement, sécurité (contacts d'urgence), aide WhatsApp, réglages, suppression de compte.

### Pilote : 3 onglets
1. **Route** : interrupteur En ligne, carte, demandes entrantes, course en cours.
2. **Argent** : gain du jour, commission, solde Zen, retraits.
3. **Moi** : documents, véhicule, aide, réglages, suppression de compte.

### Agence : 5 entrées
1. **Aujourd'hui** : chiffres du jour et alertes à traiter.
2. **Flotte** : carte et liste à pastilles (en course, libre, hors ligne, alerte).
3. **Pilotes** : nouveaux, à valider, bloqués, fiche avec actions Valider / Bloquer / Relancer.
4. **Problèmes** : litiges et réclamations dans un seul fil, guide dans le dossier.
5. **Caisse** : vente de Zen, encaissements, versements Mobile Money.
Plus, en bas : **Réglages** (thème, langue, sons).

### Admin : 6 entrées
1. **Tableau de bord** : lit les chiffres d'« Argent », jamais les siens.
2. **Flotte et courses** : carte, liste, détail d'une course.
3. **Personnes** : clients, pilotes, validations.
4. **Agences et équipe** : agences, agents, droits.
5. **Argent** : revenus bruts, commission GOZEN, part agences, reversements pilotes, en attente, tarifs.
6. **Problèmes et sécurité** : litiges, alertes, journal d'audit.
Plus, en bas : **Réglages** (thème, notifications).

Contrôle automatique : un test vérifiera qu'aucune page n'apparaît deux fois dans les menus.

## 3. Règles de design communes

- **Sombre par défaut**, fort contraste (texte au moins AA, gros chiffres AAA), clair en option dans Réglages.
- **Couleurs de sens, partout identiques** : vert = OK / actif / payé ; orange = attente / alerte ; rouge = stop / annulé / impayé ; bleu = information. Le bordeaux GOZEN reste la marque, jamais une couleur d'état.
- **Taille des actions** : bouton principal 64 px de haut au minimum, pleine largeur ; zones à toucher de 48 px au minimum.
- **Une icône + un mot** pour chaque bouton, jamais un mot seul.
- **Voix** : un bouton haut-parleur sur chaque statut lit la phrase à voix haute (synthèse vocale du téléphone, en français). Le bambara demandera des enregistrements réels dans le vrai produit.
- **Chiffres** : montants en FCFA très gros, séparés par une espace (2 500 FCFA).
- **Paiement** : logos réels Orange Money, Moov Money, Wave et un billet pour Espèces, choisis en touchant le logo.
- **Pas d'animation gratuite** ; `prefers-reduced-motion` respecté.

## 4. Spécification écran par écran (résumé)

### Client
| Écran | Contenu | Action principale | États |
|---|---|---|---|
| Accueil | 3 tuiles géantes (icône 56 px) ; recherche « Où allez-vous ? » + micro ; repères en vignettes : Grand Marché, ACI 2000, Route de Sénou, Aéroport, Hippodrome, Kalaban Coura | Toucher une tuile | Hors ligne : bandeau orange |
| Choix du véhicule | Cartes photo : Moto, Eco, Premium, VIP ; icône personnes (1, 4, 4, 4) ; prix fixe en très gros | « Commander · 2 500 FCFA » | Forte demande : badge orange avec le prix déjà majoré |
| Paiement | 4 logos en grille 2×2 : Orange Money, Moov Money, Wave, Espèces | Toucher un logo | Solde insuffisant : rouge + « Changer » |
| Recherche du pilote | Cercle radar sur la carte, temps d'attente | « Annuler » (rouge, secondaire) | Personne trouvé : orange + « Réessayer » |
| Trajet | Carte plein écran ; carte pilote en bas : photo, plaque, note ; gros boutons Appeler · WhatsApp ; bouton SOS rouge toujours visible ; statut en icône + haut-parleur | Appeler | Retard : orange ; SOS : rouge plein écran |
| Fin | Montant final en très gros, étoiles à toucher | « Payer » ou « J'ai payé en espèces » | Paiement refusé : rouge + réessayer |

### Pilote
| Écran | Contenu | Action principale | États |
|---|---|---|---|
| Route (hors ligne) | Interrupteur géant gris « Hors ligne » | **Glisser** pour passer en ligne (évite l'appui accidentel) | Documents expirés : rouge, interrupteur bloqué |
| Demande entrante | Montant FCFA géant ; distance jusqu'au client et du trajet ; quartier départ → arrivée ; compte à rebours en anneau | « Accepter » vert (grand) · « Refuser » gris | Solde Zen trop bas : orange + « Recharger » |
| Course en cours | Une seule action à la fois : Arrivé → Démarrer → Terminer → Encaisser ; guidage flèche + distance | L'action de l'étape | Client absent : orange après 5 min |
| Encaisser | Montant ; mode choisi par le client ; espèces : monnaie à rendre calculée | « Argent reçu » | Écart : rouge + « Signaler » |
| Argent | Gain du jour, commission du jour, solde Zen, en très gros | « Retirer » | Retrait en attente : orange |

### Agence
| Écran | Contenu | Action principale | États |
|---|---|---|---|
| Aujourd'hui | 4 compteurs (pilotes en ligne, courses, encaissé, alertes) ; liste « À traiter » | Toucher une alerte | Rien à traiter : vert « Tout est en ordre » |
| Flotte | Carte + liste ; pastilles vert (libre), bleu (en course), gris (hors ligne), rouge (alerte) | Toucher un pilote | Panne ou document : triangle orange ou croix rouge |
| Fiche pilote | Photo, documents avec pastille d'état, véhicule, litiges | Valider · Bloquer · Relancer (3 gros boutons de couleur) | Bloquer : confirmation obligatoire |
| Problèmes | Fil unique, pastille par gravité | « Résoudre » | Délai dépassé : rouge |
| Caisse | Encaissé aujourd'hui, Zen vendus, versements Mobile Money à faire | « Vendre des Zen » | Écart de caisse : rouge |

### Admin
| Écran | Contenu | Règle |
|---|---|---|
| Argent | 5 tuiles : Revenus bruts · Commission GOZEN · Part agences · Reversements pilotes · En attente ; une seule période choisie en haut, qui vaut pour tout l'écran | Une seule fonction de calcul (`revenueSummary(période)` dans `ops.js`), lue par le tableau de bord et par l'export |
| Personnes | Tableau unique filtrable (client, pilote, agent), badges d'état | Filtres rapides en pastilles, export CSV |
| Problèmes et sécurité | Litiges, alertes, journal en onglets internes | Le journal reste impossible à modifier |

## 5. Code et structure

- On garde le moteur (`core.js`, `ops.js`, données, contrat d'API de 241 routes) : seuls les écrans et le design changent.
- Nouveaux jetons de design sombres dans `css/tokens-v3.css` ; composants partagés : grosse tuile, bouton d'action 64 px, pastille d'état, carte montant, sélecteur de paiement, bouton haut-parleur.
- Modèle de revenus unique : une fonction dans `ops.js`, testée, utilisée par tous les écrans.
- Ordre de travail proposé : 1) jetons et composants ; 2) Client ; 3) Pilote ; 4) Agence ; 5) Admin ; 6) contrôles (0 bouton mort, 0 doublon de menu, contraste) et mise en ligne après chaque espace.
