import { createProject, parseProject, removeFromProject, serializeProject, type Analise, type Comparacao, type Look, type Plano, type Projeto } from 'cor-cinema';
import { esc, imagem, iniciar, t, idiomaAtual, avisar, baixar, obterProjeto, atualizarProjeto, aoMudarProjeto, trocarProjeto } from '../lumiere-ui/ui';
import { arquivar, comUid, listarBiblioteca, prepararImportado, temConteudo, tirarDaBiblioteca, uidDe } from '../lumiere-ui/biblioteca';
import { lerProjeto } from '../lumiere-ui/sanear';

import { TEXTOS, num, data, rotulo, nomeDe, contar, doPlano, referencia, quadroDaAnalise, resumoDiferencas, fichaTecnica, tituloDoPlano, paleta, zonas, luz, takes, preencherPrevias, visual, type Conjunto } from './partes';
import { lerLinkDeResposta, linkDeRevisao } from './revisao-link';
import { aplicarResposta, ETAPAS, mudarSituacao, situacaoDe, type Etapa, type Parecer } from './producao';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const arquivoDe = (p: Projeto) => `${p.titulo.normalize('NFD').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'projeto'}.lumiere`;

const ICONES = {
  subir: '<path d="M8 13V3M3.5 7.5 8 3l4.5 4.5"/>',
  descer: '<path d="M8 3v10M3.5 8.5 8 13l4.5-4.5"/>',
  tirar: '<path d="m4 4 8 8M12 4l-8 8"/>',
};
const botaoIcone = (acao: keyof typeof ICONES, texto: string, inativo = false) => `<button type="button" data-acao="${acao}" aria-label="${esc(texto)}" title="${esc(texto)}" ${inativo ? 'disabled' : ''}><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">${ICONES[acao]}</svg></button>`;

const FERRAMENTA = { cont: '/Comparador-de-Continuidade/', analise: '/Analisador-de-Fotografia/', cor: './' };

function linha(p: Projeto, pl: Plano, i: number): string {
  const { comparacao, analise, look } = doPlano(p, pl.id), src = imagem(pl.quadro), destino = `?plano=${encodeURIComponent(pl.id)}`;
  const s = situacaoDe(p, pl.id), parecer = (v: Parecer, chave: string) => `<button type="button" class="pequeno" data-parecer="${v}" aria-pressed="${s.aprovado === v}">${t(s.aprovado === v ? `parecer-${v}` : chave)}</button>`;
  const escolha = comparacao ? [comparacao.takeA, comparacao.takeB].map((id, k) => `<button type="button" class="pequeno" data-take="${esc(id)}" aria-pressed="${s.take === id}">${t(s.take === id ? 'takeEscolhido' : 'usarTake', { n: k + 1 })}</button>`).join('') : '';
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
      ${s.nota ? `<p class="recado">${esc(s.nota)}</p>` : ''}
      <div class="situacao"><select data-etapa aria-label="${esc(t('etapaDoPlano'))}">${ETAPAS.map((e) => `<option value="${e}" ${e === s.etapa ? 'selected' : ''}>${t(`etapa-${e}`)}</option>`).join('')}</select>${parecer('sim', 'aprovar')}${parecer('refazer', 'refazer')}</div>
    </div>
    <div class="celula"><h2>${t('colCont')}</h2>${comparacao ? `${takes(p, comparacao)}<p>${esc(resumoDiferencas(comparacao))}</p><div class="escolha">${escolha}</div>` : fazer(FERRAMENTA.cont, 'fazerCont')}</div>
    <div class="celula"><h2>${t('colAnalise')}</h2>${analise ? `${paleta(analise)}${zonas(analise)}<p>${esc(luz(analise))}</p>` : fazer(FERRAMENTA.analise, 'fazerAnalise')}</div>
    <div class="celula"><h2>${t('colCor')}</h2>${look ? `${visual(p, pl, look)}<p>${esc(look.nome)}</p>` : fazer(FERRAMENTA.cor, 'fazerCor')}</div>
  </li>`;
}

/** Um bloco por plano, na ordem do filme e do tamanho da duração dele no Animatic. */
function desenharAndamento(p: Projeto) {
  const caixa = $('andamento');
  caixa.hidden = p.planos.length < 2;
  if (caixa.hidden) return;
  const duracoes = (p.extras?.duracoes ?? {}) as Record<string, unknown>, s = p.planos.map((x) => situacaoDe(p, x.id)), n = (f: (x: (typeof s)[number]) => boolean) => s.filter(f).length;
  caixa.innerHTML = `<div class="cabeca"><h2>${t('andamento')}</h2><p>${esc(t('resumoAndamento', { g: n((x) => x.etapa !== 'planejado'), n: s.length, f: n((x) => x.etapa === 'finalizado'), a: n((x) => x.aprovado === 'sim') }))}</p></div>
    <ol class="trilho">${p.planos.map((pl, i) => { const d = Number(duracoes[pl.id]); return `<li style="flex-grow:${d > 0 && d < 600 ? Math.max(1.5, d) : 3}"><button type="button" data-ir="${esc(pl.id)}" data-etapa="${s[i].etapa}" title="${esc(t('irAoPlano'))}"><b>${i + 1}</b><span>${esc(pl.nome)}</span><small>${t(`etapa-${s[i].etapa}`)}${s[i].aprovado ? `, ${t(`parecer-${s[i].aprovado}`).toLowerCase()}` : ''}</small></button></li>`; }).join('')}</ol>`;
}

function desenharQuadro(p: Projeto) {
  desenharAndamento(p);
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
    $<HTMLButtonElement>('gerarDossie').disabled = $<HTMLButtonElement>('linkRevisao').disabled = !p.planos.length;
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
  if (campo.matches('[data-etapa]')) { atualizarProjeto(mudarSituacao(obterProjeto(), id, { etapa: campo.value as Etapa })); return; }
  if (campo.classList.contains('nome')) mudarPlano(id, { nome: campo.value.trim() || t('colPlano') });
  if (campo.classList.contains('notas')) mudarPlano(id, { notas: campo.value.trim() || undefined });
});
$('quadro').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-parecer],[data-take]'), de = b?.closest<HTMLElement>('.linha')?.dataset.id;
  if (b && de) {
    const marcado = b.getAttribute('aria-pressed') === 'true', seletor = b.dataset.parecer ? `[data-parecer=${b.dataset.parecer}]` : `[data-take="${CSS.escape(b.dataset.take!)}"]`;
    atualizarProjeto(mudarSituacao(obterProjeto(), de, b.dataset.parecer ? { aprovado: marcado ? undefined : (b.dataset.parecer as Parecer) } : { take: marcado ? undefined : b.dataset.take }));
    document.querySelector<HTMLElement>(`.linha[data-id="${CSS.escape(de)}"] ${seletor}`)?.focus({ preventScroll: true });
    return;
  }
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
$('andamento').addEventListener('click', (e) => { const id = (e.target as HTMLElement).closest<HTMLElement>('[data-ir]')?.dataset.ir; if (id) document.querySelector(`.linha[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });

async function mostrarResposta() {
  const r = await lerLinkDeResposta(location.hash), caixa = $('resposta');
  caixa.hidden = !r;
  if (!r) return;
  const p = obterProjeto(), { projeto, planos } = aplicarResposta(p, r), v = Object.values(r.planos), fechar = () => { caixa.hidden = true; history.replaceState(null, '', location.pathname + location.search); };
  caixa.innerHTML = `<p>${esc(planos ? t('respostaDe', { q: r.quem || t('alguem'), a: v.filter((x) => x.aprovado === 'sim').length, r: v.filter((x) => x.aprovado === 'refazer').length }) : t('respostaOutro', { t: r.titulo }))}</p><div class="acoes">${planos ? `<button class="primario" data-r="sim">${t('aplicarResposta')}</button>` : ''}<button data-r="nao">${t('agoraNao')}</button></div>`;
  caixa.querySelector('[data-r=sim]')?.addEventListener('click', () => { atualizarProjeto(projeto); fechar(); avisar(t('respostaAplicada')); });
  caixa.querySelector('[data-r=nao]')!.addEventListener('click', fechar);
}
addEventListener('hashchange', () => void mostrarResposta());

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

const EXEMPLO_EN: Record<string, string> = {
  'Metrópolis': 'Metropolis', 'O laboratório': 'The laboratory', 'A cidade': 'The city', 'O gongo': 'The gong', 'O inventor e a máquina': 'The inventor and the machine',
  'Recriado na Previs com a câmera no mesmo lugar. Os takes comparados são da recriação.': 'Rebuilt in Previs with the camera in the same place. The compared takes come from the rebuild.',
  'Os prédios escuros dos lados levam o olhar até a torre.': 'The dark buildings on the sides lead the eye to the tower.',
  'A luz forte no disco separa a figura do fundo.': 'The strong light on the disc separates the figure from the background.',
  'Três olhares em alturas diferentes no mesmo quadro.': 'Three gazes at different heights in the same frame.',
  'Azul noturno': 'Night blue', 'Âmbar': 'Amber', 'Preto e prata': 'Black and silver',
  'Robô': 'Robot', 'Cadeira': 'Chair', 'Cápsula': 'Capsule', 'Esfera': 'Sphere', 'Parede': 'Wall', 'Principal': 'Key',
};

async function lerExemplo(): Promise<Projeto> {
  const r = await fetch('exemplos/projeto.lumiere');
  if (!r.ok) throw new Error(String(r.status));
  const p = parseProject(await r.text());
  if (idiomaAtual() !== 'en') return p;
  p.titulo = EXEMPLO_EN[p.titulo] ?? p.titulo;
  for (const x of [...p.planos, ...p.referencias, ...p.analises, ...p.looks] as { nome: string; notas?: string }[]) {
    x.nome = EXEMPLO_EN[x.nome] ?? x.nome;
    if (x.notas) x.notas = EXEMPLO_EN[x.notas] ?? x.notas;
  }
  for (const i of ((p.extras?.previs as { itens?: { nome: string }[] } | undefined)?.itens ?? [])) i.nome = EXEMPLO_EN[i.nome] ?? i.nome;
  return p;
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
$('linkRevisao').addEventListener('click', async () => {
  const botao = $<HTMLButtonElement>('linkRevisao');
  botao.disabled = true;
  const link = await linkDeRevisao(obterProjeto(), new URL('revisao.html', location.href).href).finally(() => { botao.disabled = false; });
  if (!link) { avisar(t('linkGrande'), 6000); return; }
  try { await navigator.clipboard.writeText(link); avisar(t('linkCopiado'), 5000); } catch { prompt(t('linkManual'), link); }
});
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
setTimeout(() => void mostrarResposta(), 150);
void navigator.storage?.persist?.().catch(() => undefined);
document.documentElement.dataset.pronto = idiomaAtual();
