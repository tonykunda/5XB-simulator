/*
 * Bundle the site into one self-contained file for publishing.
 *
 * The dev page (index.html) loads styles.css and the source scripts
 * separately, which is how you want to work on it. The published page has to
 * be a single document with everything inlined, and without the
 * doctype/html/head/body scaffolding, which the host supplies.
 *
 *   node tools/build.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'dist');
const OUT = path.join(OUT_DIR, 'artifact.html');

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

const html = read('index.html');

// Pull the scripts out of index.html in the order it lists them, so the dev
// page stays the single source of truth for load order.
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
if (!scripts.length) throw new Error('no <script src> tags found in index.html');

// Everything between <body> and </body>, minus the script tags.
const bodyMatch = html.match(/<body>([\s\S]*)<\/body>/);
if (!bodyMatch) throw new Error('could not find <body> in index.html');
const body = bodyMatch[1].replace(/\s*<script src="[^"]+"><\/script>/g, '').trim();

const title = (html.match(/<title>([^<]*)<\/title>/) || [, 'No. 5 Crossbar'])[1];
const fontLink = (html.match(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/) || [''])[0];

const css = read('styles.css');
const js = scripts.map(src => `/* ===== ${src} ===== */\n${read(src)}`).join('\n');

const out = `<title>${title}</title>
${fontLink}
<style>
${css}
</style>

${body}

<script>
${js}
</script>
`;

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, out);

const kb = (Buffer.byteLength(out) / 1024).toFixed(1);
console.log(`wrote dist/artifact.html — ${kb} kB, ${scripts.length} scripts inlined`);
