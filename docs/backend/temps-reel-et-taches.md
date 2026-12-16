# GOZEN : temps réel, webhooks et tâches planifiées

## 1. Temps réel (WebSocket)

Technique proposée : Django Channels + Redis. Connexion `wss://api.gozen.ml/ws?token=<jeton d'accès>` (jeton court ; reconnexion avec un nouveau jeton). Admin : `wss://admin-api.gozen.ml/ws`. Agent : `wss://agent-api.gozen.ml/ws`.

### Canaux

| Canal | Qui s'abonne | Messages |
|---|---|---|
| `mission:{id}` | client et pilote de la mission | `status` (étape, ETA), `position` (pilote, toutes les 3 s pendant la mission), `message` (chat), `payment` (séquestre `held`, `released`, `refunded`) |
| `pilot:{id}:offers` | pilote en ligne | `offer.new`, `offer.taken` (retirer de la liste), `offer.expired` |
| `pilot:{id}` | pilote | `wallet` (Zen, gains), `debt`, `doc.status`, `notification` |
| `user:{id}` | client | `notification` |
| `agency:{id}` | agents de l'agence (filtré côté serveur) | `visit.new`, `zen_request.new`, `ticket.new`, `dispute.update`, `fleet` (positions des pilotes de la zone, toutes les 10 s) |
| `admin:fleet` | admin `ops` | positions de toute la flotte (10 s), `mission.status` |
| `admin:alerts` | admin `security`, `finance` | alertes, demandes de validation, écarts de rapprochement |

### Règles

- **Positions envoyées par le pilote** : message `pos { lat, lng, acc, speed, ts }` toutes les 3 s en mission, 30 s en ligne sans mission ; rien hors ligne. Repli si le WebSocket est coupé : `POST /v1/pilot/positions` par lots.
- Le serveur ne relaie au client que la position du pilote **de sa mission**, et seulement entre l'acceptation et la fin. Avant l'acceptation, le pilote ne voit qu'une zone approximative.
- Un abonnement est vérifié à chaque `subscribe` (propriétaire, agence). Un agent ne peut pas s'abonner à `admin:*`.
- Les messages ne sont qu'un signal : l'état qui fait foi se relit par l'API REST (`GET /v1/missions/{id}`) après une reconnexion.
- Conservation des positions : 90 jours (démo, `settings.gps_retention`), puis purge.

### Notifications push (app fermée)

FCM et APNs via le jeton de `PUT /v1/me/push-token`. Étapes de mission, mission terminée, remboursement, paiement reçu, offre de mission (pilote), Zen crédités. Le SMS est réservé à l'arrivée à destination (code de remise), aux OTP et aux alertes de sécurité.

## 2. Webhooks entrants

| Source | Route | Effet |
|---|---|---|
| LigdiCash encaissement | `POST /webhooks/ligdicash/payin` | paiement `paid` ou `failed` ; mission ouverte aux pilotes ; Zen crédités ; dette soldée |
| LigdiCash versement | `POST /webhooks/ligdicash/payout` | retrait ou remboursement `paid` ou `failed` (re-crédit) |
| SMS (accusés) | `POST /webhooks/sms/status` (à ajouter quand le prestataire est choisi) | statut de livraison des OTP |

Règles : signature vérifiée, événement brut enregistré, réponse `200` rapide, traitement en tâche, rejouable sans double effet (voir `argent-securite.md` § 5).

## 3. Tâches planifiées (Celery Beat)

| Fréquence | Tâche |
|---|---|
| 10 s | Offres sans pilote : élargir le rayon, puis prévenir l'agence de la zone après 5 min |
| 1 min | Paiements `pending` de plus de 15 min : demander le statut à LigdiCash, puis `expired` ; mission annulée sans frais |
| 1 min | Fin des pauses pilote (`paused_until`) ; devis expirés |
| 5 min | Versements `sent` sans retour après 1 h : requête de statut |
| 15 min | Pilote en mission sans position depuis 5 min : alerte à l'agence |
| 1 h | Demandes de Zen en agence expirées (48 h) ; levée des suspensions temporaires |
| 2 h (nuit) | Rapprochement LigdiCash de la veille |
| 3 h | Purges : OTP, clés d'idempotence de plus de 48 h, positions au-delà de la conservation, liens de suivi expirés |
| Quotidien | Documents pilote expirés ou à renouveler (30 jours avant) : notification et blocage à l'expiration |
| Quotidien | Caisses non clôturées la veille : alerte au chef d'agence et à l'admin |
| Quotidien | Suppressions de compte arrivées à échéance (30 jours) : anonymisation, en gardant les écritures d'argent |
| Mensuel (1er) | Échéances des pénalités : rappel au pilote ; dette en retard : signalement |
| Mensuel | Préparation de la paie (montants proposés, exécution par l'admin, 🔐 au-delà du seuil) |
| Annuel | Dates des fêtes religieuses à confirmer (décor de fête) |
