// Petit serveur local (aussi accessible depuis un téléphone sur le même Wi-Fi).   node serve.mjs
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
const port = Number(process.env.PORT) || 5180;
createServer((q, r) => {
  const page = { '/': './index.html', '/infini/': './infini/index.html' }[q.url.split('?')[0]]; if (!page) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(readFileSync(new URL(page, import.meta.url)));
}).listen(port, () => {
  console.log(`Sur ce PC   : http://localhost:${port}`);
  for (const l of Object.values(networkInterfaces())) for (const a of l) if (a.family === 'IPv4' && !a.internal) console.log(`Sur mobile  : http://${a.address}:${port}`);
});
