import { defineConfig, type Plugin } from 'vite';
import { readdirSync, statSync } from 'node:fs';
import { relative, join } from 'node:path';
import { header, footer, headExtras, contactBand, destaques, galeria, videos, condominios, picture, waLink, ICON, SITE } from './site/layout.ts';

const root = import.meta.dirname;
const SKIP = ['node_modules', 'dist', 'public', 'assets-originais', '.git', '.claude', 'src', 'site', 'scripts'];

// todas as páginas .html do projeto
function pages(dir = root, out: Record<string, string> = {}) {
  for (const f of readdirSync(dir)) {
    if (SKIP.includes(f)) continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) pages(p, out);
    else if (f.endsWith('.html') && !f.startsWith('lab')) out[relative(root, p).replace(/\.html$/, '').replace(/\\/g, '/')] = p;
  }
  return out;
}

const attrs = (s: string) => Object.fromEntries([...s.matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));

// monta as partes comuns no HTML: <!--@header-->, <!--@destaques limit="2"-->, %WA%, %ICON:nome% ...
function layout(): Plugin {
  return {
    name: 'tavolaro-layout',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const path = ctx.path.replace(/index\.html$/, '').replace(/\.html$/, '/');
        return html
          .replace('<!--@head-->', headExtras(path, html))
          .replace('<!--@header-->', header(path))
          .replace('<!--@footer-->', footer())
          .replace(/<!--@destaques([^>]*)-->/g, (_, a) => destaques(Number(attrs(a).limit || 0)))
          .replace('<!--@galeria-->', galeria())
          .replace('<!--@videos-->', videos())
          .replace('<!--@condominios-->', condominios())
          .replace(/<!--@picture (\{[\s\S]*?\})-->/g, (_, json) => picture(JSON.parse(json)))
          .replace(/<!--@contato([^>]*)-->/g, (_, a) => { const o = attrs(a); return contactBand(o.title, o.text); })
          .replace(/%WA(?::([^%]+))?%/g, (_, msg) => waLink(msg))
          .replace(/%TEL%/g, SITE.tel)
          .replace(/%TELHREF%/g, SITE.telHref)
          .replace(/%CEL%/g, SITE.cel)
          .replace(/%EMAIL%/g, SITE.email)
          .replace(/%ENDERECO%/g, SITE.endereco)
          .replace(/%CIDADE%/g, SITE.cidade)
          .replace(/%HORARIO%/g, SITE.horario)
          .replace(/%MAPA%/g, SITE.mapa)
          .replace(/%INSTAGRAM%/g, SITE.instagram)
          .replace(/%YOUTUBE%/g, SITE.youtube)
          .replace(/%ICON:(\w+)%/g, (_, n) => (ICON as Record<string, string>)[n] ?? '');
      },
    },
  };
}

// fontes do alfabeto latino pedidas já no <head>, para o título não trocar de fonte depois de aparecer
function preloadFonts(): Plugin {
  return {
    name: 'tavolaro-preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const fonts = Object.values(ctx.bundle)
          .filter((f) => /(archivo|instrument-sans)-latin-(wdth|wght)-normal-[\w-]+\.woff2$/.test(f.fileName))
          .map((f) => `  <link rel="preload" href="/${f.fileName}" as="font" type="font/woff2" crossorigin>\n`)
          .join('');
        return html.replace('</head>', `${fonts}</head>`);
      },
    },
  };
}

export default defineConfig({
  // BASE=/travolaro/ no build do GitHub Pages (o site fica numa subpasta); '/' no domínio próprio
  base: process.env.BASE || '/',
  plugins: [layout(), preloadFonts()],
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
  build: { rollupOptions: { input: pages() }, chunkSizeWarningLimit: 700 },
});
