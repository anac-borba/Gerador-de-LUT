import { cdlToFunction, type Analise, type Comparacao, type Look, type Plano, type Projeto, type Referencia } from 'cor-cinema';
import { esc, imagem, t, idiomaAtual, type Dicionario } from '../lumiere-ui/ui';

export const TEXTOS: Dicionario = {
  chamada: { pt: 'O filme inteiro num projeto só', en: 'The whole film in one project' },
  chamadaTexto: { pt: 'Planeje os planos, confira os takes, estude a fotografia e feche a cor. Cada etapa fica guardada no plano a que pertence.', en: 'Plan the shots, check the takes, study the cinematography and finish the color. Each step stays with the shot it belongs to.' },
  verExemplo: { pt: 'Abrir projeto de exemplo', en: 'Open the sample project' },
  comecarPrevis: { pt: 'Começar pela Previs', en: 'Start in Previs' },
  abrirArquivo: { pt: 'Abrir arquivo .lumiere', en: 'Open .lumiere file' },
  dossie: { pt: 'Dossiê em PDF', en: 'PDF dossier' },
  baixarProjeto: { pt: 'Baixar .lumiere', en: 'Download .lumiere' },
  todosProjetos: { pt: 'Todos os projetos', en: 'All projects' },
  novoProjeto: { pt: 'Novo projeto', en: 'New project' },
  ondeFica: { pt: 'Os projetos ficam guardados neste navegador, sem conta e sem servidor. Baixe o .lumiere para ter uma cópia ou levar para outro computador.', en: 'Projects are kept in this browser, with no account and no server. Download the .lumiere file to keep a copy or move to another computer.' },
  sobre: { pt: 'Sobre o Projeto Lumière', en: 'About Projeto Lumière' },
  colPlano: { pt: 'Plano', en: 'Shot' }, colCont: { pt: 'Continuidade', en: 'Continuity' }, colAnalise: { pt: 'Fotografia', en: 'Cinematography' }, colCor: { pt: 'Cor', en: 'Color' },
  fazerCont: { pt: 'Comparar takes', en: 'Compare takes' }, fazerAnalise: { pt: 'Analisar quadro', en: 'Analyze frame' }, fazerCor: { pt: 'Criar visual', en: 'Create look' },
  semPlanos: { pt: 'Este projeto ainda não tem planos. Salve um enquadramento na Previs e ele aparece aqui.', en: 'This project has no shots yet. Save a framing in Previs and it shows up here.' },
  abrirPrevis: { pt: 'Abrir a Previs', en: 'Open Previs' },
  resumo: { pt: '{p}, {c} com continuidade conferida, {a} com fotografia analisada e {l} com cor', en: '{p}, {c} with continuity checked, {a} with cinematography analyzed and {l} with color' },
  colPlanos: { pt: 'Planos', en: 'Shots' }, atualizadoEm: { pt: 'Atualizado em', en: 'Updated' },
  planosN: { pt: '{n} planos', en: '{n} shots' }, plano1: { pt: '1 plano', en: '1 shot' },
  filmesN: { pt: '{n} filmes no Caderno', en: '{n} films in the Notebook' }, filme1: { pt: '1 filme no Caderno', en: '1 film in the Notebook' },
  difN: { pt: '{n} diferenças', en: '{n} differences' }, dif1: { pt: '1 diferença', en: '1 difference' }, dif0: { pt: 'Nenhuma diferença', en: 'No differences' },
  'tipo-apareceu': { pt: 'algo apareceu', en: 'something appeared' }, 'tipo-sumiu': { pt: 'algo sumiu', en: 'something disappeared' }, 'tipo-cor': { pt: 'cor diferente', en: 'different color' }, 'tipo-mais-claro': { pt: 'mais claro', en: 'lighter' }, 'tipo-mais-escuro': { pt: 'mais escuro', en: 'darker' },
  'plano-detalhe': { pt: 'Plano detalhe', en: 'Extreme close-up' }, 'plano-close': { pt: 'Close', en: 'Close-up' }, 'plano-primeiro': { pt: 'Primeiro plano', en: 'Medium close-up' }, 'plano-medio': { pt: 'Plano médio', en: 'Medium shot' }, 'plano-americano': { pt: 'Plano americano', en: 'Cowboy shot' }, 'plano-inteiro': { pt: 'Plano inteiro', en: 'Full shot' }, 'plano-geral': { pt: 'Plano geral', en: 'Wide shot' },
  'funcao-principal': { pt: 'Principal', en: 'Key' }, 'funcao-preenchimento': { pt: 'Preenchimento', en: 'Fill' }, 'funcao-contraluz': { pt: 'Contraluz', en: 'Backlight' }, 'funcao-janela': { pt: 'Janela', en: 'Window' }, 'funcao-pratico': { pt: 'Abajur', en: 'Practical' },
  'luz-Sem lado dominante': { pt: 'Luz sem lado dominante', en: 'Light with no dominant side' }, 'luz-Frontal ou uniforme': { pt: 'Luz frontal ou uniforme', en: 'Frontal or even light' }, 'luz-Da esquerda': { pt: 'Luz da esquerda', en: 'Light from the left' }, 'luz-Da direita': { pt: 'Luz da direita', en: 'Light from the right' }, 'luz-De cima': { pt: 'Luz de cima', en: 'Light from above' }, 'luz-De baixo': { pt: 'Luz de baixo', en: 'Light from below' },
  'luz-De cima, à esquerda': { pt: 'Luz de cima, à esquerda', en: 'Light from above left' }, 'luz-De cima, à direita': { pt: 'Luz de cima, à direita', en: 'Light from above right' }, 'luz-De baixo, à esquerda': { pt: 'Luz de baixo, à esquerda', en: 'Light from below left' }, 'luz-De baixo, à direita': { pt: 'Luz de baixo, à direita', en: 'Light from below right' },
  zonas: { pt: 'Exposição nas zonas de Ansel Adams, do preto ao branco', en: 'Exposure in Ansel Adams zones, from black to white' },
  nomePlano: { pt: 'Nome do plano', en: 'Shot name' }, notas: { pt: 'Notas do plano', en: 'Shot notes' }, notasDica: { pt: 'Notas para a equipe', en: 'Notes for the crew' },
  andamento: { pt: 'Andamento', en: 'Progress' }, 'etapa-planejado': { pt: 'Planejado', en: 'Planned' }, 'etapa-gravado': { pt: 'Gravado', en: 'Shot' }, 'etapa-finalizado': { pt: 'Finalizado', en: 'Finished' },
  etapaDoPlano: { pt: 'Etapa do plano', en: 'Shot stage' }, irAoPlano: { pt: 'Ir ao plano', en: 'Go to shot' },
  aprovar: { pt: 'Aprovar', en: 'Approve' }, refazer: { pt: 'Refazer', en: 'Redo' }, 'parecer-sim': { pt: 'Aprovado', en: 'Approved' }, 'parecer-refazer': { pt: 'Refazer', en: 'Redo' },
  resumoAndamento: { pt: 'Gravados: {g} de {n}. Finalizados: {f}. Aprovados: {a}.', en: 'Shot: {g} of {n}. Finished: {f}. Approved: {a}.' },
  usarTake: { pt: 'Usar o take {n}', en: 'Use take {n}' }, takeEscolhido: { pt: 'Take {n} escolhido', en: 'Take {n} selected' },
  respostaDe: { pt: '{q} respondeu a revisão. Aprovados: {a}. Para refazer: {r}.', en: '{q} answered the review. Approved: {a}. To redo: {r}.' }, alguem: { pt: 'Alguém', en: 'Someone' },
  aplicarResposta: { pt: 'Aplicar no projeto', en: 'Apply to project' }, agoraNao: { pt: 'Agora não', en: 'Not now' }, respostaAplicada: { pt: 'Resposta aplicada.', en: 'Response applied.' },
  respostaOutro: { pt: 'Esta resposta é do projeto "{t}". Abra esse projeto e depois o link de novo.', en: 'This response is for the project “{t}”. Open that project, then the link again.' },
  subir: { pt: 'Mover para cima', en: 'Move up' }, descer: { pt: 'Mover para baixo', en: 'Move down' }, tirarPlano: { pt: 'Tirar do projeto', en: 'Remove from project' },
  planoTirado: { pt: 'Plano tirado. O material dele ficou em Sem plano.', en: 'Shot removed. Its material is now under No shot.' },
  previa: { pt: 'Quadro da Previs com este visual', en: 'Previs frame with this look' },
  semPlano: { pt: 'Sem plano', en: 'No shot' }, semPlanoDica: { pt: 'Material salvo nas ferramentas que ainda não pertence a um plano.', en: 'Material saved in the tools that does not belong to a shot yet.' },
  ligar: { pt: 'Ligar a um plano', en: 'Attach to a shot' },
  abrir: { pt: 'Abrir', en: 'Open' }, duplicar: { pt: 'Duplicar', en: 'Duplicate' }, excluir: { pt: 'Excluir', en: 'Delete' }, abertoAgora: { pt: 'Aberto agora', en: 'Open now' },
  confirmarExcluir: { pt: 'Excluir "{t}" deste navegador? Não dá para desfazer.', en: 'Delete "{t}" from this browser? This cannot be undone.' },
  excluido: { pt: 'Projeto excluído.', en: 'Project deleted.' }, copia: { pt: '{t} (cópia)', en: '{t} (copy)' },
  estanteVazia: { pt: 'Nenhum projeto guardado ainda.', en: 'No projects saved yet.' },
  exemploFalhou: { pt: 'Não deu para abrir o exemplo. Confira a conexão e tente de novo.', en: 'The sample could not be opened. Check your connection and try again.' },
  semTitulo: { pt: 'Projeto sem título', en: 'Untitled project' },
  atualizado: { pt: 'Atualizado em {d}', en: 'Updated {d}' },
  linkRevisao: { pt: 'Copiar link de revisão', en: 'Copy review link' },
  linkCopiado: { pt: 'Link copiado. Quem abrir vê os planos e pode responder, mas não muda o projeto.', en: 'Link copied. Anyone who opens it can see the shots and respond, but not change the project.' },
  linkGrande: { pt: 'Este projeto tem planos demais para caber em um link. Mande o arquivo .lumiere.', en: 'This project has too many shots to fit in a link. Send the .lumiere file instead.' },
  linkManual: { pt: 'Copie o link:', en: 'Copy the link:' },
  dossieSub: { pt: 'Dossiê de produção', en: 'Production dossier' },
  camera: { pt: 'Câmera', en: 'Camera' }, lente: { pt: 'Lente', en: 'Lens' }, posicao: { pt: 'Posição', en: 'Position' }, movimento: { pt: 'Movimento', en: 'Movement' }, luzes: { pt: 'Luzes', en: 'Lights' }, paleta: { pt: 'Paleta', en: 'Palette' }, take: { pt: 'Take {n}', en: 'Take {n}' },
  valorPosicao: { pt: 'altura {a} m, pan {p}°, tilt {t}°', en: 'height {a} m, pan {p}°, tilt {t}°' }, valorMov: { pt: '{s} s', en: '{s} s' }, saturacao: { pt: 'saturação', en: 'saturation' },
};

export const corValida = (s: string) => /^#[0-9a-f]{3,8}$/i.test(s);
export const num = (v: unknown, casas = 0) => Number(v ?? 0).toLocaleString(idiomaAtual() === 'pt' ? 'pt-BR' : 'en-US', { maximumFractionDigits: casas, minimumFractionDigits: 0 });
export const data = (s: string) => { const d = new Date(s); return Number.isNaN(+d) ? '' : d.toLocaleDateString(idiomaAtual() === 'pt' ? 'pt-BR' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' }); };
export const rotulo = (chave: string, bruto = '') => { const x = t(chave); return x === chave ? bruto : x; };
export const nomeDe = (p: Projeto) => (['Projeto sem título', 'Untitled project'].includes(p.titulo) ? t('semTitulo') : p.titulo);
export const contar = (n: number, um: string, varios: string) => (n === 1 ? t(um) : t(varios, { n }));

export interface Conjunto { comparacao?: Comparacao; analise?: Analise; look?: Look }
export const doPlano = (p: Projeto, id: string): Conjunto => ({
  comparacao: p.comparacoes.filter((x) => x.plano === id).pop(),
  analise: p.analises.filter((x) => x.plano === id).pop(),
  look: p.looks.filter((x) => x.plano === id).pop(),
});
export const referencia = (p: Projeto, id?: string): Referencia | undefined => p.referencias.find((x) => x.id === id);
export const quadroDaAnalise = (p: Projeto, a: Analise) => p.referencias.filter((r) => r.origem === 'analisador' && r.nome === a.nome && r.plano === a.plano).pop();

export function resumoDiferencas(c: Comparacao): string {
  const n = c.diferencas.length;
  if (!n) return t('dif0');
  const tipos = [...new Set(c.diferencas.map((d) => rotulo(`tipo-${d.tipo}`, d.tipo)))].join(', ');
  return `${contar(n, 'dif1', 'difN')}: ${tipos}`;
}

export function fichaTecnica(pl: Plano): string {
  return [pl.focal ? `${num(pl.focal)} mm` : '', pl.lente, pl.camera, pl.proporcao ? `${num(pl.proporcao, 2)}:1` : ''].filter(Boolean).join(', ');
}
export const tituloDoPlano = (pl: Plano) => [pl.tipo ? rotulo(`plano-${pl.tipo}`) : '', pl.sujeito].filter(Boolean).join(', ');
export const paleta = (a: Analise) => `<div class="paleta">${(a.paleta ?? []).filter(corValida).map((c) => `<i style="background:${c}"></i>`).join('')}</div>`;
export const zonas = (a: Analise) => {
  const z = (a.exposicao?.zonas ?? []).map(Number), maior = Math.max(...z);
  return maior > 0 ? `<div class="zonas" role="img" aria-label="${esc(t('zonas'))}" title="${esc(t('zonas'))}">${z.map((v) => `<i style="height:${Math.max(2, (v / maior) * 100).toFixed(1)}%"></i>`).join('')}</div>` : '';
};
export const luz = (a: Analise) => (a.luz ? rotulo(`luz-${a.luz}`, a.luz) : '');

export const fatia = (v: number, total: number) => `${((Number(v) / Number(total)) * 100).toFixed(2)}%`;

export function takes(p: Projeto, c: Comparacao, marcar = false): string {
  return `<div class="takes">${[c.takeA, c.takeB].map((id, i) => {
    const src = imagem(referencia(p, id)?.imagem);
    const marcas = marcar && i && c.tamanho ? c.diferencas.map((d) => `<s style="left:${fatia(d.x, c.tamanho![0])};top:${fatia(d.y, c.tamanho![1])};width:${fatia(d.largura, c.tamanho![0])};height:${fatia(d.altura, c.tamanho![1])}"></s>`).join('') : '';
    return src ? `<span><img src="${src}" alt="${esc(t('take', { n: i + 1 }))}">${marcas}</span>` : '';
  }).join('')}</div>`;
}

export async function comVisual(quadro: string, look: Look): Promise<string> {
  if (!look.cdl) return '';
  const im = new Image();
  im.src = quadro;
  await im.decode();
  const cv = document.createElement('canvas');
  cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const g = cv.getContext('2d')!;
  g.drawImage(im, 0, 0);
  const px = g.getImageData(0, 0, cv.width, cv.height), d = px.data, fn = cdlToFunction(look.cdl), forca = look.intensidade ?? 1;
  for (let i = 0; i < d.length; i += 4) {
    const cor = fn(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
    for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * (1 - forca) + cor[k] * 255 * forca;
  }
  g.putImageData(px, 0, 0);
  return cv.toDataURL('image/jpeg', 0.85);
}

export const previas = new Map<string, Promise<string>>();
export function previaDe(pl: Plano, look: Look): Promise<string> {
  const chave = `${pl.quadro?.length}|${pl.id}|${look.id}|${idUnico(look)}`;
  if (!previas.has(chave)) previas.set(chave, comVisual(imagem(pl.quadro), look).catch(() => ''));
  return previas.get(chave)!;
}
export const idUnico = (l: Look) => JSON.stringify([l.cdl, l.intensidade]);

export function preencherPrevias(raiz: HTMLElement, p: Projeto): Promise<unknown> {
  return Promise.all([...raiz.querySelectorAll<HTMLImageElement>('img[data-previa]')].map(async (im) => {
    const pl = p.planos.find((x) => x.id === im.dataset.previa), look = p.looks.find((x) => x.id === im.dataset.look);
    const src = pl && look ? await previaDe(pl, look) : '';
    if (src) { im.src = src; im.hidden = false; await im.decode().catch(() => undefined); } else im.remove();
  }));
}
export const visual = (p: Projeto, pl: Plano | null, look: Look) => {
  const ref = imagem(referencia(p, look.referencia)?.imagem);
  return pl && look.cdl && imagem(pl.quadro) ? `<img data-previa="${esc(pl.id)}" data-look="${esc(look.id)}" alt="${esc(t('previa'))}" hidden>` : ref ? `<img src="${ref}" alt="">` : '';
};
