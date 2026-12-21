# CONTEXTE GOZEN : à lire en premier

## Qui fait quoi
- **GOZEN** : marque, applications, code et données du client. Courses à moto et livraisons à Bamako.
- **Aken** (akendev.com, Bamako) : studio qui conçoit et développe. Signe les livrables (devis, documents) avec son cachet.

## Ce que veut le client
- Une maquette premium, niveau international, qui fonctionne sur téléphone (iPhone, Android) et sur PC.
- Quatre applications :
  - **Client** : public.
  - **Pilote** : public ; ne plus dire « Partenaire ».
  - **GOZEN Agent** : public, publié sur les stores ; identifiants remis par GOZEN seulement.
  - **GOZEN Admin** : interne, jamais publié, installé par GOZEN.
- Un agent ne voit jamais rien de l'administration.

## Modèle d'argent (décidé par le client)
- Le client paie chaque service directement, par LigdiCash : Orange Money, Moov Money, Wave ou carte. Il n'a pas de Zen et pas de portefeuille.
- GOZEN garde l'argent jusqu'à la fin de la mission (séquestre). Ensuite, il le verse au pilote ou rembourse le client.
- LigdiCash prélève un pourcentage à l'encaissement et au versement. GOZEN prend sa commission seulement si la mission est faite.
- Faute ou annulation du pilote :
  - le client est remboursé en entier ;
  - le pilote rembourse GOZEN, frais compris, par retenues de 30 % sur plusieurs mois.
- Les pilotes achètent des Zen dans l'application ou en agence. Un Zen est consommé par mission.

## Chiffres « Démo » : jamais présentés comme décidés
- Taux LigdiCash dans la maquette : 2 % à l'encaissement, 1 % au versement. Les vrais taux ne sont pas encore connus.
- Les montants suivants sont des exemples : commission, prix au kilomètre, salaires, plafonds de trésorerie (5 M par jour, double signature au-delà de 500 000).

## Règles pour les documents remis au client
- Délai écrit dans le contrat et le devis (demandé le 21/12/2026) : 2 mois au plus à partir de l'acompte et de la remise des accès ; examen des stores en plus.
- Prix : 3 497 250 FCFA, remise de 10 % pour un premier projet, net 3 147 525 FCFA (944 250 / 1 259 025 / 944 250).
- La société GOZEN n'est pas encore créée : le client signe en son nom et pour le compte de la société en formation (OHADA) ; tout appartient à la société dès qu'elle reprend le contrat ; il en est le propriétaire.
- Signature et cachet Aken.
- Français simple.

## Suite
- Brancher un vrai back-end, avec le contrat d'API à écrire.
- Versions web PC complètes du Client et du Pilote, sans cadre de téléphone.
- Fiches stores : voir `store/`.

## Points ouverts
- Les vrais taux LigdiCash.
- Fait le 18/12 : plus d'onglets dans le studio ; chaque application a son adresse, l'Admin reste caché (`?app=admin`).
