# Règles absolues — tous les projets (anciens, actuels, futurs)

Ces règles s'appliquent à chaque application avant toute mise en production. Aucune exception sans accord écrit du propriétaire.
Source : vidéo « 20 protections » fournie le 20/12/2026, complétée par les bonnes pratiques de production, SEO et stores.

## A. Sécurité — les 20 protections de base (vidéo)

**Connexion et données**
1. Vraie connexion : authentification faite par le serveur (jamais seulement dans le navigateur).
2. Mots de passe chiffrés : hachage lent (Argon2id ou bcrypt), jamais en clair, jamais réversible.
3. Clés API sur le serveur : aucun secret dans le code du site ou de l'app mobile ; `.env` ignoré par git.
4. Chacun ne voit que ses données : contrôle d'accès sur chaque requête (propriétaire de la ligne, rôle, agence), RLS côté base.

**Formulaires et failles**
5. HTTPS partout, redirection forcée et HSTS.
6. Formulaires vérifiés côté serveur (type, longueur, format, liste blanche), même si le navigateur vérifie aussi.
7. Failles XSS bloquées : échappement de tout texte affiché, CSP stricte, pas de `innerHTML` avec des données utilisateur.
8. Requêtes sécurisées (anti-SQL) : requêtes paramétrées ou ORM, jamais de SQL concaténé.

**Sessions**
9. Tentatives de connexion limitées (blocage progressif, par compte et par IP).
10. Protection CSRF (jeton ou cookies SameSite + vérification d'origine).
11. Cookies de session sécurisés : `HttpOnly`, `Secure`, `SameSite`, durée courte.
12. Liens de réinitialisation qui expirent (courte durée, usage unique, invalidés après changement de mot de passe).

**Fichiers et admin**
13. Fichiers envoyés limités : type réel vérifié, taille maximale, noms régénérés, stockage hors du site public.
14. Pages d'admin verrouillées : rôle vérifié par le serveur, double authentification obligatoire.
15. Prix revérifiés sur le serveur : jamais faire confiance au prix ou au total envoyé par le client.
16. Mode debug désactivé en production (pas de traces d'erreur détaillées visibles).

**Paquets et historique**
17. Paquets à risque mis à jour (audit des dépendances à chaque livraison).
18. Paquets inutiles supprimés.
19. Historique Git analysé : tout secret déjà poussé est considéré comme fuité, donc révoqué et remplacé.
20. Tester puis faire un rapport : chaque protection testée, rapport écrit avant la mise en ligne.

## B. Sécurité — protections en plus

21. Moindre privilège : chaque compte, service et clé n'a que les droits strictement nécessaires.
22. Double authentification (2FA) pour les comptes admin, finance et support.
23. Journal d'audit non modifiable pour toute action sensible (argent, droits, suppression).
24. En-têtes de sécurité : CSP, `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.
25. CORS strict : seules les origines connues sont autorisées.
26. Limite de débit sur toute l'API (pas seulement la connexion), et limite de taille des requêtes.
27. Paiements : montants calculés par le serveur, clés d'idempotence, webhooks signés et vérifiés, rapprochement quotidien.
28. Données sensibles chiffrées au repos (pièces d'identité, numéros, coordonnées bancaires).
29. Sauvegardes automatiques chiffrées, avec un test de restauration régulier.
30. Secrets dans un gestionnaire de secrets, avec rotation planifiée.
31. Environnements séparés (développement, préproduction, production), sans données réelles hors production.
32. Journaux sans données personnelles ni secrets ; surveillance et alertes d'erreurs (ex. Sentry).
33. Messages d'erreur génériques à la connexion : on ne révèle pas si un compte existe.
34. Jetons courts (JWT ou session) avec renouvellement et révocation possible.
35. Codes OTP (SMS) limités en nombre, expirant vite, protégés contre l'abus de coût.
36. Protection anti-robots sur l'inscription et les formulaires publics.
37. Protection SSRF : l'application ne va pas chercher n'importe quelle adresse donnée par un utilisateur.
38. Analyse de code automatique (Semgrep / CodeQL) et audit des dépendances dans la CI.
39. Revue de code obligatoire avant chaque fusion ; jamais de déploiement en production sans accord.
40. Données personnelles : consentement, export et suppression du compte, durée de conservation limitée (loi malienne et RGPD si clients européens).
41. Plan de réponse aux incidents : qui prévenir, comment couper l'accès, comment informer les clients.
42. Applications mobiles : aucun secret embarqué, stockage sécurisé (Keychain / Keystore), API protégées comme pour le web.
43. Tests d'attaque uniquement en local ou sur un environnement autorisé.

## C. Visibilité Google (SEO) et qualité web

44. Chaque page publique a un titre et une description uniques, une URL propre et une balise `canonical`.
45. Balises Open Graph et Twitter (aperçu des liens partagés), favicon et manifeste.
46. Données structurées JSON-LD (Organisation, Service local, FAQ, Avis vérifiés réels uniquement).
47. `sitemap.xml` et `robots.txt` à jour ; pages privées et admin en `noindex`.
48. Contenu des pages publiques visible sans JavaScript (rendu serveur ou pages statiques).
49. Un seul `h1` par page, titres hiérarchisés, attribut `lang` correct, `hreflang` si plusieurs langues.
50. Core Web Vitals au vert : LCP < 2,5 s, INP < 200 ms, CLS < 0,1 ; mobile d'abord, connexions lentes.
51. Images optimisées (WebP/AVIF, dimensions fixées, `alt` utile, chargement différé).
52. Accessibilité WCAG 2.2 AA : contrastes, navigation au clavier, focus visible, textes alternatifs.
53. Google Search Console et Bing Webmaster configurés ; fiche Google Business Profile pour l'activité locale.
54. Page 404 utile, liens internes cohérents, pas de contenu dupliqué.
55. Mesure d'audience avec consentement ; pas de traceurs inutiles.

## D. Play Store et App Store

À vérifier au moment de publier : les règles des stores changent, on lit la version officielle en vigueur.
56. Politique de confidentialité sur une page publique, liée dans l'app et dans la fiche.
57. Suppression du compte possible depuis l'app (exigée par Apple et Google).
58. Formulaires « Sécurité des données » (Google) et « Confidentialité de l'app » (Apple) remplis honnêtement.
59. Permissions minimales, chacune expliquée en clair (localisation, caméra, notifications).
60. Version Android cible conforme à l'exigence en cours ; build iOS avec le SDK exigé.
61. Comptes de test et notes pour les testeurs des stores ; tests internes et TestFlight avant la sortie.
62. Fiche soignée : titre, sous-titre, mots-clés, captures, vidéo, langue française, classification d'âge.
63. Connexion avec Apple si une autre connexion sociale est proposée sur iOS.
64. Suivi publicitaire : demande d'autorisation (App Tracking Transparency) si on suit l'utilisateur.
65. Clés de signature sauvegardées en lieu sûr ; stabilité surveillée (taux sans plantage).
66. Liens profonds (App Links / Universal Links) et accessibilité (VoiceOver, TalkBack).

## E. Façon de travailler (Claude)

- Lancer plusieurs agents en parallèle ; ne pas tout faire soi-même.
- Tâches simples aux modèles légers, tâches complexes au modèle le plus fort.
- Claude décide en dernier : il relit, teste, intègre et assume le résultat.
- Chaque agent a ses propres fichiers (jamais deux agents sur le même fichier) et un brief complet.
- Après chaque étape : relecture sécurité, mémoire à jour (`docs/decisions.md`, `PROGRESS.md`), commit poussé.
- Rien de simulé présenté comme réel ; jamais de publication ni de déploiement en production sans accord.
