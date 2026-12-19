'use strict';

/* ==========================================================================
   Silhouette anatomique stylisée (dessin original) en SVG, vues face et dos.
   bodyFigure(fills, options) → chaîne SVG
     fills   : { zone: couleur }  (zones non listées = gris clair)
     options : view 'front' | 'back' | 'both', crop 'full' | 'upper' | 'lower',
               labels { zone: texte }, dark (fond sombre)
   ========================================================================== */

const MAIN_COLOR = '#E8A03A';
const SEC_COLOR = '#8FD3CF';
const BACK_ONLY = ['traps', 'lats', 'lowback', 'triceps', 'glutes', 'hamstrings'];

const ABS_RECTS = [118, 136, 154].map(y =>
    `<rect x="89" y="${y}" width="10" height="15" rx="3"/><rect x="101" y="${y}" width="10" height="15" rx="3"/>`).join('');

const SHAPES = {
    front: {
        delts: '<ellipse cx="60" cy="90" rx="13" ry="16"/><ellipse cx="140" cy="90" rx="13" ry="16"/>',
        pecs: '<path d="M74 82Q98 78 99 96Q99 112 84 114Q70 112 70 94Z"/><path d="M126 82Q102 78 101 96Q101 112 116 114Q130 112 130 94Z"/>',
        abs: ABS_RECTS,
        obliques: '<path d="M76 120L87 120L87 172Q79 170 76 150Z"/><path d="M124 120L113 120L113 172Q121 170 124 150Z"/>',
        biceps: '<ellipse cx="50" cy="122" rx="9" ry="22"/><ellipse cx="150" cy="122" rx="9" ry="22"/>',
        forearms: '<ellipse cx="43" cy="172" rx="8" ry="26" transform="rotate(-4 43 172)"/><ellipse cx="157" cy="172" rx="8" ry="26" transform="rotate(4 157 172)"/>',
        quads: '<ellipse cx="83" cy="255" rx="18" ry="48"/><ellipse cx="117" cy="255" rx="18" ry="48"/>',
        calves: '<ellipse cx="79" cy="335" rx="11" ry="36"/><ellipse cx="121" cy="335" rx="11" ry="36"/>'
    },
    back: {
        traps: '<path d="M100 64L124 80L100 112L76 80Z"/>',
        delts: '<ellipse cx="60" cy="90" rx="13" ry="16"/><ellipse cx="140" cy="90" rx="13" ry="16"/>',
        lats: '<path d="M78 92L96 114L96 156Q82 150 76 126Z"/><path d="M122 92L104 114L104 156Q118 150 124 126Z"/>',
        lowback: '<rect x="88" y="158" width="24" height="26" rx="6"/>',
        triceps: '<ellipse cx="50" cy="122" rx="9" ry="22"/><ellipse cx="150" cy="122" rx="9" ry="22"/>',
        forearms: '<ellipse cx="43" cy="172" rx="8" ry="26" transform="rotate(-4 43 172)"/><ellipse cx="157" cy="172" rx="8" ry="26" transform="rotate(4 157 172)"/>',
        glutes: '<ellipse cx="88" cy="202" rx="17" ry="18"/><ellipse cx="112" cy="202" rx="17" ry="18"/>',
        hamstrings: '<ellipse cx="83" cy="258" rx="18" ry="46"/><ellipse cx="117" cy="258" rx="18" ry="46"/>',
        calves: '<ellipse cx="79" cy="335" rx="11" ry="36"/><ellipse cx="121" cy="335" rx="11" ry="36"/>'
    }
};

// Étiquettes placées dans les marges : [x du point visé, y du point visé, côté, y de l'étiquette]
const LABEL_POS = {
    front: { delts: [60, 90, 'L', 64], biceps: [50, 122, 'L', 112], abs: [96, 146, 'L', 152], forearms: [43, 172, 'L', 192],
             pecs: [116, 98, 'R', 78], obliques: [118, 150, 'R', 128], quads: [117, 255, 'R', 255], calves: [121, 335, 'R', 335] },
    back: { traps: [100, 92, 'L', 70], triceps: [50, 122, 'L', 118], lowback: [96, 171, 'L', 162], forearms: [43, 172, 'L', 194],
            delts: [140, 90, 'R', 64], lats: [116, 126, 'R', 110], glutes: [112, 202, 'R', 204], hamstrings: [117, 258, 'R', 258], calves: [121, 335, 'R', 335] }
};

function silhouette(color) {
    return `<g fill="${color}">
        <circle cx="100" cy="36" r="20"/><rect x="92" y="52" width="16" height="16" rx="4"/>
        <path d="M66 80Q100 64 134 80L130 130Q126 165 124 188L76 188Q74 165 70 130Z"/>
        <ellipse cx="52" cy="118" rx="12" ry="34"/><ellipse cx="148" cy="118" rx="12" ry="34"/>
        <ellipse cx="43" cy="172" rx="9" ry="28" transform="rotate(-4 43 172)"/><ellipse cx="157" cy="172" rx="9" ry="28" transform="rotate(4 157 172)"/>
        <path d="M76 184L124 184L130 216L70 216Z"/>
        <ellipse cx="83" cy="258" rx="21" ry="56"/><ellipse cx="117" cy="258" rx="21" ry="56"/>
        <ellipse cx="79" cy="338" rx="13" ry="42"/><ellipse cx="121" cy="338" rx="13" ry="42"/>
        <ellipse cx="78" cy="388" rx="12" ry="6"/><ellipse cx="122" cy="388" rx="12" ry="6"/>
    </g>`;
}

function oneBody(view, fills, labels, dark) {
    const base = dark ? '#2B4468' : '#DDE5EE';
    const idle = dark ? '#35527C' : '#C9D4E1';
    let out = silhouette(base);
    for (const [zone, shape] of Object.entries(SHAPES[view])) {
        out += `<g fill="${fills[zone] || idle}">${shape}</g>`;
    }
    if (labels) {
        for (const [zone, text] of Object.entries(labels)) {
            const pos = LABEL_POS[view][zone];
            if (!pos) continue;
            const [ax, ay, side, ly] = pos, lx = side === 'L' ? 4 : 196, ex = side === 'L' ? 21 : 179;
            out += `<line x1="${ex}" y1="${ly}" x2="${ax}" y2="${ay}" stroke="#2F4A6D" stroke-width="1" opacity=".55"/><circle cx="${ax}" cy="${ay}" r="2.2" fill="#2F4A6D"/>
                <g transform="translate(${lx} ${ly})"><rect x="-17" y="-9" width="34" height="18" rx="9" fill="#fff" stroke="#2F4A6D" stroke-width="1"/>
                <text text-anchor="middle" y="4" font-size="11" font-weight="700" fill="#2F4A6D" font-family="-apple-system,Arial,sans-serif">${text}</text></g>`;
        }
    }
    return out;
}

function bodyFigure(fills = {}, o = {}) {
    const view = o.view || 'front';
    const crop = { full: [0, 0, 200, 400], upper: [20, 30, 160, 200], lower: [20, 190, 160, 210] }[o.crop || 'full'];
    const labels = o.labels || null;
    let inner, vb;
    if (view === 'both') {
        inner = oneBody('front', fills, labels, o.dark) + `<g transform="translate(200 0)">${oneBody('back', fills, labels, o.dark)}</g>`;
        vb = `0 ${crop[1]} 400 ${crop[3]}`;
    } else {
        inner = oneBody(view, fills, labels, o.dark);
        vb = labels && (o.crop || 'full') === 'full' ? '-16 0 232 400' : crop.join(' ');
    }
    return `<svg class="${o.cls || ''}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Schéma des muscles">${inner}</svg>`;
}

// Couleurs de mise en avant pour un exercice
function exerciseFills(e) {
    const f = {};
    e.sec.forEach(z => { f[z] = SEC_COLOR; });
    e.main.forEach(z => { f[z] = MAIN_COLOR; });
    return f;
}
function exerciseView(e) {
    const FRONT_ONLY = ['pecs', 'abs', 'obliques', 'quads', 'biceps'];
    const back = e.main.filter(z => BACK_ONLY.includes(z)).length;
    const front = e.main.filter(z => FRONT_ONLY.includes(z)).length;
    return back > front ? 'back' : 'front';
}
function exerciseCrop(e) {
    const lower = ['quads', 'hamstrings', 'calves', 'glutes'];
    const upper = ['pecs', 'delts', 'biceps', 'triceps', 'lats', 'traps', 'forearms', 'abs', 'obliques', 'lowback'];
    if (e.main.every(z => lower.includes(z))) return 'lower';
    if (e.main.every(z => upper.includes(z))) return 'upper';
    return 'full';
}
function exerciseThumb(e) {
    return `<div class="thumb">${bodyFigure(exerciseFills(e), { view: exerciseView(e), crop: exerciseCrop(e) })}</div>`;
}

// Dégradé d'intensité (0 → 1) pour la carte de chaleur
function heatColor(t) {
    const a = [191, 230, 228], b = [47, 74, 109];
    const c = a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t))));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
}
