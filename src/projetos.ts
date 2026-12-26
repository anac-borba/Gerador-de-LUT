import { cdlToFunction, createProject, parseProject, removeFromProject, serializeProject, type Analise, type Comparacao, type Look, type Plano, type Projeto, type Referencia } from 'cor-cinema';
import { esc, imagem, iniciar, t, idiomaAtual, avisar, baixar, obterProjeto, atualizarProjeto, aoMudarProjeto, trocarProjeto, type Dicionario } from '../lumiere-ui/ui';
import { arquivar, comUid, listarBiblioteca, prepararImportado, temConteudo, tirarDaBiblioteca, uidDe } from '../lumiere-ui/biblioteca';
import { lerProjeto } from '../lumiere-ui/sanear';

const TEXTOS: Dicionario = {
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
  'luz-Frontal ou uniforme': { pt: 'Luz frontal ou uniforme', en: 'Frontal or even light' }, 'luz-Da esquerda': { pt: 'Luz da esquerda', en: 'Light from the left' }, 'luz-Da direita': { pt: 'Luz da direita', en: 'Light from the right' }, 'luz-De cima': { pt: 'Luz de cima', en: 'Light from above' }, 'luz-De baixo': { pt: 'Luz de baixo', en: 'Light from below' },
  'luz-De cima, à esquerda': { pt: 'Luz de cima, à esquerda', en: 'Light from above left' }, 'luz-De cima, à direita': { pt: 'Luz de cima, à direita', en: 'Light from above right' }, 'luz-De baixo, à esquerda': { pt: 'Luz de baixo, à esquerda', en: 'Light from below left' }, 'luz-De baixo, à direita': { pt: 'Luz de baixo, à direita', en: 'Light from below right' },
  zonas: { pt: 'Exposição nas zonas de Ansel Adams, do preto ao branco', en: 'Exposure in Ansel Adams zones, from black to white' },
  nomePlano: { pt: 'Nome do plano', en: 'Shot name' }, notas: { pt: 'Notas do plano', en: 'Shot notes' }, notasDica: { pt: 'Notas para a equipe', en: 'Notes for the crew' },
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
  dossieSub: { pt: 'Dossiê de produção', en: 'Production dossier' },
  camera: { pt: 'Câmera', en: 'Camera' }, lente: { pt: 'Lente', en: 'Lens' }, posicao: { pt: 'Posição', en: 'Position' }, movimento: { pt: 'Movimento', en: 'Movement' }, luzes: { pt: 'Luzes', en: 'Lights' }, paleta: { pt: 'Paleta', en: 'Palette' }, take: { pt: 'Take {n}', en: 'Take {n}' },
  valorPosicao: { pt: 'altura {a} m, pan {p}°, tilt {t}°', en: 'height {a} m, pan {p}°, tilt {t}°' }, valorMov: { pt: '{s} s', en: '{s} s' }, saturacao: { pt: 'saturação', en: 'saturation' },
};

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const corValida = (s: string) => /^#[0-9a-f]{3,8}$/i.test(s);
const num = (v: unknown, casas = 0) => Number(v ?? 0).toLocaleString(idiomaAtual() === 'pt' ? 'pt-BR' : 'en-US', { maximumFractionDigits: casas, minimumFractionDigits: 0 });
const data = (s: string) => { const d = new Date(s); return Number.isNaN(+d) ? '' : d.toLocaleDateString(idiomaAtual() === 'pt' ? 'pt-BR' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' }); };
const rotulo = (chave: string, bruto = '') => { const x = t(chave); return x === chave ? bruto : x; };
const nomeDe = (p: Projeto) => (['Projeto sem título', 'Untitled project'].includes(p.titulo) ? t('semTitulo') : p.titulo);
const arquivoDe = (p: Projeto) => `${p.titulo.normalize('NFD').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'projeto'}.lumiere`;
const contar = (n: number, um: string, varios: string) => (n === 1 ? t(um) : t(varios, { n }));

interface Conjunto { comparacao?: Comparacao; analise?: Analise; look?: Look }
const doPlano = (p: Projeto, id: string): Conjunto => ({
  comparacao: p.comparacoes.filter((x) => x.plano === id).pop(),
  analise: p.analises.filter((x) => x.plano === id).pop(),
  look: p.looks.filter((x) => x.plano === id).pop(),
});
const referencia = (p: Projeto, id?: string): Referencia | undefined => p.referencias.find((x) => x.id === id);
const quadroDaAnalise = (p: Projeto, a: Analise) => p.referencias.filter((r) => r.origem === 'analisador' && r.nome === a.nome && r.plano === a.plano).pop();

function resumoDiferencas(c: Comparacao): string {
  const n = c.diferencas.length;
  if (!n) return t('dif0');
  const tipos = [...new Set(c.diferencas.map((d) => rotulo(`tipo-${d.tipo}`, d.tipo)))].join(', ');
  return `${contar(n, 'dif1', 'difN')}: ${tipos}`;
}

function fichaTecnica(pl: Plano): string {
  return [pl.focal ? `${num(pl.focal)} mm` : '', pl.lente, pl.camera, pl.proporcao ? `${num(pl.proporcao, 2)}:1` : ''].filter(Boolean).join(', ');
}
const tituloDoPlano = (pl: Plano) => [pl.tipo ? rotulo(`plano-${pl.tipo}`) : '', pl.sujeito].filter(Boolean).join(', ');
const paleta = (a: Analise) => `<div class="paleta">${(a.paleta ?? []).filter(corValida).map((c) => `<i style="background:${c}"></i>`).join('')}</div>`;
const zonas = (a: Analise) => {
  const z = (a.exposicao?.zonas ?? []).map(Number), maior = Math.max(...z);
  return maior > 0 ? `<div class="zonas" role="img" aria-label="${esc(t('zonas'))}" title="${esc(t('zonas'))}">${z.map((v) => `<i style="height:${Math.max(2, (v / maior) * 100).toFixed(1)}%"></i>`).join('')}</div>` : '';
};
const luz = (a: Analise) => (a.luz ? rotulo(`luz-${a.luz}`, a.luz) : '');

const fatia = (v: number, total: number) => `${((Number(v) / Number(total)) * 100).toFixed(2)}%`;

function takes(p: Projeto, c: Comparacao, marcar = false): string {
  return `<div class="takes">${[c.takeA, c.takeB].map((id, i) => {
    const src = imagem(referencia(p, id)?.imagem);
    const marcas = marcar && i && c.tamanho ? c.diferencas.map((d) => `<s style="left:${fatia(d.x, c.tamanho![0])};top:${fatia(d.y, c.tamanho![1])};width:${fatia(d.largura, c.tamanho![0])};height:${fatia(d.altura, c.tamanho![1])}"></s>`).join('') : '';
    return src ? `<span><img src="${src}" alt="${esc(t('take', { n: i + 1 }))}">${marcas}</span>` : '';
  }).join('')}</div>`;
}

async function comVisual(quadro: string, look: Look): Promise<string> {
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

const previas = new Map<string, Promise<string>>();
function previaDe(pl: Plano, look: Look): Promise<string> {
  const chave = `${pl.quadro?.length}|${pl.id}|${look.id}|${idUnico(look)}`;
  if (!previas.has(chave)) previas.set(chave, comVisual(imagem(pl.quadro), look).catch(() => ''));
  return previas.get(chave)!;
}
const idUnico = (l: Look) => JSON.stringify([l.cdl, l.intensidade]);

function preencherPrevias(raiz: HTMLElement, p: Projeto): Promise<unknown> {
  return Promise.all([...raiz.querySelectorAll<HTMLImageElement>('img[data-previa]')].map(async (im) => {
    const pl = p.planos.find((x) => x.id === im.dataset.previa), look = p.looks.find((x) => x.id === im.dataset.look);
    const src = pl && look ? await previaDe(pl, look) : '';
    if (src) { im.src = src; im.hidden = false; await im.decode().catch(() => undefined); } else im.remove();
  }));
}
const visual = (p: Projeto, pl: Plano | null, look: Look) => {
  const ref = imagem(referencia(p, look.referencia)?.imagem);
  return pl && look.cdl && imagem(pl.quadro) ? `<img data-previa="${esc(pl.id)}" data-look="${esc(look.id)}" alt="${esc(t('previa'))}" hidden>` : ref ? `<img src="${ref}" alt="">` : '';
};

const ICONES = {
  subir: '<path d="M8 13V3M3.5 7.5 8 3l4.5 4.5"/>',
  descer: '<path d="M8 3v10M3.5 8.5 8 13l4.5-4.5"/>',
  tirar: '<path d="m4 4 8 8M12 4l-8 8"/>',
};
const botaoIcone = (acao: keyof typeof ICONES, texto: string, inativo = false) => `<button type="button" data-acao="${acao}" aria-label="${esc(texto)}" title="${esc(texto)}" ${inativo ? 'disabled' : ''}><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">${ICONES[acao]}</svg></button>`;

const FERRAMENTA = { cont: '/Comparador-de-Continuidade/', analise: '/Analisador-de-Fotografia/', cor: './' };

function linha(p: Projeto, pl: Plano, i: number): string {
  const { comparacao, analise, look } = doPlano(p, pl.id), src = imagem(pl.quadro), destino = `?plano=${encodeURIComponent(pl.id)}`;
  const fazer = (url: string, chave: string) => `<a class="fazer" href="${url}${destino}">${t(chave)}</a>`;
  return `<li class="linha" data-id="${esc(pl.id)}">
    <div class="celula plano">
      ${src ? `<img src="${src}" alt="${esc(pl.nome)}">` : ''}
      <div class="identidade">
        <span class="ordem">${i + 1}</span>
        <input type="text" class="nome" value="${esc(pl.nome)}" aria-label="${esc(t('nomePlano'))}" maxlength="80">
        <span class="mexer">${botaoIcone('subir', t('subir'), i === 0)}${botaoIcone('descer', t('descer'), i === p.planos.length - 1)}${botaoIcone('tirar', t('tirarPlano'))}</span>
      </div>
      <p>${esc(tituloDoPlano(pl))}</p><p class="tecnica">${esc(fichaTecnica(pl))}</p>
      <textarea rows="1" class="notas" aria-label="${esc(t('notas'))}" placeholder="${esc(t('notasDica'))}">${esc(pl.notas)}</textarea>
    </div>
    <div class="celula"><h2>${t('colCont')}</h2>${comparacao ? `${takes(p, comparacao)}<p>${esc(resumoDiferencas(comparacao))}</p>` : fazer(FERRAMENTA.cont, 'fazerCont')}</div>
    <div class="celula"><h2>${t('colAnalise')}</h2>${analise ? `${paleta(analise)}${zonas(analise)}<p>${esc(luz(analise))}</p>` : fazer(FERRAMENTA.analise, 'fazerAnalise')}</div>
    <div class="celula"><h2>${t('colCor')}</h2>${look ? `${visual(p, pl, look)}<p>${esc(look.nome)}</p>` : fazer(FERRAMENTA.cor, 'fazerCor')}</div>
  </li>`;
}

function desenharQuadro(p: Projeto) {
  $('quadro').innerHTML = p.planos.length
    ? `<div class="colunas" aria-hidden="true"><span>${t('colPlano')}</span><span>${t('colCont')}</span><span>${t('colAnalise')}</span><span>${t('colCor')}</span></div><ol>${p.planos.map((pl, i) => linha(p, pl, i)).join('')}</ol>`
    : `<div class="nada"><p>${t('semPlanos')}</p><a class="botao" href="/Previs-3D/">${t('abrirPrevis')}</a></div>`;
  void preencherPrevias($('quadro'), p);
}

function desenharSoltos(p: Projeto) {
  const livre = (x: { plano?: string; filme?: string }) => !x.plano && !x.filme;
  const itens = [
    ...p.comparacoes.filter(livre).map((c) => ({ id: c.id, secao: 'comparacoes', titulo: t('colCont'), corpo: takes(p, c), nota: resumoDiferencas(c) })),
    ...p.analises.filter(livre).map((a) => ({ id: a.id, secao: 'analises', titulo: a.nome, corpo: `${imagem(quadroDaAnalise(p, a)?.imagem) ? `<img src="${imagem(quadroDaAnalise(p, a)?.imagem)}" alt="">` : ''}${paleta(a)}`, nota: luz(a) })),
    ...p.looks.filter(livre).map((l) => ({ id: l.id, secao: 'looks', titulo: l.nome, corpo: visual(p, null, l), nota: '' })),
  ];
  $('soltos').innerHTML = itens.length ? `<h2>${t('semPlano')}</h2><p>${t('semPlanoDica')}</p><ul>${itens.map((x) => `<li>${x.corpo}<b>${esc(x.titulo)}</b><span>${esc(x.nota)}</span>${p.planos.length ? `<select data-secao="${x.secao}" data-id="${esc(x.id)}" aria-label="${esc(t('ligar'))}: ${esc(x.titulo)}"><option value="">${t('ligar')}</option>${p.planos.map((pl, i) => `<option value="${esc(pl.id)}">${i + 1}. ${esc(pl.nome)}</option>`).join('')}</select>` : ''}</li>`).join('')}</ul>` : '';
}

function capas(p: Projeto): string[] {
  return [...p.planos.map((x) => imagem(x.quadro)), ...p.referencias.map((x) => imagem(x.imagem))].filter(Boolean).slice(0, 4);
}

let geracao = 0;
async function desenharEstante() {
  const minha = ++geracao, todos = await listarBiblioteca(), aberto = uidDe(obterProjeto());
  if (minha !== geracao) return;
  $('estante').hidden = !todos.length;
  $('lista').innerHTML = todos.map((p) => {
    const uid = uidDe(p), fotos = capas(p), titulo = esc(nomeDe(p));
    const partes = [p.planos.length ? contar(p.planos.length, 'plano1', 'planosN') : '', p.filmes.length ? contar(p.filmes.length, 'filme1', 'filmesN') : ''].filter(Boolean).join(' · ');
    return `<li data-uid="${esc(uid)}" ${uid === aberto ? 'class="atual"' : ''}>
      <button type="button" class="folha" data-acao="abrir" aria-label="${esc(t('abrir'))}: ${titulo}" data-n="${fotos.length}">${fotos.map((f) => `<img src="${f}" alt="">`).join('')}</button>
      <h3>${titulo}</h3><p>${esc(t('atualizado', { d: data(p.atualizadoEm) }))}${partes ? `<br>${esc(partes)}` : ''}</p>
      <div>${uid === aberto ? `<span class="agora">${t('abertoAgora')}</span>` : `<button class="pequeno" data-acao="abrir">${t('abrir')}</button>`}<button class="pequeno" data-acao="duplicar">${t('duplicar')}</button><button class="pequeno" data-acao="excluir">${t('excluir')}</button></div>
    </li>`;
  }).join('');
}

function desenhar(p: Projeto) {
  const cheio = temConteudo(p);
  $('abertura').hidden = cheio;
  if (!cheio) void mostrarAmostra();
  $('aberto').hidden = !cheio;
  if (cheio) {
    const tem = (f: (c: Conjunto) => unknown) => p.planos.filter((x) => f(doPlano(p, x.id))).length;
    $('nome').textContent = nomeDe(p);
    $('resumo').innerHTML = [[t('colPlanos'), p.planos.length], [t('colCont'), tem((c) => c.comparacao)], [t('colAnalise'), tem((c) => c.analise)], [t('colCor'), tem((c) => c.look)], [t('atualizadoEm'), data(p.atualizadoEm)]].map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
    $<HTMLButtonElement>('gerarDossie').disabled = !p.planos.length;
    if (!$('quadro').contains(document.activeElement) || !document.activeElement?.matches('input,textarea')) desenharQuadro(p);
    desenharSoltos(p);
  }
  setTimeout(() => void desenharEstante(), 60);
}

function mudarPlano(id: string, mudanca: Partial<Plano>) {
  const p = obterProjeto();
  atualizarProjeto({ ...p, planos: p.planos.map((x) => (x.id === id ? { ...x, ...mudanca } : x)) });
}

$('quadro').addEventListener('change', (e) => {
  const campo = e.target as HTMLInputElement, id = campo.closest<HTMLElement>('.linha')?.dataset.id;
  if (!id) return;
  if (campo.classList.contains('nome')) mudarPlano(id, { nome: campo.value.trim() || t('colPlano') });
  if (campo.classList.contains('notas')) mudarPlano(id, { notas: campo.value.trim() || undefined });
});
$('quadro').addEventListener('click', (e) => {
  const botao = (e.target as HTMLElement).closest<HTMLElement>('[data-acao]'), id = botao?.closest<HTMLElement>('.linha')?.dataset.id;
  if (!botao || !id) return;
  const p = obterProjeto(), i = p.planos.findIndex((x) => x.id === id), acao = botao.dataset.acao;
  if (acao === 'tirar') {
    const solta = <T extends { plano?: string }>(lista: T[]) => lista.map((x) => (x.plano === id ? { ...x, plano: undefined } : x));
    atualizarProjeto({ ...removeFromProject(p, 'planos', id), referencias: solta(p.referencias), analises: solta(p.analises), looks: solta(p.looks), comparacoes: solta(p.comparacoes) });
    avisar(t('planoTirado'));
    return;
  }
  const planos = [...p.planos], destino = acao === 'subir' ? i - 1 : i + 1;
  [planos[i], planos[destino]] = [planos[destino], planos[i]];
  atualizarProjeto({ ...p, planos });
  const novo = [...document.querySelectorAll<HTMLElement>('.linha')].find((x) => x.dataset.id === id);
  (novo?.querySelector<HTMLButtonElement>(`[data-acao=${acao}]:not(:disabled)`) ?? novo?.querySelector<HTMLButtonElement>('[data-acao]:not(:disabled)'))?.focus();
});
$('soltos').addEventListener('change', (e) => {
  const s = e.target as HTMLSelectElement, p = obterProjeto(), secao = s.dataset.secao as 'looks' | 'analises' | 'comparacoes', id = s.dataset.id, plano = s.value;
  if (!plano) return;
  const item = p[secao].find((x) => x.id === id)!;
  const refs = secao === 'comparacoes' ? [(item as Comparacao).takeA, (item as Comparacao).takeB] : secao === 'looks' ? [(item as Look).referencia] : [quadroDaAnalise(p, item as Analise)?.id];
  atualizarProjeto({ ...p, [secao]: (p[secao] as { id: string }[]).map((x) => (x.id === id ? { ...x, plano } : x)), referencias: p.referencias.map((r) => (refs.includes(r.id) ? { ...r, plano } : r)) });
});

$('lista').addEventListener('click', async (e) => {
  const botao = (e.target as HTMLElement).closest<HTMLElement>('[data-acao]'), uid = botao?.closest('li')?.dataset.uid;
  if (!botao || !uid) return;
  const p = (await listarBiblioteca()).find((x) => uidDe(x) === uid);
  if (!p) return;
  if (botao.dataset.acao === 'abrir') { await trocarProjeto(p); scrollTo({ top: 0 }); }
  if (botao.dataset.acao === 'duplicar') {
    const agora = new Date().toISOString();
    await arquivar(comUid({ ...p, titulo: t('copia', { t: nomeDe(p) }), criadoEm: agora, atualizadoEm: agora }, `projeto-${crypto.randomUUID().slice(0, 8)}`));
    await desenharEstante();
  }
  if (botao.dataset.acao === 'excluir') {
    if (!confirm(t('confirmarExcluir', { t: nomeDe(p) }))) return;
    if (uid === uidDe(obterProjeto())) atualizarProjeto(comUid(createProject(t('semTitulo'))));
    await tirarDaBiblioteca(uid);
    await desenharEstante();
    avisar(t('excluido'));
  }
});

async function lerExemplo(): Promise<Projeto> {
  const r = await fetch('exemplos/projeto.lumiere');
  if (!r.ok) throw new Error(String(r.status));
  return parseProject(await r.text());
}

async function mostrarAmostra() {
  if ($('amostra').childElementCount) return;
  const p = await lerExemplo().catch(() => null);
  if (p) $('amostra').innerHTML = p.planos.map((x) => `<img src="${imagem(x.quadro)}" alt="">`).join('');
}

async function abrirExemplo() {
  try {
    const p = await lerExemplo(), salvo = (await listarBiblioteca()).find((x) => uidDe(x) === uidDe(p));
    await trocarProjeto(salvo ?? p);
    scrollTo({ top: 0 });
  } catch { avisar(t('exemploFalhou'), 6000); }
}
$('verExemplo').addEventListener('click', abrirExemplo);
$('amostra').addEventListener('click', abrirExemplo);
$('outroExemplo').addEventListener('click', abrirExemplo);
$('abrirArquivo').addEventListener('click', () => document.getElementById('lm-abrir')!.click());
$('novoProjeto').addEventListener('click', () => { document.getElementById('lm-novo')!.click(); scrollTo({ top: 0 }); });
$('baixarProjeto').addEventListener('click', () => baixar(new Blob([serializeProject(obterProjeto())], { type: 'application/json' }), arquivoDe(obterProjeto())));

addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
addEventListener('drop', async (e) => {
  const f = e.dataTransfer?.files[0];
  if (!f) return;
  e.preventDefault();
  try { await trocarProjeto(await prepararImportado(lerProjeto(await f.text()).projeto)); } catch (err) { avisar((err as Error).message, 6000); }
});

function folhaDoPlano(p: Projeto, pl: Plano, i: number): string {
  const { comparacao, analise, look } = doPlano(p, pl.id), src = imagem(pl.quadro);
  const dado = (chave: string, valor: string) => (valor ? `<div><dt>${t(chave)}</dt><dd>${valor}</dd></div>` : '');
  const luzes = (pl.luzes ?? []).map((l) => `${esc(rotulo(`funcao-${l.tipo}`, l.tipo))}, ${num(l.kelvin)} K`).join('<br>');
  const cdl = look?.cdl, tres = (v: number[]) => v.map((x) => num(x, 3)).join('  ');
  return `<section class="folha-plano">
    <h2><span>${i + 1}</span>${esc(pl.nome)}<small>${esc(tituloDoPlano(pl))}</small></h2>
    ${src ? `<img class="grande" src="${src}" alt="">` : ''}
    ${pl.notas ? `<p class="nota">${esc(pl.notas)}</p>` : ''}
    <dl>${dado('camera', esc(pl.camera))}${dado('lente', esc([pl.focal ? `${num(pl.focal)} mm` : '', pl.lente].filter(Boolean).join(', ')))}${dado('posicao', pl.posicao && pl.rotacao ? t('valorPosicao', { a: num(pl.posicao[1], 2), p: num(pl.rotacao[0], 1), t: num(pl.rotacao[1], 1) }) : '')}${dado('movimento', pl.movimento ? t('valorMov', { s: num(pl.movimento.duracao, 1) }) : '')}${dado('luzes', luzes)}</dl>
    <div class="etapas">
      ${comparacao ? `<div><h3>${t('colCont')}</h3>${takes(p, comparacao, true)}<p>${esc(resumoDiferencas(comparacao))}</p></div>` : ''}
      ${analise ? `<div><h3>${t('colAnalise')}</h3>${paleta(analise)}${zonas(analise)}<p>${esc(luz(analise))}</p></div>` : ''}
      ${look ? `<div><h3>${t('colCor')}</h3>${visual(p, pl, look)}<p>${esc(look.nome)}</p>${cdl ? `<p class="cdl">Slope ${tres(cdl.slope)}<br>Offset ${tres(cdl.offset)}<br>Power ${tres(cdl.power)}<br>${t('saturacao')} ${num(cdl.saturacao, 3)}</p>` : ''}</div>` : ''}
    </div>
  </section>`;
}

function resumoTexto(p: Projeto): string {
  const tem = (f: (c: Conjunto) => unknown) => p.planos.filter((x) => f(doPlano(p, x.id))).length;
  return t('resumo', { p: contar(p.planos.length, 'plano1', 'planosN'), c: tem((c) => c.comparacao), a: tem((c) => c.analise), l: tem((c) => c.look) });
}

async function montarDossie() {
  const p = obterProjeto(), caixa = $('dossie');
  caixa.innerHTML = `<header><p>${t('dossieSub')}</p><h1>${esc(nomeDe(p))}</h1><p>${esc(resumoTexto(p))}<br>${esc(data(p.atualizadoEm))}</p><div class="contato">${p.planos.map((pl, i) => (imagem(pl.quadro) ? `<figure><img src="${imagem(pl.quadro)}" alt=""><figcaption>${i + 1}. ${esc(pl.nome)}</figcaption></figure>` : '')).join('')}</div></header>${p.planos.map((pl, i) => folhaDoPlano(p, pl, i)).join('')}`;
  await preencherPrevias(caixa, p);
  await Promise.all([...caixa.querySelectorAll('img')].map((im) => im.decode().catch(() => undefined)));
}
$('gerarDossie').addEventListener('click', async () => {
  const antes = document.title;
  await montarDossie();
  document.title = `${nomeDe(obterProjeto())} · ${t('dossieSub')}`;
  print();
  document.title = antes;
});

iniciar({ ferramenta: 'projetos', titulo: { pt: 'Projetos', en: 'Projects' }, textos: TEXTOS, offline: 'sw.js' });
aoMudarProjeto(desenhar);
if (temConteudo(obterProjeto())) void arquivar(obterProjeto()).then(desenharEstante);
desenhar(obterProjeto());
void navigator.storage?.persist?.().catch(() => undefined);
document.documentElement.dataset.pronto = idiomaAtual();
