// Partes comuns das páginas, geradas no build (Vite) e injetadas no HTML.
// Cada página sai como HTML estático completo: o Google indexa tudo, mesmo sem JavaScript.
import obras from '../src/data/obras.json' with { type: 'json' };

export const SITE = {
  url: 'https://tavolaroconstrutora.com.br',
  nome: 'Tavolaro Construtora',
  tel: '(27) 3080-4990',
  telHref: 'tel:+552730804990',
  cel: '(27) 98105-6933',
  wa: 'https://wa.me/5527981056933',
  email: 'contato@tavolaroconstrutora.com.br',
  endereco: 'Shopping Montserrat, Av. Eldes Scherrer Souza, 2162, sala 724',
  cidade: 'Serra – ES',
  horario: 'Segunda a sexta, 8h às 18h',
  mapa: 'https://www.google.com/maps/search/?api=1&query=Shopping+Montserrat+Av.+Eldes+Scherrer+Souza+2162+Serra+ES',
  instagram: 'https://www.instagram.com/tavolaroconstrutora/',
  youtube: 'https://www.youtube.com/@tavolaroconstrutora999',
};

export const waLink = (msg = 'Olá, Tavolaro! Gostaria de conversar sobre a construção da minha casa.') =>
  `${SITE.wa}?text=${encodeURIComponent(msg)}`;

// ------------------------------------------------------------------ ícones (traço 1.5, 24x24)
const svg = (d: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" aria-hidden="true">${d}</svg>`;
export const ICON = {
  arrow: svg('<path d="M4 12h15M14 7l5 5-5 5"/>'),
  phone: svg('<path d="M21 16.5v3.2a1.6 1.6 0 0 1-1.8 1.6A17.5 17.5 0 0 1 2.7 4.8 1.6 1.6 0 0 1 4.3 3h3.2l1.6 4.1-2 1.5a12 12 0 0 0 6.3 6.3l1.5-2z"/>'),
  mail: svg('<path d="M3 5.5h18v13H3z"/><path d="M3 6l9 7 9-7"/>'),
  pin: svg('<path d="M12 21.5s6.5-6 6.5-11.5a6.5 6.5 0 1 0-13 0c0 5.5 6.5 11.5 6.5 11.5z"/><path d="M12 12.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z"/>'),
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  close: svg('<path d="M5 5l14 14M19 5L5 19"/>'),
  whatsapp:
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 0 1 2.2 12C2.2 6.6 6.6 2.2 12 2.2c2.6 0 5.1 1 6.9 2.9A9.7 9.7 0 0 1 21.8 12c0 5.4-4.4 9.8-9.8 9.8zm8.3-18.1A11.7 11.7 0 0 0 12 .3C5.5.3.3 5.5.3 12c0 2.1.5 4.1 1.6 5.9L.2 24l6.3-1.6c1.7.9 3.6 1.4 5.5 1.4 6.5 0 11.7-5.2 11.7-11.7 0-3.1-1.2-6.1-3.4-8.4z"/></svg>',
  instagram: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="3.8"/><path d="M17.3 6.7h.01"/>'),
  youtube:
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z"/></svg>',
};

// ------------------------------------------------------------------ navegação
const NAV = [
  { href: '/a-empresa/', nome: 'A empresa' },
  { href: '/todos-os-imoveis/', nome: 'Obras' },
  { href: '/fale-conosco/', nome: 'Contato' },
];

const cur = (path: string, href: string) => (path === href ? ' aria-current="page"' : '');

export function header(path: string) {
  return `
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="nav" data-nav>
  <div class="wrap nav__inner">
    <a class="nav__logo" href="/" aria-label="Tavolaro Construtora, página inicial">
      <img src="/brand/logo-horizontal.png" alt="Tavolaro Construtora" width="190" height="35">
    </a>
    <button class="nav__toggle" aria-expanded="false" aria-controls="menu" data-menu-toggle>
      <span class="nav__toggle-lines" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="nav__toggle-label">Menu</span>
    </button>
    <nav class="nav__menu" id="menu" aria-label="Principal">
      <ul>
        ${NAV.map((n) => `<li><a href="${n.href}"${cur(path, n.href)}>${n.nome}</a></li>`).join('')}
      </ul>
      <a class="btn btn--line nav__cta" href="${waLink()}" target="_blank" rel="noopener">${ICON.whatsapp}<span>WhatsApp</span></a>
    </nav>
  </div>
</header>`;
}

export function footer() {
  const ano = new Date().getFullYear();
  return `
<footer class="foot">
  <div class="wrap foot__grid">
    <div class="foot__brand">
      <img src="/brand/logo-horizontal-branco.png" alt="Tavolaro Construtora" width="220" height="41" loading="lazy">
      <p>Casas de alto padrão em condomínios do Espírito Santo, do projeto à entrega da chave.</p>
    </div>
    <nav class="foot__col" aria-label="Rodapé">
      <h2>Site</h2>
      <ul>
        <li><a href="/">Início</a></li>
        ${NAV.map((n) => `<li><a href="${n.href}">${n.nome}</a></li>`).join('')}
      </ul>
    </nav>
    <div class="foot__col">
      <h2>Contato</h2>
      <ul>
        <li><a href="${waLink()}" target="_blank" rel="noopener">WhatsApp ${SITE.cel}</a></li>
        <li><a href="${SITE.telHref}">Telefone ${SITE.tel}</a></li>
        <li><a href="mailto:${SITE.email}">${SITE.email}</a></li>
      </ul>
    </div>
    <div class="foot__col">
      <h2>Escritório</h2>
      <address>${SITE.endereco}<br>${SITE.cidade}<br>${SITE.horario}</address>
      <ul class="foot__social">
        <li><a href="${SITE.instagram}" target="_blank" rel="noopener" aria-label="Instagram da Tavolaro">${ICON.instagram}</a></li>
        <li><a href="${SITE.youtube}" target="_blank" rel="noopener" aria-label="Canal da Tavolaro no YouTube">${ICON.youtube}</a></li>
      </ul>
    </div>
  </div>
  <div class="wrap foot__base">
    <span>© ${ano} Tavolaro Construtora</span>
    <a href="/privacy-policy/">Política de privacidade</a>
  </div>
</footer>`;
}

// ------------------------------------------------------------------ <head> comum
export function headExtras(path: string, html: string) {
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? SITE.nome;
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  const url = SITE.url + path;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'GeneralContractor',
    name: SITE.nome,
    url: SITE.url,
    telephone: '+55-27-3080-4990',
    email: SITE.email,
    image: `${SITE.url}/img/casa-entregue-anoitecer-1600.webp`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Av. Eldes Scherrer Souza, 2162, sala 724, Shopping Montserrat',
      addressLocality: 'Serra',
      addressRegion: 'ES',
      addressCountry: 'BR',
    },
    openingHours: 'Mo-Fr 08:00-18:00',
    sameAs: [SITE.instagram, SITE.youtube],
  };
  return `
  <link rel="canonical" href="${url}">
  <link rel="icon" href="/brand/favicon-32.png" sizes="32x32">
  <link rel="icon" href="/brand/favicon-192.png" sizes="192x192">
  <link rel="apple-touch-icon" href="/brand/favicon-180.png">
  <meta name="theme-color" content="#f5f2ec">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="pt_BR">
  <meta property="og:site_name" content="${SITE.nome}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE.url}/img/casa-entregue-anoitecer-1600.webp">
  ${path === '/' ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}`;
}

// ------------------------------------------------------------------ peças reutilizáveis
type Img = { src: string; alt: string; w: number; h: number; sizes?: string; eager?: boolean };

/** <img> responsivo com as duas larguras geradas por scripts/otimizar-imagens.py */
export function picture({ src, alt, w, h, sizes = '100vw', eager = false }: Img) {
  const big = Math.min(w, 1600);
  return `<img src="/img/${src}-1600.webp" srcset="/img/${src}-800.webp 800w, /img/${src}-1600.webp ${big}w" sizes="${sizes}" alt="${alt}" width="${w}" height="${h}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}

/** Faixa de contato que fecha as páginas */
export function contactBand(title = 'Tem um lote em condomínio? Conte o que você imagina.', text = 'A primeira conversa é para entender o terreno, o programa da casa e o prazo que você tem em mente.') {
  return `
<section class="contact-band" aria-labelledby="contato-titulo">
  <div class="wrap contact-band__grid">
    <h2 id="contato-titulo" class="contact-band__title">${title}</h2>
    <div class="contact-band__body">
      <p>${text}</p>
      <div class="actions">
        <a class="btn btn--solid" href="${waLink()}" target="_blank" rel="noopener">${ICON.whatsapp}<span>Conversar no WhatsApp</span></a>
        <a class="btn btn--line" href="${SITE.telHref}">${ICON.phone}<span>${SITE.tel}</span></a>
      </div>
      <p class="contact-band__meta">${SITE.endereco}, ${SITE.cidade} · ${SITE.horario}</p>
    </div>
  </div>
</section>`;
}

// ------------------------------------------------------------------ obras
type Destaque = (typeof obras.destaques)[number];

function ficha(o: Destaque) {
  return `<dl class="ficha">${o.ficha
    .map(([k, v, u]) => `<div><dt>${k}</dt><dd><span class="num">${v}</span>${u ? ` <small>${u}</small>` : ''}</dd></div>`)
    .join('')}</dl>`;
}

/** Obras com ficha (as únicas com dados informados pelo cliente). */
export function destaques(limit = 0) {
  const lista = limit ? obras.destaques.slice(0, limit) : obras.destaques;
  return lista
    .map(
      (o, i) => `
<article class="obra${i % 2 ? ' obra--rev' : ''}" id="${o.id}" data-reveal>
  <figure class="obra__img">
    ${picture({ src: o.img, alt: o.alt, w: o.w, h: o.h, sizes: '(min-width: 1000px) 62vw, 100vw' })}
    <figcaption>Perspectiva do projeto</figcaption>
  </figure>
  <div class="obra__info">
    <h3 class="obra__nome">${o.condominio}</h3>
    <p>${o.texto}</p>
    ${ficha(o)}
  </div>
</article>`,
    )
    .join('');
}

/** Grade de perspectivas sem legenda (o cliente ainda não informou qual casa é qual). */
export function galeria() {
  return `<ul class="gallery" data-gallery>${obras.galeria
    .map(
      (g, i) => `
  <li class="gallery__item${i % 7 === 0 ? ' gallery__item--wide' : ''}">
    <button type="button" class="gallery__btn" data-full="/img/${g.img}-1600.webp" data-alt="${g.alt}" aria-label="Ampliar: ${g.alt}">
      ${picture({ src: g.img, alt: g.alt, w: g.w, h: g.h, sizes: '(min-width: 1000px) 33vw, (min-width: 640px) 50vw, 100vw' })}
    </button>
  </li>`,
    )
    .join('')}
</ul>
<dialog class="lightbox" data-lightbox aria-label="Imagem ampliada">
  <img alt="">
  <p class="lightbox__cap"></p>
  <button type="button" class="lightbox__close" data-close aria-label="Fechar">${ICON.close}</button>
</dialog>`;
}

/** Vídeos de obras entregues: miniatura leve; o player do YouTube só carrega no clique. */
export function videos() {
  return `<ul class="videos">${obras.videos
    .map(
      (v) => `
  <li>
    <div class="video" data-video="${v.id}">
      <button type="button" class="video__btn" aria-label="Assistir: ${v.titulo}">
        <img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy">
        <span class="video__play">${ICON.play}</span>
      </button>
    </div>
    <p class="video__title">${v.titulo} <small>${v.ano}</small></p>
  </li>`,
    )
    .join('')}
</ul>`;
}

export function condominios() {
  return `<ul class="condos">${obras.condominios
    .map((c) => `<li><span>${c.nome}</span>${c.local ? `<small>${c.local}</small>` : ''}</li>`)
    .join('')}</ul>`;
}
