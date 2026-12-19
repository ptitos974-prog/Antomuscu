'use strict';

/* ==========================================================================
   MuscuPro — logique principale
   Navigation : une pile d'écrans. Toucher un onglet repart toujours de sa racine ;
   le bouton ‹ revient à l'écran précédent.
   ========================================================================== */

const APP_VERSION = 'v7';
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
const ZONES = Object.keys(ZONE_LABEL);
const GROUP_NAMES = GROUPS.map(g => g.name);
const REST_CHOICES = [0, 30, 45, 60, 90, 120, 180];
const defaultActive = () => ({ programId: 'general', level: 0, dayIdx: 0, levelDone: false });
const defaultSettings = () => ({ rest: 60, sound: true, vibrate: true, timer: { prep: 10, work: 20, rest: 10, rounds: 8 } });
const freshData = () => ({ logs: [], weights: [], measures: [], favorites: [], active: defaultActive(), customEx: [], sessions: [], planned: [], videos: {}, settings: defaultSettings() });
let data = freshData();

const clamp = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
function safeUrl(u) {
    let s = String(u || '').trim(); if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    try { const x = new URL(s); return ['http:', 'https:'].includes(x.protocol) && x.hostname.includes('.') ? x.href : ''; } catch (e) { return ''; }
}
function cleanEx(x) {
    if (!isObj(x) || typeof x.id !== 'string' || typeof x.name !== 'string' || !x.name.trim()) return null;
    const group = GROUP_NAMES.includes(x.group) ? x.group : 'Poitrine';
    const zl = v => (Array.isArray(v) ? v : []).filter(z => ZONES.includes(z));
    return {
        id: x.id, name: x.name.trim().slice(0, 60), group, custom: true,
        place: PLACES.includes(x.place) ? x.place : 'Salle', equipment: EQUIPMENTS.includes(x.equipment) ? x.equipment : 'Sans équipement',
        main: zl(x.main), sec: zl(x.sec).filter(z => !zl(x.main).includes(z)),
        steps: (Array.isArray(x.steps) ? x.steps : []).map(s => String(s).trim()).filter(Boolean).slice(0, 20),
        type: group === 'Cardio' ? 'cardio' : 'force', unit: x.unit === 's' ? 's' : 'reps'
    };
}
function cleanItem(it) {
    if (!isObj(it) || !getExercise(it.id)) return null;
    if (it.min) return { id: it.id, min: clamp(it.min, 1, 240, 15) };
    const o = { id: it.id, sets: clamp(it.sets, 1, 12, 3), reps: clamp(it.reps, 1, 200, 12), kg: Math.max(0, r1(toNum(it.kg))) };
    if (it.rest !== undefined && it.rest !== null && String(it.rest).trim() !== '' && Number.isFinite(Number(it.rest))) o.rest = clamp(it.rest, 0, 600, 60);
    return o;
}
const validSrc = s => isObj(s) && (s.mine ? data.sessions.some(x => x.id === s.mine) : PROGRAMS.some(p => p.id === s.pid) && Number.isFinite(Number(s.lvl)) && Number.isFinite(Number(s.idx)));

function loadData() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (!isObj(raw)) { setCustomExercises(data.customEx); return; }
        data.customEx = (Array.isArray(raw.customEx) ? raw.customEx : []).map(cleanEx).filter(Boolean);
        setCustomExercises(data.customEx);
        data.logs = Array.isArray(raw.logs) ? raw.logs.filter(l => isObj(l) && Array.isArray(l.entries)) : [];
        data.weights = Array.isArray(raw.weights) ? raw.weights.filter(w => isObj(w) && Number.isFinite(Number(w.kg))) : [];
        data.measures = Array.isArray(raw.measures) ? raw.measures.filter(m => isObj(m) && Number.isFinite(Number(m.value))) : [];
        data.favorites = Array.isArray(raw.favorites) ? raw.favorites.filter(id => getExercise(id)) : [];
        data.sessions = (Array.isArray(raw.sessions) ? raw.sessions : []).filter(s => isObj(s) && typeof s.id === 'string' && typeof s.name === 'string')
            .map(s => ({ id: s.id, name: s.name.trim().slice(0, 50) || 'Ma séance', items: (Array.isArray(s.items) ? s.items : []).map(cleanItem).filter(Boolean) }));
        const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 60);
        data.planned = (Array.isArray(raw.planned) ? raw.planned : []).filter(p => isObj(p) && typeof p.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.date) && p.date >= dayKey(cutoff) && validSrc(p.src))
            .map(p => ({ id: p.id, date: p.date, src: p.src.mine ? { mine: p.src.mine } : { pid: p.src.pid, lvl: Number(p.src.lvl), idx: Number(p.src.idx) }, name: String(p.name || '').slice(0, 60) }));
        data.videos = {};
        if (isObj(raw.videos)) Object.entries(raw.videos).forEach(([id, u]) => { const s = safeUrl(u); if (s && getExercise(id)) data.videos[id] = s; });
        const st = isObj(raw.settings) ? raw.settings : {}, tm0 = isObj(st.timer) ? st.timer : {}, d0 = defaultSettings();
        data.settings = {
            rest: clamp(st.rest, 0, 600, d0.rest), sound: st.sound !== false, vibrate: st.vibrate !== false,
            timer: { prep: clamp(tm0.prep, 0, 60, d0.timer.prep), work: clamp(tm0.work, 5, 600, d0.timer.work), rest: clamp(tm0.rest, 0, 600, d0.timer.rest), rounds: clamp(tm0.rounds, 1, 50, d0.timer.rounds) }
        };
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
const ROOTS = { train: 'train', exercises: 'exercises', analysis: 'analysis' };
const ui = { trainTab: 'dash', analysisTab: 'stats', period: 'week', bodyView: 'front', exTab: 'Infos', q: '' };
let calCursor = (() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; })();
let custom = { place: [], muscles: [], equipment: [] };
let customDay = null;
let workout = null;     // { ctx, day, entries[] }
let measureType = 'Taille';
let builder = null;     // séance en cours de création / modification
let pick = { q: '', group: 'Tous', sel: [] };
let exf = null;         // formulaire d'exercice personnalisé
let modal = null;
let rest = null;        // minuteur de repos
let playLog = false;    // mode guidé : saisie du résultat de la série
const restFor = id => (workout && workout.rests && workout.rests[id] !== undefined ? workout.rests[id] : data.settings.rest);
const tm = { phase: 'idle', round: 1, left: 0, last: 0, running: false, lastSec: -1 };

function setTab(t, keepSub) { if (t === 'train' && !keepSub) ui.trainTab = 'dash'; if (t === 'exercises') ui.q = ''; tab = t; stack = [{ screen: ROOTS[t] }]; render(); }
function go(screen, params = {}) { stack.push({ screen, params }); render(); }
function back() { if (stack.length > 1) stack.pop(); render(); }
const current = () => stack[stack.length - 1];

// ---------- Contexte d'un jour d'entraînement ----------
// Une « source » de séance : { pid, lvl, idx } (programme) | { mine: id } (ma séance) | { custom: true } (séance éphémère)
const srcAttrs = s => (s.mine ? `data-mine="${esc(s.mine)}"` : s.custom ? 'data-custom="1"' : `data-pid="${esc(s.pid)}" data-lvl="${s.lvl}" data-idx="${s.idx}"`);
const srcFrom = d => (d.mine ? { mine: d.mine } : d.custom ? { custom: true } : { pid: d.pid, lvl: Number(d.lvl), idx: Number(d.idx) });

// Surcharge progressive : on repart de la dernière charge réussie, +2,5 kg (ou +1 kg si léger) si toutes les séries étaient faites avec les reps prévues.
function suggestKg(exId, baseKg, reps) {
    for (let k = data.logs.length - 1; k >= 0; k--) {
        const en = data.logs[k].entries.filter(e => e.exId === exId && !e.cardio);
        const done = en.filter(e => e.done);
        if (!done.length) continue;
        const w = Math.max(...done.map(e => toNum(e.weight)));
        if (w <= 0) break;
        const ok = done.length === en.length && done.every(e => toNum(e.reps) >= toNum(reps));
        if (!ok) return { kg: w, up: false };
        const kg = Math.max(w + (w >= 20 ? 2.5 : 1), baseKg || 0);
        return { kg, up: true };
    }
    return { kg: baseKg || 0, up: false };
}
const withProgress = items => items.map(it => (it.min ? it : { ...it, ...suggestKg(it.id, it.kg, it.reps) }));

function dayContext(p) {
    if (p.custom) return customDay ? { day: { ...customDay, items: withProgress(customDay.items) }, pid: 'custom', lvl: 0, idx: 0, label: 'Séance personnalisée', custom: true, src: { custom: true } } : null;
    if (p.mine) {
        const s = data.sessions.find(x => x.id === p.mine);
        if (!s) return null;
        return { day: { name: s.name, short: s.name.slice(0, 10), items: withProgress(s.items.map(i => ({ ...i }))) }, pid: 'mine:' + s.id, lvl: 0, idx: 0, label: 'Ma séance', mine: s.id, src: { mine: s.id } };
    }
    const days = getDays(p.pid, p.lvl);
    if (!days[p.idx]) return null;
    return { day: { ...days[p.idx], items: withProgress(days[p.idx].items) }, pid: p.pid, lvl: p.lvl, idx: p.idx, label: `Jour ${p.idx + 1} d'entraînement`, src: { pid: p.pid, lvl: p.lvl, idx: p.idx } };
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
const fmtLong = k => new Date(k + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${pad2(Math.max(0, s) % 60)}`;
const videoUrl = e => data.videos[e.id] || videoSearchUrl(e);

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
function render(keep) {
    const { screen, params = {} } = current();
    const view = $('view');
    const st = keep ? view.scrollTop : 0;
    $('back').hidden = stack.length === 1;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    if (screen !== 'workout' && screen !== 'play' && rest) stopRest(false);
    if (screen !== 'timer' && tm.running) { tm.running = false; unlock(); }
    let html = '', title = 'MuscuPro';
    switch (screen) {
        case 'train': html = viewTrain(); title = 'Entraînements'; break;
        case 'day': html = viewDay(params); title = 'Exercices'; break;
        case 'workout': html = viewWorkout(); title = 'Séance'; break;
        case 'exercises': html = viewExercises(); title = 'Exercices'; break;
        case 'group': html = viewGroup(params.group); title = params.group; break;
        case 'exercise': { const e = getExercise(params.id); if (!e) { stack.pop(); return render(); } html = viewExercise(e); title = e.group; break; }
        case 'play': html = viewPlay(); title = 'Séance guidée'; break;
        case 'builder': html = viewBuilder(); title = builder.id ? 'Modifier la séance' : 'Nouvelle séance'; break;
        case 'picker': html = viewPicker(); title = 'Choisir des exercices'; break;
        case 'exform': html = viewExForm(); title = exf.id ? 'Modifier l’exercice' : 'Nouvel exercice'; break;
        case 'timer': html = viewTimer(); title = 'Minuteur'; break;
        case 'analysis': html = viewAnalysis(); title = 'Analyse'; break;
    }
    let foot = '';
    const fm = html.match(/<div class="footer-fixed">([\s\S]*?)<\/div>/);
    if (fm) { foot = fm[1]; html = html.replace(fm[0], '').replace(/\s*<div style="height:\d+px"><\/div>\s*$/, ''); }
    $('foot').innerHTML = foot;
    view.innerHTML = html;
    $('title').textContent = title;
    view.scrollTop = st;
    if (screen === 'workout') updateWorkoutProgress();
    if (screen === 'timer') updateTimerView();
}

// ---------- Entraînements : tableau de bord ----------
function viewTrain() {
    const sub = ui.trainTab;
    const head = tabsRow([['dash', 'Tableau de bord'], ['mine', 'Mes séances'], ['history', 'Historique'], ['programs', 'Programmes']], sub, 'trainTab');
    if (sub === 'history') return head + viewHistory();
    if (sub === 'programs') return head + viewPrograms();
    if (sub === 'mine') return head + viewMine();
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
        <div class="bm">Entraînements effectués : ${doneCount}</div></div>
        <div class="quick"><button data-act="newSession"><span>＋</span>Créer ma séance</button><button data-act="openPlan"><span>📅</span>Planifier</button><button data-act="toTimer"><span>⏱</span>Minuteur</button></div>`;

    const today = dayKey();
    const upcoming = data.planned.filter(p => p.date >= today).sort((x, y) => x.date.localeCompare(y.date)).slice(0, 4);
    if (upcoming.length) {
        html += `<div class="section">Prévu</div>` + upcoming.map(p => {
            const n = Math.round((new Date(p.date + 'T12:00:00') - new Date(today + 'T12:00:00')) / 86400000);
            return `<div class="card" data-act="day" ${srcAttrs(p.src)} data-pl="${esc(p.id)}"><div class="dbadge">${fmtShort(p.date)}</div>
                <div class="grow"><div class="name">${esc(p.name)}</div><div class="muted">${n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : fmtLong(p.date)}</div></div><span class="arrow">›</span></div>`;
        }).join('');
    }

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
    return html + viewSettings();
}

function calendar() {
    const byDay = {}, plan = {};
    data.logs.forEach(l => { byDay[l.date] = l; });
    data.planned.forEach(p => { (plan[p.date] = plan[p.date] || []).push(p); });
    const first = new Date(calCursor.y, calCursor.m, 1);
    const offset = (first.getDay() + 6) % 7;
    const nb = new Date(calCursor.y, calCursor.m + 1, 0).getDate();
    const cells = [...Array(offset).fill(null), ...Array.from({ length: nb }, (_, i) => i + 1)];
    const tone = p => (p >= 100 ? 'var(--accent)' : p >= 70 ? 'var(--ok)' : 'var(--orange)');
    const today = dayKey();
    return `<div class="cal-head"><button data-act="month" data-d="-1">←</button><span>${MONTHS[calCursor.m]} ${calCursor.y}</span><button data-act="month" data-d="1">→</button></div>
        <div class="cal">${DAYS.map(d => `<div class="dow">${d}</div>`).join('')}${cells.map(d => {
            if (!d) return '<div class="cell"></div>';
            const k = `${calCursor.y}-${pad2(calCursor.m + 1)}-${pad2(d)}`, l = byDay[k], pl = plan[k];
            let inner = '';
            if (l) inner = `<br><span class="badge" style="background:${tone(logPct(l))}">${logPct(l)}%</span><span class="lbl">${esc(l.short || '')}</span>`;
            else if (pl) inner = `<br><span class="badge plan">prévu</span><span class="lbl">${esc(pl[0].name)}</span>`;
            return `<div class="cell ${k === today ? 'today' : ''}" data-act="calDay" data-date="${k}">${d}${inner}</div>`;
        }).join('')}</div><p class="muted center" style="margin-top:6px">Touche un jour pour voir ou planifier une séance.</p>`;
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

// ---------- Mes séances ----------
function viewMine() {
    const list = data.sessions.map(s => `<div class="card" data-act="day" data-mine="${esc(s.id)}">
        <div class="dbadge dark">${s.items.length}</div>
        <div class="grow"><div class="name">${esc(s.name)}</div><div class="muted">${s.items.length} exercice${s.items.length > 1 ? 's' : ''} · ~ ${fmtDuration(dayMinutes({ items: s.items }))}</div></div><span class="arrow">›</span></div>`).join('');
    return `<button class="btn" data-act="newSession">＋ CRÉER UNE SÉANCE</button><div style="height:12px"></div>` +
        (list || '<div class="empty">Tu n’as pas encore de séance personnelle.<br>Compose la tienne avec n’importe quel exercice de la bibliothèque.</div>');
}

function openBuilder(session) {
    builder = session
        ? { id: session.id, name: session.name, items: session.items.map(i => ({ ...i })) }
        : { id: null, name: '', items: [] };
    go('builder');
}
function viewBuilder() {
    const items = builder.items.map((it, i) => {
        const e = getExercise(it.id);
        const sec = e.unit === 's';
        const fields = it.min
            ? `<div class="bf3 one"><label>Minutes<input type="text" inputmode="numeric" data-bi="${i}" data-bk="min" value="${esc(it.min)}"></label></div>`
            : `<div class="bf3 four"><label>Séries<input type="text" inputmode="numeric" data-bi="${i}" data-bk="sets" value="${esc(it.sets)}"></label>
                <label>${sec ? 'Secondes' : 'Reps'}<input type="text" inputmode="numeric" data-bi="${i}" data-bk="reps" value="${esc(it.reps)}"></label>
                <label>Kg<input type="text" inputmode="decimal" data-bi="${i}" data-bk="kg" value="${esc(it.kg)}"></label>
                <label>Repos (s)<input type="text" inputmode="numeric" data-bi="${i}" data-bk="rest" placeholder="${data.settings.rest}" value="${it.rest === undefined ? '' : esc(it.rest)}"></label></div>`;
        return `<div class="block"><div class="bhead">${exerciseThumb(e)}<div class="name grow">${esc(e.name)}</div>
            <button class="mini" data-act="bmove" data-i="${i}" data-d="-1" aria-label="Monter">▲</button><button class="mini" data-act="bmove" data-i="${i}" data-d="1" aria-label="Descendre">▼</button><button class="mini del" data-act="bdel" data-i="${i}" aria-label="Retirer">✕</button></div>${fields}</div>`;
    }).join('');
    return `<input class="input" id="bname" data-bf="name" autocomplete="off" name="seance-nom" maxlength="50" placeholder="Nom de la séance (ex. Pectoraux + triceps)" value="${esc(builder.name)}">
        <div class="section">Exercices (${builder.items.length})</div>
        ${items || '<div class="empty">Aucun exercice. Ajoute-en avec le bouton ci-dessous.</div>'}
        <button class="btn outline" data-act="addEx">＋ AJOUTER DES EXERCICES</button>
        <div style="height:70px"></div>
        <div class="footer-fixed"><button class="btn" data-act="saveSession">ENREGISTRER LA SÉANCE</button></div>`;
}
function saveSession() {
    if (!builder.items.length) { toast('⚠️ Ajoute au moins un exercice'); return; }
    const items = builder.items.map(cleanItem).filter(Boolean);
    const name = builder.name.trim().slice(0, 50) || 'Ma séance';
    if (builder.id) {
        const s = data.sessions.find(x => x.id === builder.id);
        if (s) { s.name = name; s.items = items; }
        data.planned.forEach(p => { if (p.src.mine === builder.id) p.name = name; });
    } else data.sessions.push({ id: 's' + Date.now().toString(36), name, items });
    saveData(); builder = null; ui.trainTab = 'mine'; setTab('train', true); toast('✅ Séance enregistrée');
}
function deleteSession(id) {
    if (!confirm('Supprimer cette séance ?')) return;
    data.sessions = data.sessions.filter(s => s.id !== id);
    data.planned = data.planned.filter(p => p.src.mine !== id);
    saveData(); ui.trainTab = 'mine'; setTab('train', true); toast('🗑️ Séance supprimée');
}

// Sélection d'exercices
const newPick = (o = {}) => ({ q: '', group: 'Tous', equip: 'Tous', place: 'Tous', sel: [], ...o });
function pickList() {
    return allExercises().filter(e => (pick.group === 'Tous' || (pick.group === 'Mes exercices' ? e.custom : e.group === pick.group)) &&
        (pick.equip === 'Tous' || e.equipment === pick.equip) && (pick.place === 'Tous' || e.place === pick.place) && matchQ(e, pick.q));
}
const pickCount = n => `${n} exercice${n > 1 ? 's' : ''}${pick.sel.length ? ` · ${pick.sel.length} sélectionné${pick.sel.length > 1 ? 's' : ''}` : ''}`;
function pickRows() {
    const list = pickList(), shown = list.slice(0, 80);
    return `<div class="muted" id="pcount" style="margin:2px 0 8px">${pickCount(list.length)}</div>` +
        shown.map(e => `<div class="pickrow ${pick.sel.includes(e.id) ? 'sel' : ''}" data-act="pickToggle" data-id="${e.id}">${exerciseThumb(e)}
        <div class="grow"><div class="name">${esc(e.name)}</div><div class="muted">${esc(e.group)} · ${esc(e.equipment)}</div></div><span class="chk">✓</span></div>`).join('') +
        (list.length > shown.length ? `<p class="muted center">${list.length - shown.length} autres exercices : précise ta recherche.</p>` : '') +
        (!list.length ? '<div class="empty">Aucun exercice trouvé.<br><button class="btn outline small" style="margin-top:10px" data-act="pickReset">Effacer la recherche et les filtres</button></div>' : '');
}
function viewPicker() {
    const groups = ['Tous', ...GROUP_NAMES, ...(data.customEx.length ? ['Mes exercices'] : [])];
    const chips = (label, key, opts) => `<div class="sl" style="margin:8px 0 2px">${label}</div><div class="chips">${opts.map(g => `<button class="chip sm ${pick[key] === g ? 'active' : ''}" data-act="pickSet" data-key="${key}" data-val="${esc(g)}">${esc(g)}</button>`).join('')}</div>`;
    return `<div class="pickhead"><div class="row"><input class="input" id="pq" type="text" inputmode="search" enterkeyhint="search" placeholder="🔍 Chercher un exercice" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" value="${esc(pick.q)}">
        <button class="btn small pdone" data-act="pickDone">AJOUTER (${pick.sel.length})</button></div></div>
        ${chips('Muscles', 'group', groups)}${chips('Équipement', 'equip', ['Tous', ...EQUIPMENTS])}${chips('Lieu', 'place', ['Tous', ...PLACES])}
        <div id="pbody" style="margin-top:8px">${pickRows()}</div>
        <div class="footer-fixed"><button class="btn pdone" data-act="pickDone">AJOUTER (${pick.sel.length})</button></div>`;
}
function pickDone() {
    if (!builder) { stack.pop(); render(); return; }
    if (!pick.sel.length) { toast('Touche des exercices pour les sélectionner'); return; }
    pick.sel.forEach(id => {
        const e = getExercise(id); if (!e) return;
        builder.items.push(e.type === 'cardio' ? { id, min: 15 } : { id, sets: 3, reps: e.unit === 's' ? 30 : 12, kg: 0 });
    });
    stack.pop(); render();
}

// ---------- Plan du jour ----------
function viewDay(p) {
    const c = dayContext(p);
    if (!c) return '<div class="empty">Séance introuvable.</div>';
    const log = c.custom ? null : latestLog(c.pid, c.lvl, c.idx);
    const pct = logPct(log);
    const at = srcAttrs(c.src);
    let tools = '';
    if (c.custom) tools = `<button class="mini wide" data-act="saveCustom">💾 Enregistrer dans Mes séances</button>`;
    else tools = `<button class="mini wide" data-act="planDay" ${at}>📅 Planifier</button>` +
        (c.mine ? `<button class="mini wide" data-act="editSession" data-mine="${esc(c.mine)}">✏️ Modifier</button><button class="mini wide del" data-act="delSession" data-mine="${esc(c.mine)}">🗑️ Supprimer</button>` : '');
    return `<div class="summary"><div class="ring ${ringClass(pct)}">${pct}%</div>
        <div class="grow"><div class="muted">${esc(c.label)}</div><div class="name">${esc(c.day.name)}</div></div>
        <div class="muted">~ ${fmtDuration(dayMinutes(c.day))}</div></div>
        <div class="tools">${tools}</div>
        ${c.day.items.map(it => {
            const e = getExercise(it.id), ep = exercisePct(log, it.id);
            return `<div class="card" data-act="exercise" data-id="${it.id}">${exerciseThumb(e)}
                <div class="grow"><div class="name">${esc(e.name)}</div><div class="muted">${itemLabel(it)}${it.up ? ' <b class="up">↑ progression</b>' : ''}${it.rest !== undefined ? ` · repos ${it.rest} s` : ''}</div></div>
                ${ep !== null ? `<span class="pct ${ep >= 100 ? 'ok' : ''}">${ep}%</span>` : ''}<span class="arrow">›</span></div>`;
        }).join('')}
        <div style="height:70px"></div>
        <div class="footer-fixed"><button class="btn" data-act="start" ${at} ${p.plannedId ? `data-pl="${esc(p.plannedId)}"` : ''}>COMMENCER L'ENTRAÎNEMENT</button></div>`;
}

// ---------- Séance en cours ----------
function startWorkout(ds) {
    const src = srcFrom(ds);
    const c = dayContext(src);
    if (!c) { toast('Séance introuvable'); return; }
    const entries = c.day.items.flatMap(it => {
        if (it.min) return [{ exId: it.id, setIdx: 0, cardio: true, minutes: String(it.min), done: false }];
        return Array.from({ length: it.sets }, (_, i) => ({ exId: it.id, setIdx: i, reps: String(it.reps), weight: String(it.kg), tReps: String(it.reps), tKg: String(it.kg), up: !!it.up, done: false }));
    });
    workout = { ctx: { pid: c.pid, lvl: c.lvl, idx: c.idx, custom: !!c.custom, mine: c.mine || null, plannedId: ds.pl || null }, day: c.day, entries };
    stopRest(false);
    workout.cur = 0; playLog = false;
    workout.rests = {};
    c.day.items.forEach(it => { if (it.rest !== undefined) workout.rests[it.id] = it.rest; });
    saveDraft();
    go('play');
}
function saveDraft() {
    try { workout ? localStorage.setItem(DRAFT_KEY, JSON.stringify(workout)) : localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
}
function viewWorkout() {
    if (!workout) return '<div class="empty">Aucune séance en cours.</div>';
    return `<div class="bar"><div id="wbar"></div></div>
        <div class="muted" id="wlabel" style="margin:-6px 0 8px"></div>
        <button class="btn" style="margin-bottom:10px" data-act="toPlay">▶ MODE GUIDÉ (exercice par exercice)</button>
        <div class="chips"><button class="chip sm" data-act="toTimer">⏱ Minuteur ›</button></div>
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
            return `<div class="block"><div class="bhead">${exerciseThumb(e)}<div class="name grow">${esc(e.name)}</div>
                <a class="mini" href="${esc(videoUrl(e))}" target="_blank" rel="noopener noreferrer">▶️ Vidéo</a></div>
                ${it.min ? '' : `<div class="restline">⏱ Repos <select data-exrest="${it.id}">${REST_CHOICES.map(v => `<option value="${v}" ${restFor(it.id) === v ? 'selected' : ''}>${v ? v + ' s' : 'Aucun'}</option>`).join('')}</select></div>`}
                ${it.min ? '' : `<div class="set head"><span>Série</span><span>Kg</span><span>${sec ? 'Sec' : 'Reps'}</span><span>OK</span></div>`}${rows}</div>`;
        }).join('')}
        <div style="height:120px"></div>
        <div class="footer-fixed"><button class="btn" data-act="finish">TERMINER LA SÉANCE</button></div>`;
}
// ---------- Mode guidé : un exercice / une série à la fois ----------
function nextUndone(from) {
    const n = workout.entries.length;
    for (let k = 1; k <= n; k++) { const j = (from + k) % n; if (!workout.entries[j].done) return j; }
    return -1;
}
function lastTime(exId) {
    for (let k = data.logs.length - 1; k >= 0; k--) {
        const sets = data.logs[k].entries.filter(e => e.exId === exId && e.done);
        if (!sets.length) continue;
        return sets[0].cardio ? `${sets[0].minutes} min` : `${sets.length} × ${Math.max(...sets.map(x => toNum(x.reps)))} à ${Math.max(...sets.map(x => toNum(x.weight)))} kg`;
    }
    return '';
}
function viewPlay() {
    if (!workout) return '<div class="empty">Aucune séance en cours.</div>';
    const E = workout.entries;
    if (E.every(x => x.done)) {
        return `<div class="congrats" style="margin-top:20px"><div class="trophy">🏆</div><div><div class="name">Toutes les séries sont faites !</div><div>Enregistre ta séance pour la retrouver dans l’historique.</div></div></div>
            <button class="btn outline" data-act="toList">VOIR LA LISTE / MODIFIER</button>
            <div style="height:70px"></div><div class="footer-fixed"><button class="btn" data-act="finish">TERMINER LA SÉANCE</button></div>`;
    }
    let i = workout.cur;
    if (!(i >= 0 && i < E.length)) i = workout.cur = Math.max(0, E.findIndex(x => !x.done));
    const en = E[i], e = getExercise(en.exId);
    const items = workout.day.items, exN = items.findIndex(it => it.id === en.exId) + 1;
    const same = E.filter(x => x.exId === en.exId), setN = same.indexOf(en) + 1;
    const nx = nextUndone(i), ne = nx >= 0 && nx !== i ? E[nx] : null;
    const doneCount = E.filter(x => x.done).length;
    const dots = same.map(x => `<i class="${x.done ? 'd' : ''} ${x === en ? 'c' : ''}"></i>`).join('');
    const sec = e.unit === 's';
    const tR = en.tReps !== undefined ? en.tReps : en.reps, tK = en.tKg !== undefined ? en.tKg : en.weight;
    const last = lastTime(en.exId);
    const goal = en.cardio
        ? `<div class="goal"><div class="gl">OBJECTIF</div><div class="gv">${esc(en.minutes)} min</div></div>`
        : `<div class="goal"><div class="gl">OBJECTIF</div><div class="gv">${esc(tR)} ${sec ? 'secondes' : 'répétitions'}</div><div class="gk">${toNum(tK) > 0 ? esc(tK) + ' kg' + (en.up ? ' <b class="up">↑</b>' : '') : 'poids du corps'}</div></div>`;
    const stp = (f, label, d, val) => `<div class="pfield"><label>${label}</label><div class="stepper"><button data-act="pstep" data-f="${f}" data-d="-${d}">−</button><input type="text" inputmode="decimal" data-idx="${i}" data-field="${f}" value="${esc(val)}"><button data-act="pstep" data-f="${f}" data-d="${d}">+</button></div></div>`;
    const fields = playLog
        ? `<div class="logbox"><div class="name center">Ce que tu as réalisé</div>${en.cardio ? stp('minutes', 'Minutes', 1, en.minutes) : stp('reps', sec ? 'Secondes' : 'Répétitions', 1, en.reps) + stp('weight', 'Charge utilisée (kg)', 2.5, en.weight)}</div>`
        : goal + (last ? `<div class="muted center" style="margin-top:6px">Dernière fois : ${esc(last)}</div>` : '');
    const foot = playLog
        ? `<button class="btn outline" data-act="pback">‹ Retour</button><button class="btn big" data-act="pdone">✓ VALIDER ET REPOS</button>`
        : `<button class="btn big" data-act="pfinish">✓ J’AI FINI ${en.cardio ? 'L’EXERCICE' : 'LA SÉRIE'}</button>`;
    return `<div class="bar"><div style="width:${Math.round((doneCount / E.length) * 100)}%"></div></div>
        <div class="muted center" style="margin:-6px 0 8px">Exercice ${exN} / ${items.length} · ${doneCount} / ${E.length} séries faites</div>
        <div class="pcard2"><div class="fig" style="margin:0">${bodyFigure(exerciseFills(e), { view: exerciseView(e), crop: exerciseCrop(e) })}</div>
            <h2 class="page" style="margin:8px 0 2px">${esc(e.name)}</h2>
            <div class="muted">${en.cardio ? 'Cardio' : `Série ${setN} / ${same.length}`}${en.done ? ' · ✓ déjà faite' : ''}</div>
            <div class="pdots">${dots}</div>
            <a class="mini" href="${esc(videoUrl(e))}" target="_blank" rel="noopener noreferrer">▶️ Voir la vidéo</a>
            <button class="mini" data-act="exercise" data-id="${e.id}">ℹ️ Instructions</button></div>
        ${fields}
        ${playLog ? '' : `<div class="row" style="margin-top:10px"><button class="btn outline" data-act="pnav" data-d="-1">‹ Précédent</button><button class="btn outline" data-act="pnav" data-d="1">Passer ›</button></div>`}
        ${ne ? `<div class="pnext">Ensuite : <b>${esc(getExercise(ne.exId).name)}</b>${ne.cardio ? '' : ` · série ${E.filter(x => x.exId === ne.exId).indexOf(ne) + 1}`}</div>` : ''}
        <div class="chips" style="margin-top:8px"><span class="muted rl">⏱ Repos de cet exercice</span>${REST_CHOICES.map(v => `<button class="chip sm ${restFor(en.exId) === v ? 'active' : ''}" data-act="setExRest" data-v="${v}">${v ? v + ' s' : 'Off'}</button>`).join('')}</div>
        <button class="link" style="margin-top:6px" data-act="toList">☰ Voir la liste complète</button>
        <div style="height:130px"></div>
        <div class="footer-fixed">${foot}</div>`;
}
function playDone() {
    const i = workout.cur, en = workout.entries[i];
    en.done = true;
    const nx = nextUndone(i);
    workout.cur = nx >= 0 ? nx : i;
    saveDraft();
    buzz(80);
    playLog = false;
    if (nx >= 0 && !en.cardio && restFor(en.exId) > 0) startRest(restFor(en.exId)); else stopRest(false);
    render();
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
    if (!w.ctx.custom && !w.ctx.mine && w.ctx.pid === a.programId && w.ctx.lvl === a.level && !a.levelDone && w.ctx.idx >= a.dayIdx) {
        if (w.ctx.idx + 1 >= getDays(a.programId, a.level).length) { a.levelDone = true; msg = '🏆 Niveau terminé, félicitations !'; }
        else a.dayIdx = w.ctx.idx + 1;
    }
    // la séance planifiée correspondante est « faite »
    let pi = w.ctx.plannedId ? data.planned.findIndex(p => p.id === w.ctx.plannedId) : -1;
    if (pi < 0) pi = data.planned.findIndex(p => p.date === dayKey() && p.name === w.day.name);
    if (pi >= 0) data.planned.splice(pi, 1);
    saveData();
    workout = null; saveDraft(); stopRest(false);
    toast(msg);
    ui.trainTab = 'dash';
    setTab('train');
}

// ---------- Exercices ----------
function filtersActive() { return custom.place.length || custom.muscles.length || custom.equipment.length; }
function matchExercise(e, q) {
    return (!custom.place.length || custom.place.includes(e.place)) &&
        (!custom.equipment.length || custom.equipment.includes(e.equipment)) &&
        (!custom.muscles.length || custom.muscles.some(m => MUSCLE_FILTERS[m].some(z => e.main.includes(z)))) &&
        matchQ(e, q);
}
function matchQ(e, q) {
    const words = normalize(q).split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const hay = normalize(e.name + ' ' + e.group + ' ' + e.equipment);
    return words.every(w => hay.includes(w));
}
function normalize(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

function exerciseRows(list, limit = 60) {
    const shown = list.slice(0, limit);
    return shown.map(e => `<div class="card" data-act="exercise" data-id="${e.id}">${exerciseThumb(e)}
        <div class="grow"><div class="name">${esc(e.name)}</div><div class="muted">${esc(e.group)} · ${esc(e.place)} · ${esc(e.equipment)}</div></div>
        ${e.custom ? '<span class="tag">perso</span>' : ''}${data.favorites.includes(e.id) ? '<span class="star">★</span>' : ''}<span class="arrow">›</span></div>`).join('') +
        (list.length > shown.length ? `<p class="muted center">${list.length - shown.length} autres exercices : précise ta recherche ou utilise les filtres.</p>` : '') +
        (!list.length ? '<div class="empty">Aucun exercice trouvé.</div>' : '');
}

function viewExercises() {
    const n = custom.place.length + custom.muscles.length + custom.equipment.length;
    return `<div class="row"><input class="input" id="search" type="search" placeholder="🔍 Chercher parmi ${allExercises().length} exercices" value="${esc(ui.q)}" autocomplete="off">
        <button class="btn small outline" data-act="openSheet">⚙︎ ${n ? n : ''}</button></div>
        <button class="btn outline" style="margin:10px 0" data-act="newEx">＋ CRÉER MON EXERCICE</button><div id="exbody">${exerciseBody()}</div>`;
}
function exerciseBody() {
    if (ui.q.trim() || filtersActive()) {
        const list = allExercises().filter(e => matchExercise(e, ui.q));
        const act = [...custom.muscles, ...custom.place, ...custom.equipment];
        const banner = act.length ? `<div class="fbanner"><span>Filtres actifs : <b>${act.map(esc).join(' · ')}</b></span><button data-act="filtersClear">Effacer</button></div>` : '';
        const cta = `<button class="btn" style="margin-bottom:10px" data-act="makeSession">＋ CHOISIR DES EXERCICES POUR UNE SÉANCE</button>`;
        return banner + cta + `<div class="muted" style="margin-bottom:8px">${list.length} exercice${list.length > 1 ? 's' : ''}</div>` + exerciseRows(list);
    }
    const fav = data.favorites.length ? `<div class="gcard plain" data-act="group" data-group="Favoris"><span>⭐ Favoris</span><b>${data.favorites.length}</b></div>` : '';
    const mine = data.customEx.length ? `<div class="gcard plain" data-act="group" data-group="Mes exercices"><span>🛠️ Mes exercices</span><b>${data.customEx.length}</b></div>` : '';
    return `<div class="ggrid">${fav}${mine}${GROUPS.map(g => {
        const fills = {}; g.zones.forEach(z => { fills[z] = MAIN_COLOR; });
        const back = g.zones.every(z => BACK_ONLY.includes(z));
        const lower = g.zones.every(z => ['quads', 'hamstrings', 'glutes', 'calves'].includes(z));
        const nb = allExercises().filter(e => e.group === g.name).length;
        return `<div class="gcard" data-act="group" data-group="${g.name}"><span>${g.name}<small>${nb}</small></span>
            <div class="gfig">${bodyFigure(fills, { view: back ? 'back' : 'front', crop: lower ? 'lower' : 'upper', dark: true })}</div></div>`;
    }).join('')}</div>`;
}
function viewGroup(group) {
    const list = allExercises().filter(e => (group === 'Favoris' ? data.favorites.includes(e.id) : group === 'Mes exercices' ? e.custom : e.group === group) && matchExercise(e, ''));
    return (filtersActive() ? '<div class="muted" style="margin-bottom:8px">Filtres de personnalisation actifs.</div>' : '') + exerciseRows(list, 200);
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
        const mine = data.videos[e.id];
        return tabs + fig + title +
            `<a class="btn vid" href="${esc(videoUrl(e))}" target="_blank" rel="noopener noreferrer">▶️ ${mine ? 'VOIR MA VIDÉO' : 'VOIR UNE VIDÉO DE L’EXERCICE'}</a>
            <button class="btn outline" style="margin-top:8px" data-act="setVideo" data-id="${e.id}">🔗 ${mine ? 'Changer mon lien vidéo' : 'Coller mon propre lien vidéo'}</button>
            <p class="muted" style="margin-top:6px">${mine ? 'Ton lien personnel est utilisé.' : 'Sans lien personnel, la vidéo s’ouvre sur une recherche YouTube de cet exercice.'}</p>
            <div class="section">Instruction</div>` +
            (e.steps.length ? e.steps.map((s, i) => `<div class="step"><div class="num">${i + 1}</div><div>${esc(s)}</div></div>`).join('') : '<div class="muted">Aucune instruction saisie.</div>') +
            (e.custom ? `<div class="row" style="margin-top:14px"><button class="btn outline" data-act="editEx" data-id="${e.id}">✏️ MODIFIER</button><button class="btn danger" data-act="delEx" data-id="${e.id}">🗑️ SUPPRIMER</button></div>` : '');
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
function setVideo(id) {
    const v = prompt('Colle ici le lien de la vidéo (YouTube, Instagram, TikTok…).\nLaisse vide pour revenir à la recherche automatique.', data.videos[id] || '');
    if (v === null) return;
    if (!v.trim()) { delete data.videos[id]; saveData(); toast('Lien supprimé'); render(true); return; }
    const u = safeUrl(v);
    if (!u) { toast('⚠️ Lien non valide'); return; }
    data.videos[id] = u; saveData(); toast('✅ Lien enregistré'); render(true);
}

// ---------- Création / modification d'un exercice ----------
function openExForm(e) {
    exf = e
        ? { id: e.id, name: e.name, group: e.group, place: e.place, equipment: e.equipment, main: [...e.main], sec: [...e.sec], steps: e.steps.join('\n'), unit: e.unit === 's' ? 's' : 'reps', video: data.videos[e.id] || '' }
        : { id: null, name: '', group: 'Poitrine', place: 'Salle', equipment: 'Machine', main: [], sec: [], steps: '', unit: 'reps', video: '' };
    go('exform');
}
function viewExForm() {
    const one = (label, key, opts) => `<div class="sl">${label}</div><div class="sc">${opts.map(o => `<button class="sch blue ${exf[key] === o ? 'on' : ''}" data-act="efSet" data-key="${key}" data-val="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    const multi = (label, key, cls) => `<div class="sl">${label}</div><div class="sc">${ZONES.map(z => `<button class="sch ${cls} ${exf[key].includes(z) ? 'on' : ''}" data-act="efZone" data-key="${key}" data-val="${z}">${esc(ZONE_LABEL[z])}</button>`).join('')}</div>`;
    return `<div class="sl" style="margin-top:0">Nom de l’exercice</div>
        <input class="input" data-ef="name" maxlength="60" placeholder="ex. Développé machine convergente" value="${esc(exf.name)}">
        ${one('Catégorie', 'group', GROUP_NAMES)}
        ${one('Lieu', 'place', PLACES)}
        ${one('Équipement', 'equipment', EQUIPMENTS)}
        ${exf.group === 'Cardio' ? '' : multi('Muscles principaux', 'main', 'orange') + multi('Muscles secondaires', 'sec', 'green')}
        ${exf.group === 'Cardio' ? '' : one('Mesure', 'unit', ['reps', 's']).replace('>reps<', '>Répétitions<').replace('>s<', '>Secondes<')}
        <div class="sl">Instructions (une étape par ligne)</div>
        <textarea class="input" data-ef="steps" rows="5" placeholder="Règle le siège…&#10;Pousse sans verrouiller les coudes…">${esc(exf.steps)}</textarea>
        <div class="sl">Lien vidéo (facultatif)</div>
        <input class="input" data-ef="video" type="url" inputmode="url" autocapitalize="off" placeholder="https://…" value="${esc(exf.video)}">
        <div style="height:70px"></div>
        <div class="footer-fixed"><button class="btn" data-act="saveEx">ENREGISTRER L’EXERCICE</button></div>`;
}
function efToggleZone(key, z) {
    const other = key === 'main' ? 'sec' : 'main';
    const i = exf[key].indexOf(z);
    if (i >= 0) exf[key].splice(i, 1); else { exf[key].push(z); exf[other] = exf[other].filter(x => x !== z); }
}
function saveEx() {
    const name = exf.name.trim();
    if (!name) { toast('⚠️ Donne un nom à l’exercice'); return; }
    if (exf.group !== 'Cardio' && !exf.main.length) { toast('⚠️ Choisis au moins un muscle principal'); return; }
    if (allExercises().some(e => e.id !== exf.id && normalize(e.name) === normalize(name))) { toast('⚠️ Ce nom existe déjà'); return; }
    const ex = cleanEx({ id: exf.id || 'x' + Date.now().toString(36), name, group: exf.group, place: exf.place, equipment: exf.equipment, main: exf.group === 'Cardio' ? [] : exf.main, sec: exf.group === 'Cardio' ? [] : exf.sec, steps: exf.steps.split('\n'), unit: exf.unit });
    const i = data.customEx.findIndex(x => x.id === ex.id);
    if (i >= 0) data.customEx[i] = ex; else data.customEx.push(ex);
    setCustomExercises(data.customEx);
    const u = safeUrl(exf.video);
    if (exf.video.trim() && !u) toast('⚠️ Exercice enregistré, mais le lien vidéo n’est pas valide');
    if (u) data.videos[ex.id] = u; else delete data.videos[ex.id];
    saveData();
    exf = null; ui.exTab = 'Infos'; tab = 'exercises';
    stack = [{ screen: 'exercises' }, { screen: 'exercise', params: { id: ex.id } }];
    render();
    toast('✅ Exercice enregistré');
}
function deleteEx(id) {
    if (!confirm('Supprimer cet exercice ? Il sera aussi retiré de tes séances.')) return;
    data.customEx = data.customEx.filter(e => e.id !== id);
    setCustomExercises(data.customEx);
    data.favorites = data.favorites.filter(x => x !== id);
    delete data.videos[id];
    data.sessions.forEach(s => { s.items = s.items.filter(it => it.id !== id); });
    saveData(); setTab('exercises'); toast('🗑️ Exercice supprimé');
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
    s.innerHTML = `<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet-box"><div class="grip"></div><div class="sheethead"><h3>Personnalise tes entraînements</h3><button class="btn small" data-act="closeSheet">FINI</button></div>
        ${group('Lieu d’entraînement', 'place', PLACES, 'blue')}
        ${group('Muscles sollicités', 'muscles', Object.keys(MUSCLE_FILTERS), 'green')}
        ${group('Équipement utilisé', 'equipment', EQUIPMENTS, 'orange')}
        <div class="row" style="margin-top:16px"><button class="btn outline" data-act="sheetClear">EFFACER</button><button class="btn" data-act="closeSheet">FINI</button></div></div>`;
}
function closeSheet() { const s = $('sheet'); if (s) s.remove(); render(); }

function makeSession() {
    builder = { id: null, name: '', items: [] };
    const g = custom.muscles.length === 1 && GROUP_NAMES.includes(custom.muscles[0]) ? custom.muscles[0] : 'Tous';
    pick = newPick({ q: ui.q, group: g, equip: custom.equipment.length === 1 ? custom.equipment[0] : 'Tous', place: custom.place.length === 1 ? custom.place[0] : 'Tous' });
    go('builder'); go('picker');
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
    const recs = allExercises().filter(e => e.type === 'force').map(e => ({ e, kg: Math.max(0, ...exerciseSessions(e.id).map(s => Math.max(...s.sets.map(x => toNum(x.weight))))) }))
        .filter(r => r.kg > 0).sort((a, b) => b.kg - a.kg).slice(0, 6);
    return `<div class="stats">
        <div class="stat"><b>${data.logs.length}</b><span class="muted">séances</span></div>
        <div class="stat"><b>${sets}</b><span class="muted">séries faites</span></div>
        <div class="stat"><b>${Math.round(tonnage(data.logs)).toLocaleString('fr-FR')}</b><span class="muted">kg soulevés</span></div>
        <div class="stat"><b>${data.logs.length ? Math.round(data.logs.reduce((s, l) => s + logPct(l), 0) / data.logs.length) : 0}%</b><span class="muted">réussite moyenne</span></div></div>
        <div class="section">Séances par semaine</div>${barChart(weeklySeries(l => l.length), 'var(--primary)')}
        <div class="section">Volume par semaine (kg)</div>${barChart(weeklySeries(l => Math.round(tonnage(l))), 'var(--accent)')}
        <div class="section">Records</div>${recs.length ? recs.map(r => `<div class="card" data-act="exercise" data-id="${r.e.id}">${exerciseThumb(r.e)}<div class="grow"><div class="name">${esc(r.e.name)}</div></div><b>${r.kg} kg</b></div>`).join('') : '<div class="empty">Tes records apparaîtront ici.</div>'}` + viewBackup();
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

// ---------- Réglages (tableau de bord) et sauvegarde (Analyse) ----------
function viewSettings() {
    const st = data.settings;
    return `<div class="section">Réglages de séance</div>
        <div class="sl" style="margin-top:0">Repos par défaut entre les séries <span class="muted">(réglable aussi exercice par exercice)</span></div>
        <div class="sc">${REST_CHOICES.map(v => `<button class="sch blue ${st.rest === v ? 'on' : ''}" data-act="setRest" data-v="${v}">${v ? v + ' s' : 'Désactivé'}</button>`).join('')}</div>
        <div class="sc" style="margin-top:10px"><button class="sch green ${st.sound ? 'on' : ''}" data-act="toggleSet" data-k="sound">🔔 Sons : ${st.sound ? 'oui' : 'non'}</button>
        <button class="sch green ${st.vibrate ? 'on' : ''}" data-act="toggleSet" data-k="vibrate">📳 Vibration : ${st.vibrate ? 'oui' : 'non'}</button></div>
        <p class="muted" style="margin-top:6px">La vibration n’est pas disponible sur iPhone (les sons le sont).</p>
        <div class="section">Version</div>
        <p class="muted">MuscuPro ${APP_VERSION} · ${allExercises().length} exercices</p>
        <button class="btn outline small" data-act="forceUpdate">🔄 Forcer la mise à jour</button>`;
}
function viewBackup() {
    return `<div class="section">Sauvegarde</div>
        <p class="muted">Tes données sont enregistrées uniquement sur cet appareil. Exporte-les de temps en temps pour ne rien perdre (changement de téléphone, effacement des données de Safari).</p>
        <div class="row" style="margin-top:8px"><button class="btn outline" data-act="export">📤 Exporter</button><button class="btn outline" data-act="import">📥 Importer</button></div>
        <button class="link" style="margin-top:10px;color:var(--danger)" data-act="reset">Tout effacer</button>`;
}
async function forceUpdate() {
    toast('Mise à jour…');
    try {
        if ('serviceWorker' in navigator) (await navigator.serviceWorker.getRegistrations()).forEach(r => r.unregister());
        if (window.caches) (await caches.keys()).forEach(k => caches.delete(k));
    } catch (e) { /* ignore */ }
    setTimeout(() => { location.href = location.pathname + '?u=' + Date.now(); }, 600);
}
function exportData() {
    const json = JSON.stringify({ ...data, exportDate: new Date().toISOString(), version: 3 }, null, 2);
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
                data = freshData();
                loadData(); saveData(); setTab('train'); toast('📥 Données importées');
            } catch (err) { toast('❌ Erreur à l’import'); }
        };
        r.readAsText(f);
    };
    input.click();
}
function resetAll() {
    if (!confirm('Effacer tout : historique, mesures, séances et exercices personnels ?')) return;
    data = freshData(); setCustomExercises([]);
    workout = null; saveDraft(); stopRest(false); saveData(); setTab('train'); toast('🗑️ Données effacées');
}

// ---------- Sons, vibration, écran allumé ----------
let actx = null, wl = null;
function initAudio() {
    try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        actx = actx || new AC();
        if (actx.state === 'suspended') actx.resume();
    } catch (e) { /* ignore */ }
}
function beep(freq = 880, dur = 0.14, delay = 0) {
    if (!data.settings.sound || !actx) return;
    try {
        const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* ignore */ }
}
function buzz(p) { if (data.settings.vibrate && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { /* ignore */ } } }
async function lock() { try { if ('wakeLock' in navigator && !wl) wl = await navigator.wakeLock.request('screen'); } catch (e) { wl = null; } }
function unlock() { try { if (wl) wl.release(); } catch (e) { /* ignore */ } wl = null; }

// ---------- Minuteur de repos (entre les séries) ----------
function startRest(sec) {
    initAudio();
    rest = { end: Date.now() + sec * 1000, total: sec, shown: -1 };
    const bar = $('restbar');
    bar.hidden = false;
    bar.innerHTML = `<div class="rbfill" id="rbfill"></div><div class="rbrow"><span>⏱ Repos</span><b id="rbtime">${clock(sec)}</b>
        <button data-act="restAdd" data-d="-15">−15</button><button data-act="restAdd" data-d="15">+15</button><button data-act="restStop">Passer</button></div>`;
    restTick();
}
function stopRest(done) {
    const had = !!rest;
    rest = null;
    const bar = $('restbar'); if (bar) { bar.hidden = true; bar.innerHTML = ''; }
    if (done && had) { beep(1000, 0.5); beep(1000, 0.5, 0.6); buzz([300, 100, 300]); toast('💪 Repos terminé, on y retourne !'); }
}
function restTick() {
    if (!rest) return;
    const left = Math.ceil((rest.end - Date.now()) / 1000);
    if (left <= 0) { stopRest(true); return; }
    if (left !== rest.shown) {
        rest.shown = left;
        const t = $('rbtime'); if (t) t.textContent = clock(left);
        if (left <= 3) beep(760, 0.1);
    }
    const f = $('rbfill'); if (f) f.style.width = Math.min(100, (1 - (rest.end - Date.now()) / (rest.total * 1000)) * 100) + '%';
}

// ---------- Minuteur intervalles (travail / repos / tours) ----------
const TM_PRESETS = [
    ['Tabata', { prep: 10, work: 20, rest: 10, rounds: 8 }], ['HIIT', { prep: 10, work: 40, rest: 20, rounds: 10 }],
    ['Circuit', { prep: 10, work: 45, rest: 15, rounds: 6 }], ['Gainage', { prep: 5, work: 60, rest: 30, rounds: 4 }],
    ['Force', { prep: 5, work: 40, rest: 90, rounds: 5 }]
];
const TM_FIELDS = [['prep', 'Préparation', 's', 5, 0, 60], ['work', 'Travail', 's', 5, 5, 600], ['rest', 'Repos', 's', 5, 0, 600], ['rounds', 'Tours', '', 1, 1, 50]];
const tmDur = ph => { const c = data.settings.timer; return (ph === 'prep' ? c.prep : ph === 'work' ? c.work : c.rest) * 1000; };
function tmSet(ph) { tm.phase = ph; tm.left = tmDur(ph); tm.last = Date.now(); tm.lastSec = -1; }
function tmStartCue(ph) { beep(ph === 'work' ? 1200 : 700, 0.45); buzz(ph === 'work' ? [400] : [150, 80, 150]); }

function viewTimer() {
    const c = data.settings.timer;
    const same = p => p.prep === c.prep && p.work === c.work && p.rest === c.rest && p.rounds === c.rounds;
    return `<div class="tmain" id="tmain"><div class="tphase" id="tphase"></div><div class="tclock" id="tclock"></div><div class="tround" id="tround"></div><div class="tnext" id="tnext"></div></div>
        <div class="tctl"><button class="tbtn" data-act="tmReset" aria-label="Remettre à zéro">↺</button><button class="tbtn tplay" id="tplay" data-act="tmToggle" aria-label="Démarrer / pause">▶</button><button class="tbtn" data-act="tmSkip" aria-label="Phase suivante">⏭</button></div>
        <div class="chips">${TM_PRESETS.map(([n, p]) => `<button class="chip ${same(p) ? 'active' : ''}" data-act="tmPreset" data-n="${n}">${n}</button>`).join('')}</div>
        ${TM_FIELDS.map(([k, label, u, step]) => `<div class="tmrow"><span>${label}</span><div class="stepper"><button data-act="tcfg" data-k="${k}" data-d="-${step}">−</button><b>${c[k]}${u ? ' ' + u : ''}</b><button data-act="tcfg" data-k="${k}" data-d="${step}">+</button></div></div>`).join('')}
        <p class="muted center" style="margin-top:10px">Durée totale : ${clock(c.prep + c.rounds * c.work + (c.rounds - 1) * c.rest)} · l’écran reste allumé pendant le minuteur.</p>`;
}
function updateTimerView() {
    const el = $('tmain'); if (!el) return;
    const c = data.settings.timer, ph = tm.phase;
    el.className = 'tmain ph-' + ph;
    const secs = ph === 'idle' ? c.work : Math.ceil(Math.max(0, tm.left) / 1000);
    $('tclock').textContent = clock(secs);
    $('tphase').textContent = { idle: 'PRÊT ?', prep: 'PRÉPARE-TOI', work: 'TRAVAIL !', rest: 'REPOS', done: 'TERMINÉ 🎉' }[ph];
    $('tround').textContent = ph === 'idle' ? `${c.rounds} tours` : ph === 'done' ? `${c.rounds} tours faits` : `Tour ${tm.round} / ${c.rounds}`;
    $('tnext').textContent = ph === 'prep' ? `Ensuite : travail ${c.work} s` : ph === 'work' ? (tm.round >= c.rounds ? 'Dernier tour !' : c.rest ? `Ensuite : repos ${c.rest} s` : 'Ensuite : tour suivant')
        : ph === 'rest' ? `Ensuite : travail ${c.work} s` : '';
    const pb = $('tplay'); if (pb) pb.textContent = tm.running ? '⏸' : '▶';
}
function tmAdvance() {
    const c = data.settings.timer;
    if (tm.phase === 'prep') { tmSet('work'); tmStartCue('work'); }
    else if (tm.phase === 'work') {
        if (tm.round >= c.rounds) { tm.phase = 'done'; tm.running = false; tm.left = 0; unlock(); beep(1000, 0.3); beep(1000, 0.3, 0.4); beep(1400, 0.6, 0.8); buzz([300, 100, 300, 100, 600]); }
        else if (c.rest > 0) { tmSet('rest'); tmStartCue('rest'); }
        else { tm.round++; tmSet('work'); tmStartCue('work'); }
    } else if (tm.phase === 'rest') { tm.round++; tmSet('work'); tmStartCue('work'); }
    updateTimerView();
}
function tmToggle() {
    initAudio();
    if (tm.phase === 'idle' || tm.phase === 'done') {
        tm.round = 1; tmSet(data.settings.timer.prep > 0 ? 'prep' : 'work'); tm.running = true; tmStartCue(tm.phase); lock();
    } else {
        tm.running = !tm.running; tm.last = Date.now();
        tm.running ? lock() : unlock();
    }
    updateTimerView();
}
function tmReset() { tm.phase = 'idle'; tm.running = false; tm.round = 1; unlock(); updateTimerView(); }
function tmTick() {
    if (!tm.running) return;
    const now = Date.now();
    tm.left -= now - tm.last; tm.last = now;
    const sec = Math.ceil(tm.left / 1000);
    if (sec !== tm.lastSec) {
        tm.lastSec = sec;
        if (sec > 0 && sec <= 3) beep(760, 0.1);
        const c = $('tclock'); if (c) c.textContent = clock(sec);
    }
    if (tm.left <= 0) tmAdvance();
}
setInterval(() => { restTick(); tmTick(); }, 200);
document.addEventListener('visibilitychange', () => { if (!document.hidden && tm.running) lock(); });

// ---------- Planning (fenêtres) ----------
function addPlanned(date, src, name) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < dayKey()) { toast('⚠️ Choisis une date à partir d’aujourd’hui'); return false; }
    data.planned.push({ id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), date, src, name });
    saveData(); toast(`📅 Planifié : ${fmtDate(date)}`);
    return true;
}
function planOptions() {
    const a = data.active, prog = PROGRAMS.find(p => p.id === a.programId);
    const opts = data.sessions.map(s => ({ src: { mine: s.id }, name: s.name, sub: 'Ma séance' }));
    getDays(a.programId, a.level).forEach((d, i) => opts.push({ src: { pid: a.programId, lvl: a.level, idx: i }, name: d.name, sub: `${prog.name} · Jour ${i + 1}` }));
    return opts;
}
function openModal(m) {
    modal = m;
    let el = $('modal');
    if (!el) { el = document.createElement('div'); el.id = 'modal'; document.body.appendChild(el); }
    el.innerHTML = `<div class="sheet-bg" data-act="closeModal"></div><div class="sheet-box"><div class="grip"></div>${modalBody()}</div>`;
}
function closeModal() { modal = null; const el = $('modal'); if (el) el.remove(); render(true); }
function dateField(v) { return `<input class="input" id="mdate" type="date" min="${dayKey()}" value="${esc(v)}" style="margin-bottom:10px">`; }
function modalBody() {
    if (modal.type === 'day') {
        const logs = data.logs.filter(l => l.date === modal.date), pl = data.planned.filter(p => p.date === modal.date);
        const today = dayKey();
        return `<h3 style="text-transform:capitalize">${fmtLong(modal.date)}</h3>
            ${logs.map(l => `<div class="card static"><div class="ring ${ringClass(logPct(l))}">${logPct(l)}%</div><div class="grow"><div class="name">${esc(l.name)}</div><div class="muted">Fait · ${l.done}/${l.total} séries</div></div></div>`).join('')}
            ${pl.map(p => `<div class="card static"><div class="dbadge">📅</div><div class="grow"><div class="name">${esc(p.name)}</div><div class="muted">Prévu</div></div>
                <button class="mini" data-act="planGo" data-id="${esc(p.id)}">▶️ Ouvrir</button><button class="mini del" data-act="planDel" data-id="${esc(p.id)}" aria-label="Retirer">✕</button></div>`).join('')}
            ${!logs.length && !pl.length ? '<div class="empty">Rien de prévu ce jour.</div>' : ''}
            ${modal.date >= today ? `<button class="btn" style="margin-top:6px" data-act="openPlan" data-date="${modal.date}">＋ PLANIFIER UNE SÉANCE</button>` : ''}
            <button class="btn outline" style="margin-top:8px" data-act="closeModal">FERMER</button>`;
    }
    if (modal.type === 'pick') {
        const opts = planOptions();
        return `<h3>Planifier une séance</h3><div class="sl" style="margin-top:0">Date</div>${dateField(modal.date)}
            <div class="sl">Choisis la séance</div>
            ${opts.map((o, i) => `<div class="pickopt" data-act="planSet" data-i="${i}"><div class="name">${esc(o.name)}</div><div class="muted">${esc(o.sub)}</div></div>`).join('')}
            <button class="btn outline" style="margin-top:8px" data-act="closeModal">ANNULER</button>`;
    }
    return `<h3>Planifier : ${esc(modal.name)}</h3><div class="sl" style="margin-top:0">Date de la séance</div>${dateField(modal.date)}
        <div class="row"><button class="btn outline" data-act="closeModal">ANNULER</button><button class="btn" data-act="planConfirm">PLANIFIER</button></div>`;
}
function srcName(src) { const c = dayContext(src); return c ? c.day.name : 'Séance'; }

// ---------- Événements (délégation : un seul écouteur) ----------
document.addEventListener('click', e => {
    initAudio();
    const tabBtn = e.target.closest('#tabs button');
    if (tabBtn) { const s = $('sheet'); if (s) s.remove(); const m = $('modal'); if (m) { m.remove(); modal = null; } setTab(tabBtn.dataset.tab); return; }
    if (e.target.closest('#back')) { back(); return; }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const d = el.dataset;
    switch (d.act) {
        case 'ui': ui[d.key] = d.val; render(); break;
        case 'day': go('day', { ...srcFrom(d), plannedId: d.pl || null }); break;
        case 'start': startWorkout(d); break;
        case 'resume': playLog = false; go('play'); break;
        case 'toList': playLog = false; stack.pop(); go('workout'); break;
        case 'toPlay': stack.pop(); go('play'); break;
        case 'exercise': ui.exTab = 'Infos'; go('exercise', { id: d.id }); break;
        case 'group': go('group', { group: d.group }); break;
        case 'fav': {
            const i = data.favorites.indexOf(d.id);
            if (i >= 0) data.favorites.splice(i, 1); else data.favorites.push(d.id);
            saveData(); render(true); break;
        }
        case 'pfinish': playLog = true; initAudio(); render(); break;
        case 'pback': playLog = false; render(); break;
        case 'setExRest': { if (workout) { workout.rests = workout.rests || {}; workout.rests[workout.entries[workout.cur].exId] = Number(d.v); saveDraft(); render(true); } break; }
        case 'pdone': playDone(); break;
        case 'pnav': { playLog = false; const n = workout.entries.length; workout.cur = (workout.cur + Number(d.d) + n) % n; saveDraft(); render(); break; }
        case 'pstep': {
            const en = workout.entries[workout.cur], f = d.f;
            en[f] = String(Math.max(0, Math.round((toNum(en[f]) + Number(d.d)) * 10) / 10)); saveDraft(); render(true); break;
        }
        case 'check': {
            const en = workout.entries[Number(d.idx)]; en.done = !en.done; el.classList.toggle('on', en.done); saveDraft(); updateWorkoutProgress();
            if (en.done && !en.cardio && restFor(en.exId) > 0 && workout.entries.some(x => !x.done)) startRest(restFor(en.exId));
            break;
        }
        case 'finish': {
            if (!workout.entries.some(x => x.done) && !confirm('Aucune série cochée. Enregistrer quand même ?')) break;
            finishWorkout(); break;
        }
        case 'month': { const m = new Date(calCursor.y, calCursor.m + Number(d.d), 1); calCursor = { y: m.getFullYear(), m: m.getMonth() }; render(true); break; }
        case 'startProgram': {
            data.active = { programId: d.id, level: Number(d.lvl), dayIdx: 0, levelDone: false };
            saveData(); ui.trainTab = 'dash'; toast('✅ Programme sélectionné'); render(); break;
        }
        case 'restartLevel': data.active.dayIdx = 0; data.active.levelDone = false; saveData(); render(true); break;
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
        case 'filtersClear': custom = { place: [], muscles: [], equipment: [] }; render(true); break;
        case 'addWeight': addWeight(); break;
        case 'addMeasure': addMeasure(); break;
        case 'forceUpdate': forceUpdate(); break;
        case 'export': exportData(); break;
        case 'import': importData(); break;
        case 'reset': resetAll(); break;

        // Mes séances
        case 'newSession': openBuilder(null); break;
        case 'editSession': { const s = data.sessions.find(x => x.id === d.mine); if (s) { stack.pop(); openBuilder(s); } break; }
        case 'delSession': deleteSession(d.mine); break;
        case 'saveCustom': if (customDay) { stack.pop(); builder = { id: null, name: '', items: customDay.items.map(i => ({ ...i })) }; go('builder'); } break;
        case 'addEx': pick = newPick(); go('picker'); break;
        case 'pickSet': pick[d.key] = d.val; render(true); break;
        case 'pickReset': pick = newPick({ sel: pick.sel }); render(true); break;
        case 'pickToggle': {
            const i = pick.sel.indexOf(d.id);
            if (i >= 0) pick.sel.splice(i, 1); else pick.sel.push(d.id);
            el.classList.toggle('sel', i < 0);
            document.querySelectorAll('.pdone').forEach(b => { b.textContent = `AJOUTER (${pick.sel.length})`; });
            const pc = $('pcount'); if (pc) pc.textContent = pickCount(pickList().length);
            if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
            break;
        }
        case 'pickDone': pickDone(); break;
        case 'bmove': {
            const i = Number(d.i), j = i + Number(d.d);
            if (j >= 0 && j < builder.items.length) { [builder.items[i], builder.items[j]] = [builder.items[j], builder.items[i]]; render(true); }
            break;
        }
        case 'bdel': builder.items.splice(Number(d.i), 1); render(true); break;
        case 'saveSession': saveSession(); break;

        // Mes exercices
        case 'newEx': openExForm(null); break;
        case 'editEx': { const x = getExercise(d.id); if (x && x.custom) openExForm(x); break; }
        case 'delEx': deleteEx(d.id); break;
        case 'efSet': exf[d.key] = d.val; render(true); break;
        case 'efZone': efToggleZone(d.key, d.val); render(true); break;
        case 'saveEx': saveEx(); break;
        case 'setVideo': setVideo(d.id); break;

        // Planning
        case 'calDay': openModal({ type: 'day', date: d.date }); break;
        case 'openPlan': openModal({ type: 'pick', date: d.date || dayKey() }); break;
        case 'planDay': { const src = srcFrom(d); openModal({ type: 'plan', src, name: srcName(src), date: dayKey() }); break; }
        case 'planSet': { const o = planOptions()[Number(d.i)]; if (o && addPlanned(($('mdate') || {}).value || '', o.src, o.name)) closeModal(); break; }
        case 'planConfirm': if (addPlanned(($('mdate') || {}).value || '', modal.src, modal.name)) closeModal(); break;
        case 'planDel': data.planned = data.planned.filter(p => p.id !== d.id); saveData(); openModal(modal); break;
        case 'planGo': { const p = data.planned.find(x => x.id === d.id); if (p) { const m = $('modal'); if (m) m.remove(); modal = null; go('day', { ...p.src, plannedId: p.id }); } break; }
        case 'closeModal': closeModal(); break;

        // Minuteurs
        case 'toTimer': go('timer'); break;
        case 'setRest': data.settings.rest = Number(d.v); saveData(); render(true); break;
        case 'toggleSet': data.settings[d.k] = !data.settings[d.k]; saveData(); render(true); if (d.k === 'sound' && data.settings.sound) { initAudio(); beep(880, 0.15); } break;
        case 'restAdd': if (rest) { rest.end += Number(d.d) * 1000; if (Number(d.d) > 0) rest.total += Number(d.d); rest.shown = -1; restTick(); } break;
        case 'restStop': stopRest(false); break;
        case 'tmToggle': tmToggle(); break;
        case 'tmReset': tmReset(); break;
        case 'tmSkip': if (tm.phase !== 'idle' && tm.phase !== 'done') { tm.last = Date.now(); tmAdvance(); } break;
        case 'tmPreset': { const p = TM_PRESETS.find(x => x[0] === d.n); if (p) { data.settings.timer = { ...p[1] }; saveData(); tmReset(); render(true); } break; }
        case 'tcfg': {
            const f = TM_FIELDS.find(x => x[0] === d.k), c = data.settings.timer;
            c[d.k] = Math.min(f[5], Math.max(f[4], c[d.k] + Number(d.d)));
            saveData(); if (tm.phase === 'idle' || tm.phase === 'done') tm.phase = 'idle'; render(true); break;
        }
    }
});

document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset && t.dataset.exrest && workout) { workout.rests = workout.rests || {}; workout.rests[t.dataset.exrest] = Number(t.value); saveDraft(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && ['pq', 'search'].includes(e.target.id)) e.target.blur(); });

function syncSearch(t) {
    if (t.id === 'search') { if (t.value !== ui.q) { ui.q = t.value; $('exbody').innerHTML = exerciseBody(); } return true; }
    if (t.id === 'pq') { if (t.value !== pick.q) { pick.q = t.value; $('pbody').innerHTML = pickRows(); } return true; }
    return false;
}
['keyup', 'change', 'search', 'compositionend'].forEach(n => document.addEventListener(n, e => syncSearch(e.target)));

document.addEventListener('input', e => {
    const t = e.target, ds = t.dataset || {};
    if (syncSearch(t)) return;
    if (ds.field && workout) { workout.entries[Number(ds.idx)][ds.field] = t.value.replace(',', '.'); saveDraft(); return; }
    if (ds.bf && builder) { builder[ds.bf] = t.value; return; }
    if (ds.bi !== undefined && builder) { builder.items[Number(ds.bi)][ds.bk] = t.value.replace(',', '.'); return; }
    if (ds.ef && exf) { exf[ds.ef] = t.value; }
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
