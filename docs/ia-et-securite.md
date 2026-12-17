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

## 5. Ce que la maquette simule déjà (js/shield.js)

1. Registre d'intégrité : empreinte de chaque fichier. Tout fichier qui n'a pas été livré par GOZEN est isolé.
2. Garde du code : une fonction de sécurité modifiée (à la main ou par un outil d'IA) est restaurée, et le compte est bloqué pour révision.
3. Garde de la page : un script injecté, un cadre ou une extension est retiré.
4. Personnel : un agent ou un directeur qui tente des actions hors de ses droits est bloqué pour révision. L'admin réactive s'il s'agit d'une erreur, ou révoque s'il s'agit d'une fraude.
5. Inscriptions : numéro malien vérifié par SMS, e-mails jetables refusés, 3 codes SMS au plus en 10 minutes pour un nouveau numéro.

## 6. Une bulle de données par compte

- Chaque compte (client, pilote, agent) a son propre espace dans la base :
  - sécurité au niveau de chaque ligne (Row Level Security) ;
  - une clé de chiffrement par compte.
- Un agent ne lit que les bulles de son agence, et seulement les champs utiles à sa tâche.
- L'admin lit selon son niveau, et chaque lecture sensible est journalisée.
- La suppression d'un compte détruit sa clé : les données deviennent illisibles.

## 7. Pour la version réelle (Flutter)

- **Signature des versions** : seul le build signé par GOZEN est accepté par le serveur, grâce à Play Integrity et App Attest.
- **Protection de l'application à l'exécution (RASP)** :
  - détection du débogueur, de Frida, de l'émulateur, du root ou du jailbreak ;
  - en cas de détection : session coupée, compte signalé.
- **Clés d'accès** sur les appareils du personnel, liées à l'appareil enrôlé.
- **Anti-robots** au serveur :
  - limites de débit par numéro, appareil et réseau ;
  - preuve de travail légère ;
  - score de risque.
- **Toute règle de la maquette est aussi appliquée par le serveur.** L'application ne fait que l'afficher.
