<div align="center">

<a href="https://gozen-maquette.vercel.app"><img src="assets/readme/banner.svg" alt="GOZEN, mobilité et livraison à Bamako" width="100%"></a>

<br>

[![En ligne](https://img.shields.io/badge/En_ligne-gozen--maquette.vercel.app-E11D35?style=for-the-badge&logo=vercel&logoColor=white)](https://gozen-maquette.vercel.app)
[![Site public](https://img.shields.io/badge/Site_public-site.html-1A2330?style=for-the-badge)](https://gozen-maquette.vercel.app/site.html)

![HTML CSS JS](https://img.shields.io/badge/HTML_·_CSS_·_JS-vanilla-202A39?style=flat-square)
![Dépendances](https://img.shields.io/badge/dépendances_npm-0-2E9E6B?style=flat-square)
![Test de charge](https://img.shields.io/badge/test_de_charge_simulé-0_anomalie-2E9E6B?style=flat-square)
![API](https://img.shields.io/badge/contrat_d’API-241_routes_·_OpenAPI-C6A56B?style=flat-square)
![Flutter](https://img.shields.io/badge/prochaine_étape-Flutter-02569B?style=flat-square&logo=flutter&logoColor=white)
![Données](https://img.shields.io/badge/données-simulées-8A97AD?style=flat-square)

**Maquette interactive complète de GOZEN** : courses à moto, livraisons et courses à Bamako.<br>
Quatre applications reliées par un même état, prêtes à être reproduites en Flutter et branchées sur un vrai serveur.

[Ouvrir la maquette](https://gozen-maquette.vercel.app) · [Comptes de démo](#-comptes-de-démo) · [Reprendre le projet](REPRISE.md) · [Contrat d’API](docs/backend/api.md)

</div>

---

## ✦ Les quatre applications

| | Application | Pour qui | Lien |
|:-:|---|---|---|
| 📱 | **GOZEN Client** | Commander un trajet, une livraison ou des courses, suivre la moto, payer en toute sécurité | [`?app=client`](https://gozen-maquette.vercel.app/?app=client) |
| 🏍️ | **GOZEN Pilote** | Missions, gains, Zen, disponibilité, dossier vérifié en agence | [`?app=pilote`](https://gozen-maquette.vercel.app/?app=pilote) |
| 🏢 | **GOZEN Agent** | Guichet, caisse, vente de Zen, dossiers et service client des agences (PC et téléphone) | [`?app=agent`](https://gozen-maquette.vercel.app/?app=agent) |
| 🛡️ | **GOZEN Admin** | Administration centrale interne : réseau, finances, droits, sécurité (absente du lanceur) | [`?app=admin`](https://gozen-maquette.vercel.app/?app=admin) |

<p align="center"><img src="assets/readme/mobile.jpg" alt="Écrans Client et Pilote, en clair et en sombre" width="100%"></p>

> [!NOTE]
> **Maquette · données simulées.** Aucun paiement (LigdiCash, Orange Money, Moov Money, Wave), SMS, GPS ni biométrie réels. Tout tourne dans le navigateur.

## ✦ Points forts

<table>
<tr>
<td width="50%" valign="top">

**Expérience**
- Design premium, clair et sombre (bouton dans chaque en-tête, réglage du système par défaut)
- Peau iPhone ou Android automatique (`?os=ios` / `?os=android` pour forcer)
- Vraie carte de Bamako (MapLibre GL : Plan, Satellite, Relief 3D), chargée à la demande ; repli Leaflet
- Contraste AA, cibles de 44 px, `prefers-reduced-motion`, hors ligne propre

</td>
<td width="50%" valign="top">

**Métier**
- Missions de bout en bout : commande, acceptation, étapes, fin, annulation
- Paiement protégé (séquestre) : le pilote est payé à la fin
- **Zen** des pilotes : 1 Zen = 50 FCFA, jamais de solde négatif
- QR signés sur reçus, preuves de livraison et badges

</td>
</tr>
<tr>
<td valign="top">

**Organisation**
- Hiérarchie stricte : Admin (super, opérations, finances, technique) › Agence (directeur, chef, agent) › Pilote et Client
- Agences séparées, droits par interrupteur, journal d’audit nominatif
- Avis de visite en agence demandé **dans l’app du client**, jamais sur l’écran de l’agent, impossible à effacer

</td>
<td valign="top">

**Robustesse**
- **Bouclier** : fraude, fichiers modifiés, scripts injectés, mise en révision automatique
- Test de charge **simulé** dans le navigateur (aucun vrai utilisateur) : jusqu’à 20 millions de comptes fictifs et 45,9 millions d’actions rejouées, 0 anomalie. Sert à vérifier la logique, pas à mesurer de vrais serveurs
- Carte prête pour une grande flotte : « Vue réseau » (cellules agrégées, données fictives)

</td>
</tr>
</table>

<p align="center"><img src="assets/readme/reseau.jpg" alt="Admin : vue réseau de la flotte (données fictives)" width="100%"></p>

<details>
<summary><b>Voir le guichet agent et le rapport du test de charge simulé</b></summary>
<br>
<img src="assets/readme/guichet.jpg" alt="Agent : mon guichet" width="100%">
<br><br>
<img src="assets/readme/charge.jpg" alt="Admin : rapport du test de charge simulé" width="100%">
</details>

## ✦ Schémas

### Architecture actuelle et cible

```mermaid
flowchart LR
  subgraph Maquette["Maquette (aujourd'hui)"]
    UI["4 applications<br/>HTML · CSS · JS"] --> A["Actions A"]
    A --> OPS["ops.js<br/>opérations atomiques"]
    OPS --> S[("État S<br/>localStorage")]
    S --> R["Rendu"] --> UI
    OPS -. "api.call" .-> API
  end
  subgraph Cible["Version finale"]
    F["Apps Flutter<br/>Client · Pilote · Agent"] --> API["API REST + WebSocket<br/>241 routes"]
    W["Admin web"] --> API
    API --> DB[("Base de données")]
    API --> PAY["LigdiCash"]
    API --> SMS["SMS · Push"]
  end
```

### Hiérarchie et droits

```mermaid
flowchart TD
  SUP["Admin · Super-administration"] --> OPS["Admin · Opérations"]
  SUP --> FIN["Admin · Finances"]
  SUP --> TECH["Admin · Technique"]
  SUP --> DIR["Directeur d'agence"]
  DIR --> CHEF["Chef d'équipe"]
  CHEF --> AG["Agent de guichet"]
  AG --> P["Pilotes de l'agence"]
  AG --> C["Clients"]
```

### Vie d'une mission

```mermaid
stateDiagram-v2
  [*] --> Ouverte: le client commande et paie (séquestre)
  Ouverte --> Acceptée: un pilote accepte (Zen réservés)
  Ouverte --> Annulée: aucun pilote · client annule
  Acceptée --> VersCollecte
  VersCollecte --> Récupérée: colis ou passager pris
  Récupérée --> EnLivraison
  EnLivraison --> Terminée: QR du client scanné
  Acceptée --> Annulée: annulation
  Terminée --> [*]: pilote payé · Zen consommés
  Annulée --> [*]: client remboursé · Zen rendus
```

### Argent : qui reçoit quoi

```mermaid
sequenceDiagram
  participant C as Client
  participant G as GOZEN (séquestre)
  participant P as Pilote
  C->>G: Paie la course (LigdiCash)
  G-->>P: Mission proposée
  P->>G: Accepte (Zen réservés)
  P->>C: Livre, scanne le QR
  G->>P: Verse sa part
  Note over G,P: En cas d'annulation : client remboursé, Zen rendus
```

### Répartition des actions du test simulé

```mermaid
pie showData
  title Actions rejouées (test simulé, comptes fictifs, en millions)
  "Acceptations de mission" : 12.6
  "Étapes de mission" : 11.7
  "Commandes" : 6.6
  "Missions terminées" : 4.2
  "Suivi de commande" : 2.2
  "Achats et ventes de Zen" : 1.9
  "Annulations client" : 1.0
  "Autres" : 5.7
```

## ✦ Lancer en local

Aucune installation, aucune dépendance.

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000. Internet n’est nécessaire que pour les polices et les fonds de carte.

## ✦ Comptes de démo

Code SMS et code PIN : **`2580`** partout. Mot de passe Agent et Admin : **`Gozen#2026`**.

| Application | Compte | Rôle |
|---|---|---|
| Client | `76 12 34 56` | Aminata (tout autre numéro crée un compte) |
| Pilote | `76 45 12 08` | Moussa, vérifié |
| Pilote | `76 90 14 38` | Hawa, en vérification (autre numéro : inscription en 9 étapes) |
| Agent · Directrice | `AGT-01` · `awa.traore@gozen.ml` | Directrice d’agence, ACI 2000 |
| Agent · Guichet et caisse | `AGT-02` · `m.diarra@gozen.ml` | Guichet, Zen et caisse, ACI 2000 |
| Agent · Dossiers | `AGT-03` · `f.kone@gozen.ml` | Dossiers pilotes, Hamdallaye |
| Agent · Terrain | `AGT-04` · `s.coulibaly@gozen.ml` | Terrain et flotte, Badalabougou |
| Agent · Directrice | `AGT-05` · `r.samake@gozen.ml` | Directrice d’agence, Faladié |
| Agent · Chef d’équipe | `AGT-06` · `i.traore@gozen.ml` | Chef d’équipe, ACI 2000 |
| Agent · Support | `n.sissoko@gozen.ml` | Support client (litiges, réclamations), ACI 2000 |
| Agent · Terrain | `b.konate@gozen.ml` | Terrain et flotte, ACI 2000 |
| Agent · Dossiers | `d.sanogo@gozen.ml` | Dossiers pilotes, ACI 2000 |
| Admin | `k.keita@gozen.ml` | Super-administration |
| Admin | `o.sangare@gozen.ml` | Opérations et réseau |
| Admin | `m.dembele@gozen.ml` | Finances |
| Admin | `b.sidibe@gozen.ml` | Technique |

Six types de comptes d’agence, chacun avec son accueil, sa couleur et **seulement les pages de son domaine** : Directeur d’agence, Chef d’équipe, Guichet et caisse, Dossiers pilotes, Terrain et flotte, Support client. Le salaire des agents est versé sur leur **compte personnel** (banque ou mobile money), plus de portefeuille dans la plateforme. Le décor de fête est **désactivé par défaut** (Admin › Réglages › Fêtes pour l’activer).

**Hiérarchie** : Admin › Directeur d’agence › Chef d’équipe › membres. Chacun voit et gère seulement les personnes sous lui (Équipe › Postes et comptes ; Admin › Personnes › Agents et postes) : créer un poste (mot de passe provisoire montré une seule fois), suspendre, changer de poste ou d’équipe, donner ou retirer des tâches, toujours avec un motif journalisé. Chaque personne change son identifiant et son mot de passe **une seule fois** ; ensuite, demande motivée à son supérieur. L’Admin peut « Agir dans cette agence » (bandeau rouge, actions à son nom) et créer, modifier, fermer une agence. Console utilisable sur tablette (menu en rail d’icônes, cibles de 44 px).

**Sécurité de la console** : un garde central revérifie chaque action (poste, niveau, agence, cible) ; tout refus est journalisé. Les remboursements suivent une séparation des tâches (support propose, chef ou directeur valide, guichet verse). Organigramme en Arbre, Liste ou Par agence.

<details>
<summary><b>Parcours de connexion</b></summary>

- **Client** : langue, numéro +223, code SMS, profil, autorisations, conditions, code PIN, biométrie.
- **Pilote** : idem, puis identité, moto, documents, agence et rendez-vous ; aucune mission avant la vérification en agence.
- **Agent** (5 étapes) : identifiant et mot de passe, code SMS, contrôle de l’appareil, biométrie (repli PIN), ouverture du poste et de la caisse. Verrouillage après 3 erreurs.
- **Admin** (4 étapes) : e-mail et mot de passe, TOTP, clé physique ou biométrie, contrôle de l’appareil et du lieu ; session de 15 min.
- Biométrie simulée : caméra pour Face ID ou empreinte à appui maintenu, aucune image enregistrée.
</details>

## ✦ Outils du projet

| Commande | Rôle |
|---|---|
| `node tools/build-manifest.mjs` | Registre d’intégrité lu par le bouclier, **avant chaque commit qui touche `js/`** |
| `node tools/audit-front.mjs` | Parcourt 110 écrans : 0 bouton mort, 0 erreur attendus (serveur local lancé) |
| `node tools/build-api.mjs --strict` | Chaque bouton doit avoir sa route dans `docs/backend/api.md` ; régénère l’OpenAPI |
| `node tools/load-giant.mjs` | Test de charge simulé hors interface (comptes fictifs) ; rapport visible dans l’Admin |
| `node tools/captures.js <dossier> all 390 844` | Captures de tous les écrans |

## ✦ Structure

```
index.html            Point d’entrée : lanceur et applications
site.html             Site public (clair et sombre)
css/                  Design system (gozen.css) et finitions par application
js/core.js            État S, actions A, rendus, icônes, graphiques
js/data.js            Données de démo fictives, tarifs
js/ops.js             « Serveur » simulé : opérations atomiques
js/api.js             Couche api.call, à brancher sur le vrai serveur
js/sec.js · shield.js Sécurité simulée et bouclier
js/client.js          GOZEN Client
js/partner.js         GOZEN Pilote
js/control*.js        GOZEN Agent et GOZEN Admin
js/map.js · map-gl.js Cartes (MapLibre, repli Leaflet)
js/visit-review.js    Avis de visite dans l’app
docs/backend/         Contrat d’API : api.md, openapi.json, couverture
tools/                Audits, captures, tests de charge
```

## ✦ Vers la version finale

Le design de la maquette est celui qui sera mis en ligne. La suite :

- [ ] Applications **Flutter** (Client, Pilote, Agent) au même design
- [ ] Serveur et base de données selon [`docs/backend/api.md`](docs/backend/api.md) et `openapi.json`
- [ ] Paiements LigdiCash, SMS, notifications et GPS réels
- [ ] Traductions bambara et anglais
- [ ] Test de charge sur de vrais serveurs, test Firefox

Reprendre le travail : lire [`REPRISE.md`](REPRISE.md) puis [`CLAUDE.md`](CLAUDE.md). Décisions : [`docs/decisions.md`](docs/decisions.md). Avancement : [`PROGRESS.md`](PROGRESS.md).

---

<div align="center">

GOZEN est la marque et l’application de son propriétaire.<br>
Conçu et développé par **Aken** · Bamako

</div>
