import '../styles/main.css';

const WA = 'https://wa.me/5527981056933';

// ---------------------------------------------------------------- menu do celular
const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const menu = document.getElementById('menu');
if (toggle && menu) {
  const set = (open: boolean) => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  menu.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) set(false); });
  matchMedia('(min-width: 861px)').addEventListener('change', () => set(false));
}

// ---------------------------------------------------------------- fio sob o menu depois de rolar
const nav = document.querySelector('[data-nav]');
if (nav) {
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 8);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });
}

// ---------------------------------------------------------------- entrada ao rolar
const reveal = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window && reveal.length) {
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }),
    { rootMargin: '0px 0px -12% 0px' },
  );
  reveal.forEach((el) => io.observe(el));
} else {
  reveal.forEach((el) => el.classList.add('is-in'));
}

// ---------------------------------------------------------------- galeria ampliada
const box = document.querySelector<HTMLDialogElement>('[data-lightbox]');
if (box) {
  const img = box.querySelector('img')!;
  const cap = box.querySelector('.lightbox__cap')!;
  let opener: HTMLElement | null = null;
  document.querySelectorAll<HTMLButtonElement>('[data-gallery] [data-full]').forEach((btn) =>
    btn.addEventListener('click', () => {
      opener = btn;
      img.src = btn.dataset.full!;
      img.alt = btn.dataset.alt!;
      cap.textContent = `${btn.dataset.alt} Perspectiva de projeto.`;
      box.showModal();
    }),
  );
  box.querySelector('[data-close]')!.addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => opener?.focus());
}

// ---------------------------------------------------------------- vídeos: o player só carrega no clique
document.querySelectorAll<HTMLElement>('[data-video]').forEach((el) => {
  el.querySelector('button')?.addEventListener('click', () => {
    const id = el.dataset.video!;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    f.title = el.querySelector('button')?.getAttribute('aria-label') ?? 'Vídeo';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    el.replaceChildren(f);
    f.focus();
  });
});

// ---------------------------------------------------------------- formulário: monta a mensagem e abre o WhatsApp
const form = document.querySelector<HTMLFormElement>('[data-wa-form]');
if (form) {
  const err = form.querySelector('.form__error')!;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const nome = String(data.get('nome') ?? '').trim();
    const msg = String(data.get('mensagem') ?? '').trim();
    const nomeEl = form.elements.namedItem('nome') as HTMLInputElement;
    const msgEl = form.elements.namedItem('mensagem') as HTMLTextAreaElement;
    nomeEl.setAttribute('aria-invalid', String(!nome));
    msgEl.setAttribute('aria-invalid', String(!msg));
    if (!nome || !msg) {
      err.textContent = !nome ? 'Escreva o seu nome para sabermos com quem falar.' : 'Conte em uma frase o que você precisa.';
      (!nome ? nomeEl : msgEl).focus();
      return;
    }
    err.textContent = '';
    const tel = String(data.get('telefone') ?? '').trim();
    const local = String(data.get('local') ?? '').trim();
    const texto = [
      `Olá, Tavolaro! Meu nome é ${nome}.`,
      local ? `Terreno/condomínio: ${local}.` : '',
      msg,
      tel ? `Meu telefone: ${tel}.` : '',
    ].filter(Boolean).join('\n');
    window.open(`${WA}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  });
}

// ---------------------------------------------------------------- protótipo: maquete 3D na seção do processo (?maquete=1)
const process = document.querySelector<HTMLElement>('[data-process]');
if (process && new URLSearchParams(location.search).has('maquete')) {
  const stage = process.querySelector<HTMLElement>('[data-maquete-stage]')!;
  const start = () =>
    import('./maquete').then(({ initMaquete }) => {
      stage.hidden = false;
      if (!initMaquete(process)) stage.hidden = true;
    });
  // o three.js só é baixado quando a seção se aproxima da tela
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '600px 0px' });
  io.observe(process);
  // os links internos mantêm o protótipo ligado
  document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]').forEach((a) => { const u = new URL(a.href); u.searchParams.set('maquete', '1'); a.href = u.pathname + u.search + u.hash; });
}
