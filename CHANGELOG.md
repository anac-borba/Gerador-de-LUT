# Mudanças

Todas as versões do projeto, da mais nova para a mais antiga.

## Site, 2027-01-01

Mudanças só nas ferramentas do site. A biblioteca Cor Cinema continua na 2.8.1.

- **Medidores.** Forma de onda, parada RGB e vetorscópio da imagem já com a cor, com a linha do tom de pele.
- **Curva e rodas de cor**, com o dedo, o mouse ou o teclado. Entram no `.cube`, na CDL e no DCTL.
- **Proteger pele.** Devolve o tom original à pele, clara ou escura, e mantém o visual no resto.
- **Daltonismo.** Mostra a imagem como quem não distingue verde, vermelho ou azul e aponta as cores que passam a se confundir.
- **Comparar LUTs.** Vários `.cube` e todas as películas na mesma imagem, lado a lado.
- **Igualar planos.** Leva a luz e a cor de cada plano até as de um plano guia e exporta uma LUT por plano.
- **Script para o DaVinci Resolve** (`resolve/Lumiere.lua`): põe a LUT ou a CDL em cada clipe e cria os marcadores a partir do projeto. Testado com uma linha do tempo simulada, ainda não dentro do programa.
- **Composição: máscara que acompanha a câmera**, para mudar a cor, desfocar ou apagar um objeto pequeno preso à cena.
- **Composição: câmera tremida.** Mede o movimento de cada quadro, tira o tremor e mantém a panorâmica. A ampliação para esconder as bordas nunca passa de 15%. Em dois vídeos gravados com câmera na mão, o tremor caiu pela metade ou mais.
- No computador, o painel de ajustes rola sozinho, e a imagem fica sempre à vista.
- **Central: andamento do filme.** Uma linha com todos os planos mostra o que está planejado, gravado, finalizado e aprovado. Dá para aprovar, pedir para refazer e escolher o take.
- **Resposta na revisão.** Quem recebe o link de revisão aprova, pede para refazer ou comenta, e manda a resposta em outro link. Nada muda no projeto até você aceitar. Continua sem servidor.
- Um passeio curto pela ferramenta na primeira visita, e de novo no botão "?".
- **Cor do filme inteiro.** Os planos do projeto aparecem lado a lado com o visual aplicado, e a ferramenta mostra qual destoa dos outros e por quê: mais claro, mais escuro, mais quente ou mais frio. Dá para adicionar quadros do computador.
- **Composição: imagem numa tela.** Marque os quatro cantos de uma TV, placa ou janela, e a imagem entra em perspectiva e acompanha a câmera. Se um canto some atrás de alguém, a posição dele sai dos outros três.
- O rastreamento de um ponto não soma mais o arredondamento de cada quadro.
- Correção: o site guardado para uso sem internet agora se renova com qualquer arquivo que mude, não só com o código.
- A Composição grava em MP4 quando o navegador não grava WebM, e avisa quando não grava nenhum dos dois.
- Correção: na Composição, um vídeo que o navegador não abre deixava a página esperando para sempre. Agora ela avisa.
- O projeto de exemplo aparece em inglês para quem usa o site em inglês.

## 2.8.1 — 2027-01-01

- Quem recebe o link da ferramenta no LinkedIn ou no WhatsApp vê uma imagem dela.
- Correção: a LUT de uma referência podia manchar um céu liso, porque a curva de luz chegava a esticar um tom mais de dez vezes. Agora a inclinação tem limite, que acompanha a diferença de contraste entre as duas imagens.

## 2.8.0 — 2026-12-30

- **Link de revisão.** A central copia um link com os planos do projeto, para outra pessoa ver no computador ou no celular sem poder mudar nada. O projeto vai dentro do próprio endereço, com imagens menores, e não passa por servidor.
- `readExr` lê EXR com compressão DWAA e DWAB, conferido contra a biblioteca OpenEXR em arquivos com cor, alfa, profundidade e camadas.
- `FileTransform` das configurações do OpenColorIO aceita `.spi1d` e `.spi3d`, além de `.cube`.
- Inversa exata de LUT 3D: um espaço definido por uma LUT 3D agora serve também de saída. Conferida contra o OpenColorIO.
- Curva Canon Log 2, com os dois `BuiltinTransform` dela, e ARRI LogC3 nos EI de 160 a 1600, também em Python e no DCTL do DaVinci Resolve.

## 2.7.1 — 2026-12-26

- Correção: copiar a cor de uma referência muito colorida para um material quase cinza de 8 bits criava faixas de cor. `createTransfer` agora limita o ganho nesse caso, e o resultado não muda em material colorido.
- Exportar e salvar no projeto ficam em uma barra embaixo da imagem, com botões da mesma altura e textos em uma linha só. Os exemplos viraram um seletor.
- O exemplo em LogC4 agora usa o laboratório de *Metrópolis*, recriado na Previs.

## 2.7.0 — 2026-12-26

- Cor pela referência: `createTransfer` trata os dois eixos de cor juntos, com a transformação linear de Monge-Kantorovitch (Pitié e Kokaram, 2007), em vez de um eixo por vez. Em 90 pares de imagens coloridas, o erro na relação entre as cores caiu 41%, e o resultado ficou mais perto da referência em 84 deles. `ImageStats` ganhou `covariancia`, e estatísticas antigas continuam funcionando.
- Projeto de exemplo da central com quadros de *Metrópolis* (1927).
- Exemplo de filme: o tingimento azul das cenas noturnas de um plano de *A Carruagem Fantasma* (1921) aplicado em outro plano, em preto e branco.
- Novo visual, inspirado no visor de uma câmera de cinema: a imagem ocupa a tela, e os dados técnicos ficam no topo. A fonte agora é a Archivo, servida pelo próprio site. Vale também para a central e a Composição.
- Imagens, vídeo de composição e projeto de exemplo refeitos com os atores novos da Previs.
- Ataque com entradas aleatórias (fuzzing) nos leitores de `.cube`, `.3dl`, CDL, `.lumiere`, OTIO, OpenColorIO e OpenEXR, a cada mudança e com 150 mil entradas por formato toda semana. Uma falha imprime a semente que repete a entrada.

## 2.6.0 — 2026-12-25

- Central de projetos (`projetos.html`): todos os projetos salvos, um quadro que mostra cada plano com a continuidade, a fotografia e a cor dele, a prévia do visual aplicada ao quadro da Previs, notas para a equipe e um projeto de exemplo.
- Dossiê de produção em PDF, com uma página por plano: dados técnicos, luzes, diferenças entre takes, paleta e valores da CDL.
- Vários projetos: cada projeto fica guardado no navegador, e a [central](https://anac-borba.github.io/Gerador-de-LUT/projetos.html) abre, duplica e exclui qualquer um deles. “Novo projeto” não apaga mais o anterior.
- Correção: com o armazenamento do navegador cheio, o projeto deixava de ser salvo sem aviso. Agora ele passa para o IndexedDB, que tem muito mais espaço, e, se nem isso funcionar, a ferramenta avisa.
- `Comparacao` aceita `tamanho`, opcional, com a largura e a altura do take.
- **Segurança:** nomes e imagens de um arquivo `.lumiere` iam para a página sem tratamento, e um projeto preparado por outra pessoa podia rodar código nela. Agora todo texto do projeto é tratado, só imagens embutidas são aceitas e a página recusa scripts de fora. Um teste abre um projeto hostil a cada mudança.
- Correção: um EXR cortado (download interrompido, por exemplo) congelava a página para sempre. Agora dá um erro claro, e bytes trocados ao acaso também.
- Correção: LUTs `.3dl` de 65 pontos não abriam.
- Correção: em 23,976 e 29,97 quadros por segundo, o código de tempo da EDL saía com frações, ou dava erro em Python. Agora conta quadros inteiros, sem pular (non-drop).
- EXR só com luminância ou com camadas (`beauty.R`) também abre no Gerador de LUT.
- Um projeto salvo que não pode ser lido é guardado numa cópia em vez de apagado.
- Arquivos `.lumiere`, `.otio`, `.cube` e `.cdl` malformados dão uma mensagem em português em vez de um erro do JavaScript.

- Acessibilidade: a página passa no axe (WCAG 2.1 AA) no celular e no computador, no claro e no escuro, e o CI barra qualquer problema novo.
- O botão de idioma, o aviso do visor e os controles da Composição têm nome e contraste legíveis.

## 2.5.0 — 2026-12-24

- Canon Log 3 com Cinema Gamut, Apple Log e Apple Log 2 como espaços de câmera, em TypeScript e em Python, e como `BuiltinTransform` nas configurações do OpenColorIO. A cobertura da configuração de estúdio do ACES sobe de 93% para 98%.
- Exportação para o DaVinci Resolve Studio em DCTL: a conversão de câmera vira código em ponto flutuante, sem a perda de uma LUT, e o visual vai embutido no mesmo arquivo. Um teste compila o DCTL como C e confere com a Cor Cinema.
- Correção: num `.cube` avulso, `DOMAIN_MIN` e `DOMAIN_MAX` eram aplicados à saída e a cor saía errada. Agora descrevem a entrada, como no OpenColorIO, e `LUT_3D_INPUT_RANGE` também é lido. Em Python, `ler_cube` ignorava o domínio; agora ele vem com `com_dominio=True`, e sem isso o arquivo gera erro.
- Transformações de saída do ACES 2.0 (SDR, HDR e cinema, 24 vistas), portadas do OpenColorIO e conferidas contra ele com diferença máxima de 0,001%. No Gerador de LUT, um seletor escolhe a vista usada entre cena e tela.
- O comando `lumiere` lê imagens OpenEXR com canal alfa.
- Cor Cinema lê telas HDR das configurações do OpenColorIO (PQ em Rec.2100 e P3-D65, HLG de 1000 nits, Display P3 HDR) e o ADX10/ADX16 dos scanners de película. A cobertura da configuração de estúdio do ACES sobe de 82,5% para 93%, com a mesma diferença máxima de 0,16%.
- Abre imagens OpenEXR com compressão PIZ, com valores idênticos aos da biblioteca oficial.
- Configurações do OpenColorIO com LUTs `.cube` (`FileTransform`): escolha a pasta da configuração e as LUTs 1D, 3D e do Resolve são aplicadas, com diferença menor que 0,00001 para o OpenColorIO. LUTs 3D valem só no sentido em que foram escritas.
- Quando a conversão escolhida não é possível, o Gerador de LUT mostra o motivo e desliga a exportação, em vez de manter a LUT anterior.
- Correção: trocar o idioma com um espaço de cor do `.ocio` escolhido mudava a seleção para outra câmera.
- A exportação em DCTL e a leitura de configurações do OpenColorIO, com as telas HDR, o ADX, o ACES 2.0 e as LUTs `.cube`, existem só na versão em TypeScript.
- As ações do GitHub usadas nos testes e na publicação ficam fixadas pelo código exato da versão.

## 2.4.0 — 2026-12-23

- Formatos de estúdio: abre configurações do OpenColorIO (.ocio) e imagens OpenEXR (.exr), e exporta CDL em .ccc.
- Cor Cinema 2.4.0: leitura de .ocio, leitor de OpenEXR e exportação para OpenTimelineIO e EDL, conferidos com as bibliotecas oficiais.
- Cor Cinema também em Python (`pip install cor-cinema`), com o comando `lumiere`; publicada no npm e no PyPI com selo de origem.
- Site de documentação com guias e a referência da API em TypeScript e Python.
- Testes em Linux, macOS e Windows e no Chromium, Firefox e WebKit.
- Visual novo em preto, branco e cinza, igual nas quatro ferramentas, no caderno e na página do projeto.
- Barra do topo mais compacta no celular.
- O campo do nome mostra "Dar nome ao projeto" enquanto o projeto não tem nome.

## 2.3.0 — 2026-12-23

- Composição: rastreamento de ponto e fundo verde.
- Emulação de película em cor, falsa cor e zonas.
- cor-cinema 2.3.0.

## 2.2.0 — 2026-12-23

- Laboratório de preto e branco com filtros de lente, curva de contraste, brilho nas altas luzes e grão.
- cor-cinema 2.2.0.

## 2.1.0 — 2026-12-23

- Altas luzes suaves na conversão de log de câmera: em vez de cortar o que passa do branco, comprime a partir de 80%. A opção técnica (cortar) continua disponível.
- Aviso quando o visual é complexo demais para uma CDL, indicando o .cube ou o .3dl.

## 2.0.0 — 2026-12-23

- Entrada em log de câmera (ARRI LogC3 e LogC4, Sony S-Log3, Panasonic V-Log, RED Log3G10) e ACES, com saída para Rec.709, sRGB, Display P3 e Rec.2020, validada contra o OpenColorIO.
- Exporta .cube, .3dl e CDL (.cc); abre LUTs .cube e .3dl e CDLs.
- Prévia com LUT em ponto flutuante e interpolação tetraédrica no modo sem GPU.
- Faz parte do Projeto Lumière: usa referências salvas pelas outras ferramentas e salva o visual no arquivo .lumiere.
- Interface em português e inglês, modo claro e escuro, funciona offline.
- Código em TypeScript; teste de ponta a ponta no navegador.

## 1.0.0 — 22/12/2026

Primeira versão estável.

- Transfere o visual de uma imagem de referência no espaço Lab.
- Exporta e importa arquivos `.cube` para DaVinci Resolve e Premiere.
- Prévia em tempo real com textura 3D no WebGL2.
