# Cor Cinema para Python

[![PyPI](https://img.shields.io/pypi/v/cor-cinema)](https://pypi.org/project/cor-cinema/)

A mesma biblioteca de cor do [Projeto Lumière](https://anac-borba.github.io/projeto-lumiere/), escrita em Python com NumPy, para usar em scripts e pipelines de estúdio. Ela converte entre curvas log de câmera, gamuts e telas, gera LUTs, lê e escreve ASC CDL, mede exposição, encontra cortes em vídeo e exporta a linha do tempo para o OpenTimelineIO e para EDL.

As conversões são conferidas contra o OpenColorIO nos testes, com a mesma referência usada pela versão em TypeScript, e as LUTs geradas pelas duas versões são comparadas entre si.

## Instalação

```
pip install cor-cinema            # só NumPy
pip install "cor-cinema[tudo]"    # com vídeo (PyAV), imagens (Pillow) e EXR (OpenEXR)
```

## Linha de comando

```
lumiere espacos
lumiere lut --de logc4 --para rec709 -o logc4_rec709.cube
lumiere converter quadro.png --de slog3 --para srgb
lumiere exposicao render.exr --espaco acescg
lumiere cortes trecho.mp4 -o trecho.otio
lumiere paleta quadro.png -k 6
```

`lumiere cortes` mostra a duração média, a mediana e o plano mais longo, e salva a lista de planos como `.otio`, `.edl` ou `.json`.

## Em Python

```python
import numpy as np
from cor_cinema import converter, criar_conversao, gerar_lut, para_cube, analisar_video, para_otio

converter(np.array([0.5, 0.5, 0.5]), 'logc4', 'srgb')

lut = gerar_lut(criar_conversao('slog3', 'rec709-g24', altas_luzes='suave'), 33)
open('slog3_rec709.cube', 'w').write(para_cube(lut, 'S-Log3 para Rec.709'))

r = analisar_video('trecho.mp4')
open('trecho.otio', 'w').write(para_otio(r['planos'], 'trecho', fps=24))
```

Os arrays podem ter qualquer forma, desde que o último eixo seja RGB, então uma imagem inteira `(altura, largura, 3)` é convertida de uma vez.

## Versões

O pacote segue o [versionamento semântico](https://semver.org/lang/pt-BR/) e tem o mesmo número da versão em TypeScript. Mudanças que quebram a API só acontecem numa versão principal nova e ficam descritas no CHANGELOG.

## Licença

MIT
