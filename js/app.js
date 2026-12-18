'use strict';

/* ==========================================================================
   MuscuPro — logique principale
   Navigation : une pile d'écrans (stack). Chaque onglet repart de son écran
   racine quand on le touche, et le bouton ‹ revient à l'écran précédent.
   ========================================================================== */

const STORAGE_KEY = 'muscuProData';
const DRAFT_KEY = 'muscuProDraft';

// ---------- Utilitaires ----------
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = n => String(n).padStart(2, '0');
const toNum = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const DAYS = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.'];

function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2500);
}

// ---------- Données ----------
let data = { logs: [], weights: [] };

function loadData() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (isObj(raw)) {
            data.logs = Array.isArray(raw.logs) ? raw.logs.filter(l => isObj(l) && Array.isArray(l.entries)) : [];
            data.weights = Array.isArray(raw.weights) ? raw.weights.filter(w => isObj(w) && Number.isFinite(Number(w.kg))) : [];
        }
    } catch (e) { /* données illisibles : on repart de zéro */ }
}
function saveData() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
    catch (e) { toast('⚠️ Sauvegarde impossible'); }
}

// ---------- Navigation ----------
let tab = 'plans';
let stack = [{ screen: 'plans' }];
const ROOTS = { plans: 'plans', exercises: 'exercises', progress: 'progress' };
let calCursor = (() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; })();
let filters = { q: '', muscle: null, place: null, equipment: null };
let workout = null;   // { planId, entries[] } — séance en cours

function setTab(t) {
    tab = t;
    stack = [{ screen: ROOTS[t] }];
    render();
}
function go(screen, params = {}) {
    stack.push({ screen, params });
    render();
}
function back() {
    if (stack.length > 1) stack.pop();
    render();
}
const current = () => stack[stack.length - 1];

function render() {
    const { screen, params } = current();
    $('back').hidden = stack.length === 1;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    const view = $('view');
    let html = '', title = 'MuscuPro';
    switch (screen) {
        case 'plans': html = viewPlans(); title = 'Entraînements'; break;
        case 'planDetail': { const p = planById(params.id); html = viewPlanDetail(p); title = p.name; break; }
        case 'workout': { const p = planById(params.id); html = viewWorkout(p); title = 'Séance'; break; }
        case 'exercises': html = viewExercises(); title = 'Exercices'; break;
        case 'exerciseDetail': { const e = getExercise(params.id); html = viewExerciseDetail(e, params.tab || 'Infos'); title = 'Exercice'; break; }
        case 'progress': html = viewProgress(); title = 'Suivi'; break;
    }
    view.innerHTML = html;
    $('title').textContent = title;
    view.scrollTop = 0;
    if (screen === 'exercises') renderExerciseList();
    if (screen === 'workout') updateWorkoutProgress();
}

const planById = id => PLANS.find(p => p.id === id);

// ---------- Composants ----------
function chips(options, active, key) {
    return `<div class="chips">
        <button class="chip ${!active ? 'active' : ''}" data-act="filter" data-key="${key}" data-val="">Tous</button>
        ${options.map(o => `<button class="chip ${active === o ? 'active' : ''}" data-act="filter" data-key="${key}" data-val="${esc(o)}">${esc(o)}</button>`).join('')}
    </div>`;
}
function ringClass(p) { return p >= 100 ? 'full' : p > 0 ? 'mid' : ''; }

function barChart(items, color) {
    if (!items.length) return '<div class="empty">Pas encore de données.</div>';
    const max = Math.max(...items.map(i => i.value), 1);
    return `<div class="chart">${items.map(i => `
        <div class="col"><span>${i.value}</span>
        <i style="height:${Math.max(3, (i.value / max) * 100)}px;${color ? 'background:' + color : ''}"></i>
        <span>${esc(i.label)}</span></div>`).join('')}</div>`;
}

// ---------- Écran : entraînements ----------
function lastPct(planId) {
    const l = [...data.logs].reverse().find(x => x.planId === planId);
    return l && l.total ? Math.round((l.done / l.total) * 100) : 0;
}
let planPlace = null;
function viewPlans() {
    const list = PLANS.filter(p => !planPlace || p.place === planPlace);
    const resume = workout && planById(workout.planId)
        ? `<div class="card" data-act="resume" style="background:#fff3dc"><div class="grow"><div class="name">▶️ Séance en cours</div>
           <div class="muted">${esc(planById(workout.planId).name)} · toucher pour reprendre</div></div><span class="arrow">›</span></div>` : '';
    return `<h2 class="page">Choisis ta séance</h2>${resume}
        ${chips(['Salle', 'Maison'], planPlace, 'planPlace')}
        <div style="height:8px"></div>
        ${list.map(p => {
            const pct = lastPct(p.id);
            return `<div class="card" data-act="plan" data-id="${p.id}">
                <div class="ring ${ringClass(pct)}">${pct}%</div>
                <div class="grow"><div class="name">${esc(p.name)}</div>
                <div class="muted">${esc(p.place)} · ${esc(p.level)} · ${p.items.length} exercices</div></div>
                <span class="arrow">›</span></div>`;
        }).join('')}`;
}

function viewPlanDetail(p) {
    return `<div class="muted" style="margin-bottom:10px">${esc(p.place)} · ${esc(p.level)}</div>
        ${p.items.map(it => {
            const e = getExercise(it.id);
            return `<div class="card" data-act="exercise" data-id="${it.id}">
                <div class="grow"><div class="name">${esc(e.name)}</div>
                <div class="muted">${it.sets} × ${it.reps}${it.weight ? ` × ${it.weight} kg` : ''}</div></div>
                <span class="arrow">›</span></div>`;
        }).join('')}
        <div class="footer-fixed"><button class="btn" data-act="start" data-id="${p.id}">COMMENCER L'ENTRAÎNEMENT</button></div>`;
}

// ---------- Écran : séance ----------
function startWorkout(planId) {
    const p = planById(planId);
    workout = {
        planId,
        entries: p.items.flatMap(it => Array.from({ length: it.sets }, (_, i) => ({
            exId: it.id, setIdx: i, reps: String(it.reps), weight: String(it.weight), done: false
        })))
    };
    saveDraft();
    go('workout', { id: planId });
}
function saveDraft() {
    try { workout ? localStorage.setItem(DRAFT_KEY, JSON.stringify(workout)) : localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
}
function viewWorkout(p) {
    if (!workout || workout.planId !== p.id) return '<div class="empty">Séance introuvable.</div>';
    return `<div class="bar"><div id="wbar"></div></div>
        <div class="muted" id="wlabel" style="margin:-6px 0 10px"></div>
        ${p.items.map(it => `
            <div class="block">
                <div class="name">${esc(getExercise(it.id).name)}</div>
                <div class="set head"><span>Série</span><span>Kg</span><span>Reps</span><span>OK</span></div>
                ${workout.entries.map((e, idx) => e.exId !== it.id ? '' : `
                    <div class="set">
                        <span>${e.setIdx + 1}</span>
                        <input type="text" inputmode="decimal" data-idx="${idx}" data-field="weight" value="${esc(e.weight)}">
                        <input type="text" inputmode="numeric" data-idx="${idx}" data-field="reps" value="${esc(e.reps)}">
                        <button class="check ${e.done ? 'on' : ''}" data-act="check" data-idx="${idx}">✓</button>
                    </div>`).join('')}
            </div>`).join('')}
        <div style="height:70px"></div>
        <div class="footer-fixed"><button class="btn" data-act="finish">TERMINER LA SÉANCE</button></div>`;
}
function updateWorkoutProgress() {
    if (!workout) return;
    const done = workout.entries.filter(e => e.done).length;
    const pct = Math.round((done / workout.entries.length) * 100);
    const bar = $('wbar'), label = $('wlabel');
    if (bar) bar.style.width = pct + '%';
    if (label) label.textContent = `${done} / ${workout.entries.length} séries · ${pct}%`;
}
function finishWorkout() {
    if (!workout) return;
    const p = planById(workout.planId);
    const done = workout.entries.filter(e => e.done).length;
    const total = workout.entries.length;
    data.logs.push({ id: String(Date.now()), date: dayKey(), planId: p.id, planName: p.name, done, total, entries: workout.entries });
    saveData();
    const pct = Math.round((done / total) * 100);
    workout = null;
    saveDraft();
    toast(pct === 100 ? '🏆 Bravo ! Séance complète' : `✅ Séance enregistrée (${pct}%)`);
    setTab('plans');
}

// ---------- Écran : exercices ----------
function viewExercises() {
    return `<input class="input" id="search" type="search" placeholder="🔍 Chercher" value="${esc(filters.q)}" autocomplete="off">
        <div class="section" style="margin-top:12px">Lieu</div>${chips(PLACES, filters.place, 'place')}
        <div class="section" style="margin-top:6px">Muscles</div>${chips(MUSCLES, filters.muscle, 'muscle')}
        <div class="section" style="margin-top:6px">Équipement</div>${chips(EQUIPMENTS, filters.equipment, 'equipment')}
        <div id="exlist" style="margin-top:10px"></div>`;
}
function normalize(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function renderExerciseList() {
    const q = normalize(filters.q.trim());
    const list = EXERCISES.filter(e =>
        (!filters.muscle || e.muscle === filters.muscle) &&
        (!filters.place || e.place === filters.place) &&
        (!filters.equipment || e.equipment === filters.equipment) &&
        (!q || normalize(e.name).includes(q)));
    $('exlist').innerHTML = list.map(e => `
        <div class="card" data-act="exercise" data-id="${e.id}">
            <div class="grow"><div class="name">${esc(e.name)}</div>
            <div class="muted">${esc(e.muscle)} · ${esc(e.place)} · ${esc(e.equipment)}</div></div>
            <span class="arrow">›</span></div>`).join('') || '<div class="empty">Aucun exercice trouvé.</div>';
}

function exerciseHistory(exId) {
    return data.logs.map(l => {
        const sets = l.entries.filter(e => e.exId === exId && e.done);
        if (!sets.length) return null;
        return { date: l.date, w: Math.max(...sets.map(s => toNum(s.weight))), r: Math.max(...sets.map(s => toNum(s.reps))) };
    }).filter(Boolean);
}
function viewExerciseDetail(e, t) {
    const hist = exerciseHistory(e.id).slice(-7);
    const fmt = d => d.slice(8, 10) + '.' + d.slice(5, 7);
    const head = `<div class="chips">${['Infos', 'Historique'].map(x =>
        `<button class="chip ${t === x ? 'active' : ''}" data-act="exTab" data-id="${e.id}" data-tab="${x}">${x}</button>`).join('')}</div>
        <h2 class="page" style="margin-top:10px">${esc(e.name)}</h2>
        <div class="muted">${esc(e.muscle)} · ${esc(e.place)} · ${esc(e.equipment)}</div>`;
    if (t === 'Infos') {
        return head + `<div class="section">Instructions</div>` +
            e.steps.map((s, i) => `<div class="step"><div class="num">${i + 1}</div><div>${esc(s)}</div></div>`).join('');
    }
    return head + `<div class="section">Charge max (kg)</div>${barChart(hist.map(h => ({ label: fmt(h.date), value: h.w })), 'var(--orange)')}
        <div class="section">Répétitions max</div>${barChart(hist.map(h => ({ label: fmt(h.date), value: h.r })), 'var(--primary)')}`;
}

// ---------- Écran : suivi ----------
function viewProgress() {
    const byDay = {};
    data.logs.forEach(l => { const p = l.total ? Math.round(l.done / l.total * 100) : 0; byDay[l.date] = Math.max(byDay[l.date] || 0, p); });

    const first = new Date(calCursor.y, calCursor.m, 1);
    const offset = (first.getDay() + 6) % 7;
    const nb = new Date(calCursor.y, calCursor.m + 1, 0).getDate();
    const cells = [...Array(offset).fill(null), ...Array.from({ length: nb }, (_, i) => i + 1)];
    const tone = p => p >= 100 ? 'var(--accent)' : p >= 70 ? 'var(--ok)' : 'var(--orange)';
    const cal = DAYS.map(d => `<div class="dow">${d}</div>`).join('') + cells.map(d => {
        if (!d) return '<div class="cell"></div>';
        const k = `${calCursor.y}-${pad2(calCursor.m + 1)}-${pad2(d)}`;
        const p = byDay[k];
        return `<div class="cell">${d}${p !== undefined ? `<br><span class="badge" style="background:${tone(p)}">${p}%</span>` : ''}</div>`;
    }).join('');

    // Séances par semaine (6 dernières semaines)
    const weekly = [];
    const now = new Date();
    for (let w = 5; w >= 0; w--) {
        const end = new Date(now); end.setDate(now.getDate() - w * 7);
        const start = new Date(end); start.setDate(end.getDate() - 6);
        weekly.push({ label: `S-${w}`, value: data.logs.filter(l => l.date >= dayKey(start) && l.date <= dayKey(end)).length });
    }

    // Poids
    const ws = data.weights;
    const last = ws[ws.length - 1], prev = ws[ws.length - 2];
    const diff = last && prev ? ` (${last.kg - prev.kg > 0 ? '+' : ''}${(last.kg - prev.kg).toFixed(1)} kg)` : '';

    // Muscles
    const count = {};
    data.logs.forEach(l => l.entries.forEach(e => {
        if (!e.done) return;
        const ex = getExercise(e.exId);
        if (ex) count[ex.muscle] = (count[ex.muscle] || 0) + 1;
    }));
    const total = Object.values(count).reduce((a, b) => a + b, 0);
    const muscles = Object.entries(count).sort((a, b) => b[1] - a[1]);

    return `<div class="stats">
            <div class="stat"><b>${data.logs.length}</b><span class="muted">séances</span></div>
            <div class="stat"><b>${data.logs.reduce((s, l) => s + l.done, 0)}</b><span class="muted">séries faites</span></div>
        </div>

        <div class="section">Calendrier d’entraînement</div>
        <div class="cal-head"><button data-act="month" data-d="-1">←</button><span>${MONTHS[calCursor.m]} ${calCursor.y}</span><button data-act="month" data-d="1">→</button></div>
        <div class="cal">${cal}</div>

        <div class="section">Séances par semaine</div>${barChart(weekly, 'var(--primary)')}

        <div class="section">Mon poids</div>
        <div>${last ? `Poids actuel : <b>${last.kg} kg</b>${diff}` : '<span class="muted">Aucune mesure</span>'}</div>
        <div class="row" style="margin:10px 0">
            <input class="input" id="wInput" type="text" inputmode="decimal" placeholder="ex. 72,5">
            <button class="btn small" data-act="addWeight">AJOUTER</button>
        </div>
        ${barChart(ws.slice(-7).map(w => ({ label: w.date.slice(8, 10) + '.' + w.date.slice(5, 7), value: w.kg })), 'var(--orange)')}

        <div class="section">Muscles travaillés</div>
        ${muscles.length ? muscles.map(([m, n]) => { const p = Math.round(n / total * 100); return `<div class="mrow"><div class="top"><span>${esc(m)}</span><span class="muted">${p}%</span></div><div class="track"><div style="width:${p}%"></div></div></div>`; }).join('')
            : '<div class="muted">Termine une séance pour voir la répartition.</div>'}

        <div class="section">Mes données</div>
        <div class="row">
            <button class="btn outline" data-act="export">📤 Exporter</button>
            <button class="btn outline" data-act="import">📥 Importer</button>
        </div>
        <button class="btn danger" data-act="reset" style="margin-top:8px">🗑️ Tout effacer</button>
        <p class="muted center" style="margin-top:12px">Les données restent sur cet appareil. Pense à exporter de temps en temps.</p>`;
}

function addWeight() {
    const v = parseFloat(String($('wInput').value).replace(',', '.'));
    if (!Number.isFinite(v) || v < 20 || v > 400) { toast('⚠️ Entre un poids en kg'); return; }
    const today = dayKey();
    data.weights = [...data.weights.filter(w => w.date !== today), { date: today, kg: v }].sort((a, b) => a.date.localeCompare(b.date));
    saveData();
    toast('✅ Poids enregistré');
    render();
}

// ---------- Export / Import ----------
function exportData() {
    const json = JSON.stringify({ ...data, exportDate: new Date().toISOString(), version: 1 }, null, 2);
    const name = `muscupro-${dayKey()}.json`;
    (async () => {
        try {
            const file = new File([json], name, { type: 'application/json' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'MuscuPro' }); return; }
        } catch (e) { if (e && e.name === 'AbortError') return; }
        try {
            const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
            const a = document.createElement('a');
            a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            toast('📤 Données exportées');
        } catch (e) { toast('❌ Export impossible'); }
    })();
}
function importData() {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json,application/json';
    input.onchange = ev => {
        const f = ev.target.files[0]; if (!f) return;
        const r = new FileReader();
        r.onload = e => {
            try {
                const d = JSON.parse(e.target.result);
                if (!isObj(d) || !Array.isArray(d.logs)) { toast('❌ Fichier invalide'); return; }
                if (!confirm('Remplacer tes données actuelles par celles du fichier ?')) return;
                data.logs = d.logs.filter(l => isObj(l) && Array.isArray(l.entries));
                data.weights = Array.isArray(d.weights) ? d.weights : [];
                saveData(); render(); toast('📥 Données importées');
            } catch (err) { toast('❌ Erreur à l’import'); }
        };
        r.readAsText(f);
    };
    input.click();
}
function resetAll() {
    if (!confirm('Effacer tout l’historique et les mesures de poids ?')) return;
    data = { logs: [], weights: [] };
    saveData(); render(); toast('🗑️ Données effacées');
}

// ---------- Événements (délégation : un seul écouteur, aucun état « collé ») ----------
document.addEventListener('click', e => {
    const tabBtn = e.target.closest('#tabs button');
    if (tabBtn) { setTab(tabBtn.dataset.tab); return; }
    if (e.target.closest('#back')) { back(); return; }

    const el = e.target.closest('[data-act]');
    if (!el) return;
    const { act, id, key, val, idx } = el.dataset;
    switch (act) {
        case 'plan': go('planDetail', { id }); break;
        case 'start': startWorkout(id); break;
        case 'resume': go('workout', { id: workout.planId }); break;
        case 'exercise': go('exerciseDetail', { id }); break;
        case 'exTab': stack[stack.length - 1].params = { id, tab: el.dataset.tab }; render(); break;
        case 'filter':
            if (key === 'planPlace') planPlace = val || null; else filters[key] = val || null;
            if (key === 'planPlace') render();
            else { document.querySelectorAll(`[data-act="filter"][data-key="${key}"]`).forEach(b => b.classList.toggle('active', b.dataset.val === (val || ''))); renderExerciseList(); }
            break;
        case 'check': {
            const en = workout.entries[Number(idx)];
            en.done = !en.done; el.classList.toggle('on', en.done);
            saveDraft(); updateWorkoutProgress(); break;
        }
        case 'finish': {
            const done = workout.entries.filter(x => x.done).length;
            if (done === 0 && !confirm('Aucune série cochée. Enregistrer quand même ?')) break;
            finishWorkout(); break;
        }
        case 'month': {
            const d = new Date(calCursor.y, calCursor.m + Number(el.dataset.d), 1);
            calCursor = { y: d.getFullYear(), m: d.getMonth() }; render(); break;
        }
        case 'addWeight': addWeight(); break;
        case 'export': exportData(); break;
        case 'import': importData(); break;
        case 'reset': resetAll(); break;
    }
});

document.addEventListener('input', e => {
    if (e.target.id === 'search') { filters.q = e.target.value; renderExerciseList(); return; }
    const f = e.target.dataset && e.target.dataset.field;
    if (f && workout) {
        workout.entries[Number(e.target.dataset.idx)][f] = e.target.value.replace(',', '.');
        saveDraft();
    }
});

// ---------- Démarrage ----------
loadData();
try {   // reprend une séance interrompue (app fermée par le téléphone)
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (isObj(d) && planById(d.planId) && Array.isArray(d.entries)) {
        workout = d;   // proposée via « Séance en cours » sur l'accueil
    }
} catch (e) { /* ignore */ }
render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // Nouvelle version installée : on recharge une seule fois pour ne jamais rester sur l'ancienne page
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController && !window.__reloaded) { window.__reloaded = true; location.reload(); }
    });
}
