---
title: Como os números são conferidos
---

# Como os números são conferidos

Tudo que a Cor Cinema calcula tem uma referência externa.

| O quê | Referência | Resultado |
| --- | --- | --- |
| Curvas e gamuts de câmera para ACES2065-1 | OpenColorIO (`BuiltinTransform`) | erro relativo máximo de 0,068% |
| ACES2065-1 para telas | OpenColorIO | erro máximo de 0,1% |
| Configuração de estúdio do ACES | OpenColorIO 2.6 | 93% das conversões, diferença máxima de 0,16% |
| LUTs `.cube` citadas num `.ocio` | OpenColorIO (`FileTransform`) | diferença menor que 0,00001 |
| Transformações de saída do ACES 2.0 | OpenColorIO 2.6 | as 24 vistas de SDR, HDR e cinema, diferença máxima de 0,001% |
| Linha do tempo e EDL | `opentimelineio` e adaptador CMX 3600 | durações iguais |
| `.cc` e `.ccc` | `FileTransform` do OpenColorIO | diferença menor que 0,0001 |
| Leitura de EXR | arquivos gravados pela biblioteca OpenEXR | valores idênticos |
| Versão Python | a mesma referência do OpenColorIO e LUTs geradas pela versão TypeScript | diferença máxima de 1,5×10⁻⁶ |

As referências ficam em `pacote/validacao/`. A cada push, o CI instala o OpenColorIO atual, gera as referências de novo e roda os testes contra elas, então uma mudança no OpenColorIO aparece como teste quebrado.

Os scripts são `gerar_referencia.py`, `gerar_config_ocio.py`, `gerar_config_luts.py` e `conferir_formatos.py`.
