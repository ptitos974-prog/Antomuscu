# MuscuPro

Application web (PWA) de musculation : exercices, entraînements, suivi. Fonctionne hors-ligne, données stockées sur l'appareil.

## Structure

```
index.html            page
css/style.css         styles
js/data.js            exercices et plans (à enrichir ici)
js/app.js             navigation, séance, suivi, export/import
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
Si le dépôt contient un dossier `.github/workflows` de la version précédente, supprime-le.

## Mettre à jour

À chaque publication, change `CACHE_VERSION` dans `sw.js` (ex. `muscupro-v2`).

## Personnaliser

Ajoute des exercices et des plans dans `js/data.js`.
