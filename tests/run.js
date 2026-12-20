'use strict';
/* Tests MuscuPro — lancer avec : node tests/run.js
   Charge les fichiers de js/ dans un contexte isolé avec un faux DOM : aucune dépendance. */

const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');

const jsDir = path.join(__dirname, '..', 'js');
const FILES = ['data', 'body', 'core', 'train', 'library', 'analysis', 'timers'];   // app.js = événements + démarrage (non chargé)

// ---------- faux DOM ----------
const els = {};
const makeEl = id => ({
    id, innerHTML: '', textContent: '', value: '', hidden: false, scrollTop: 0, style: {}, dataset: {},
    classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
    addEventListener() {}, remove() {}, appendChild() {}, querySelectorAll: () => [], blur() {}, click() {}
});
const document = {
    getElementById: id => (els[id] = els[id] || makeEl(id)),
    querySelectorAll: () => [], addEventListener() {}, createElement: () => makeEl('x'), body: { appendChild() {} }, hidden: false, activeElement: null
};
const store = {};
const localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };

const sandbox = { document, localStorage, navigator: {}, window: {}, location: {}, console, setInterval() {}, clearInterval() {}, setTimeout() {}, clearTimeout() {}, URL, confirm: () => true, alert() {}, prompt: () => null, File: class {}, Blob: class {} };
vm.createContext(sandbox);

const source = FILES.map(f => fs.readFileSync(path.join(jsDir, f + '.js'), 'utf8')).join('\n') + `
;({ suggestKg, loadStep, getDays, cleanItem, cleanEntry, cleanLog, sanitize, weekStart, weeklySeries, safeUrl, dayMinutes, fmtDuration, itemLabel,
    freshData, dayKey, PROGRAMS, programsForLevel, LEVELS, EXERCISES, getExercise, allExercises, ui, render, go, setTab, viewExercise, pickRows, newPick, setPick: v => { pick = v; }, getPick: () => pick, setBuilder: v => { builder = v; }, setStack: v => { stack = v; }, getFoot: () => curFoot, addExerciseToSession, startSessionWith, defaultItem,
    planOptions, openExerciseFromModal, applyData, est1RM, best1RM, measureImproved, exerciseThumb, thumbCache,
    startWorkout, finishWorkout, abandonWorkout, openModal, modalBody, saveSession, cleanEx, openBuilder, getBuilder: () => builder, setModal: v => { modal = v; }, deleteLog, scheduleWeek, weekRange,     setData: v => { data = v; }, getData: () => data, getWorkout: () => workout, getStack: () => stack, setWorkout: v => { workout = v; },
    estimateSession, cardioMet, currentKg, backupStatus, backupBanner, markExported, snoozeBackup, daysBetween, addDays, ZONE_LABEL, PLACES, EQUIPMENTS, GROUPS })`;
const A = vm.runInContext(source, sandbox, { filename: 'muscupro-bundle.js' });
const plain = x => JSON.parse(JSON.stringify(x));

// ---------- mini framework ----------
let passed = 0, failed = 0;
function test(name, fn) {
    try { fn(); passed++; console.log('  ok   ' + name); }
    catch (e) { failed++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n').join('\n       ')); }
}
const log = (date, ...entries) => ({ id: date, date, pid: 'custom', lvl: 0, idx: 0, name: 't', entries });
const set = (exId, reps, weight, done = true) => ({ exId, setIdx: 0, reps: String(reps), weight: String(weight), done });

// ---------- données ----------
test('programmes : tous les exercices référencés existent', () => {
    A.PROGRAMS.forEach(p => A.LEVELS.forEach((l, lvl) => A.getDays(p.id, lvl).forEach(d => d.items.forEach(it => assert(A.getExercise(it.id), `${p.id}/${it.id}`)))));
});
test('exercices : ids uniques et fiches cohérentes (muscles, lieu, équipement, catégorie, instructions)', () => {
    assert(A.EXERCISES.length >= 190, 'au moins 190 exercices : ' + A.EXERCISES.length);
    assert.strictEqual(new Set(A.EXERCISES.map(e => e.id)).size, A.EXERCISES.length);
    const zones = Object.keys(A.ZONE_LABEL), groups = A.GROUPS.map(g => g.name);
    A.EXERCISES.forEach(e => {
        assert(/^[\w-]{1,40}$/.test(e.id), 'id : ' + e.id);
        assert(A.PLACES.includes(e.place), e.id + ' lieu');
        assert(A.EQUIPMENTS.includes(e.equipment), e.id + ' équipement');
        assert(groups.includes(e.group), e.id + ' catégorie');
        assert(e.main.length > 0 && [...e.main, ...e.sec].every(z => zones.includes(z)), e.id + ' muscles');
        assert(e.main.every(z => !e.sec.includes(z)), e.id + ' muscle à la fois principal et secondaire');
        assert(e.steps.length >= 3 && e.steps.every(s => s.trim().length > 5), e.id + ' instructions');
        assert.strictEqual(e.type, e.group === 'Cardio' ? 'cardio' : 'force', e.id + ' type');
    });
    assert.strictEqual(new Set(A.EXERCISES.map(e => e.name.toLowerCase())).size, A.EXERCISES.length, 'noms uniques');
});
test('programmes : cardio en minutes, force en séries, ids uniques, assez de choix par niveau', () => {
    const ids = A.PROGRAMS.map(p => p.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    assert.strictEqual(A.PROGRAMS.length, 11);
    A.PROGRAMS.forEach(p => {
        assert(p.days.length >= 3 && p.perWeek >= 3, p.id);
        p.days.forEach(d => {
            assert(d.items.length >= 4, `${p.id} / ${d.name}`);
            d.items.forEach(it => {
                const e = A.getExercise(it.id);
                assert(e, it.id);
                if (e.type === 'cardio') assert(it.min > 0 && !it.sets, `${p.id}/${it.id} doit être en minutes`);
                else assert(it.sets > 0 && it.reps > 0 && !it.min, `${p.id}/${it.id} doit avoir séries et répétitions`);
            });
        });
    });
    A.LEVELS.forEach((l, i) => {
        const list = A.programsForLevel(i);
        assert(list.length >= 10, `${l}: ${list.length} programmes`);
        assert(list.some(p => p.place === 'Salle') && list.some(p => p.place === 'Maison'), `${l}: salle et maison`);
    });
    assert(A.programsForLevel(0).every(p => p.id !== 'ppl') && A.programsForLevel(1).every(p => p.id !== 'fullbody3'));
});
test('getDays : niveau avancé = +1 série, +15 % de charge, +5 min de cardio ; programmes inchangés', () => {
    const before = JSON.stringify(A.PROGRAMS);
    const d0 = A.getDays('general', 0)[0].items[0], d1 = A.getDays('general', 1)[0].items[0];
    assert.strictEqual(d1.sets, d0.sets + 1);
    assert(d1.kg % 2.5 === 0 && Math.abs(d1.kg - d0.kg * 1.15) <= 1.25, 'charge avancée sur un palier chargeable : ' + d1.kg);
    const c0 = A.getDays('general', 0)[3].items[0], c1 = A.getDays('general', 1)[3].items[0];
    assert.strictEqual(c1.min, c0.min + 5);
    assert.strictEqual(JSON.stringify(A.PROGRAMS), before);
});
test('fmtDuration / dayMinutes / itemLabel', () => {
    assert.strictEqual(A.fmtDuration(65), '1h05');
    assert.strictEqual(A.fmtDuration(45), '45 min');
    assert.strictEqual(A.dayMinutes({ items: [{ id: 'x', sets: 4, reps: 10 }] }), 15);
    assert.strictEqual(A.itemLabel({ id: 'gainage', sets: 3, reps: 30, kg: 0 }), '3 × 30 s');
});

// ---------- validation ----------
test('cleanItem : refuse un exercice inconnu, borne les valeurs', () => {
    assert.strictEqual(A.cleanItem({ id: 'nimporte-quoi', sets: 3, reps: 10 }), null);
    assert.strictEqual(A.cleanItem(null), null);
    const it = plain(A.cleanItem({ id: 'squat', sets: 99, reps: -5, kg: -3, rest: 'abc' }));
    assert.deepStrictEqual(it, { id: 'squat', sets: 12, reps: 1, kg: 0 });
    assert.strictEqual(plain(A.cleanItem({ id: 'tapis', min: 9999 })).min, 240);
    assert.strictEqual(plain(A.cleanItem({ id: 'squat', sets: 3, reps: 10, rest: 90 })).rest, 90);
});
test('cleanLog : refuse les journaux mal formés et recalcule done / total', () => {
    assert.strictEqual(A.cleanLog({ date: 'hier', entries: [set('squat', 10, 0)] }), null);
    assert.strictEqual(A.cleanLog({ date: '2026-01-01', entries: 'x' }), null);
    assert.strictEqual(A.cleanLog({ date: '2026-01-01', entries: [null, 5, { exId: 1 }] }), null);
    const l = plain(A.cleanLog({ date: '2026-01-01', done: 99, total: 1, entries: [set('squat', 10, 0), set('squat', 10, 0, false)] }));
    assert.strictEqual(l.done, 1);
    assert.strictEqual(l.total, 2);
});
test('sanitize : une entrée absurde ne plante pas et donne des données vides', () => {
    [null, undefined, 'x', 42, [], {}, { logs: 'x', weights: 5, sessions: {}, planned: 1, settings: 'z' }].forEach(raw => {
        const d = A.sanitize(raw);
        assert(Array.isArray(d.logs) && Array.isArray(d.sessions) && Array.isArray(d.planned));
        assert(d.settings.rest >= 0);
    });
});
test('sanitize : filtre poids, séances planifiées orphelines, ancien champ « active »', () => {
    const d = A.sanitize({
        logs: [log('2026-02-01', set('squat', 10, 20))],
        weights: [{ date: '2026-02-01', kg: 72.5 }, { date: '2026-02-02', kg: 5 }, { date: 'oops', kg: 70 }],
        sessions: [{ id: 's1', name: 'Ma séance', items: [{ id: 'squat', sets: 3, reps: 10, kg: 0 }, { id: 'inconnu' }] }],
        planned: [{ id: 'p1', date: '2099-01-01', src: { mine: 's1' }, name: 'ok' }, { id: 'p2', date: '2099-01-01', src: { mine: 'nope' }, name: 'orphelin' }],
        active: { programId: 'general', level: 1 }
    });
    assert.strictEqual(d.weights.length, 1);
    assert.strictEqual(d.sessions[0].items.length, 1);
    assert.deepStrictEqual(plain(d.planned.map(p => p.id)), ['p1']);
    assert.strictEqual('active' in d, false);
    assert.strictEqual(d.logs.length, 1);
});
test('safeUrl', () => {
    assert.strictEqual(A.safeUrl('youtube.com/watch?v=1'), 'https://youtube.com/watch?v=1');
    assert.strictEqual(A.safeUrl('javascript:alert(1)'), '');
    assert.strictEqual(A.safeUrl('ftp://exemple.com'), '');
    assert.strictEqual(A.safeUrl(''), '');
});

// ---------- charges ----------
test('loadStep : isolation haltères 1 kg, haltères 2 kg, sinon 2,5 kg', () => {
    assert.strictEqual(A.loadStep(A.getExercise('curl'), 10), 1);
    assert.strictEqual(A.loadStep(A.getExercise('squat-bulgare'), 16), 2);
    assert.strictEqual(A.loadStep(A.getExercise('leg-extension'), 40), 2.5);
    assert.strictEqual(A.loadStep(A.getExercise('dev-couche'), 60), 2.5);
});
test('suggestKg : progression, maintien, allègement après deux échecs', () => {
    const run = logs => { A.setData(A.sanitize({ logs })); };
    run([]);
    assert.deepStrictEqual(plain(A.suggestKg('dev-couche', 20, 12)), { kg: 20, up: false });
    run([log('2026-03-01', set('dev-couche', 12, 40), set('dev-couche', 12, 40))]);
    assert.deepStrictEqual(plain(A.suggestKg('dev-couche', 20, 12)), { kg: 42.5, up: true });
    run([log('2026-03-01', set('curl', 12, 10), set('curl', 12, 10))]);
    assert.strictEqual(A.suggestKg('curl', 6, 12).kg, 11);
    run([log('2026-03-01', set('dev-couche', 8, 40), set('dev-couche', 12, 40))]);          // un échec : on garde
    assert.deepStrictEqual(plain(A.suggestKg('dev-couche', 20, 12)), { kg: 40, up: false });
    run([log('2026-03-01', set('dev-couche', 8, 40)), log('2026-03-08', set('dev-couche', 9, 40))]);   // deux échecs : -10 %
    assert.deepStrictEqual(plain(A.suggestKg('dev-couche', 20, 12)), { kg: 36, up: false, down: true });
    run([log('2026-03-01', set('pompes', 12, 0))]);                                              // poids du corps : charge de base
    assert.strictEqual(A.suggestKg('pompes', 0, 12).kg, 0);
});

// ---------- semaines ----------
test('weekStart : lundi de la semaine', () => {
    assert.strictEqual(A.dayKey(A.weekStart(new Date(2026, 11, 20))), '2026-12-14');   // dimanche
    assert.strictEqual(A.dayKey(A.weekStart(new Date(2026, 11, 14))), '2026-12-14');   // lundi
    assert.strictEqual(A.dayKey(A.weekStart(new Date(2026, 11, 16))), '2026-12-14');   // mercredi
});
test('weeklySeries : semaines calendaires', () => {
    const mon = A.weekStart(), prev = new Date(mon); prev.setDate(mon.getDate() - 1);
    A.setData(A.sanitize({ logs: [log(A.dayKey(mon), set('squat', 10, 0)), log(A.dayKey(prev), set('squat', 10, 0)), log(A.dayKey(prev), set('squat', 10, 0))] }));
    const s = plain(A.weeklySeries(l => l.length));
    assert.strictEqual(s.length, 8);
    assert.strictEqual(s[7].value, 1);
    assert.strictEqual(s[6].value, 2);
    assert.strictEqual(s[7].label, 'Cette sem.');
});

// ---------- écrans ----------
test('écrans : le tableau de bord ne propose plus de programme imposé', () => {
    A.setData(A.freshData());
    A.ui.trainTab = 'dash'; A.setTab('train');
    const html = els.view.innerHTML;
    assert(html.includes('Prêt pour une séance'));
    assert(!html.includes('Entraînement suivant'));
    assert(!html.includes('Programme de la semaine') && !html.includes('weekNav'), 'plus de programme de la semaine en première page');
    assert(!html.includes('Renforcement musculaire général'));
});
test('écrans : page Programmes par niveau, détail d’un programme, plan du jour', () => {
    A.ui.trainTab = 'programs'; A.ui.progLevel = 0; A.ui.progPlace = 'Tous'; A.setTab('train', true);
    let html = els.view.innerHTML;
    assert(html.includes('Programmes niveau débutant'));
    A.programsForLevel(0).forEach(p => assert(html.includes(p.name.replace(/&/g, '&amp;')), p.name));
    assert(!html.includes('Push / Pull / Legs'), 'PPL réservé au niveau avancé');
    A.ui.progLevel = 1; A.render();
    assert(els.view.innerHTML.includes('Programmes niveau avancé'));
    assert(els.view.innerHTML.includes('Push / Pull / Legs') && !els.view.innerHTML.includes('Full body 3 jours'));
    A.ui.progPlace = 'Maison'; A.render();
    html = els.view.innerHTML;
    assert(html.includes('Perte de poids') && html.includes('Poids du corps') && html.includes('Dos &amp; posture') && !html.includes('Prise de masse'));
    A.go('program', { pid: 'masse', lvl: 1 });
    assert(els.view.innerHTML.includes('Push : pectoraux'));
    A.go('day', { pid: 'masse', lvl: 1, idx: 0 });
    assert(els.view.innerHTML.includes('Développé pectoraux à la machine'));
    assert(els.foot.innerHTML.includes('COMMENCER'), 'barre d’actions rendue dans #foot');
    assert(!els.view.innerHTML.includes('footer-fixed'));
});
test('séance : démarrage, journal enregistré, progression de charge proposée ensuite', () => {
    A.setData(A.freshData());
    A.startWorkout({ pid: 'general', lvl: '0', idx: '0' });
    assert(els.view.innerHTML.includes('Série') || els.view.innerHTML.includes('séries'));
    assert(els.foot.innerHTML.length > 0);
    A.getWorkout().entries.forEach(e => { e.done = true; });
    A.finishWorkout();
    assert.strictEqual(A.getData().logs.length, 1);
    assert.strictEqual(A.getData().logs[0].done, A.getData().logs[0].total);
    assert(store.muscuProV2 && JSON.parse(store.muscuProV2).logs.length === 1);
    A.startWorkout({ pid: 'general', lvl: '0', idx: '0' });
    const first = A.getWorkout().entries[0];
    assert.strictEqual(first.exId, 'dev-couche');
    assert.strictEqual(first.weight, '22.5');
});
test('écrans : analyse, minuteur, séance personnalisée', () => {
    ['stats', 'muscles', 'measures'].forEach(t => { A.ui.analysisTab = t; A.setTab('analysis'); assert(els.view.innerHTML.length > 100, t); });
    A.go('timer');
    assert(els.view.innerHTML.includes('<iframe class="tabata" src="tabata.html"'));
});

// ---------- semaine, suppression, Tabata ----------
test('sanitize : identifiants de séances uniques (nécessaires à la suppression)', () => {
    const d = A.sanitize({ logs: [{ ...log('2026-04-01', set('squat', 10, 0)), id: 'a' }, { ...log('2026-04-02', set('squat', 10, 0)), id: 'a' }, { ...log('2026-04-03', set('squat', 10, 0)), id: '' }] });
    const ids = d.logs.map(l => l.id);
    assert.strictEqual(new Set(ids).size, 3);
    assert(ids.every(Boolean));
});
test('programme de la semaine : répartition des jours d’un programme', () => {
    A.setData(A.freshData());
    const { keys } = A.weekRange(1);                                     // semaine prochaine : tous les jours sont à venir
    assert.strictEqual(keys.length, 7);
    assert.strictEqual(A.scheduleWeek('hautbas', 0, 1), true);
    let pl = plain(A.getData().planned);
    assert.deepStrictEqual(pl.map(p => p.date), [keys[0], keys[1], keys[3], keys[4]]);
    assert.deepStrictEqual(pl.map(p => p.src.idx), [0, 1, 2, 3]);
    assert.strictEqual(pl[0].name, A.getDays('hautbas', 0)[0].name);
    assert.strictEqual(A.scheduleWeek('ppl', 1, 1), true);               // remplace (confirm = oui) : 6 jours
    pl = plain(A.getData().planned);
    assert.strictEqual(pl.length, 6);
    assert(pl.every(p => p.src.pid === 'ppl' && p.src.lvl === 1));
    assert.strictEqual(A.scheduleWeek('inconnu', 0, 1), false);
    assert(JSON.parse(store.muscuProV2).planned.length === 6, 'sauvegardé');
});
test('suppression d’une séance : historique, statistiques et sauvegarde', () => {
    A.setData(A.sanitize({ logs: [{ ...log('2026-05-01', set('dev-couche', 12, 50)), id: 'x1' }, { ...log('2026-05-08', set('dev-couche', 12, 60)), id: 'x2' }] }));
    A.ui.trainTab = 'history'; A.setTab('train', true);
    assert(els.view.innerHTML.includes('data-act="delLog"') && els.view.innerHTML.includes('data-id="x2"'));
    A.deleteLog('x2');
    assert.deepStrictEqual(plain(A.getData().logs.map(l => l.id)), ['x1']);
    assert.strictEqual(JSON.parse(store.muscuProV2).logs.length, 1);
    assert.strictEqual(A.suggestKg('dev-couche', 20, 12).kg, 52.5, 'la charge proposée suit la séance restante');
    assert(!els.view.innerHTML.includes('data-id="x2"'), 'liste rafraîchie');
    A.deleteLog('inexistant');                                           // sans effet, sans erreur
    assert.strictEqual(A.getData().logs.length, 1);
});
test('Tabata : page jointe intégrée, installée une seule fois (par MuscuPro)', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'tabata.html'), 'utf8');
    assert(html.includes('Tabata') && html.includes('FIELDS') && html.includes('showModal'));
    assert(!/rel="manifest"|apple-touch-icon|serviceWorker\.register/.test(html));
    const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
    assert(sw.includes("'tabata.html'"));
});

test('charges avancées : toujours un palier chargeable (plus de 34,5 kg)', () => {
    A.PROGRAMS.forEach(p => A.getDays(p.id, 1).forEach(d => d.items.forEach(it => {
        if (!it.kg) return;
        const step = A.loadStep(A.getExercise(it.id), A.getDays(p.id, 0)[0] && it.kg);
        assert(Math.abs(it.kg / Math.min(step, 2.5) - Math.round(it.kg / Math.min(step, 2.5))) < 1e-9, `${p.id}/${it.id} = ${it.kg}`);
    })));
    assert.strictEqual(A.getDays('hautbas', 1)[0].items[0].kg, 35);
});
test('cleanEx : id dangereux ou en conflit refusés', () => {
    const ok = { name: 'Mon exo', group: 'Poitrine', main: ['pecs'] };
    assert.strictEqual(A.cleanEx({ ...ok, id: 'x"><img src=x onerror=alert(1)>' }), null);
    assert.strictEqual(A.cleanEx({ ...ok, id: 'dev-couche' }), null, 'id d’un exercice intégré');
    assert(A.cleanEx({ ...ok, id: 'xabc12' }));
});
test('séance en cours : jamais écrasée sans confirmation, abandon possible', () => {
    A.setData(A.freshData());
    A.startWorkout({ pid: 'hautbas', lvl: '0', idx: '0' });
    const w1 = A.getWorkout(); w1.entries[0].done = true;
    sandbox.confirm = () => false;
    A.startWorkout({ pid: 'ppl', lvl: '1', idx: '0' });
    assert.strictEqual(A.getWorkout(), w1, 'refus : la séance en cours est conservée');
    sandbox.confirm = () => true;
    A.abandonWorkout();
    assert.strictEqual(A.getWorkout(), null);
    assert.strictEqual(A.getData().logs.length, 0, 'rien n’est enregistré');
    assert.strictEqual(store.muscuProDraftV2, undefined, 'brouillon supprimé');
});
test('planifier : on peut créer sa séance depuis le calendrier', () => {
    A.setData(A.freshData());
    const date = A.dayKey();
    A.setModal({ type: 'pick', date, lvl: 0 });
    let html = A.modalBody();
    assert(html.includes('data-act="planCreate"') && html.includes('CRÉER MA SÉANCE'));
    A.openBuilder(null); A.getBuilder().planDate = date; A.getBuilder().name = 'Ma séance bras';
    A.getBuilder().items.push({ id: 'curl', sets: 3, reps: 12, kg: 8 });
    A.saveSession();
    const d = A.getData();
    assert.strictEqual(d.sessions.length, 1);
    assert.strictEqual(d.planned.length, 1);
    assert.deepStrictEqual(plain(d.planned[0].src), { mine: d.sessions[0].id });
    assert.strictEqual(d.planned[0].date, date);
    A.setModal({ type: 'pick', date, lvl: 0 });
    html = A.modalBody();
    assert(html.includes('Mes séances') && html.includes('Ma séance bras'));
});

test('transversal : sélecteur → fiche (ℹ️) et fiche → sélection / séance', () => {
    A.setData(A.freshData());
    A.setPick(A.newPick()); A.setBuilder({ id: null, name: '', items: [] });
    assert(A.pickRows().includes('data-act="pickInfo" data-id="dev-couche"'), 'bouton ℹ️ sur chaque ligne du sélecteur');
    // fiche ouverte depuis le sélecteur : on (dé)sélectionne l'exercice
    A.setStack([{ screen: 'train' }, { screen: 'builder' }, { screen: 'picker' }, { screen: 'exercise', params: { id: 'curl' } }]);
    A.viewExercise(A.getExercise('curl'));
    assert(A.getFoot().includes('data-act="exPick"') && A.getFoot().includes('AJOUTER À MA SÉANCE'));
    A.getPick().sel.push('curl'); A.viewExercise(A.getExercise('curl'));
    assert(A.getFoot().includes('RETIRER'));
    // fiche ouverte depuis la bibliothèque : ajouter à une séance
    A.setBuilder(null); A.setStack([{ screen: 'exercises' }, { screen: 'exercise', params: { id: 'curl' } }]);
    A.viewExercise(A.getExercise('curl'));
    assert(A.getFoot().includes('data-act="addTo" data-id="curl"'));
    // pas pendant une séance
    A.setStack([{ screen: 'train' }, { screen: 'play' }, { screen: 'exercise', params: { id: 'curl' } }]);
    A.viewExercise(A.getExercise('curl'));
    assert.strictEqual(A.getFoot(), '');
});
test('transversal : ajouter un exercice à une séance existante ou nouvelle', () => {
    A.setData(A.sanitize({ sessions: [{ id: 's1', name: 'Bras', items: [{ id: 'curl', sets: 3, reps: 12, kg: 8 }] }] }));
    assert.strictEqual(A.addExerciseToSession('s1', 'gainage'), 'added');
    assert.strictEqual(A.addExerciseToSession('s1', 'gainage'), 'dup', 'pas de doublon');
    assert.strictEqual(A.addExerciseToSession('nope', 'gainage'), null);
    assert.strictEqual(A.addExerciseToSession('s1', 'inconnu'), null);
    const it = plain(A.getData().sessions[0].items[1]);
    assert.deepStrictEqual(it, { id: 'gainage', sets: 3, reps: 30, kg: 0 }, 'gainage : 30 secondes par défaut');
    assert.deepStrictEqual(plain(A.defaultItem(A.getExercise('tapis'))), { id: 'tapis', min: 15 });
    assert.strictEqual(JSON.parse(store.muscuProV2).sessions[0].items.length, 2, 'sauvegardé');
    A.setModal({ type: 'addto', id: 'curl' });
    let html = A.modalBody();
    assert(html.includes('NOUVELLE SÉANCE') && html.includes('data-act="addToMine"') && html.includes('déjà dedans'));
    A.setData(A.freshData()); html = A.modalBody();
    assert(html.includes('pas encore de séance perso'));
    A.startSessionWith('pompes');
    assert.deepStrictEqual(plain(A.getBuilder().items), [{ id: 'pompes', sets: 3, reps: 12, kg: 0 }]);
    assert.strictEqual(A.getStack()[A.getStack().length - 1].screen, 'builder');
});

test('planifier : on visualise le contenu avant de choisir (aperçu de la séance)', () => {
    A.setData(A.freshData());
    const date = A.dayKey();
    A.setModal({ type: 'pick', date, lvl: 0 });
    let html = A.modalBody();
    assert(html.includes('data-act="planPreview"') && !html.includes('data-act="planSet"'), 'un tap ouvre l’aperçu, ne planifie plus');
    const opts = A.planOptions(0), i = opts.findIndex(o => o.src.pid === 'hautbas');
    A.setModal({ type: 'planview', date, lvl: 0, src: opts[i].src, name: opts[i].name });
    html = A.modalBody();
    const day = A.getDays('hautbas', 0)[0];
    day.items.forEach(it => assert(html.includes(A.getExercise(it.id).name), 'exercice listé : ' + it.id));
    assert(html.includes('4 × 8') && html.includes('PLANIFIER') && html.includes('data-act="planBack"') && html.includes('id="mdate"'));
    assert.strictEqual(A.getData().planned.length, 0, 'rien n’est planifié tant qu’on n’a pas confirmé');
});


// ---------- corrections v14 ----------
test('sanitize est pure : les exercices perso du fichier ne touchent pas l’état courant', () => {
    A.applyData(A.freshData());
    const before = A.allExercises().length;
    const raw = { customEx: [{ id: 'xperso1', name: 'Mon exo', group: 'Poitrine', main: ['pecs'] }], sessions: [{ id: 's1', name: 'S', items: [{ id: 'xperso1', sets: 3, reps: 10, kg: 0 }] }] };
    const next = A.sanitize(raw);
    assert.strictEqual(next.customEx.length, 1);
    assert.strictEqual(next.sessions[0].items.length, 1, 'la séance qui utilise l’exo perso est validée');
    assert.strictEqual(A.allExercises().length, before, 'état courant inchangé tant qu’on n’adopte pas');
    assert.strictEqual(A.getExercise('xperso1'), undefined);
    A.applyData(next);
    assert(A.getExercise('xperso1'), 'adopté après applyData');
    A.applyData(A.freshData());
    assert.strictEqual(A.getExercise('xperso1'), undefined);
});
test('mensurations : le sens « positif » dépend du type', () => {
    assert.strictEqual(A.measureImproved('Taille', -2), true);
    assert.strictEqual(A.measureImproved('Taille', 1), false);
    assert.strictEqual(A.measureImproved('Bras', 1), true);
    assert.strictEqual(A.measureImproved('Bras', -1), false);
    assert.strictEqual(A.measureImproved('Poitrine', 0), true);
});
test('1RM estimé (Epley)', () => {
    assert.strictEqual(A.est1RM(100, 1), 100);
    assert.strictEqual(A.est1RM(100, 10), 133.3);
    assert.strictEqual(A.est1RM(0, 10), 0);
    assert.strictEqual(A.best1RM([{ weight: '80', reps: '8' }, { weight: '90', reps: '3' }]), 101.3, '80 × 8 > 90 × 3');
});
test('vignettes : le SVG est calculé une seule fois par combinaison muscles / vue / cadrage', () => {
    const e = A.getExercise('dev-couche'), size = A.thumbCache.size;
    const a = A.exerciseThumb(e), b = A.exerciseThumb(e);
    assert.strictEqual(a, b);
    assert(A.thumbCache.size <= size + 1);
    assert(a.includes('<svg'));
});
test('analyse : records en 1RM estimé, sauvegarde regroupée avec les réglages', () => {
    A.applyData(A.sanitize({ logs: [log('2026-05-01', set('dev-couche', 10, 60))] }));
    A.ui.analysisTab = 'stats'; A.setTab('analysis');
    assert(els.view.innerHTML.includes('1RM estimé') && els.view.innerHTML.includes('80 kg'), '60 × 10 → 80 kg');
    assert(!els.view.innerHTML.includes('data-act="export"'), 'plus de sauvegarde sous Statistiques');
    A.ui.trainTab = 'dash'; A.setTab('train');
    assert(els.view.innerHTML.includes('data-act="export"') && els.view.innerHTML.includes('data-act="import"'), 'sauvegarde dans le tableau de bord');
});
test('version : index.html, sw.js et core.js concordent', () => {
    const root = path.join(__dirname, '..');
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const vs = new Set([...html.matchAll(/\?v=(\d+)/g)].map(m => m[1]));
    assert.strictEqual(vs.size, 1, 'paramètres ?v= différents : ' + [...vs]);
    const n = [...vs][0];
    assert(fs.readFileSync(path.join(root, 'sw.js'), 'utf8').includes(`'muscupro-v${n}'`), 'CACHE_VERSION');
    assert(fs.readFileSync(path.join(jsDir, 'core.js'), 'utf8').includes(`APP_VERSION = 'v${n}'`), 'APP_VERSION');
});
test('PWA : viewport sans blocage du zoom, icône maskable déclarée et mise en cache', () => {
    const root = path.join(__dirname, '..');
    assert(!/maximum-scale|user-scalable=no/.test(fs.readFileSync(path.join(root, 'index.html'), 'utf8')));
    const man = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
    const m = man.icons.find(i => i.purpose === 'maskable');
    assert(m && fs.existsSync(path.join(root, m.src)));
    assert(fs.readFileSync(path.join(root, 'sw.js'), 'utf8').includes(`'${m.src}'`));
    assert(man.icons.every(i => i.purpose !== 'any maskable'), 'purposes séparés');
});

test('planifier : toucher un exercice de l’aperçu ouvre sa fiche, ‹ rouvre l’aperçu', () => {
    A.applyData(A.freshData()); A.setTab('train');
    const date = A.dayKey(), opts = A.planOptions(0), i = opts.findIndex(o => o.src.pid === 'hautbas');
    A.setModal({ type: 'planview', date, lvl: 0, src: opts[i].src, name: opts[i].name });
    const html = A.modalBody();
    const first = A.getDays('hautbas', 0)[0].items[0].id;
    assert(html.includes(`data-act="planEx" data-id="${first}"`), 'chaque exercice de l’aperçu est cliquable');
    A.openExerciseFromModal(first);
    const top = A.getStack()[A.getStack().length - 1];
    assert.strictEqual(top.screen, 'exercise');
    assert.strictEqual(top.params.id, first);
    assert(els.view.innerHTML.includes('Instruction'), 'fiche avec instructions');
    assert(els.view.innerHTML.includes('VIDÉO'), 'et lien vidéo');
    assert.strictEqual(A.getData().planned.length, 0, 'rien n’est planifié au passage');
});

// ---------- v16 : sauvegarde, tabata, service worker ----------
const nLogs = n => Array.from({ length: n }, (_, i) => ({ ...log(`2026-11-${String(i + 1).padStart(2, '0')}`, set('squat', 10, 0)), id: 'b' + i }));
test('rappel de sauvegarde : seuils (3 séances sans sauvegarde, 5 nouvelles séances, 30 jours)', () => {
    const today = '2026-12-20', mk = (n, st = {}) => { const d = A.sanitize({ logs: nLogs(n), settings: st }); return d; };
    assert.strictEqual(A.backupStatus(mk(0), today).due, false, 'rien à sauvegarder');
    assert.strictEqual(A.backupStatus(mk(2), today).due, false);
    assert.strictEqual(A.backupStatus(mk(3), today).due, true, '3 séances jamais sauvegardées');
    assert.strictEqual(A.backupStatus(mk(8, { lastExport: '2026-12-10', exportedLogs: 4 }), today).due, false, '4 nouvelles, 10 jours');
    assert.strictEqual(A.backupStatus(mk(9, { lastExport: '2026-12-10', exportedLogs: 4 }), today).due, true, '5 nouvelles');
    assert.strictEqual(A.backupStatus(mk(5, { lastExport: '2026-11-01', exportedLogs: 4 }), today).due, true, '1 nouvelle, 49 jours');
    assert.strictEqual(A.backupStatus(mk(4, { lastExport: '2026-11-01', exportedLogs: 4 }), today).due, false, '0 nouvelle : rien à sauvegarder');
    assert.strictEqual(A.backupStatus(mk(3, { backupSnooze: '2026-12-25' }), today).due, false, 'reporté');
    assert.strictEqual(A.backupStatus(mk(3, { backupSnooze: '2026-12-19' }), today).due, true, 'report expiré');
    assert.strictEqual(A.daysBetween('2026-12-01', '2026-12-20'), 19);
    assert.strictEqual(A.addDays('2026-12-28', 7), '2027-01-04');
});
test('rappel de sauvegarde : bandeau, export, report, import', () => {
    A.applyData(A.sanitize({ logs: nLogs(3) }));
    assert(A.backupBanner().includes('data-act="export"') && A.backupBanner().includes('data-act="backupLater"'));
    A.ui.trainTab = 'dash'; A.setTab('train');
    assert(els.view.innerHTML.includes('Pense à sauvegarder') && els.view.innerHTML.includes('Dernière sauvegarde'));
    A.snoozeBackup();
    assert.strictEqual(A.backupBanner(), '', 'reporté : plus de bandeau');
    assert.strictEqual(A.getData().settings.backupSnooze, A.addDays(A.dayKey(), 7));
    A.markExported();
    const st = JSON.parse(store.muscuProV2).settings;
    assert.strictEqual(st.lastExport, A.dayKey());
    assert.strictEqual(st.exportedLogs, 3);
    assert.strictEqual(st.backupSnooze, '');
    assert.strictEqual(A.backupBanner(), '');
    const d = A.sanitize({ settings: { lastExport: 'hier', exportedLogs: -5, backupSnooze: 42 } });
    assert.deepStrictEqual(plain(d.settings), { rest: 60, sound: true, vibrate: true, lastExport: '', exportedLogs: 0, backupSnooze: '' }, 'valeurs invalides ignorées');
});
test('tabata.html : zoom autorisé ; sw.js met les polices Google en cache', () => {
    const root = path.join(__dirname, '..');
    assert(!/maximum-scale|user-scalable=no/.test(fs.readFileSync(path.join(root, 'tabata.html'), 'utf8')), 'tabata.html bloque le zoom');
    const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
    assert(sw.includes('fonts.googleapis.com') && sw.includes('fonts.gstatic.com') && sw.includes("'opaque'"));
});

// ---------- v17 : calories, tendinites ----------
test('calories : estimation par MET, poids par défaut, durée réelle bornée', () => {
    const f = n => Array.from({ length: n }, (_, i) => ({ exId: 'squat', setIdx: i, reps: '10', weight: '0', done: true }));
    const rest = () => 60;
    const a = A.estimateSession(f(10), rest, 70, 0);   // 10 séries × (45 + 60) s = 17,5 min
    assert.strictEqual(a.min, 18);
    assert.strictEqual(a.kcal, Math.round(70 * (17.5 / 60) * 4.5));
    assert.strictEqual(a.estimated, false);
    assert.strictEqual(A.estimateSession(f(10), rest, 0, 0).kg, 70, 'poids par défaut');
    assert.strictEqual(A.estimateSession(f(10), rest, 0, 0).estimated, true);
    assert(A.estimateSession(f(10), rest, 70, 600).kcal <= Math.round(70 * (17.5 * 1.8 / 60) * 4.5) + 1, 'séance oubliée ouverte : plafonnée');
    assert(A.estimateSession(f(10), rest, 70, 1).kcal >= Math.round(70 * (17.5 * 0.5 / 60) * 4.5) - 1, 'durée trop courte : plancher');
    const c = A.estimateSession([{ exId: 'course', cardio: true, minutes: '30', done: true }, { exId: 'squat', setIdx: 0, reps: '5', weight: '0', done: false }], rest, 60, 0);
    assert.strictEqual(c.kcal, 300, 'course : 10 MET × 60 kg × 0,5 h');
    assert.strictEqual(c.min, 30);
    assert.strictEqual(A.estimateSession([], rest, 70, 0).kcal, 0, 'rien de coché : 0 kcal');
    assert(A.cardioMet('marche-rapide') < A.cardioMet('sprints') && A.cardioMet('inconnu') === 7);
});
test('calories : conservées dans la séance enregistrée, validées à l’import', () => {
    const d = A.sanitize({ logs: [{ ...nLogs(1)[0], min: 40, kcal: 250 }, { ...nLogs(2)[1], min: -5, kcal: 'abc' }] });
    assert.strictEqual(d.logs[0].kcal, 250); assert.strictEqual(d.logs[0].min, 40);
    assert.strictEqual(d.logs[1].kcal, 0); assert.strictEqual(d.logs[1].min, 0);
});
test('tendinites : catégorie dédiée avec exercices lents ou isométriques', () => {
    const t = A.EXERCISES.filter(e => e.group === 'Tendinites');
    assert(t.length >= 15, 'au moins 15 exercices');
    assert(A.GROUPS.some(g => g.name === 'Tendinites'));
    assert(t.some(e => e.unit === 's'), 'des isométriques en secondes');
    assert(t.every(e => e.type === 'force' && e.steps.some(s => /secondes|douleur/.test(s))), 'consigne de tempo ou de douleur');
});

test('tendinites : jamais de hausse de charge automatique (la douleur décide, pas le tableau)', () => {
    A.setData(A.sanitize({ logs: [log('2026-03-01', set('ext-poignet-excentrique', 12, 2), set('ext-poignet-excentrique', 12, 2))] }));
    assert.deepStrictEqual(plain(A.suggestKg('ext-poignet-excentrique', 1, 12)), { kg: 2, up: false });
    A.setData(A.sanitize({ logs: [log('2026-03-01', set('curl', 12, 2), set('curl', 12, 2))] }));
    assert.strictEqual(A.suggestKg('curl', 1, 12).up, true, 'les autres exercices progressent toujours');
});
test('tendinites : encadré de prudence sur la fiche et historique des isométriques en secondes', () => {
    assert(A.viewExercise(A.getExercise('poignet-isometrique')).includes('3/10'));
    assert(!A.viewExercise(A.getExercise('curl')).includes('3/10'));
});

// ---------- cohérence des actions ----------
test('chaque data-act utilisé dans le code a un « case » dans le gestionnaire', () => {
    const all = FILES.concat('app').map(f => fs.readFileSync(path.join(jsDir, f + '.js'), 'utf8')).join('\n');
    const handled = new Set([...fs.readFileSync(path.join(jsDir, 'app.js'), 'utf8').matchAll(/case '([A-Za-z]+)'/g)].map(m => m[1]));
    const used = new Set([...all.matchAll(/data-act="([A-Za-z]+)"/g)].map(m => m[1]));
    const missing = [...used].filter(a => !handled.has(a));
    assert.deepStrictEqual(missing, []);
});
test('plus de reste de l’ancien système de programme actif ni de footer par regex', () => {
    const all = FILES.concat('app').map(f => fs.readFileSync(path.join(jsDir, f + '.js'), 'utf8')).join('\n');
    ['data.active', 'levelDone', 'footer-fixed', 'startProgram', 'tmToggle', 'updateTimerView', 'settings.timer'].forEach(w => assert(!all.includes(w), w));
});

console.log(`\n${passed} réussis, ${failed} échoués`);
process.exit(failed ? 1 : 0);
