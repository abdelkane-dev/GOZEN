# GOZEN — Direction artistique et design system

Un seul produit, trois applications. Même marque, mêmes composants, même rythme ;
chaque application règle seulement sa densité et son thème.

| | Client | Partner | Control |
|---|---|---|---|
| Rôle | Accueillir, rassurer, commander vite | Travailler vite, lire en plein soleil | Superviser, traiter, auditer |
| Thème | Ivoire clair | Navy sombre | Clair (sombre en option) |
| Densité | Aérée | Moyenne, gros chiffres | Dense mais alignée |
| Référence de principe | Uber, Bolt (un geste principal par écran), Revolut (argent) | Applis chauffeur (une action à la fois, statut toujours visible) | Stripe, Linear (tableaux, filtres, panneaux latéraux), Zendesk (files, tickets) |

Les références donnent des principes, pas des écrans à copier.

### Recherche en ligne (15/12/2026, sources officielles consultées)

Apple Human Interface Guidelines (developer.apple.com, pages Tab bars, Buttons, Sheets, mises à jour Liquid Glass du 16/12/2025) :
- Zone tactile d'au moins 44 × 44 pt pour tout bouton ; tailles de bouton 28 / 32 / 44 / 52 / 64 pt. GOZEN : 44 px minimum, bouton principal 52 px.
- Barre d'onglets : navigation uniquement, jamais d'action ; cinq onglets au plus ; ne pas la masquer ; pastille rouge pour signaler une nouveauté. GOZEN : 4 onglets Client, 5 Partner, pastille de mission.
- Feuilles : poignée (« grabber ») en haut d'une feuille redimensionnable, hauteurs moyenne et grande. GOZEN : poignée 36 × 5 px, feuilles à 90 % maximum.

Material Design 3 (m3.material.io, Navigation bar, Chips) :
- Barre de navigation de 80 dp, indicateur actif en pastille de 64 × 32 dp derrière l'icône, libellé 12 sp. GOZEN Android : pastille bordeaux clair (Client), or translucide (Partner).
- Puces de filtre de 32 dp, coins de 8 dp, coche quand la puce est sélectionnée. GOZEN Android : puces rectangulaires arrondies avec coche.
- Barre d'application du haut de 64 dp, titre aligné à gauche, flèche de retour. Boutons en pilule (coins entièrement arrondis).

Ces règles sont appliquées dans `css/finish-platform.css` : la version iPhone et la version Android
partagent les couleurs, la typographie et le contenu GOZEN, seuls les codes de navigation changent.

## 1. Couleurs

Marque : bordeaux `#941F32` (action principale, marque), corail `#D83B48` (accent vif,
jamais en aplat large), ivoire `#F7F5F1` (fond Client), navy `#202A39` / `#141B26`
(texte, fond Partner), or `#C6A56B` (distinction : sélection, fidélité, onglet actif
Partner — jamais pour du texte sur fond clair, utiliser `#8A6A33`).

Statuts (identiques partout) : succès `#18865B`, attention `#9A6B12`, erreur `#B42335`,
info `#2D5A8C`. Sur fond sombre : `#7ED3A6`, `#E2A93B`, `#EF5A63`, `#79A6DA`.

Règles :
- Contraste AA minimum : 4,5:1 pour le texte, 3:1 pour les icônes et bordures utiles.
- Un seul aplat bordeaux fort par écran (carte héros ou bouton principal), pas les deux en concurrence.
- Dégradés : uniquement sur les cartes de marque (héros, carte Zen), très doux (2 teintes proches).
- Texte sur bordeaux : blanc. Texte sur or : navy.

## 2. Typographie

- Titres et chiffres : Bricolage Grotesque 700/800, interlettrage −0,02 à −0,035 em.
- Texte et interface : Instrument Sans 400/500/600/700.
- Chiffres : `font-variant-numeric: tabular-nums`.

Échelle mobile (px) : 32 affichage · 26 titre d'écran · 20 titre de section ·
17 titre de carte · 15 corps · 13 secondaire · 11,5 légende (minimum).
Control : 24 titre de page · 16 titre de panneau · 13,5 corps · 12 tableau secondaire · 11 étiquette.

## 3. Espacement et grille

Grille de 4 px. Pas : 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40.
- Marges d'écran mobile : 20 px (16 px sous 370 px de large).
- Écart entre sections : 24 à 28 px. Écart dans une carte : 12 px.
- Control : gouttière 20 px, contenu max 1440 px, panneaux latéraux 440 px.

## 4. Surfaces et cartes

Trois niveaux, pas plus :
1. **Fond** (ivoire / navy / `--bg` Control).
2. **Carte** : fond papier, bordure 1 px `--line`, rayon 20 px (mobile) / 14 px (Control), ombre très légère.
3. **Feuille** (bottom sheet, tiroir, modale) : rayon 28 px en haut (mobile), ombre portée nette, voile 40 %.

Les cartes ne se ressemblent pas toutes : la carte héros (marque), la carte d'action
(liste avec chevron), la carte de donnée (chiffre + libellé) et la ligne de liste ont
chacune leur forme.

## 5. Composants

- **Bouton principal** : 52 px de haut (mobile), rayon 16 px, bordeaux, texte blanc 15 px 700. Un seul par écran.
- **Bouton secondaire** : contour 1 px, même hauteur. **Tertiaire** : texte seul, couleur marque, jamais souligné.
- **Zone tactile** : 44 × 44 px minimum partout.
- **Champs** : 52 px, rayon 14 px, libellé au-dessus, erreur sous le champ avec icône.
- **Ligne de liste** : icône 40 px dans une pastille, titre 15 px, sous-titre 13 px, valeur alignée à droite, chevron.
- **Étiquette de statut** : pastille 24 px de haut, texte 11,5 px 700, couleur de statut sur fond teinté.
- **Barre d'onglets** : 4 onglets (Client) ou 5 (Partner), icône 22 px + libellé 11 px, onglet actif coloré, hauteur 56 px + zone de sécurité.
- **En-tête d'écran** : retour 44 px à gauche, titre centré ou aligné à gauche, action à droite.
- **États** : chargement (squelette), vide (illustration + phrase + action), erreur (message + réessayer), succès (coche + récapitulatif).
- **Mention de simulation** : « Maquette · données simulées » en légende discrète sur chaque écran à données.

## 6. Navigation

- Client : barre d'onglets (Accueil, Mes commandes, Mes adresses, Profil). Parcours de commande en plein écran avec étapes et retour.
- Partner : barre d'onglets à 5 entrées ; la mission active reste toujours accessible (bandeau).
- Control : barre latérale groupée par domaine, réductible ; fil d'Ariane + titre de page ; détails dans un panneau latéral, jamais dans une nouvelle page.
- Aucune impasse : chaque écran a un retour ou une barre d'onglets.

## 7. Animation

- Durées : 120 ms (retour au toucher), 200 ms (petits changements), 280 ms (feuilles, changement d'écran), 400 ms maximum.
- Courbe : `cubic-bezier(.2,.8,.2,1)` (sortie douce) ; entrée de feuille `cubic-bezier(.32,.72,0,1)`.
- Uniquement `transform` et `opacity`. `prefers-reduced-motion` : animations réduites à un fondu instantané.

## 8. Responsive

- Client et Partner : conçus pour 360 à 430 px ; au-delà, la colonne reste centrée (max 560 px).
- Control : ordinateur d'abord (1440 px) ; tablette 768 px avec barre latérale en tiroir ; téléphone en lecture et actions simples.
- Aucun défilement horizontal de page ; les tableaux larges défilent dans leur cadre.
