# Roteiro

O que está planejado para o Projeto Lumière e para a biblioteca cor-cinema. A ordem dentro de cada seção é a ordem de prioridade.

## Próximo

- Leitura de EXR com compressão PIZ e DWAA, as mais usadas por programas de render.
- `FileTransform` nas configurações do OpenColorIO, para LUTs `.cube` e `.spi1d`/`.spi3d` ao lado do `.ocio`.
- Curvas de câmera que faltam como `BuiltinTransform`: Canon C-Log2 e C-Log3, Apple Log e ARRI LogC3 em outros EI.
- Publicação da cor-cinema no npm e no PyPI com proveniência.

## Depois

- Transformações de saída do ACES 2.0 para telas SDR, conferidas contra o OpenColorIO.
- EXR em blocos (tiled) e com várias partes.
- Importar uma linha do tempo `.otio` no Analisador e analisar só os planos dela.
- Testes de ponta a ponta das quatro ferramentas também no Firefox e no Safari.

## Ideias em aberto

- Plugin para o DaVinci Resolve que use a cor-cinema.
- Exportar a planta de luz da Previs para o add-on do Blender com área de luz difusa em vez de spot.

Sugestões entram como issue com o modelo "Ideia".
