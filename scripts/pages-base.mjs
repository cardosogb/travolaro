// Ajusta o build para o GitHub Pages, onde o site fica numa subpasta (ex.: /travolaro/).
// O Vite já prefixa os arquivos que ele processa (CSS, JS, fontes); aqui entram os caminhos absolutos
// escritos à mão no HTML (links, imagens de public/, srcset, data-full) e o bloqueio para buscadores,
// que no Pages não pode ir num cabeçalho HTTP.
// Uso: node scripts/pages-base.mjs /travolaro/
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const base = process.argv[2];
if (!base || !base.startsWith('/') || !base.endsWith('/')) throw new Error('informe a base, ex.: /travolaro/');
const pre = base.slice(0, -1); // "/travolaro"

function html(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) html(p, out);
    else if (f.endsWith('.html')) out.push(p);
  }
  return out;
}

const skip = (path) => path.startsWith(base) || path.startsWith('//');
let n = 0;
for (const file of html('dist')) {
  let s = readFileSync(file, 'utf8');
  s = s.replace(/(\s(?:href|src|data-full|action)=")(\/[^"]*)"/g, (m, attr, path) => (skip(path) ? m : `${attr}${pre}${path}"`));
  s = s.replace(/(\ssrcset=")([^"]*)"/g, (_, attr, list) =>
    `${attr}${list.split(',').map((part) => part.replace(/^(\s*)(\/\S+)/, (m, sp, path) => (skip(path) ? m : `${sp}${pre}${path}`))).join(',')}"`);
  s = s.replace('<head>', '<head>\n  <meta name="robots" content="noindex, nofollow">');
  writeFileSync(file, s);
  n++;
}
writeFileSync('dist/.nojekyll', '');
console.log(`${n} páginas ajustadas para ${base}`);
