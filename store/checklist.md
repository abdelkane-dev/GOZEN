# Checklist mise en production et stores (Client, Pilote, Agent ; jamais Admin)

Règles vérifiées le 19/12/2026 (sources : aide Google Play « Target API level », annonces Apple sur Xcode 26). À revérifier avant chaque envoi : les stores changent leurs règles chaque année.

## Déjà prêt dans la maquette (à reproduire à l'identique dans Flutter)
- [x] Suppression du compte **dans l'application** : Client (Profil, Confidentialité) et Pilote (Profil, Confidentialité). 30 jours pour annuler. Exigé par Apple (5.1.1 v) et Google.
- [x] Page web publique de suppression de compte : `/legal/suppression-compte` (Google Play demande une URL utilisable sans l'appli).
- [x] Conditions et politique de confidentialité publiques (`/legal/`), liées depuis l'inscription et le profil.
- [x] Pilote : écran d'information **avant** le partage de position en arrière-plan (« prominent disclosure » de Google Play), avec refus possible.
- [x] Connexion « Continuer avec Apple » proposée à côté de Google (Apple 4.8).
- [x] Signalement d'un incident ou d'un utilisateur, et support depuis l'appli.
- [x] Pilote : 18 ans minimum vérifié en agence.
- [x] Style Android sur Android, style iPhone sur iPhone ; affichage adapté téléphone, tablette et ordinateur (manifeste en orientation libre).

## Construction des applications
- [ ] Android : cibler **Android 16 (API 36)**, obligatoire pour les nouvelles applis depuis le 31/08/2026. Bundle `.aab`, pages mémoire 16 Ko.
- [ ] iOS : construire avec **Xcode 26 et le SDK iOS 26** (obligatoire depuis avril 2026). Fichier `PrivacyInfo.xcprivacy` rempli.
- [ ] Textes des demandes d'autorisation (position, appareil photo, notifications) en français simple, expliquant pourquoi.
- [ ] Android : `.well-known/assetlinks.json` ; iOS : `apple-app-site-association` (liens qui ouvrent l'appli), une fois les clés de signature créées.

## Comptes et fiches
- [ ] Comptes développeur Google Play et Apple **au nom de GOZEN** (pas Aken). Compte Google « organisation » : évite le test fermé obligatoire de 12 testeurs pendant 14 jours imposé aux comptes personnels.
- [ ] Fiches stores : textes dans `store/fiches.md` (à valider par GOZEN), mots-clés : moto taxi Bamako, livraison Bamako, coursier, Orange Money.
- [ ] Icône 512 px (`icons/icon-512.png`), icône adaptative Android (`icons/icon-maskable-512.png`), image de présentation Play 1024×500.
- [ ] Captures : téléphone 1080×1920 (Play) et 1290×2796 (App Store), plus tablette, 4 à 6 par appli, sans données réelles.
- [ ] Formulaire « Sécurité des données » (Play) et étiquettes « Confidentialité » (Apple) remplis selon `legal/confidentialite.html` : position, téléphone, photos de documents, paiements.
- [ ] Déclaration Play de la position en arrière-plan (vidéo courte montrant l'écran d'information du Pilote).
- [ ] Nouveau questionnaire d'âge Apple et classification IARC Play. Catégorie : Voyages / Transports.
- [ ] Compte de test pour les réviseurs, expliqué dans les notes de révision (Agent : identifiant remis par GOZEN).
- [ ] Paiements : courses et livraisons = services physiques, donc LigdiCash autorisé (pas l'achat intégré Apple/Google). Les Zen du Pilote servent à payer l'accès à des missions réelles : l'expliquer dans les notes de révision.
- [ ] Admin : installation interne uniquement (APK privé ou Apple Business Manager), jamais sur les stores publics.

## Visibilité Google et IA (site réel)
- [ ] Nom de domaine GOZEN (ex. gozen.ml) : y mettre le site public, puis remplacer `gozen-maquette.vercel.app` dans `site.html`, `sitemap.xml`, `robots.txt`, `llms.txt`.
- [ ] Google Search Console et Bing Webmaster Tools : valider le domaine, envoyer `sitemap.xml`.
- [ ] Fiche Google Business Profile pour chaque agence (adresse, horaires, photos réelles) : c'est ce qui fait sortir GOZEN dans Google Maps et dans les réponses des IA.
- [ ] Liens des stores sur le site (remplacer les badges désactivés) et le site dans les fiches stores.
- [ ] Données structurées déjà en place sur `site.html` (Organisation, Service, Questions fréquentes) : les compléter avec les vraies adresses d'agences (`LocalBusiness`) une fois connues.
- [ ] Profils officiels (Facebook, Instagram, TikTok, LinkedIn) avec le même nom, le même logo et le lien du site.
