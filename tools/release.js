'use strict';
/* Publication : met à jour le numéro de version aux trois endroits à la fois.
   Usage : node tools/release.js 15      (→ v15)
   - index.html : paramètre ?v=N de la feuille de style et de tous les scripts
   - sw.js      : CACHE_VERSION (force les appareils à récupérer la nouvelle version)
   - js/core.js : APP_VERSION (affichée dans les réglages)
   La suite de tests vérifie ensuite que les trois valeurs concordent. */
const fs = require('fs');
const path = require('path');

const n = String(process.argv[2] || '').replace(/^v/i, '');
if (!/^\d+$/.test(n)) { console.error('Usage : node tools/release.js <numéro>   ex. node tools/release.js 15'); process.exit(1); }

const root = path.join(__dirname, '..');
const patch = (file, re, to) => {
    const p = path.join(root, file), s = fs.readFileSync(p, 'utf8');
    if (!re.test(s)) { console.error(`✗ ${file} : motif introuvable`); process.exit(1); }
    fs.writeFileSync(p, s.replace(re, to));
    console.log(`✓ ${file}`);
};
patch('index.html', /\?v=\d+/g, `?v=${n}`);
patch('sw.js', /CACHE_VERSION = 'muscupro-v\d+'/, `CACHE_VERSION = 'muscupro-v${n}'`);
patch('js/core.js', /APP_VERSION = 'v\d+'/, `APP_VERSION = 'v${n}'`);
console.log(`\nVersion v${n} prête. Pense à lancer : node tests/run.js`);
