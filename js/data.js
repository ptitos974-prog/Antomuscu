'use strict';

/* ==========================================================================
   Données : exercices, muscles, programmes.
   Tout le contenu est original. Ajoute tes exercices dans EXERCISES.
   zones : muscles principaux (main) et secondaires (sec)
   ========================================================================== */

const PLACES = ['Salle', 'Maison', 'Extérieur'];
const EQUIPMENTS = ['Sans équipement', 'Haltères', 'Barre', 'Machine', 'Poulie', 'Corde à sauter'];

const ZONE_LABEL = {
    pecs: 'Grand pectoral', delts: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Avant-bras',
    abs: 'Droit de l’abdomen', obliques: 'Obliques', quads: 'Quadriceps', calves: 'Mollets', traps: 'Trapèzes',
    lats: 'Grand dorsal', lowback: 'Lombaires', glutes: 'Fessiers', hamstrings: 'Ischio-jambiers'
};

// Filtres « muscles sollicités » (écran Personnaliser)
const MUSCLE_FILTERS = {
    'Poitrine': ['pecs'], 'Dos': ['lats', 'traps', 'lowback'], 'Épaules': ['delts'], 'Biceps': ['biceps'],
    'Triceps': ['triceps'], 'Avant-bras': ['forearms'], 'Abdos': ['abs', 'obliques'],
    'Jambes': ['quads', 'hamstrings', 'calves'], 'Fessiers': ['glutes']
};

// Groupes pour l'anneau d'analyse
const ZONE_GROUP = {
    pecs: 'Poitrine', delts: 'Épaules', biceps: 'Bras', triceps: 'Bras', forearms: 'Bras', abs: 'Abdos', obliques: 'Abdos',
    quads: 'Jambes', hamstrings: 'Jambes', calves: 'Jambes', traps: 'Dos', lats: 'Dos', lowback: 'Dos', glutes: 'Fessiers'
};
const GROUP_COLORS = { Poitrine: '#4FB3B0', 'Épaules': '#E8A03A', Bras: '#8CC152', Abdos: '#9B7EDE', Jambes: '#2F4A6D', Dos: '#5D9CEC', Fessiers: '#E9573F' };

// Catégories de la bibliothèque
const GROUPS = [
    { name: 'Poitrine', zones: ['pecs'] }, { name: 'Dos', zones: ['lats', 'traps'] }, { name: 'Épaules', zones: ['delts'] },
    { name: 'Bras', zones: ['biceps', 'triceps'] }, { name: 'Jambes', zones: ['quads', 'hamstrings'] },
    { name: 'Fessiers', zones: ['glutes'] }, { name: 'Abdos', zones: ['abs', 'obliques'] }, { name: 'Cardio', zones: ['quads', 'calves'] }
];

const X = (id, name, group, place, equipment, main, sec, steps, extra = {}) =>
    ({ id, name, group, place, equipment, main, sec, steps, type: 'force', ...extra });
const C = (id, name, place, equipment, main, steps) =>
    ({ id, name, group: 'Cardio', place, equipment, main, sec: [], steps, type: 'cardio' });

const EXERCISES = [
    X('dev-couche', 'Développé couché à la barre', 'Poitrine', 'Salle', 'Barre', ['pecs'], ['delts', 'triceps'],
        ['Allongez-vous sur le banc, pieds à plat au sol.', 'Saisissez la barre un peu plus large que les épaules.', 'Descendez la barre au milieu de la poitrine.', 'Poussez vers le haut sans verrouiller les coudes.']),
    X('dev-incline', 'Développé incliné aux haltères', 'Poitrine', 'Salle', 'Haltères', ['pecs'], ['delts', 'triceps'],
        ['Réglez le banc à 30–45°.', 'Partez avec les haltères au niveau des épaules.', 'Poussez en rapprochant légèrement les haltères.', 'Redescendez lentement sous contrôle.']),
    X('pompes', 'Pompes', 'Poitrine', 'Maison', 'Sans équipement', ['pecs'], ['triceps', 'delts', 'abs'],
        ['Mains un peu plus larges que les épaules, corps gainé.', 'Descendez la poitrine vers le sol.', 'Poussez pour remonter sans cambrer le dos.']),
    X('ecarte-poulie', 'Écarté aux poulies assis', 'Poitrine', 'Salle', 'Poulie', ['pecs'], ['delts'],
        ['Asseyez-vous, poignées à hauteur de poitrine, coudes légèrement fléchis.', 'Rapprochez les mains devant vous en serrant les pectoraux.', 'Revenez lentement, bras ouverts.']),
    X('tirage-vertical', 'Tirage vertical prise serrée', 'Dos', 'Salle', 'Poulie', ['lats'], ['biceps', 'traps'],
        ['Asseyez-vous et bloquez les cuisses sous les coussins.', 'Tirez la barre vers le haut de la poitrine.', 'Serrez les omoplates puis remontez lentement.']),
    X('rowing-haltere', 'Rowing un bras', 'Dos', 'Maison', 'Haltères', ['lats'], ['biceps', 'traps'],
        ['Un genou et une main sur un banc ou une chaise.', 'Tirez l’haltère vers la hanche, coude près du corps.', 'Redescendez complètement le bras.']),
    X('rowing-barre', 'Rowing à la barre', 'Dos', 'Salle', 'Barre', ['lats', 'traps'], ['biceps', 'lowback'],
        ['Buste penché à 45°, dos plat, barre sous les épaules.', 'Tirez la barre vers le nombril.', 'Redescendez sans arrondir le dos.']),
    X('tractions', 'Tractions', 'Dos', 'Extérieur', 'Sans équipement', ['lats'], ['biceps', 'forearms'],
        ['Saisissez la barre, paumes vers l’avant.', 'Tirez jusqu’à passer le menton au-dessus de la barre.', 'Redescendez bras tendus, sans balancer.']),
    X('dev-militaire', 'Développé épaules aux haltères', 'Épaules', 'Maison', 'Haltères', ['delts'], ['triceps'],
        ['Assis ou debout, haltères à hauteur des oreilles.', 'Poussez au-dessus de la tête.', 'Redescendez sous contrôle.']),
    X('elev-lat', 'Élévations latérales', 'Épaules', 'Salle', 'Haltères', ['delts'], [],
        ['Haltères le long du corps, coudes légèrement fléchis.', 'Montez les bras sur les côtés jusqu’à l’horizontale.', 'Redescendez lentement.']),
    X('face-pull', 'Tirage visage à la poulie', 'Épaules', 'Salle', 'Poulie', ['delts'], ['traps'],
        ['Poulie haute, corde en main, pas en arrière.', 'Tirez la corde vers le visage, coudes hauts.', 'Revenez doucement.']),
    X('curl', 'Curl biceps aux haltères', 'Bras', 'Maison', 'Haltères', ['biceps'], ['forearms'],
        ['Debout, coudes collés au corps.', 'Fléchissez les avant-bras en tournant les paumes vers le haut.', 'Redescendez sans balancer le buste.']),
    X('curl-barre', 'Curl à la barre', 'Bras', 'Salle', 'Barre', ['biceps'], ['forearms'],
        ['Prise en supination, largeur d’épaules.', 'Montez la barre vers les épaules.', 'Redescendez lentement.']),
    X('curl-marteau', 'Curl marteau', 'Bras', 'Maison', 'Haltères', ['biceps', 'forearms'], [],
        ['Haltères en prise neutre (paumes face à face).', 'Montez les haltères sans bouger les coudes.', 'Redescendez lentement.']),
    X('dips', 'Dips aux barres parallèles', 'Bras', 'Salle', 'Machine', ['triceps'], ['pecs', 'delts'],
        ['Mains sur les barres, bras tendus.', 'Descendez jusqu’à 90° aux coudes.', 'Poussez pour remonter.']),
    X('ext-poulie', 'Extension triceps à la poulie', 'Bras', 'Salle', 'Poulie', ['triceps'], [],
        ['Coudes collés, saisissez la corde ou la barre.', 'Poussez vers le bas jusqu’à l’extension complète.', 'Remontez en contrôlant.']),
    X('ext-triceps-haltere', 'Extension triceps à l’haltère', 'Bras', 'Maison', 'Haltères', ['triceps'], [],
        ['Haltère à deux mains au-dessus de la tête.', 'Fléchissez les coudes pour descendre derrière la tête.', 'Étendez les bras pour remonter.']),
    X('crunch', 'Crunch', 'Abdos', 'Maison', 'Sans équipement', ['abs'], ['obliques'],
        ['Allongé, genoux fléchis, mains près des tempes.', 'Enroulez le buste en contractant les abdos.', 'Redescendez sans relâcher complètement.']),
    X('gainage', 'Gainage planche', 'Abdos', 'Maison', 'Sans équipement', ['abs'], ['obliques', 'lowback'],
        ['Appui sur les avant-bras et la pointe des pieds.', 'Corps aligné, ventre contracté.', 'Tenez sans creuser le dos.'], { unit: 's' }),
    X('releve-jambes', 'Relevé de jambes', 'Abdos', 'Maison', 'Sans équipement', ['abs'], ['obliques'],
        ['Allongé, mains sous les fessiers.', 'Montez les jambes tendues à la verticale.', 'Redescendez sans toucher le sol.']),
    X('russian-twist', 'Rotations russes', 'Abdos', 'Maison', 'Sans équipement', ['obliques'], ['abs'],
        ['Assis, buste incliné, pieds décollés.', 'Tournez le buste d’un côté puis de l’autre.', 'Gardez le dos droit.']),
    X('squat', 'Squat', 'Jambes', 'Maison', 'Sans équipement', ['quads', 'glutes'], ['hamstrings'],
        ['Pieds largeur d’épaules.', 'Descendez en poussant les hanches vers l’arrière.', 'Remontez en poussant dans les talons.']),
    X('presse', 'Presse à cuisses', 'Jambes', 'Salle', 'Machine', ['quads'], ['glutes'],
        ['Dos bien calé, pieds sur la plateforme.', 'Descendez jusqu’à 90° aux genoux.', 'Poussez sans verrouiller les genoux.']),
    X('fentes', 'Fentes', 'Jambes', 'Maison', 'Haltères', ['quads', 'glutes'], ['hamstrings'],
        ['Un grand pas en avant, haltères le long du corps.', 'Descendez le genou arrière vers le sol.', 'Poussez dans le pied avant pour revenir.']),
    X('souleve-roumain', 'Soulevé de terre jambes tendues', 'Jambes', 'Salle', 'Barre', ['hamstrings', 'glutes'], ['lowback'],
        ['Barre devant les cuisses, genoux légèrement fléchis.', 'Penchez le buste en reculant les hanches, dos plat.', 'Remontez en serrant les fessiers.']),
    X('mollets', 'Extensions mollets debout', 'Jambes', 'Maison', 'Sans équipement', ['calves'], [],
        ['Debout sur le bord d’une marche.', 'Montez sur la pointe des pieds.', 'Redescendez lentement.']),
    X('abduction', 'Abductions de la hanche à la machine', 'Fessiers', 'Salle', 'Machine', ['glutes'], [],
        ['Asseyez-vous, l’extérieur des cuisses contre les coussins.', 'Écartez les jambes en contrôlant.', 'Revenez lentement.']),
    X('hip-thrust', 'Pont fessier', 'Fessiers', 'Maison', 'Sans équipement', ['glutes'], ['hamstrings'],
        ['Dos au sol, genoux fléchis.', 'Poussez les hanches vers le haut en serrant les fessiers.', 'Redescendez sans poser complètement.']),
    X('kickback', 'Kickback fessier à la poulie', 'Fessiers', 'Salle', 'Poulie', ['glutes'], ['hamstrings'],
        ['Sangle à la cheville, mains sur la machine.', 'Poussez la jambe en arrière, tendue.', 'Revenez sans lâcher la tension.']),
    C('tapis', 'Tapis de course', 'Salle', 'Machine', ['quads', 'calves'], ['Réglez une vitesse confortable.', 'Gardez le buste droit, regard devant.', 'Terminez par 2 minutes de marche.']),
    C('escalier', 'Escaliers (stepper)', 'Salle', 'Machine', ['quads', 'glutes', 'calves'], ['Montez sans vous appuyer sur les barres.', 'Gardez un rythme régulier.', 'Redressez le buste.']),
    C('velo', 'Vélo', 'Salle', 'Machine', ['quads', 'calves'], ['Réglez la selle à hauteur de hanche.', 'Pédalez à rythme régulier.', 'Augmentez la résistance progressivement.']),
    C('course', 'Course à pied', 'Extérieur', 'Sans équipement', ['quads', 'calves', 'hamstrings'], ['Commencez par 5 minutes de marche rapide.', 'Courez à une allure où vous pouvez parler.', 'Terminez en marchant.']),
    C('corde', 'Corde à sauter', 'Extérieur', 'Corde à sauter', ['calves', 'quads'], ['Poignets souples, petits sauts.', 'Gardez un rythme régulier.', 'Atterrissez sur l’avant du pied.'])
];
const getExercise = id => EXERCISES.find(e => e.id === id);

// ---------- Programmes ----------
// Élément de séance : [id, séries, reps (ou secondes), kg]  ou  [id, minutes] pour le cardio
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
    }
];
const LEVELS = ['Débutant', 'Avancé'];

// Niveau avancé : une série de plus, charges +15 %, cardio +5 min
function getDays(programId, level) {
    const p = PROGRAMS.find(x => x.id === programId) || PROGRAMS[0];
    return p.days.map(d => ({
        ...d,
        items: d.items.map(it => {
            if (level === 0) return { ...it };
            if (it.min) return { ...it, min: it.min + 5 };
            const kg = it.kg ? Math.round(it.kg * 1.15 * 2) / 2 : 0;
            return { ...it, sets: it.sets + 1, kg };
        })
    }));
}
function dayMinutes(day) {
    return Math.round(5 + day.items.reduce((s, it) => s + (it.min ? it.min : it.sets * 2.5), 0));
}
function fmtDuration(min) {
    const h = Math.floor(min / 60), m = min % 60;
    return h ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`;
}
function itemLabel(it) {
    const e = getExercise(it.id);
    if (it.min) return `${it.min} min`;
    const unit = e.unit === 's' ? ' s' : '';
    return `${it.sets} × ${it.reps}${unit}${it.kg ? ` × ${it.kg} kg` : ''}`;
}
