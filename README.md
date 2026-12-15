# Sensation

Landing page da **Sensation**, marca de bebidas funcionais 100% naturais com ingredientes brasileiros. São quatro latas, cada uma com uma sensação: Pluma (calma), Euforia (energia suave), Destino (foco) e Harmonia (equilíbrio).

No ar: https://sensation-one.vercel.app

## Como rodar

O site é HTML, CSS e JavaScript puros, sem etapa de build.

```bash
npm start   # abre em http://localhost:5173 (usa o Python)
npm test    # checagens automáticas (Node 20+)
```

## Estrutura

- `index.html`: a página.
- `style.css`: os estilos.
- `script.js`: as interações (fundo que muda com a rolagem, quiz, menu, parallax).
- `assets/img/`: imagens em WebP, ícones e imagem de compartilhamento.
- `tests/`: testes automáticos.
- `docs/AUDITORIA.md`: auditoria, decisões e resultado da revisão de 2026.

O deploy é automático na Vercel a cada push na `main`.
