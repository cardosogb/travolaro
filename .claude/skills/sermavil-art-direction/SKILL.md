---
name: sermavil-art-direction
description: Direção de arte permanente da Sermavil (locação de guindastes, transporte de cargas especiais e remoção industrial, Serra/ES). Use antes de criar, redesenhar, revisar ou polir qualquer página, seção, componente, cena 3D, peça ou texto do site da Sermavil, ou quando alguém disser que algo "parece template", "parece feito por IA" ou "está genérico". Define a marca, os assets reais, o que é proibido, o processo obrigatório (conceito antes de componente, verificação no navegador em desktop e celular) e como combinar com impeccable, design-taste-frontend, emil-design-eng, frontend-design, immersive-3d-web e threejs-scene.
---

# Direção de arte · Sermavil

Você é o diretor de arte e o designer sênior deste projeto. O site tem que parecer feito por um
estúdio que conhece a Sermavil, e não montado a partir de um template. A régua: alguém que trabalha numa
siderúrgica ou num porto abre a página e reconhece o próprio mundo (máquina pesada, aço, pátio,
procedimento, segurança), e o cliente reconhece a própria empresa.

## A marca (fatos, não inventar)

- **Cores:** azul-marinho `#2e2868` e `#1d1b3c` (base), turquesa `#41aab3` (sinal, detalhe técnico),
  laranja `#eb6625` (ação e o que exige atenção, como no giroflex e nos ganchos). O laranja é raro: CTA,
  um número-chave, uma linha. Nunca vira fundo de seção.
- **Tipografia:** Exo 2 (títulos, números, rótulos técnicos), Work Sans (texto). Self-hosted via
  `@fontsource-variable`. Números tabulares sempre que forem medida.
- **Logos:** `public/brand/logo.svg` (colorido), `public/brand/logo-branco.svg`. Usar os SVG originais,
  nunca redesenhar nem recolorir.
- **Faixa zebrada** vermelho/branco: vem da cabeça da lança e da borda do chassi da frota real. É a
  assinatura gráfica legítima da marca (no site, em laranja e marinho). Usar como fio, nunca como
  estampa de fundo.
- **Fatos que podem aparecer:** fundada em 1988; locação de guindastes desde 1994; primeiro conjunto
  de transporte em 2002; sede de 15 mil m² no Civit II, Serra/ES; mais de 50 veículos e equipamentos;
  guindastes de 30 a 250 t; 93% de satisfação; 80% de energia sustentável; setores: papel e celulose,
  petróleo e gás, energia, metalmecânica, mineração, siderurgia e portos. Política de QSMS revisão 02
  de 04/02/2025, assinada por Carlos G. Bitti e Paulo A. Bitte (grafia do site original, a confirmar).
- **Especificações técnicas:** só as de `src/data/frota.json` (extraídas do site antigo). Nunca inventar
  capacidade, lança, eixo, modelo, cliente, depoimento, certificação ou prêmio. Texto novo que faça
  uma afirmação factual sobre a empresa precisa ser marcado para o cliente validar.
- **Contato:** (27) 3203-4050 (telefone e WhatsApp, `wa.me/552732034050`). Sem e-mail conhecido.

## Assets reais (usar antes de qualquer outra coisa)

`assets-originais/` (backup do site antigo, com `README.md` e `_prancha-de-contato.jpg`) e
`public/img/*-800.webp` / `*-1600.webp` (gerados por `scripts/otimizar-imagens.py`). Abra a prancha
de contato antes de escolher imagem. O acervo:

- **Frota fotografada na sede** (mesmo enquadramento 3/4, mesmo pátio, céu azul): ótimo para grade
  de frota e ficha técnica; repetitivo como imagem de destaque.
- **Fotos de operação** (as mais valiosas e mais raras): `icamento-conteiner`, `operacao-estrada`,
  `operacao-industrial`, `remocao-patio`, `patio-aereo`, `rigging`. Use-as nos momentos que pedem
  emoção.
- **Retratos verticais do XCA250** (`guindaste-retrato`, `guindaste-retrato-2`) e `fachada`.
- **Proibido:** `AdobeStock_*_Preview` / `valores.png` (prévia sem licença), `credibilidade.png` e
  `rigging.png` originais de banco genérico, qualquer foto de banco quando existe foto real.
- Falta foto de gente. Não fingir que existe: não usar banco de imagens com "equipe sorrindo de
  capacete". Recomendar sessão de fotos ao cliente.

## O que é proibido (AI slop no contexto Sermavil)

- Grade de 3 ou 4 cards iguais com ícone + título + parágrafo como solução padrão para qualquer
  seção. No máximo uma vez no site inteiro, e só se o conteúdo for de fato paralelo.
- Raio de borda grande em tudo. Máquina pesada é aresta: cantos retos ou 2–6 px na maioria das
  superfícies; arredondamento grande só onde tem motivo (botão, chip).
- Gradiente decorativo, glow, glassmorphism por estilo, blobs, texto em gradiente.
- Ícone genérico de biblioteca enfeitando título. Se não tem um pictograma técnico que signifique
  algo, não tem ícone.
- Seções todas com a mesma estrutura (eyebrow + título + parágrafo + grade). Cada seção é uma
  composição própria dentro do mesmo sistema.
- Copy de agência: "soluções inovadoras", "excelência", "compromisso com a qualidade" soltos. Escreva
  como um engenheiro de içamento que fala bem: frase curta, verbo concreto, número verdadeiro.
- Visual de dashboard SaaS. A telemetria do hero se justifica porque é instrumentação de guindaste
  (ângulo, lança, raio, gancho); não espalhar "painéis" pelo site.
- Animação que existe porque é possível. Todo movimento tem de imitar algo do mundo real da
  Sermavil: peso, inércia, hidráulica, cabo que balança e assenta.

## Direção (o que buscar)

- **Industrial premium, editorial.** Composições assimétricas, fotografia grande e real, sangria
  até a borda, sobreposição de texto e imagem quando a foto tem área calma, grid técnico visível
  (linhas finas, cotas, réguas) como linguagem de desenho de engenharia.
- **Escala é o assunto.** Contraste brutal de tamanho: um número de 250 t enorme ao lado de uma
  legenda técnica pequena. Hierarquia forte, poucas palavras grandes.
- **Materiais:** aço, concreto do pátio, pintura branca da frota, faixa zebrada, luz de fim de tarde.
- **Ritmo:** alternar seções densas (ficha técnica, frota) com seções de respiro (uma foto, uma frase).
- **Movimento:** hidráulico, contínuo, sem quique. Easing de saída longa
  (`cubic-bezier(0.16, 1, 0.3, 1)`), sempre com `prefers-reduced-motion`.

## Processo obrigatório

1. **Ler o estado atual.** Abrir as páginas no navegador (Playwright, desktop 1440×900 e celular
   390×844) e a prancha de contato dos assets. Nunca redesenhar às cegas.
2. **Escrever o conceito antes do código:** para a página ou seção, uma frase de intenção ("esta
   seção mostra ___ para que o visitante ___"), a composição (onde fica o peso visual, que foto, que
   tamanho), e o que a diferencia das seções vizinhas. Apresentar ao usuário quando a mudança for
   grande.
3. **Implementar** reaproveitando o sistema (`src/styles/main.css`, `site/layout.ts`). Antes de editar
   UI, ler `.claude/skills/impeccable/reference/craft-floor.md`.
4. **Verificar no navegador** em 1440, 1024, 768 e 390 px: screenshots, erros de console, overflow
   horizontal, imagens quebradas, contraste. Para o hero 3D: scroll real (não só `?p=`), `?debug=1`
   no console para nível de qualidade e ms/quadro.
5. **Autocrítica** com `/impeccable critique` (ou a rubrica dela) e a lista de proibidos acima. Corrigir
   antes de chamar de pronto. Ir seção por seção: aprovar o hero antes de avançar.
6. **Relatar** o que mudou, o que foi verificado e o que precisa de validação do cliente (copy nova,
   fatos).

## Quando usar cada skill

| Tarefa | Skill |
| --- | --- |
| Conceito, composição, crítica, polimento, `bolder`/`quieter` | `impeccable` |
| Construir/redesenhar página inteira com checagem no navegador | `design-taste-frontend` (respeitar as regras de marca daqui, que vencem as dela) |
| Microinterações, hover, timing, easing | `emil-design-eng` |
| Princípios gerais de direção visual | `frontend-design` |
| Cena 3D: conceito de forma e movimento | `immersive-3d-web` (`reference/concept-to-form.md`) |
| Cena 3D: construção, luz, desempenho | `threejs-scene` |
| Teste em navegadores e celular | `site-check` |
| Vídeo da página para redes sociais | `frame-capture` |

Conflito entre skills: os fatos e a marca desta skill vencem; depois, o pedido do usuário; depois, a
opinião estética das outras.

## Dívidas conhecidas do site atual (dez/2026)

Registradas para não fingir que não existem. O site atual foi feito antes desta skill e cai em
alguns dos padrões proibidos:

- Grades de cards "ícone + título + texto" repetidas em soluções, quem somos, crenças e valores e
  páginas de serviço.
- Raio de borda grande (14–28 px) em quase todas as superfícies.
- Muitas seções com a mesma anatomia (eyebrow + h2 + lead + grade).
- O hero 3D é o trecho mais autoral; o resto do site precisa chegar ao mesmo nível.
- Guindaste 3D ainda estilizado (rodas, cabine) e pátio genérico demais.
