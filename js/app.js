'use strict';

/* ==========================================================================
   MuscuPro — logique principale
   Navigation : une pile d'écrans. Toucher un onglet repart toujours de sa racine ;
   le bouton ‹ revient à l'écran précédent.
   ========================================================================== */

const STORAGE_KEY = 'muscuProV2';
const DRAFT_KEY = 'muscuProDraftV2';

// ---------- Utilitaires ----------
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = n => String(n).padStart(2, '0');
const toNum = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const r1 = n => Math.round(n * 10) / 10;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const fmtDate = k => new Date(k + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const fmtShort = k => k.slice(8, 10) + '.' + k.slice(5, 7);
const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const DAYS = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.'];
const MEASURE_TYPES = ['Poitrine', 'Taille', 'Hanches', 'Bras', 'Cuisse'];

function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2500);
}

// ---------- Données ----------
const defaultActive = () => ({ programId: 'general', level: 0, dayIdx: 0, levelDone: false });
let data = { logs: [], weights: [], measures: [], favorites: [], active: defaultActive() };

function loadData() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (!isObj(raw)) return;
        data.logs = Array.isArray(raw.logs) ? raw.logs.filter(l => isObj(l) && Array.isArray(l.entries)) : [];
        data.weights = Array.isArray(raw.weights) ? raw.weights.filter(w => isObj(w) && Number.isFinite(Number(w.kg))) : [];
        data.measures = Array.isArray(raw.measures) ? raw.measures.filter(m => isObj(m) && Number.isFinite(Number(m.value))) : [];
        data.favorites = Array.isArray(raw.favorites) ? raw.favorites.filter(id => getExercise(id)) : [];
        const a = raw.active;
        if (isObj(a) && PROGRAMS.some(p => p.id === a.programId)) {
            data.active = { programId: a.programId, level: Math.min(toNum(a.level), LEVELS.length - 1), dayIdx: Math.max(0, toNum(a.dayIdx)), levelDone: !!a.levelDone };
        }
    } catch (e) { /* données illisibles : on repart de zéro */ }
}
function saveData() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
    catch (e) { toast('⚠️ Sauvegarde impossible'); }
}

// ---------- État de l'interface ----------
let tab = 'train';
let stack = [{ screen: 'train' }];
const ROOTS = { train: 'train', exercises: 'exercises', analysis: 'analysis', more: 'more' };
const ui = { trainTab: 'dash', analysisTab: 'stats', period: 'week', bodyView: 'front', exTab: 'Infos', q: '' };
let calCursor = (() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; })();
let custom = { place: [], muscles: [], equipment: [] };
let customDay = null;
let workout = null;     // { ctx, day, entries[] }
let measureType = 'Taille';

function setTab(t) { tab = t; stack = [{ screen: ROOTS[t] }]; render(); }
function go(screen, params = {}) { stack.push({ screen, params }); render(); }
function back() { if (stack.length > 1) stack.pop(); render(); }
const current = () => stack[stack.length - 1];

// ---------- Contexte d'un jour d'entraînement ----------
function dayContext(p) {
    if (p.custom) return { day: customDay, pid: 'custom', lvl: 0, idx: 0, label: 'Séance personnalisée', custom: true };
    const days = getDays(p.pid, p.lvl);
    return { day: days[p.idx], pid: p.pid, lvl: p.lvl, idx: p.idx, label: `Jour ${p.idx + 1} d'entraînement` };
}
function latestLog(pid, lvl, idx) {
    return [...data.logs].reverse().find(l => l.pid === pid && l.lvl === lvl && l.idx === idx);
}
const logPct = l => (l && l.total ? Math.round((l.done / l.total) * 100) : 0);
function exercisePct(log, exId) {
    if (!log) return null;
    const en = log.entries.filter(e => e.exId === exId);
    return en.length ? Math.round((en.filter(e => e.done).length / en.length) * 100) : null;
}
const ringClass = p => (p >= 100 ? 'full' : p > 0 ? 'mid' : '');

// ---------- Composants communs ----------
function tabsRow(items, active, key) {
    return `<div class="seg">${items.map(([v, l]) => `<button class="${active === v ? 'on' : ''}" data-act="ui" data-key="${key}" data-val="${v}">${l}</button>`).join('')}</div>`;
}

function lineChart(series, labels, o = {}) {
    const n = labels.length;
    if (!n) return '<div class="empty">Pas encore de données.</div>';
    const W = 340, H = o.height || 170, pl = 34, pr = series.length > 1 ? 34 : 14, pt = 22, pb = 24;
    const x = i => (n === 1 ? (pl + W - pr) / 2 : pl + (i * (W - pl - pr)) / (n - 1));
    let svg = `<svg class="lchart" viewBox="0 0 ${W} ${H}">`;
    for (let g = 0; g < 3; g++) { const gy = pt + (g * (H - pt - pb)) / 2; svg += `<line x1="${pl}" x2="${W - pr}" y1="${gy}" y2="${gy}" stroke="#e4e9ee" stroke-width="1"/>`; }
    series.forEach((s, si) => {
        let min = Math.min(...s.values), max = Math.max(...s.values);
        if (min === max) { min -= 1; max += 1; }
        const y = v => pt + (1 - (v - min) / (max - min)) * (H - pt - pb);
        const pts = s.values.map((v, i) => [x(i), y(v)]);
        if (o.area) svg += `<path d="M${pts[0][0]} ${H - pb} L${pts.map(p => p.join(' ')).join(' L')} L${pts[pts.length - 1][0]} ${H - pb}Z" fill="${s.color}" opacity=".22"/>`;
        svg += `<polyline fill="none" stroke="${s.color}" stroke-width="2" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
        pts.forEach(p => { svg += `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#fff" stroke="${s.color}" stroke-width="2"/>`; });
        const last = pts[pts.length - 1], lv = s.values[s.values.length - 1];
        svg += `<g transform="translate(${last[0]} ${last[1] - 15})"><rect x="-16" y="-10" width="32" height="18" rx="9" fill="${s.color}"/><text text-anchor="middle" y="3" font-size="10" font-weight="700" fill="#fff">${r1(lv)}</text></g>`;
        const side = si === 0 ? [4, 'start'] : [W - 4, 'end'];
        [max, (max + min) / 2, min].forEach((v, g) => { svg += `<text x="${side[0]}" y="${pt + (g * (H - pt - pb)) / 2 + 3}" font-size="9" fill="${s.color}" text-anchor="${side[1]}">${Math.round(v)}</text>`; });
    });
    labels.forEach((l, i) => { svg += `<text x="${x(i)}" y="${H - 6}" font-size="9" fill="#7B8794" text-anchor="middle">${esc(l)}</text>`; });
    return svg + '</svg>';
}

function barChart(items, color) {
    if (!items.length) return '<div class="empty">Pas encore de données.</div>';
    const max = Math.max(...items.map(i => i.value), 1);
    return `<div class="chart">${items.map(i => `<div class="col"><span>${r1(i.value)}</span><i style="height:${Math.max(3, (i.value / max) * 100)}px;${color ? 'background:' + color : ''}"></i><span>${esc(i.label)}</span></div>`).join('')}</div>`;
}

function donut(items) {
    const total = items.reduce((s, i) => s + i.value, 0);
    if (!total) return '';
    const R = 52, C = 2 * Math.PI * R;
    let off = 0, arcs = '';
    items.forEach(i => {
        const len = (i.value / total) * C;
        arcs += `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${i.color}" stroke-width="22" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`;
        off += len;
    });
    return `<svg class="donut" viewBox="0 0 140 140">${arcs}<text x="70" y="75" text-anchor="middle" font-size="18" font-weight="800" fill="#2F4A6D">${Math.round(total)}</text><text x="70" y="90" text-anchor="middle" font-size="8" fill="#7B8794">séries</text></svg>`;
}

// ---------- Rendu ----------
function render() {
    const { screen, params = {} } = current();
    $('back').hidden = stack.length === 1;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    let html = '', title = 'MuscuPro';
    switch (screen) {
        case 'train': html = viewTrain(); title = 'Entraînements'; break;
        case 'day': html = viewDay(params); title = 'Exercices'; break;
        case 'workout': html = viewWorkout(); title = 'Séance'; break;
        case 'exercises': html = viewExercises(); title = 'Exercices'; break;
        case 'group': html = viewGroup(params.group); title = params.group; break;
        case 'exercise': { const e = getExercise(params.id); html = viewExercise(e); title = e.group; break; }
        case 'analysis': html = viewAnalysis(); title = 'Analyse'; break;
        case 'more': html = viewMore(); title = 'Plus'; break;
    }
    const view = $('view');
    view.innerHTML = html;
    $('title').textContent = title;
    view.scrollTop = 0;
    if (screen === 'workout') updateWorkoutProgress();
}

// ---------- Entraînements : tableau de bord ----------
function viewTrain() {
    const sub = ui.trainTab;
    const head = tabsRow([['dash', 'Tableau de bord'], ['history', 'Entraînements'], ['programs', 'Programmes']], sub, 'trainTab');
    if (sub === 'history') return head + viewHistory();
    if (sub === 'programs') return head + viewPrograms();
    return head + viewDash();
}

function viewDash() {
    const a = data.active;
    const prog = PROGRAMS.find(p => p.id === a.programId);
    const days = getDays(a.programId, a.level);
    const doneCount = data.logs.filter(l => l.pid === a.programId && l.lvl === a.level).length;
    const stars = a.level === 0 ? '★☆☆☆' : '★★★☆';

    let html = '';
    if (workout) {
        html += `<div class="card warn" data-act="resume"><div class="grow"><div class="name">▶️ Séance en cours</div><div class="muted">${esc(workout.day.name)} · toucher pour reprendre</div></div><span class="arrow">›</span></div>`;
    }
    html += `<div class="banner">
        <div class="bt">${esc(prog.name)}</div>
        <div class="bm">${prog.place === 'Salle' ? '🏢' : '🏠'} ${esc(prog.place)} · <span class="stars">${stars}</span> ${LEVELS[a.level]}</div>
        <div class="bs">${days.length} jours d'entraînement (${prog.perWeek} séances par semaine)</div>
        <div class="bm">Entraînements effectués : ${doneCount}</div></div>`;

    if (a.levelDone) {
        const hasNext = a.level + 1 < LEVELS.length;
        html += `<div class="section">Entraînement suivant</div>
            <div class="congrats"><div class="trophy">🏆</div>
            <div><div class="name">Félicitations !</div><div>Tu as terminé la dernière journée du plan de niveau ${LEVELS[a.level]}. Tu peux maintenant :</div></div></div>
            <button class="btn outline" data-act="restartLevel">REDÉMARRER L'ENTRAÎNEMENT</button>
            ${hasNext ? `<button class="btn" style="margin-top:8px" data-act="nextLevel">COMMENCER LE NIVEAU ${LEVELS[a.level + 1].toUpperCase()}</button>`
                      : `<button class="btn" style="margin-top:8px" data-act="ui" data-key="trainTab" data-val="programs">CHOISIR UN AUTRE PROGRAMME</button>`}`;
    } else {
        html += `<div class="section">Entraînement suivant</div>`;
        for (let i = a.dayIdx; i < Math.min(days.length, a.dayIdx + 3); i++) {
            const pct = logPct(latestLog(a.programId, a.level, i));
            html += `<div class="card" data-act="day" data-pid="${a.programId}" data-lvl="${a.level}" data-idx="${i}">
                <div class="ring ${ringClass(pct)}">${pct}%</div>
                <div class="grow"><div class="muted">Jour ${i + 1} d'entraînement</div><div class="name">${esc(days[i].name)}</div></div><span class="arrow">›</span></div>`;
        }
    }

    html += `<div class="section">Calendrier d'entraînement</div>${calendar()}`;

    const ws = data.weights, last = ws[ws.length - 1], prev = ws[ws.length - 2];
    html += `<div class="section row-between"><span>Mon poids</span><button class="link" data-act="toMeasures">Plus ›</button></div>
        <div class="muted" style="display:flex;justify-content:space-between"><span>Poids actuel :</span>
        <b style="color:var(--text)">${last ? last.kg + ' kg' : '—'}${last && prev ? ` <span class="muted">(${last.kg - prev.kg > 0 ? '+' : ''}${r1(last.kg - prev.kg)} kg)</span>` : ''}</b></div>
        ${last ? lineChart([{ values: ws.slice(-7).map(w => w.kg), color: '#4FB3B0' }], ws.slice(-7).map(w => fmtShort(w.date)), { area: true, height: 140 }) : '<div class="empty">Ajoute ton poids dans Analyse › Mensurations.</div>'}`;
    return html;
}

function calendar() {
    const byDay = {};
    data.logs.forEach(l => { byDay[l.date] = l; });
    const first = new Date(calCursor.y, calCursor.m, 1);
    const offset = (first.getDay() + 6) % 7;
    const nb = new Date(calCursor.y, calCursor.m + 1, 0).getDate();
    const cells = [...Array(offset).fill(null), ...Array.from({ length: nb }, (_, i) => i + 1)];
    const tone = p => (p >= 100 ? 'var(--accent)' : p >= 70 ? 'var(--ok)' : 'var(--orange)');
    return `<div class="cal-head"><button data-act="month" data-d="-1">←</button><span>${MONTHS[calCursor.m]} ${calCursor.y}</span><button data-act="month" data-d="1">→</button></div>
        <div class="cal">${DAYS.map(d => `<div class="dow">${d}</div>`).join('')}${cells.map(d => {
            if (!d) return '<div class="cell"></div>';
            const l = byDay[`${calCursor.y}-${pad2(calCursor.m + 1)}-${pad2(d)}`];
            return `<div class="cell">${d}${l ? `<br><span class="badge" style="background:${tone(logPct(l))}">${logPct(l)}%</span><span class="lbl">${esc(l.short || '')}</span>` : ''}</div>`;
        }).join('')}</div>`;
}

function viewHistory() {
    if (!data.logs.length) return '<div class="empty">Aucune séance pour le moment.<br>Commence depuis le tableau de bord.</div>';
    return [...data.logs].reverse().slice(0, 60).map(l => {
        const pct = logPct(l);
        return `<div class="card static"><div class="ring ${ringClass(pct)}">${pct}%</div>
            <div class="grow"><div class="name">${esc(l.name)}</div><div class="muted">${fmtDate(l.date)} · ${l.done}/${l.total} séries</div></div></div>`;
    }).join('');
}

function viewPrograms() {
    return PROGRAMS.map(p => {
        const isActive = data.active.programId === p.id;
        return `<div class="pcard ${isActive ? 'current' : ''}">
            <div class="name">${esc(p.name)} ${isActive ? '<span class="tag">En cours</span>' : ''}</div>
            <div class="muted">${p.place === 'Salle' ? '🏢' : '🏠'} ${esc(p.place)} · ${p.days.length} jours · ${p.perWeek} séances par semaine</div>
            <div class="row" style="margin-top:10px">${LEVELS.map((l, i) => `<button class="btn small ${isActive && data.active.level === i ? '' : 'outline'}" data-act="startProgram" data-id="${p.id}" data-lvl="${i}">${l}</button>`).join('')}</div></div>`;
    }).join('') + '<p class="muted center">Le niveau Avancé ajoute une série par exercice, des charges plus lourdes et plus de cardio.</p>';
}

// ---------- Plan du jour ----------
function viewDay(p) {
    const c = dayContext(p);
    if (!c.day) return '<div class="empty">Séance introuvable.</div>';
    const log = c.custom ? null : latestLog(c.pid, c.lvl, c.idx);
    const pct = logPct(log);
    return `<div class="summary"><div class="ring ${ringClass(pct)}">${pct}%</div>
        <div class="grow"><div class="muted">${esc(c.label)}</div><div class="name">${esc(c.day.name)}</div></div>
        <div class="muted">~ ${fmtDuration(dayMinutes(c.day))}</div></div>
        <div style="height:6px"></div>
        ${c.day.items.map(it => {
            const e = getExercise(it.id), ep = exercisePct(log, it.id);
            return `<div class="card" data-act="exercise" data-id="${it.id}">${exerciseThumb(e)}
                <div class="grow"><div class="name">${esc(e.name)}</div><div class="muted">${itemLabel(it)}</div></div>
                ${ep !== null ? `<span class="pct ${ep >= 100 ? 'ok' : ''}">${ep}%</span>` : ''}<span class="arrow">›</span></div>`;
        }).join('')}
        <div style="height:70px"></div>
        <div class="footer-fixed"><button class="btn" data-act="start" data-pid="${c.pid}" data-lvl="${c.lvl}" data-idx="${c.idx}" ${c.custom ? 'data-custom="1"' : ''}>COMMENCER L'ENTRAÎNEMENT</button></div>`;
}

// ---------- Séance en cours ----------
function startWorkout(ds) {
    const c = dayContext(ds.custom ? { custom: true } : { pid: ds.pid, lvl: Number(ds.lvl), idx: Number(ds.idx) });
    const entries = c.day.items.flatMap(it => {
        const e = getExercise(it.id);
        if (it.min) return [{ exId: it.id, setIdx: 0, cardio: true, minutes: String(it.min), done: false }];
        return Array.from({ length: it.sets }, (_, i) => ({ exId: it.id, setIdx: i, reps: String(it.reps), weight: String(it.kg), done: false }));
    });
    workout = { ctx: { pid: c.pid, lvl: c.lvl, idx: c.idx, custom: !!c.custom }, day: c.day, entries };
    saveDraft();
    go('workout');
}
function saveDraft() {
    try { workout ? localStorage.setItem(DRAFT_KEY, JSON.stringify(workout)) : localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
}
function viewWorkout() {
    if (!workout) return '<div class="empty">Aucune séance en cours.</div>';
    return `<div class="bar"><div id="wbar"></div></div>
        <div class="muted" id="wlabel" style="margin:-6px 0 10px"></div>
        ${workout.day.items.map(it => {
            const e = getExercise(it.id);
            const sec = e.unit === 's';
            const rows = workout.entries.map((en, idx) => en.exId !== it.id ? '' : en.cardio
                ? `<div class="set cardio"><span>Durée</span>
                    <input type="text" inputmode="numeric" data-idx="${idx}" data-field="minutes" value="${esc(en.minutes)}"><span class="muted">min</span>
                    <button class="check ${en.done ? 'on' : ''}" data-act="check" data-idx="${idx}">✓</button></div>`
                : `<div class="set"><span>${en.setIdx + 1}</span>
                    <input type="text" inputmode="decimal" data-idx="${idx}" data-field="weight" value="${esc(en.weight)}">
                    <input type="text" inputmode="numeric" data-idx="${idx}" data-field="reps" value="${esc(en.reps)}">
                    <button class="check ${en.done ? 'on' : ''}" data-act="check" data-idx="${idx}">✓</button></div>`).join('');
            return `<div class="block"><div class="bhead">${exerciseThumb(e)}<div class="name">${esc(e.name)}</div></div>
                ${it.min ? '' : `<div class="set head"><span>Série</span><span>Kg</span><span>${sec ? 'Sec' : 'Reps'}</span><span>OK</span></div>`}${rows}</div>`;
        }).join('')}
        <div style="height:70px"></div>
        <div class="footer-fixed"><button class="btn" data-act="finish">TERMINER LA SÉANCE</button></div>`;
}
function updateWorkoutProgress() {
    if (!workout) return;
    const done = workout.entries.filter(e => e.done).length;
    const pct = Math.round((done / workout.entries.length) * 100);
    const bar = $('wbar'), label = $('wlabel');
    if (bar) bar.style.width = pct + '%';
    if (label) label.textContent = `${done} / ${workout.entries.length} · ${pct}%`;
}
function finishWorkout() {
    const w = workout;
    const done = w.entries.filter(e => e.done).length, total = w.entries.length;
    data.logs.push({ id: String(Date.now()), date: dayKey(), pid: w.ctx.pid, lvl: w.ctx.lvl, idx: w.ctx.idx, name: w.day.name, short: w.day.short || 'perso', done, total, entries: w.entries });
    let msg = Math.round((done / total) * 100) === 100 ? '🏆 Bravo ! Séance complète' : `✅ Séance enregistrée (${Math.round((done / total) * 100)}%)`;
    const a = data.active;
    if (!w.ctx.custom && w.ctx.pid === a.programId && w.ctx.lvl === a.level && !a.levelDone && w.ctx.idx >= a.dayIdx) {
        if (w.ctx.idx + 1 >= getDays(a.programId, a.level).length) { a.levelDone = true; msg = '🏆 Niveau terminé, félicitations !'; }
        else a.dayIdx = w.ctx.idx + 1;
    }
    saveData();
    workout = null; saveDraft();
    toast(msg);
    ui.trainTab = 'dash';
    setTab('train');
}

// ---------- Exercices ----------
function filtersActive() { return custom.place.length || custom.muscles.length || custom.equipment.length; }
function matchExercise(e, q) {
    const nq = normalize(q.trim());
    return (!custom.place.length || custom.place.includes(e.place)) &&
        (!custom.equipment.length || custom.equipment.includes(e.equipment)) &&
        (!custom.muscles.length || custom.muscles.some(m => MUSCLE_FILTERS[m].some(z => e.main.includes(z)))) &&
        (!nq || normalize(e.name).includes(nq));
}
function normalize(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

function exerciseRows(list) {
    return list.map(e => `<div class="card" data-act="exercise" data-id="${e.id}">${exerciseThumb(e)}
        <div class="grow"><div class="name">${esc(e.name)}</div><div class="muted">${esc(e.group)} · ${esc(e.place)} · ${esc(e.equipment)}</div></div>
        ${data.favorites.includes(e.id) ? '<span class="star">★</span>' : ''}<span class="arrow">›</span></div>`).join('') || '<div class="empty">Aucun exercice trouvé.</div>';
}

function viewExercises() {
    const n = custom.place.length + custom.muscles.length + custom.equipment.length;
    let html = `<div class="row"><input class="input" id="search" type="search" placeholder="🔍 Chercher" value="${esc(ui.q)}" autocomplete="off">
        <button class="btn small outline" data-act="openSheet">⚙︎ ${n ? n : ''}</button></div><div style="height:10px"></div><div id="exbody">${exerciseBody()}</div>`;
    return html;
}
function exerciseBody() {
    if (ui.q.trim() || filtersActive()) {
        const list = EXERCISES.filter(e => matchExercise(e, ui.q));
        const cta = list.filter(e => e.type === 'force').length >= 2 || list.length >= 2
            ? `<button class="btn" style="margin-bottom:10px" data-act="makeSession">CRÉER UNE SÉANCE AVEC CES EXERCICES (${Math.min(list.length, 8)})</button>` : '';
        return cta + exerciseRows(list);
    }
    const fav = data.favorites.length ? `<div class="gcard" data-act="group" data-group="Favoris"><span>⭐ Favoris</span><b>${data.favorites.length}</b></div>` : '';
    return `<div class="ggrid">${fav}${GROUPS.map(g => {
        const fills = {}; g.zones.forEach(z => { fills[z] = MAIN_COLOR; });
        const back = g.zones.every(z => BACK_ONLY.includes(z));
        const lower = g.zones.every(z => ['quads', 'hamstrings', 'glutes', 'calves'].includes(z));
        return `<div class="gcard" data-act="group" data-group="${g.name}"><span>${g.name}</span>
            <div class="gfig">${bodyFigure(fills, { view: back ? 'back' : 'front', crop: lower ? 'lower' : 'upper', dark: true })}</div></div>`;
    }).join('')}</div>`;
}
function viewGroup(group) {
    const list = EXERCISES.filter(e => (group === 'Favoris' ? data.favorites.includes(e.id) : e.group === group) && matchExercise(e, ''));
    return (filtersActive() ? '<div class="muted" style="margin-bottom:8px">Filtres de personnalisation actifs.</div>' : '') + exerciseRows(list);
}

// Fiche exercice : Infos / Muscles / Historique / Progrès
function exerciseSessions(exId) {
    return data.logs.map(l => {
        const sets = l.entries.filter(e => e.exId === exId && e.done);
        return sets.length ? { date: l.date, sets } : null;
    }).filter(Boolean);
}
function viewExercise(e) {
    const t = ui.exTab;
    const fav = data.favorites.includes(e.id);
    const tabs = `<div class="chips">${['Infos', 'Muscles', 'Historique', 'Progrès'].map(x => `<button class="chip ${t === x ? 'active' : ''}" data-act="ui" data-key="exTab" data-val="${x}">${x}</button>`).join('')}
        <button class="chip fav ${fav ? 'active' : ''}" data-act="fav" data-id="${e.id}" aria-label="Favori">${fav ? '★' : '☆'}</button></div>`;
    const fig = `<div class="fig">${bodyFigure(exerciseFills(e), { view: 'both' })}</div>`;
    const title = `<h2 class="page">${esc(e.name)}</h2><div class="muted">${esc(e.group)} · ${esc(e.place)} · ${esc(e.equipment)}</div>`;
    if (t === 'Infos') {
        return tabs + fig + title + `<div class="section">Instruction</div>` +
            e.steps.map((s, i) => `<div class="step"><div class="num">${i + 1}</div><div>${esc(s)}</div></div>`).join('');
    }
    if (t === 'Muscles') {
        const li = (zs, cls) => zs.map(z => `<div class="mrow"><div class="top"><span>${ZONE_LABEL[z]}</span><span class="muted">${cls === 'm' ? 'Principal' : 'Secondaire'}</span></div><div class="track"><div style="width:${cls === 'm' ? 100 : 50}%;background:${cls === 'm' ? MAIN_COLOR : SEC_COLOR}"></div></div></div>`).join('');
        return tabs + fig + title + `<div class="section">Muscles sollicités</div>${li(e.main, 'm')}${li(e.sec, 's')}`;
    }
    const sessions = exerciseSessions(e.id);
    if (t === 'Historique') {
        return tabs + title + (sessions.length ? [...sessions].reverse().map(s => `<div class="hist"><b>${fmtDate(s.date)}</b>
            <div class="muted">${s.sets.map(x => x.cardio ? `${x.minutes} min` : `${x.reps} × ${x.weight || 0} kg`).join(' · ')}</div></div>`).join('')
            : '<div class="empty">Aucune série enregistrée pour cet exercice.</div>');
    }
    // Progrès
    const last7 = sessions.slice(-7), labels = last7.map(s => fmtShort(s.date));
    if (e.type === 'cardio') {
        return tabs + title + `<div class="section">Durée (min)</div>` + lineChart([{ values: last7.map(s => Math.max(...s.sets.map(x => toNum(x.minutes)))), color: '#E8A03A' }], labels);
    }
    const kg = last7.map(s => Math.max(...s.sets.map(x => toNum(x.weight))));
    const reps = last7.map(s => Math.max(...s.sets.map(x => toNum(x.reps))));
    const all = sessions.map(s => Math.max(...s.sets.map(x => toNum(x.weight))));
    const rec = all.length ? Math.max(...all) : 0;
    const dTotal = all.length > 1 ? r1(all[all.length - 1] - all[0]) : 0;
    const dLast = all.length > 1 ? r1(all[all.length - 1] - all[all.length - 2]) : 0;
    return tabs + title + `<div class="recline"><span>Record : <b>${rec} kg</b></span><span>${dTotal >= 0 ? '+' : ''}${dTotal} kg</span><span class="delta">${dLast >= 0 ? '+' : ''}${dLast} kg ${dLast >= 0 ? '↑' : '↓'}</span></div>
        <div class="legend"><span style="color:#E8A03A">● kg</span><span style="color:#5D7499">● reps</span></div>` +
        lineChart([{ values: kg, color: '#E8A03A' }, { values: reps, color: '#5D7499' }], labels);
}

// ---------- Feuille de personnalisation ----------
function openSheet() {
    let s = $('sheet');
    if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.appendChild(s); }
    renderSheet();
}
function renderSheet() {
    const s = $('sheet'); if (!s) return;
    const group = (label, key, opts, cls) => `<div class="sl">${label}</div><div class="sc">${opts.map(o => `<button class="sch ${cls} ${custom[key].includes(o) ? 'on' : ''}" data-act="sheetChip" data-key="${key}" data-val="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    s.innerHTML = `<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet-box"><div class="grip"></div><h3>Personnalise tes entraînements</h3>
        ${group('Lieu d’entraînement', 'place', PLACES, 'blue')}
        ${group('Muscles sollicités', 'muscles', Object.keys(MUSCLE_FILTERS), 'green')}
        ${group('Équipement utilisé', 'equipment', EQUIPMENTS, 'orange')}
        <div class="row" style="margin-top:16px"><button class="btn outline" data-act="sheetClear">EFFACER</button><button class="btn" data-act="closeSheet">FINI</button></div></div>`;
}
function closeSheet() { const s = $('sheet'); if (s) s.remove(); render(); }

function makeSession() {
    const list = EXERCISES.filter(e => matchExercise(e, ui.q)).slice(0, 8);
    if (!list.length) return;
    customDay = { name: 'Séance personnalisée', short: 'perso', items: list.map(e => e.type === 'cardio' ? { id: e.id, min: 15 } : { id: e.id, sets: 3, reps: e.unit === 's' ? 30 : 12, kg: 0 }) };
    go('day', { custom: true });
}

// ---------- Analyse ----------
function viewAnalysis() {
    const sub = ui.analysisTab;
    const head = tabsRow([['stats', 'Statistiques'], ['muscles', 'Muscles'], ['measures', 'Mensurations']], sub, 'analysisTab');
    return head + (sub === 'muscles' ? viewMuscles() : sub === 'measures' ? viewMeasures() : viewStats());
}

function weeklySeries(fn) {
    const out = [], now = new Date();
    for (let w = 7; w >= 0; w--) {
        const end = new Date(now); end.setDate(now.getDate() - w * 7);
        const start = new Date(end); start.setDate(end.getDate() - 6);
        const logs = data.logs.filter(l => l.date >= dayKey(start) && l.date <= dayKey(end));
        out.push({ label: w === 0 ? 'Cette sem.' : `S-${w}`, value: fn(logs) });
    }
    return out;
}
const tonnage = logs => logs.reduce((s, l) => s + l.entries.reduce((a, e) => a + (e.done && !e.cardio ? toNum(e.reps) * toNum(e.weight) : 0), 0), 0);

function viewStats() {
    const sets = data.logs.reduce((s, l) => s + l.done, 0);
    const recs = EXERCISES.filter(e => e.type === 'force').map(e => ({ e, kg: Math.max(0, ...exerciseSessions(e.id).map(s => Math.max(...s.sets.map(x => toNum(x.weight))))) }))
        .filter(r => r.kg > 0).sort((a, b) => b.kg - a.kg).slice(0, 6);
    return `<div class="stats">
        <div class="stat"><b>${data.logs.length}</b><span class="muted">séances</span></div>
        <div class="stat"><b>${sets}</b><span class="muted">séries faites</span></div>
        <div class="stat"><b>${Math.round(tonnage(data.logs)).toLocaleString('fr-FR')}</b><span class="muted">kg soulevés</span></div>
        <div class="stat"><b>${data.logs.length ? Math.round(data.logs.reduce((s, l) => s + logPct(l), 0) / data.logs.length) : 0}%</b><span class="muted">réussite moyenne</span></div></div>
        <div class="section">Séances par semaine</div>${barChart(weeklySeries(l => l.length), 'var(--primary)')}
        <div class="section">Volume par semaine (kg)</div>${barChart(weeklySeries(l => Math.round(tonnage(l))), 'var(--accent)')}
        <div class="section">Records</div>${recs.length ? recs.map(r => `<div class="card" data-act="exercise" data-id="${r.e.id}">${exerciseThumb(r.e)}<div class="grow"><div class="name">${esc(r.e.name)}</div></div><b>${r.kg} kg</b></div>`).join('') : '<div class="empty">Tes records apparaîtront ici.</div>'}`;
}

function zoneScores() {
    const now = new Date(); let logs = data.logs;
    if (ui.period === 'last') logs = logs.slice(-1);
    else if (ui.period !== 'all') { const from = new Date(now); from.setDate(now.getDate() - (ui.period === 'week' ? 6 : 29)); logs = logs.filter(l => l.date >= dayKey(from)); }
    const sc = {};
    logs.forEach(l => l.entries.forEach(en => {
        if (!en.done) return;
        const e = getExercise(en.exId); if (!e) return;
        const w = en.cardio ? Math.max(1, toNum(en.minutes) / 10) : 1;
        e.main.forEach(z => { sc[z] = (sc[z] || 0) + w; });
        e.sec.forEach(z => { sc[z] = (sc[z] || 0) + w * 0.5; });
    }));
    return sc;
}
function viewMuscles() {
    const seg = tabsRow([['last', 'Dernière'], ['week', 'Semaine'], ['month', 'Mois'], ['all', 'Tout']], ui.period, 'period');
    const sc = zoneScores();
    const total = Object.values(sc).reduce((a, b) => a + b, 0);
    if (!total) return seg + '<div class="empty">Termine une séance pour voir la répartition musculaire sur cette période.</div>';
    const max = Math.max(...Object.values(sc));
    const fills = {}, labels = {};
    Object.entries(sc).forEach(([z, v]) => { fills[z] = heatColor(v / max); labels[z] = Math.round((v / total) * 100) + '%'; });
    const groups = {};
    Object.entries(sc).forEach(([z, v]) => { const g = ZONE_GROUP[z]; groups[g] = (groups[g] || 0) + v; });
    const items = Object.entries(groups).sort((a, b) => b[1] - a[1]).map(([g, v]) => ({ label: g, value: v, color: GROUP_COLORS[g] || '#999' }));
    return seg + `<div class="seg small">${[['front', 'Face'], ['back', 'Dos']].map(([v, l]) => `<button class="${ui.bodyView === v ? 'on' : ''}" data-act="ui" data-key="bodyView" data-val="${v}">${l}</button>`).join('')}</div>
        <div class="fig tall">${bodyFigure(fills, { view: ui.bodyView, labels: Object.fromEntries(Object.entries(labels).filter(([z]) => SHAPES[ui.bodyView][z])) })}</div>
        <div class="section">Répartition par groupe</div>
        <div class="donutwrap">${donut(items)}<div class="dleg">${items.map(i => `<div><i style="background:${i.color}"></i>${i.label} <b>${Math.round((i.value / total) * 100)}%</b></div>`).join('')}</div></div>
        <div class="section">Détail par muscle</div>
        ${Object.entries(sc).sort((a, b) => b[1] - a[1]).map(([z, v]) => `<div class="mrow"><div class="top"><span>${ZONE_LABEL[z]}</span><span class="muted">${Math.round((v / total) * 100)}%</span></div><div class="track"><div style="width:${(v / max) * 100}%"></div></div></div>`).join('')}`;
}

function viewMeasures() {
    const ws = data.weights, last = ws[ws.length - 1], prev = ws[ws.length - 2];
    const latest = t => { const l = data.measures.filter(m => m.type === t); return [l[l.length - 1], l[l.length - 2]]; };
    return `<div class="section" style="margin-top:6px">Mon poids</div>
        <div>${last ? `Poids actuel : <b>${last.kg} kg</b> ${prev ? `<span class="muted">(${last.kg - prev.kg > 0 ? '+' : ''}${r1(last.kg - prev.kg)} kg)</span>` : ''}` : '<span class="muted">Aucune mesure</span>'}</div>
        <div class="row" style="margin:10px 0"><input class="input" id="wInput" type="text" inputmode="decimal" placeholder="ex. 72,5 kg"><button class="btn small" data-act="addWeight">AJOUTER</button></div>
        ${last ? lineChart([{ values: ws.slice(-10).map(w => w.kg), color: '#4FB3B0' }], ws.slice(-10).map(w => fmtShort(w.date)), { area: true }) : ''}
        <div class="section">Mensurations (cm)</div>
        <div class="row" style="margin-bottom:10px"><select class="input" id="mType">${MEASURE_TYPES.map(t => `<option ${t === measureType ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <input class="input" id="mInput" type="text" inputmode="decimal" placeholder="cm"><button class="btn small" data-act="addMeasure">OK</button></div>
        ${MEASURE_TYPES.map(t => { const [l, p] = latest(t); return `<div class="card static"><div class="grow"><div class="name">${t}</div><div class="muted">${l ? fmtDate(l.date) : 'Aucune mesure'}</div></div>
            <b>${l ? l.value + ' cm' : '—'}</b>${l && p ? `<span class="pct ${l.value <= p.value ? 'ok' : ''}">${l.value - p.value > 0 ? '+' : ''}${r1(l.value - p.value)}</span>` : ''}</div>`; }).join('')}`;
}
function addWeight() {
    const v = parseFloat(String($('wInput').value).replace(',', '.'));
    if (!Number.isFinite(v) || v < 20 || v > 400) { toast('⚠️ Entre un poids en kg'); return; }
    const today = dayKey();
    data.weights = [...data.weights.filter(w => w.date !== today), { date: today, kg: v }].sort((a, b) => a.date.localeCompare(b.date));
    saveData(); toast('✅ Poids enregistré'); render();
}
function addMeasure() {
    const v = parseFloat(String($('mInput').value).replace(',', '.'));
    const type = $('mType').value; measureType = type;
    if (!Number.isFinite(v) || v < 5 || v > 300) { toast('⚠️ Entre une mesure en cm'); return; }
    const today = dayKey();
    data.measures = [...data.measures.filter(m => !(m.type === type && m.date === today)), { date: today, type, value: v }].sort((a, b) => a.date.localeCompare(b.date));
    saveData(); toast('✅ Mesure enregistrée'); render();
}

// ---------- Plus ----------
function viewMore() {
    return `<div class="section" style="margin-top:6px">Mes données</div>
        <div class="row"><button class="btn outline" data-act="export">📤 Exporter</button><button class="btn outline" data-act="import">📥 Importer</button></div>
        <button class="btn danger" data-act="reset" style="margin-top:8px">🗑️ Tout effacer</button>
        <p class="muted center" style="margin-top:12px">Les données restent sur cet appareil. Pense à exporter de temps en temps.</p>
        <div class="section">À propos</div>
        <p class="muted">MuscuPro — exercices, programmes, séances et suivi. Fonctionne hors-ligne. Les illustrations et textes sont originaux. Ces repères ne remplacent pas l'avis d'un coach ou d'un médecin.</p>`;
}
function exportData() {
    const json = JSON.stringify({ ...data, exportDate: new Date().toISOString(), version: 2 }, null, 2);
    const name = `muscupro-${dayKey()}.json`;
    (async () => {
        try {
            const file = new File([json], name, { type: 'application/json' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'MuscuPro' }); return; }
        } catch (e) { if (e && e.name === 'AbortError') return; }
        try {
            const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
            const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000); toast('📤 Données exportées');
        } catch (e) { toast('❌ Export impossible'); }
    })();
}
function importData() {
    const input = document.createElement('input'); input.type = 'file'; input.accept = '.json,application/json';
    input.onchange = ev => {
        const f = ev.target.files[0]; if (!f) return;
        const r = new FileReader();
        r.onload = e => {
            try {
                const d = JSON.parse(e.target.result);
                if (!isObj(d) || !Array.isArray(d.logs)) { toast('❌ Fichier invalide'); return; }
                if (!confirm('Remplacer tes données actuelles par celles du fichier ?')) return;
                localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
                data = { logs: [], weights: [], measures: [], favorites: [], active: defaultActive() };
                loadData(); saveData(); setTab('train'); toast('📥 Données importées');
            } catch (err) { toast('❌ Erreur à l’import'); }
        };
        r.readAsText(f);
    };
    input.click();
}
function resetAll() {
    if (!confirm('Effacer tout l’historique, les mesures et la progression ?')) return;
    data = { logs: [], weights: [], measures: [], favorites: [], active: defaultActive() };
    workout = null; saveDraft(); saveData(); setTab('train'); toast('🗑️ Données effacées');
}

// ---------- Événements (délégation : un seul écouteur) ----------
document.addEventListener('click', e => {
    const tabBtn = e.target.closest('#tabs button');
    if (tabBtn) { const s = $('sheet'); if (s) s.remove(); setTab(tabBtn.dataset.tab); return; }
    if (e.target.closest('#back')) { back(); return; }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const d = el.dataset;
    switch (d.act) {
        case 'ui': ui[d.key] = d.val; render(); break;
        case 'day': go('day', { pid: d.pid, lvl: Number(d.lvl), idx: Number(d.idx) }); break;
        case 'start': startWorkout(d); break;
        case 'resume': go('workout'); break;
        case 'exercise': ui.exTab = 'Infos'; go('exercise', { id: d.id }); break;
        case 'group': go('group', { group: d.group }); break;
        case 'fav': {
            const i = data.favorites.indexOf(d.id);
            if (i >= 0) data.favorites.splice(i, 1); else data.favorites.push(d.id);
            saveData(); render(); break;
        }
        case 'check': { const en = workout.entries[Number(d.idx)]; en.done = !en.done; el.classList.toggle('on', en.done); saveDraft(); updateWorkoutProgress(); break; }
        case 'finish': {
            if (!workout.entries.some(x => x.done) && !confirm('Aucune série cochée. Enregistrer quand même ?')) break;
            finishWorkout(); break;
        }
        case 'month': { const m = new Date(calCursor.y, calCursor.m + Number(d.d), 1); calCursor = { y: m.getFullYear(), m: m.getMonth() }; render(); break; }
        case 'startProgram': {
            data.active = { programId: d.id, level: Number(d.lvl), dayIdx: 0, levelDone: false };
            saveData(); ui.trainTab = 'dash'; toast('✅ Programme sélectionné'); render(); break;
        }
        case 'restartLevel': data.active.dayIdx = 0; data.active.levelDone = false; saveData(); render(); break;
        case 'nextLevel': data.active.level += 1; data.active.dayIdx = 0; data.active.levelDone = false; saveData(); toast('💪 Niveau supérieur !'); render(); break;
        case 'toMeasures': ui.analysisTab = 'measures'; setTab('analysis'); break;
        case 'openSheet': openSheet(); break;
        case 'closeSheet': closeSheet(); break;
        case 'sheetChip': {
            const list = custom[d.key], i = list.indexOf(d.val);
            if (i >= 0) list.splice(i, 1); else list.push(d.val);
            renderSheet(); break;
        }
        case 'sheetClear': custom = { place: [], muscles: [], equipment: [] }; renderSheet(); break;
        case 'makeSession': makeSession(); break;
        case 'addWeight': addWeight(); break;
        case 'addMeasure': addMeasure(); break;
        case 'export': exportData(); break;
        case 'import': importData(); break;
        case 'reset': resetAll(); break;
    }
});

document.addEventListener('input', e => {
    if (e.target.id === 'search') { ui.q = e.target.value; $('exbody').innerHTML = exerciseBody(); return; }
    const f = e.target.dataset && e.target.dataset.field;
    if (f && workout) { workout.entries[Number(e.target.dataset.idx)][f] = e.target.value.replace(',', '.'); saveDraft(); }
});

// ---------- Démarrage ----------
loadData();
try {   // séance interrompue : proposée sur le tableau de bord
    const dr = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (isObj(dr) && isObj(dr.day) && Array.isArray(dr.entries) && Array.isArray(dr.day.items) && dr.day.items.every(it => getExercise(it.id))) workout = dr;
} catch (e) { /* ignore */ }
render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController && !window.__reloaded) { window.__reloaded = true; location.reload(); }
    });
}
