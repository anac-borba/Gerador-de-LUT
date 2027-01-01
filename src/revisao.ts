import type { Plano, Projeto } from 'cor-cinema';
import { avisar, esc, idiomaAtual, imagem, prepararTextos, t, traduzirPagina, type Dicionario } from '../lumiere-ui/ui';
import { data, doPlano, fichaTecnica, luz, nomeDe, paleta, preencherPrevias, resumoDiferencas, takes, TEXTOS, tituloDoPlano, visual, zonas } from './partes';
import { lerLink, linkDeResposta } from './revisao-link';
import { situacaoDe, type Parecer, type Resposta } from './producao';

const PROPRIOS: Dicionario = {
  soLeitura: { pt: 'Revisão', en: 'Review' },
  comentario: { pt: 'Comentário', en: 'Comment' }, seuNome: { pt: 'Seu nome', en: 'Your name' }, copiarResposta: { pt: 'Copiar resposta', en: 'Copy response' },
  respostaDica: { pt: 'Aprove ou peça para refazer. A resposta vira um link para você mandar de volta.', en: 'Approve or ask for a redo. Your response becomes a link to send back.' },
  respostaCopiada: { pt: 'Resposta copiada. Mande o link para quem pediu a revisão.', en: 'Response copied. Send the link to whoever asked for the review.' },
  linkRuim: { pt: 'Este link de revisão está incompleto', en: 'This review link is incomplete' },
  linkRuimTexto: { pt: 'Alguns aplicativos cortam endereços longos. Peça para mandarem de novo, ou o arquivo .lumiere.', en: 'Some apps cut long addresses. Ask for it again, or for the .lumiere file.' },
};

const etapa = (titulo: string, corpo: string) => `<div><h3>${t(titulo)}</h3>${corpo}</div>`;

function secao(p: Projeto, pl: Plano, i: number): string {
  const { comparacao, analise, look } = doPlano(p, pl.id), src = imagem(pl.quadro), s = situacaoDe(p, pl.id);
  return `<li>
    ${src ? `<img class="quadro" src="${src}" alt="${esc(pl.nome)}">` : '<div class="quadro"></div>'}
    <div class="dados">
      <h2><span>${i + 1}</span>${esc(pl.nome)}</h2>
      <p>${esc([tituloDoPlano(pl), fichaTecnica(pl)].filter(Boolean).join(' · '))}</p>
      <p>${esc([t(`etapa-${s.etapa}`), s.aprovado ? t(`parecer-${s.aprovado}`) : ''].filter(Boolean).join(', '))}</p>
      ${pl.notas ? `<p class="notas">${esc(pl.notas)}</p>` : ''}
      <div class="etapas">
        ${look ? etapa('colCor', `${visual(p, pl, look)}<p>${esc(look.nome)}</p>`) : ''}
        ${comparacao ? etapa('colCont', `${takes(p, comparacao, true)}<p>${esc(resumoDiferencas(comparacao))}</p>`) : ''}
        ${analise ? etapa('colAnalise', `${paleta(analise)}${zonas(analise)}<p>${esc(luz(analise))}</p>`) : ''}
      </div>
      <div class="parecer" data-id="${esc(pl.id)}"><button type="button" data-v="sim" aria-pressed="false">${t('aprovar')}</button><button type="button" data-v="refazer" aria-pressed="false">${t('refazer')}</button><input type="text" maxlength="600" placeholder="${esc(t('comentario'))}" aria-label="${esc(t('comentario'))}: ${esc(pl.nome)}"></div>
    </div>
  </li>`;
}

function responder(caixa: HTMLElement, p: Projeto) {
  const r: Resposta = { titulo: nomeDe(p), quem: '', planos: {} }, botao = caixa.querySelector<HTMLButtonElement>('#copiarResposta')!;
  const mudou = () => { for (const [id, x] of Object.entries(r.planos)) if (!x.aprovado && !x.nota) delete r.planos[id]; botao.disabled = !Object.keys(r.planos).length; };
  caixa.querySelectorAll<HTMLElement>('.parecer').forEach((d) => {
    const id = d.dataset.id!, botoes = [...d.querySelectorAll<HTMLButtonElement>('button')];
    botoes.forEach((b) => b.addEventListener('click', () => {
      const ligar = b.getAttribute('aria-pressed') !== 'true';
      botoes.forEach((x) => x.setAttribute('aria-pressed', String(x === b && ligar)));
      r.planos[id] = { ...r.planos[id], aprovado: ligar ? (b.dataset.v as Parecer) : undefined };
      mudou();
    }));
    d.querySelector('input')!.addEventListener('input', (e) => { r.planos[id] = { ...r.planos[id], nota: (e.target as HTMLInputElement).value.trim() || undefined }; mudou(); });
  });
  botao.addEventListener('click', async () => {
    r.quem = caixa.querySelector<HTMLInputElement>('#quem')!.value.trim();
    const link = await linkDeResposta(r, new URL('projetos.html', location.href).href);
    try { await navigator.clipboard.writeText(link); avisar(t('respostaCopiada'), 5000); } catch { prompt(t('linkManual'), link); }
  });
}

async function mostrar() {
  const p = await lerLink(location.hash), caixa = document.getElementById('revisao')!;
  document.title = `${p ? nomeDe(p) : t('soLeitura')} · Projeto Lumière`;
  caixa.innerHTML = p
    ? `<h1>${esc(nomeDe(p))}</h1><p class="sub">${esc([t('soLeitura'), data(p.atualizadoEm)].filter(Boolean).join(' · '))}</p><ol>${p.planos.map((pl, i) => secao(p, pl, i)).join('')}</ol><footer id="responder"><p>${t('respostaDica')}</p><input type="text" id="quem" maxlength="60" placeholder="${esc(t('seuNome'))}" aria-label="${esc(t('seuNome'))}"><button class="primario" id="copiarResposta" disabled>${t('copiarResposta')}</button></footer>`
    : `<h1>${t('linkRuim')}</h1><p class="sub">${t('linkRuimTexto')}</p>`;
  if (p) responder(caixa, p);
  if (p) await preencherPrevias(caixa, p);
  document.documentElement.dataset.pronto = idiomaAtual();
}

prepararTextos({ ...TEXTOS, ...PROPRIOS });
traduzirPagina();
addEventListener('hashchange', () => void mostrar());
void mostrar();
