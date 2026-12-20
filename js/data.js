'use strict';

/* ==========================================================================
   Données : exercices, muscles, programmes.
   Tout le contenu est original. Ajoute tes exercices dans l'app (Exercices › Créer)
   ou ici dans EXERCISES.
   main = muscles principaux, sec = muscles secondaires (codes ci-dessous)
   ========================================================================== */

const PLACES = ['Salle', 'Maison', 'Extérieur'];
const EQUIPMENTS = ['Sans équipement', 'Haltères', 'Barre', 'Machine', 'Smith machine', 'Poulie', 'Kettlebell', 'Élastique', 'TRX', 'Corde à sauter'];

const ZONE_LABEL = {
    pecs: 'Grand pectoral', delts: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Avant-bras',
    abs: 'Droit de l’abdomen', obliques: 'Obliques', quads: 'Quadriceps', calves: 'Mollets', traps: 'Trapèzes',
    lats: 'Grand dorsal', lowback: 'Lombaires', glutes: 'Fessiers', hamstrings: 'Ischio-jambiers', adductors: 'Adducteurs'
};

// Filtres « muscles sollicités » (feuille Personnaliser)
const MUSCLE_FILTERS = {
    'Poitrine': ['pecs'], 'Dos': ['lats', 'traps', 'lowback'], 'Épaules': ['delts'], 'Biceps': ['biceps'],
    'Triceps': ['triceps'], 'Avant-bras': ['forearms'], 'Abdos': ['abs', 'obliques'],
    'Jambes': ['quads', 'hamstrings', 'calves', 'adductors'], 'Fessiers': ['glutes']
};

// Groupes pour l'anneau d'analyse
const ZONE_GROUP = {
    pecs: 'Poitrine', delts: 'Épaules', biceps: 'Bras', triceps: 'Bras', forearms: 'Bras', abs: 'Abdos', obliques: 'Abdos',
    quads: 'Jambes', hamstrings: 'Jambes', calves: 'Jambes', adductors: 'Jambes', traps: 'Dos', lats: 'Dos', lowback: 'Dos', glutes: 'Fessiers'
};
const GROUP_COLORS = { 'Poitrine': '#4FB3B0', 'Épaules': '#E8A03A', 'Bras': '#8CC152', 'Abdos': '#9B7EDE', 'Jambes': '#2F4A6D', 'Dos': '#5D9CEC', 'Fessiers': '#E9573F' };

// Catégories de la bibliothèque
const GROUPS = [
    { name: 'Poitrine', zones: ['pecs'] }, { name: 'Dos', zones: ['lats', 'traps'] }, { name: 'Épaules', zones: ['delts'] },
    { name: 'Bras', zones: ['biceps', 'triceps'] }, { name: 'Jambes', zones: ['quads', 'hamstrings'] },
    { name: 'Fessiers', zones: ['glutes'] }, { name: 'Abdos', zones: ['abs', 'obliques'] }, { name: 'Cardio', zones: ['quads', 'calves'] },
    { name: 'Tendinites', zones: ['forearms', 'delts'] }
];

// E(id, nom, catégorie, lieu, équipement, muscles principaux, secondaires, étapes séparées par |, options)
const E = (id, name, group, place, equipment, main, sec, steps, extra = {}) => ({
    id, name, group, place, equipment, main: main ? main.split(' ') : [], sec: sec ? sec.split(' ') : [],
    steps: steps.split('|'), type: 'force', ...extra
});
const CARDIO = (id, name, place, equipment, main, steps) => ({
    id, name, group: 'Cardio', place, equipment, main: main.split(' '), sec: [], steps: steps.split('|'), type: 'cardio'
});

const EXERCISES = [
    // ---------------- Poitrine ----------------
    E('dev-couche', 'Développé couché à la barre', 'Poitrine', 'Salle', 'Barre', 'pecs', 'delts triceps', 'Allongez-vous sur le banc, pieds à plat au sol.|Saisissez la barre un peu plus large que les épaules.|Descendez la barre au milieu de la poitrine.|Poussez vers le haut sans verrouiller les coudes.'),
    E('dev-couche-halteres', 'Développé couché aux haltères', 'Poitrine', 'Salle', 'Haltères', 'pecs', 'delts triceps', 'Allongé sur le banc, haltères au-dessus de la poitrine.|Descendez les haltères sur les côtés, coudes à environ 45°.|Poussez en rapprochant les haltères en haut.'),
    E('dev-incline', 'Développé incliné aux haltères', 'Poitrine', 'Salle', 'Haltères', 'pecs', 'delts triceps', 'Réglez le banc à 30–45°.|Partez avec les haltères au niveau des épaules.|Poussez en rapprochant légèrement les haltères.|Redescendez lentement sous contrôle.'),
    E('dev-incline-barre', 'Développé incliné à la barre', 'Poitrine', 'Salle', 'Barre', 'pecs', 'delts triceps', 'Réglez le banc à 30–45°.|Descendez la barre vers le haut de la poitrine.|Poussez en gardant les omoplates serrées.'),
    E('dev-decline', 'Développé décliné à la barre', 'Poitrine', 'Salle', 'Barre', 'pecs', 'triceps', 'Bloquez les jambes sur le banc décliné.|Descendez la barre vers le bas de la poitrine.|Poussez sans rebond.'),
    E('dev-smith', 'Développé couché à la Smith machine', 'Poitrine', 'Salle', 'Smith machine', 'pecs', 'delts triceps', 'Placez le banc sous la barre guidée, pieds au sol.|Décrochez la barre et descendez-la vers la poitrine.|Poussez, puis raccrochez la barre en fin de série.'),
    E('dev-machine', 'Développé pectoraux à la machine', 'Poitrine', 'Salle', 'Machine', 'pecs', 'delts triceps', 'Réglez le siège pour que les poignées soient à hauteur de poitrine.|Poussez les poignées devant vous sans décoller le dos.|Revenez lentement jusqu’à sentir l’étirement.'),
    E('dev-incline-machine', 'Développé incliné à la machine', 'Poitrine', 'Salle', 'Machine', 'pecs', 'delts triceps', 'Réglez le siège : poignées au niveau du haut de la poitrine.|Poussez vers l’avant et le haut.|Revenez sous contrôle.'),
    E('pec-deck', 'Pec deck (machine papillon)', 'Poitrine', 'Salle', 'Machine', 'pecs', 'delts', 'Asseyez-vous dos calé, avant-bras sur les appuis.|Rapprochez les bras devant la poitrine en serrant les pectoraux.|Écartez lentement sans dépasser la ligne des épaules.'),
    E('ecarte-poulie', 'Écarté aux poulies assis', 'Poitrine', 'Salle', 'Poulie', 'pecs', 'delts', 'Asseyez-vous, poignées à hauteur de poitrine, coudes légèrement fléchis.|Rapprochez les mains devant vous en serrant les pectoraux.|Revenez lentement, bras ouverts.'),
    E('croise-poulies', 'Croisé aux poulies vis-à-vis', 'Poitrine', 'Salle', 'Poulie', 'pecs', 'delts', 'Poulies hautes, un pas en avant, buste légèrement penché.|Ramenez les mains l’une vers l’autre devant le bas de la poitrine.|Revenez bras ouverts en contrôlant.'),
    E('ecarte-halteres', 'Écarté couché aux haltères', 'Poitrine', 'Salle', 'Haltères', 'pecs', 'delts', 'Allongé, haltères au-dessus de la poitrine, coudes légèrement fléchis.|Ouvrez les bras en arc de cercle jusqu’à sentir l’étirement.|Remontez en serrant les pectoraux.'),
    E('pullover', 'Pull-over à l’haltère', 'Poitrine', 'Salle', 'Haltères', 'pecs', 'lats triceps', 'Allongé en travers du banc, haltère à deux mains au-dessus de la poitrine.|Descendez l’haltère derrière la tête, bras presque tendus.|Ramenez-le au-dessus de la poitrine.'),
    E('pompes', 'Pompes', 'Poitrine', 'Maison', 'Sans équipement', 'pecs', 'triceps delts abs', 'Mains un peu plus larges que les épaules, corps gainé.|Descendez la poitrine vers le sol.|Poussez pour remonter sans cambrer le dos.'),
    E('pompes-genoux', 'Pompes sur les genoux', 'Poitrine', 'Maison', 'Sans équipement', 'pecs', 'triceps delts', 'Genoux au sol, corps aligné des genoux à la tête.|Descendez la poitrine vers le sol.|Poussez pour remonter.'),
    E('pompes-inclinees', 'Pompes mains surélevées', 'Poitrine', 'Maison', 'Sans équipement', 'pecs', 'triceps delts', 'Mains sur un banc ou une table solide.|Descendez la poitrine vers le support.|Poussez pour remonter, corps gainé.'),
    E('pompes-declinees', 'Pompes pieds surélevés', 'Poitrine', 'Maison', 'Sans équipement', 'pecs', 'delts triceps', 'Pieds sur un banc, mains au sol.|Descendez en gardant le corps droit.|Poussez sans cambrer.'),
    E('dips-pecs', 'Dips penchés (pectoraux)', 'Poitrine', 'Salle', 'Machine', 'pecs', 'triceps delts', 'Mains sur les barres, buste penché vers l’avant.|Descendez jusqu’à ce que les coudes soient à 90°.|Poussez pour remonter.'),
    E('dev-decline-halteres', 'Développé décliné aux haltères', 'Poitrine', 'Salle', 'Haltères', 'pecs', 'triceps delts', 'Allongé sur un banc décliné, haltères au-dessus du bas de la poitrine.|Descendez les haltères sur les côtés en contrôlant.|Poussez en rapprochant les haltères sans les cogner.'),
    E('ecarte-incline', 'Écarté incliné aux haltères', 'Poitrine', 'Salle', 'Haltères', 'pecs', 'delts', 'Banc incliné à 30°, haltères au-dessus de la poitrine, coudes légèrement fléchis.|Ouvrez les bras en arc de cercle jusqu’à sentir l’étirement.|Remontez en serrant le haut des pectoraux.'),
    E('svend-press', 'Svend press', 'Poitrine', 'Maison', 'Haltères', 'pecs', 'delts', 'Debout, un disque ou deux haltères serrés l’un contre l’autre devant la poitrine.|Poussez devant vous en comprimant fort les mains.|Revenez lentement sans relâcher la pression.'),
    E('dev-elastique', 'Développé pectoraux à l’élastique', 'Poitrine', 'Maison', 'Élastique', 'pecs', 'delts triceps', 'Élastique passé dans le dos, poignées à hauteur de poitrine.|Poussez les mains devant vous jusqu’à tendre les bras.|Revenez lentement en gardant la tension.'),
    E('pompes-archer', 'Pompes archer', 'Poitrine', 'Maison', 'Sans équipement', 'pecs', 'triceps delts abs', 'Mains très écartées, corps gainé.|Descendez en fléchissant un bras, l’autre reste tendu sur le côté.|Poussez pour remonter puis alternez.'),
    E('pompes-trx', 'Pompes au TRX', 'Poitrine', 'Maison', 'TRX', 'pecs', 'triceps delts abs', 'Mains dans les poignées, corps incliné et gainé.|Descendez la poitrine entre les poignées.|Poussez pour remonter sans cambrer.'),

    // ---------------- Dos ----------------
    E('tirage-vertical', 'Tirage vertical prise serrée', 'Dos', 'Salle', 'Poulie', 'lats', 'biceps traps', 'Asseyez-vous et bloquez les cuisses sous les coussins.|Tirez la barre vers le haut de la poitrine.|Serrez les omoplates puis remontez lentement.'),
    E('tirage-vertical-large', 'Tirage vertical prise large', 'Dos', 'Salle', 'Poulie', 'lats', 'biceps traps', 'Asseyez-vous, cuisses calées sous les coussins.|Tirez la barre vers le haut de la poitrine, coudes vers le bas.|Remontez bras tendus en contrôlant.'),
    E('tirage-horizontal', 'Tirage horizontal à la poulie basse', 'Dos', 'Salle', 'Poulie', 'lats traps', 'biceps', 'Assis, pieds calés, dos droit.|Tirez la poignée vers le nombril en serrant les omoplates.|Revenez bras tendus sans arrondir le dos.'),
    E('rowing-machine', 'Rowing à la machine (appui poitrine)', 'Dos', 'Salle', 'Machine', 'lats traps', 'biceps', 'Poitrine contre le support, mains sur les poignées.|Tirez les coudes vers l’arrière.|Revenez lentement.'),
    E('rowing-haltere', 'Rowing un bras', 'Dos', 'Maison', 'Haltères', 'lats', 'biceps traps', 'Un genou et une main sur un banc ou une chaise.|Tirez l’haltère vers la hanche, coude près du corps.|Redescendez complètement le bras.'),
    E('rowing-barre', 'Rowing à la barre', 'Dos', 'Salle', 'Barre', 'lats traps', 'biceps lowback', 'Buste penché à 45°, dos plat, barre sous les épaules.|Tirez la barre vers le nombril.|Redescendez sans arrondir le dos.'),
    E('rowing-t', 'Rowing barre en T', 'Dos', 'Salle', 'Barre', 'lats traps', 'biceps lowback', 'Debout penché, dos plat, poignées entre les jambes.|Tirez la barre vers la poitrine.|Redescendez sans arrondir le dos.'),
    E('rowing-smith', 'Rowing à la Smith machine', 'Dos', 'Salle', 'Smith machine', 'lats traps', 'biceps lowback', 'Buste penché, dos plat, barre guidée en mains.|Tirez vers le nombril.|Redescendez sous contrôle.'),
    E('tractions', 'Tractions', 'Dos', 'Extérieur', 'Sans équipement', 'lats', 'biceps forearms', 'Saisissez la barre, paumes vers l’avant.|Tirez jusqu’à passer le menton au-dessus de la barre.|Redescendez bras tendus, sans balancer.'),
    E('tractions-supination', 'Tractions prise supination', 'Dos', 'Extérieur', 'Sans équipement', 'lats biceps', 'forearms', 'Paumes vers vous, mains écartées largeur d’épaules.|Tirez jusqu’à passer le menton au-dessus de la barre.|Redescendez lentement.'),
    E('tractions-assistees', 'Tractions à la machine assistée', 'Dos', 'Salle', 'Machine', 'lats', 'biceps', 'Choisissez une assistance adaptée, genoux sur le coussin.|Tirez les coudes vers le bas jusqu’au menton.|Remontez lentement.'),
    E('pullover-poulie', 'Pull-over à la poulie haute', 'Dos', 'Salle', 'Poulie', 'lats', 'triceps', 'Face à la poulie haute, bras presque tendus.|Tirez la barre vers les cuisses en gardant les bras tendus.|Remontez lentement.'),
    E('souleve-terre', 'Soulevé de terre', 'Dos', 'Salle', 'Barre', 'lowback glutes hamstrings', 'traps quads forearms', 'Barre au-dessus du milieu des pieds, dos plat.|Poussez dans le sol en gardant la barre collée aux jambes.|Verrouillez les hanches en haut, puis redescendez en contrôlant.'),
    E('hyperextension', 'Extension lombaire (chaise romaine)', 'Dos', 'Salle', 'Machine', 'lowback', 'glutes hamstrings', 'Hanches sur le support, chevilles calées.|Descendez le buste en gardant le dos droit.|Remontez jusqu’à l’alignement du corps, sans cambrer.'),
    E('good-morning', 'Good morning à la barre', 'Dos', 'Salle', 'Barre', 'lowback hamstrings', 'glutes', 'Barre sur les trapèzes, genoux légèrement fléchis.|Penchez le buste en reculant les hanches, dos plat.|Remontez en poussant les hanches vers l’avant.'),
    E('shrug-halteres', 'Shrugs aux haltères', 'Dos', 'Salle', 'Haltères', 'traps', 'forearms', 'Debout, haltères le long du corps.|Montez les épaules vers les oreilles.|Redescendez sans rouler les épaules.'),
    E('shrug-barre', 'Shrugs à la barre', 'Dos', 'Salle', 'Barre', 'traps', 'forearms', 'Barre devant les cuisses, bras tendus.|Haussez les épaules verticalement.|Redescendez lentement.'),
    E('superman', 'Superman au sol', 'Dos', 'Maison', 'Sans équipement', 'lowback', 'glutes', 'Allongé sur le ventre, bras tendus devant.|Décollez bras et jambes en même temps.|Tenez 1 seconde puis relâchez.'),
    E('rowing-trx', 'Rowing au TRX', 'Dos', 'Maison', 'TRX', 'lats traps', 'biceps', 'Saisissez les poignées, corps incliné vers l’arrière.|Tirez la poitrine vers les mains.|Redescendez bras tendus.'),
    E('rowing-elastique', 'Tirage horizontal à l’élastique', 'Dos', 'Maison', 'Élastique', 'lats traps', 'biceps', 'Assis, élastique autour des pieds.|Tirez les mains vers le ventre, omoplates serrées.|Revenez lentement.'),
    E('tirage-vertical-neutre', 'Tirage vertical prise neutre', 'Dos', 'Salle', 'Poulie', 'lats', 'biceps traps', 'Asseyez-vous, cuisses calées, poignée à prise neutre.|Tirez les coudes vers les côtés du buste.|Remontez bras tendus en contrôlant.'),
    E('tirage-un-bras-poulie', 'Tirage un bras à la poulie', 'Dos', 'Salle', 'Poulie', 'lats', 'biceps traps', 'Face à la poulie haute, une main sur la poignée.|Tirez le coude vers la hanche sans tourner le buste.|Remontez lentement.'),
    E('rowing-pendlay', 'Rowing Pendlay', 'Dos', 'Salle', 'Barre', 'lats traps', 'lowback biceps', 'Buste parallèle au sol, dos plat, barre posée au sol.|Tirez la barre vers le bas de la poitrine de façon explosive.|Reposez la barre au sol entre chaque répétition.'),
    E('rowing-halteres-banc', 'Rowing haltères buste appuyé', 'Dos', 'Salle', 'Haltères', 'lats traps', 'biceps', 'Allongé sur le ventre sur un banc incliné, haltères pendants.|Tirez les coudes vers l’arrière en serrant les omoplates.|Redescendez bras tendus.'),
    E('rack-pull', 'Rack pull', 'Dos', 'Salle', 'Barre', 'lowback traps', 'glutes hamstrings forearms', 'Barre posée sur les supports à hauteur de genoux, dos plat.|Redressez-vous en poussant les hanches vers l’avant.|Redescendez la barre sous contrôle.'),
    E('tractions-australiennes', 'Tractions australiennes', 'Dos', 'Maison', 'Sans équipement', 'lats traps', 'biceps abs', 'Allongé sous une barre basse ou une table solide, mains en haut.|Corps aligné, tirez la poitrine vers la barre.|Redescendez bras tendus.'),
    E('bird-dog', 'Bird dog', 'Dos', 'Maison', 'Sans équipement', 'lowback', 'glutes abs', 'À quatre pattes, dos plat.|Tendez un bras et la jambe opposée à l’horizontale.|Revenez en contrôlant puis alternez.'),

    // ---------------- Épaules ----------------
    E('dev-militaire', 'Développé épaules aux haltères', 'Épaules', 'Maison', 'Haltères', 'delts', 'triceps', 'Assis ou debout, haltères à hauteur des oreilles.|Poussez au-dessus de la tête.|Redescendez sous contrôle.'),
    E('dev-epaules-barre', 'Développé militaire à la barre', 'Épaules', 'Salle', 'Barre', 'delts', 'triceps traps', 'Barre à hauteur de clavicules, ventre gainé.|Poussez au-dessus de la tête.|Redescendez devant le menton.'),
    E('dev-epaules-machine', 'Développé épaules à la machine', 'Épaules', 'Salle', 'Machine', 'delts', 'triceps', 'Réglez le siège : poignées à hauteur des épaules.|Poussez vers le haut sans cambrer.|Redescendez lentement.'),
    E('dev-smith-epaules', 'Développé épaules à la Smith machine', 'Épaules', 'Salle', 'Smith machine', 'delts', 'triceps', 'Assis, barre guidée devant le visage.|Poussez vers le haut.|Redescendez jusqu’au menton.'),
    E('dev-arnold', 'Développé Arnold', 'Épaules', 'Salle', 'Haltères', 'delts', 'triceps', 'Haltères devant la poitrine, paumes vers vous.|Montez en tournant les paumes vers l’avant.|Redescendez en inversant la rotation.'),
    E('elev-lat', 'Élévations latérales', 'Épaules', 'Salle', 'Haltères', 'delts', '', 'Haltères le long du corps, coudes légèrement fléchis.|Montez les bras sur les côtés jusqu’à l’horizontale.|Redescendez lentement.'),
    E('elev-lat-poulie', 'Élévation latérale à la poulie', 'Épaules', 'Salle', 'Poulie', 'delts', '', 'Poulie basse, main opposée, coude légèrement fléchi.|Montez le bras sur le côté jusqu’à l’horizontale.|Redescendez lentement.'),
    E('elev-lat-machine', 'Élévation latérale à la machine', 'Épaules', 'Salle', 'Machine', 'delts', '', 'Coudes sous les coussins.|Écartez les bras jusqu’à l’horizontale.|Revenez lentement.'),
    E('elev-front', 'Élévation frontale aux haltères', 'Épaules', 'Salle', 'Haltères', 'delts', 'pecs', 'Haltères devant les cuisses.|Montez un bras tendu jusqu’à hauteur d’épaule.|Redescendez en contrôlant.'),
    E('oiseau', 'Oiseau aux haltères (buste penché)', 'Épaules', 'Salle', 'Haltères', 'delts', 'traps', 'Buste penché, dos plat, haltères sous la poitrine.|Écartez les bras sur les côtés.|Redescendez lentement.'),
    E('reverse-pec-deck', 'Pec deck inversé (arrière d’épaule)', 'Épaules', 'Salle', 'Machine', 'delts', 'traps', 'Face au dossier, poignées devant vous.|Écartez les bras vers l’arrière.|Revenez sous contrôle.'),
    E('face-pull', 'Tirage visage à la poulie', 'Épaules', 'Salle', 'Poulie', 'delts', 'traps', 'Poulie haute, corde en main, pas en arrière.|Tirez la corde vers le visage, coudes hauts.|Revenez doucement.'),
    E('tirage-menton', 'Tirage menton à la barre', 'Épaules', 'Salle', 'Barre', 'delts traps', 'biceps', 'Barre devant les cuisses, prise un peu plus étroite que les épaules.|Montez la barre le long du corps jusqu’au menton, coudes hauts.|Redescendez lentement.'),
    E('pompes-pike', 'Pompes pike (épaules)', 'Épaules', 'Maison', 'Sans équipement', 'delts', 'triceps', 'Hanches hautes, en V inversé.|Fléchissez les coudes pour approcher la tête du sol.|Poussez pour remonter.'),
    E('rotation-externe', 'Rotations externes à l’élastique', 'Épaules', 'Maison', 'Élastique', 'delts', '', 'Coude collé au corps, élastique en main.|Écartez l’avant-bras vers l’extérieur.|Revenez lentement.'),
    E('elev-lat-elastique', 'Élévations latérales à l’élastique', 'Épaules', 'Maison', 'Élastique', 'delts', '', 'Debout sur l’élastique, mains le long du corps.|Montez les bras sur les côtés jusqu’à l’horizontale.|Redescendez lentement.'),
    E('oiseau-poulie', 'Oiseau aux poulies', 'Épaules', 'Salle', 'Poulie', 'delts', 'traps', 'Poulies hautes croisées, une poignée dans chaque main.|Écartez les bras vers l’arrière, coudes légèrement fléchis.|Revenez sous contrôle.'),
    E('dev-kettlebell', 'Développé épaules au kettlebell', 'Épaules', 'Maison', 'Kettlebell', 'delts', 'triceps abs', 'Kettlebell au niveau de l’épaule, ventre gainé.|Poussez au-dessus de la tête, bras près de l’oreille.|Redescendez en contrôlant.'),
    E('landmine-press', 'Landmine press', 'Épaules', 'Salle', 'Barre', 'delts', 'pecs triceps', 'Une extrémité de la barre calée dans un coin, l’autre à l’épaule.|Poussez vers l’avant et le haut jusqu’à tendre le bras.|Revenez lentement.'),
    E('y-raise', 'Élévations en Y', 'Épaules', 'Maison', 'Haltères', 'delts traps', '', 'Buste penché, haltères légers sous la poitrine.|Montez les bras en Y, pouces vers le haut.|Redescendez lentement.'),

    // ---------------- Bras ----------------
    E('curl', 'Curl biceps aux haltères', 'Bras', 'Maison', 'Haltères', 'biceps', 'forearms', 'Debout, coudes collés au corps.|Fléchissez les avant-bras en tournant les paumes vers le haut.|Redescendez sans balancer le buste.'),
    E('curl-barre', 'Curl à la barre', 'Bras', 'Salle', 'Barre', 'biceps', 'forearms', 'Prise en supination, largeur d’épaules.|Montez la barre vers les épaules.|Redescendez lentement.'),
    E('curl-marteau', 'Curl marteau', 'Bras', 'Maison', 'Haltères', 'biceps forearms', '', 'Haltères en prise neutre (paumes face à face).|Montez les haltères sans bouger les coudes.|Redescendez lentement.'),
    E('curl-incline', 'Curl incliné aux haltères', 'Bras', 'Salle', 'Haltères', 'biceps', 'forearms', 'Assis sur un banc incliné, bras pendants.|Fléchissez les avant-bras sans avancer les coudes.|Redescendez complètement.'),
    E('curl-concentre', 'Curl concentré', 'Bras', 'Salle', 'Haltères', 'biceps', '', 'Assis, coude contre l’intérieur de la cuisse.|Montez l’haltère vers l’épaule.|Redescendez lentement.'),
    E('curl-pupitre', 'Curl au pupitre (barre EZ)', 'Bras', 'Salle', 'Barre', 'biceps', 'forearms', 'Bras posés sur le pupitre.|Montez la barre vers les épaules.|Redescendez sans verrouiller le coude.'),
    E('curl-pupitre-machine', 'Curl pupitre à la machine', 'Bras', 'Salle', 'Machine', 'biceps', '', 'Réglez le siège, bras sur le coussin.|Fléchissez les bras.|Revenez lentement.'),
    E('curl-poulie', 'Curl à la poulie basse', 'Bras', 'Salle', 'Poulie', 'biceps', 'forearms', 'Face à la poulie basse, coudes collés.|Montez la barre vers les épaules.|Redescendez en gardant la tension.'),
    E('curl-elastique', 'Curl à l’élastique', 'Bras', 'Maison', 'Élastique', 'biceps', '', 'Pieds sur l’élastique.|Fléchissez les avant-bras.|Revenez lentement.'),
    E('curl-inverse', 'Curl inversé (avant-bras)', 'Bras', 'Salle', 'Barre', 'forearms biceps', '', 'Prise en pronation (paumes vers le bas).|Montez la barre sans bouger les coudes.|Redescendez lentement.'),
    E('flexion-poignets', 'Flexion des poignets', 'Bras', 'Salle', 'Haltères', 'forearms', '', 'Avant-bras sur un banc, paumes vers le haut.|Fléchissez les poignets pour monter l’haltère.|Redescendez lentement.'),
    E('extension-poignets', 'Extension des poignets', 'Bras', 'Salle', 'Haltères', 'forearms', '', 'Avant-bras sur un banc, paumes vers le bas.|Relevez les poignets.|Redescendez lentement.'),
    E('farmer', 'Marche du fermier', 'Bras', 'Salle', 'Haltères', 'forearms traps', 'abs', 'Haltères lourds dans chaque main, dos droit.|Marchez à petits pas, épaules basses.|Posez les haltères en fin de série.', { unit: 's' }),
    E('dips', 'Dips aux barres parallèles', 'Bras', 'Salle', 'Machine', 'triceps', 'pecs delts', 'Mains sur les barres, bras tendus.|Descendez jusqu’à 90° aux coudes.|Poussez pour remonter.'),
    E('dips-banc', 'Dips sur banc', 'Bras', 'Maison', 'Sans équipement', 'triceps', 'pecs delts', 'Mains sur un banc derrière vous, jambes tendues.|Descendez les fessiers en pliant les coudes.|Poussez pour remonter.'),
    E('dips-machine', 'Dips à la machine', 'Bras', 'Salle', 'Machine', 'triceps', 'pecs', 'Réglez le siège, mains sur les poignées.|Poussez vers le bas.|Remontez lentement.'),
    E('ext-poulie', 'Extension triceps à la poulie', 'Bras', 'Salle', 'Poulie', 'triceps', '', 'Coudes collés, saisissez la barre.|Poussez vers le bas jusqu’à l’extension complète.|Remontez en contrôlant.'),
    E('ext-corde', 'Extension triceps à la corde', 'Bras', 'Salle', 'Poulie', 'triceps', '', 'Coudes collés, corde en mains.|Poussez vers le bas en écartant la corde en bas.|Remontez en contrôlant.'),
    E('ext-poulie-haute', 'Extension triceps nuque à la poulie', 'Bras', 'Salle', 'Poulie', 'triceps', '', 'Dos à la poulie haute, corde derrière la tête.|Étendez les bras vers l’avant.|Revenez lentement.'),
    E('ext-triceps-haltere', 'Extension triceps à l’haltère', 'Bras', 'Maison', 'Haltères', 'triceps', '', 'Haltère à deux mains au-dessus de la tête.|Fléchissez les coudes pour descendre derrière la tête.|Étendez les bras pour remonter.'),
    E('ext-triceps-machine', 'Extension triceps à la machine', 'Bras', 'Salle', 'Machine', 'triceps', '', 'Coudes sur le support.|Étendez les bras.|Revenez lentement.'),
    E('barre-front', 'Barre au front (EZ)', 'Bras', 'Salle', 'Barre', 'triceps', '', 'Allongé, barre au-dessus de la poitrine.|Fléchissez les coudes pour amener la barre vers le front.|Étendez les bras.'),
    E('kickback-triceps', 'Kickback triceps', 'Bras', 'Maison', 'Haltères', 'triceps', '', 'Buste penché, coude collé au corps.|Étendez l’avant-bras vers l’arrière.|Revenez lentement.'),
    E('pompes-diamant', 'Pompes diamant', 'Bras', 'Maison', 'Sans équipement', 'triceps', 'pecs', 'Mains rapprochées sous la poitrine, pouces et index en losange.|Descendez le buste.|Poussez pour remonter.'),
    E('dev-serre', 'Développé couché prise serrée', 'Bras', 'Salle', 'Barre', 'triceps', 'pecs delts', 'Mains écartées largeur d’épaules.|Descendez la barre vers le bas de la poitrine, coudes serrés.|Poussez pour remonter.'),
    E('curl-spider', 'Curl araignée', 'Bras', 'Salle', 'Haltères', 'biceps', 'forearms', 'Allongé sur le ventre sur un banc incliné, bras pendants.|Fléchissez les avant-bras sans bouger les coudes.|Redescendez lentement jusqu’à l’extension.'),
    E('curl-zottman', 'Curl Zottman', 'Bras', 'Salle', 'Haltères', 'biceps forearms', '', 'Montez les haltères paumes vers le haut.|En haut, tournez les poignets paumes vers le bas.|Redescendez lentement dans cette position.'),
    E('curl-trx', 'Curl au TRX', 'Bras', 'Maison', 'TRX', 'biceps', 'forearms', 'Face aux poignées, corps incliné vers l’arrière, bras tendus.|Fléchissez les coudes pour amener les mains près du front.|Redescendez lentement.'),
    E('ext-triceps-elastique', 'Extension triceps à l’élastique', 'Bras', 'Maison', 'Élastique', 'triceps', '', 'Élastique fixé en hauteur, coudes collés au corps.|Poussez les mains vers le bas jusqu’à tendre les bras.|Remontez en contrôlant.'),
    E('ext-triceps-allonge', 'Extension triceps allongé aux haltères', 'Bras', 'Salle', 'Haltères', 'triceps', '', 'Allongé sur un banc, haltères bras tendus au-dessus de la poitrine.|Fléchissez les coudes pour descendre près des tempes.|Étendez les bras sans bouger les coudes.'),
    E('ext-triceps-trx', 'Extension triceps au TRX', 'Bras', 'Maison', 'TRX', 'triceps', 'abs', 'Face aux poignées, corps incliné vers l’avant, bras tendus.|Fléchissez les coudes pour descendre le front entre les mains.|Poussez pour revenir.'),

    // ---------------- Jambes ----------------
    E('squat', 'Squat', 'Jambes', 'Maison', 'Sans équipement', 'quads glutes', 'hamstrings', 'Pieds largeur d’épaules.|Descendez en poussant les hanches vers l’arrière.|Remontez en poussant dans les talons.'),
    E('squat-barre', 'Squat à la barre', 'Jambes', 'Salle', 'Barre', 'quads glutes', 'hamstrings lowback', 'Barre sur les trapèzes, pieds largeur d’épaules.|Descendez en gardant le dos droit, genoux dans l’axe des pieds.|Remontez en poussant dans les talons.'),
    E('squat-goblet', 'Squat goblet', 'Jambes', 'Salle', 'Kettlebell', 'quads glutes', 'abs', 'Tenez un kettlebell ou un haltère contre la poitrine.|Descendez en gardant le buste droit.|Remontez en poussant dans les talons.'),
    E('squat-smith', 'Squat à la Smith machine', 'Jambes', 'Salle', 'Smith machine', 'quads glutes', 'hamstrings', 'Pieds légèrement devant la barre.|Descendez jusqu’à 90° aux genoux.|Poussez pour remonter.'),
    E('squat-bulgare', 'Squat bulgare', 'Jambes', 'Salle', 'Haltères', 'quads glutes', 'hamstrings', 'Pied arrière posé sur un banc.|Descendez le genou arrière vers le sol.|Poussez dans le pied avant pour remonter.'),
    E('hack-squat', 'Hack squat à la machine', 'Jambes', 'Salle', 'Machine', 'quads', 'glutes', 'Dos et épaules calés, pieds sur la plateforme.|Descendez jusqu’à 90°.|Poussez sans verrouiller les genoux.'),
    E('presse', 'Presse à cuisses', 'Jambes', 'Salle', 'Machine', 'quads', 'glutes', 'Dos bien calé, pieds sur la plateforme.|Descendez jusqu’à 90° aux genoux.|Poussez sans verrouiller les genoux.'),
    E('presse-horizontale', 'Presse horizontale', 'Jambes', 'Salle', 'Machine', 'quads glutes', 'hamstrings', 'Assis, pieds sur la plateforme largeur d’épaules.|Fléchissez les genoux vers la poitrine.|Poussez sans verrouiller.'),
    E('leg-extension', 'Leg extension', 'Jambes', 'Salle', 'Machine', 'quads', '', 'Assis, coussin sur le bas des tibias.|Étendez les jambes.|Redescendez lentement.'),
    E('leg-curl-assis', 'Leg curl assis', 'Jambes', 'Salle', 'Machine', 'hamstrings', 'calves', 'Assis, coussin derrière les chevilles.|Fléchissez les genoux vers l’arrière.|Revenez lentement.'),
    E('leg-curl-allonge', 'Leg curl allongé', 'Jambes', 'Salle', 'Machine', 'hamstrings', 'calves', 'Allongé sur le ventre, coussin derrière les chevilles.|Montez les talons vers les fessiers.|Redescendez lentement.'),
    E('fentes', 'Fentes', 'Jambes', 'Maison', 'Haltères', 'quads glutes', 'hamstrings', 'Un grand pas en avant, haltères le long du corps.|Descendez le genou arrière vers le sol.|Poussez dans le pied avant pour revenir.'),
    E('fentes-marchees', 'Fentes marchées', 'Jambes', 'Maison', 'Haltères', 'quads glutes', 'hamstrings', 'Faites un grand pas en avant et descendez.|Poussez et amenez l’autre jambe devant.|Alternez en marchant.'),
    E('fentes-arriere', 'Fentes arrière', 'Jambes', 'Maison', 'Sans équipement', 'quads glutes', 'hamstrings', 'Reculez une jambe et descendez le genou vers le sol.|Revenez à la position de départ.|Alternez.'),
    E('step-up', 'Montées sur banc', 'Jambes', 'Salle', 'Haltères', 'quads glutes', 'calves', 'Un pied sur le banc.|Montez en poussant sur la jambe d’appui.|Redescendez en contrôlant.'),
    E('souleve-roumain', 'Soulevé de terre jambes tendues', 'Jambes', 'Salle', 'Barre', 'hamstrings glutes', 'lowback', 'Barre devant les cuisses, genoux légèrement fléchis.|Penchez le buste en reculant les hanches, dos plat.|Remontez en serrant les fessiers.'),
    E('souleve-roumain-halteres', 'Soulevé de terre roumain aux haltères', 'Jambes', 'Maison', 'Haltères', 'hamstrings glutes', 'lowback', 'Haltères devant les cuisses, genoux légèrement fléchis.|Reculez les hanches, dos plat.|Remontez en serrant les fessiers.'),
    E('souleve-sumo', 'Soulevé de terre sumo', 'Jambes', 'Salle', 'Barre', 'quads glutes hamstrings', 'adductors lowback', 'Pieds écartés, pointes vers l’extérieur.|Saisissez la barre entre les jambes, dos plat.|Poussez dans le sol pour vous redresser.'),
    E('mollets', 'Extensions mollets debout', 'Jambes', 'Maison', 'Sans équipement', 'calves', '', 'Debout sur le bord d’une marche.|Montez sur la pointe des pieds.|Redescendez lentement.'),
    E('mollets-machine', 'Mollets debout à la machine', 'Jambes', 'Salle', 'Machine', 'calves', '', 'Épaules sous les coussins, pointes de pieds sur la plateforme.|Montez sur la pointe des pieds.|Redescendez en étirant.'),
    E('mollets-assis', 'Mollets assis à la machine', 'Jambes', 'Salle', 'Machine', 'calves', '', 'Genoux sous le coussin.|Montez les talons.|Redescendez lentement.'),
    E('mollets-presse', 'Mollets à la presse', 'Jambes', 'Salle', 'Machine', 'calves', '', 'Pointes de pieds en bas de la plateforme.|Poussez sur les orteils.|Revenez en étirant.'),
    E('adducteurs', 'Adducteurs à la machine', 'Jambes', 'Salle', 'Machine', 'adductors', '', 'Asseyez-vous, intérieur des cuisses contre les coussins.|Rapprochez les jambes.|Revenez lentement.'),
    E('squat-saute', 'Squats sautés', 'Jambes', 'Maison', 'Sans équipement', 'quads glutes', 'calves hamstrings', 'Descendez en squat.|Sautez de façon explosive.|Réceptionnez en souplesse.'),
    E('chaise-murale', 'Chaise murale', 'Jambes', 'Maison', 'Sans équipement', 'quads', 'glutes', 'Dos au mur, cuisses à l’horizontale.|Tenez la position.|Respirez calmement.', { unit: 's' }),
    E('nordic-curl', 'Nordic curl', 'Jambes', 'Maison', 'Sans équipement', 'hamstrings', 'glutes', 'À genoux, chevilles calées.|Descendez le buste le plus lentement possible.|Remontez avec l’aide des mains si besoin.'),
    E('leg-curl-serviette', 'Leg curl au sol (serviette)', 'Jambes', 'Maison', 'Sans équipement', 'hamstrings', 'glutes', 'Allongé sur le dos, talons sur une serviette.|Montez les hanches.|Glissez les talons vers les fessiers.'),
    E('squat-frontal', 'Squat avant', 'Jambes', 'Salle', 'Barre', 'quads', 'glutes abs lowback', 'Barre sur le haut des épaules devant, coudes hauts.|Descendez en gardant le buste très droit.|Remontez en poussant dans tout le pied.'),
    E('squat-box', 'Squat sur box', 'Jambes', 'Salle', 'Barre', 'quads glutes', 'hamstrings lowback', 'Barre sur les trapèzes, un box derrière vous.|Asseyez-vous dessus en reculant les hanches, sans vous relâcher.|Remontez en poussant dans les talons.'),
    E('fentes-laterales', 'Fentes latérales', 'Jambes', 'Maison', 'Haltères', 'quads glutes', 'adductors hamstrings', 'Grand pas sur le côté, jambe d’appui fléchie, l’autre tendue.|Poussez sur la jambe fléchie pour revenir.|Alternez les côtés.'),
    E('cossack-squat', 'Squat cosaque', 'Jambes', 'Maison', 'Sans équipement', 'adductors glutes', 'quads hamstrings', 'Pieds très écartés, pointes vers l’extérieur.|Descendez sur une jambe en gardant l’autre tendue.|Remontez puis passez de l’autre côté.'),
    E('souleve-unijambiste', 'Soulevé de terre unijambiste', 'Jambes', 'Maison', 'Haltères', 'hamstrings glutes', 'lowback', 'Un haltère dans la main, sur une jambe légèrement fléchie.|Penchez le buste en envoyant l’autre jambe vers l’arrière.|Remontez en serrant le fessier.'),
    E('fentes-sautees', 'Fentes sautées', 'Jambes', 'Maison', 'Sans équipement', 'quads glutes', 'calves hamstrings', 'Position de fente, buste droit.|Sautez en inversant les jambes en l’air.|Réceptionnez en souplesse et enchaînez.'),
    E('mollets-unijambiste', 'Mollets unijambistes', 'Jambes', 'Maison', 'Sans équipement', 'calves', '', 'Sur une jambe, pointe du pied au bord d’une marche.|Montez le plus haut possible.|Redescendez en étirant le mollet.'),

    // ---------------- Fessiers ----------------
    E('abduction', 'Abductions de la hanche à la machine', 'Fessiers', 'Salle', 'Machine', 'glutes', '', 'Asseyez-vous, l’extérieur des cuisses contre les coussins.|Écartez les jambes en contrôlant.|Revenez lentement.'),
    E('hip-thrust', 'Pont fessier', 'Fessiers', 'Maison', 'Sans équipement', 'glutes', 'hamstrings', 'Dos au sol, genoux fléchis.|Poussez les hanches vers le haut en serrant les fessiers.|Redescendez sans poser complètement.'),
    E('hip-thrust-barre', 'Hip thrust à la barre', 'Fessiers', 'Salle', 'Barre', 'glutes', 'hamstrings', 'Haut du dos sur un banc, barre sur les hanches.|Poussez les hanches vers le haut.|Redescendez sans poser.'),
    E('hip-thrust-machine', 'Hip thrust à la machine', 'Fessiers', 'Salle', 'Machine', 'glutes', 'hamstrings', 'Assis, dos contre le support.|Poussez les hanches vers le haut.|Redescendez lentement.'),
    E('kickback', 'Kickback fessier à la poulie', 'Fessiers', 'Salle', 'Poulie', 'glutes', 'hamstrings', 'Sangle à la cheville, mains sur la machine.|Poussez la jambe en arrière, tendue.|Revenez sans lâcher la tension.'),
    E('kickback-machine', 'Kickback fessier à la machine', 'Fessiers', 'Salle', 'Machine', 'glutes', 'hamstrings', 'Appuyez-vous sur la machine.|Poussez la jambe vers l’arrière.|Revenez lentement.'),
    E('donkey-kick', 'Donkey kick', 'Fessiers', 'Maison', 'Sans équipement', 'glutes', 'hamstrings', 'À quatre pattes.|Montez un talon vers le plafond.|Redescendez sans poser le genou.'),
    E('fire-hydrant', 'Fire hydrant', 'Fessiers', 'Maison', 'Sans équipement', 'glutes', '', 'À quatre pattes.|Écartez le genou sur le côté.|Revenez lentement.'),
    E('marche-laterale', 'Marche latérale à l’élastique', 'Fessiers', 'Maison', 'Élastique', 'glutes', '', 'Élastique au-dessus des genoux.|Faites des pas latéraux en gardant la tension.|Alternez les côtés.'),
    E('pont-unijambiste', 'Pont fessier unijambiste', 'Fessiers', 'Maison', 'Sans équipement', 'glutes', 'hamstrings', 'Une jambe tendue, l’autre pied au sol.|Montez les hanches.|Redescendez lentement.'),
    E('squat-sumo', 'Squat sumo à l’haltère', 'Fessiers', 'Maison', 'Haltères', 'glutes quads', 'adductors', 'Pieds très écartés, pointes vers l’extérieur.|Haltère tenu entre les jambes.|Descendez puis remontez.'),
    E('kettlebell-swing', 'Kettlebell swing', 'Fessiers', 'Salle', 'Kettlebell', 'glutes hamstrings', 'lowback delts', 'Pieds largeur d’épaules.|Balancez le kettlebell entre les jambes.|Poussez les hanches pour le projeter à hauteur de poitrine.'),
    E('abduction-poulie', 'Abduction de hanche à la poulie', 'Fessiers', 'Salle', 'Poulie', 'glutes', '', 'Sangle à la cheville, poulie basse, appui sur la machine.|Écartez la jambe sur le côté sans pencher le buste.|Revenez lentement.'),
    E('clamshell', 'Clamshell à l’élastique', 'Fessiers', 'Maison', 'Élastique', 'glutes', '', 'Allongé sur le côté, genoux fléchis, élastique autour des cuisses.|Ouvrez le genou du haut sans bouger le bassin.|Refermez lentement.'),
    E('pont-elastique', 'Pont fessier avec élastique', 'Fessiers', 'Maison', 'Élastique', 'glutes', 'hamstrings', 'Dos au sol, élastique au-dessus des genoux.|Montez les hanches en gardant les genoux écartés.|Redescendez sans poser complètement.'),
    E('frog-pump', 'Frog pump', 'Fessiers', 'Maison', 'Sans équipement', 'glutes', 'adductors', 'Dos au sol, plantes des pieds jointes, genoux ouverts.|Montez les hanches en serrant les fessiers.|Redescendez sans poser complètement.'),
    E('souleve-sumo-kettlebell', 'Soulevé sumo au kettlebell', 'Fessiers', 'Maison', 'Kettlebell', 'glutes quads', 'hamstrings adductors', 'Pieds écartés, kettlebell tenu à deux mains entre les jambes.|Poussez dans le sol en gardant le dos plat.|Verrouillez les hanches en haut puis redescendez.'),

    // ---------------- Abdos ----------------
    E('crunch', 'Crunch', 'Abdos', 'Maison', 'Sans équipement', 'abs', 'obliques', 'Allongé, genoux fléchis, mains près des tempes.|Enroulez le buste en contractant les abdos.|Redescendez sans relâcher complètement.'),
    E('gainage', 'Gainage planche', 'Abdos', 'Maison', 'Sans équipement', 'abs', 'obliques lowback', 'Appui sur les avant-bras et la pointe des pieds.|Corps aligné, ventre contracté.|Tenez sans creuser le dos.', { unit: 's' }),
    E('gainage-lateral', 'Gainage latéral', 'Abdos', 'Maison', 'Sans équipement', 'obliques', 'abs', 'Appui sur un avant-bras, corps aligné.|Tenez la position.|Changez de côté.', { unit: 's' }),
    E('releve-jambes', 'Relevé de jambes', 'Abdos', 'Maison', 'Sans équipement', 'abs', 'obliques', 'Allongé, mains sous les fessiers.|Montez les jambes tendues à la verticale.|Redescendez sans toucher le sol.'),
    E('releve-jambes-chaise', 'Relevé de jambes à la chaise romaine', 'Abdos', 'Salle', 'Machine', 'abs', 'obliques', 'Avant-bras sur les appuis, dos calé.|Montez les genoux ou les jambes.|Redescendez sans balancer.'),
    E('releve-genoux-suspendu', 'Relevé de genoux suspendu', 'Abdos', 'Extérieur', 'Sans équipement', 'abs', 'obliques forearms', 'Suspendu à la barre.|Montez les genoux vers la poitrine.|Redescendez lentement.'),
    E('russian-twist', 'Rotations russes', 'Abdos', 'Maison', 'Sans équipement', 'obliques', 'abs', 'Assis, buste incliné, pieds décollés.|Tournez le buste d’un côté puis de l’autre.|Gardez le dos droit.'),
    E('crunch-machine', 'Crunch à la machine', 'Abdos', 'Salle', 'Machine', 'abs', 'obliques', 'Assis, poignées près des épaules.|Enroulez le buste vers l’avant.|Revenez lentement.'),
    E('crunch-poulie', 'Crunch à la poulie haute', 'Abdos', 'Salle', 'Poulie', 'abs', 'obliques', 'À genoux, corde derrière la tête.|Enroulez le buste vers le sol.|Remontez en contrôlant.'),
    E('crunch-velo', 'Crunch vélo', 'Abdos', 'Maison', 'Sans équipement', 'abs obliques', '', 'Allongé, mains aux tempes.|Rapprochez coude et genou opposés.|Alternez.'),
    E('mountain-climbers', 'Mountain climbers', 'Abdos', 'Maison', 'Sans équipement', 'abs', 'quads delts', 'En position de pompe.|Ramenez les genoux vers la poitrine en alternant.|Gardez le dos plat.'),
    E('roue-abdos', 'Roulette abdominale', 'Abdos', 'Maison', 'Sans équipement', 'abs', 'lats delts', 'À genoux, mains sur la roue.|Roulez vers l’avant sans cambrer.|Revenez en contractant le ventre.'),
    E('woodchop', 'Bûcheron à la poulie', 'Abdos', 'Salle', 'Poulie', 'obliques', 'abs delts', 'Poulie haute, mains jointes.|Tirez en diagonale vers le genou opposé.|Revenez lentement.'),
    E('rotation-machine', 'Rotation du buste à la machine', 'Abdos', 'Salle', 'Machine', 'obliques', 'abs', 'Assis, bras sur les appuis.|Tournez le buste d’un côté.|Revenez, puis changez de côté.'),
    E('releve-buste-v', 'Relevé de buste en V', 'Abdos', 'Maison', 'Sans équipement', 'abs', '', 'Allongé, bras et jambes tendus.|Montez buste et jambes en même temps.|Redescendez.'),
    E('dead-bug', 'Dead bug', 'Abdos', 'Maison', 'Sans équipement', 'abs', 'obliques', 'Allongé, bras tendus, genoux à 90°.|Étendez bras et jambe opposés.|Alternez en gardant le bas du dos au sol.'),
    E('hollow-hold', 'Hollow hold', 'Abdos', 'Maison', 'Sans équipement', 'abs', 'obliques', 'Allongé, bras et jambes tendus, bas du dos plaqué au sol.|Décollez épaules et jambes de quelques centimètres.|Tenez la position sans cambrer.', { unit: 's' }),
    E('planche-touche-epaule', 'Planche avec touche d’épaule', 'Abdos', 'Maison', 'Sans équipement', 'abs', 'obliques delts', 'En position de pompe, pieds écartés.|Touchez une épaule avec la main opposée sans bouger les hanches.|Alternez en gardant le corps stable.'),
    E('pallof-press', 'Pallof press', 'Abdos', 'Salle', 'Poulie', 'obliques', 'abs', 'De profil à la poulie, poignée contre la poitrine.|Poussez les mains devant vous sans laisser le buste tourner.|Revenez lentement.'),
    E('pike-trx', 'Pike au TRX', 'Abdos', 'Maison', 'TRX', 'abs', 'delts', 'En planche, pieds dans les sangles.|Montez les hanches vers le plafond, jambes tendues.|Redescendez en contrôlant.'),
    E('crunch-inverse', 'Crunch inversé', 'Abdos', 'Maison', 'Sans équipement', 'abs', 'obliques', 'Allongé, genoux fléchis à 90°, mains au sol.|Enroulez le bassin pour décoller les fesses.|Redescendez sans poser les pieds.'),
    E('sit-up', 'Sit-up', 'Abdos', 'Maison', 'Sans équipement', 'abs', 'obliques', 'Allongé, pieds calés, bras croisés sur la poitrine.|Relevez le buste jusqu’à la position assise.|Redescendez lentement.'),
    E('flutter-kicks', 'Ciseaux (flutter kicks)', 'Abdos', 'Maison', 'Sans équipement', 'abs', 'obliques', 'Allongé, mains sous les fessiers, jambes tendues décollées.|Battez les jambes en alternance, petits mouvements.|Gardez le bas du dos au sol.', { unit: 's' }),

    // ---------------- Cardio ----------------
    CARDIO('tapis', 'Tapis de course', 'Salle', 'Machine', 'quads calves', 'Réglez une vitesse confortable.|Gardez le buste droit, regard devant.|Terminez par 2 minutes de marche.'),
    CARDIO('marche-inclinee', 'Marche inclinée sur tapis', 'Salle', 'Machine', 'glutes calves hamstrings', 'Réglez une pente de 8 à 12 %.|Marchez d’un pas soutenu sans vous tenir.|Gardez le buste droit.'),
    CARDIO('escalier', 'Escaliers (stepper)', 'Salle', 'Machine', 'quads glutes calves', 'Montez sans vous appuyer sur les barres.|Gardez un rythme régulier.|Redressez le buste.'),
    CARDIO('velo', 'Vélo', 'Salle', 'Machine', 'quads calves', 'Réglez la selle à hauteur de hanche.|Pédalez à rythme régulier.|Augmentez la résistance progressivement.'),
    CARDIO('air-bike', 'Vélo à air (assault bike)', 'Salle', 'Machine', 'quads calves', 'Poussez et tirez les poignées en pédalant.|Alternez efforts intenses et récupération.|Gardez le dos droit.'),
    CARDIO('elliptique', 'Vélo elliptique', 'Salle', 'Machine', 'quads glutes calves', 'Montez sur les pédales, mains sur les poignées.|Suivez le mouvement fluide, sans à-coups.|Variez la résistance.'),
    CARDIO('rameur', 'Rameur', 'Salle', 'Machine', 'quads lats hamstrings', 'Poussez avec les jambes, puis tirez la poignée vers le ventre.|Revenez : bras, buste, puis jambes.|Gardez le dos droit.'),
    CARDIO('ski-erg', 'Ski erg', 'Salle', 'Machine', 'lats abs triceps', 'Tirez les poignées vers le bas en fléchissant les hanches.|Remontez bras tendus.|Gardez un rythme régulier.'),
    CARDIO('course', 'Course à pied', 'Extérieur', 'Sans équipement', 'quads calves hamstrings', 'Commencez par 5 minutes de marche rapide.|Courez à une allure où vous pouvez parler.|Terminez en marchant.'),
    CARDIO('corde', 'Corde à sauter', 'Extérieur', 'Corde à sauter', 'calves quads', 'Poignets souples, petits sauts.|Gardez un rythme régulier.|Atterrissez sur l’avant du pied.'),
    CARDIO('jumping-jacks', 'Jumping jacks', 'Maison', 'Sans équipement', 'calves quads delts', 'Sautez en écartant jambes et bras.|Revenez pieds joints.|Gardez un rythme régulier.'),
    CARDIO('burpees', 'Burpees', 'Maison', 'Sans équipement', 'quads pecs abs', 'Descendez en appui au sol.|Faites une pompe, puis ramenez les pieds.|Sautez bras en l’air.'),
    CARDIO('montees-genoux', 'Montées de genoux', 'Maison', 'Sans équipement', 'quads abs calves', 'Courez sur place en montant les genoux à hauteur de hanche.|Bras actifs.|Restez léger sur les appuis.'),
    CARDIO('box-jump', 'Sauts sur box', 'Salle', 'Sans équipement', 'quads glutes calves', 'Face au box, pieds largeur d’épaules.|Sautez en balançant les bras.|Réceptionnez genoux fléchis, puis descendez en marchant.'),
    CARDIO('battle-ropes', 'Cordes ondulatoires', 'Salle', 'Sans équipement', 'delts abs forearms', 'Cordes en mains, genoux légèrement fléchis.|Faites des vagues rapides avec les bras.|Gardez le ventre gainé.'),
    CARDIO('traineau', 'Poussée de traîneau', 'Salle', 'Sans équipement', 'quads glutes calves', 'Mains sur les montants, buste incliné.|Poussez en faisant de grands pas.|Gardez le dos plat.'),
    CARDIO('natation', 'Natation', 'Salle', 'Sans équipement', 'lats delts quads', 'Échauffez-vous par 100 m tranquilles.|Nagez à allure régulière en respirant calmement.|Terminez par quelques longueurs lentes.'),
    CARDIO('marche-rapide', 'Marche rapide', 'Extérieur', 'Sans équipement', 'quads calves glutes', 'Marchez d’un pas soutenu, bras actifs.|Gardez le buste droit et le regard devant.|Variez le rythme ou la pente pour progresser.'),
    CARDIO('sprints', 'Sprints courts', 'Extérieur', 'Sans équipement', 'quads hamstrings calves glutes', 'Échauffez-vous 10 minutes en trottinant.|Courez 10 à 20 secondes à fond, puis marchez pour récupérer.|Répétez sur toute la durée de la séance.'),
    CARDIO('escaliers-exterieur', 'Montée d’escaliers', 'Extérieur', 'Sans équipement', 'quads glutes calves', 'Montez à rythme soutenu en posant tout le pied.|Redescendez en marchant pour récupérer.|Gardez le buste droit.'),
    CARDIO('skater-jumps', 'Sauts patineur', 'Maison', 'Sans équipement', 'glutes quads calves', 'Sautez latéralement d’une jambe sur l’autre.|Réceptionnez en souplesse, genou fléchi.|Balancez les bras pour l’équilibre.'),
    CARDIO('shadow-boxing', 'Shadow boxing', 'Maison', 'Sans équipement', 'delts abs calves', 'Garde haute, genoux légèrement fléchis.|Enchaînez directs et crochets en pivotant des hanches.|Restez mobile sur la pointe des pieds.'),
    // ---------------- Tendinites (réhabilitation et prévention) ----------------
    E('tyler-twist', 'Tyler twist (barre flexible)', 'Tendinites', 'Maison', 'Élastique', 'forearms', '', 'Tenez la barre flexible de la main concernée, coude tendu devant vous, poignet en extension.|Avec l’autre main, tordez la barre vers vous pour fléchir le poignet.|Relâchez très lentement (3 à 4 secondes) : c’est cette phase excentrique qui travaille le tendon.|Une douleur légère (≤ 3/10) est tolérée ; stoppez si elle augmente.'),
    E('ext-poignet-excentrique', 'Extension de poignet excentrique (tennis elbow)', 'Tendinites', 'Maison', 'Haltères', 'forearms', '', 'Avant-bras posé sur la cuisse ou un banc, paume vers le bas, poignet dans le vide.|Aidez-vous de l’autre main pour relever le poids poignet en extension.|Redescendez seul, en 4 secondes, avec un poids léger.|Restez sous 3/10 de douleur.'),
    E('flex-poignet-excentrique', 'Flexion de poignet excentrique (golfer’s elbow)', 'Tendinites', 'Maison', 'Haltères', 'forearms', '', 'Avant-bras posé sur la cuisse, paume vers le haut, poignet dans le vide.|Relevez le poids avec l’autre main.|Redescendez lentement en 4 secondes, avec un poids léger.|Gardez la douleur sous 3/10.'),
    E('pronation-supination-marteau', 'Pronation-supination au marteau', 'Tendinites', 'Maison', 'Haltères', 'forearms', '', 'Coude collé au corps, fléchi à 90°, tenez un haltère ou un marteau par la tête, côté court.|Tournez lentement l’avant-bras paume vers le haut, puis paume vers le bas.|Mouvement lent et contrôlé, sans bouger le coude : 2 à 3 secondes par sens, douleur ≤ 3/10.'),
    E('poignet-isometrique', 'Extension de poignet isométrique', 'Tendinites', 'Maison', 'Sans équipement', 'forearms', '', 'Posez l’avant-bras sur une table, paume vers le bas, main dans le vide.|Relevez le dos de la main en poussant légèrement contre l’autre main, sans bouger.|Tenez 30 à 45 secondes à intensité modérée.|Répétez 4 à 5 fois : l’isométrique peut aider à calmer la douleur.', { unit: 's' }),
    E('rotation-externe-elastique', 'Rotation externe d’épaule à l’élastique', 'Tendinites', 'Maison', 'Élastique', 'delts', 'traps', 'Fixez l’élastique à hauteur du coude, coude collé au corps et fléchi à 90°.|Tournez l’avant-bras vers l’extérieur sans décoller le coude.|Revenez lentement en 3 secondes.|Gardez l’épaule basse, sans la hausser.'),
    E('rotation-interne-elastique', 'Rotation interne d’épaule à l’élastique', 'Tendinites', 'Maison', 'Élastique', 'delts', 'pecs', 'Fixez l’élastique à hauteur du coude, coude collé au corps et fléchi à 90°.|Ramenez l’avant-bras vers le ventre.|Revenez lentement en 3 secondes, sans compenser avec le buste.'),
    E('rotation-externe-couche', 'Rotation externe couché sur le côté', 'Tendinites', 'Maison', 'Haltères', 'delts', 'traps', 'Allongé sur le côté, coude collé au flanc, léger haltère en main, avant-bras devant le ventre.|Levez l’avant-bras vers le plafond sans décoller le coude.|Redescendez en 3 secondes. Utilisez 1 à 3 kg.'),
    E('retraction-scapulaire-w', 'Rétraction scapulaire en W (élastique)', 'Tendinites', 'Maison', 'Élastique', 'traps', 'delts lats', 'Tenez l’élastique devant vous, coudes fléchis le long du corps.|Écartez les mains en serrant les omoplates l’une vers l’autre, en dessinant un W.|Tenez 2 secondes, puis revenez lentement.'),
    E('abduction-epaule-isometrique-mur', 'Abduction d’épaule isométrique au mur', 'Tendinites', 'Maison', 'Sans équipement', 'delts', '', 'Debout de profil, coude fléchi à 90°, face externe du coude contre le mur.|Poussez doucement contre le mur sans bouger, à intensité modérée.|Tenez 30 à 45 secondes, épaule basse. Bien toléré quand l’épaule est irritée.', { unit: 's' }),
    E('pendule-codman', 'Pendule de Codman', 'Tendinites', 'Maison', 'Sans équipement', 'delts', '', 'Penchez-vous en avant, une main en appui sur une table, l’autre bras pendant, relâché.|Faites de petits cercles avec le corps pour que le bras se balance passivement.|Continuez 30 secondes dans chaque sens, sans contracter l’épaule.', { unit: 's' }),
    E('squat-isometrique-mur', 'Chaise contre le mur (isométrique)', 'Tendinites', 'Maison', 'Sans équipement', 'quads', 'glutes', 'Dos contre le mur, descendez jusqu’à environ 60° de flexion des genoux.|Gardez les genoux au-dessus des pieds, poids réparti également.|Tenez 30 à 45 secondes à intensité modérée.|Répétez 4 à 5 fois : utile pour calmer un tendon rotulien irrité.', { unit: 's' }),
    E('extension-genou-isometrique', 'Extension de genou isométrique', 'Tendinites', 'Salle', 'Machine', 'quads', '', 'Réglez la machine à environ 60° de flexion de genou.|Poussez contre le coussin sans bouger, à intensité modérée à forte.|Tenez 30 à 45 secondes, puis relâchez.', { unit: 's' }),
    E('squat-decline-lent', 'Squat décliné unijambiste lent', 'Tendinites', 'Maison', 'Sans équipement', 'quads', 'glutes', 'Debout sur une planche inclinée ou un coin de 25°, talon plus bas que l’avant-pied, sur une jambe.|Descendez en 3 secondes, genou au-dessus du pied.|Remontez en 3 secondes. Tolérez une douleur ≤ 3/10 : c’est un classique contre la tendinite rotulienne.'),
    E('step-down-excentrique', 'Step-down excentrique', 'Tendinites', 'Maison', 'Sans équipement', 'quads', 'glutes', 'Montez sur une marche, une jambe en appui.|Descendez lentement l’autre pied vers le sol en 4 secondes, bassin stable.|Touchez à peine le sol, puis remontez en vous aidant de la jambe libre.'),
    E('mollets-excentrique-marche', 'Mollets excentriques sur marche (Alfredson)', 'Tendinites', 'Maison', 'Sans équipement', 'calves', '', 'Sur le bord d’une marche, montez sur la pointe des deux pieds.|Passez le poids sur la jambe concernée et descendez le talon lentement en 3 à 4 secondes.|Remontez avec les deux jambes, sans effort de la jambe concernée.|Genou tendu, puis genou fléchi pour le soléaire. Douleur ≤ 3/10.'),
    E('mollets-isometrique', 'Mollets isométrique en pointe', 'Tendinites', 'Maison', 'Sans équipement', 'calves', '', 'Debout, montez sur la pointe des deux pieds ou d’un seul pied.|Tenez la position sans bouger à intensité modérée.|Tenez 30 à 45 secondes. Peut aider à calmer un tendon d’Achille irrité.', { unit: 's' }),
    E('mollets-assis-lent', 'Mollets assis lents (soléaire)', 'Tendinites', 'Maison', 'Haltères', 'calves', '', 'Assis, genoux à 90°, un haltère ou un poids sur les cuisses, pointes des pieds sur une cale.|Montez sur la pointe en 3 secondes.|Redescendez en 3 secondes, amplitude complète.'),
    E('abduction-hanche-isometrique', 'Abduction de hanche isométrique au mur', 'Tendinites', 'Maison', 'Sans équipement', 'glutes', '', 'Debout de profil, côté concerné contre le mur, jambe tendue.|Poussez la jambe vers le mur sans bouger, bassin à plat.|Tenez 30 secondes à intensité modérée. Utile pour la tendinopathie du moyen fessier.', { unit: 's' }),
    E('curl-nordique-assiste', 'Curl nordique assisté', 'Tendinites', 'Maison', 'Sans équipement', 'hamstrings', 'glutes', 'À genoux, chevilles bloquées sous un meuble lourd ou tenues par un partenaire.|Penchez le corps vers l’avant en gardant les hanches alignées, très lentement.|Rattrapez-vous avec les mains, puis poussez pour remonter.|Descente sur 3 à 5 secondes ; arrêtez en cas de douleur vive à l’arrière de la cuisse.'),
    E('rathleff-talons-releves', 'Montées sur pointes avec serviette (fascia plantaire)', 'Tendinites', 'Maison', 'Sans équipement', 'calves', '', 'Orteils posés sur une serviette roulée, talon au sol.|Montez sur la pointe du pied en 3 secondes, orteil sur la serviette.|Tenez 2 secondes, descendez en 3 secondes. Lent, contrôlé, charge progressive avec un sac à dos.')
];

// ---------- Exercices créés par l'utilisateur ----------
let CUSTOM_EXERCISES = [];
function setCustomExercises(list) { CUSTOM_EXERCISES = Array.isArray(list) ? list : []; }
const allExercises = () => EXERCISES.concat(CUSTOM_EXERCISES);
const getExercise = id => EXERCISES.find(e => e.id === id) || CUSTOM_EXERCISES.find(e => e.id === id);

// ---------- Programmes ----------
const S = (id, sets, reps, kg = 0) => ({ id, sets, reps, kg });
const M = (id, min) => ({ id, min });

const PROGRAMS = [
    {
        id: 'general', name: 'Renforcement musculaire général', place: 'Salle', perWeek: 4,
        days: [
            { name: 'Poitrine + Triceps', short: 'poitrine + triceps', items: [S('dev-couche', 3, 12, 20), S('dev-incline', 3, 12, 8), S('ecarte-poulie', 3, 12, 12), S('dips', 3, 10), S('ext-poulie', 3, 12, 15)] },
            { name: 'Dos + Biceps', short: 'dos + biceps', items: [S('tirage-vertical', 3, 12, 30), S('rowing-barre', 3, 10, 25), S('face-pull', 3, 15, 10), S('curl-barre', 3, 10, 15), S('curl-marteau', 3, 12, 8)] },
            { name: 'Jambes + Épaules + Abdos', short: 'jambes + épaules', items: [S('presse', 4, 12, 60), S('fentes', 3, 12, 8), S('mollets', 3, 15), S('elev-lat', 3, 15, 4), S('releve-jambes', 3, 15)] },
            { name: 'Entraînement du corps entier', short: 'corps entier', items: [M('tapis', 20), S('dev-incline', 3, 15, 6), S('tirage-vertical', 3, 15, 25), S('ecarte-poulie', 4, 12, 12), S('dips', 4, 12), M('escalier', 20)] }
        ]
    },
    {
        id: 'masse', name: 'Prise de masse (machines)', place: 'Salle', perWeek: 3,
        days: [
            { name: 'Push : pectoraux, épaules, triceps', short: 'push', items: [S('dev-machine', 4, 10, 40), S('dev-incline-machine', 3, 12, 30), S('dev-epaules-machine', 3, 10, 25), S('elev-lat-machine', 3, 15, 15), S('ext-corde', 3, 12, 20), S('dips-machine', 3, 10, 30)] },
            { name: 'Pull : dos, biceps', short: 'pull', items: [S('tirage-vertical-large', 4, 10, 40), S('rowing-machine', 3, 10, 35), S('tirage-horizontal', 3, 12, 35), S('reverse-pec-deck', 3, 15, 20), S('curl-pupitre-machine', 3, 12, 20), S('curl-poulie', 3, 12, 20)] },
            { name: 'Legs : jambes et mollets', short: 'legs', items: [S('presse', 4, 12, 100), S('leg-extension', 3, 12, 40), S('leg-curl-assis', 3, 12, 35), S('adducteurs', 3, 15, 40), S('abduction', 3, 15, 40), S('mollets-machine', 4, 15, 50)] }
        ]
    },
    {
        id: 'minceur', name: 'Perte de poids', place: 'Maison', perWeek: 4,
        days: [
            { name: 'Corps entier', short: 'corps entier', items: [M('corde', 10), S('squat', 3, 15), S('pompes', 3, 10), S('crunch', 3, 20), S('gainage', 3, 30), S('hip-thrust', 3, 15)] },
            { name: 'Haut du corps', short: 'haut du corps', items: [S('pompes', 4, 10), S('rowing-haltere', 3, 12, 8), S('dev-militaire', 3, 12, 6), S('curl', 3, 12, 6), S('ext-triceps-haltere', 3, 12, 6)] },
            { name: 'Jambes + Abdos', short: 'jambes + abdos', items: [S('squat', 4, 15), S('fentes', 3, 12, 6), S('hip-thrust', 4, 15), S('mollets', 3, 20), S('releve-jambes', 3, 15), S('russian-twist', 3, 20)] },
            { name: 'Cardio + Gainage', short: 'cardio + gainage', items: [M('corde', 15), S('gainage', 3, 40), S('crunch', 3, 20), M('course', 20)] }
        ]
    },
    {
        id: 'fessiers', name: 'Fessiers & jambes', place: 'Salle', perWeek: 3,
        days: [
            { name: 'Fessiers + Quadriceps', short: 'fessiers', items: [S('abduction', 4, 15, 25), S('presse', 4, 12, 60), S('kickback', 3, 15, 10), S('hip-thrust', 3, 15)] },
            { name: 'Ischio-jambiers + Mollets', short: 'ischios', items: [S('souleve-roumain', 4, 10, 30), S('fentes', 3, 12, 8), S('abduction', 3, 15, 25), S('mollets', 3, 20)] },
            { name: 'Jambes + Cardio', short: 'jambes + cardio', items: [S('squat', 4, 15), S('kickback', 4, 12, 10), S('hip-thrust', 4, 15), M('tapis', 15)] }
        ]
    },
    {
        id: 'fullbody3', name: 'Full body 3 jours', place: 'Salle', perWeek: 3, levels: [0],
        days: [
            { name: 'Jour A : machines guidées', short: 'full body A', items: [S('presse', 3, 12, 50), S('dev-machine', 3, 12, 30), S('tirage-vertical', 3, 12, 30), S('elev-lat', 2, 15, 4), S('crunch', 3, 15)] },
            { name: 'Jour B : haltères et poulies', short: 'full body B', items: [S('squat-goblet', 3, 12, 12), S('dev-couche-halteres', 3, 12, 10), S('tirage-horizontal', 3, 12, 30), S('curl', 2, 12, 6), S('ext-poulie', 2, 12, 15), S('gainage', 3, 30)] },
            { name: 'Jour C : jambes, dos, cardio', short: 'full body C', items: [S('leg-curl-assis', 3, 12, 25), S('dev-incline-machine', 3, 12, 25), S('rowing-machine', 3, 12, 30), S('dev-militaire', 3, 12, 6), S('hip-thrust', 3, 15), M('velo', 15)] }
        ]
    },
    {
        id: 'hautbas', name: 'Haut / bas du corps', place: 'Salle', perWeek: 4,
        days: [
            { name: 'Haut du corps A : force', short: 'haut A', items: [S('dev-couche', 4, 8, 30), S('rowing-barre', 4, 8, 30), S('dev-militaire', 3, 10, 8), S('tirage-vertical', 3, 10, 35), S('curl-barre', 3, 10, 15), S('ext-poulie', 3, 12, 15)] },
            { name: 'Bas du corps A : force', short: 'bas A', items: [S('squat-barre', 4, 8, 40), S('souleve-roumain', 3, 10, 30), S('fentes', 3, 10, 10), S('mollets-machine', 4, 15, 40), S('releve-jambes-chaise', 3, 12)] },
            { name: 'Haut du corps B : volume', short: 'haut B', items: [S('dev-incline', 4, 10, 12), S('tirage-horizontal', 4, 10, 35), S('elev-lat', 3, 15, 5), S('face-pull', 3, 15, 12), S('curl-marteau', 3, 12, 8), S('barre-front', 3, 10, 15)] },
            { name: 'Bas du corps B : volume', short: 'bas B', items: [S('presse', 4, 12, 80), S('leg-curl-allonge', 3, 12, 30), S('hip-thrust-barre', 3, 10, 40), S('leg-extension', 3, 12, 35), S('mollets-assis', 4, 15, 30), S('crunch-poulie', 3, 15, 20)] }
        ]
    },
    {
        id: 'ppl', name: 'Push / Pull / Legs', place: 'Salle', perWeek: 6, levels: [1],
        days: [
            { name: 'Push A : pectoraux, épaules, triceps', short: 'push A', items: [S('dev-couche', 4, 8, 40), S('dev-incline', 3, 10, 14), S('dev-epaules-barre', 3, 8, 25), S('elev-lat', 3, 15, 6), S('ext-corde', 3, 12, 20), S('dips', 3, 10)] },
            { name: 'Pull A : dos, biceps', short: 'pull A', items: [S('tractions', 4, 8), S('rowing-barre', 4, 8, 35), S('tirage-horizontal', 3, 10, 40), S('face-pull', 3, 15, 12), S('curl-barre', 3, 10, 20), S('curl-marteau', 3, 12, 10)] },
            { name: 'Legs A : quadriceps, mollets', short: 'legs A', items: [S('squat-barre', 4, 8, 50), S('souleve-roumain', 3, 10, 40), S('presse', 3, 12, 90), S('leg-curl-assis', 3, 12, 30), S('mollets-machine', 4, 15, 50), S('releve-jambes', 3, 15)] },
            { name: 'Push B : volume', short: 'push B', items: [S('dev-incline-barre', 4, 8, 30), S('dev-couche-halteres', 3, 10, 16), S('dev-arnold', 3, 10, 10), S('elev-lat-poulie', 3, 15, 5), S('barre-front', 3, 10, 20), S('ext-poulie-haute', 3, 12, 12)] },
            { name: 'Pull B : volume', short: 'pull B', items: [S('tirage-vertical-large', 4, 10, 45), S('rowing-t', 4, 8, 30), S('rowing-haltere', 3, 10, 18), S('reverse-pec-deck', 3, 15, 25), S('curl-incline', 3, 12, 8), S('shrug-halteres', 3, 12, 20)] },
            { name: 'Legs B : ischios, fessiers', short: 'legs B', items: [S('souleve-terre', 3, 6, 60), S('squat-bulgare', 3, 10, 12), S('leg-extension', 3, 12, 40), S('leg-curl-allonge', 3, 12, 30), S('hip-thrust-barre', 3, 10, 50), S('mollets-assis', 4, 15, 30)] }
        ]
    },
    {
        id: 'maison-halteres', name: 'Maison avec haltères', place: 'Maison', perWeek: 3,
        days: [
            { name: 'Haut du corps', short: 'haut maison', items: [S('pompes', 3, 12), S('rowing-haltere', 3, 12, 10), S('dev-militaire', 3, 10, 8), S('curl', 3, 12, 8), S('ext-triceps-haltere', 3, 12, 8)] },
            { name: 'Bas du corps', short: 'bas maison', items: [S('squat-sumo', 3, 12, 12), S('fentes', 3, 10, 8), S('souleve-roumain-halteres', 3, 12, 10), S('hip-thrust', 3, 15), S('mollets', 3, 20)] },
            { name: 'Corps entier + abdos', short: 'full maison', items: [S('fentes-marchees', 3, 12, 8), S('pompes-pike', 3, 8), S('curl-marteau', 3, 12, 8), S('kickback-triceps', 3, 12, 5), S('russian-twist', 3, 20), S('gainage', 3, 40)] }
        ]
    },
    {
        id: 'poids-du-corps', name: 'Poids du corps (sans matériel)', place: 'Maison', perWeek: 4,
        days: [
            { name: 'Pousser + abdos', short: 'pousser', items: [S('pompes', 4, 10), S('pompes-inclinees', 3, 12), S('pompes-pike', 3, 8), S('dips-banc', 3, 12), S('crunch', 3, 20), S('gainage', 3, 30)] },
            { name: 'Jambes et fessiers', short: 'jambes', items: [S('squat', 4, 20), S('fentes-arriere', 3, 12), S('squat-saute', 3, 12), S('pont-unijambiste', 3, 12), S('chaise-murale', 3, 40), S('mollets', 4, 20)] },
            { name: 'Dos, ischios et gainage', short: 'dos + gainage', items: [S('superman', 3, 15), S('leg-curl-serviette', 3, 12), S('dead-bug', 3, 12), S('gainage-lateral', 3, 30), S('releve-jambes', 3, 15), S('mountain-climbers', 3, 20)] },
            { name: 'Cardio maison', short: 'cardio maison', items: [M('jumping-jacks', 10), M('burpees', 5), M('montees-genoux', 8), S('mountain-climbers', 3, 30), S('crunch-velo', 3, 20)] }
        ]
    },
    {
        id: 'cardio-hiit', name: 'Cardio & HIIT', place: 'Salle', perWeek: 3,
        days: [
            { name: 'Endurance douce', short: 'endurance', items: [M('velo', 30), M('elliptique', 15), S('gainage', 3, 30), S('crunch', 3, 15)] },
            { name: 'Intervalles sur machines', short: 'intervalles', items: [M('rameur', 15), M('air-bike', 10), M('ski-erg', 10), S('mountain-climbers', 3, 30)] },
            { name: 'Circuit HIIT', short: 'circuit hiit', items: [M('corde', 8), M('burpees', 6), M('battle-ropes', 6), M('traineau', 6), S('russian-twist', 3, 20)] }
        ]
    },
    {
        id: 'dos-posture', name: 'Dos & posture', place: 'Maison', perWeek: 3,
        days: [
            { name: 'Renforcement du dos', short: 'dos', items: [S('rowing-elastique', 3, 15), S('superman', 3, 12), S('rotation-externe', 3, 15), S('rowing-haltere', 3, 12, 8), S('dead-bug', 3, 12)] },
            { name: 'Gainage et lombaires', short: 'gainage', items: [S('gainage', 3, 30), S('gainage-lateral', 3, 25), S('superman', 3, 15), S('hip-thrust', 3, 15), S('dead-bug', 3, 12)] },
            { name: 'Épaules et haut du dos', short: 'épaules', items: [S('oiseau', 3, 15, 3), S('rotation-externe', 3, 15), S('rowing-elastique', 3, 15), S('pompes-inclinees', 3, 10), S('shrug-halteres', 3, 12, 8)] }
        ]
    }
];
const LEVELS = ['Débutant', 'Avancé'];
// Un programme peut se limiter à certains niveaux avec levels: [0] (débutant) ou [1] (avancé).
const programsForLevel = lvl => PROGRAMS.filter(p => !p.levels || p.levels.includes(lvl));

// Arrondit une charge au palier réellement chargeable (1 / 2 / 2,5 kg selon l'exercice, comme loadStep)
function roundLoad(kg, it) {
    const step = loadStep(getExercise(it.id), it.kg || kg);
    return Math.round(Math.round(kg / step) * step * 10) / 10;
}
// Niveau avancé : une série de plus, charges +15 %, cardio +5 min
function getDays(programId, level) {
    const p = PROGRAMS.find(x => x.id === programId) || PROGRAMS[0];
    return p.days.map(d => ({
        ...d,
        items: d.items.map(it => {
            if (level === 0) return { ...it };
            if (it.min) return { ...it, min: it.min + 5 };
            const kg = it.kg ? roundLoad(it.kg * 1.15, it) : 0;
            return { ...it, sets: it.sets + 1, kg };
        })
    }));
}
function dayMinutes(day) {
    return Math.round(5 + day.items.reduce((s, it) => s + (it.min ? it.min : (it.sets || 3) * 2.5), 0));
}
function fmtDuration(min) {
    const h = Math.floor(min / 60), m = min % 60;
    return h ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`;
}
function itemLabel(it) {
    const e = getExercise(it.id);
    if (it.min) return `${it.min} min`;
    const unit = e && e.unit === 's' ? ' s' : '';
    return `${it.sets} × ${it.reps}${unit}${it.kg ? ` × ${it.kg} kg` : ''}`;
}

// ---------- Vidéo ----------
// Sans lien personnel, on ouvre une recherche vidéo sur le nom de l'exercice.
function videoSearchUrl(e) {
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(e.name + ' exercice musculation technique');
}
