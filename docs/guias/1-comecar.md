---
title: Começar
---

# Começar

A Cor Cinema existe em duas versões com a mesma API e os mesmos números: TypeScript, para o navegador e o Node, e Python, para scripts e pipelines.

## TypeScript

```
npm install cor-cinema
```

```ts
import { criarConversao, generateLut, toCube } from 'cor-cinema';

const logc4ParaRec709 = criarConversao('arri-logc4-awg4', 'rec709-g24', { altasLuzes: 'suave' });
const lut = generateLut((r, g, b) => logc4ParaRec709([r, g, b]), 33);
const cube = toCube(lut, 'LogC4 para Rec.709');
```

## Python

```
pip install "cor-cinema[tudo]"
```

```python
from cor_cinema import criar_conversao, gerar_lut, para_cube

lut = gerar_lut(criar_conversao('logc4', 'rec709', altas_luzes='suave'), 33)
open('logc4_rec709.cube', 'w').write(para_cube(lut, 'LogC4 para Rec.709'))
```

## Linha de comando

O pacote Python instala o comando `lumiere`:

```
lumiere espacos
lumiere lut --de logc4 --para rec709 -o logc4_rec709.cube
lumiere cortes trecho.mp4 -o trecho.otio
lumiere exposicao render.exr --espaco acescg
```

## Espaços de cor

| Tipo | Espaços |
| --- | --- |
| Câmera | ARRI LogC3/AWG3, ARRI LogC4/AWG4, Sony S-Log3/S-Gamut3 e S-Gamut3.Cine, Panasonic V-Log/V-Gamut, RED Log3G10/RWG, Canon Log 3/Cinema Gamut, Apple Log/Rec.2020, Apple Log 2/Apple Wide Gamut |
| ACES | ACES2065-1, ACEScg, ACEScct, ACEScc |
| Tela | sRGB, Rec.709 (gama 2.4), Display P3, P3-D65 (gama 2.6), Rec.2020 (gama 2.4), Linear Rec.709 |

Com uma configuração do OpenColorIO aberta, os espaços dela também ficam disponíveis (veja [Formatos de estúdio](./2-formatos.md)).
