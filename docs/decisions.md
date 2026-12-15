# Décisions — GOZEN

Format : une entrée par décision, datée, avec la raison.

## 2026-12-14 — Nom de la monnaie interne : « Zen »

- Les crédits des partenaires s'appellent **Zen** (anciennement « UV » / « Crédits GOZEN »). 1 Zen = 50 FCFA.
- Raison : nom retenu pour la maquette (distinct des revenus, qui restent à part).

## 2026-12-14 — Règles des Zen

- Achat par Orange Money, Moov Money ou en agence.
- Réservés à l'acceptation d'une mission, consommés à la fin, rendus en cas d'annulation.
- Jamais de solde négatif. Distincts des revenus du partenaire.
- Raison : éviter qu'un partenaire accepte une mission sans les moyens de la couvrir, et séparer l'argent de service de ses gains.

## 2026-12-14 — Maquette en HTML/JS vanilla, sans dépendance

- Pas de framework ni de bundler. Ouverture directe de `index.html` ou serveur statique.
- Raison : maquette légère, facile à partager et à relire. Le produit réel sera fait ensuite avec le backend.

## 2026-12-14 — Palette de couleurs

- Bordeaux `#941F32` (couleur principale), Corail `#D83B48` (accent), Ivoire `#F7F5F1` (fond), Bleu nuit `#202A39` (texte et contrastes), Champagne `#C6A56B` (détails, point de destination).
- Raison : identité de marque retenue ; le bleu nuit sert aux textes pour garder un bon contraste.

## 2026-12-14 — Polices

- Bricolage Grotesque (titres) et Instrument Sans (texte).
- Raison : choix de l'identité visuelle ; Instrument Sans pour le texte courant.

## 2026-12-14 — Logo

- Un « G » tracé comme une route, avec un point champagne à l'arrivée (destination).
- Raison : le logo évoque le trajet (route) et l'arrivée (point champagne).

## 2026-12-14 — Architecture future (backend)

- Django + Django REST Framework, PostgreSQL, Redis, Celery, WebSockets (Django Channels).
- Domaines : accounts, customers, partners, agencies, missions, services, wallets, credits, transactions, payments, vehicles, rentals, tracking, notifications, rewards, support, analytics, audit.
- Transactions atomiques avec `select_for_update` pour tout mouvement de Zen.
- Raison : choix d'architecture cible, à valider avant le démarrage du backend.

## 2026-12-14 — Sécurité (cible backend)

- Client et Partner : OTP SMS + Face ID / empreinte pour les actions sensibles.
- Control : mot de passe + TOTP + passkey (WebAuthn).
- Confirmation biométrique pour paiements, achats de Zen, retraits, ventes en agence, activation de dossier, changement de tarifs.
- Permissions par rôle et par agence côté serveur. Tentative d'accès refusée journalisée. Journal d'audit.
- Documents d'identité chiffrés. Base séparée par rôle d'accès, ou row-level security.
- Isolation : un client ne voit que ses commandes ; un agent ne voit que son agence et ses pages.
- Raison : données d'identité et argent mobile. Ces contrôles ne peuvent être faits que côté serveur.

## 2026-12-14 — Sécurité dans la maquette

- Les contrôles sont simulés dans le navigateur (`js/sec.js`) pour montrer les parcours. Ils ne protègent rien.
- Raison : montrer le parcours utilisateur avant le backend réel.

- 2026-12-14 : Control en mode clair par défaut, sombre en option (demande client). Ajout des pages agence litiges/guichet/inscription/caisse, car les clients viennent physiquement en agence.
- 2026-12-14 : Déploiement Vercel par connexion Git (projet gozen-maquette), site statique sans build, en-têtes de sécurité stricts (CSP sans script inline).


## 2026-12-15 — Réseau d'agences et postes agents (maquette)

- Le réseau de démonstration comporte plusieurs agences et postes, avec une équipe cible de 5 à 6 agents répartis entre les sites.
- Un agent est rattaché à une agence et à un poste fonctionnel : accueil clients, vérification des dossiers partenaires, caisse et vente de Zen, opérations et flotte, ou service client et litiges.
- Les postes peuvent partager des tâches. Les droits de consultation et d'action doivent néanmoins rester limités au périmètre agence et aux responsabilités attribuées.
- L'administration centrale dispose d'une vue transversale sur les clients, partenaires, missions, agences, agents, opérations, finances et journaux d'audit. Elle seule conserve les actions sensibles globales (tarification, suspension/réactivation globale, paramètres, droits et arbitrages financiers).
- Les clients et partenaires peuvent être reçus au guichet : l'agent agit comme opérateur assisté, sélectionne le profil concerné, enregistre la demande et remet un reçu ou un numéro de suivi de démonstration.
- Toutes les actions d'agent sont journalisées dans la maquette avec l'identité de l'agent, l'agence, l'heure, l'objet concerné et le résultat. Les rôles et contrôles restent simulés côté navigateur.


## 2026-12-15 — Habilitations multi-agences GOZEN Control

- Six agents de démonstration répartis sur ACI 2000, Hamdallaye, Badalabougou et Faladié.
- Profils : accueil/responsable, caisse, dossiers partenaires, opérations terrain, support et polyvalent.
- L’administration peut réaffecter un agent, modifier son profil ou suspendre son accès. Les changements sont journalisés.
- Les agents voient les pages correspondant à leur profil et les données d’opération de leur agence. Les fonctions globales restent réservées à l’administrateur.
- Séparation simulée côté frontend, sans garantie de sécurité réelle avant un backend.
