# Avancement — GOZEN

Dernière mise à jour : 2026-12-14

## Fait

- [x] Maquette front-end v1 complète, HTML/CSS/JS vanilla, sans backend.
- [x] GOZEN Client (mobile) : commande, suivi, paiement simulé, Zen.
- [x] GOZEN Partner (mobile) : missions, Zen, inscription en 9 étapes, vérification.
- [x] GOZEN Control (web) : espace Agence et Administration centrale, droits par rôle.
- [x] Sécurité simulée : OTP SMS, biométrie, TOTP, clé d'accès, verrouillage, journal d'audit.
- [x] Données de démo marquées comme simulées, bouton Réinitialiser.
- [x] Documentation : README, CLAUDE.md, docs/decisions.md.

## Reste à faire

- [ ] Backend Django + DRF réel (domaines, PostgreSQL, transactions atomiques pour les Zen).
- [ ] Intégrations Orange Money et Moov Money (paiements, achats de Zen).
- [ ] Envoi réel des SMS (OTP) et vérification biométrique (WebAuthn).
- [ ] Cartographie et GPS réels (suivi des motos en temps réel).
- [ ] Applications natives (Client et Partner).
- [ ] Tests automatisés (logique Zen, règles tarifaires, droits d'accès).

## Points d'attention

- Les règles de sécurité de la maquette sont simulées côté navigateur : elles ne protègent rien tant que le backend n'existe pas.
- Les Zen ne doivent jamais passer en solde négatif : à garantir côté serveur.

## 2026-12-14 — Refonte premium et mise en ligne
- Applis Client/Partner refaites (niveau premium), habillages iPhone et Android distincts.
- GOZEN Control refait : mode clair par défaut, mode sombre au choix, carte de flotte réaliste et animée.
- Agence : litiges, accueil guichet, inscription partenaire, caisse du jour (en plus de Zen, dossiers, motos, opérations, tickets).
- Flotte de démo : des partenaires simulés gardent ~5 courses en cours.
- En ligne : https://gozen-maquette.vercel.app (Vercel, depuis la branche ccr-fe13a414-6cigun).
- Reste (mineur) : feuille de suivi client à ouvrir aussi au glissement ; toasts qui recouvrent un instant l'en-tête Partner.
