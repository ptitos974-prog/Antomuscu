# MuscuPro

PWA de musculation en JavaScript pur : aucun build, aucune dépendance. Les données restent sur l'appareil (localStorage).

## Arborescence

```
index.html            page principale (charge les scripts dans l'ordre ci-dessous)
tabata.html           minuteur Tabata / rounds / chronomètre, affiché dans un iframe
sw.js                 service worker (hors-ligne) ; réseau d'abord, cache en secours
manifest.webmanifest  manifeste PWA (icônes « any » et « maskable »)
css/style.css
js/                   scripts classiques qui partagent la portée globale
tests/run.js          tests : node tests/run.js (aucune dépendance)
tools/release.js      mise à jour du numéro de version
```

## Ordre de chargement des scripts

L'ordre compte, car tous les fichiers partagent la portée globale (`const` / `let` / `function`) :

1. `data.js` : exercices, programmes, `getDays`, `loadStep`-dépendances
2. `body.js` : schémas musculaires SVG
3. `core.js` : utilitaires, validation (`sanitize`), état, rendu
4. `train.js`, `library.js`, `analysis.js`, `timers.js` : écrans et fonctions par domaine
5. `app.js` : événements (délégation `data-act`) et démarrage

Un `data-act="x"` utilisé dans le HTML généré doit avoir son `case 'x'` dans `app.js` (un test le vérifie).

## Publier une version

```
node tools/release.js 18   # index.html (?v=), sw.js (CACHE_VERSION) et js/core.js (APP_VERSION)
node tests/run.js          # vérifie aussi que les trois numéros concordent
```

Ajouter ensuite une entrée au journal ci-dessous, et tout déployer. Tout nouveau fichier à servir hors-ligne doit être ajouté à `ASSETS` dans `sw.js`.

## Données

`sanitize(raw)` est pure : elle valide n'importe quel objet (stockage ou import) sans modifier l'état. On adopte le résultat avec `applyData(next)`, qui met aussi à jour les exercices personnalisés.

## v18
- **sw.js** : réseau d'abord avec délai de 3,5 s (puis copie en cache : utile avec un signal faible en salle) ; pré-cache avec `cache: 'reload'` (plus de fichiers périmés issus du cache HTTP) ; repli sur `index.html` uniquement pour les navigations.
- **Tendinites** : l'encadré de prudence apparaît aussi sur la fiche de chaque exercice (sélecteur, favoris, planning) ; plus de hausse de charge automatique pour ces exercices ; historique en secondes (« 30 s ») pour les isométriques ; formulations moins affirmatives (« peut aider à calmer »).
- **Tests** : 47.

## v17
- **Calories** : à la fin d'une séance, un récapitulatif affiche les kcal estimées, la durée et les séries. Calcul par MET (kcal = MET × poids × heures) : 4,5 MET pour la musculation, 4,5 à 10 selon le cardio ; poids = dernière pesée (70 kg par défaut), durée réelle bornée par une estimation (séance oubliée ouverte). Enregistré dans `log.kcal` et `log.min`, visible dans l'historique et le calendrier, cumulé dans Statistiques.
- **Tendinites** : nouvelle catégorie de 21 exercices (coude, épaule, genou, Achille, hanche, ischios, fascia plantaire) : excentriques lents, isométriques et renforcement progressif, avec un encadré de prudence. 219 exercices au total.
- **Tests** : 45.

## v16
- **Exercices** : +49 (198 au total) dans toutes les catégories (variantes élastique/TRX/kettlebell, haltères, poids du corps, cardio extérieur).
- **Sauvegarde** : bandeau de rappel sur l'accueil (3 séances jamais sauvegardées, puis 5 nouvelles séances ou 30 jours) avec « Plus tard » (report 7 jours). Nouveaux réglages `lastExport`, `exportedLogs`, `backupSnooze`, remis à jour à l'export et à l'import.
- **tabata.html** : zoom autorisé ; polices Google mises en cache par le service worker (cache d'abord, mise à jour en arrière-plan).
- **sw.js** : une page d'erreur HTML n'est plus mise en cache pour une ressource non-navigation.
- **Minuteur de repos** : l'intervalle n'est créé qu'à la demande et arrêté ensuite.
- **CSS** : règles dupliquées fusionnées.
- **Tests** : 42 ; contrôle d'intégrité de tous les exercices (au lieu d'un nombre figé), rappel de sauvegarde, tabata et service worker.

## v15
- **Planifier** : dans l'aperçu d'une séance (calendrier), toucher un exercice ouvre sa fiche (schéma, vidéo, instructions) ; ‹ rouvre l'aperçu avec la date choisie.

## v14
- **Zoom** : `maximum-scale=1` retiré du viewport (le pincement redevient possible ; `touch-action: manipulation` empêche déjà le zoom au double-tap).
- **Import** : `sanitize` n'a plus d'effet de bord ; annuler un import ne touche à rien. Nouveau `applyData`.
- **Mise à jour pendant une séance** : le rechargement automatique est différé à la fin de la séance. Le minuteur de repos survit à un rechargement (il est sauvegardé) et se rattrape quand on revient dans l'appli.
- **Mensurations** : le vert (« ok ») dépend du type : baisse pour taille et hanches, hausse pour poitrine, bras et cuisse.
- **Records** : classés par 1RM estimé (formule d'Epley), charge max indiquée dessous ; 1RM estimé aussi dans l'onglet Progrès d'un exercice.
- **Sauvegarde** (export / import / tout effacer) regroupée avec les réglages, sur le tableau de bord.
- **Performance** : les vignettes SVG des exercices sont mises en cache par combinaison muscles / vue / cadrage.
- **Stockage** : demande `navigator.storage.persist()` au démarrage.
- **Réglages** : mention de la limite iOS sur les sons en arrière-plan.
- **Icône maskable** dédiée (`icon-maskable-512.png`, marge de sécurité) déclarée dans le manifeste.
- **Outils** : `tools/release.js` et 7 nouveaux tests (38 au total).

## v11 / v12 / v13
- **Première page** : le « Programme de la semaine » est retiré (le calendrier reste). « Programmer ma semaine » depuis la fiche d'un programme place toujours les séances dans le calendrier.
- **Planifier depuis le calendrier** : le choix de séance propose maintenant « ＋ Créer ma séance » (la séance créée est planifiée directement à la date choisie), puis « Mes séances », puis les programmes prêts à l'emploi.
- **Minuteur** : plus d'état « Terminé ». À la fin d'une série (mélodie, vibration, flash, notification) le compteur de séries augmente et le minuteur se relance à zéro, prêt pour la suivante. Le compteur s'affiche dans le titre (« Minuteur · 3 séries ») et sous le chrono en mode Minuteur ; le bouton ↻ le remet à zéro, modifier un réglage le conserve. Double-tap sur l'écran = démarrer / pause (hors chronomètre).
- **Séance en cours protégée** : lancer une autre séance demande confirmation, et « Abandonner la séance » (tableau de bord, liste, mode guidé) supprime le brouillon sans rien enregistrer.
- **Repos** : le minuteur de repos continue quand on ouvre une fiche exercice pendant la séance.
- **Charges du niveau Avancé** arrondies à de vrais paliers (35 kg au lieu de 34,5 kg).
- **Import sécurisé** : l'identifiant d'un exercice personnalisé doit être simple (lettres, chiffres, - et _) et ne pas reprendre celui d'un exercice intégré.
- **Sélecteur ⇄ fiche exercice** : un bouton ℹ️ sur chaque ligne du sélecteur ouvre la fiche (schéma, instructions, vidéo) sans perdre la sélection ni la place dans la liste. Depuis une fiche, « ＋ Ajouter à ma séance » (si tu composes une séance) ou « ＋ Ajouter à une séance » (nouvelle séance déjà garnie, ou ajout à la fin d'une de Mes séances, sans doublon).
- **v13 · Minuteur** : le double-tap démarre / met en pause même sur iPhone (deux « click » rapprochés, l'événement `dblclick` n'existe pas quand le zoom au double-tap est désactivé).
- **v13 · Planifier** : toucher un programme ou une de mes séances ouvre d'abord son contenu (exercices, séries × reps × kg, durée) ; « Planifier » confirme, « ‹ Retour » revient à la liste.
