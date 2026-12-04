# Site Tavolaro Construtora

Site estático da Tavolaro Construtora (Serra/ES): casas de alto padrão em condomínios, do projeto à
entrega da chave. Direção de arte em `.claude/skills/tavolaro-art-direction/`; fatos da empresa em
`PRODUCT.md`.

## Rodar

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # gera dist/ (HTML estático, pronto pra qualquer hospedagem)
npm run preview    # serve dist/ em http://127.0.0.1:4173
```

## Estrutura

| Caminho | O que é |
| --- | --- |
| `index.html`, `a-empresa/`, `todos-os-imoveis/`, `fale-conosco/`, `privacy-policy/`, `404.html` | Páginas (mesmas URLs do site antigo, pra não perder posição no Google) |
| `site/layout.ts` | Cabeçalho, rodapé, obras, galeria, vídeos, faixa de contato e dados de contato (`SITE`). Montados no build. |
| `src/data/obras.json` | Obras com ficha, galeria, vídeos e condomínios. Editar aqui atualiza todas as páginas. |
| `src/styles/main.css` | Sistema visual |
| `src/scripts/main.ts` | Menu do celular, galeria ampliada, vídeos e formulário |
| `src/scripts/maquete.ts`, `src/three/` | Maquete 3D da abertura: a casa se constrói conforme a rolagem (casa, grua, vegetação, pessoas e materiais). Sem WebGL a abertura vira título + etapas e a foto real logo abaixo. `?foto=1` mostra essa versão, `?p=0.65` congela a etapa e `?q=alta\|media\|leve` força a qualidade. `lab-grua.html` e `lab-paisagem.html` são bancadas de teste (não entram no build) |
| `public/img/` | Imagens em WebP, geradas por `npm run imagens` a partir de `assets-originais/` |
| `public/brand/` | Logos e favicons (recortados dos PNG originais, sem recolorir) |
| `assets-originais/` | Backup do site antigo e imagens enviadas pelo cliente (ver o README da pasta) |

## Como mexer no conteúdo

- **Nova obra com ficha:** acrescente em `destaques` no `src/data/obras.json`, com a imagem em
  `scripts/otimizar-imagens.py` (dicionário `FOTOS`), rode `npm run imagens` e depois `npm run build`.
- **Nova imagem na galeria:** acrescente em `FOTOS` e em `galeria`.
- **Telefone, e-mail, endereço:** `SITE` em `site/layout.ts`.

## Formulário de contato

Não há servidor: o formulário monta a mensagem e abre o WhatsApp da Tavolaro com o texto pronto.
Nada é enviado antes de o visitante confirmar no WhatsApp.

## Publicar (link para compartilhar)

**Vercel (recomendado):** em vercel.com, entre com o GitHub → *Add New… → Project* → importe
`cardosogb/travolaro` → *Deploy*. As configurações já estão em `vercel.json`. Enquanto o site estiver
num branch que não é o `main`, defina esse branch como produção em *Configurações → Ambientes →
Produção → Rastreamento de branch*.

**Netlify (alternativa):** *Add new site → Import an existing project* → GitHub → `cardosogb/travolaro`.
As configurações estão em `netlify.toml`.

**Antes de ir para o domínio oficial** (tavolaroconstrutora.com.br): remova o cabeçalho
`X-Robots-Tag: noindex` de `vercel.json` / `netlify.toml`. Ele existe para o link de teste não aparecer
no Google como uma cópia do site da Tavolaro.

**GitHub Pages (link de teste já ativo):** https://cardosogb.github.io/travolaro/ é publicado a partir
do branch `gh-pages`. Para atualizar depois de mudar o site:

```bash
npm run build:pages
```

e envie o conteúdo de `dist/` para o branch `gh-pages`. Esse build coloca o site na subpasta
`/travolaro/` e marca as páginas com `noindex`.
