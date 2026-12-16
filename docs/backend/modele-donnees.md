# GOZEN : modèle de données (PostgreSQL)

## Conventions

- Clés : `id` texte préfixé lisible (`GZ-…` mission, `PO-…` retrait, `PN-…` pénalité) généré par séquence, plus `uuid` interne si besoin.
- Montants : `bigint` en FCFA, jamais de flottant. Taux : `integer` en points de base. Zen : `integer`.
- Dates : `timestamptz` UTC. Toutes les tables ont `created_at`, `updated_at`.
- Statuts : `text` + contrainte `CHECK` (ou type `enum`). Toute transition passe par le service, jamais par un `UPDATE` direct.
- Suppression : logique (`deleted_at`) pour les personnes ; **jamais** pour l'argent, l'audit et les missions.

## Isolation par agence

- Toute table métier rattachée à une agence porte `agency_id NOT NULL REFERENCES agencies(id)` : `staff`, `posts`, `shifts`, `cash_ops`, `cash_closings`, `visits`, `appointments`, `pilot_applications`, `pilots` (agence de rattachement), `motos`, `rentals`, `parcels`, `zen_sales`, `zen_agency_requests`, `tickets`, `disputes`, `approvals`, `audit_logs`.
- Côté Django : un gestionnaire `AgencyScopedManager` filtre par `request.auth.agency_id` pour tout jeton `aud=agent`. Une vue agent qui n'utilise pas ce gestionnaire échoue au test automatique.
- Côté base, défense en profondeur : **Row Level Security** sur ces tables, `USING (agency_id = current_setting('gozen.agency_id')::text OR current_setting('gozen.scope') = 'admin')`. Le middleware fait `SET LOCAL gozen.agency_id` à chaque transaction.
- Une ressource hors agence répond `404`, et une ligne `audit_logs` « tentative refusée » est écrite.
- Index composites commençant par `agency_id` sur toutes les listes d'agence (`(agency_id, status, created_at DESC)`).

## 1. Personnes et accès

### `users` (clients et pilotes)
`id, kind enum(client, pilot), phone UNIQUE (E.164), first_name, last_name, email NULL, birth_date, gender, lang, color, avatar_url, status enum(active, suspended, deleted), suspended_reason, points int ≥ 0, tier, consents jsonb, prefs jsonb, terms_version, privacy_version, deletion_due_at NULL`.
Index : `phone`, `(kind, status)`.

### `auth_otps`
`id, phone, purpose, code_hash, expires_at, attempts smallint, sends smallint, consumed_at`. Un code valable 5 min, 5 essais, 4 envois par heure. Purge quotidienne.

### `pins` : `user_id PK, hash (Argon2id), set_at, failed smallint, locked_until`.

### `webauthn_credentials`
`id, owner_kind enum(user, staff), owner_id, credential_id UNIQUE, public_key, sign_count, device_id, created_at, last_used_at`.

### `devices`
`id, owner_kind, owner_id, name, os, push_token, approved bool, approved_by NULL, last_seen_at, city`. Pour les agents : `approved` doit être vrai (approbation du chef d'agence) ; pour l'admin : appareil enrôlé par GOZEN.

### `sessions`
`id, owner_kind, owner_id, device_id, audience enum(app, agent, admin), refresh_family uuid, refresh_hash, expires_at, revoked_at, ip, shift_id NULL`. Index `(owner_kind, owner_id) WHERE revoked_at IS NULL`.

### `step_up_tokens` : `token_hash, owner, purpose, expires_at (60 s), used_at`.

### `emergency_contacts` : `id, user_id, name, phone, relation` (3 au plus, contrainte en service).

### `staff` (agents et admins)
`id (matricule), name, email UNIQUE, password_hash, totp_secret (chiffré), kind enum(agent, admin), agency_id NULL (obligatoire si agent : CHECK), profile enum(lead, cash, onboard, ops, support, multi) NULL, admin_permissions text[], active bool, failed smallint, locked_until`.
Contrainte : `CHECK (kind = 'admin' OR (agency_id IS NOT NULL AND profile IS NOT NULL AND admin_permissions = '{}'))` : un agent ne peut jamais porter une permission admin.

### `role_profiles` : `profile PK, pages text[], refund_cap bigint, gesture_cap_zen int` (versionné ; modification 🔐).

## 2. Agences, postes, caisses

- `agencies` : `id, name UNIQUE, zone_id, address, manager_id, phone, hours, active`.
- `posts` : `id, agency_id, name, function enum(accueil, dossiers, caisse, support, colis, location), cash_drawer bool, agent_id NULL, active`. `UNIQUE (agency_id, name)`.
- `shifts` (ouverture de poste) : `id, agency_id, post_id, staff_id, opened_at, closed_at NULL, float_expected bigint, float_counted bigint NULL, gap_note`. Index unique partiel `(post_id) WHERE closed_at IS NULL` : un poste n'est ouvert qu'une fois.
- `cash_ops` : `id, agency_id, shift_id, dir enum(in, out), kind (zen_sale, order_cash, refund, deposit, rental_deposit), amount bigint > 0, method, ref, by_staff`. Écriture seule.
- `cash_closings` : `id, agency_id, shift_id UNIQUE, expected, counted, gap, status enum(ok, review, validated), reviewed_by`.

## 3. Pilotes et dossiers

- `pilots` : `user_id PK, agency_id, status enum(applicant, pending, active, suspended, rejected), online bool, paused_until, zone_id, rating numeric(2,1), missions_count, level, payout_account_id, activated_by, activated_at`.
- `pilot_applications` : `id, user_id, agency_id, status enum(submitted, docs, appointment, approved, rejected), vehicle jsonb, selfie_status, appointment_id, terms_version`.
- `pilot_documents` : `id, pilot_id, agency_id, type enum(cni, permis, residence, photo, carte_grise, assurance, casier), file_key, status enum(missing, pending, valid, refused), reason, expires_at, reviewed_by, reviewed_at`. `UNIQUE (pilot_id, type) WHERE status <> 'refused'`.
- `appointments` : `id, agency_id, pilot_id, kind enum(activation, inspection, correction), start, status enum(booked, done, no_show, cancelled)`. `UNIQUE (agency_id, start, post_id)`.
- `pilot_availability` : `pilot_id, day smallint, on, from, to` ; `pilot_zones` : `pilot_id, zone_id`.
- `training_progress` : `pilot_id, module, done smallint`.
- `vehicles`, `motos` (`agency_id, plate UNIQUE, status`), `rentals` (`id, pilot_id, moto_id, agency_id, plan, status, deposit, next_due`, index unique partiel « une location ouverte par pilote »).

## 4. Tarifs et missions

- `pricing_versions` : `id, tariffs jsonb, urgent_fee, commission_bps, fee_in_bps, fee_out_bps, zen jsonb, effective_at, created_by, approval_id`. Jamais modifiée : on ajoute une version.
- `zones` : `id, name, geom (PostGIS), served bool`.
- `promos` : `code PK, pct_bps, max_discount, active, max_uses, used`.
- `quotes` : `id, client_id, pricing_version_id, service, from, to, vehicle, km numeric, total, discount, zen_cost, fee_in, commission, expires_at`. **Prix fixe** : la mission copie ces montants.
- `missions` : `id, client_id, pilot_id NULL, quote_id UNIQUE, service, status, price, commission, fee_in, zen_cost, escrow enum(awaiting, held, released, refunded), handover_code_hash, recipient jsonb, note, agency_id NULL (commande au guichet ou colis), accepted_at, done_at, cancelled_by enum(client, pilot, gozen) NULL, cancel_reason, refund, refund_fee, version int`.
  - `CHECK (status IN ('awaiting_payment','open','accepted','to_pickup','at_pickup','picked','delivering','at_dest','done','cancelled'))`.
  - `CHECK (status <> 'done' OR escrow = 'released')`, `CHECK (status <> 'cancelled' OR escrow IN ('refunded','awaiting'))`.
  - Index unique partiel : `(pilot_id) WHERE status IN ('accepted','to_pickup','at_pickup','picked','delivering','at_dest')` : une seule mission active par pilote.
  - Index : `(status, created_at)`, `(client_id, created_at DESC)`, `(pilot_id, created_at DESC)`.
- `mission_events` : `mission_id, status, ts, position geography NULL, by`.
- `mission_proofs` : `id, mission_id, kind, file_key`.
- `mission_declines` : `mission_id, pilot_id, reason` (PK composite).
- `mission_messages`, `ratings` (`mission_id UNIQUE`).
- `positions` : `pilot_id, ts, geom, speed, acc, mission_id NULL`. Table partitionnée par jour, purgée après la durée de conservation.

## 5. Argent

- `payments` (encaissements LigdiCash) : `id, kind enum(mission, zen, debt), ref_id, payer_id, amount, fee, method, provider_ref UNIQUE NULL, status enum(pending, paid, failed, expired, refunded), raw jsonb`.
- `payouts` (versements) : `id, beneficiary_kind enum(pilot, agent, client_refund), beneficiary_id, amount, fee, net, method, account_id, status enum(pending, approved, sent, paid, failed), provider_ref UNIQUE NULL, approval_id NULL`.
- `refunds` : `id, mission_id, amount, fee_kept, reason, payout_id`.
- `ledger_accounts` : `id, kind enum(escrow, revenue, agency_cash, pilot_wallet, agent_wallet, ligdicash_clearing, fees, penalties_receivable, bank), owner_id NULL, agency_id NULL`.
- `ledger_entries` (partie double, écriture seule) : `id, tx_id, account_id, debit bigint, credit bigint, ref, created_at`. Contrainte de transaction : somme des débits = somme des crédits par `tx_id` (trigger différé).
- `zen_wallets` : `pilot_id PK, balance int ≥ 0, reserved int ≥ 0, CHECK (reserved <= balance)`.
- `zen_moves` : `id, pilot_id, kind enum(buy, reserve, release, consume, gift, adjust), zen, fcfa NULL, ref, by`.
- `zen_sales` (guichet) : `id, agency_id, shift_id, pilot_id, pack_id, price, method, cash_op_id`.
- `zen_agency_requests` : `id, pilot_id, agency_id, pack_id, reference UNIQUE, status, expires_at`.
- `pilot_debts` (pénalités) : `id, pilot_id, ref, amount, refund, fee, paid ≥ 0, months IN (1,3,6), monthly, due_at, reason, status, CHECK (paid <= amount)`.
- `pilot_earnings` : `id, pilot_id, mission_id UNIQUE, gross, commission, fee, net, withheld, zen`.
- `idempotency_keys` : `key uuid, owner, route, body_hash, status_code, response jsonb, created_at`. `PRIMARY KEY (owner, key)`, purge après 48 h.
- `treasury_transfers` : `id, amount, bank_account_id, reason, status enum(pending2, done, rejected), signed_by text[], created_by`. CHECK : deux signataires distincts si `amount > dual_threshold`.
- `bank_accounts` (liste blanche) : `id, name, bank, iban (chiffré), whitelisted_at, usable_from`.
- `payroll_runs` : `month, staff_id, amount, paid_at`, `UNIQUE (month, staff_id)`.
- `reconciliations` : `day PK, provider jsonb, ledger jsonb, gaps jsonb, status`.

## 6. Support, litiges, validations, audit

- `tickets` : `id, kind, from_kind, from_id, mission_id NULL, agency_id, status, assigned_to`.
- `disputes` : `id, mission_id, agency_id, client_id, pilot_id, kind, status enum(open, reviewed, escalated, decided, reopened), decision jsonb, decided_by`.
- `visits` (accueil) : `id, agency_id, kind, person_id NULL, name, reason, prio, status, post_id, taken_by, issue, note`.
- `interactions` (fiche) : `id, person_kind, person_id, agency_id, kind, text, by`.
- `approvals` (double validation) : `id, kind, payload jsonb, amount NULL, agency_id NULL, requested_by, status, decided_by, why`. `CHECK (decided_by IS NULL OR decided_by <> requested_by)`.
- `audit_logs` : `id bigserial, ts, actor_kind, actor_id, audience, agency_id NULL, action, target, reason, ip, device_id, prev_hash, hash`. Écriture seule (droits `INSERT` uniquement pour le rôle applicatif), chaînage `hash = sha256(prev_hash || ligne)`. Index `(agency_id, ts DESC)`, `(actor_id, ts DESC)`.
- `security_alerts`, `notifications` (`user_id, title, body, kind, read, channel`), `campaigns`.
- `settings` (clé, valeur jsonb, version) et `festive_config` (mode, force, level, fests jsonb).
