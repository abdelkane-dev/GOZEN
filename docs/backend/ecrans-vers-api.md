# GOZEN : écrans et actions → routes de l'API

Première partie : chaque écran et les routes qu'il lit à l'ouverture. Seconde partie (générée par `node tools/build-api.mjs`) : chaque action `data-a` de `js/*.js` et la route appelée.

## 1. Écrans

### Client (téléphone)

| Écran | Lecture à l'ouverture | Écritures principales |
|---|---|---|
| `welcome`, `login`, `otp`, `signup`, `pin`, `ready` | `GET /v1/config`, `GET /v1/legal/{doc}` | `POST /v1/auth/otp`, `POST /v1/auth/otp/verify`, `POST /v1/auth/social`, `POST /v1/auth/signup`, `POST /v1/auth/webauthn/register`, `PUT /v1/me/pin` |
| Verrou | — | `POST /v1/auth/webauthn/assert`, `POST /v1/auth/pin/verify` |
| `home`, `services` | `GET /v1/me`, `GET /v1/missions?status=active`, `GET /v1/zones` | — |
| Commande (étapes 1 à 8) | `GET /v1/zones`, `GET /v1/config` | `POST /v1/quotes`, `POST /v1/promos/check`, `POST /v1/missions` 🔁 |
| `track` (suivi) | `GET /v1/missions/{id}`, WebSocket `mission:{id}` | `POST /v1/missions/{id}/cancel` 🔁, `POST /v1/missions/{id}/messages`, `POST /v1/missions/{id}/call`, `POST /v1/missions/{id}/share`, `POST /v1/missions/{id}/rating`, `POST /v1/tickets` |
| `orders` | `GET /v1/missions` | `POST /v1/missions/{id}/reorder`, `GET /v1/missions/{id}/receipt` |
| `loyalty` | `GET /v1/me/loyalty`, `GET /v1/me/referral` | `POST /v1/me/loyalty/redemptions` 🔁 |
| `profile` et ses feuilles | `GET /v1/me`, `GET /v1/me/devices`, `GET /v1/me/security-log`, `GET /v1/me/emergency-contacts`, `GET /v1/me/stats` | `PATCH /v1/me`, `PATCH /v1/me/settings`, `PUT` et `DELETE /v1/me/pin`, `DELETE /v1/me/devices/{id}`, `POST /v1/me/identity`, `PUT /v1/me/business`, `POST /v1/me/data-export`, `DELETE /v1/me` |
| `notifs` | `GET /v1/notifications` | `POST /v1/notifications/{id}/read`, `POST /v1/notifications/read-all` |
| Aide et support | `GET /v1/help/articles`, `GET /v1/tickets` | `POST /v1/tickets` |
| `wallet` (Zen client, hors modèle décidé) | `GET /v1/missions/{id}` | — |

### Pilote (téléphone)

| Écran | Lecture | Écritures |
|---|---|---|
| Connexion, OTP, inscription (`ob`) | `GET /v1/agencies`, `GET /v1/agencies/{id}/slots` | `POST /v1/auth/otp`, `POST /v1/auth/otp/verify`, `POST /v1/pilot/applications`, `POST /v1/pilot/applications/{id}/selfie`, `PUT /v1/pilot/appointment` |
| `home` | `GET /v1/pilot/wallet`, `GET /v1/pilot/earnings`, WebSocket `pilot:{id}` | `PATCH /v1/pilot/status`, `POST /v1/pilot/pause` |
| `missions` (offres) | `GET /v1/pilot/offers`, WebSocket `pilot:{id}:offers` | `POST /v1/pilot/missions/{id}/accept` 🔁, `POST` et `DELETE /v1/pilot/missions/{id}/decline` |
| `exec` (mission en cours) | `GET /v1/pilot/missions/{id}`, WebSocket `mission:{id}` | `POST /v1/pilot/missions/{id}/stage`, `POST /v1/pilot/missions/{id}/proofs`, `POST /v1/pilot/missions/{id}/complete` 🔁, `POST /v1/pilot/missions/{id}/incidents`, `POST /v1/missions/{id}/messages` |
| `wallet` (Zen) | `GET /v1/zen/packs`, `GET /v1/pilot/wallet` | `POST /v1/pilot/zen/purchases` 🔁, `POST /v1/pilot/zen/agency-requests` 🔁 |
| `earnings` | `GET /v1/pilot/earnings`, `GET /v1/pilot/payouts`, `GET /v1/pilot/debts` | `POST /v1/pilot/payouts` 🔁, `POST /v1/pilot/debts/repayments` 🔁 |
| `progress`, `ptrain` | `GET /v1/pilot/profile` | `POST /v1/pilot/rewards/{id}/redeem` 🔁, `POST /v1/pilot/training/{module}/progress` |
| `vehicles` | `GET /v1/motos/available`, `GET /v1/pilot/profile` | `POST /v1/pilot/rentals`, `POST /v1/pilot/rentals/{id}/cancel`, `POST /v1/pilot/vehicles/{id}/inspections` |
| `dossier` | `GET /v1/pilot/profile` | `POST /v1/pilot/documents/{type}` |
| `availability` | `GET /v1/pilot/profile` | `PUT /v1/pilot/availability` |
| `pinfo`, `ppay`, `psec`, `ppriv`, `phelp`, `pperf` | `GET /v1/pilot/profile`, `GET /v1/me/devices` | `PATCH /v1/pilot/profile`, `PUT /v1/pilot/payout-account`, `PUT /v1/me/pin`, `PATCH /v1/me/settings`, `POST /v1/me/emergency-contacts`, `POST /v1/pilot/reports`, `POST /v1/me/data-export` |
| `notifs` | `GET /v1/notifications` | `POST /v1/notifications/read-all` |

### GOZEN Agent (`a_*`, agence du jeton seulement)

| Page | Lecture | Écritures |
|---|---|---|
| Connexion (étapes) | — | `POST /agent/v1/auth/login`, `/2fa`, `/2fa/sms`, `/device-approvals`, `/webauthn`, `POST /agent/v1/shifts` 🔁 |
| `a_home` | `GET /agent/v1/dashboard` | — |
| `a_desk` (accueil, guichet) | `GET /agent/v1/visits`, `GET /agent/v1/search` | `POST /agent/v1/visits` et suites, `POST /agent/v1/quotes`, `POST /agent/v1/orders` 🔁, `POST /agent/v1/clients/{id}/pin-reset` 🔁 |
| `a_fiche`, `a_guide` | `GET /agent/v1/people/{type}/{id}` | `POST .../notes`, `.../calls`, `.../actions/{act}` 🔁 |
| `a_zen` | `GET /agent/v1/zen/requests`, `GET /v1/zen/packs` | `POST /agent/v1/zen/sales` 🔁, `POST /agent/v1/zen/requests/{id}/collect` 🔁 |
| `a_cash` | `GET /agent/v1/cash/today` | `POST /agent/v1/cash/closings` 🔁, `GET /agent/v1/receipts/{kind}/{id}` |
| `a_onboard`, `a_dossiers` | `GET /agent/v1/pilots`, `GET /agent/v1/appointments` | `POST /agent/v1/pilots`, documents, corrections, rejet, `POST /agent/v1/pilots/{id}/activate` 🔁, rendez-vous |
| `a_ops`, `a_motos` | `GET /agent/v1/missions`, `GET /agent/v1/motos`, WebSocket `agency:{id}` | `POST /agent/v1/missions/{id}/assign`, `PATCH /agent/v1/motos/{id}`, `POST /agent/v1/rentals/{id}/approve` 🔁, colis |
| `a_tickets`, `a_disputes` | `GET /agent/v1/tickets`, `GET /agent/v1/disputes` | `PATCH /agent/v1/tickets/{id}`, messages, revue, transmission à l'admin |
| `a_wallet` | `GET /agent/v1/me/wallet` | `POST /agent/v1/me/wallet/withdrawals` 🔁 |
| `a_audit_self` | `GET /agent/v1/me/audit`, `GET /agent/v1/approvals` | — |

### GOZEN Admin (`d_*`)

| Page | Lecture | Écritures |
|---|---|---|
| Connexion | — | `POST /admin/v1/auth/login`, `/totp`, `/webauthn` |
| `d_home`, `d_analytics` | `GET /admin/v1/dashboard` | `GET /admin/v1/reports/export` |
| `d_fleet`, `d_missions` | `GET /admin/v1/fleet`, `GET /admin/v1/missions`, WebSocket `admin:fleet` | `POST /admin/v1/missions/{id}/cancel` 🔁, `/reassign` |
| `d_users`, `d_fiche` | `GET /admin/v1/users`, `GET /admin/v1/people/{type}/{id}` | `POST /admin/v1/users/{type}/{id}/suspend` |
| `d_staff`, `d_agents`, `d_agencies` | `GET /admin/v1/staff`, `GET /admin/v1/agencies`, `GET /admin/v1/posts` | `PATCH /admin/v1/staff/{id}`, `POST /admin/v1/staff/{id}/operations`, agences, postes |
| `d_finance` | `GET /admin/v1/finance/summary`, `/transactions`, `GET /admin/v1/payouts`, `GET /admin/v1/reconciliation/{date}` | `POST /admin/v1/payouts/{id}/approve` 🔁 🔐, export |
| `d_treasury` | `GET /admin/v1/treasury`, `/journal`, `/bank-accounts` | paie 🔁 🔐, virements 🔁 🔐, signature 🔁 |
| `d_disputes`, `d_tickets`, `d_approvals` | `GET /admin/v1/disputes`, `GET /admin/v1/approvals` | `POST /admin/v1/disputes/{id}/decision` 🔁 🔐, `/reopen`, `POST /admin/v1/approvals/{id}/decision` 🔁 |
| `d_pricing` | `GET /admin/v1/pricing`, `GET /admin/v1/promos` | `PUT /admin/v1/pricing` 🔐, `PATCH /admin/v1/promos/{code}`, `PATCH /admin/v1/zones/{id}` |
| `d_notifs` | `GET /admin/v1/notifications/campaigns` | `POST /admin/v1/notifications/campaigns` |
| `d_fest` | `GET /admin/v1/festive` | `PUT /admin/v1/festive` |
| `d_security`, `d_audit` | `GET /admin/v1/sessions`, `/security/alerts`, `/devices`, `/roles`, `GET /admin/v1/audit` | `DELETE /admin/v1/sessions/{id}`, `PUT /admin/v1/roles/{profile}` 🔐, `GET /admin/v1/audit/export` |

## 2. Actions `data-a` → routes

<!-- actions:debut -->

_Bloc généré par `node tools/build-api.mjs` : 498 actions, 0 non couverte(s)._

### client-v3.js ·

| Action `data-a` | Route appelée |
|---|---|
| `c_back` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_cancel` | `POST /v1/missions/{id}/cancel` 🔁 |
| `c_closeSheet` | locale, sans serveur (navigation et feuilles) |
| `c_clrSearch` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_confirm` | `POST /v1/missions` 🔁 |
| `c_delCancel` | `POST /v1/me/deletion/cancel` |
| `c_go` | `GET /v1/me`<br>locale, sans serveur (navigation et feuilles) |
| `c_land` | locale, sans serveur (thème, apparence, sons) |
| `c_logout` | `POST /v1/auth/logout` |
| `c_mic` | locale, sans serveur (thème, apparence, sons) |
| `c_next` | `POST /v1/quotes`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_payPick` | locale, sans serveur (thème, apparence, sons) |
| `c_pick` | locale, sans serveur (thème, apparence, sons) |
| `c_pickEdit` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_promo` | `POST /v1/promos/check` |
| `c_psub` | locale, sans serveur (thème, apparence, sons) |
| `c_quickRide` | `POST /v1/quotes`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_ride` | locale, sans serveur (thème, apparence, sons) |
| `c_say` | locale, sans serveur (thème, apparence, sons) |
| `c_sheet` | locale, sans serveur (navigation et feuilles) |
| `c_sos` | `POST /v1/missions/{id}/sos` |
| `c_sosCall` | `POST /v1/missions/{id}/sos` |
| `c_sosShare` | `POST /v1/missions/{id}/sos` |
| `c_start` | `POST /v1/quotes`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_track` | `GET /v1/missions/{id}` |
| `c_voice` | locale, sans serveur (thème, apparence, sons) |
| `c_wa` | `POST /v1/missions/{id}/call` |

### client.js · Client

| Action `data-a` | Route appelée |
|---|---|
| `altLogin` | `POST /v1/auth/social` |
| `c_adDel` | `DELETE /v1/me/addresses/{id}` |
| `c_adSave` | `POST /v1/me/addresses`<br>`PATCH /v1/me/addresses/{id}` |
| `c_adSet` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_addrEdit` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_addrNew` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_altLogin` | `GET /v1/legal/{doc}` |
| `c_auGo` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_auNext` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_auSet` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_auStart` | `POST /v1/auth/otp`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_auTerm` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_auTermsOk` | `POST /v1/auth/signup` |
| `c_avatar` | `PATCH /v1/me` |
| `c_back` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_bioSetup` | `POST /v1/auth/webauthn/register` |
| `c_bizSave` | `PUT /v1/me/business` |
| `c_bizTog` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_botAccept` | locale, sans serveur (démonstration) |
| `c_call` | `POST /v1/missions/{id}/call` |
| `c_cancel` | `POST /v1/missions/{id}/cancel` 🔁 |
| `c_chat` | `POST /v1/missions/{id}/messages` |
| `c_closeSheet` | locale, sans serveur (navigation et feuilles) |
| `c_clrSearch` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_confirm` | `POST /v1/missions` 🔁 |
| `c_copyRef` | `GET /v1/me/referral` |
| `c_dataDl` | `POST /v1/me/data-export` |
| `c_delCancel` | `POST /v1/me/deletion/cancel` |
| `c_delDo` | `DELETE /v1/me` |
| `c_demoLogin` | locale, sans serveur (thème, apparence, sons) |
| `c_devAll` | `POST /v1/me/devices/sign-out-others` |
| `c_devOut` | `DELETE /v1/me/devices/{id}` |
| `c_dl` | `GET /v1/missions/{id}/receipt` |
| `c_emAdd` | `POST /v1/me/emergency-contacts` |
| `c_emDel` | `DELETE /v1/me/emergency-contacts/{id}` |
| `c_enter` | `POST /v1/auth/signup` |
| `c_faq` | `GET /v1/help/articles`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `c_fav` | `POST /v1/quotes`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_go` | `GET /v1/me`<br>locale, sans serveur (navigation et feuilles) |
| `c_idSend` | `POST /v1/me/identity` |
| `c_key` | `POST /v1/auth/otp/verify`<br>`POST /v1/auth/pin/verify` |
| `c_logout` | `POST /v1/auth/logout` |
| `c_new` | `POST /v1/quotes`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_next` | `POST /v1/quotes`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_ntab` | `GET /v1/notifications`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `c_obGo` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_ofilter` | `GET /v1/missions`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `c_pOpen` | locale, sans serveur (navigation et feuilles) |
| `c_pSave` | `PATCH /v1/me` |
| `c_perm` | `PATCH /v1/me/settings`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_pfset` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_pickEdit` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_pinOff` | `DELETE /v1/me/pin` |
| `c_pinOpen` | locale, sans serveur (navigation et feuilles) |
| `c_pinSave` | `PUT /v1/me/pin` |
| `c_pref` | `PATCH /v1/me/settings` |
| `c_promo` | `POST /v1/promos/check` |
| `c_promoCopy` | locale, sans serveur (messages d'information et copie dans le presse-papiers) |
| `c_ptog` | `PATCH /v1/me/settings` |
| `c_quickRide` | `POST /v1/quotes`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_rate` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_readOne` | `POST /v1/notifications/{id}/read` |
| `c_redeem` | `POST /v1/me/loyalty/redemptions` 🔁 |
| `c_reorder` | `POST /v1/missions/{id}/reorder` |
| `c_resend` | `POST /v1/auth/otp` |
| `c_sendOtp` | `POST /v1/auth/otp` |
| `c_sendRating` | `POST /v1/missions/{id}/rating` |
| `c_set` | `GET /v1/zones`<br>`POST /v1/quotes`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_share` | `POST /v1/missions/{id}/share` |
| `c_share2` | `GET /v1/me/referral` |
| `c_shareCopy` | locale, sans serveur (messages d'information et copie dans le presse-papiers) |
| `c_sheet` | locale, sans serveur (navigation et feuilles) |
| `c_social` | `POST /v1/auth/social` |
| `c_socialOff` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_socialOk` | `POST /v1/auth/social` |
| `c_socialSet` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_start` | `POST /v1/quotes`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_suNext` | `POST /v1/auth/signup` |
| `c_suPhoto` | `POST /v1/me/avatar`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_suptab` | `GET /v1/help/articles`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `c_swap` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_theme` | locale, sans serveur (thème, apparence, sons) |
| `c_ticket` | `POST /v1/tickets`<br>`POST /v1/missions/{id}/disputes` |
| `c_toast` | locale, sans serveur (navigation et feuilles) |
| `c_track` | `GET /v1/missions/{id}` |
| `c_trk` | locale, sans serveur (navigation et feuilles) |
| `c_unlockBio` | `POST /v1/auth/webauthn/options`<br>`POST /v1/auth/webauthn/assert` |
| `c_verifyOtp` | `POST /v1/auth/otp/verify` |
| `c_wallet` | `GET /v1/missions/{id}`<br>locale, sans serveur (navigation et feuilles) |
| `markRead` | `POST /v1/notifications/read-all` |
| `noop` | locale, sans serveur (studio de présentation) |

### control-admin.js ·

| Action `data-a` | Route appelée |
|---|---|
| `k_admMsgOpen` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_admMsgSend` | `POST /admin/v1/notifications/campaigns` |
| `k_admNudge` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_admPo` | `POST /admin/v1/payouts/{id}/approve` 🔁 🔐 |
| `k_admTx` | `GET /admin/v1/finance/transactions` |
| `k_close` | locale, sans serveur (navigation et feuilles) |
| `k_fOpen` | `GET /agent/v1/people/{type}/{id}`<br>`GET /admin/v1/people/{type}/{id}` |
| `k_open` | `GET /admin/v1/missions/{id}`<br>locale, sans serveur (navigation et feuilles) |
| `k_page` | `GET /agent/v1/dashboard`<br>`GET /admin/v1/dashboard`<br>locale, sans serveur (navigation et feuilles) |
| `k_payout` | `POST /admin/v1/payouts/{id}/approve` 🔁 🔐 |
| `k_receipt` | `GET /agent/v1/receipts/{kind}/{id}`<br>locale, sans serveur (navigation et feuilles) |
| `noop` | locale, sans serveur (studio de présentation) |

### control-guichet.js ·

| Action `data-a` | Route appelée |
|---|---|
| `g_absent` | `POST /agent/v1/visits/{id}/close` |
| `g_back` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `g_close` | `POST /agent/v1/visits/{id}/close` |
| `g_issue` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `g_kiosk` | `POST /agent/v1/visits` |
| `g_next` | `POST /agent/v1/visits/{id}/take` |
| `g_start` | `POST /agent/v1/visits/{id}/take` |
| `g_take` | `POST /agent/v1/visits/{id}/take` |
| `g_toClose` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `g_tool` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `g_zMethod` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `g_zNew` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `g_zPack` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `g_zPick` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `g_zSell` | `POST /agent/v1/zen/sales` 🔁 |
| `g_zStep` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_cashReq` | `POST /agent/v1/zen/requests/{id}/collect` 🔁 |
| `k_fs` | locale, sans serveur (thème, apparence, sons) |
| `k_open` | `GET /admin/v1/missions/{id}`<br>locale, sans serveur (navigation et feuilles) |
| `k_page` | `GET /agent/v1/dashboard`<br>`GET /admin/v1/dashboard`<br>locale, sans serveur (navigation et feuilles) |
| `k_receipt` | `GET /agent/v1/receipts/{kind}/{id}`<br>locale, sans serveur (navigation et feuilles) |
| `k_vOpen` | locale, sans serveur (navigation et feuilles) |
| `k_vReceipt` | `GET /agent/v1/visits/{id}/receipt` |
| `k_vTake` | `POST /agent/v1/visits/{id}/take` |

### control-load.js ·

| Action `data-a` | Route appelée |
|---|---|
| `ld_run` | `POST /admin/v1/loadtests` |
| `ld_size` | locale, sans serveur (thème, apparence, sons) |

### control-map.js ·

| Action `data-a` | Route appelée |
|---|---|
| `k_mxBack` | locale, sans serveur (navigation et feuilles) |
| `k_mxCall` | locale, sans serveur (messages d'information et copie dans le presse-papiers) |
| `k_mxChip` | locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `k_mxFit` | locale, sans serveur (navigation et feuilles) |
| `k_mxFollow` | locale, sans serveur (navigation et feuilles) |
| `k_mxFs` | locale, sans serveur (navigation et feuilles) |
| `k_mxMsg` | `POST /agent/v1/pilots/{id}/messages` |
| `k_mxSel` | `GET /agent/v1/fleet` |
| `k_net` | `GET /admin/v1/fleet/cells` |

### control-money.js · Admin (trésorerie) et Agent (portefeuille)

| Action `data-a` | Route appelée |
|---|---|
| `k_awWithdraw` | `POST /agent/v1/me/wallet/withdrawals` 🔁 |
| `k_trPay` | `POST /admin/v1/treasury/payroll` 🔁 🔐 |
| `k_trPayAll` | `POST /admin/v1/treasury/payroll` 🔁 🔐 |
| `k_trSign` | `POST /admin/v1/approvals/{id}/decision` 🔁<br>`POST /admin/v1/treasury/transfers/{id}/sign` 🔁 |
| `k_trWithdraw` | `POST /admin/v1/treasury/transfers` 🔁 🔐 |

### control-roles.js ·

| Action `data-a` | Route appelée |
|---|---|
| `rl_sel` | locale, sans serveur (thème, apparence, sons) |
| `rl_tog` | `PUT /agent/v1/rights/{type}/{id}/{perm}`<br>`PUT /admin/v1/rights/{type}/{id}/{perm}` |
| `rl_type` | locale, sans serveur (thème, apparence, sons) |

### control-tools.js · Agent et Admin (outils)

| Action `data-a` | Route appelée |
|---|---|
| `k_agOp` | `POST /admin/v1/staff/{id}/operations` |
| `k_apDo` | `POST /admin/v1/approvals/{id}/decision` 🔁 |
| `k_auCsv` | `GET /admin/v1/audit/export` |
| `k_auF` | `GET /admin/v1/audit`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `k_close` | locale, sans serveur (navigation et feuilles) |
| `k_fCall` | `POST /agent/v1/people/{type}/{id}/calls` |
| `k_fNote` | `POST /agent/v1/people/{type}/{id}/notes` |
| `k_fOpen` | `GET /agent/v1/people/{type}/{id}`<br>`GET /admin/v1/people/{type}/{id}` |
| `k_fSel` | `GET /agent/v1/people/{type}/{id}` |
| `k_gGo` | locale, sans serveur (navigation et feuilles) |
| `k_gTab` | locale, sans serveur (navigation et feuilles) |
| `k_perApply` | `GET /agent/v1/visits` |
| `k_perOpen` | `GET /agent/v1/visits` |
| `k_perPick` | `GET /agent/v1/visits` |
| `k_repPer` | `GET /agent/v1/visits` |
| `k_tBack` | locale, sans serveur (navigation et feuilles) |
| `k_tDo` | `POST /agent/v1/people/{type}/{id}/actions/{act}` 🔁 |
| `k_tNext` | `POST /agent/v1/people/{type}/{id}/actions/{act}` 🔁<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_tOpen` | locale, sans serveur (navigation et feuilles) |

### control.js · Agent et Admin

| Action `data-a` | Route appelée |
|---|---|
| `k_activate` | `POST /agent/v1/pilots/{id}/activate` 🔁 |
| `k_agTab` | `GET /admin/v1/agencies`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `k_appt` | `POST /agent/v1/appointments` |
| `k_apptDone` | `POST /agent/v1/appointments/{id}/done` |
| `k_apptNo` | `POST /agent/v1/appointments/{id}/no-show` |
| `k_assign` | `POST /agent/v1/missions/{id}/assign` |
| `k_bell` | locale, sans serveur (navigation et feuilles) |
| `k_cancelM` | `POST /admin/v1/missions/{id}/cancel` 🔁 |
| `k_cashClose` | `POST /agent/v1/cash/closings` 🔁 |
| `k_cashReq` | `POST /agent/v1/zen/requests/{id}/collect` 🔁 |
| `k_close` | locale, sans serveur (navigation et feuilles) |
| `k_correction` | `POST /agent/v1/pilots/{id}/corrections` |
| `k_dDecide` | `POST /admin/v1/disputes/{id}/decision` 🔁 🔐 |
| `k_dMsg` | `POST /agent/v1/disputes/{id}/messages` |
| `k_dReopen` | `POST /admin/v1/disputes/{id}/reopen` |
| `k_dReview` | `POST /agent/v1/disputes/{id}/review` |
| `k_deskOrder` | `POST /agent/v1/orders` 🔁<br>`POST /agent/v1/quotes` |
| `k_deskReset` | `POST /agent/v1/clients/{id}/pin-reset` 🔁 |
| `k_deskSel` | `GET /agent/v1/people/{type}/{id}` |
| `k_deskTab` | `GET /agent/v1/visits`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `k_doc` | `POST /agent/v1/pilots/{id}/documents/{type}/review` |
| `k_dst` | `GET /agent/v1/disputes`<br>`GET /admin/v1/disputes`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `k_escalate` | `POST /agent/v1/disputes/{id}/escalate` |
| `k_exportFinance` | `GET /admin/v1/finance/transactions/export` |
| `k_exportReport` | `GET /admin/v1/reports/export` |
| `k_f` | `GET /agent/v1/pilots`<br>`GET /admin/v1/missions`<br>`GET /admin/v1/finance/transactions`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `k_fOpen` | `GET /agent/v1/people/{type}/{id}`<br>`GET /admin/v1/people/{type}/{id}` |
| `k_fill` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_fleetSel` | `GET /admin/v1/fleet`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `k_gopen` | `GET /agent/v1/search` |
| `k_lAdmOpen` | `POST /admin/v1/auth/webauthn` |
| `k_lBack` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_lCancel` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_lCh` | `POST /agent/v1/auth/2fa`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_lDevCheck` | `GET /agent/v1/auth/device-approvals/{id}` |
| `k_lDevNext` | `GET /agent/v1/auth/device-approvals/{id}`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_lDevOk` | `POST /agent/v1/auth/device-approvals` |
| `k_lFac` | `POST /agent/v1/auth/webauthn`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_lForgot` | `POST /agent/v1/auth/password-reset` |
| `k_lKey` | `POST /agent/v1/auth/webauthn` |
| `k_lResend` | `POST /agent/v1/auth/2fa/sms` |
| `k_lShAg` | `POST /agent/v1/shifts` 🔁<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_lShPost` | `POST /agent/v1/shifts` 🔁<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_lShift` | `POST /agent/v1/shifts` 🔁 |
| `k_lShow` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_lView` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_lock` | locale, sans serveur (verrouillage local) |
| `k_login1` | `POST /agent/v1/auth/login`<br>`POST /admin/v1/auth/login` |
| `k_login2` | `POST /agent/v1/auth/2fa`<br>`POST /admin/v1/auth/totp` |
| `k_login3` | `POST /agent/v1/auth/webauthn`<br>`POST /admin/v1/auth/webauthn` |
| `k_logout` | `POST /agent/v1/auth/logout`<br>`POST /admin/v1/auth/logout` |
| `k_lspace` | locale, sans serveur (navigation et feuilles) |
| `k_moto` | `PATCH /agent/v1/motos/{id}` |
| `k_msel` | `GET /agent/v1/missions`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `k_nav` | locale, sans serveur (navigation et feuilles) |
| `k_newAgency` | `POST /admin/v1/agencies` |
| `k_obNew` | locale, sans serveur (navigation et feuilles) |
| `k_obScan` | `POST /agent/v1/pilots/{id}/documents/{type}/scan` |
| `k_obStart` | `POST /agent/v1/pilots` |
| `k_open` | `GET /admin/v1/missions/{id}`<br>locale, sans serveur (navigation et feuilles) |
| `k_pack` | `POST /agent/v1/zen/sales` 🔁<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_page` | `GET /agent/v1/dashboard`<br>`GET /admin/v1/dashboard`<br>locale, sans serveur (navigation et feuilles) |
| `k_parcel` | `POST /agent/v1/parcels` |
| `k_parcelSend` | `POST /agent/v1/parcels/{id}/dispatch` |
| `k_payout` | `POST /admin/v1/payouts/{id}/approve` 🔁 🔐 |
| `k_postAssign` | `PUT /admin/v1/posts/{id}/agent` |
| `k_postOpen` | `GET /admin/v1/posts`<br>locale, sans serveur (navigation et feuilles) |
| `k_postSave` | `POST /admin/v1/posts`<br>`PATCH /admin/v1/posts/{id}` |
| `k_postToggle` | `PATCH /admin/v1/posts/{id}` |
| `k_prReset` | `GET /admin/v1/pricing`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_print` | locale, sans serveur (navigation et feuilles) |
| `k_promo` | `PATCH /admin/v1/promos/{code}` |
| `k_qrCheck` | `POST /agent/v1/receipts/verify` |
| `k_qrDemo` | locale, sans serveur (démonstration) |
| `k_qrOpen` | locale, sans serveur (navigation et feuilles) |
| `k_reassign` | `POST /admin/v1/missions/{id}/reassign` |
| `k_receipt` | `GET /agent/v1/receipts/{kind}/{id}`<br>locale, sans serveur (navigation et feuilles) |
| `k_rejectAll` | `POST /agent/v1/pilots/{id}/reject` |
| `k_rentOk` | `POST /agent/v1/rentals/{id}/approve` 🔁 |
| `k_revoke` | `DELETE /admin/v1/sessions/{id}` |
| `k_savePricing` | `PUT /admin/v1/pricing` 🔐 |
| `k_sel` | `GET /agent/v1/people/{type}/{id}`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_sell` | `POST /agent/v1/zen/sales` 🔁 |
| `k_space` | locale, sans serveur (navigation et feuilles) |
| `k_staffAgency` | `PATCH /admin/v1/staff/{id}` |
| `k_staffProfile` | `PATCH /admin/v1/staff/{id}` |
| `k_staffToggle` | `PATCH /admin/v1/staff/{id}` |
| `k_suspend` | `POST /admin/v1/users/{type}/{id}/suspend` |
| `k_theme` | locale, sans serveur (thème, apparence, sons) |
| `k_ticket` | `PATCH /agent/v1/tickets/{id}` |
| `k_tkf` | `GET /agent/v1/tickets`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `k_toast` | locale, sans serveur (navigation et feuilles) |
| `k_unlock` | `POST /agent/v1/auth/step-up`<br>`POST /admin/v1/auth/step-up` |
| `k_utab` | `GET /admin/v1/users`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `k_vCheckIn` | `POST /agent/v1/visits` |
| `k_vClose` | `POST /agent/v1/visits/{id}/close` |
| `k_vEscalate` | `POST /agent/v1/visits/{id}/escalate` |
| `k_vFiche` | `GET /agent/v1/people/{type}/{id}` |
| `k_vKind` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_vOpen` | locale, sans serveur (navigation et feuilles) |
| `k_vPick` | `GET /agent/v1/search`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_vPrio` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_vReceipt` | `GET /agent/v1/visits/{id}/receipt` |
| `k_vTake` | `POST /agent/v1/visits/{id}/take` |
| `k_zone` | `PATCH /admin/v1/zones/{id}` |
| `k_zoom` | locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `noop` | locale, sans serveur (studio de présentation) |

### core.js · Toutes

| Action `data-a` | Route appelée |
|---|---|
| `c_trk` | locale, sans serveur (navigation et feuilles) |

### fest.js · Admin (décor de fête)

| Action `data-a` | Route appelée |
|---|---|
| `festHide` | `GET /v1/config`<br>locale, sans serveur (thème, apparence, sons) |
| `k_close` | locale, sans serveur (navigation et feuilles) |
| `k_festApply` | `PUT /admin/v1/festive` |
| `k_festAsk` | `PUT /admin/v1/festive`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_festForce` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_festLvl` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_festMode` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_festPrev` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_festReset` | `GET /admin/v1/festive`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_page` | `GET /agent/v1/dashboard`<br>`GET /admin/v1/dashboard`<br>locale, sans serveur (navigation et feuilles) |
| `noop` | locale, sans serveur (studio de présentation) |

### finish-rules.js · Toutes (réglages)

| Action `data-a` | Route appelée |
|---|---|
| `fxSet` | locale, sans serveur (thème, apparence, sons) |
| `k_close` | locale, sans serveur (navigation et feuilles) |
| `k_keys` | locale, sans serveur (thème, apparence, sons) |
| `k_theme` | locale, sans serveur (thème, apparence, sons) |
| `noop` | locale, sans serveur (studio de présentation) |
| `themeSet` | locale, sans serveur (thème, apparence, sons) |

### gozen-plus.js ·

| Action `data-a` | Route appelée |
|---|---|
| `c_adClose` | `POST /v1/ads/{id}/dismiss` |
| `c_adOpen` | `GET /v1/ads?slot=client\|partner` |
| `c_back` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_board` | locale, sans serveur (thème, apparence, sons) |
| `c_claim` | `POST /client/v1/goals/{id}/claim` |
| `c_go` | `GET /v1/me`<br>locale, sans serveur (navigation et feuilles) |
| `c_goals` | locale, sans serveur (thème, apparence, sons) |
| `c_gzpBack` | locale, sans serveur (thème, apparence, sons) |
| `c_hist` | locale, sans serveur (thème, apparence, sons) |
| `c_histTab` | locale, sans serveur (thème, apparence, sons) |
| `c_mapClose` | locale, sans serveur (navigation et feuilles) |
| `c_mapOpen` | locale, sans serveur (navigation et feuilles) |
| `c_mapSel` | locale, sans serveur (navigation et feuilles) |
| `c_mic` | locale, sans serveur (thème, apparence, sons) |
| `c_micOk` | locale, sans serveur (navigation et feuilles) |
| `c_micWrite` | locale, sans serveur (navigation et feuilles) |
| `c_pick` | locale, sans serveur (thème, apparence, sons) |
| `c_say` | locale, sans serveur (thème, apparence, sons) |
| `k_adApprove` | `POST /admin/v1/ads/{id}/review` 🔐 |
| `k_adPause` | `POST /admin/v1/ads/{id}/review` 🔐 |
| `k_adReject` | `POST /admin/v1/ads/{id}/review` 🔐 |
| `k_autoRun` | `POST /admin/v1/automation/run` |
| `k_autoSave` | `PUT /admin/v1/automation` 🔐 |
| `k_autoTog` | `PUT /admin/v1/automation` 🔐 |
| `k_boardSave` | `PUT /admin/v1/leaderboard/prizes` 🔐 |
| `k_boardTop` | `PUT /admin/v1/leaderboard/prizes` 🔐 |
| `k_ecoReset` | `PUT /admin/v1/finance/assumptions` 🔐 |
| `k_ecoSave` | `PUT /admin/v1/finance/assumptions` 🔐 |
| `k_finPer` | `GET /admin/v1/finance/pnl?period=day\|week\|month\|year` 🔐 |
| `k_mxFsTog` | locale, sans serveur (navigation et feuilles) |
| `k_navFold` | locale, sans serveur (navigation et feuilles) |
| `k_nightForce` | `PUT /admin/v1/pricing/night` 🔐 |
| `k_nightOn` | `PUT /admin/v1/pricing/night` 🔐 |
| `k_nightRisk` | `PUT /admin/v1/pricing/night` 🔐 |
| `k_nightSave` | `PUT /admin/v1/pricing/night` 🔐 |
| `k_page` | `GET /agent/v1/dashboard`<br>`GET /admin/v1/dashboard`<br>locale, sans serveur (navigation et feuilles) |
| `p_adClose` | `POST /v1/ads/{id}/dismiss` |
| `p_adOpen` | `GET /v1/ads?slot=client\|partner` |
| `p_board` | locale, sans serveur (thème, apparence, sons) |
| `p_go` | locale, sans serveur (navigation et feuilles) |
| `p_gzpBack` | locale, sans serveur (thème, apparence, sons) |
| `p_hist` | `GET /v1/pilot/wallet`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `p_histTab` | locale, sans serveur (thème, apparence, sons) |

### gz-books.js ·

| Action `data-a` | Route appelée |
|---|---|
| `k_clockOk` | `POST /agent/v1/team/timesheet/validate` 🔁 🔐 |
| `k_clockSel` | `GET /agent/v1/team/timesheet?month=2026-12` 🔐 |
| `k_finCsv` | `GET /admin/v1/finance/ledger?period=day\|week\|month\|year&offset=n` 🔐 |
| `k_finOff` | `GET /admin/v1/finance/pnl?period=day\|week\|month\|year` 🔐 |
| `k_payMode` | `PUT /admin/v1/treasury/payout-mode` 🔐 |

### gz-guard.js ·

| Action `data-a` | Route appelée |
|---|---|
| `c_readOne` | `POST /v1/notifications/{id}/read` |
| `c_sheet` | locale, sans serveur (navigation et feuilles) |
| `p_rent` | `POST /v1/pilot/rentals` |
| `p_rentCancel` | `POST /v1/pilot/rentals/{id}/cancel` |
| `p_sheet` | locale, sans serveur (navigation et feuilles) |

### gz-money.js ·

| Action `data-a` | Route appelée |
|---|---|
| `k_awWithdraw` | `POST /agent/v1/me/wallet/withdrawals` 🔁 |
| `k_finPer` | `GET /admin/v1/finance/pnl?period=day\|week\|month\|year` 🔐 |
| `k_trPay` | `POST /admin/v1/treasury/payroll` 🔁 🔐 |
| `k_trPayAll` | `POST /admin/v1/treasury/payroll` 🔁 🔐 |

### gz-onboard.js ·

| Action `data-a` | Route appelée |
|---|---|
| `bioCancel` | locale, sans serveur (écran de biométrie) |
| `bioFace` | `POST /v1/auth/webauthn/options`<br>`POST /v1/auth/webauthn/assert` |
| `bioMode` | locale, sans serveur (écran de biométrie) |
| `bioPinBack` | locale, sans serveur (écran de biométrie) |
| `bioPinOk` | `POST /v1/auth/pin/verify` |
| `bioPinOpen` | locale, sans serveur (écran de biométrie) |
| `c_auGo` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_auSet` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_auStart` | `POST /v1/auth/otp`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_auTerm` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_bioSetup` | `POST /v1/auth/webauthn/register` |
| `c_demoLogin` | locale, sans serveur (thème, apparence, sons) |
| `c_enter` | `POST /v1/auth/signup` |
| `c_say` | locale, sans serveur (thème, apparence, sons) |
| `c_sendOtp` | `POST /v1/auth/otp` |
| `c_sheet` | locale, sans serveur (navigation et feuilles) |
| `c_socialOff` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `c_suNext` | `POST /v1/auth/signup` |
| `c_toast` | locale, sans serveur (navigation et feuilles) |
| `c_unlockBio` | `POST /v1/auth/webauthn/options`<br>`POST /v1/auth/webauthn/assert` |
| `p_auSet` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_auStart` | `POST /v1/auth/otp`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_bioSetup` | `POST /v1/auth/webauthn/register` |
| `p_demoLogin` | locale, sans serveur (thème, apparence, sons) |
| `p_say` | locale, sans serveur (thème, apparence, sons) |
| `p_sendOtp` | `POST /v1/auth/otp` |
| `p_social` | `POST /v1/auth/social` |
| `p_socialOff` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_soon` | locale, sans serveur (messages d'information et copie dans le presse-papiers) |
| `p_unlockBio` | `POST /v1/auth/webauthn/options`<br>`POST /v1/auth/webauthn/assert` |

### gz-pages.js ·

| Action `data-a` | Route appelée |
|---|---|
| `k_agTab` | `GET /admin/v1/agencies`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `k_auCsv` | `GET /admin/v1/audit/export` |
| `k_auF` | `GET /admin/v1/audit`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `k_exportReport` | `GET /admin/v1/reports/export` |
| `k_newAgency` | `POST /admin/v1/agencies` |
| `k_page` | `GET /agent/v1/dashboard`<br>`GET /admin/v1/dashboard`<br>locale, sans serveur (navigation et feuilles) |
| `k_perOpen` | `GET /agent/v1/visits` |
| `k_prReset` | `GET /admin/v1/pricing`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_savePricing` | `PUT /admin/v1/pricing` 🔐 |
| `k_staffAgency` | `PATCH /admin/v1/staff/{id}` |
| `k_staffProfile` | `PATCH /admin/v1/staff/{id}` |

### gz-posts.js ·

| Action `data-a` | Route appelée |
|---|---|
| `k_clockSel` | `GET /agent/v1/team/timesheet?month=2026-12` 🔐 |
| `k_page` | `GET /agent/v1/dashboard`<br>`GET /admin/v1/dashboard`<br>locale, sans serveur (navigation et feuilles) |
| `k_qCallback` | locale, sans serveur (navigation et feuilles) |
| `k_qChk` | locale, sans serveur (navigation et feuilles) |
| `k_qClient` | locale, sans serveur (navigation et feuilles) |
| `k_qClose` | locale, sans serveur (navigation et feuilles) |
| `k_qCrash` | locale, sans serveur (navigation et feuilles) |
| `k_qDisc` | locale, sans serveur (navigation et feuilles) |
| `k_qExpiry` | locale, sans serveur (navigation et feuilles) |
| `k_qFlag` | locale, sans serveur (navigation et feuilles) |
| `k_qGoal` | locale, sans serveur (navigation et feuilles) |
| `k_qHandover` | locale, sans serveur (navigation et feuilles) |
| `k_qHot` | locale, sans serveur (navigation et feuilles) |
| `k_qIdle` | locale, sans serveur (navigation et feuilles) |
| `k_qInspect` | locale, sans serveur (navigation et feuilles) |
| `k_qKit` | locale, sans serveur (navigation et feuilles) |
| `k_qLost` | locale, sans serveur (navigation et feuilles) |
| `k_qPerf` | locale, sans serveur (navigation et feuilles) |
| `k_qPhoto` | locale, sans serveur (navigation et feuilles) |
| `k_qPickup` | locale, sans serveur (navigation et feuilles) |
| `k_qPlan` | locale, sans serveur (navigation et feuilles) |
| `k_qQuiz` | locale, sans serveur (navigation et feuilles) |
| `k_qRefund` | locale, sans serveur (navigation et feuilles) |
| `k_qRepair` | locale, sans serveur (navigation et feuilles) |
| `k_qReply` | locale, sans serveur (navigation et feuilles) |
| `k_qReport` | locale, sans serveur (navigation et feuilles) |
| `k_qReprint` | locale, sans serveur (navigation et feuilles) |
| `k_qReview` | locale, sans serveur (navigation et feuilles) |
| `k_qSet` | locale, sans serveur (navigation et feuilles) |
| `k_qShift` | locale, sans serveur (navigation et feuilles) |
| `k_qSuspend` | locale, sans serveur (navigation et feuilles) |
| `k_qTask` | locale, sans serveur (navigation et feuilles) |
| `k_qVcheck` | locale, sans serveur (navigation et feuilles) |

### gz-roles.js ·

| Action `data-a` | Route appelée |
|---|---|
| `gzr_acct` | locale, sans serveur (navigation et feuilles) |
| `gzs_leave` | `DELETE /admin/v1/agencies/{id}/act-as` |
| `k_apptDone` | `POST /agent/v1/appointments/{id}/done` |
| `k_fill` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `k_fs` | locale, sans serveur (thème, apparence, sons) |
| `k_lock` | locale, sans serveur (verrouillage local) |
| `k_logout` | `POST /agent/v1/auth/logout`<br>`POST /admin/v1/auth/logout` |
| `k_open` | `GET /admin/v1/missions/{id}`<br>locale, sans serveur (navigation et feuilles) |
| `k_page` | `GET /agent/v1/dashboard`<br>`GET /admin/v1/dashboard`<br>locale, sans serveur (navigation et feuilles) |
| `k_receipt` | `GET /agent/v1/receipts/{kind}/{id}`<br>locale, sans serveur (navigation et feuilles) |
| `k_theme` | locale, sans serveur (thème, apparence, sons) |

### gz-staffctl.js ·

| Action `data-a` | Route appelée |
|---|---|
| `gzs_act` | `POST /admin/v1/agencies/{id}/act-as` |
| `gzs_agCancel` | locale, sans serveur (navigation et feuilles) |
| `gzs_agClose` | `PATCH /admin/v1/agencies/{id}` |
| `gzs_agEdit` | locale, sans serveur (navigation et feuilles) |
| `gzs_agSave` | `POST /admin/v1/agencies`<br>`PATCH /admin/v1/agencies/{id}` |
| `gzs_copy` | locale, sans serveur (navigation et feuilles) |
| `gzs_create` | `POST /agent/v1/staff` 🔁<br>`POST /admin/v1/staff` 🔁 |
| `gzs_fold` | locale, sans serveur (navigation et feuilles) |
| `gzs_form` | locale, sans serveur (navigation et feuilles) |
| `gzs_fset` | locale, sans serveur (navigation et feuilles) |
| `gzs_lay` | locale, sans serveur (navigation et feuilles) |
| `gzs_leave` | `DELETE /admin/v1/agencies/{id}/act-as` |
| `gzs_onceClose` | locale, sans serveur (navigation et feuilles) |
| `gzs_orgAdd` | locale, sans serveur (navigation et feuilles) |
| `gzs_post` | `PATCH /agent/v1/staff/{id}`<br>`PATCH /admin/v1/staff/{id}` |
| `gzs_pwSet` | `POST /agent/v1/me/access` |
| `gzs_remove` | `DELETE /agent/v1/staff/{id}`<br>`DELETE /admin/v1/staff/{id}` |
| `gzs_req` | `POST /agent/v1/me/access-requests` 🔁 |
| `gzs_reqNo` | `POST /agent/v1/access-requests/{id}/decision`<br>`POST /admin/v1/access-requests/{id}/decision` |
| `gzs_reqOk` | `POST /agent/v1/access-requests/{id}/decision`<br>`POST /admin/v1/access-requests/{id}/decision` |
| `gzs_reset` | `POST /agent/v1/staff/{id}/access-reset` 🔁<br>`POST /admin/v1/staff/{id}/access-reset` 🔁 |
| `gzs_sel` | locale, sans serveur (navigation et feuilles) |
| `gzs_self` | `POST /agent/v1/me/access` |
| `gzs_slot` | `PATCH /agent/v1/staff/{id}`<br>`PATCH /admin/v1/staff/{id}` |
| `gzs_sort` | locale, sans serveur (navigation et feuilles) |
| `gzs_task` | `PUT /agent/v1/staff/{id}/tasks/{page}`<br>`PUT /admin/v1/staff/{id}/tasks/{page}` |
| `gzs_taskAdd` | `PUT /agent/v1/staff/{id}/tasks/{page}`<br>`PUT /admin/v1/staff/{id}/tasks/{page}` |
| `gzs_team` | `PATCH /agent/v1/staff/{id}`<br>`PATCH /admin/v1/staff/{id}` |
| `gzs_toggle` | `PATCH /agent/v1/staff/{id}`<br>`PATCH /admin/v1/staff/{id}` |
| `gzs_unlock` | `PATCH /admin/v1/staff/{id}` |
| `gzs_view` | locale, sans serveur (navigation et feuilles) |
| `gzs_zoom` | locale, sans serveur (navigation et feuilles) |
| `k_login1` | `POST /agent/v1/auth/login`<br>`POST /admin/v1/auth/login` |
| `k_newAgency` | `POST /admin/v1/agencies` |
| `k_page` | `GET /agent/v1/dashboard`<br>`GET /admin/v1/dashboard`<br>locale, sans serveur (navigation et feuilles) |

### index.html · Studio de présentation

| Action `data-a` | Route appelée |
|---|---|
| `resetDemo` | locale, sans serveur (studio de présentation) |

### main.js · Studio de présentation

| Action `data-a` | Route appelée |
|---|---|
| `fsHome` | locale, sans serveur (studio de présentation) |
| `fsOpen` | locale, sans serveur (studio de présentation) |
| `launchTheme` | locale, sans serveur (studio de présentation) |
| `os` | locale, sans serveur (studio de présentation) |
| `resetDemo` | locale, sans serveur (studio de présentation) |
| `storeLink` | locale, sans serveur (studio de présentation) |
| `view` | locale, sans serveur (studio de présentation) |

### partner-v3.js ·

| Action `data-a` | Route appelée |
|---|---|
| `p_go` | locale, sans serveur (navigation et feuilles) |
| `p_goSwitch` | locale, sans serveur (thème, apparence, sons) |
| `p_logout` | `POST /v1/auth/logout` |
| `p_psub` | locale, sans serveur (thème, apparence, sons) |
| `p_quickAccept` | `POST /v1/pilot/missions/{id}/accept` 🔁 |
| `p_say` | locale, sans serveur (thème, apparence, sons) |
| `p_sheet` | locale, sans serveur (navigation et feuilles) |
| `p_voice` | locale, sans serveur (thème, apparence, sons) |

### partner.js · Pilote

| Action `data-a` | Route appelée |
|---|---|
| `lockApp` | locale, sans serveur (verrouillage local) |
| `p_accept` | `POST /v1/pilot/missions/{id}/accept` 🔁 |
| `p_agency` | `GET /v1/agencies`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_apDay` | `GET /v1/agencies/{id}/slots`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_apptSet` | `PUT /v1/pilot/appointment` |
| `p_auGo` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_auNext` | `POST /v1/pilot/applications` |
| `p_auSet` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_auStart` | `POST /v1/auth/otp`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_bioSetup` | `POST /v1/auth/webauthn/register` |
| `p_buy` | `POST /v1/pilot/zen/purchases` 🔁<br>`POST /v1/pilot/zen/agency-requests` 🔁 |
| `p_call` | `POST /v1/missions/{id}/call` |
| `p_cam` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_camShot` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_camUse` | `POST /v1/pilot/applications/{id}/selfie` |
| `p_chat` | `POST /v1/missions/{id}/messages` |
| `p_clearSig` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_closeSheet` | locale, sans serveur (navigation et feuilles) |
| `p_dMethod` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_dataReq` | `POST /v1/me/data-export` |
| `p_day` | `PUT /v1/pilot/availability` |
| `p_debtAmt` | `POST /v1/pilot/debts/repayments` 🔁<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_debtMethod` | `POST /v1/pilot/debts/repayments` 🔁<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_debtPay` | `POST /v1/pilot/debts/repayments` 🔁 |
| `p_decline` | `POST /v1/pilot/missions/{id}/decline` |
| `p_delCancel` | `POST /v1/me/deletion/cancel` |
| `p_delDo` | `DELETE /v1/me` |
| `p_demoLogin` | locale, sans serveur (thème, apparence, sons) |
| `p_detail` | `GET /v1/pilot/missions/{id}` |
| `p_devOut` | `DELETE /v1/me/devices/{id}` |
| `p_docOpen` | `POST /v1/pilot/documents/{type}`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_docPhoto` | `POST /v1/pilot/documents/{type}`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_docSend` | `POST /v1/pilot/documents/{type}` |
| `p_earnTab` | `GET /v1/pilot/earnings`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `p_emDel` | `DELETE /v1/me/emergency-contacts/{id}` |
| `p_filter` | `GET /v1/pilot/offers`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `p_finish` | `POST /v1/pilot/missions/{id}/complete` 🔁 |
| `p_go` | locale, sans serveur (navigation et feuilles) |
| `p_hist` | `GET /v1/pilot/wallet`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `p_incident` | `POST /v1/pilot/missions/{id}/incidents` |
| `p_inspect` | `POST /v1/pilot/vehicles/{id}/inspections` |
| `p_key` | `POST /v1/auth/otp/verify`<br>`POST /v1/auth/pin/verify` |
| `p_locOk` | `POST /v1/pilot/location-consent` |
| `p_logout` | `POST /v1/auth/logout` |
| `p_online` | `PATCH /v1/pilot/status`<br>locale, sans serveur (thème, apparence, sons) |
| `p_pack` | `GET /v1/zen/packs`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_pause` | `POST /v1/pilot/pause` |
| `p_payNow` | `GET /v1/pilot/payouts`<br>locale, sans serveur (navigation et feuilles) |
| `p_payout` | `POST /v1/pilot/payouts` 🔁 |
| `p_photo` | `POST /v1/pilot/missions/{id}/proofs` |
| `p_pinForgot` | locale, sans serveur (messages d'information et copie dans le presse-papiers) |
| `p_quickAccept` | `POST /v1/pilot/missions/{id}/accept` 🔁 |
| `p_rent` | `POST /v1/pilot/rentals` |
| `p_rentCancel` | `POST /v1/pilot/rentals/{id}/cancel` |
| `p_rentPlan` | `GET /v1/motos/available`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_resend` | `POST /v1/auth/otp` |
| `p_resetFilters` | `GET /v1/pilot/offers`<br>locale, sans serveur (onglets et filtres d'une liste déjà chargée) |
| `p_reward` | `POST /v1/pilot/rewards/{id}/redeem` 🔁 |
| `p_saveEm` | `POST /v1/me/emergency-contacts` |
| `p_saveInfo` | `PATCH /v1/pilot/profile` |
| `p_savePay` | `PUT /v1/pilot/payout-account` |
| `p_savePin` | `PUT /v1/me/pin` |
| `p_scanQR` | locale, sans serveur (démonstration) |
| `p_sendOtp` | `POST /v1/auth/otp` |
| `p_sendReport` | `POST /v1/pilot/reports` |
| `p_sheet` | locale, sans serveur (navigation et feuilles) |
| `p_skip` | locale, sans serveur (démonstration) |
| `p_slide` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_slot` | `GET /v1/agencies/{id}/slots`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_social` | `POST /v1/auth/social` |
| `p_socialOff` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_soon` | locale, sans serveur (messages d'information et copie dans le presse-papiers) |
| `p_stage` | `POST /v1/pilot/missions/{id}/stage` |
| `p_startOb` | locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_term` | `POST /v1/pilot/applications`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_theme` | locale, sans serveur (thème, apparence, sons) |
| `p_tog` | `PATCH /v1/me/settings` |
| `p_train` | `POST /v1/pilot/training/{module}/progress` |
| `p_undecline` | `DELETE /v1/pilot/missions/{id}/decline` |
| `p_unlockBio` | `POST /v1/auth/webauthn/options`<br>`POST /v1/auth/webauthn/assert` |
| `p_upload` | `POST /v1/pilot/documents/{type}` |
| `p_vSet` | `POST /v1/pilot/applications`<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_verifyOtp` | `POST /v1/auth/otp/verify` |
| `p_wdAmt` | `POST /v1/pilot/payouts` 🔁<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_wdMethod` | `POST /v1/pilot/payouts` 🔁<br>locale, sans serveur (saisie d'un formulaire avant envoi) |
| `p_zone` | `PUT /v1/pilot/availability` |

### sec.js · Toutes (sécurité)

| Action `data-a` | Route appelée |
|---|---|
| `bioCancel` | locale, sans serveur (écran de biométrie) |
| `bioFace` | `POST /v1/auth/webauthn/options`<br>`POST /v1/auth/webauthn/assert` |
| `bioMode` | locale, sans serveur (écran de biométrie) |
| `bioPinBack` | locale, sans serveur (écran de biométrie) |
| `bioPinOk` | `POST /v1/auth/pin/verify` |
| `bioPinOpen` | locale, sans serveur (écran de biométrie) |
| `bioScan` | `POST /v1/auth/webauthn/options`<br>`POST /v1/auth/webauthn/assert` |
| `lockApp` | locale, sans serveur (verrouillage local) |
| `unlockApp` | `POST /v1/auth/webauthn/options`<br>`POST /v1/auth/webauthn/assert` |

### shield.js ·

| Action `data-a` | Route appelée |
|---|---|
| `sh_check` | `POST /admin/v1/shield/integrity-check` |
| `sh_decide` | `POST /admin/v1/reviews/{account}/decision` |
| `sh_live` | `POST /admin/v1/shield/drills` |
| `sh_n` | locale, sans serveur (thème, apparence, sons) |
| `sh_sim` | `POST /admin/v1/shield/simulations` |

### visit-review.js ·

| Action `data-a` | Route appelée |
|---|---|
| `c_vrOpen` | `GET /v1/visits/reviews?status=pending` |
| `c_vrSend` | `POST /v1/visits/reviews/{id}` |
| `c_vrStar` | locale, sans serveur (thème, apparence, sons) |
| `p_vrOpen` | `GET /v1/visits/reviews?status=pending` |
| `p_vrSend` | `POST /v1/visits/reviews/{id}` |
| `p_vrStar` | locale, sans serveur (thème, apparence, sons) |

<!-- actions:fin -->
