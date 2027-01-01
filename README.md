# Color Grading com LUT

[![Testes](https://github.com/anac-borba/Gerador-de-LUT/actions/workflows/testes.yml/badge.svg)](https://github.com/anac-borba/Gerador-de-LUT/actions/workflows/testes.yml) [![Python](https://github.com/anac-borba/Gerador-de-LUT/actions/workflows/python.yml/badge.svg)](https://github.com/anac-borba/Gerador-de-LUT/actions/workflows/python.yml) [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/anac-borba/Gerador-de-LUT/badge)](https://scorecard.dev/viewer/?uri=github.com/anac-borba/Gerador-de-LUT) [![npm](https://img.shields.io/npm/v/cor-cinema?label=npm)](https://www.npmjs.com/package/cor-cinema) [![PyPI](https://img.shields.io/pypi/v/cor-cinema?label=PyPI)](https://pypi.org/project/cor-cinema/) [![OpenSSF Best Practices](https://www.bestpractices.dev/projects/18651/badge)](https://www.bestpractices.dev/projects/18651)

*Read in English: [README.en.md](README.en.md)*

**Situação:** estável e completo. Daqui para a frente, só correções.

Ferramenta de correção de cor que copia o visual de uma imagem de referência e gera uma **LUT 3D no formato .cube**, pronta para usar no DaVinci Resolve, Premiere, After Effects, Nuke ou OBS. A prévia roda em WebGL2 sobre imagens e vídeos, direto no navegador.

**[Abrir a ferramenta](https://anac-borba.github.io/Gerador-de-LUT/)**

![Tela do Color Grading com LUT](docs/tela.png)


Os projetos das quatro ferramentas ficam na **[central do Lumière](https://anac-borba.github.io/Gerador-de-LUT/projetos.html)**, que junta tudo por plano e gera o dossiê em PDF.

Faz parte do **[Projeto Lumière](https://anac-borba.github.io/projeto-lumiere/)**: as quatro ferramentas compartilham um arquivo de projeto `.lumiere` e a biblioteca de cor [cor-cinema](https://github.com/anac-borba/Gerador-de-LUT/tree/main/pacote). Interface em português e inglês, modo claro e escuro, funciona offline. Código em TypeScript.

## Uma cena, quatro ferramentas

A abertura de *Big Buck Bunny*, da Blender Foundation, passou pelas quatro ferramentas do Lumière: os planos e as cores, a câmera remontada, o que mudou dentro de um plano e a cor de um levada para o outro. **[Ver o estudo](docs/estudo-big-buck-bunny.md)**, com o que funcionou e o que não.

## Central de projetos

![Quadro de planos do projeto de exemplo](docs/central.png)

Cada linha é um plano, com o que cada ferramenta salvou para ele. A central guarda vários projetos no navegador, tem um projeto de exemplo pronto para explorar e gera o dossiê de produção em PDF. Um link de revisão mostra os planos a outra pessoa, que pode aprovar, pedir para refazer e comentar, sem mudar o projeto: tudo vai dentro do próprio endereço e não passa por servidor.

## Documentação, Python e linha de comando

- **[Documentação da Cor Cinema](https://anac-borba.github.io/Gerador-de-LUT/docs/)**: guias, formatos de estúdio, como os números são conferidos e a referência da API em TypeScript e Python.
- **Pacote Python** em [`python/`](python/), com o comando `lumiere` para gerar LUTs, converter imagens, medir exposição e exportar os cortes de um vídeo para `.otio` e `.edl`.
- [Como contribuir](CONTRIBUTING.md) · [Roteiro](ROADMAP.md) · [Governança](GOVERNANCE.md) · [Código de conduta](CODE_OF_CONDUCT.md) · [Segurança](SECURITY.md)

## Versões

O projeto segue o [versionamento semântico](https://semver.org/lang/pt-BR/). A API pública da Cor Cinema só muda de forma incompatível numa versão principal nova, e as versões em TypeScript e Python têm sempre o mesmo número. As mudanças ficam no [CHANGELOG](CHANGELOG.md).

## DaVinci Resolve

O botão **DaVinci .dctl** gera um DCTL com a conversão de câmera escrita como código, em ponto flutuante, e o visual embutido no mesmo arquivo. Diferente de uma LUT, a conversão não perde precisão entre os pontos da grade. Para usar, abra no Resolve *Project Settings → Color Management → Open LUT Folder*, copie o arquivo para lá e reinicie o Resolve; ele aparece no menu de LUTs de cada nó. DCTL só funciona no DaVinci Resolve Studio; na versão gratuita, use o `.cube`. Nos testes, cada DCTL é compilado como C e conferido com a Cor Cinema em todas as combinações de câmera e tela.

## Novo no site

- **Cor do filme inteiro.** Os planos do projeto lado a lado com o visual aplicado, com um aviso no que destoa dos outros.
- **Imagem numa tela**, na Composição: quatro cantos rastreados e a imagem em perspectiva numa TV, placa ou janela.

## Novo na versão 2.5

- Exportação em DCTL para o DaVinci Resolve Studio, com a conversão de câmera em ponto flutuante e o visual no mesmo arquivo.
- Transformações de saída do ACES 2.0 nas configurações do OpenColorIO, com um seletor para escolher a vista entre cena e tela.
- Telas HDR (PQ, HLG de 1000 nits e Display P3 HDR) e o ADX10/ADX16 dos scanners de película, também pelas configurações do OpenColorIO.
- Canon Log 2 e Log 3, Apple Log e Apple Log 2 como espaços de câmera, em TypeScript e em Python.
- Imagens OpenEXR com compressão PIZ.
- LUTs `.cube` citadas numa configuração do OpenColorIO: escolha a pasta da configuração e elas são aplicadas.
- Correção: o domínio de um `.cube` (`DOMAIN_MIN` e `DOMAIN_MAX`) vale para a entrada, como no OpenColorIO.

## Novo na versão 2.4

- Configurações do OpenColorIO: abra um `.ocio` e use os espaços de cor dele na entrada e na saída. Se ele cita LUTs `.cube`, `.spi1d` ou `.spi3d`, abra a pasta inteira.
- Imagens OpenEXR como material, convertidas para ACEScct na prévia.
- CDL também em `.ccc`.
- Na biblioteca: OpenTimelineIO, EDL, leitura de EXR e interpretador de configurações do OpenColorIO, todos conferidos com as bibliotecas oficiais.

## Novo na versão 2.3

- Medidores (onda, parada RGB e vetorscópio), curva, três rodas de cor e proteção de pele. `src/graficos.ts` e `src/ajustefino.ts`
- Conferência para daltonismo pelo modelo de Machado, Oliveira e Fernandes (2009), com aviso das cores que se confundem
- Comparação de várias LUTs na mesma imagem, e planos igualados a um plano guia com uma LUT para cada um
- Script para o DaVinci Resolve em [`resolve/Lumiere.lua`](resolve/Lumiere.lua), com as instruções no começo do arquivo. Os testes rodam o script com uma linha do tempo simulada; ele ainda não foi testado dentro do Resolve
- Máscara que acompanha a câmera, para mudar a cor, desfocar ou apagar um objeto pequeno, e estabilização de câmera tremida
- Composição (`composicao.html`): rastreamento de um ponto quadro a quadro por correlação cruzada normalizada, troca do fundo verde com controle de borda e de derramamento, fundo que acompanha o rastro e exportação do vídeo em .webm e do rastro em .csv.
- Emulação de película em cor: cinco perfis inspirados em tipos de filme (negativo 500T e 50D, uma película suave e fria, reversível e cópia de cinema), com halação avermelhada, grão e tremor do quadro.
- Falsa cor e zonas de Ansel Adams na prévia, para ver como a imagem está exposta.

## Novo na versão 2.2

- Laboratório de preto e branco. O filtro na lente (amarelo, laranja, vermelho, verde ou azul) muda como cada cor vira cinza, como acontece com a película pancromática. Há quatro pontos de partida: clássico, duro, suave e um visual de sonho com o branco estourado.
- Exposição, contraste, brilho nas altas luzes e grão. O tom vai para o .cube e o .3dl. O brilho e o grão dependem dos pixels vizinhos, então aparecem só na prévia e no .png.

## Novo na versão 2.0

- **Log de câmera e ACES.** Entrada em ARRI LogC3 (EI 160 a 1600) e LogC4, Sony S-Log3, Panasonic V-Log, RED Log3G10, Canon Log 3, Apple Log e Apple Log 2, ACEScct, ACEScc e ACEScg; saída para Rec.709, sRGB, Display P3 e Rec.2020. As conversões batem com o **OpenColorIO** com erro de no máximo 0,1%, conferido a cada mudança no CI.
- **Mais formatos.** Exporta `.cube`, `.3dl` e **ASC CDL** (`.cc`); abre LUTs `.cube` e `.3dl` e CDLs.
- **Projeto Lumière.** Usa como referência os quadros salvos na Previs, na Continuidade e no Analisador, e salva o visual (com a CDL) no projeto.
- **Regressão visual.** O CI compara a imagem gradada dos dois exemplos com uma referência gravada.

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

O cálculo está em [`pacote/src`](pacote/src), sem bibliotecas:

1. **Espaço Lab.** As cores das duas imagens são convertidas de sRGB para Lab, que separa luminância (L) de cor (a, b).
2. **Contraste.** A luminância é transferida por correspondência de histograma: um pixel no percentil 30 do material vai para o valor do percentil 30 da referência.
3. **Cor por faixa.** Para sombras, meios-tons e altas luzes (com pesos gaussianos), o app mede a cor média de cada imagem e desloca a cor do material para a da referência. É isso que reproduz um visual como o *teal and orange*: sombras azul-esverdeadas e luzes quentes.
4. **LUT.** A função de cor é avaliada em cada ponto de uma grade N×N×N e gravada no formato .cube (vermelho variando mais rápido), com a intensidade misturando o resultado com a identidade.

## Rodar localmente

```bash
npm ci
npm run build && python3 -m http.server 8000 -d site   # abre em http://localhost:8000
npm test                                                # testes, tipos e teste de ponta a ponta no Chrome
```

## Biblioteca no npm

O motor de cor está em [`pacote/`](pacote) como **cor-cinema** 2.0: curvas log de câmera, ACES, LUTs `.cube` e `.3dl`, ASC CDL, ΔE2000, cortes e paletas, validado contra o OpenColorIO. As quatro ferramentas do Projeto Lumière usam a mesma biblioteca.

## Licença

MIT
