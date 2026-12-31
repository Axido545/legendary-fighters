// Assemble src/ + Three.js + polices en un seul index.html autonome.   node build.mjs
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
// node build.mjs : construit le jeu, puis le jeu infini (tout débloqué) dans infini/
async function make(tout, out) {
const opt = { define: { TOUT: String(tout) }, bundle: true, minify: true, write: false, logLevel: 'warning', loader: { '.woff2': 'dataurl' } };
const [js, css] = await Promise.all([
  build({ ...opt, entryPoints: ['src/main.js'], format: 'iife', target: 'es2021' }),
  build({ ...opt, entryPoints: ['src/style.css'] }),
]);
let code = js.outputFiles[0].text, page = readFileSync('src/template.html', 'utf8');
if (tout) { // même adresse github.io que le premier jeu : la sauvegarde doit porter un autre nom
  code = code.replace(/(["'`])lf-(?=(bag|cam|diff|gfx|gfx-auto|music|muted|online|solo|team)\1)/g, '$1li-'); if (/["'`]lf-/.test(code)) throw new Error('clé de sauvegarde partagée');
  page = page.replace('<title>Papi et Sun Roku</title>', '<title>Papi et Sun Roku Infini</title>').replace('<!--VS-->3 VS 3', 'INFINI').replace('content="Papi et Sun Roku :', 'content="Papi et Sun Roku Infini, tout débloqué :');
}
const html = page.replace('/*CSS*/', () => css.outputFiles[0].text).replace('/*JS*/', () => code);
writeFileSync(out, html);
console.log(`${out} : ${(html.length / 1024).toFixed(0)} Ko`);
}
mkdirSync('infini', { recursive: true });
await Promise.all([make(false, 'index.html'), make(true, 'infini/index.html')]);
process.exit(0);
