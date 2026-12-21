# GOZEN : contrat de l'API REST

Source unique pour l'équipe serveur (Django + DRF + PostgreSQL). Chaque route donne : méthode, chemin, rôle, corps, réponse, erreurs propres, et **les actions `data-a` de la maquette qui l'appellent**.

Après chaque modification de ce fichier : `node tools/build-api.mjs` (régénère `js/api-routes.js`, `openapi.json` et `couverture.md`).

## Conventions générales

- **Trois bases d'URL, trois publics**
  - `/v1/...` : applications Client et Pilote (téléphone).
  - `/agent/v1/...` : GOZEN Agent (stores, agents d'agence).
  - `/admin/v1/...` : GOZEN Admin (interne). Domaine séparé (`admin-api.gozen.ml`, **à valider**), joignable seulement depuis les appareils enrôlés.
- **Un agent n'accède jamais aux routes admin.**
  - Le jeton porte une audience : `aud=app`, `aud=agent` ou `aud=admin`.
  - Toute route `/admin/v1/` refuse un jeton qui n'est pas `aud=admin` : `403 FORBIDDEN`, alerte de sécurité et ligne d'audit.
  - Les permissions DRF vérifient l'audience **avant** le rôle. Le serveur admin ne publie pas ses routes sur le domaine des agents.
- **Isolation par agence** : toute route `/agent/v1/` filtre par `agency_id` du jeton. Une ressource d'une autre agence répond `404 NOT_FOUND` (jamais `403`, pour ne pas révéler qu'elle existe) et écrit une tentative refusée dans `audit_logs`.
- **Format** : JSON UTF-8. Dates ISO 8601 UTC. Montants en **entiers FCFA** (`"amount": 2500`). Taux en points de base (`"fee_in_bps": 200` = 2 %). Zen en entiers.
- **Authentification**
  - `Authorization: Bearer <jeton d'accès>`. Durée : 10 min (Client, Pilote), 5 min (Agent, Admin).
  - Jeton de rafraîchissement : 30 jours pour Client et Pilote, 12 h pour Agent (fin du poste), 8 h pour Admin. Rotation à chaque usage ; un jeton déjà utilisé révoque toute la famille.
  - Web : cookie `HttpOnly; Secure; SameSite=Strict`. Application : coffre du téléphone (Keychain ou Keystore).
- **Re-confirmation** (`X-Step-Up`) : les actions sensibles exigent un jeton de confirmation obtenu par biométrie (WebAuthn) ou PIN, valable 60 s et pour un seul usage. Sinon : `401 STEP_UP_REQUIRED`.
- **Rôles** (colonne « Rôle ») :
  - `public` : sans compte. `user` : client ou pilote connecté. `client`. `pilote` (compte actif, sauf mention). `owner` : propriétaire de la ressource.
  - `agent` : tout agent actif, limité à son agence. `agent:<profil>` : profil requis (`lead` chef d'agence, `cash` caisse, `onboard` dossiers, `ops` opérations, `support`, `multi` polyvalent). Plusieurs profils : séparés par une virgule.
  - `admin` : tout membre de l'administration. `admin:<permission>` : `finance`, `treasury`, `ops`, `staff`, `security`, `pricing`, `support`, `content`. `admin:*` = super-admin.
  - `system` : appel serveur à serveur signé (webhooks LigdiCash, tâches planifiées).
- **Idempotence** 🔁 : en-tête `Idempotency-Key` (UUID v4) obligatoire.
  - Même clé et même corps : même réponse, rejouée sans nouvel effet.
  - Même clé, corps différent : `409 IDEMPOTENCY_MISMATCH`.
  - Clé gardée 48 h. Toutes les routes qui déplacent de l'argent, des Zen ou un séquestre sont 🔁.
- **Double validation** 🔐 : au-delà du seuil (`settings.dual_threshold`, démo : 500 000 FCFA) ou pour un acte listé dans `argent-securite.md`, la route répond `202 { approval_id, status: "pending" }`. L'action s'exécute quand un **autre** membre signe (`POST /admin/v1/approvals/{id}/decision`). Le demandeur ne peut jamais signer sa propre demande.
- **Audit** : toute route Agent ou Admin qui modifie des données écrit dans `audit_logs` (qui, quoi, cible, agence, motif, IP, appareil). Ce n'est pas répété ci-dessous.
- **Motif** : les actions admin sensibles exigent `reason` (texte, 5 caractères au moins), sinon `400 REASON_REQUIRED`.
- **Pagination** : `?cursor=...&limit=20` (100 au plus). Réponse : `{ "items": [...], "next_cursor": "..." }`.
- **Langue** : `Accept-Language: fr` (seul le français est livré ; `bm` est prévu).

### Erreurs (format commun)

```json
{ "error": { "code": "ZEN_INSUFFICIENT", "message": "Il vous manque 4 Zen pour cette mission.", "field": null, "details": { "need": 4 } } }
```

| HTTP | Codes courants |
|---|---|
| 400 | `VALIDATION_ERROR` (avec `field`), `REASON_REQUIRED` |
| 401 | `UNAUTHENTICATED`, `TOKEN_EXPIRED`, `OTP_INVALID`, `OTP_EXPIRED`, `PIN_INVALID`, `TWOFA_REQUIRED`, `STEP_UP_REQUIRED`, `WEBAUTHN_FAILED` |
| 403 | `FORBIDDEN` (rôle, audience ou profil), `ACCOUNT_SUSPENDED`, `PILOT_NOT_ACTIVE`, `DEVICE_NOT_APPROVED`, `SHIFT_REQUIRED` (poste non ouvert), `FEATURE_DISABLED` |
| 404 | `NOT_FOUND` (aussi pour une ressource d'une autre agence) |
| 409 | `CONFLICT`, `INVALID_STATE` (transition interdite), `IDEMPOTENCY_MISMATCH`, `ALREADY_TAKEN` (mission prise par un autre pilote), `ALREADY_EXISTS` |
| 410 | `QUOTE_EXPIRED` |
| 422 | règles métier : `ZEN_INSUFFICIENT`, `BALANCE_INSUFFICIENT`, `AMOUNT_BELOW_MIN`, `AMOUNT_ABOVE_MAX`, `DAILY_CAP_REACHED`, `AGENT_CAP_EXCEEDED`, `ACTIVE_MISSION`, `HANDOVER_CODE_INVALID`, `PROMO_INVALID`, `ZONE_NOT_SERVED`, `CASH_MISMATCH`, `ACCOUNT_NOT_WHITELISTED`, `DOCS_INCOMPLETE` |
| 423 | `LOCKED` (trop d'essais : compte ou appareil verrouillé jusqu'à `details.until`) |
| 429 | `RATE_LIMITED` (OTP, PIN, connexion, commandes) |
| 502 / 503 | `PROVIDER_ERROR`, `PROVIDER_UNAVAILABLE` (LigdiCash ou SMS en panne), `MAINTENANCE` |

---

## 1. Configuration publique

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/v1/config` | public | `?app=client&platform=ios&version=1.0.0` | `{ maintenance, force_update, festive:{mode,fest,level,message}, services, vehicles, payment_methods, zones_served, zen:{fcfa_per_zen}, legal_versions, demo_flags }` | — | `festHide` |
| GET | `/v1/zones` | public | — | `[{ id, name, x, y, served }]` | — | `c_set` |
| GET | `/v1/legal/{doc}` | public | `doc` : `cgu`, `privacy`, `deletion` | `{ version, html, updated_at }` | 404 | `c_altLogin` |
| GET | `/v1/agencies` | public | — | `[{ id, name, zone, address, hours, phone }]` | — | `p_agency` |
| GET | `/v1/agencies/{id}/slots` | public | `?day=2026-12-17` | `[{ start, end, free }]` (créneaux d'accueil pour le rendez-vous d'activation) | 404 | `p_apDay`, `p_slot` |

## 2. Authentification Client et Pilote

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| POST | `/v1/auth/otp` | public | `{ phone, app: client ou pilote, intent: login ou signup }` | `{ expires_in: 300, resend_in: 60, sends_left }` (SMS envoyé par le serveur ; le code n'est jamais renvoyé) | 400 numéro invalide (8 chiffres, opérateur malien), 429 après 4 envois par heure, 403 `ACCOUNT_SUSPENDED` | `c_sendOtp`, `c_resend`, `p_sendOtp`, `p_resend`, `c_auStart`, `p_auStart` |
| POST | `/v1/auth/otp/verify` | public | `{ phone, code, device:{id,model,os,app_version,push_token} }` | `{ access_token, refresh_token?, user, is_new, needs:[terms,profile,pin,biometric] }` | 401 `OTP_INVALID` ou `OTP_EXPIRED`, 423 `LOCKED` après 5 essais (15 min) | `c_verifyOtp`, `p_verifyOtp`, `c_key`, `p_key` |
| POST | `/v1/auth/social` | public | `{ provider: apple ou google, id_token, app, hide_email? }` | `{ access_token, user, is_new, needs }` (le numéro reste à vérifier par OTP) | 401 jeton invalide | `altLogin`, `c_social`, `c_socialOk`, `p_social` |
| POST | `/v1/auth/signup` | user | `{ first_name, last_name, photo_id?, terms_version, privacy_version, consents:{marketing,analytics}, referral_code? }` | `201 { user }` | 400 `VALIDATION_ERROR` (nom), 409 déjà inscrit | `c_suNext`, `c_auTermsOk`, `c_enter` |
| POST | `/v1/auth/pin/verify` | user | `{ pin, purpose: unlock ou step_up }` | `{ ok: true, step_up_token? }` | 401 `PIN_INVALID`, 423 `LOCKED` après 5 essais | `c_key`, `p_key`, `bioPinOk` |
| POST | `/v1/auth/webauthn/options` | user | `{ purpose: register, unlock ou step_up, action? }` | `{ challenge, rp_id, allow_credentials }` (défi à usage unique, 2 min) | 429 | `bioFace`, `bioScan`, `c_unlockBio`, `p_unlockBio`, `unlockApp` |
| POST | `/v1/auth/webauthn/register` | user | `{ id, client_data, attestation, device_id }` | `201 { credential_id }` | 400 attestation invalide | `c_bioSetup`, `p_bioSetup` |
| POST | `/v1/auth/webauthn/assert` | user | `{ id, client_data, authenticator_data, signature, purpose }` | `{ ok: true, step_up_token }` (valable 60 s, un usage) | 401 `WEBAUTHN_FAILED` | `bioFace`, `bioScan`, `c_unlockBio`, `p_unlockBio`, `unlockApp` |
| POST | `/v1/auth/refresh` | public | web : cookie ; app : `{ refresh_token }` | `{ access_token, refresh_token? }` | 401 (famille révoquée si jeton rejoué) | — |
| POST | `/v1/auth/logout` | user | `{ all_devices?: false }` | 204 | — | `c_logout`, `p_logout` |

## 3. Compte et profil (Client et Pilote)

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/v1/me` | user | — | `{ id, kind, phone, name, avatar, color, email, birth_date, gender, lang, points, tier, prefs, consents, pin_set, biometric, deletion_due_at }` | — | `c_go` |
| PATCH | `/v1/me` | user | `{ first_name?, last_name?, email?, birth_date?, gender?, lang?, color? }` | `{ user }` | 400 `VALIDATION_ERROR` | `c_pSave`, `c_avatar` |
| POST | `/v1/me/avatar` | user | multipart image de 5 Mo au plus | `{ avatar_url }` | 400 format | `c_suPhoto` |
| POST | `/v1/me/identity` | client | multipart `{ doc_type: cni ou passeport, front, back? }` | `202 { status: pending }` | 400 format, 409 déjà vérifié | `c_idSend` |
| PATCH | `/v1/me/settings` | user | `{ prefs?:{sound,haptic,notif_push,notif_sms,notif_mail}, consents?:{marketing,analytics,location_bg}, biometric_enabled?, pin_enabled? }` | `{ prefs, consents }` | — | `c_pref`, `c_ptog`, `c_perm`, `p_tog` |
| POST | `/v1/me/addresses` | client | `{ label: maison, bureau ou autre, name?, zone_id, details?, lat?, lng? }` | `201 { address }` | 400 `VALIDATION_ERROR`, 409 au-delà de 10 adresses | `c_adSave` |
| PATCH | `/v1/me/addresses/{id}` | client | mêmes champs, tous facultatifs | `{ address }` | 404, 400 | `c_adSave` |
| DELETE | `/v1/me/addresses/{id}` | client | — | `204` | 404 | `c_adDel` |
| PUT | `/v1/me/pin` | user | `{ pin, pin_confirm }` + `X-Step-Up` | `204` (PIN haché Argon2 côté serveur) | 400 PIN trop simple (`1234`, `0000`), 400 différents | `c_pinSave`, `p_savePin` |
| DELETE | `/v1/me/pin` | user | `X-Step-Up` | 204 | — | `c_pinOff` |
| GET | `/v1/me/emergency-contacts` | user | — | `[{ id, name, phone, relation }]` (3 au plus) | — | — |
| POST | `/v1/me/emergency-contacts` | user | `{ name, phone, relation }` | `201 { contact }` | 422 3 contacts au plus | `c_emAdd`, `p_saveEm` |
| DELETE | `/v1/me/emergency-contacts/{id}` | owner | — | 204 | 404 | `c_emDel`, `p_emDel` |
| GET | `/v1/me/devices` | user | — | `[{ id, name, os, last_seen_at, city, current, approved }]` | — | — |
| DELETE | `/v1/me/devices/{id}` | owner | — | 204 (sessions de l'appareil révoquées, notification) | 409 appareil courant | `c_devOut`, `p_devOut` |
| POST | `/v1/me/devices/sign-out-others` | user | `X-Step-Up` | `{ signed_out: 3 }` | — | `c_devAll` |
| GET | `/v1/me/security-log` | user | pagination | `{ items:[{ ts, event, device, city }] }` | — | — |
| POST | `/v1/me/data-export` | user | — | `202 { request_id }` (lien par SMS sous 7 jours) | 429 une demande par jour | `p_dataReq`, `c_dataDl` |
| DELETE | `/v1/me` | user | `{ confirm_word: "SUPPRIMER" }` + `X-Step-Up` | `202 { due_at }` (30 jours pour changer d'avis) | 409 mission en cours, séquestre, retrait ou dette ouverts | `c_delDo`, `p_delDo` |
| POST | `/v1/me/deletion/cancel` | user | — | 204 | 409 rien à annuler | `c_delCancel`, `p_delCancel` |
| PUT | `/v1/me/business` | client | `{ on, company, nif, address, billing_email }` | `{ business }` (factures au nom de l'entreprise) | 400 NIF invalide | `c_bizSave` |
| GET | `/v1/me/stats` | client | `?period=12m` | `{ missions, spent, saved, by_service }` | — | — |
| GET | `/v1/me/referral` | client | — | `{ code, invited, rewards }` | — | `c_copyRef`, `c_share2` |
| GET | `/v1/me/loyalty` | client | — | `{ points, tier, next_tier, rewards:[{ id, cost, label }] }` | — | — |
| POST | `/v1/me/loyalty/redemptions` 🔁 | client | `{ reward_id }` | `201 { promo_code, expires_at, points_left }` | 422 `BALANCE_INSUFFICIENT` (points) | `c_redeem` |

## 4. Devis et missions (Client)

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| POST | `/v1/quotes` | client | `{ service, from_zone, to_zone, from_point?, to_point?, vehicle, size?, promo_code? }` | `201 { quote_id, km, base, distance, urgent_fee, discount, total, zen_cost, fee_in, expires_at }` (**prix fixe** garanti 10 min ; calculé seulement par le serveur) | 422 `ZONE_NOT_SERVED`, 422 `PROMO_INVALID` | `c_next`, `c_set`, `c_quickRide`, `c_fav`, `c_new`, `c_start` |
| POST | `/v1/promos/check` | client | `{ code, quote_id }` | `{ valid, discount, quote }` | 422 `PROMO_INVALID` | `c_promo` |
| POST | `/v1/missions` 🔁 | client | `{ quote_id, payment_method: orange, moov, wave ou card, payer_phone?, recipient:{name,phone}, note?, budget? }` | `201 { mission, payment:{ id, status: pending, redirect_url? , ussd? } }` (mission en `awaiting_payment` ; ouverte aux pilotes au webhook `paid`) | 410 `QUOTE_EXPIRED`, 422 `ZONE_NOT_SERVED`, 403 `ACCOUNT_SUSPENDED`, 429 | `c_confirm` |
| GET | `/v1/missions` | client | `?status=active,done,cancelled` + pagination | `{ items:[{ id, service, status, price, escrow, created_at, from, to }] }` | — | `c_ofilter` |
| GET | `/v1/missions/{id}` | owner | — | `{ mission, pilot?:{first_name,photo,rating,plate}, escrow, handover_code?, stages, eta }` (le code de remise n'est montré qu'au client) | 404 | `c_track`, `c_wallet` |
| POST | `/v1/missions/{id}/cancel` 🔁 | owner | `{ reason? }` | `{ mission, refund:{ amount, fee_kept, method } }` (client : remboursé du prix moins les frais d'encaissement LigdiCash) | 409 `INVALID_STATE` (déjà terminée ou en livraison) | `c_cancel` |
| POST | `/v1/missions/{id}/rating` | owner | `{ stars: 1 à 5, tags?, comment?, tip? }` | `{ ok: true }` | 409 déjà noté, 409 mission non terminée | `c_sendRating` |
| GET | `/v1/missions/{id}/messages` | owner | pagination | `{ items:[{ from, text, ts }] }` | — | — |
| POST | `/v1/missions/{id}/messages` | owner | `{ text }` (500 caractères au plus) | `201 { message }` | 409 mission close | `c_chat`, `p_chat` |
| POST | `/v1/missions/{id}/call` | owner | — | `{ masked_number, expires_in }` (numéro masqué, sans exposer les vrais numéros) | 409 mission close | `c_call`, `p_call`, `c_wa` (même numéro masqué, ouvert dans WhatsApp) |
| POST | `/v1/missions/{id}/sos` | owner | `{ kind: police\|contact\|gozen }` | `{ alert_id }` (position et trajet joints, assistance prévenue) | 409 mission close | `c_sos`, `c_sosCall`, `c_sosShare` |
| POST | `/v1/missions/{id}/share` | owner | — | `{ url, expires_at }` (lien de suivi public, sans données personnelles) | — | `c_share` |
| POST | `/v1/missions/{id}/reorder` | owner | — | `201 { quote }` (nouveau devis au prix du jour) | 422 `ZONE_NOT_SERVED` | `c_reorder` |
| GET | `/v1/missions/{id}/receipt` | owner | `?format=pdf` | PDF du reçu (prix, frais, séquestre, versement ou remboursement) | 409 mission non close | `c_dl` |
| GET | `/v1/track/{token}` | public | — | `{ status, eta, pilot_first_name, position_approx }` | 404, 410 lien expiré | — |

## 5. Paiements LigdiCash et webhooks

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/v1/payments/{id}` | owner | — | `{ id, status: pending, paid, failed ou expired, amount, method, provider_ref }` | 404 | — |
| POST | `/v1/payments/{id}/retry` 🔁 | owner | `{ method?, payer_phone? }` | `{ payment }` (nouvel essai, même mission, même montant) | 409 déjà payé | — |
| POST | `/webhooks/ligdicash/payin` | system | corps signé LigdiCash (`X-Signature` HMAC-SHA256 + horodatage) | `200` (toujours, après enregistrement brut) | 401 signature fausse (journalisée), 409 montant ou devise différents (mis en revue) | — |
| POST | `/webhooks/ligdicash/payout` | system | corps signé LigdiCash | `200` | 401 signature fausse | — |

## 6. Pilote : disponibilité et missions

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| PATCH | `/v1/pilot/status` | pilote | `{ online: true ou false }` | `{ online, paused_until }` | 403 `PILOT_NOT_ACTIVE`, 428 `LOCATION_CONSENT_REQUIRED` | `p_online` |
| POST | `/v1/pilot/location-consent` | pilote | `{ background: true, version }` | `{ consented_at }` (preuve du consentement, exigée par Google Play) | — | `p_locOk` |
| POST | `/v1/pilot/pause` | pilote | `{ minutes: 0, 15, 30 ou 60 }` | `{ paused_until }` | — | `p_pause` |
| PUT | `/v1/pilot/availability` | pilote | `{ days:[{ day, on, from, to }], zones:[...] }` | `{ availability }` | 422 une zone au moins | `p_day`, `p_zone` |
| GET | `/v1/pilot/offers` | pilote | `?type=&urgent=&zone=&sort=dist` | `{ items:[{ id, service, from, to, km, price, net_estimate, zen_cost, urgent, expires_in }] }` (adresse exacte cachée avant acceptation) | 403 `PILOT_NOT_ACTIVE` | `p_filter`, `p_resetFilters` |
| GET | `/v1/pilot/missions/{id}` | pilote | — | `{ mission }` (offre ou mission du pilote) | 404 | `p_detail` |
| POST | `/v1/pilot/missions/{id}/accept` 🔁 | pilote | — | `{ mission, zen_reserved }` (verrou `SELECT FOR UPDATE` : mission et réservation des Zen changent ensemble) | 409 `ALREADY_TAKEN`, 422 `ZEN_INSUFFICIENT` (`details.need`), 422 `ACTIVE_MISSION`, 403 hors ligne | `p_accept`, `p_quickAccept` |
| POST | `/v1/pilot/missions/{id}/decline` | pilote | `{ reason }` | 204 (offre masquée pour ce pilote) | — | `p_decline` |
| DELETE | `/v1/pilot/missions/{id}/decline` | pilote | — | 204 (offre remise dans la liste si encore ouverte) | 409 offre prise | `p_undecline` |
| POST | `/v1/pilot/missions/{id}/stage` | owner | `{ stage: to_pickup, at_pickup, picked, delivering ou at_dest, position:{lat,lng,acc} }` | `{ mission }` (transition vérifiée par la machine à états ; position contrôlée près du point) | 409 `INVALID_STATE`, 422 trop loin du point (alerte, pas de blocage) | `p_stage` |
| POST | `/v1/pilot/missions/{id}/proofs` | owner | multipart `{ kind: pickup_photo, drop_photo ou signature, file }` | `201 { proof_id }` | 400 format | `p_photo` |
| POST | `/v1/pilot/missions/{id}/complete` 🔁 | owner | `{ qr_token, qr_scanned_by: pilot\|client, drop_photo_id, recipient_name? }` (colis : photo de livraison + QR du destinataire, sans code ni signature) | `{ mission, earning:{ gross, commission, fee_in, net, withheld }, zen_consumed }` (libère le séquestre, prend la commission, consomme les Zen, retient 30 % si dette) | 422 `HANDOVER_CODE_INVALID` (5 essais puis agent), 409 `INVALID_STATE` | `p_finish` |
| POST | `/v1/pilot/missions/{id}/cancel` 🔁 | owner | `{ reason }` | `{ mission, penalty:{ id, amount, months } }` (client remboursé en entier ; frais à la charge du pilote) | 409 `INVALID_STATE` | — |
| POST | `/v1/pilot/missions/{id}/incidents` | owner | `{ kind: accident, absent, colis, paiement ou bloque, text?, position? }` | `201 { ticket_id }` (accident : alerte immédiate à l'agence) | — | `p_incident` |
| POST | `/v1/pilot/positions` | pilote | `{ points:[{ lat, lng, acc, speed, ts }] }` (lot de 20 au plus, repli si le WebSocket est coupé) | 204 | 429 | — |

## 7. Pilote : Zen, gains, retraits et dettes

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/v1/zen/packs` | public | — | `[{ id, zen, bonus, price }]` | — | `p_pack` |
| GET | `/v1/pilot/wallet` | pilote | — | `{ zen, reserved, available, history:[{ type, zen, fcfa, ref, ts }] }` | — | `p_hist` |
| POST | `/v1/pilot/zen/purchases` 🔁 | pilote | `{ pack_id, method: orange, moov, wave ou card, payer_phone? }` | `201 { purchase, payment:{ id, status, redirect_url? } }` (Zen crédités au webhook `paid`, jamais avant) | 404 pack, 503 `PROVIDER_UNAVAILABLE` | `p_buy` |
| POST | `/v1/pilot/zen/agency-requests` 🔁 | pilote | `{ pack_id, agency_id }` | `201 { request:{ id, reference, expires_at } }` (à payer au guichet sous 48 h) | 409 demande déjà ouverte | `p_buy` |
| GET | `/v1/pilot/earnings` | pilote | `?period=day, week ou month` | `{ gross, commission, fees, net, withheld, available, by_day:[...] , items }` | — | `p_earnTab` |
| GET | `/v1/pilot/payouts` | pilote | pagination | `{ items:[{ id, amount, fee, net, method, status, ts }] }` | — | `p_payNow` |
| POST | `/v1/pilot/payouts` 🔁 | pilote | `{ amount, method, account_id }` + `X-Step-Up` | `201 { payout:{ id, amount, fee, net, status: pending } }` (frais de versement LigdiCash déduits) | 422 `AMOUNT_BELOW_MIN` (5 000), 422 `BALANCE_INSUFFICIENT`, 422 `DAILY_CAP_REACHED` | `p_payout`, `p_wdAmt`, `p_wdMethod` |
| GET | `/v1/pilot/debts` | pilote | — | `{ total_left, hold_rate_bps: 3000, items:[{ id, ref, amount, paid, monthly, due_at, reason }] }` | — | — |
| POST | `/v1/pilot/debts/repayments` 🔁 | pilote | `{ amount, method }` + `X-Step-Up` | `201 { repayment, payment }` (paiement LigdiCash ; dette soldée au webhook) | 422 montant supérieur à la dette | `p_debtPay`, `p_debtAmt`, `p_debtMethod` |
| POST | `/v1/pilot/rewards/{id}/redeem` 🔁 | pilote | — | `201 { voucher, points_left }` (à retirer en agence) | 422 points insuffisants | `p_reward` |

## 8. Pilote : dossier, profil, véhicules et location

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| POST | `/v1/pilot/applications` | user | `{ first_name, last_name, birth_date, zone, vehicle:{ own: true ou false, model?, plate? }, agency_id, slot_start, terms_version }` | `201 { application:{ id, status: submitted, appointment } }` | 400 `VALIDATION_ERROR`, 409 créneau pris | `p_auNext`, `p_term`, `p_vSet` |
| PUT | `/v1/pilot/appointment` | user | `{ agency_id, slot_start }` | `{ appointment:{ agency, start, status: booked } }` (prendre ou déplacer le rendez-vous d'activation en agence) | 409 créneau pris, 409 pilote déjà actif | `p_apptSet` |
| POST | `/v1/pilot/applications/{id}/selfie` | owner | multipart image | `201 { liveness: pending }` | 400 format | `p_camUse` |
| GET | `/v1/pilot/profile` | pilote | — | `{ profile, docs:[{ type, status, expires_at }], training, vehicles, level, payout_accounts }` | — | — |
| PATCH | `/v1/pilot/profile` | pilote | `{ address?, birth_date?, lang?, email? }` | `{ profile }` | 400 date invalide | `p_saveInfo` |
| PUT | `/v1/pilot/payout-account` | pilote | `{ method: orange, moov ou wave, number }` + `X-Step-Up` | `{ account }` (nouveau compte bloqué 24 h pour les retraits, notification SMS) | 400 numéro invalide | `p_savePay` |
| POST | `/v1/pilot/documents/{type}` | pilote | multipart `{ file, expires_at? }` | `201 { doc:{ type, status: pending } }` | 400 format, 409 déjà en vérification | `p_docSend`, `p_docPhoto`, `p_docOpen`, `p_upload` |
| POST | `/v1/pilot/training/{module}/progress` | pilote | `{ lesson }` | `{ done, total }` | 409 déjà terminé | `p_train` |
| POST | `/v1/pilot/vehicles/{id}/inspections` | pilote | `{ agency_id, slot_start }` | `201 { appointment }` | 409 créneau pris | `p_inspect` |
| POST | `/v1/pilot/reports` | pilote | `{ kind, text }` | `201 { ticket_id }` | 400 texte vide | `p_sendReport` |
| GET | `/v1/motos/available` | pilote | `?agency=` | `[{ id, model, plate, agency, day_price, week_price, deposit }]` | — | `p_rentPlan` |
| POST | `/v1/pilot/rentals` | pilote | `{ moto_id, plan: jour ou semaine }` | `201 { rental:{ id, status: pending } }` | 409 dossier de location déjà ouvert | `p_rent` |
| POST | `/v1/pilot/rentals/{id}/cancel` | owner | — | `{ rental }` | 409 déjà accepté | `p_rentCancel` |

## 9. Notifications et support (Client et Pilote)

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/v1/notifications` | user | `?tab=all, missions, money ou offers` + pagination | `{ items:[{ id, title, body, kind, read, ts, link }], unread }` | — | `c_ntab` |
| POST | `/v1/notifications/{id}/read` | owner | — | 204 | — | `c_readOne` |
| POST | `/v1/notifications/read-all` | user | — | 204 | — | `markRead` |
| PUT | `/v1/me/push-token` | user | `{ device_id, token, platform }` | 204 | — | — |
| GET | `/v1/help/articles` | public | `?app=client` | `[{ id, q, a }]` | — | `c_faq`, `c_suptab` |
| POST | `/v1/tickets` | user | `{ kind: reclamation, question ou securite, mission_id?, text, photos? }` | `201 { ticket:{ id, status: open } }` (réclamation sur une mission : copie à l'agence de la zone) | 409 ticket déjà ouvert sur cette mission | `c_ticket` |
| GET | `/v1/tickets` | user | pagination | `{ items:[{ id, kind, status, last_message, ts }] }` | — | — |

## 10. GOZEN Agent et GOZEN Admin : connexion

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| POST | `/agent/v1/auth/login` | public | `{ identifier: matricule ou adresse pro, password, device:{ id, model, os } }` | `{ step: device_approval, twofa ou shift, challenge_id, channels:[app, sms] }` | 401 identifiants (message neutre), 423 `LOCKED` après 5 essais, 403 compte suspendu | `k_login1` |
| POST | `/agent/v1/auth/2fa` | public | `{ challenge_id, channel: app ou sms, code }` | `{ step, challenge_id }` | 401 `OTP_INVALID`, 423 `LOCKED` | `k_login2`, `k_lCh` |
| POST | `/agent/v1/auth/2fa/sms` | public | `{ challenge_id }` | `{ resend_in: 60, sends_left }` | 429 après 3 SMS | `k_lResend` |
| POST | `/agent/v1/auth/device-approvals` | public | `{ challenge_id }` | `201 { approval_id, manager_name }` (le chef d'agence approuve le nouvel appareil) | 409 déjà demandé | `k_lDevOk` |
| GET | `/agent/v1/auth/device-approvals/{id}` | public | — | `{ status: pending, approved ou refused }` | 404 | `k_lDevCheck`, `k_lDevNext` |
| POST | `/agent/v1/auth/webauthn` | public | `{ challenge_id, assertion }` | `{ step: shift, challenge_id }` | 401 `WEBAUTHN_FAILED` | `k_lKey`, `k_lFac`, `k_login3` |
| POST | `/agent/v1/shifts` 🔁 | public | `{ challenge_id, agency_id, post_id, float_counted?, gap_note? }` | `201 { access_token, shift:{ id, post, float_expected, float_counted, opened_at } }` (session liée au poste) | 422 `CASH_MISMATCH` sans explication, 409 poste déjà occupé, 403 agence d'un autre agent | `k_lShift`, `k_lShPost`, `k_lShAg` |
| POST | `/agent/v1/auth/password-reset` | public | `{ identifier }` | `202` (message neutre ; lien envoyé au responsable) | 429 | `k_lForgot` |
| POST | `/agent/v1/auth/logout` | agent | `{ close_shift?: false }` | 204 | — | `k_logout` |
| POST | `/admin/v1/auth/login` | public | `{ email, password, device_id }` | `{ step: totp, challenge_id }` (appareil enrôlé obligatoire) | 401, 423, 403 `DEVICE_NOT_APPROVED`, 403 `FORBIDDEN` (compte agent : refusé et signalé) | `k_login1` |
| POST | `/admin/v1/auth/totp` | public | `{ challenge_id, code }` | `{ step: webauthn, challenge_id }` (TOTP RFC 6238, fenêtre de 30 s, code déjà utilisé refusé) | 401 `OTP_INVALID`, 423 | `k_login2` |
| POST | `/admin/v1/auth/webauthn` | public | `{ challenge_id, assertion }` | `{ access_token, admin:{ name, permissions } }` | 401 `WEBAUTHN_FAILED` | `k_lAdmOpen`, `k_login3` |
| POST | `/admin/v1/auth/logout` | admin | — | 204 | — | `k_logout` |
| POST | `/agent/v1/auth/step-up` | agent | `{ assertion }` ou `{ pin }` | `{ step_up_token }` (60 s, un usage) | 401 | `k_unlock` |
| POST | `/admin/v1/auth/step-up` | admin | `{ assertion }` | `{ step_up_token }` | 401 | `k_unlock` |

## 11. GOZEN Agent : accueil, guichet et fiches

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/agent/v1/dashboard` | agent | — | `{ queue, cash_today, pending:{ dossiers, zen_requests, tickets, disputes }, alerts }` (agence du jeton) | — | `k_page` |
| GET | `/agent/v1/search` | agent | `?q=` (8 caractères au moins pour un numéro) | `{ clients:[...], pilots:[...], missions:[...] }` (pilotes de l'agence ; clients en lecture limitée) | — | `k_gopen`, `k_vPick` |
| GET | `/agent/v1/visits` | agent | `?status=waiting` | `{ items:[{ id, kind, person, reason, prio, ts, wait_estimate }] }` | — | `k_deskTab`, `k_repPer`, `k_perOpen`, `k_perPick`, `k_perApply` (la période part en paramètres de dates de la route de rapport ou d’audit) |
| POST | `/agent/v1/visits` | agent:lead,multi,support,onboard,cash | `{ kind: client, pilot ou guest, person_id?, name?, reason, prio }` | `201 { visit:{ id, ticket_number } }` | 400 motif | `k_vCheckIn`, `g_kiosk` |
| POST | `/agent/v1/visits/{id}/take` | agent | `{ post_id }` | `{ visit }` | 409 déjà pris | `k_vTake`, `g_take`, `g_next`, `g_start` |
| POST | `/agent/v1/visits/{id}/escalate` | agent | `{ note }` | `{ visit, ticket_id }` | 400 note vide | `k_vEscalate` |
| POST | `/agent/v1/visits/{id}/close` | agent | `{ issue: solved, routed, later ou gone, note? }` | `{ visit }` | 409 déjà clos | `k_vClose`, `g_close`, `g_absent` |
| GET | `/agent/v1/visits/{id}/receipt` | agent | — | PDF ou `{ lines }` | 404 | `k_vReceipt` |
| POST | `/v1/visits/reviews/{id}` | client ou pilote propriétaire | `{ stars: 1 à 5, note? (280 car. max) }` | `{ review }` (avis demandé par une notification de l'app après la clôture du passage ; stockage en ajout seul, aucune route de modification ni de suppression, même pour l'admin ; anonyme pour l'agent) | 409 déjà envoyé, 403 pas votre visite | `c_vrSend`, `p_vrSend` |
| GET | `/v1/visits/reviews?status=pending` | client ou pilote | — | `{ items:[{ id, agency, agent_first_name, ts }] }` (carte « Comment s'est passée votre visite ? ») | — | `c_vrOpen`, `p_vrOpen` |
| GET | `/agent/v1/people/{type}/{id}` | agent | `type` : `client` ou `pilot` | `{ person, missions, money, tickets, interactions }` (consultation journalisée ; pilote d'une autre agence : 404) | 404 | `k_fOpen`, `k_fSel`, `k_vFiche`, `k_deskSel`, `k_sel` |
| POST | `/agent/v1/people/{type}/{id}/notes` | agent | `{ text }` | `201 { note }` | 400 texte vide | `k_fNote` |
| POST | `/agent/v1/people/{type}/{id}/calls` | agent | `{ mode: call ou sms, outcome? }` | `201 { interaction, masked_number }` | — | `k_fCall` |
| POST | `/agent/v1/people/{type}/{id}/actions/{act}` 🔁 | agent | `act` : `reset`, `unblock`, `verifyId`, `contact`, `refund`, `gesture`, `payment`, `cancel`, `reassign`, `dispute`, `lost`, `damaged`, `absent`, `late`, `behavior`, `docRenew`, `inspect`, `escalate` ; corps : champs de l'outil + `reason` | `{ result }` ou `202 { approval_id, status: pending }` au-delà du plafond de l'agent (démo : 10 000 FCFA, 100 Zen) | 422 `AGENT_CAP_EXCEEDED`, 400 `REASON_REQUIRED`, 404 hors agence | `k_tDo`, `k_tNext` |
| POST | `/agent/v1/clients/{id}/pin-reset` 🔁 | agent:lead,multi,support | `{ id_checked: true, id_doc }` + `X-Step-Up` | `{ ok: true }` (code provisoire par SMS au client, jamais à l'agent) | 403 pièce non vérifiée | `k_deskReset` |
| POST | `/agent/v1/orders` 🔁 | agent:lead,multi,cash | `{ client_id, quote_id, payment: cash ou ligdicash, cash_received? }` | `201 { mission, receipt }` (espèces : séquestre crédité depuis la caisse du poste) | 410 `QUOTE_EXPIRED`, 403 `SHIFT_REQUIRED` | `k_deskOrder` |
| POST | `/agent/v1/quotes` | agent | mêmes champs que `/v1/quotes` + `client_id` | `201 { quote }` | 422 `ZONE_NOT_SERVED` | `k_deskOrder` |
| GET | `/agent/v1/me/audit` | agent | pagination | `{ items }` (ses propres actions seulement) | — | — |
| GET | `/agent/v1/approvals` | agent | `?status=` | `{ items:[{ id, kind, summary, status, why, decided_by }] }` (ses demandes) | — | — |

## 12. GOZEN Agent : Zen, caisse et portefeuille

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| POST | `/agent/v1/zen/sales` 🔁 | agent:lead,cash,multi | `{ pilot_id, pack_id, method: cash, orange, moov ou wave, cash_received? }` + `X-Step-Up` | `201 { sale, receipt, zen_credited }` (vente au guichet ; Zen crédités tout de suite pour les espèces, au webhook pour le mobile money) | 404 pilote hors agence, 403 `SHIFT_REQUIRED`, 422 rendu de monnaie impossible | `k_sell`, `k_pack`, `g_zSell` |
| GET | `/agent/v1/zen/requests` | agent:lead,cash,multi | `?status=pending` | `{ items:[{ id, reference, pilot, pack, expires_at }] }` | — | — |
| POST | `/agent/v1/zen/requests/{id}/collect` 🔁 | agent:lead,cash,multi | `{ cash_received }` + `X-Step-Up` | `{ request, sale, receipt }` | 409 déjà encaissée ou expirée | `k_cashReq` |
| GET | `/agent/v1/cash/today` | agent:lead,cash,multi | — | `{ shift, float, cash_in, cash_out, expected, ops:[...] }` (poste et agence du jeton) | 403 `SHIFT_REQUIRED` | — |
| POST | `/agent/v1/cash/closings` 🔁 | agent:lead,cash,multi | `{ counted, gap_note?, deposit_ref? }` + `X-Step-Up` | `201 { closing:{ expected, counted, gap, status: ok ou review } }` (écart supérieur à 1 000 FCFA : revue du chef d'agence et de l'admin) | 422 `CASH_MISMATCH` sans motif, 409 caisse déjà close | `k_cashClose` |
| GET | `/agent/v1/receipts/{kind}/{id}` | agent | `kind` : `sale`, `cash`, `order`, `visit` | PDF ou `{ lines }` | 404 | `k_receipt` |
| POST | `/agent/v1/receipts/verify` | agent | `{ code }` (code ou QR imprimé sur un reçu) | `{ valid, receipt?:{ kind, amount, agency, ts } }` (reçu signé par le serveur : un faux reçu est refusé et signalé) | 404 code inconnu, 429 | `k_qrCheck` |
| GET | `/agent/v1/me/wallet` | agent | — | `{ balance, moves:[{ kind, label, amount, fee, ts }] }` | — | — |
| POST | `/agent/v1/me/wallet/withdrawals` 🔁 | agent | `{ amount, method }` + `X-Step-Up` | `201 { withdrawal:{ amount, fee, net, status } }` | 422 `AMOUNT_BELOW_MIN`, 422 `BALANCE_INSUFFICIENT` | `k_awWithdraw` (désactivé : le salaire est versé sur le compte personnel) |

## 13. GOZEN Agent : dossiers pilotes et rendez-vous

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/agent/v1/pilots` | agent:lead,onboard | `?status=pending, active ou suspended` | `{ items }` (agence du jeton) | — | `k_f` |
| POST | `/agent/v1/pilots` | agent:lead,onboard | `{ name, phone, zone, vehicle }` | `201 { pilot:{ id, status: pending } }` (SMS d'invitation au pilote) | 409 numéro déjà inscrit | `k_obStart` |
| POST | `/agent/v1/pilots/{id}/documents/{type}/scan` | agent:lead,onboard | multipart `{ file }` | `201 { doc:{ status: pending } }` | 400 format | `k_obScan` |
| POST | `/agent/v1/pilots/{id}/documents/{type}/review` | agent:lead,onboard | `{ decision: valid ou refused, reason?, expires_at? }` | `{ doc }` | 400 motif obligatoire si refus | `k_doc` |
| GET | `/agent/v1/fleet` | agent | `?status=&vehicle=` | `{ pilots:[{ id, pos, status, mission }] }` (pilotes de l'agence du jeton seulement ; le direct passe par le WebSocket) | 403 pilote hors agence | `k_mxSel` |
| POST | `/agent/v1/pilots/{id}/messages` | agent | `{ text }` (500 caractères au plus) | `201 { message }` (notification au pilote) | 404 pilote hors agence | `k_mxMsg` |
| POST | `/agent/v1/pilots/{id}/corrections` | agent:lead,onboard | `{ docs:[...], message }` | `{ pilot }` (SMS au pilote) | — | `k_correction` |
| POST | `/agent/v1/pilots/{id}/reject` | agent:lead,onboard | `{ reason }` | `{ pilot:{ status: rejected } }` | 400 `REASON_REQUIRED` | `k_rejectAll` |
| POST | `/agent/v1/pilots/{id}/activate` 🔁 | agent:lead,onboard | `{ checks:{ identity, documents, training, vehicle }, reason }` + `X-Step-Up` | `{ pilot:{ status: active } }` (seulement après rendez-vous honoré en agence) | 422 `DOCS_INCOMPLETE`, 409 `INVALID_STATE` | `k_activate` |
| GET | `/agent/v1/appointments` | agent | `?day=` | `{ items:[{ id, pilot, kind, start, status }] }` | — | — |
| POST | `/agent/v1/appointments` | agent:lead,onboard | `{ pilot_id, kind: activation, inspection ou correction, start }` | `201 { appointment }` | 409 créneau pris | `k_appt` |
| POST | `/agent/v1/appointments/{id}/done` | agent:lead,onboard | `{ note? }` | `{ appointment }` | 404 hors agence | `k_apptDone` |
| POST | `/agent/v1/appointments/{id}/no-show` | agent:lead,onboard | — | `{ appointment }` (le pilote peut reprendre un créneau) | — | `k_apptNo` |

## 14. GOZEN Agent : opérations, motos, colis, réclamations et litiges

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/agent/v1/missions` | agent:lead,ops,multi | `?status=&zone=` | `{ items }` (missions de la zone de l'agence) | — | `k_msel` |
| POST | `/agent/v1/missions/{id}/assign` | agent:lead,ops,multi | `{ pilot_id, reason }` | `{ mission }` (même règle que l'acceptation : Zen réservés, verrou) | 409 `ALREADY_TAKEN`, 422 `ZEN_INSUFFICIENT`, 404 hors agence | `k_assign` |
| GET | `/agent/v1/motos` | agent:lead,ops,multi | — | `{ items:[{ id, model, plate, status, pilot, next_due }] }` | — | — |
| PATCH | `/agent/v1/motos/{id}` | agent:lead,ops,multi | `{ status: available, rented, repair ou retired, note? }` | `{ moto }` | 404 hors agence | `k_moto` |
| POST | `/agent/v1/rentals/{id}/approve` 🔁 | agent:lead,ops,multi | `{ deposit_received, method }` | `{ rental:{ status: active } }` (caution encaissée et journalisée) | 409 moto indisponible | `k_rentOk` |
| POST | `/agent/v1/parcels` | agent:lead,ops,multi | `{ client_id, name, to_zone, recipient:{name,phone}, size }` | `201 { parcel }` (dépôt de colis en agence) | 400 `VALIDATION_ERROR` | `k_parcel` |
| POST | `/agent/v1/parcels/{id}/dispatch` | agent:lead,ops,multi | — | `{ parcel, mission }` (crée la mission de livraison) | 409 déjà envoyé | `k_parcelSend` |
| GET | `/agent/v1/tickets` | agent | `?status=` | `{ items }` (tickets de l'agence) | — | `k_tkf` |
| PATCH | `/agent/v1/tickets/{id}` | agent | `{ status: open, pending ou closed, reply? }` | `{ ticket }` | 404 hors agence | `k_ticket` |
| GET | `/agent/v1/disputes` | agent:lead,support | `?status=` | `{ items }` | — | `k_dst` |
| POST | `/agent/v1/disputes/{id}/messages` | agent:lead,support | `{ to: client ou pilot, text }` | `201 { message }` | 404 hors agence | `k_dMsg` |
| POST | `/agent/v1/disputes/{id}/review` | agent:lead,support | `{ findings, evidence_ids }` | `{ dispute:{ status: reviewed } }` | 404 | `k_dReview` |
| POST | `/agent/v1/disputes/{id}/escalate` | agent:lead,support | `{ note, proposal?:{ type, amount, fault } }` | `{ dispute:{ status: escalated } }` (seul l'admin décide de l'argent) | 400 note vide | `k_escalate` |
| POST | `/v1/missions/{id}/disputes` | owner | `{ kind, text, photos? }` | `201 { dispute }` | 409 déjà ouvert, 409 délai de 72 h dépassé | `c_ticket` |

## 15. GOZEN Admin : missions, flotte et utilisateurs

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/admin/v1/dashboard` | admin | `?period=` | `{ kpis, escrow_held, alerts, approvals_pending }` | — | `k_page` |
| GET | `/admin/v1/fleet` | admin:ops | `?agency=` | `{ pilots:[{ id, pos, status, mission }] }` (instantané ; le direct passe par le WebSocket) | — | `k_fleetSel` |
| GET | `/admin/v1/missions` | admin:ops | filtres + pagination | `{ items }` | — | `k_f` |
| GET | `/admin/v1/missions/{id}` | admin:ops | — | `{ mission, log, payments, escrow, positions_summary }` | 404 | `k_open` |
| POST | `/admin/v1/missions/{id}/cancel` 🔁 | admin:ops | `{ reason, fault: none, client ou pilot }` + `X-Step-Up` | `{ mission, refund, penalty? }` | 409 `INVALID_STATE` | `k_cancelM` |
| POST | `/admin/v1/missions/{id}/reassign` | admin:ops | `{ pilot_id, reason }` | `{ mission }` (Zen rendus à l'ancien pilote, réservés au nouveau) | 422 `ZEN_INSUFFICIENT` | `k_reassign` |
| GET | `/admin/v1/users` | admin:support | `?type=client ou pilot&q=` | `{ items }` | — | `k_utab` |
| POST | `/admin/v1/users/{type}/{id}/suspend` | admin:support | `{ suspend: true ou false, reason, until? }` | `{ user }` (sessions révoquées) | 400 `REASON_REQUIRED` | `k_suspend` |
| GET | `/admin/v1/people/{type}/{id}` | admin | — | fiche complète | 404 | `k_fOpen` |
| GET | `/admin/v1/approvals` | admin | `?status=pending` | `{ items:[{ id, kind, by, agency, summary, amount, ts }] }` | — | — |
| POST | `/admin/v1/approvals/{id}/decision` 🔁 | admin | `{ approve: true ou false, why? }` + `X-Step-Up` | `{ approval, result? }` (exécute l'action d'origine ; motif obligatoire si refus) | 409 déjà traitée, 403 demandeur égal au signataire | `k_apDo`, `k_trSign` |

## 16. GOZEN Admin : agences, postes, agents et sécurité

**Hiérarchie du personnel : contrôle côté serveur** (le garde de la maquette `js/gz-guard.js` ne fait que l'imiter ; seul le serveur fait foi).

- **Deux bases séparées.** Un directeur ou un chef d'équipe gère son personnel par `/agent/v1/...` (jeton `aud=agent`) ; l'administration par `/admin/v1/...` (jeton `aud=admin`). Il n'existe plus de route `/v1/staff`, `/v1/me/access`, `/v1/access-requests` ni `/v1/rights` partagée entre les deux publics.
- **`agent:grade`** : agent dont le type est directeur ou chef d'équipe. Le serveur vérifie ensuite la hiérarchie pour **chaque** cible : un directeur gère les chefs et les membres de **son** agence (jamais un autre directeur) ; un chef gère seulement les membres de **son** équipe ; un membre ne gère personne. Le type, l'agence et l'équipe sont relus en base à chaque requête, jamais pris dans le corps ni dans le jeton seul.
- **Hors périmètre = `404 NOT_FOUND`** (jamais `403`, pour ne pas révéler qu'une personne existe) : personne d'une autre agence, d'une autre équipe, supérieur ou égal. Le `403 GRANT_FORBIDDEN` est réservé aux cas où la cible est visible mais le geste interdit (donner un droit qu'on n'a pas, se modifier soi-même, créer un type égal ou supérieur).
- **Mode agence de l'Admin** (`act-as`) : le jeton court est limité à l'agence choisie ; toute cible hors de cette agence répond `404`, même pour un super-admin.
- **Journal des refus.** Chaque refus (403 ou 404 de périmètre) écrit une ligne `audit_logs` non modifiable : qui, quoi, cible, agence, raison, IP, appareil. Au-delà de 3 refus en 5 minutes pour un même compte : alerte de sécurité et revue du compte.
- **Révocation des jetons.** Suspension, suppression, changement de type, d'agence ou d'équipe, réinitialisation d'accès et changement de mot de passe révoquent tout de suite les jetons d'accès et la famille de jetons de rafraîchissement de la personne concernée.
- **`X-Step-Up`** obligatoire sur toute création, suppression, suspension, réinitialisation d'accès, décision sur une demande et changement de droits (`401 STEP_UP_REQUIRED` sinon). **`Idempotency-Key`** (🔁) obligatoire sur les créations.
- **Séparation des tâches** pour les remboursements : le support propose, le chef ou le directeur valide (jamais celui qui a proposé), le guichet verse (jamais le proposeur ni le valideur).


| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/admin/v1/agencies` | admin | — | `{ items:[{ id, name, zone, manager, posts, sales, activations }] }` | — | `k_agTab` |
| POST | `/admin/v1/agencies` | admin:staff | `{ name, zone, address, hours, h24, director: { name, phone } ou { staff_id } }` | `201 { agency, director, temp_password? }` (provisoire du nouveau directeur, affiché une fois) | 409 nom déjà pris | `k_newAgency`, `gzs_agSave` |
| PATCH | `/admin/v1/agencies/{id}` | admin:staff | `{ name?, zone?, address?, hours?, h24?, closed?, reason }` | `{ agency }` (fermeture : connexions de ses agents refusées) | 409 nom déjà pris | `gzs_agSave`, `gzs_agClose` |
| POST | `/admin/v1/agencies/{id}/act-as` | admin:ops | — | `{ act_token, expires_in }` (jeton court, menu du directeur, chaque action signée au nom de l'Admin) | 403 niveau insuffisant | `gzs_act` |
| DELETE | `/admin/v1/agencies/{id}/act-as` | admin:ops | — | 204 (jeton révoqué) | — | `gzs_leave` |
| POST | `/agent/v1/staff` 🔁 | agent:grade | en-tête `X-Step-Up` ; `{ type, name, phone, slot, post_label, chef_id? }` (agence imposée par le jeton, jamais lue dans le corps) | `201 { staff, temp_password, must_change: true }` (provisoire renvoyé une seule fois, jamais stocké en clair) | 403 `GRANT_FORBIDDEN` (type égal ou supérieur), 404 chef hors périmètre, 409 poste déjà pris | `gzs_create` |
| PATCH | `/agent/v1/staff/{id}` | agent:grade | en-tête `X-Step-Up` ; `{ active?, slot?, post_label?, type?, chef_id?, reason }` | `{ staff }` (suspension : jetons révoqués tout de suite) | 404 hors périmètre, 403 `GRANT_FORBIDDEN`, 400 `REASON_REQUIRED` | `gzs_toggle`, `gzs_slot`, `gzs_post`, `gzs_team` |
| POST | `/agent/v1/staff/{id}/access-reset` 🔁 | agent:grade | en-tête `X-Step-Up` ; `{ reason }` | `{ temp_password, must_change: true }` (affiché une fois, anciens jetons révoqués) | 404 hors périmètre | `gzs_reset` |
| DELETE | `/agent/v1/staff/{id}` | agent:grade | en-tête `X-Step-Up` ; `{ reason }` | 204 (compte fermé, jetons révoqués, historique gardé au journal) | 404 hors périmètre | `gzs_remove` |
| PUT | `/agent/v1/staff/{id}/tasks/{page}` | agent:grade | `{ on, reason }` | `{ tasks:{ add, del } }` | 403 `GRANT_FORBIDDEN` (tâche non possédée), 404 hors périmètre | `gzs_task`, `gzs_taskAdd` |
| POST | `/agent/v1/me/access` | agent | en-tête `X-Step-Up` ; `{ current_password, new_login?, new_password? }` | `{ login, self_change_used: true }` (un seul changement personnel ; obligatoire à la première connexion ; autres jetons révoqués) | 409 `SELF_CHANGE_USED`, 400 mot de passe trop faible | `gzs_pwSet`, `gzs_self` |
| POST | `/agent/v1/me/access-requests` 🔁 | agent | `{ reason }` | `201 { request, to }` (adressée au supérieur direct) | 409 demande déjà en attente | `gzs_req` |
| POST | `/agent/v1/access-requests/{id}/decision` | agent:grade | en-tête `X-Step-Up` ; `{ approve, explanation? }` | `{ request, temp_password? }` (accord : accès réinitialisé, provisoire affiché une fois) | 400 explication requise pour un refus, 404 demande d'une personne hors périmètre | `gzs_reqOk`, `gzs_reqNo` |
| PUT | `/agent/v1/rights/{type}/{id}/{perm}` | agent:grade | en-tête `X-Step-Up` ; `{ on, reason }` (type : agent) | `{ right, audit_id }` (appliqué tout de suite, jetons de la personne rafraîchis) | 403 `GRANT_FORBIDDEN` (droit non possédé, soi-même), 404 hors périmètre | `rl_tog` |
| POST | `/admin/v1/staff/{id}/access-reset` 🔁 | admin:staff | en-tête `X-Step-Up` ; `{ reason }` | `{ temp_password, must_change: true }` (affiché une fois, déverrouille le compte, anciens jetons révoqués) | 404 | `gzs_reset` |
| DELETE | `/admin/v1/staff/{id}` | admin:staff | en-tête `X-Step-Up` ; `{ reason }` | 204 (compte fermé, jetons révoqués, historique gardé au journal) | 404 | `gzs_remove` |
| PUT | `/admin/v1/staff/{id}/tasks/{page}` | admin:staff | `{ on, reason }` | `{ tasks:{ add, del } }` | 404 | `gzs_task`, `gzs_taskAdd` |
| POST | `/admin/v1/access-requests/{id}/decision` | admin:staff | en-tête `X-Step-Up` ; `{ approve, explanation? }` | `{ request, temp_password? }` | 400 explication requise pour un refus | `gzs_reqOk`, `gzs_reqNo` |
| PUT | `/admin/v1/rights/{type}/{id}/{perm}` | admin:security | en-tête `X-Step-Up` ; `{ on, reason }` (type : agent, admin, pilote, client) | `{ right, audit_id }` (appliqué tout de suite, jetons concernés rafraîchis) | 403 `GRANT_FORBIDDEN` (droit non possédé, soi-même) | `rl_tog` |
| GET | `/admin/v1/posts` | admin:staff | `?agency=` | `{ items }` | — | `k_postOpen` |
| POST | `/admin/v1/posts` | admin:staff | `{ agency_id, name, function, cash_drawer: true ou false }` | `201 { post }` | 409 nom déjà pris dans l'agence | `k_postSave` |
| PATCH | `/admin/v1/posts/{id}` | admin:staff | `{ name?, function?, active? }` | `{ post }` | 409 poste ouvert | `k_postSave`, `k_postToggle` |
| PUT | `/admin/v1/posts/{id}/agent` | admin:staff | `{ agent_id }` | `{ post }` | 404 agent d'une autre agence | `k_postAssign` |
| GET | `/admin/v1/staff` | admin:staff | — | `{ items:[{ id, name, email, agency, profile, active, last_login }] }` | — | — |
| POST | `/admin/v1/staff` 🔁 | admin:staff | en-tête `X-Step-Up` ; `{ type, name, phone, email?, slot, post_label, agency_id, chef_id?, profile? }` | `201 { staff, temp_password, must_change: true }` (provisoire renvoyé une seule fois, jamais stocké en clair) | 404 agence ou chef inconnu, 409 adresse ou poste déjà pris | `gzs_create` |
| PATCH | `/admin/v1/staff/{id}` | admin:staff | en-tête `X-Step-Up` ; `{ agency_id?, profile?, active?, slot?, post_label?, type?, chef_id?, reason }` | `{ staff }` (désactivation ou changement de poste : jetons révoqués tout de suite) | 400 `REASON_REQUIRED` | `k_staffAgency`, `k_staffProfile`, `k_staffToggle`, `gzs_toggle`, `gzs_slot`, `gzs_post`, `gzs_team`, `gzs_unlock` |
| POST | `/admin/v1/shield/simulations` | admin:security | `{ population }` | `{ run }` (population synthétique, règles du bouclier, aucune donnée réelle) | 403 niveau insuffisant | `sh_sim` |
| POST | `/admin/v1/shield/integrity-check` | admin:security | — | `{ files, bad[] }` (empreintes SHA-256 comparées au registre signé) | 409 `TAMPERED` (version isolée) | `sh_check` |
| POST | `/admin/v1/shield/drills` | admin:security | `{ kind }` (environnement de test uniquement) | `{ incident }` | 403 hors environnement de test | `sh_live` |
| POST | `/admin/v1/reviews/{account}/decision` | admin:security | `{ decision: reinstate\|revoke, reason }` | `{ review }` (réactivation ou révocation, journalisé) | 409 révision close | `sh_decide` |
| POST | `/admin/v1/loadtests` | admin:tech | `{ size: s\|m\|l }` | `{ run, checks[] }` (test de charge sur un environnement isolé, jamais la production) | 409 test déjà en cours | `ld_run` |
| GET | `/admin/v1/fleet/cells` | admin:ops | `?z=&bbox=` | `{ cells:[{ lat, lng, total, busy }], cell_m }` (agrégats par cellule calculés côté serveur, grille ou H3 selon le zoom ; jamais un point par pilote au-delà de quelques centaines) | 400 bbox trop large | `k_net` |
| POST | `/admin/v1/staff/{id}/operations` | admin:security | `{ op: unlock, password, tfa, agency, profile ou toggle, value?, reason }` | `{ staff, message }` | 400 choix invalide | `k_agOp` |
| GET | `/admin/v1/staff/{id}/performance` | admin:staff | `?days=7` | `{ actions, refunds, asked, refused, denied }` | — | — |
| GET | `/admin/v1/sessions` | admin:security | — | `{ items:[{ id, who, app, device, ip, city, since }] }` | — | — |
| DELETE | `/admin/v1/sessions/{id}` | admin:security | `{ reason }` | 204 | 404 | `k_revoke` |
| GET | `/admin/v1/security/alerts` | admin:security | — | `{ items:[{ level, text, ts }] }` (tentatives refusées, connexions anormales) | — | — |
| GET | `/admin/v1/devices` | admin:security | `?status=pending` | `{ items }` (appareils d'agents en attente) | — | — |
| POST | `/admin/v1/devices/{id}/decision` | admin:security | `{ approve, reason? }` | `{ device }` | 409 déjà traité | — |
| GET | `/admin/v1/roles` | admin:security | — | `{ profiles:{ lead:[pages], cash:[...] }, admin_permissions }` (droits lus par les deux apps au démarrage) | — | — |
| PUT | `/admin/v1/roles/{profile}` 🔐 | admin:* | `{ pages:[...], caps:{ refund, gesture } }` | `{ profile }` | 400 page admin dans un profil agent (interdit) | — |

## 17. GOZEN Admin : finances, retraits et pénalités

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/admin/v1/finance/summary` | admin:finance | `?period=` | `{ paid_in, escrow_held, released, refunded, commission, fees_in, fees_out, zen_sales, penalties_left }` | — | — |
| GET | `/admin/v1/finance/transactions` | admin:finance | filtres + pagination | `{ items:[{ id, type, amount, fee, ref, method, status, ts }] }` | — | `k_f`, `k_admTx` |
| GET | `/admin/v1/finance/transactions/export` | admin:finance | `?from&to&format=csv` | CSV (export journalisé) | 400 période de 92 jours au plus | `k_exportFinance` |
| GET | `/admin/v1/reports/export` | admin | `?agency=&period=&format=csv` | CSV | — | `k_exportReport` |
| GET | `/admin/v1/payouts` | admin:finance | `?status=pending` | `{ items }` | — | — |
| POST | `/admin/v1/payouts/{id}/approve` 🔁 🔐 | admin:finance | `{ approve: true ou false, reason? }` + `X-Step-Up` | `{ payout:{ status: sent ou rejected } }` (versement LigdiCash ; 🔐 au-delà du seuil) | 409 déjà traité, 422 compte bloqué 24 h | `k_payout`, `k_admPo` |
| POST | `/admin/v1/disputes/{id}/decision` 🔁 🔐 | admin:finance,support | `{ type: refund_full, refund_part, gesture ou reject, amount?, fault: none ou pilot, months: 1, 3 ou 6, channel, reason }` + `X-Step-Up` | `{ dispute, refund?, penalty? }` (faute du pilote : pénalité étalée, retenue de 30 %) | 400 `REASON_REQUIRED`, 422 montant supérieur au prix payé | `k_dDecide` |
| POST | `/admin/v1/disputes/{id}/reopen` | admin:support | `{ reason }` | `{ dispute }` | 409 décision déjà versée | `k_dReopen` |
| GET | `/admin/v1/disputes` | admin:support | `?status=` | `{ items }` | — | `k_dst` |
| GET | `/admin/v1/pilots/{id}/debts` | admin:finance | — | `{ items, total_left }` | — | — |
| POST | `/admin/v1/pilots/{id}/penalties` 🔁 | admin:finance | `{ amount, ref, months: 1, 3 ou 6, reason }` | `201 { penalty:{ amount, fee, monthly, due_at } }` (frais de versement ajoutés) | 400 `REASON_REQUIRED` | — |
| GET | `/admin/v1/reconciliation/{date}` | admin:finance | — | `{ ligdicash:{ payin, payout, fees }, ledger:{...}, gaps:[...] , status }` | 404 jour non calculé | — |

## 18. GOZEN Admin : trésorerie et paie

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/admin/v1/treasury` | admin:treasury | — | `{ accounts:{ escrow, revenue, agency_cash, wallets }, today_out, daily_cap, dual_threshold, banks }` (4 comptes séparés) | — | — |
| GET | `/admin/v1/treasury/journal` | admin:treasury | pagination | `{ items:[{ ts, label, debit, credit, amount, by }] }` (partie double) | — | — |
| POST | `/admin/v1/treasury/payroll` 🔁 🔐 | admin:treasury | `{ month: "2026-12", staff_ids?: [...] }` + `X-Step-Up` | `{ paid:[{ staff_id, amount }], total }` ou `202 { approval_id }` au-delà du seuil | 409 déjà payé ce mois, 422 `BALANCE_INSUFFICIENT` | `k_trPay`, `k_trPayAll` |
| POST | `/admin/v1/treasury/transfers` 🔁 🔐 | admin:treasury | `{ amount, bank_account_id, reason }` + `X-Step-Up` | `201 { transfer:{ id, status: done ou pending2 } }` (seconde signature au-delà de 500 000 FCFA, démo) | 422 `AMOUNT_BELOW_MIN` (10 000), 422 `BALANCE_INSUFFICIENT` (le séquestre ne sort jamais), 422 `DAILY_CAP_REACHED` (5 000 000 par jour, démo), 422 `ACCOUNT_NOT_WHITELISTED`, 400 `REASON_REQUIRED` | `k_trWithdraw` |
| POST | `/admin/v1/treasury/transfers/{id}/sign` 🔁 | admin:treasury | `X-Step-Up` | `{ transfer:{ status: done, signed_by:[a, b] } }` | 403 même personne que le premier signataire, 409 déjà signé | `k_trSign` |
| GET | `/admin/v1/treasury/bank-accounts` | admin:treasury | — | `{ items:[{ id, name, bank, masked, whitelisted_at }] }` | — | — |
| POST | `/admin/v1/treasury/bank-accounts` 🔐 | admin:* | `{ name, bank, iban, reason }` | `202 { approval_id }` (utilisable 48 h après la seconde signature) | 409 déjà présent | — |
| PUT | `/admin/v1/treasury/limits` 🔐 | admin:* | `{ daily_cap, dual_threshold, agent_caps:{ refund, gesture } }` | `202 { approval_id }` | 400 valeurs incohérentes | — |

## 19. GOZEN Admin : tarifs, promotions, zones, notifications et décor

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/admin/v1/pricing` | admin:pricing | — | `{ tariffs:{ service:{ base, per_km } }, urgent_fee, commission_bps, fee_in_bps, fee_out_bps, zen:{ base, per_km, urgent }, packs, version }` | — | `k_prReset` |
| PUT | `/admin/v1/pricing` 🔐 | admin:pricing | `{ tariffs, urgent_fee, commission_bps, zen, packs, reason, effective_at? }` | `{ pricing:{ version } }` ou `202 { approval_id }` (nouveau barème pour les devis à venir ; un devis déjà émis garde son prix) | 400 `REASON_REQUIRED`, 422 valeur hors bornes | `k_savePricing` |
| GET | `/admin/v1/promos` | admin:pricing | — | `{ items:[{ code, pct_bps, max, active, uses }] }` | — | — |
| PATCH | `/admin/v1/promos/{code}` | admin:pricing | `{ active }` | `{ promo }` | 404 | `k_promo` |
| PATCH | `/admin/v1/zones/{id}` | admin:ops | `{ served, reason }` | `{ zone }` (les devis vers une zone fermée sont refusés) | — | `k_zone` |
| PUT | `/admin/v1/pricing/night` 🔐 | admin:pricing | `{ on?, from_hour?, to_hour?, pct_bps?, risk_pct_bps?, risky_zones?, demo_mode? }` | `{ night:{ version } }` (majoration du soir appliquée aux devis à venir ; un devis déjà émis garde son prix) | 422 valeur hors bornes | `k_nightOn`, `k_nightForce`, `k_nightRisk`, `k_nightSave` |
| PUT | `/admin/v1/leaderboard/prizes` 🔐 | admin:ops | `{ top: 3\|5\|10, prizes: string[] }` | `{ leaderboard:{ month, top, prizes } }` (cadeaux visibles par les clients et les pilotes) | 422 valeur hors bornes | `k_boardTop`, `k_boardSave` |
| GET | `/admin/v1/finance/pnl?period=day\|week\|month\|year` 🔐 | admin:finance | — | `{ period, revenue:{ commission, express, ads }, costs:{ promos, goals, referrals, prizes, ligdicash_fees, refunds, salaries, tech }, net, previous_net, zen_cash_in }` (gains et pertes de GOZEN, comptabilité d’engagement) | 422 période inconnue | `k_finPer`, `k_finOff` |
| GET | `/admin/v1/finance/ledger?period=day\|week\|month\|year&offset=n` 🔐 | admin:finance | — | `{ period, from, to, rows:[{ date, rides, volume, earned, spent, net }], total }` (livre de comptes, export CSV) | 422 période inconnue | `k_finCsv` |
| PUT | `/admin/v1/treasury/payout-mode` 🔐 | admin:treasury | `{ mode: "provider"\|"bank" }` + `X-Step-Up` | `{ mode }` (paie versée par le fournisseur de paiement, ou depuis le compte bancaire de l’entreprise) | 403 niveau insuffisant | `k_payMode` |
| GET | `/agent/v1/team/timesheet?month=2026-12` 🔐 | agent:team | — | `{ month, staff:[{ staff_id, minutes, days, late, absent, today:{ in, out } }], validated }` (pointage de l’équipe, détail par jour) | 403 hors équipe | `k_clockSel` |
| POST | `/agent/v1/team/timesheet/validate` 🔁 🔐 | agent:team (chef, directeur) | `{ month }` | `{ validated_at, by }` (heures du mois transmises pour la paie) | 409 déjà validé | `k_clockOk` |
| GET | `/v1/ads?slot=client\|partner` | client, partner | — | `{ ad: { id, brand, text, offer, color } \| null }` (une seule annonce validée ; masquée 24 h si fermée) | — | `c_adOpen`, `p_adOpen` |
| POST | `/v1/ads/{id}/dismiss` | client, partner | — | `204` (cachée 24 h pour ce compte) | 404 | `c_adClose`, `p_adClose` |
| POST | `/admin/v1/ads/{id}/review` 🔐 | admin:ads | `{ decision: approve\|reject\|pause, reason? }` | `{ ad }` (audité) | 403, 404, 422 décision inconnue | `k_adApprove`, `k_adReject`, `k_adPause` |
| GET | `/admin/v1/automation` | admin:settings | — | `{ rules:{ enabled, dispatch:{on, after_s}, payout:{on, max}, remind:{on, after_min}, low_zen:{on, under} }, log:[{ ts, rule, text }] }` | 403 | — |
| PUT | `/admin/v1/automation` 🔐 | admin:settings | `{ rule, on? , value? }` (bornes : 30–900 s, 5 000–500 000 F, 5–1 440 min, 5–200 Zen, jour de paie 1–28, heure du résumé 0–23) | `{ rules }` (audité) | 403, 422 valeur hors limites | `k_autoTog`, `k_autoSave` |
| POST | `/admin/v1/automation/run` | admin:settings | — | `{ actions:[{ rule, text }] }` (le serveur applique les règles tout de suite ; en production : tâche planifiée toutes les 30 s, idempotente) | 403 | `k_autoRun` |
| PUT | `/admin/v1/finance/assumptions` 🔐 | admin:finance | `{ pilots, pilots_year_ago, rides_per_pilot, rides_per_client, mobile_money_share, parcel_share, promo_share, tech_monthly, agency_rent }` ou `{ reset: true }` | `{ assumptions }` (hypothèses de la simulation financière) | 422 valeur hors limites | `k_ecoSave`, `k_ecoReset` |
| POST | `/client/v1/goals/{id}/claim` | client | — | `{ promo_code? , draw_entry? }` (récompense d’un défi du mois réussi ; une seule fois par mois) | 409 `ALREADY_CLAIMED`, 422 `GOAL_NOT_REACHED` | `c_claim` |
| GET | `/admin/v1/notifications/campaigns` | admin:content | — | `{ items }` | — | — |
| POST | `/admin/v1/notifications/campaigns` | admin:content | `{ audience: clients, pilots ou agency, agency_id?, channel: push ou sms, title, body, send_at? }` | `201 { campaign }` (SMS : 🔐 au-delà de 5 000 destinataires) | 400 texte trop long | `k_admMsgSend` |
| GET | `/admin/v1/festive` | admin:content | — | `{ mode, force, level, fests:{ key:{ from, to, message } } }` | — | `k_festReset` |
| PUT | `/admin/v1/festive` | admin:content | `{ mode: auto, off ou force, force?, level: calm, normal ou festive, fests? }` | `{ festive }` (publié dans `GET /v1/config` pour les quatre apps) | 400 dates invalides | `k_festApply`, `k_festAsk` |

## 20. GOZEN Admin : audit et droits

| Méthode | Chemin | Rôle | Corps | Réponse | Erreurs | Actions |
|---|---|---|---|---|---|---|
| GET | `/admin/v1/audit` | admin:security | `?who=&agency=&action=&from=&to=` + pagination | `{ items:[{ ts, who, role, agency, action, target, reason, ip, device, hash }] }` (journal chaîné, en ajout seul) | — | `k_auF` |
| GET | `/admin/v1/audit/export` | admin:security | mêmes filtres + `format=csv` | CSV signé (l'export est lui-même audité) | 400 période trop longue | `k_auCsv` |
| GET | `/admin/v1/settings` | admin:* | — | `{ settings }` | — | — |
| PATCH | `/admin/v1/settings` 🔐 | admin:* | `{ gps_retention_days?, twofa_required?, refund_rule?, maintenance? }` | `{ settings }` ou `202 { approval_id }` | 400 | — |

## Actions locales, sans serveur

Actions de la maquette qui ne parlent jamais au serveur : navigation, onglets, filtres déjà chargés, thème, saisie d'un formulaire avant son envoi, outils du studio de présentation. Dans le vrai produit, elles restent dans l'application.

- **Studio de présentation** (maquette seulement) : `view`, `os`, `fsOpen`, `fsHome`, `launchTheme`, `resetDemo`, `storeLink`, `noop`.
- **Thème, apparence, sons** (stockés sur l'appareil) : `p_voice`, `p_say` (lecture à voix haute côté Pilote), `p_goSwitch` (première touche de l'interrupteur En ligne ; la seconde appelle la route de `p_online`), `c_voice`, `c_say` (lecture à voix haute par la synthèse vocale du téléphone), `c_mic` (dictée du lieu, reconnaissance vocale du téléphone), `c_ride`, `c_land`, `c_pick`, `c_payPick` (choix du véhicule et des lieux connus dans le brouillon de commande, avant la création de la commande), `c_psub`, `p_psub` (ouverture des Paramètres dans le profil), `c_board`, `p_board`, `c_goals`, `c_hist`, `p_hist`, `c_gzpBack`, `p_gzpBack`, `c_histTab`, `p_histTab` (ouverture du classement, des défis et de l’historique : lecture seule, données lues sur les routes de classement et d’historique), `c_theme`, `p_theme`, `k_theme`, `k_fs`, `sh_n`, `ld_size` (taille de la simulation), `rl_type`, `rl_sel` (choix d’un onglet ou d’une personne dans l’écran des droits), `c_vrStar`, `p_vrStar` (choix des étoiles avant envoi), `c_demoLogin`, `p_demoLogin` (maquette : connexion de démo en un clic), `themeSet`, `fxSet`, `k_keys`, `festHide`.
- **Navigation et feuilles** : `c_go`, `c_sheet`, `c_pOpen`, `c_pinOpen`, `c_closeSheet`, `c_toast`, `c_trk`, `c_wallet`, `p_go`, `p_sheet`, `p_closeSheet`, `p_payNow`, `k_page`, `k_navFold`, `k_space`, `k_lspace`, `k_nav`, `k_bell`, `k_close`, `k_toast`, `k_print`, `k_open`, `k_gGo`, `k_gTab`, `k_tOpen`, `k_tBack`, `k_vOpen`, `k_obNew`, `k_postOpen`, `k_receipt`, `k_qrOpen`, `k_mxFs`, `k_mxBack`, `k_mxFit`, `k_mxFsTog`, `c_mapOpen`, `c_mapClose`, `c_mapSel`, `c_micOk`, `c_micWrite`, `k_mxFollow`, `gzs_form`, `gzs_fset`, `gzs_sel`, `gzs_copy` (copie simulée des identifiants), `gzs_onceClose`, `gzs_agEdit`, `gzs_agCancel`, `k_qCallback`, `k_qChk`, `k_qClient`, `k_qClose`, `k_qCrash`, `k_qDisc`, `k_qExpiry`, `k_qFlag`, `k_qGoal`, `k_qHandover`, `k_qHot`, `k_qIdle`, `k_qInspect`, `k_qKit`, `k_qLost`, `k_qPerf`, `k_qPhoto`, `k_qPickup`, `k_qPlan`, `k_qQuiz`, `k_qRefund`, `k_qRepair`, `k_qReply`, `k_qReport`, `k_qReprint`, `k_qReview`, `k_qSet`, `k_qShift`, `k_qSuspend`, `k_qTask`, `k_qVcheck` (postes de travail d’agence, simulés), `gzs_view`, `gzs_lay`, `gzs_fold`, `gzs_zoom`, `gzs_sort`, `gzs_orgAdd`, `gzr_acct` (organigramme, vues et carte de compte, locales).
- **Onglets et filtres d'une liste déjà chargée** : `c_ntab`, `c_ofilter`, `c_suptab`, `c_faq`, `p_filter`, `p_resetFilters`, `p_earnTab`, `p_hist`, `k_f`, `k_utab`, `k_tkf`, `k_agTab`, `k_deskTab`, `k_dst`, `k_auF`, `k_msel`, `k_fleetSel`, `k_zoom`, `k_mxChip`.
- **Saisie d'un formulaire avant envoi** (le serveur reçoit le tout à la validation) : `c_set`, `c_pfset`, `g_back`, `g_issue`, `g_toClose`, `g_tool`, `g_zMethod`, `g_zNew`, `g_zPack`, `g_zPick`, `g_zStep`, `k_admMsgOpen`, `k_admNudge` (la relance part par la route des campagnes), `c_adSet`, `c_addrNew`, `c_addrEdit`, `c_clrSearch`, `c_pickEdit`, `c_swap`, `c_back`, `c_next`, `c_new`, `c_start`, `c_quickRide`, `c_fav`, `c_rate`, `c_auGo`, `c_auNext`, `c_auSet`, `c_auStart`, `c_auTerm`, `c_obGo`, `c_socialSet`, `c_socialOff`, `c_suPhoto`, `c_bizTog`, `c_perm`, `p_auGo`, `p_auSet`, `p_auStart`, `p_startOb`, `p_term`, `p_vSet`, `p_slide`, `p_cam`, `p_camShot`, `p_socialOff`, `p_pack`, `p_wdAmt`, `p_wdMethod`, `p_debtAmt`, `p_debtMethod`, `p_dMethod`, `p_rentPlan`, `p_docOpen`, `p_docPhoto`, `p_clearSig`, `p_agency`, `p_apDay`, `p_slot`, `k_pack`, `k_sel`, `k_vKind`, `k_vPrio`, `k_vPick`, `k_tNext`, `k_lView`, `k_lShow`, `k_lBack`, `k_lCancel`, `k_lFac`, `k_lCh`, `k_lShAg`, `k_lShPost`, `k_lDevNext`, `k_fill`, `k_festMode`, `k_festLvl`, `k_festForce`, `k_festPrev`, `k_festReset`, `k_festAsk`, `k_prReset`.
- **Écran de biométrie** (le téléphone fait la vérification ; seul le résultat signé part au serveur) : `bioMode`, `bioPinOpen`, `bioPinBack`, `bioCancel`.
- **Verrouillage local** (l'écran se verrouille sur l'appareil ; le serveur expire le jeton seul) : `lockApp`, `k_lock`.
- **Messages d'information et copie dans le presse-papiers** : `p_soon`, `p_pinForgot`, `c_promoCopy`, `k_mxCall` (appel téléphonique depuis l'appareil), `c_shareCopy` (le lien de suivi vient déjà de la route de partage).
- **Démonstration** (simule l'autre côté de la mission ; n'existe pas en production) : `c_botAccept`, `p_skip`, `k_qrDemo`, `p_scanQR` (en production la caméra lit le QR du client ; le code lu part avec la preuve de livraison).
