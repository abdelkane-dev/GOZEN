# GOZEN : sécurité de l'argent

Chiffres de démonstration, à confirmer : LigdiCash 2 % à l'encaissement, 1 % au versement ; commission 10 % ; plafond de sortie 5 000 000 FCFA par jour ; double signature au-delà de 500 000 FCFA ; plafonds d'un agent 10 000 FCFA (remboursement) et 100 Zen (geste).

## 1. Les flux, en une phrase chacun

| Flux | Qui paie | Où va l'argent |
|---|---|---|
| Mission | le client, par LigdiCash | séquestre GOZEN, puis pilote (moins commission et frais) ou remboursement |
| Zen | le pilote, en appli (LigdiCash) ou en agence (espèces ou mobile money) | revenus GOZEN ; Zen crédités au pilote |
| Pénalité | le pilote fautif | retenue de 30 % sur ses gains, ou paiement direct, jusqu'au solde |
| Retrait | GOZEN vers le pilote ou l'agent | LigdiCash (frais de versement déduits) |
| Paie, virement | GOZEN | portefeuilles agents, banque (liste blanche, double signature) |

## 2. Grand livre en partie double

Chaque opération écrit une transaction équilibrée dans `ledger_entries` (débits = crédits). Exemples pour une mission de 1 400 FCFA :

1. **Paiement reçu** (webhook `paid`) : débit `ligdicash_clearing` 1 375, débit `fees` 25 ; crédit `escrow` 1 400.
2. **Mission terminée** : débit `escrow` 1 400 ; crédit `pilot_wallet` 1 225, crédit `revenue` 150 (commission), crédit `fees` 25 déjà payés (frais d'encaissement imputés au pilote). Si dette : débit `pilot_wallet` 375, crédit `penalties_receivable` 375 (retenue de 30 % du net, arrondie à 25).
3. **Annulation par le client** : débit `escrow` 1 400 ; crédit `ligdicash_clearing` 1 375 (remboursé), crédit `revenue_fees_kept` 25 (frais d'encaissement non remboursables).
4. **Annulation par le pilote** : client remboursé en entier (GOZEN avance les frais) ; création d'une dette `pilot_debts` = frais d'encaissement + frais de versement, étalée sur 1 mois.
5. **Annulation par GOZEN** : remboursement intégral, frais absorbés par `revenue`.

Les soldes affichés (séquestre, revenus, caisses, portefeuilles : les 4 comptes de la trésorerie) sont des sommes du grand livre, jamais des colonnes modifiées à la main.

## 3. Séquestre : machine à états

`awaiting` → `held` (webhook `paid`) → `released` (fin de mission) ou `refunded` (annulation, litige).
- La mission ne s'ouvre aux pilotes qu'en `held`.
- `released` exige `missions.status = done` dans la même transaction (contrainte CHECK).
- La commission n'est prise qu'à `released`.
- Le séquestre n'est jamais une source de virement : `POST /admin/v1/treasury/transfers` lit le solde `revenue` seulement.

## 4. Idempotence (anti double paiement)

- Toutes les routes 🔁 exigent `Idempotency-Key`. Table `idempotency_keys (owner, key)` : réponse enregistrée **dans la même transaction** que l'effet.
- Même clé, même corps : la réponse enregistrée est rejouée. Même clé, autre corps : `409 IDEMPOTENCY_MISMATCH`. Requête encore en cours avec la même clé : `409 CONFLICT` (verrou Redis de 30 s).
- En plus des clés, des **clés naturelles** empêchent le double effet : `pilot_earnings.mission_id UNIQUE`, `payments.provider_ref UNIQUE`, `payroll_runs (month, staff_id) UNIQUE`, `cash_closings.shift_id UNIQUE`, `zen_agency_requests.reference UNIQUE`.
- Côté app : `js/api.js` génère la clé une fois par intention (bouton), la réutilise en cas de nouvel essai, renvoie la même promesse si le bouton est touché deux fois, et le dispatcher ignore un second clic pendant 700 ms. Dans la maquette, une seconde fin de la même mission est rejouée sans verser une seconde fois.

## 5. Webhooks LigdiCash

- Vérifier la signature (HMAC-SHA256 du corps brut + horodatage, 5 min de tolérance) avant tout. Signature fausse : `401`, alerte de sécurité.
- Enregistrer l'événement brut (`payments.raw`) puis répondre `200` vite ; le traitement se fait dans une tâche.
- Rejouable : un même `provider_ref` ne produit qu'un effet.
- Contrôler montant, devise (XOF) et référence avec le paiement attendu. Écart : paiement mis `review`, mission non ouverte, alerte finance.
- Ne jamais faire confiance au retour navigateur (« redirect ») : seul le webhook ou une requête de statut côté serveur fait foi.

## 6. Retraits et versements

- Pilote : minimum 5 000 FCFA, solde disponible = gains nets des 30 derniers jours moins retenues et retraits. Re-confirmation biométrique. Nouveau compte de retrait : bloqué 24 h, SMS d'alerte.
- Statuts : `pending` → `approved` (automatique sous le seuil, sinon admin, 🔐 au-delà) → `sent` → `paid` ou `failed` (webhook). `failed` : argent re-crédité au portefeuille, notification.
- Agent : même règle pour son portefeuille (paie, primes).

## 7. Pénalités du pilote (retenue de 30 %)

- Créées par une annulation du pilote ou une décision de litige « faute du pilote » (admin seulement).
- Montant = remboursement au client + frais LigdiCash ; étalement sur 1, 3 ou 6 mois.
- À chaque fin de mission, retenue de 30 % du net (arrondie à 25), plafonnée au reste dû, dans la même transaction que la libération du séquestre.
- Le pilote peut aussi payer directement (`POST /v1/pilot/debts/repayments`, 🔁).

## 8. Zen

- 1 mission = un nombre de Zen fixé au devis (`zen_cost`), **réservé** à l'acceptation, **consommé** à la fin, **rendu** à l'annulation.
- `zen_wallets` : `CHECK (reserved <= balance)` et verrou de ligne à l'acceptation : deux acceptations simultanées ne peuvent pas dépasser le solde.
- Achat en appli : crédit au webhook `paid`. En agence : espèces au poste ouvert (`cash_ops`), crédit immédiat, reçu.

## 9. Caisses d'agence

- Ouverture de poste : fond de caisse compté ; écart sans explication refusé.
- Toute vente, commande au guichet ou caution s'écrit dans `cash_ops` liée au poste.
- Clôture : attendu calculé par le serveur, compté saisi par l'agent ; écart au-delà de 1 000 FCFA : revue du chef d'agence puis de l'admin.

## 10. Double validation et séparation des rôles

- 🔐 : virement au-delà du seuil, paie au-delà du seuil, retrait validé au-delà du seuil, décision de litige au-delà du plafond, changement de tarifs, de plafonds, de droits, ajout d'un compte bancaire.
- Le demandeur ne peut pas signer (`CHECK`). Un agent au-delà de son plafond crée une demande (`approvals`) que seul l'admin décide.
- Admin : permissions séparées (`finance`, `treasury`, `pricing`, `security`…).

## 11. Rapprochement quotidien

Tâche de 2 h : relevé LigdiCash de la veille comparé au grand livre (encaissements, versements, frais). Écarts listés dans `reconciliations` et sur la page Finances ; paiement sans mission, mission sans paiement, versement non confirmé après 24 h.

## 12. Anti-fraude

- Limites : OTP (4 envois par heure), PIN et connexion (5 essais puis verrouillage 15 min), commandes (10 par heure par client), retraits (1 par jour, plafond journalier).
- Annulations répétées d'un client (3 en 24 h) : signalement, puis suspension par le support.
- Pilote : position contrôlée aux étapes (trop loin du point : alerte), code de remise obligatoire pour les colis (5 essais), preuves photo.
- Appareils : nouvel appareil agent approuvé par le chef d'agence ; admin seulement sur appareils enrôlés.
- Toute tentative refusée (route admin, ressource hors agence) : audit + alerte de sécurité.

## 13. Tests obligatoires (la CI échoue sans eux)

- Double appel de chaque route 🔁 : un seul effet.
- Deux pilotes acceptent la même mission en même temps : un seul gagne.
- Fin de mission : grand livre équilibré, commission prise une fois, retenue correcte.
- Annulation par chacun des trois acteurs : montants remboursés exacts.
- Jeton agent sur chaque route `/admin/v1` : `403`. Agent sur une ressource d'une autre agence : `404`.
- Webhook signé faux ou rejoué : sans effet.
