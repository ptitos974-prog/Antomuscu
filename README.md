# MuscuPro

Application web (PWA) de musculation : programmes par niveau, plan de chaque entraînement, fiches exercices illustrées,
suivi (calendrier, poids, mensurations) et analyse des muscles travaillés. Fonctionne hors-ligne, données stockées sur l'appareil.

## Écrans

- **Entraînements** : tableau de bord (programme en cours, prochains jours, calendrier, courbe de poids), historique, choix du programme (3 programmes × 2 niveaux).
- **Plan du jour** : liste des exercices avec vignette du muscle ciblé, séries × reps × kg, % réalisé, bouton « Commencer l'entraînement ».
- **Séance** : saisie kg / reps, cases à cocher, progression, reprise si l'app est fermée.
- **Exercices** : catégories, recherche, feuille « Personnalise tes entraînements » (lieu, muscles, équipement), création d'une séance depuis les filtres, favoris.
- **Fiche exercice** : Infos (schéma face/dos + instructions), Muscles, Historique, Progrès (courbes kg et reps, record).
- **Analyse** : Statistiques (volume, records), Muscles (silhouette avec % par muscle + anneau par groupe, période dernière/semaine/mois/tout), Mensurations (poids, tour de taille, etc.).
- **Plus** : export / import / effacement des données.

## Structure

```
index.html            page
css/style.css         styles
js/data.js            exercices, programmes, niveaux (à enrichir ici)
js/body.js            silhouettes anatomiques SVG (dessin original)
js/app.js             navigation, séance, suivi, analyse, sauvegarde
sw.js                 service worker (hors-ligne)
manifest.webmanifest  installation sur l'écran d'accueil
icon-*.png            icônes
```

## Publier sur GitHub Pages

1. Envoie **tout le contenu** de ce dossier à la racine du dépôt (branche `main`).
2. *Settings → Pages* → Source : **Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. L'app est disponible sur `https://<ton-user>.github.io/<depot>/`.
4. iPhone : Safari → Partager → *Sur l'écran d'accueil* (plein écran, sans barre Safari).

Si tu avais un ancien raccourci, supprime-le puis recrée-le.

## Mettre à jour

À chaque publication, change `CACHE_VERSION` dans `sw.js` (ex. `muscupro-v3`). L'app se recharge d'elle-même une fois.

## Personnaliser

- Exercices : `EXERCISES` dans `js/data.js` (muscles principaux `main`, secondaires `sec`, étapes).
- Programmes : `PROGRAMS` (jours, séries, charges). Le niveau Avancé ajoute une série, +15 % de charge et +5 min de cardio.

## Avertissement

Repères indicatifs : ne remplace pas l'avis d'un coach ou d'un médecin.


## Nouveautés v3
- **Créer mes séances** : onglet Entraînements › « Mes séances » (ou bouton « Créer ma séance » du tableau de bord). Nom, exercices, séries/reps/kg, ordre, modification, suppression.
- **Créer mes exercices** : onglet Exercices › « Créer mon exercice » (catégorie, lieu, équipement, muscles, instructions, lien vidéo).
- **Planning** : « Planifier » sur une séance ou depuis le tableau de bord ; touche un jour du calendrier pour voir / ajouter ; section « Prévu ».
- **Vidéo** : fiche d'exercice › « Voir une vidéo » (recherche YouTube par défaut) ou colle ton propre lien.
- **149 exercices** dont de nombreuses machines (pec deck, presse, hack squat, poulies, Smith machine…).
- **Minuteurs** : repos automatique entre les séries (réglable) et minuteur travail / repos / tours (Tabata, HIIT, Circuit…).

## v4
- Mode guidé : exercice par exercice, série par série, avec reps/charge réalisées, repos automatique et aperçu de la suite.
- Sélecteur d'exercices : recherche multi-mots, bouton AJOUTER toujours visible en haut.

## v5
- Boutons d'action (Enregistrer, Ajouter, Commencer…) placés dans une barre fixe hors de la zone défilante (corrige la disparition sur iPhone).
- Sélecteur d'exercices avec filtres Muscles / Équipement / Lieu, recherche renforcée, bannière de filtres actifs.

## v6
- Onglet « Plus » supprimé : réglages (repos, sons, vibration) dans Entraînements, sauvegarde dans Analyse.
- Repos réglable par exercice (séance, mode guidé, création de séance).
- Charges évolutives : +2,5 kg proposés après une série réussie.
- Mode guidé : charge et répétitions saisies après la série.
