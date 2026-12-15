# Auditoria e plano de melhorias — Sensation

Data: 14/12/2026 · Site analisado: https://sensation-one.vercel.app (branch `main`, commit `51e7982`)

## Resumo em uma frase

A identidade visual é forte (logo pincelado, fundo escuro, uma cor por sabor, gradiente que muda), mas o site é pesado, demora a abrir de propósito, quase não funciona com teclado ou leitor de tela e não tem nada de SEO nem de compartilhamento.

## O que está bom e vai ser mantido

- O conceito: quatro latas, cada uma com uma sensação (Pluma, Euforia, Destino, Harmonia).
- As cores de cada sabor e o fundo que muda de cor conforme a lata que aparece na tela.
- O logo "Sensation" grande na abertura, com o leve efeito 3D quando o mouse passa.
- As palavras destacadas com explicação (tooltip) e a faixa de texto correndo (marquee).
- Os textos de missão, visão e valores.

## Problemas encontrados

### 1. Desempenho (o mais grave)

| Problema | Impacto |
|---|---|
| As 7 imagens estão **embutidas dentro do `index.html` e do `style.css`** como texto (base64). O HTML tem **2,5 MB**. | O navegador precisa baixar tudo antes de mostrar qualquer coisa. Nada fica em cache separado. Em 4G isso leva vários segundos. |
| A mesma foto da lata Harmonia aparece **duas vezes** (300 KB repetidos). | Peso desperdiçado. |
| Imagens em PNG/JPG sem compressão moderna (nenhuma WebP). | Cerca de 4× mais pesado do que precisa. |
| Nenhuma imagem tem `width`/`height` nem `loading="lazy"`. | A página "pula" enquanto carrega e baixa tudo de uma vez. |
| A tela de abertura **segura o visitante por no mínimo 4 segundos**, mesmo com tudo carregado. | Quem tem pressa vai embora. E se o JavaScript falhar, a página fica travada. |

### 2. Acessibilidade

| Problema | Impacto |
|---|---|
| Sem link "pular para o conteúdo" e sem estilo de foco visível. | Quem navega pelo teclado não sabe onde está. |
| As palavras com explicação são `<span>` clicáveis: o teclado não chega nelas e o leitor de tela não lê a explicação. | Conteúdo escondido para parte das pessoas. |
| Menu do celular não prende o foco nem devolve o foco ao botão. | Navegação confusa com teclado e leitor de tela. |
| Contraste baixo: azul `#2e6bff` em textos pequenos (≈ 4,3:1), vermelho do Destino em texto pequeno (≈ 4:1), numeração dos sabores com 50% de opacidade (≈ 3:1). | Abaixo do mínimo recomendado (4,5:1). |
| "Reduzir movimento" desliga **todas** as transições com `!important`, e os elementos com `.reveal` dependem de transição. | Funciona, mas de forma bruta. A abertura de 4 segundos continua. |
| O marquee duplica o texto, e o leitor de tela lê tudo duas vezes. | Ruído para quem ouve a página. |
| O `<h1>` só aparece depois da primeira tela, e a primeira tela não tem título em texto. | Estrutura de títulos fraca. |

### 3. SEO e compartilhamento

- Sem `meta description`, sem link canônico e sem Open Graph ou Twitter Card: ao compartilhar no WhatsApp ou no LinkedIn não aparece imagem nem descrição.
- Sem favicon (aparece o ícone padrão), sem `theme-color` e sem manifest.
- Sem `robots.txt`, sem `sitemap.xml` e sem dados estruturados (JSON-LD).

### 4. Layout, visual e conteúdo

- No celular, o cartão com a lata na seção "O projeto" some (`display:none`).
- O cabeçalho usa `mix-blend-mode: difference`, o que deixa o menu com cores imprevisíveis sobre as fotos.
- Os cartões de produto têm pouca informação: só nome, frase e as mesmas três etiquetas repetidas.
- Não há forma rápida de escolher uma lata (não existe "qual é a minha?").
- O rodapé é mínimo: logo, quatro links e copyright.
- O CTA final é um único `mailto:` sem assunto.
- O gradiente que muda com a rolagem existe só dentro da seção de sabores.

### 5. Código

- Estilos inline espalhados pelo HTML (`style="color: var(--pluma)"` etc.).
- `body:not(.loaded){ overflow:hidden }`: sem JavaScript, a página não rola.
- Ouvintes de rolagem separados para cabeçalho e parallax; dá para juntar num só.
- Sem testes nem checagens automáticas.

## Decisão sobre tecnologia: continuar sem Vite

Continuo com **HTML, CSS e JavaScript puros, sem etapa de build**. Motivos:

1. É uma página única. O que pesava eram as imagens embutidas, não a falta de um bundler. Com as imagens em arquivos WebP, o HTML cai de 2,5 MB para poucos KB.
2. A Vercel já serve arquivos estáticos com compressão e cache. Com um `vercel.json`, as imagens ficam em cache longo.
3. Sem dependências, não há nada para atualizar nem build para quebrar no deploy.
4. As animações ficam em CSS com IntersectionObserver e `requestAnimationFrame`. GSAP adicionaria cerca de 70 KB para efeitos que o navegador já faz sozinho.

Os testes usam o executor de testes que já vem no Node (`node --test`), sem instalar pacotes.

## Plano (uma branch por tema, todas juntas em `melhorias/upgrade-geral`)

| Branch | O que faz |
|---|---|
| `docs/auditoria` | Este documento. |
| `perf/imagens-webp` | Tira as imagens de dentro do HTML/CSS, converte para WebP em tamanhos certos, remove a duplicada e adiciona `width`/`height`/`lazy`. Configura o cache na Vercel. |
| `feat/redesign` | Nova estrutura: hero com título e CTA na primeira tela, gradiente da página inteira que muda com a rolagem, seção de sabores mais rica (ingredientes, momento ideal, seletor de sabores), quiz "Como você quer se sentir?", perguntas frequentes, CTA claro e rodapé completo. Tela de abertura curta e que não trava. |
| `fix/acessibilidade` | Pular para o conteúdo, foco visível, tooltips como botões acessíveis, menu móvel com foco preso, contraste corrigido e modo "reduzir movimento" bem feito. |
| `feat/seo` | Description, canônico, Open Graph, Twitter Card, favicon, manifest, `robots.txt`, `sitemap.xml` e JSON-LD. |
| `chore/testes` | Testes automáticos do HTML (imagens, links internos, metatags, acessibilidade básica). |

## Pontos que dependem do Jonas

- **E-mail de contato:** o site usa `contato@sensation.com.br`. Confirme se esse endereço existe; se não existir, passe outro.
- **Redes sociais:** não coloquei links de Instagram e afins porque não sei se existem perfis reais.
- **Publicar:** nada vai para a `main` (que publica na Vercel) sem a sua aprovação.

## Resultado (15/12/2026)

### Antes e depois

| | Antes | Depois |
|---|---|---|
| Tamanho do `index.html` | 2,5 MB | 30 KB |
| Peso total de imagens | ≈ 2,2 MB (PNG/JPG, uma repetida) | ≈ 450 KB (WebP, carregamento preguiçoso) |
| Tela de abertura | no mínimo 4 s | some quando a página carrega (0,7 s a 2,5 s) e só aparece na 1ª visita |
| Primeira tela | só o logo | logo, título, texto e dois botões |
| Gradiente com a rolagem | só na seção de sabores | na página inteira, com uma cor por seção e por lata |
| Cartões de sabor | nome, frase e 3 etiquetas | + ingredientes, momento ideal, notas e seletor fixo de sabores |
| Novas seções | — | números da marca, quiz "Como você quer se sentir?", perguntas frequentes, rodapé completo |
| Acessibilidade | sem foco visível, tooltips inacessíveis | pular para o conteúdo, foco visível, tooltips como botões, menu com foco preso, pausa da faixa, "menos movimento", contraste ≥ 4,5:1 |
| SEO | só `<title>` | description, canônico, Open Graph, Twitter Card, favicon, manifest, JSON-LD, robots, sitemap |
| Testes | nenhum | 11 checagens com `npm test` |

### O que foi testado

- `npm test`: 11 de 11 passando.
- Navegador em **1366×768**: hero cabe na tela, fundo muda por seção e por lata, quiz, perguntas, rodapé, link "pular para o conteúdo" com Tab. Sem erros nem avisos no console. Todas as imagens carregam, sem rolagem lateral.
- Navegador em **375×812**: sem rolagem lateral (corrigido um bug em que a página ficava com 435 px), menu abre, o foco vai para o primeiro link e o Esc fecha e devolve o foco ao botão. Latas em leque cabem, o quiz rola até o resultado e os balões de explicação ficam dentro da tela.
- Contraste calculado para todas as cores de texto sobre o fundo escuro.

### O que não foi testado

- Celular de verdade (iPhone/Android): só emulação no navegador.
- Leitor de tela de verdade (NVDA/VoiceOver): a estrutura foi revisada no código e na árvore de acessibilidade.
- Modo "reduzir movimento" do sistema: as regras estão no CSS, mas não deu para ligar a preferência no navegador de teste.
- A prévia do link no WhatsApp ou no LinkedIn: só funciona depois de publicar.
