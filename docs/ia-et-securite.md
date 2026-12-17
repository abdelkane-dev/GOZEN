# GOZEN : IA, données et sécurité (pistes pour la version réelle)

Document de réflexion du 18/12/2026, pour la vraie version (Flutter ou autre). Rien de tout cela n'est actif dans la maquette.

## 1. Ce qui s'automatise sans IA, sur nos serveurs

Ce sont des règles fixes, plus sûres, plus rapides et moins chères qu'une IA :
- prix, commission, séquestre, versements, retenues de 30 % ;
- attribution des missions au pilote le plus proche ;
- relances, rappels de rendez-vous, alertes de caisse ;
- détection des abus simples : trop d'annulations, écarts de caisse, connexions inhabituelles ;
- droits et hiérarchie (les « lois ») ;
- rapports quotidiens.

## 2. Ce qui gagne à utiliser l'IA

| Usage | Où le faire tourner |
|---|---|
| Vérifier les pièces d'identité et le permis (lecture, cohérence, photo) | Modèle **sur nos serveurs** (données très sensibles) |
| Repérer les fraudes (faux comptes, collusion pilote-client, GPS truqué) | Modèle **sur nos serveurs**, entraîné sur nos données |
| Prévoir la demande par quartier et par heure, placer les pilotes | Sur nos serveurs (données agrégées) |
| Trier et résumer les réclamations, proposer une réponse à l'agent | Modèle local, ou modèle en ligne **avec données masquées** |
| Assistant d'aide aux clients (FAQ, suivi de commande) | Modèle en ligne possible, **sans données personnelles** |
| Traduction en bambara et en français, messages vocaux | Modèle local de préférence |

## 3. Ce qu'un modèle en ligne peut voir

Un modèle en ligne voit **tout ce qu'on lui envoie dans la requête**, et rien d'autre. Il n'a pas accès à notre base de données. Il faut donc filtrer avant l'envoi.

**Jamais envoyé :**
- nom, téléphone, adresse exacte, positions GPS ;
- pièces d'identité, photos ;
- montants liés à une personne, numéros de compte Mobile Money ;
- mots de passe, codes, jetons.

**Envoyé, si besoin :**
- un texte de réclamation dont les noms et numéros sont remplacés par des étiquettes (`[CLIENT]`, `[TEL]`) ;
- des chiffres agrégés, par exemple « 42 courses à ACI entre 8 h et 9 h ».

**Règles à exiger :**
- un contrat avec le fournisseur interdisant l'entraînement sur nos données, avec conservation zéro ;
- un serveur relais GOZEN qui masque les données et journalise chaque requête ;
- la conformité APDP (Mali).

## 4. Sécurité visée

Aucun système n'est inviolable. Le but est de rendre l'attaque trop coûteuse et de la détecter tôt.

- **Les droits sont vérifiés sur le serveur**, jamais seulement dans l'application. Chaque agence est cloisonnée dans la base. La séparation entre agences ne repose pas seulement sur l'interface.
- **Connexion** :
  - clés d'accès (passkeys) ;
  - biométrie de l'appareil ;
  - appareils du personnel enrôlés ;
  - double validation pour l'argent.
- **Applications** :
  - contrôle de l'intégrité de l'appareil (Play Integrity, App Attest) ;
  - certificats épinglés ;
  - code obscurci ;
  - détection d'appareil rooté.
- **Chiffrement** :
  - TLS 1.3 avec échange de clés post-quantique hybride ;
  - données chiffrées au repos ;
  - clés dans un coffre (HSM ou KMS).
- **Journal d'audit infalsifiable** : chaque entrée est chaînée à la précédente.
- **Limites de débit** et blocage automatique des comportements anormaux.
- **Moindre privilège partout**, y compris pour les développeurs : pas d'accès direct à la production.
- **Tests d'intrusion** avant le lancement, puis chaque année. Programme de récompense pour les failles signalées.
