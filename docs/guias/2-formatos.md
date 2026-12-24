---
title: Formatos de estúdio
---

# Formatos de estúdio

## OpenTimelineIO e EDL

`toOtio` (TypeScript) e `para_otio` (Python) transformam uma lista de trechos numa linha do tempo `.otio` com uma trilha de vídeo, um clipe por plano, marcadores para as notas e os metadados do Lumière em `metadata.lumiere`. `fromOtio` faz o caminho inverso. `toEdl` e `para_edl` escrevem uma EDL CMX 3600 sem drop frame.

```ts
const otio = toOtio([{ inicio: 0, fim: 2.5, nome: 'Plano 1' }], { nome: 'Abertura', fps: 24 });
```

Nos testes, a biblioteca oficial `opentimelineio` e o adaptador CMX 3600 leem os arquivos gerados e as durações são conferidas.

## OpenColorIO

`parseOcioConfig` lê um arquivo `.ocio` e `createProcessor(config, de, para)` devolve a função de conversão. Entre um espaço de cena e um de tela, a conversão passa pela `default_view_transform` da configuração, como no OpenColorIO.

São implementadas as transformações `MatrixTransform`, `ExponentTransform`, `ExponentWithLinearTransform`, `LogAffineTransform`, `LogCameraTransform`, `LogTransform`, `RangeTransform`, `CDLTransform`, `GroupTransform`, `ColorSpaceTransform` e os `BuiltinTransform` de câmeras, ACES, ADX e telas SDR e HDR (PQ e HLG). As transformações de saída do ACES 2.0 também são implementadas, com o modelo de cor JMh, a curva de tom e a compressão de croma e de gamut: o quinto argumento de `createProcessor` escolhe a vista, e sem ele vale a vista padrão. O que não é implementado (C-Log, Apple Log, `FileTransform`) gera um erro `NaoSuportado` com o motivo, nunca um resultado errado.

Na configuração de estúdio do ACES que vem com o OpenColorIO 2.6, 93% das conversões de e para ACES2065-1 são suportadas, com diferença máxima de 0,16% em relação ao OpenColorIO.

## OpenEXR

`readExr(buffer)` lê EXR scanline com canais half, float ou uint e compressão NONE, RLE, ZIPS, ZIP ou PIZ. Os arquivos de teste são gravados pela biblioteca OpenEXR oficial e os valores lidos precisam ser idênticos. EXR em blocos (tiled), com várias partes ou com compressão PXR24, B44 ou DWA gera `ExrNaoSuportado`.

## ASC CDL

`toCc`, `toCcc` e `toCdlXml` escrevem `.cc`, `.ccc` e `.cdl`; `parseCdl` lê os três. Os testes aplicam os arquivos gerados com o `FileTransform` do OpenColorIO e comparam com `applyCdl`.
