# Audit de sécurité de la maquette GOZEN

Date : 16/12/2026. Méthode : lecture du code (`vercel.json`, `index.html`, `js/sec.js`, `js/core.js`, `js/control-money.js`, `js/main.js`, `sw.js`, `legal/`, `404.html`). Pas de test d'attaque. Maquette sans back-end : rien de ce qui suit ne protège de vraies données ou de vraie argent.

## État actuel (ce qui est fait)

- **En-têtes** (`vercel.json`) : CSP (scripts seulement depuis le site, `frame-ancestors 'none'`), HSTS, COOP `same-origin`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, Permissions-Policy (caméra pour le site seulement, pas de micro ni de géolocalisation).
- **Sécurité simulée** (`js/sec.js`) : confirmation biométrique avant les actions sensibles (`requireBio`), verrouillage de session, contrôle d'accès par rôle (`canAccess`) et par agence (`inScope`). Un agent n'a accès qu'aux pages de son profil. Les pages d'administration ne sont pas dans son profil.
- **Accès refusé** : tentative journalisée dans le journal d'audit et signalée dans les alertes (`denyAccess`).
- **Anti double-clic** (`js/core.js`) : même bouton ignoré pendant 700 ms.
- **Argent simulé** (`js/control-money.js`) : journal comptable en partie double, plafond journalier, 2e signature au-delà du seuil, motif obligatoire pour un virement.
- **Hors ligne** (`sw.js`) : réseau d'abord, page « Pas de connexion ». Pas de cache pour `/api/` ni pour les paiements. Enregistré seulement en HTTPS.
- **Pages** : `404.html` en `noindex`, pages légales dans `legal/`.
- **Pas trouvé** : `eval`, `new Function`, `document.write`, appel réseau vers un serveur de l'app (aucune donnée envoyée).

## Risques restants

1. **Admin dans le même code public** : `?app=admin` est lisible par tout visiteur. Le rôle vient de `S.ui.control.role`, stocké dans `localStorage`. Quelqu'un peut donc se donner le rôle admin dans son navigateur. Le contrôle est seulement visuel.
2. **Contrôles simulés** : `canAccess`, `inScope` et `requireBio` tournent dans le navigateur. Ils ne protègent rien face à un utilisateur qui modifie la page.
3. **Codes simulés** : le TOTP de démo (`totpNow`, `js/sec.js`) est calculé par une formule fixe. À ne jamais reprendre en production.
4. **Journal d'audit et séquestre** : stockés dans `localStorage`, donc modifiables. Aucune preuve d'écriture.
5. **Paiements** : LigdiCash est simulé. Aucun appel, aucune clé, aucune idempotence, aucun webhook. Commission, séquestre et retenue de 30 % sont calculés côté navigateur.
6. **Appareil partagé** : l'état complet (y compris les données de démo) reste dans le navigateur. Le service worker garde en cache tout le site, admin compris.
7. **CSP** : `style-src 'unsafe-inline'` et Google Fonts chargés depuis un tiers (l'adresse IP du visiteur est partagée).
8. **Liens et domaines** : le lien de partage `https://suivi.gozen.ml/` (`js/client.js`) pointe vers un domaine à confirmer. L'onglet « Admin · interne » est visible dans le studio (`js/main.js`).
9. **Vendor** : le dossier `vendor/` n'a pas été revu.

## À faire avant la vraie mise en production

- **Serveur** : vérifier les droits à chaque requête (rôle, agence, profil). Ne jamais se fier à `S.ui.control.role` ni à un drapeau envoyé par le navigateur.
- **Admin séparée** : application et domaine à part (ex. `admin.<domaine>`), accès par SSO et 2FA, filtre d'IP. Le code admin n'est pas livré au public.
- **Journal d'audit côté serveur** : horodaté, en écriture seule, hors du navigateur.
- **Paiements LigdiCash** : appels seulement côté serveur. Clés jamais dans le navigateur. Webhooks signés et vérifiés. Clé d'idempotence par paiement et par versement. Ne jamais confirmer un paiement sur le seul retour du client.
- **Séquestre et commission** : calculés et tenus côté serveur, en opérations atomiques. Double signature et plafonds appliqués par le serveur.
- **Connexion réelle** : OTP SMS avec limite d'essais, TOTP à secret serveur, biométrie via le système du téléphone (WebAuthn), sessions courtes, cookies `HttpOnly`.
- **Données personnelles** : chiffrement, durée de conservation, cohérente avec `legal/confidentialite.html`.
- **CSP** : retirer `'unsafe-inline'` si possible. Héberger les polices ou assumer le tiers. Ajouter un point de remontée des violations.
- **Service worker** : ne jamais mettre en cache l'admin ni de données personnelles.
- **HSTS preload** : à demander seulement une fois le domaine définitif choisi.
- **Revue externe** : test d'intrusion et revue de `vendor/` avant mise en ligne.
- **Mentions** : retirer « maquette » et l'onglet « Admin · interne » du public au lancement (point ouvert dans `CONTEXTE.md`).
