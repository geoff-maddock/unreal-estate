// Joins the parts in src/ and a trimmed three.js into one HTML file.
// Usage: npm install && node build.mjs [out.html]
import { build } from 'esbuild';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
const lib = await build({ entryPoints: [here + 'three-entry.js'], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, legalComments: 'none', nodePaths: [process.env.NODE_PATH || here + 'node_modules'] });
const art = readdirSync(here + 'art').filter(f => f.endsWith('.webp')).sort().map(f => 'data:image/webp;base64,' + readFileSync(here + 'art/' + f).toString('base64'));
// every part shares one scope, and a second function of the same name would quietly replace the first
const seen = {}; for (const f of readdirSync(here + 'src').filter(f => f.endsWith('.js')).sort()) for (const l of readFileSync(here + 'src/' + f, 'utf8').split('\n')) { const m = /^(?:async )?(?:function\*?|const|let|class) ([\w$]+)/.exec(l); if (!m) continue; if (seen[m[1]]) throw new Error(`${m[1]} is declared in both ${seen[m[1]]} and ${f}`); seen[m[1]] = f; }
const code = `const COVER_ART = ${JSON.stringify(art)};\n` + readdirSync(here + 'src').filter(f => f.endsWith('.js')).sort().map(f => `// ==== ${f}\n` + readFileSync(here + 'src/' + f, 'utf8')).join('\n');
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const html = readFileSync(here + 'page.html', 'utf8').replace('<!--SCRIPTS-->', () => `<script>/* three.js r186, MIT licence, https://threejs.org */\n${safe(lib.outputFiles[0].text)}</script>\n<script>\n'use strict';\n${safe(code)}\n</script>`);
const out = process.argv[2] || here + '../../public/games/unreal-estate.html'; writeFileSync(out, html); console.log(out, (html.length / 1024 | 0) + ' KB');
