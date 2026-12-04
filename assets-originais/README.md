# Assets originais — tavolaroconstrutora.com.br

Backup das imagens, do vídeo e da identidade do site atual (WordPress + Elementor), baixados em
04/12/2026 da biblioteca de mídia pública (`/wp-json/wp/v2/media`, 81 arquivos). Visão geral:
`_prancha-de-contato.jpg`.

| Arquivo | O que é |
|---|---|
| `uploads/AAAA/MM/` | Mídia original, no mesmo caminho do WordPress |
| `cliente/` | Imagens enviadas pelo cliente em 04/12/2026 (3 renders e 1 foto real) |
| `conteudo-original.md` | Texto de todas as páginas do site atual |
| `pages.json`, `media.json` | Resposta bruta da API (títulos, links, dimensões) |
| `elementor-css/` | CSS gerado pelo Elementor (cores, fontes, espaçamentos do site atual) |

A página inicial em HTML não pôde ser baixada: o servidor (ModSecurity) recusa acessos
automatizados com erro 406. Todo o conteúdo veio da API pública.

## Identidade visual (do kit global do Elementor, `elementor-css/post-5.css`)

| Uso | Cor |
|---|---|
| Dourado principal (telhado do logo, destaques) | `#EEAC4A` |
| Dourado dos títulos e nomes de condomínio | `#DCB068` |
| Grafite (logo "T", fundos) | `#313C42` |
| Preto / branco | `#000000` / `#FFFFFF` |

- **Cores do logo (medidas nos PNG):** dourado `#F8AF40`, grafite azulado `#465761`, preto `#231F20`.
  São a referência; as do Elementor acima são variações usadas no site antigo.
- Fontes: **Montserrat** 600 (títulos e quase tudo), Roboto (texto), Roboto Slab (secundária, pouco usada).
- Logos: `2024/06/Marca-1.png` (branco + dourado), `Marca-2.png` (branco, horizontal),
  `Marca-4.png` (grafite, horizontal), `2024/07/Marca-7.png` (preto, vertical);
  símbolo: `2024/06/Design-sem-nome*.png`, `2024/07/3-1.png`. **Não há SVG**: só PNG.

## Conteúdo das imagens

- **Enviadas pelo cliente (`cliente/`):** `foto-casa-entregue-anoitecer.webp` é a **única foto real de
  casa entregue** do acervo (1170×751). Os outros três são renders (~1000–1170 px de largura):
  concreto e ripado com piscina de borda infinita, ripado com garagem preta, mármore preto com palmeiras.

- **Portfólio (renders 3D de fachadas):** `2024/08/1.png` a `16.png`, `01-1.jpeg`, `2.png`, `3.png`,
  `079-frente.png`: a grade da página "Todos os Imóveis". Sem legenda: o site não diz qual casa é qual.
- **Destaques da home:** `2024/08/01.jpeg` (Alphaville Jacuhy), `2024/10/WhatsApp-Image-…18.36.18.jpeg`
  (Alphaville 3 Praias), `2024/08/Imagem-1.jpeg` (Jardins Veneza).
- **Slides com faixa "ENTREGUE" / "EM CONSTRUÇÃO":** `2024/06/1.png`, `2.png`, `2024/07/1.png` a `4.png`.
- **Placas de condomínio (texto dourado, fundo transparente):** `*-removebg-preview.png`: Jardim/Jardins
  Veneza, Alphaville Jacuhy, Boulevard Lagoa, Alphaville 3 Praias, Riviera Park, Reserva Amary,
  Unique Residência Linhares, Bairro Colina Linhares.
- **Vídeo:** `2024/07/FACHADA.mp4` (27 MB, 1920×1080), na seção de números da home.
- **Escritório:** nenhuma foto. Equipe, obra real ou canteiro: nenhuma foto própria.

## Atenção

- **Quase tudo é render, não foto.** No site não há foto de casa entregue; a única é a de `cliente/`. As fotos reais estão nos
  vídeos do YouTube (casas entregues no Boulevard Lagoa, 2019) e, provavelmente, no Instagram.
- **Provavelmente de terceiros, não usar sem confirmar:** `2024/06/contrutora-em-curitiba-greenwood-2.jpg`
  (nome indica outra construtora, de Curitiba), `2024/07/Construtoras-de-confianC3A7a-…jpg` (banco de
  imagem: engenheiros com guindaste), `2024/07/Design-sem-nome-2-1.png` (banco: capacete amarelo),
  `2024/06/original-07-08-2020-…jpg`, `2024/06/unnamed-2.jpg`, `2024/06/Design-sem-nome-2.png` e `-3.png`
  (interiores e sobrados de aparência genérica).
- **Sem uso:** os 6 banners "Estamos em manutenção" (`Banner-para-site-com-aviso-de-estamos-em-manutencao*`).
- 3 imagens existem em cópias idênticas byte a byte (versões `-1`/`-2` do mesmo arquivo).
