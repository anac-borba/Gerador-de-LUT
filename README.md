# Color Grading com LUT

*Read in English: [README.en.md](README.en.md)*

Ferramenta de correção de cor que copia o visual de uma imagem de referência e gera uma **LUT 3D no formato .cube**, pronta para usar no DaVinci Resolve, Premiere, After Effects, Nuke ou OBS. A prévia roda em WebGL2 sobre imagens e vídeos, direto no navegador.

**[Abrir a ferramenta](https://anac-borba.github.io/Gerador-de-LUT/)**

![Tela do Color Grading com LUT](docs/tela.png)

## O que faz

- **Transferência de visual.** Você escolhe uma imagem de referência (um frame de filme, por exemplo) e o material a ser gradado. A ferramenta copia a curva de contraste e a cor de sombras, meios-tons e altas luzes.
- **Prévia em tempo real.** A LUT vira uma textura 3D e é aplicada num shader, com interpolação trilinear do próprio hardware, inclusive em vídeo.
- **Ajustes.** Intensidade, quanto do contraste copiar e o tamanho da LUT (17³, 33³ ou 65³).
- **Exportação.** Baixe a LUT em .cube ou a imagem gradada em PNG. Também é possível abrir uma LUT .cube existente e aplicá-la.

## Como funciona

```mermaid
flowchart LR
  ref["Referência"] & mat["Seu material"] --> lab["sRGB para Lab"] --> l["Contraste<br/>histograma de L"] --> cor["Cor por faixa<br/>sombras, meios, luzes"] --> lut["Grade N×N×N"] --> cube[".cube para Resolve<br/>e Premiere"]
  lut --> gl["Prévia em tempo real<br/>textura 3D no WebGL2"]
```

O cálculo está em [`lut.js`](lut.js), sem bibliotecas:

1. **Espaço Lab.** As cores das duas imagens são convertidas de sRGB para Lab, que separa luminância (L) de cor (a, b).
2. **Contraste.** A luminância é transferida por correspondência de histograma: um pixel no percentil 30 do material vai para o valor do percentil 30 da referência.
3. **Cor por faixa.** Para sombras, meios-tons e altas luzes (com pesos gaussianos), o app mede a cor média de cada imagem e desloca a cor do material para a da referência. É isso que reproduz um visual como o *teal and orange*: sombras azul-esverdeadas e luzes quentes.
4. **LUT.** A função de cor é avaliada em cada ponto de uma grade N×N×N e gravada no formato .cube (vermelho variando mais rápido), com a intensidade misturando o resultado com a identidade.

## Rodar localmente

```bash
python3 -m http.server 8000   # abre em http://localhost:8000
npm test                      # 7 testes: conversões, transferência, LUT e formato .cube (Node 22)
```

## Biblioteca no npm

O motor de cor (sRGB ↔ Lab, transferência de cor e leitura, escrita e aplicação de `.cube`) também está empacotado em [`pacote/`](pacote) como **cor-cinema**, com tipos para TypeScript, para outras ferramentas usarem.

## Licença

MIT
