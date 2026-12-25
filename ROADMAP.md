# Roteiro

O que está planejado para o Projeto Lumière e para a biblioteca cor-cinema. A ordem dentro de cada seção é a ordem de prioridade.

## Próximo

- Leitura de EXR com compressão DWAA, usada por programas de render.
- `FileTransform` com LUTs `.spi1d` e `.spi3d` nas configurações do OpenColorIO, e a inversa de LUTs 3D.
- Curvas de câmera que faltam como `BuiltinTransform`: Canon C-Log2 e ARRI LogC3 em outros EI.

## Depois

- Transformações de saída do ACES 2.0 para telas SDR, conferidas contra o OpenColorIO.
- EXR em blocos (tiled) e com várias partes.
- Importar uma linha do tempo `.otio` no Analisador e analisar só os planos dela.
- Testes de ponta a ponta das quatro ferramentas também no Firefox e no Safari.

## Ideias em aberto

- Link de revisão só para leitura, para mandar o projeto a outra pessoa.
- Aprovar takes e planos no quadro da central.
- Plugin para o DaVinci Resolve que use a Cor Cinema.
- Exportar a planta de luz da Previs para o add-on do Blender com área de luz difusa em vez de spot.

Sugestões entram como issue com o modelo "Ideia".
