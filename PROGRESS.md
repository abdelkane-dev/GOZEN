# Avancement — GOZEN

Dernière mise à jour : 2026-12-17

## Fait

- [x] 18/12 (suite) :
  - lien `?app=pilote` ;
  - bouclier en 5 lignes :
    - intégrité des fichiers ;
    - garde du code ;
    - garde de la page (scripts, extensions, outils d'IA) ;
    - comportement du personnel, avec mise en révision et décision de l'admin ;
    - inscriptions (numéro malien, e-mail non jetable, cadence des codes SMS) ;
  - simulateur d'attaques sur 10 000 comptes et attaques réelles testées ;
  - site public.
- [x] 18/12 : applications séparées sur PC (plus de vue « Client + Pilote », une adresse par application) ; hiérarchie stricte : 4 niveaux d'admin, 3 grades d'agent, agences totalement séparées ; habillage iPhone/Android automatique ; interrupteurs de droits (agents, admins, pilotes, clients) appliqués pour de vrai et journalisés ; pages « Rôles et lois d'accès », « Mes droits », « Droits de mon équipe ».
- [x] GOZEN Agent : « Mon guichet » guidé (ticket, prise en charge, traitement, clôture, avis client simulé), un client à la fois, « Ma note » et prime ; vente de Zen en 3 étapes avec reçu QR ; plein écran ; recherche de vente réparée ; clôtures et réclamations de démo par agence.

- [x] GOZEN Control : équipe de six agents de démonstration sur quatre agences, six profils de poste, affectation et habilitations administrables.
- [x] Contrôle d’accès par profil et périmètre agence dans la navigation et les pages opérationnelles ; journal d’audit nominatif.

- [x] Maquette front-end v1 complète, HTML/CSS/JS vanilla, sans backend.
- [x] GOZEN Client (mobile) : commande, suivi, paiement simulé, Zen.
- [x] GOZEN Partner (mobile) : missions, Zen, inscription en 9 étapes, vérification.
- [x] GOZEN Control (web) : espace Agence et Administration centrale, droits par rôle.
- [x] Sécurité simulée : OTP SMS, biométrie, TOTP, clé d'accès, verrouillage, journal d'audit.
- [x] Données de démo marquées comme simulées, bouton Réinitialiser.
- [x] Documentation : README, CLAUDE.md, docs/decisions.md.

- [x] Refonte design premium des trois applications (direction artistique : docs/design-system.md, inventaire : docs/inventaire-ecrans.md).
- 20/12/2026 : cartes façon Heetch (panneaux plus courts, cadrage), défis relevés, montants FCFA au lieu de %, filtre Année Pilote, Admin › Finances « Gains et pertes de GOZEN ». Reste : bloc 3, bloc 4, bloc 5.
- 20/12/2026 : modèle économique unique (vrais tarifs, hypothèses modifiables) ; bloc 3 fait (photos + QR, deux modes de paiement). Reste : bloc 4 (publicités), bloc 5 (Agence/Admin).
- Refonte façon Heetch / MOUV : Client et Pilote refaits (20/12/2026). Blocs ajoutés : quartiers réels + tarif du soir (1), classement pilotes en direct + historique + défis clients (2). Reste : paiement simplifié photos + QR (3), publicités sponsorisées (4), Agence et Admin (5), revenus Admin à corriger (commissions espèces).
- [x] Client : portefeuille Zen, historique filtrable, « Commander à nouveau », notifications et préférences, FAQ et réclamations.
- [x] Partner : mission en 7 étapes, refus de mission, disponibilité, retrait et location simulés.
- [x] Control : postes de travail, accueil physique complet, rapports filtrables et export CSV local.
- [x] Cartes : tuiles OpenStreetMap (CARTO exige désormais une clé).
- [x] Carte vectorielle MapLibre (`js/map-gl.js`) : Plan, Satellite, Relief 3D, véhicules animés, itinéraire fléché, mode « Suivre la course ». Leaflet reste en repli.
- [x] Captures automatiques de tous les écrans (tools/captures.js) : 360, 390, 412, 768, 1440, 1920 px.

## Reste à faire

- [ ] Backend Django + DRF réel (domaines, PostgreSQL, transactions atomiques pour les Zen).
- [ ] Intégration LigdiCash réelle (Orange Money, Moov Money, Wave, carte ; séquestre ; vrais taux).
- [ ] Envoi réel des SMS (OTP) et vérification biométrique (WebAuthn).
- [ ] Cartographie et GPS réels (suivi des motos en temps réel).
- [ ] Applications stores : Client, Pilote, Agent (fiches et checklist complète dans `store/`, exigences déjà dans la maquette). Admin en installation interne.
- [ ] Contrat d'API unique `docs/backend/api.md` avant le back-end (gros chantier).
- [ ] Tests automatisés (logique Zen, règles tarifaires, droits d'accès).

## Points d'attention

- Les règles de sécurité de la maquette sont simulées côté navigateur : elles ne protègent rien tant que le backend n'existe pas.
- Les Zen ne doivent jamais passer en solde négatif : à garantir côté serveur.

## 2026-12-14 — Refonte premium et mise en ligne
- Applis Client/Partner refaites (niveau premium), habillages iPhone et Android distincts.
- GOZEN Control refait : mode clair par défaut, mode sombre au choix, carte de flotte réaliste et animée.
- Agence : litiges, accueil guichet, inscription partenaire, caisse du jour (en plus de Zen, dossiers, motos, opérations, tickets).
- Flotte de démo : des partenaires simulés gardent ~5 courses en cours.
- En ligne : https://gozen-maquette.vercel.app (Vercel, depuis la branche ccr-fe13a414-6cigun).
- Reste (mineur) : feuille de suivi client à ouvrir aussi au glissement ; toasts qui recouvrent un instant l'en-tête Partner.

## 2026-12-15 — Équipe GOZEN Control
- Six comptes agents de démonstration, quatre agences, profils accueil, caisse, dossiers, opérations, support et polyvalent.
- Administration centrale : affectation, changement de profil, suspension et réactivation avec confirmation simulée.
- Pages d’agence limitées selon les habilitations ; fonctions de contrôle global réservées à l’administration.
- Comptes, permissions et journaux restent une simulation locale dans le navigateur.

## 2026-12-15 — Refonte design et finitions

- Lots 1 à 3 livrés sur la branche de session, captures vérifiées écran par écran.
- Reste (mineur) : barre d'onglets Client serrée à 360 px ; date de naissance affichée selon la langue du navigateur ; dans Control, la transmission d'un ticket peut viser l'agent connecté s'il est aussi responsable de l'agence.

## 2026-12-15 — Plateformes, marques, outils agents (suite)

Fait : version Android Material 3 et version iPhone ; logos officiels de paiement ; favicons et icônes PWA ; profils Client et Partenaire avancés ; Control : fiche client/partenaire, 19 outils, guide de résolution, validations admin, problèmes des agents, journal d'audit, séparation stricte Agence / Administration ; mentions Aken ; recherche Apple HIG et Material 3 dans docs/design-system.md.

Reste à faire :
- Relier gozen-maquette au dépôt GitHub dans Vercel (Settings > Git, branche ccr-fe13a414-6cigun-wip) et supprimer le projet « gozen » (lien de suppression fourni à l'utilisateur).
- Control : la barre latérale reste marine dans les deux espaces ; quelques boutons xs hérités sous 44 px ; suspension temporaire non levée automatiquement.
- Données de démo du profil partenaire identiques pour tous les partenaires.


## 15/12/2026
- Fait : modèle LigdiCash et séquestre (client sans Zen, versement au pilote à la fin de la mission, remboursement sinon, frais LigdiCash, finances Control).
- Fait : connexions premium Client, Pilote, Control (Agence et Administration), écran de démarrage avec un seul logo.
- À faire : confirmer le nom exact de l'agrégateur et ses taux ; mettre à jour le devis (paiement LigdiCash).
- Fait : LigdiCash (remboursements, pénalités pilote), trésorerie et paie (Admin), portefeuille agent, applications Agent et Admin séparées, biométrie visible, suspensions levées automatiquement, profils pilotes variés, débordements et cibles tactiles corrigés.
- À faire : taux réels LigdiCash ; mise à jour du devis (LigdiCash au lieu de CinetPay/PayDunya).

## 16/12/2026 · Règles SELLTIK adaptées
- Fait :
  - contexte, skill de style, crédits, marques, audits sécurité et SEO ;
  - pages légales, 404, écran hors ligne, robots, llms, humans, fiches stores ;
  - en-têtes renforcés, anti double-clic, repli code PIN, thème Auto, sons et vibrations ;
  - décor de fête réglé par l'admin, raccourcis PC ;
  - plus de carrousel automatique ni de compteur animé ;
  - audit des boutons : 0 mort.
- Voir le détail dans `docs/decisions.md`.

## 16/12/2026 · Parcours complets et écrans repris (mis en ligne)
- Client et Pilote : applications téléphone seulement ; sur PC, le studio renvoie vers les stores.
- Connexion complète en étapes :
  - Client : 8 étapes ;
  - Pilote : 10 étapes, missions bloquées avant la vérification en agence ;
  - Agent : 5 étapes, poste et caisse ;
  - Admin : 4 étapes, TOTP, clé, appareil.
- Chaque écran repris un par un. Agent et Admin : vrai rendu PC dense.
- Décor de fête premium (`js/fest.js`, `css/fest.css`), réglé par l'admin.
- Vérifié :
  - audit des boutons : 0 mort ;
  - captures 390×844 et 1440×900 : aucune erreur ;
  - console en ligne : 0 erreur.

## 16/12/2026 · Finition de chaque page, QR signés, contrat d'API
- Client et Pilote : la barre du bas est aérée et le menu latéral est supprimé (profil et actions dans la barre du haut). Les doublons sont retirés et chaque écran a une pièce maîtresse. Les feuilles et les états vides sont illustrés.
- Agent et Admin : une session par portail (plus de déconnexion en passant de l'un à l'autre), confirmation avant de se déconnecter et outil « Vérifier un QR ».
- QR signés partout où un document fait preuve (voir `docs/decisions.md`).
- Contrat d'API complet dans `docs/backend/` : 227 routes, 100 % des actions couvertes.

## 17/12/2026 · Vraie carte, Admin sur téléphone, adresses et filtres
- Carte vectorielle (MapLibre) : Plan, Satellite, Relief 3D ; véhicules animés ; itinéraires fléchés ; suivi de course.
- Agent et Admin sur téléphone : la page défile au doigt, chaque page du menu s'ouvre en haut et visible, le menu passe toujours au-dessus.
- Choix d'adresse refait (adresses modifiables) ; un seul filtre de période dans les 4 applis, avec « Personnalisé ».
- Trajets : ils suivent les rues et les ponts (calculés une fois, `js/roads.js`) ; le vrai serveur calculera les trajets en direct.

## 2026-12-18 · Charge, site sombre

- Fait : test de charge Admin (Contrôle > Test de charge), corrections de passage à l'échelle dans `ops.js`, `core.js`, `api.js`.
- Fait : site public en mode clair et sombre, redirection vers l'application quand elle est installée.
- Reste : charge réelle sur serveur (à faire avec le backend), passe premium écran par écran à poursuivre.
- Fait : test géant 20 M d'utilisateurs (`node tools/load-giant.mjs`), rapport dans Admin > Test de charge ; WebKit (Safari) vérifié ; revue écran par écran des 4 applications avec corrections (pluriels, heures coupées, carte de connexion sur téléphone, menu latéral, numéro vide, choix English « bientôt »).
- Reste : traduction réelle (English, Bamanankan), test Firefox sur un poste, charge réelle sur serveurs.

## 2026-12-18 · Avis en agence, thème, carte à grande échelle

- Avis de visite : demandé dans l'app Client ou Pilote après la clôture du ticket, jamais sur l'écran de l'agent ; impossible à modifier ou effacer ; anonyme pour l'agent.
- Bouton clair/sombre dans l'en-tête de Client, Pilote, Agent et Admin.
- Flotte Admin : « Vue réseau · 1 M » (densité puis pastilles chiffrées, cellules agrégées côté serveur).
- Contrôles : audit des 110 écrans sans bouton mort ni erreur ; contrat d'API sans action non couverte.
- Carte chargée à la demande : Client et Pilote démarrent avec 1 Mo de moins (2,1 Mo).
- Test géant terminé : 20 millions d'utilisateurs, 45,9 millions d'actions, pointe de 9,2 millions dans la même seconde, 0 anomalie (rapport dans l'Admin, page Test de charge).


## 20/12/2026 — Bloc 4 fait
- Publicités sponsorisées : accueil Client, Argent Pilote, page Admin › Publicités (validation), revenu compté dans Finances. Aperçu : docs/refonte/apercu-publicites.png.
- Chiffres Agence branchés sur le modèle (panneau 30 jours + courbes).
- Reste : bloc 5 (refonte Agence 5 entrées + Admin 6 entrées, automatisation).

## 20/12/2026 — Bloc 5 (1re partie) fait
- Carte plein écran allégée (Agence, Admin), accueils téléphone plus dégagés, menus Agence 5 + Réglages et Admin 6 + Réglages, accueil Admin sur le modèle.
- Reste : automatisation (attribution auto des courses, relances, paie), finitions des pages internes.

## 20/12/2026 — Automatisation faite
- Admin › Automatisation : 4 règles (attribution des courses, retraits, relance des recharges, Zen bas), journal, travail évité. Aperçu : docs/refonte/apercu-automatisation.png.
- Fait aussi : paie des agents préparée, résumé du soir. Piste suivante : attribution automatique des litiges simples.

## 20/12/2026 — Choix du lieu (client)
- [x] « Ma position actuelle » par défaut, libellés selon course ou colis.
- [x] Dictée simulée avec confirmation, choix sur la carte (`c_mapOpen`, `c_mapSel`, `c_mapClose`, `c_micOk`, `c_micWrite`).

## 20/12/2026 — Bloc 6 : Agent et Admin simplifiés
- [x] 6 rubriques par application, onglets par rubrique, pastilles additionnées.
- [x] Accueil Agent « À faire maintenant », doublons retirés (bandeau d'espace, boutons répétés).

## 20/12/2026 — Bloc 7 : règles, rôles, argent
- [x] Règles absolues (`docs/REGLES-ABSOLUES.md`) et méthode de travail enregistrées.
- [x] Fêtes désactivées par défaut.
- [x] Six types de comptes d'agence, chacun son domaine (`js/gz-roles.js`).
- [x] Argent Admin, panneaux « en ligne », « Mon salaire » vers compte personnel (`js/gz-money.js`).
- [x] Pages Admin rangées sans doublons (`js/gz-pages.js`).

## 20/12/2026 — Bloc 8 : postes d'agence, hiérarchie, Admin, tablette
- [x] 6 métiers complets avec menus propres (`js/gz-posts.js`, 29 pages).
- [x] Postes et comptes, hiérarchie, identifiant changé une fois, demandes au supérieur, tâches par personne (`js/gz-staffctl.js`).
- [x] Admin : Agents et postes, « Agir dans cette agence », création d'agences.
- [x] Tablette et PC, défauts de carte corrigés (`css/gz-tablet.css`).

## 21/12/2026 — Bloc 9
- [x] Parcours d'entrée Client/Pilote premium, biométrie redessinée.
- [x] Organigramme (Arbre, Liste, Par agence), « + » sur l'arbre, identité de rôle et carte de compte.
- [x] Garde central de sécurité (257 règles), 30 tests d'attaque refusés, correctifs de l'audit.
- [ ] Côté serveur (production) : refaire tous ces contrôles dans l'API (voir docs/backend/api.md section 16).

## Bloc 10 (21/12/2026) — finition premium Agence + Admin
- [x] Design system pro (gz-pro.css), clair et sombre
- [x] Désencombrement : doublons, actions rapides de remplissage, tuiles et graphiques en double
- [x] Planning H24 en vrai calendrier
- [x] Pages métier, organigramme, Argent, identité de compte affinés

## Bloc 11 (21/12/2026)
- [x] Masquer tout ce qui n'est pas autorisé (gz-hide.js), droits non possédés invisibles
- [x] Menus triés par fréquence des tâches de chaque poste
- [x] Mon profil : compte bancaire vérifié, notifications de paie, bulletins
- [x] Menu de gauche dépliable (rubriques → pages), session et poste rappelés en bas du menu
- [x] Liste « À faire maintenant » alignée (colonnes fixes)

## Bloc 12 (21/12/2026)
- [x] Livre de comptes Admin par jour, semaine, mois, année (chiffres exacts, export CSV)
- [x] Primes automatiques des agents ajoutées à la paie et au journal
- [x] Mode de versement de la paie (fournisseur ou compte entreprise)
- [ ] À confirmer avec le fournisseur de paiement : versement direct vers un compte bancaire (version réelle)
- [x] Admin : l'encaissement et les dossiers restent aux agences
- [x] Barre du haut aérée (Agence et Admin)
- [x] Pointage des heures : validé par l'agence (directrice, chef), résumé en lecture seule pour l'Admin, lié à la prime d'assiduité

## Contrat, devis et téléphones (21/12/2026)
- [x] Devis : remise 10 % premier projet, net 3 147 525 FCFA, délai 2 mois au plus
- [x] Contrat : signature au nom du client pour GOZEN en formation, reprise par la société une fois créée, prix et délai écrits
- [x] Téléphones (iPhone 13, iPhone SE, Pixel 7) : aucun débordement, défilement au doigt vérifié sur Client, Pilote, Agence
- [ ] Plus tard : une adresse par application (l'agent ne voit que l'app Agent, etc.), sans page d'accueil commune

