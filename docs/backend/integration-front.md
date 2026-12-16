# Brancher la maquette sur le back-end

## 1. Le client API : `js/api.js`

Une seule entrée pour toutes les applications :

```js
const r = await api.call('POST /v1/pilot/missions/{id}/complete', { id: m.id }, { handover_code: '4821' });
```

- `api.call(route, params, corps, options)` : `route` est écrite exactement comme dans `api.md` ; les `{paramètres}` sont remplis depuis `params` et encodés. `params.query` donne la chaîne de requête.
- Options : `idem` (clé d'idempotence ; sinon générée), `stepUp` (jeton de re-confirmation).
- Erreur : `api.ApiError { status, code, message, details }`, au format commun du contrat.
- Outils : `api.routes()`, `api.lookup(méthode, chemin)`, `api.routesFor('p_finish')`, `api.journal()`, `api.simulated()`, `api.newIdemKey()`.

### Mode maquette (aujourd'hui, `config.base = null`)

1. La route doit exister dans `js/api-routes.js` (généré depuis `api.md`), sinon `UNKNOWN_ROUTE`.
2. Contrôle simulé du public : `/admin/v1` refusé (`403`, audité) hors session admin ; `/agent/v1` exige une session agent.
3. Latence simulée (60 à 180 ms).
4. Anti double envoi : le même appel en cours renvoie la même promesse.
5. Idempotence des routes 🔁 : même clé et même corps → réponse rejouée ; autre corps → `409 IDEMPOTENCY_MISMATCH`.
6. Délégation aux fonctions de `js/ops.js`, puis `commit()`.

### Pont avec `ops.js`

Les écrans appellent encore `createOrder`, `acceptMission`, `completeMission`, `cancelMission`, `creditZen`, `requestPayout`, `debtRepay`, `pilotPenalty`. La table `OPS_API` (fin de `ops.js`) donne pour chacune sa route et sa clé d'idempotence ; `api.js` les enveloppe au chargement :
- route vérifiée dans le registre et inscrite au journal ;
- un second appel de la même opération (même mission, même référence, ou mêmes arguments dans la seconde) renvoie le premier résultat sans nouvel effet ;
- un appel imbriqué (retenue de 30 % dans la fin de mission, pénalité dans l'annulation) fait partie de la même transaction.

Le comportement visible ne change pas : vérifié par un test Playwright (commande payée puis terminée, annulations client et pilote, retrait, dette, achat de Zen : montants identiques avec et sans `api.js`).

### Mode réel

```js
api.configure({ base: 'https://api.gozen.ml' });   // agent-api / admin-api pour les consoles
api.setToken(accessToken);
```
`api.js` envoie alors `Authorization`, `Idempotency-Key` (une clé par intention, réutilisée pour un nouvel essai), `X-Step-Up`, rafraîchit le jeton sur `401` une fois, et coupe après 15 s (`TIMEOUT`).

## 2. Ordre de branchement conseillé

1. Connexion Client et Pilote (OTP, PIN, WebAuthn), `GET /v1/config`.
2. Devis, commande, paiement LigdiCash, webhook, suivi (WebSocket `mission:{id}`).
3. Pilote : offres, acceptation, étapes, fin, gains, Zen, retraits.
4. GOZEN Agent : connexion, poste et caisse, ventes de Zen, dossiers pilotes.
5. GOZEN Admin : trésorerie, litiges, tarifs, droits, audit.

Pour chaque écran : remplacer la lecture de `S` par l'appel `GET` de `ecrans-vers-api.md`, et l'opération de `ops.js` par `api.call(...)`. Le rendu ne change pas.

## 3. Règles d'écran à garder

- Bouton d'argent : désactivé pendant l'appel, même clé d'idempotence pour un nouvel essai après erreur réseau.
- Jamais de montant calculé par l'app qui fasse foi : afficher le devis du serveur.
- Erreur : message `error.message` du serveur, en français simple ; erreur réseau : « Connexion impossible. Vérifiez votre réseau. ».
- Biométrie : le téléphone vérifie ; seul l'assertion WebAuthn part au serveur.
- Les actions « locales, sans serveur » (`couverture.md`) restent dans l'app.

## 4. Registre et outils

- `node tools/build-api.mjs` : lit `api.md`, écrit `js/api-routes.js`, `openapi.json`, `couverture.md` et le bloc des actions de `ecrans-vers-api.md`. Refuse une route en double, un tableau mal formé, ou une route admin ouverte à un agent.
- `node tools/build-api.mjs --strict` : échoue s'il reste une action `data-a` sans route ni mention « locale ».
- `index.html` charge `js/api-routes.js` puis `js/api.js` après `ops.js` et avant `sec.js`.
