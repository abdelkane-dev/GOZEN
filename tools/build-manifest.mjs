// Registre d'intégrité : empreinte SHA-256 de chaque script chargé par index.html.
// À relancer avant chaque commit qui touche js/ : node tools/build-manifest.mjs
// Le bouclier (js/shield.js) compare au chargement ; tout écart = version modifiée, signalée et isolée.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const html = readFileSync('index.html', 'utf8');
const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !/^https?:|manifest\.js$/.test(f));
const out = {};
for (const f of files) out[f] = createHash('sha256').update(readFileSync(f)).digest('hex');
writeFileSync('js/manifest.js', `'use strict';\n/* Généré par tools/build-manifest.mjs : ne pas modifier à la main. */\nconst GZ_MANIFEST = ${JSON.stringify({ v: 1, files: out }, null, 1)};\n`);
console.log('Registre d’intégrité :', files.length, 'fichiers');
