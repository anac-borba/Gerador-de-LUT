import type { Plano, Projeto } from 'cor-cinema';
import { esc, idiomaAtual, imagem, prepararTextos, t, traduzirPagina, type Dicionario } from '../lumiere-ui/ui';
import { data, doPlano, fichaTecnica, luz, nomeDe, paleta, preencherPrevias, resumoDiferencas, takes, TEXTOS, tituloDoPlano, visual, zonas } from './partes';
import { lerLink } from './revisao-link';

const PROPRIOS: Dicionario = {
  soLeitura: { pt: 'Revisão, só para leitura', en: 'Review, read-only' },
  linkRuim: { pt: 'Este link de revisão está incompleto', en: 'This review link is incomplete' },
  linkRuimTexto: { pt: 'Alguns aplicativos cortam endereços longos. Peça para mandarem de novo, ou o arquivo .lumiere.', en: 'Some apps cut long addresses. Ask for it again, or for the .lumiere file.' },
};

const etapa = (titulo: string, corpo: string) => `<div><h3>${t(titulo)}</h3>${corpo}</div>`;

function secao(p: Projeto, pl: Plano, i: number): string {
  const { comparacao, analise, look } = doPlano(p, pl.id), src = imagem(pl.quadro);
  return `<li>
    ${src ? `<img class="quadro" src="${src}" alt="${esc(pl.nome)}">` : '<div class="quadro"></div>'}
    <div class="dados">
      <h2><span>${i + 1}</span>${esc(pl.nome)}</h2>
      <p>${esc([tituloDoPlano(pl), fichaTecnica(pl)].filter(Boolean).join(' · '))}</p>
      ${pl.notas ? `<p class="notas">${esc(pl.notas)}</p>` : ''}
      <div class="etapas">
        ${look ? etapa('colCor', `${visual(p, pl, look)}<p>${esc(look.nome)}</p>`) : ''}
        ${comparacao ? etapa('colCont', `${takes(p, comparacao, true)}<p>${esc(resumoDiferencas(comparacao))}</p>`) : ''}
        ${analise ? etapa('colAnalise', `${paleta(analise)}${zonas(analise)}<p>${esc(luz(analise))}</p>`) : ''}
      </div>
    </div>
  </li>`;
}

async function mostrar() {
  const p = await lerLink(location.hash), caixa = document.getElementById('revisao')!;
  document.title = `${p ? nomeDe(p) : t('soLeitura')} · Projeto Lumière`;
  caixa.innerHTML = p
    ? `<h1>${esc(nomeDe(p))}</h1><p class="sub">${esc([t('soLeitura'), data(p.atualizadoEm)].filter(Boolean).join(' · '))}</p><ol>${p.planos.map((pl, i) => secao(p, pl, i)).join('')}</ol>`
    : `<h1>${t('linkRuim')}</h1><p class="sub">${t('linkRuimTexto')}</p>`;
  if (p) await preencherPrevias(caixa, p);
  document.documentElement.dataset.pronto = idiomaAtual();
}

prepararTextos({ ...TEXTOS, ...PROPRIOS });
traduzirPagina();
addEventListener('hashchange', () => void mostrar());
void mostrar();
