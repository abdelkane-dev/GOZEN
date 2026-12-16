# Checklist stores (Client, Pilote, Agent ; jamais Admin)

- [ ] Comptes développeur Google Play et Apple au nom de GOZEN (pas Aken).
- [ ] Icône 512 px (`icons/icon-512.png`), icône adaptative Android (`icons/icon-maskable-512.png`).
- [ ] Captures : téléphone 1080×1920 (Play) et 1290×2796 (App Store), 4 à 6 par appli, sans données réelles.
- [ ] Liens publics : conditions, confidentialité, suppression de compte (`/legal/`).
- [ ] Formulaire « Sécurité des données » (Play) et « Confidentialité » (Apple) remplis selon `legal/confidentialite.html`.
- [ ] Compte de test pour les réviseurs (Agent : identifiant fourni par GOZEN, expliqué dans les notes de révision).
- [ ] Android : `.well-known/assetlinks.json` avec l'empreinte SHA-256 de la clé de signature (à créer à la première version signée).
- [ ] Apple : connexion avec Apple proposée si Google est proposé (Client et Pilote).
- [ ] Classification : 3+ / Tout public. Catégorie : Voyages et transports.
- [ ] Admin : installation interne uniquement (APK privé ou Apple Business Manager), jamais sur les stores publics.
