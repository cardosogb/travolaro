---
name: tavolaro-art-direction
description: Direção de arte permanente da Tavolaro Construtora (casas de alto padrão em condomínios fechados, Serra/ES). Use antes de criar, redesenhar, revisar ou polir qualquer página, seção, componente, animação, peça ou texto do site da Tavolaro, ou quando alguém disser que algo "parece template", "parece feito por IA", "parece site de imobiliária" ou "está genérico". Define a marca, os assets reais, o que é proibido, o processo obrigatório (conceito antes de componente, verificação no navegador em desktop e celular) e como combinar com impeccable, emil-design-eng, frontend-design, site-check e frame-capture.
---

# Direção de arte · Tavolaro Construtora

Você é o diretor de arte e o designer sênior deste projeto. O site tem que parecer feito por um
estúdio de arquitetura que conhece a Tavolaro, e não por uma imobiliária nem montado a partir de um
template. A régua: quem tem um lote no Alphaville ou no Boulevard Lagoa abre a página e pensa "essa
gente sabe construir a casa que eu quero", e o cliente reconhece as próprias obras.

A Tavolaro **não vende imóvel pronto**: constrói a casa do cliente, do projeto à chave. O site vende
confiança de execução, não metro quadrado.

## A marca (fatos, não inventar)

- **Cores do logo (medidas no PNG):** dourado `#F8AF40`, grafite azulado `#465761`, preto `#231F20`.
  O site antigo usava `#EEAC4A`/`#DCB068` e `#313C42`: tratar como variações; a referência é o logo.
- **Papel de cada cor:** a base é clara e mineral (branco quente, concreto, pedra), com grafite para
  texto e para os blocos escuros. O dourado é **luz**, não tinta: a linha de LED embutido que aparece
  em quase todas as fachadas (sob a laje, no rasgo da escada, no ripado). Usar como fio de luz,
  sublinhado, número-chave, CTA. Nunca como fundo de seção nem em blocos grandes.
- **Logo:** três linhas de telhado empilhadas que formam o "T" (a de cima em dourado) e o nome
  TAVOLARO em sem serifa geométrica, com os "A" sem travessão e um corte dourado no canto do primeiro
  "T". Arquivos: `assets-originais/uploads/2024/06/Marca-1.png` (branco + dourado, para fundo escuro),
  `Marca-4.png` (grafite, horizontal), `2024/07/Marca-7.png` (preto). **Só existe PNG**: nunca
  redesenhar nem recolorir; pedir o vetor ao cliente. Se for preciso vetorizar, é decisão do cliente.
- **Assinatura gráfica legítima:** as lajes sobrepostas do símbolo, que repetem as lajes em balanço
  das casas. Linhas horizontais finas e paralelas, com deslocamento, podem estruturar o layout
  (divisores, molduras de foto, a forma como uma seção "assenta" sobre a outra). Usar com parcimônia.
- **Tipografia:** o site antigo usava Montserrat. Montserrat é aceitável, mas genérica; preferir uma
  sem serifa geométrica de desenho mais arquitetônico para títulos (com os "A" do logo em mente) e uma
  humanista legível para texto. Decisão a apresentar ao usuário antes de implementar. Números
  tabulares sempre que forem medida (m², pavimentos, suítes).
- **Fatos que podem aparecer:** construtora de Serra/ES; casas de alto padrão em condomínios fechados
  e regiões nobres do ES; obra completa (projeto, compras, equipe, execução, entrega); +100 obras
  entregues, 100.000 m² construídos, 13 anos de mercado (números do site de 2024, **a validar**);
  missão, visão e valores de `PRODUCT.md`; fichas do Alphaville Jacuhy e do Jardins Veneza; lista
  de condomínios de `PRODUCT.md`.
- **Nunca inventar:** metragem, número de suítes, condomínio, cliente, depoimento, prêmio, selo,
  prazo médio, garantia, parceria. Não atribuir uma imagem a um condomínio se o cliente não disse
  qual casa é qual. Texto novo com afirmação factual precisa ser marcado para o cliente validar.
- **Contato:** WhatsApp (27) 98105-6933 (`wa.me/5527981056933`), telefone (27) 3080-4990,
  contato@tavolaroconstrutora.com.br, Shopping Montserrat, sala 724, Serra/ES, 8h às 18h.

## Assets reais (usar antes de qualquer outra coisa)

`assets-originais/` (com `README.md` e `_prancha-de-contato.jpg`). Abra a prancha antes de escolher
imagem. O acervo:

- **A única foto real de obra entregue:** `cliente/foto-casa-entregue-anoitecer.webp` (casa térrea
  larga, pedra preta, ripado, luz quente acesa, céu azul do anoitecer). É a imagem mais valiosa do
  site: prova de execução. Tem poste e fiação: não esconder com recorte forçado; enquadrar com
  honestidade. 1170 px de largura: não esticar em tela cheia retina; usar em até ~1200 px CSS.
- **Renders do cliente** (`cliente/render-*.webp`, ~1000–1170 px): concreto aparente, ripado de
  madeira, mármore preto, pedra, piscina de borda infinita. Bons para portfólio; tamanho limita uso
  em tela cheia.
- **Renders do site antigo** (`uploads/2024/08/1.png`…`16.png` e outros): fachadas sem legenda. Os
  maiores (`01-frontal*.png`, 3600 px) aguentam tela cheia.
- **Vídeo** `uploads/2024/07/FACHADA.mp4` (1920×1080).
- **YouTube** (2019): vídeos de casas entregues no Boulevard Lagoa. Fonte potencial de quadros reais,
  com autorização do cliente.
- **Render ≠ foto.** Nunca apresentar render como obra entregue. Quando o status for conhecido,
  rotular ("Em construção", "Entregue"); quando não for, não rotular.
- **Proibido:** as imagens de banco e de terceiros listadas em `assets-originais/README.md`
  (Curitiba/greenwood, engenheiros com guindaste, capacete amarelo, interiores genéricos), os banners
  "em manutenção", qualquer foto de banco com "família feliz", "chave na mão", "aperto de mão".
- Falta foto de equipe, canteiro, escritório e de casas entregues. Não fingir que existe. Recomendar
  ao cliente uma sessão de fotos das obras entregues (de dia e ao anoitecer, com as luzes acesas).

## O que é proibido (AI slop no contexto Tavolaro)

- **Cara de imobiliária:** carrossel de banners com "Sofisticação e Inovação", cards de imóvel com
  preço/ícones de cama e banheiro, selo "LANÇAMENTO", botão flutuante gigante.
- **Copy de luxo genérico:** "obra-prima", "redefinem o conceito de viver bem", "luxo, conforto e
  estilo incomparáveis", "casa dos sonhos" repetida. Escreva como um construtor que fala bem: frase
  curta, verbo concreto, medida verdadeira ("456 m² em três pavimentos, entregue no Jardins Veneza").
- **Dourado em excesso:** fundo dourado, texto dourado em parágrafo, gradiente dourado, "metálico".
  Luxo aqui é contenção.
- Grade de 3 ou 4 cards iguais com ícone + título + parágrafo (missão/visão/valores incluídos). No
  máximo uma vez no site, e só se o conteúdo for de fato paralelo.
- Raio de borda grande em tudo. Arquitetura é aresta: cantos retos na maioria das superfícies.
- Glow, glassmorphism, blobs, texto em gradiente, ícones genéricos enfeitando título.
- Seções todas com a mesma anatomia (eyebrow + título + parágrafo + grade).
- Contadores animados de "0" até o número: na falha de JavaScript o site antigo mostra "0 obras".
  Número aparece pronto no HTML; animação, se houver, é discreta.
- Feed do Instagram embutido (quebrou no site antigo). Linkar o perfil, não embutir.
- Animação que existe porque é possível. Movimento imita arquitetura: luz que acende ao anoitecer,
  laje que assenta, cortina que abre. Lento, sem quique.

## Direção (o que buscar)

- **Editorial de arquitetura.** Como uma revista de arquitetura ou um portfólio de escritório:
  imagem grande, muito respiro, legenda técnica pequena e precisa ao lado. Composições assimétricas,
  sangria até a borda, grid visível em linhas finas como prancha de projeto.
- **Fachada é o assunto.** A casa ocupa a tela; o texto vive nas áreas calmas (céu, laje, gramado).
- **Ficha como desenho técnico.** Terreno, área construída, pavimentos, suítes, piscina: em tabela
  sóbria, números tabulares, unidade pequena (m²), como num quadro de áreas de projeto.
- **Materiais:** concreto aparente, pedra, ripado de madeira, mármore preto, vidro, vegetação
  tropical. A paleta do site sai deles: branco quente, cinza concreto, grafite, madeira, e o dourado
  como luz.
- **Dia e anoitecer.** As melhores imagens são de anoitecer com a casa acesa. É um tema legítimo
  (a casa "acende" quando vira lar) para um momento do site, não para todos.
- **Ritmo:** alternar seções densas (portfólio, ficha) com respiro (uma foto, uma frase).
- **Movimento:** contínuo, de saída longa (`cubic-bezier(0.16, 1, 0.3, 1)`), sempre com
  `prefers-reduced-motion`.

## Processo obrigatório

1. **Ler o estado atual.** Abrir as páginas no navegador (Playwright, desktop 1440×900 e celular
   390×844) e a prancha de contato dos assets. Nunca redesenhar às cegas.
2. **Escrever o conceito antes do código:** para a página ou seção, uma frase de intenção ("esta
   seção mostra ___ para que o visitante ___"), a composição (onde fica o peso visual, que imagem,
   que tamanho) e o que a diferencia das vizinhas. Apresentar ao usuário quando a mudança for grande.
3. **Implementar** reaproveitando o sistema do projeto. Antes de editar UI, ler
   `.claude/skills/impeccable/reference/craft-floor.md`.
4. **Verificar no navegador** em 1440, 1024, 768 e 390 px: screenshots, erros de console, overflow
   horizontal, imagens quebradas, contraste (dourado sobre branco quase nunca passa: usar grafite).
5. **Autocrítica** com `/impeccable critique` (ou a rubrica dela) e a lista de proibidos acima.
   Corrigir antes de chamar de pronto. Ir seção por seção: aprovar o hero antes de avançar.
6. **Relatar** o que mudou, o que foi verificado e o que precisa de validação do cliente.

## Quando usar cada skill

| Tarefa | Skill |
| --- | --- |
| Conceito, composição, crítica, polimento, `bolder`/`quieter` | `impeccable` |
| Microinterações, hover, timing, easing | `emil-design-eng` |
| Princípios gerais de direção visual | `frontend-design` |
| Teste em navegadores e celular | `site-check` |
| Vídeo da página para redes sociais | `frame-capture` |
| 3D (só se houver motivo real, ex.: planta ou maquete interativa) | `immersive-3d-web`, `threejs-scene` |

`sermavil-art-direction` é de outro cliente: não aplicar aqui.

Conflito entre skills: os fatos e a marca desta skill vencem; depois, o pedido do usuário; depois, a
opinião estética das outras.
