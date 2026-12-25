// Assemble src/ + Three.js + polices en un seul index.html autonome.   node build.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const opt = { bundle: true, minify: true, write: false, logLevel: 'warning', loader: { '.woff2': 'dataurl' } };
const [js, css] = await Promise.all([
  build({ ...opt, entryPoints: ['src/main.js'], format: 'iife', target: 'es2021' }),
  build({ ...opt, entryPoints: ['src/style.css'] }),
]);
const html = readFileSync('src/template.html', 'utf8').replace('/*CSS*/', () => css.outputFiles[0].text).replace('/*JS*/', () => js.outputFiles[0].text);
writeFileSync('index.html', html);
console.log(`index.html : ${(html.length / 1024).toFixed(0)} Ko`);
process.exit(0);
