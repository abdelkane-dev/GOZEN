# Audit SEO et GEO de la maquette GOZEN

Date : 16/12/2026. Méthode : lecture du code source (`index.html`, `robots.txt`, `sitemap.xml`, `llms.txt`, `humans.txt`, `404.html`, `legal/`, `sw.js`). Pas de mesure de performance ni de rendu : Lighthouse et les tests de résultats enrichis restent à faire.

## État actuel (ce qui est fait)

- **Balises de base** (`index.html`) : `lang="fr"`, titre « GOZEN — Maquette interactive », description, `canonical`, `theme-color` (#941F32), Open Graph et Twitter Card avec `og-image.jpg` (1200 × 630).
- **Données structurées** : un bloc JSON-LD `SoftwareApplication` (Bamako, XOF, prix 0).
- **Fichiers racine** : `robots.txt` (accès ouvert, robots IA autorisés : GPTBot, ClaudeBot, PerplexityBot, Google-Extended, `Disallow: /tools/`), `sitemap.xml` (accueil et 3 pages légales), `llms.txt` (présentation, applications, pages), `humans.txt`, `site.webmanifest`.
- **Pages légales** : titre et description présents (`legal/confidentialite.html`).
- **Page 404** : `noindex`, titre et description en français.
- **Hors ligne** : la page « Pas de connexion » du `sw.js` est en `noindex`.
- **Préchargement** : `preconnect` vers Google Fonts (les polices sont chargées à distance).

## Risques restants

1. **Indexation d'une maquette** : `index.html` dit `robots: index, follow`, et le JSON-LD décrit « une maquette (non publiée) ». Le moteur de recherche peut indexer une démo publique. Le `sitemap.xml` la déclare aussi.
2. **Contenu invisible sans JavaScript** : `<main id="stage">` est vide. Le `<noscript>` ne dit qu'une phrase. Les robots IA, qui ne lancent pas toujours JavaScript, ne voient presque rien.
3. **Pas de `h1` dans le HTML** : le seul titre visible est généré par le script.
4. **Une seule URL réelle** : l'app est un parcours d'écrans, sans adresse par page (course, livraison, zone, tarif). Rien ne se référence sur Google.
5. **Domaine provisoire** : `gozen-maquette.vercel.app` figure dans `canonical`, `og:url`, `og:image`, `robots.txt`, `sitemap.xml` et `llms.txt`.
6. **Données structurées incomplètes** : pas de `Organization`, pas de lien vers les stores, pas de coordonnées. Le `MobileApplication` n'est pas décrit.
7. **Pages légales** : `canonical` et lien retour non vérifiés.
8. **Accessibilité et performance** : non mesurées. Le fichier `index.html` charge beaucoup de scripts et de polices, à mesurer avant le lancement.

## À faire avant le lancement public

- **Choisir le domaine définitif**, puis remplacer partout l'adresse provisoire. Mettre une redirection 301 depuis l'adresse Vercel.
- **Tant que c'est une maquette** : passer `robots` en `noindex, nofollow` et retirer le `sitemap.xml` de `robots.txt`, ou garder les deux en attente. Remettre `index, follow` au lancement.
- **Pages publiques réelles** : une page par service et par ville, rendue côté serveur ou en HTML statique, avec un vrai `h1` et un texte utile (ex. « Course à moto à Bamako », « Livraison à moto à Bamako »). Les prix en FCFA doivent être publics et exacts.
- **Données structurées** : `Organization` (nom, logo, adresse, contact, `sameAs` vers les réseaux officiels), `MobileApplication` avec les liens App Store et Google Play, `FAQPage` si une FAQ existe.
- **Contenu sans JS** : mettre un vrai résumé de présentation dans `<main>` (titre, texte, liens légaux). Le retirer proprement quand l'app s'affiche.
- **Sitemap et llms.txt** : ajouter les nouvelles pages, mettre à jour `lastmod`.
- **Mesures** : Lighthouse mobile, test des données structurées (Rich Results Test), aperçu Open Graph, contrôle des liens.
- **Outils** : Google Search Console (DNS, puis envoi du sitemap), Bing Webmaster Tools.
- **Nettoyage** : retirer « maquette » des textes publics et du titre. Vérifier que `legal/` a un `canonical` et un lien retour.
