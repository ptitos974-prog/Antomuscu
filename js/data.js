const MUSCLES = ['Poitrine', 'Dos', 'Épaules', 'Biceps', 'Triceps', 'Abdos', 'Jambes', 'Fessiers'];
const PLACES = ['Salle', 'Maison', 'Extérieur'];
const EQUIPMENTS = ['Sans équipement', 'Haltères', 'Barre', 'Machine', 'Poulie', 'Corde à sauter'];

// Exercices originaux (textes rédigés pour cette application)
const EXERCISES = [
  { id: 'dev-couche', name: 'Développé couché à la barre', muscle: 'Poitrine', place: 'Salle', equipment: 'Barre',
    steps: ['Allongez-vous sur le banc, pieds bien à plat au sol.', 'Saisissez la barre un peu plus large que les épaules.', 'Descendez la barre jusqu’au milieu de la poitrine.', 'Poussez vers le haut sans verrouiller les coudes.'] },
  { id: 'dev-incline', name: 'Développé incliné aux haltères', muscle: 'Poitrine', place: 'Salle', equipment: 'Haltères',
    steps: ['Réglez le banc à 30–45°.', 'Partez avec les haltères au niveau des épaules.', 'Poussez vers le haut en rapprochant légèrement les haltères.', 'Redescendez lentement sous contrôle.'] },
  { id: 'pompes', name: 'Pompes', muscle: 'Poitrine', place: 'Maison', equipment: 'Sans équipement',
    steps: ['Mains légèrement plus larges que les épaules, corps gainé.', 'Descendez la poitrine vers le sol.', 'Poussez pour revenir en haut sans cambrer le dos.'] },
  { id: 'tirage-vertical', name: 'Tirage vertical prise serrée', muscle: 'Dos', place: 'Salle', equipment: 'Poulie',
    steps: ['Asseyez-vous et bloquez les cuisses sous les coussins.', 'Tirez la barre vers le haut de la poitrine.', 'Serrez les omoplates puis remontez lentement.'] },
  { id: 'rowing-haltere', name: 'Rowing un bras', muscle: 'Dos', place: 'Maison', equipment: 'Haltères',
    steps: ['Un genou et une main sur un banc ou une chaise.', 'Tirez l’haltère vers la hanche, coude près du corps.', 'Redescendez complètement le bras.'] },
  { id: 'tractions', name: 'Tractions', muscle: 'Dos', place: 'Extérieur', equipment: 'Sans équipement',
    steps: ['Saisissez la barre, paumes vers l’avant.', 'Tirez jusqu’à passer le menton au-dessus de la barre.', 'Redescendez bras tendus, sans balancer.'] },
  { id: 'dev-militaire', name: 'Développé épaules aux haltères', muscle: 'Épaules', place: 'Maison', equipment: 'Haltères',
    steps: ['Assis ou debout, haltères à hauteur des oreilles.', 'Poussez au-dessus de la tête.', 'Redescendez sous contrôle.'] },
  { id: 'elev-lat', name: 'Élévations latérales', muscle: 'Épaules', place: 'Salle', equipment: 'Haltères',
    steps: ['Haltères le long du corps, coudes légèrement fléchis.', 'Montez les bras sur les côtés jusqu’à l’horizontale.', 'Redescendez lentement.'] },
  { id: 'curl', name: 'Curl biceps aux haltères', muscle: 'Biceps', place: 'Maison', equipment: 'Haltères',
    steps: ['Debout, coudes collés au corps.', 'Fléchissez les avant-bras en tournant les paumes vers le haut.', 'Redescendez sans balancer le buste.'] },
  { id: 'curl-barre', name: 'Curl à la barre', muscle: 'Biceps', place: 'Salle', equipment: 'Barre',
    steps: ['Prise en supination, largeur d’épaules.', 'Montez la barre vers les épaules.', 'Redescendez lentement.'] },
  { id: 'dips', name: 'Dips aux barres parallèles', muscle: 'Triceps', place: 'Salle', equipment: 'Machine',
    steps: ['Mains sur les barres, bras tendus.', 'Descendez jusqu’à ce que les coudes forment 90°.', 'Poussez pour remonter.'] },
  { id: 'ext-poulie', name: 'Extension triceps à la poulie', muscle: 'Triceps', place: 'Salle', equipment: 'Poulie',
    steps: ['Coudes collés, saisissez la corde ou la barre.', 'Poussez vers le bas jusqu’à l’extension complète.', 'Remontez en contrôlant.'] },
  { id: 'crunch', name: 'Crunch', muscle: 'Abdos', place: 'Maison', equipment: 'Sans équipement',
    steps: ['Allongé, genoux fléchis, mains près des tempes.', 'Enroulez le buste en contractant les abdos.', 'Redescendez sans relâcher complètement.'] },
  { id: 'gainage', name: 'Gainage planche', muscle: 'Abdos', place: 'Maison', equipment: 'Sans équipement',
    steps: ['Appui sur les avant-bras et la pointe des pieds.', 'Corps aligné, ventre contracté.', 'Tenez la position sans creuser le dos.'] },
  { id: 'squat', name: 'Squat', muscle: 'Jambes', place: 'Maison', equipment: 'Sans équipement',
    steps: ['Pieds largeur d’épaules.', 'Descendez en poussant les hanches vers l’arrière.', 'Remontez en poussant dans les talons.'] },
  { id: 'presse', name: 'Presse à cuisses', muscle: 'Jambes', place: 'Salle', equipment: 'Machine',
    steps: ['Dos bien calé, pieds sur la plateforme.', 'Descendez jusqu’à 90° aux genoux.', 'Poussez sans verrouiller les genoux.'] },
  { id: 'abduction', name: 'Abductions de la hanche à la machine', muscle: 'Fessiers', place: 'Salle', equipment: 'Machine',
    steps: ['Asseyez-vous et placez l’extérieur des cuisses contre les coussins.', 'Écartez les jambes en contrôlant le mouvement.', 'Revenez lentement.'] },
  { id: 'hip-thrust', name: 'Pont fessier', muscle: 'Fessiers', place: 'Maison', equipment: 'Sans équipement',
    steps: ['Dos au sol, genoux fléchis.', 'Poussez les hanches vers le haut en serrant les fessiers.', 'Redescendez sans poser complètement.'] },
  { id: 'corde', name: 'Corde à sauter', muscle: 'Jambes', place: 'Extérieur', equipment: 'Corde à sauter',
    steps: ['Poignets souples, petits sauts.', 'Gardez un rythme régulier.', 'Atterrissez sur l’avant du pied.'] },
];

const ex = (id, sets, reps, weight) => ({ id, sets, reps, weight });

const PLANS = [
  { id: 'push', name: 'Poitrine + Triceps', place: 'Salle', level: 'Débutant', items: [
    ex('dev-couche', 3, 12, 20), ex('dev-incline', 3, 12, 8), ex('dips', 3, 10, 0), ex('ext-poulie', 3, 12, 15)] },
  { id: 'pull', name: 'Dos + Biceps', place: 'Salle', level: 'Débutant', items: [
    ex('tirage-vertical', 3, 12, 25), ex('rowing-haltere', 3, 12, 10), ex('curl', 3, 12, 8), ex('curl-barre', 3, 10, 15)] },
  { id: 'legs', name: 'Jambes + Épaules', place: 'Salle', level: 'Intermédiaire', items: [
    ex('squat', 4, 15, 0), ex('presse', 3, 12, 60), ex('dev-militaire', 3, 12, 8), ex('elev-lat', 3, 15, 4)] },
  { id: 'home', name: 'Corps entier à la maison', place: 'Maison', level: 'Débutant', items: [
    ex('pompes', 3, 12, 0), ex('squat', 3, 15, 0), ex('crunch', 3, 20, 0), ex('gainage', 3, 1, 0), ex('hip-thrust', 3, 15, 0)] },
];

const getExercise = (id) => EXERCISES.find((e) => e.id === id);
