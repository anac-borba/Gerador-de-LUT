import type { Projeto } from 'cor-cinema';
import { imagem, miniatura } from '../lumiere-ui/ui';
import { lerProjeto } from '../lumiere-ui/sanear';
import { doPlano, referencia } from './partes';
import { lerResposta, situacaoDe, type Resposta } from './producao';

/** O que cabe em uma mensagem de WhatsApp, com folga. */
const MAXIMO = 60_000;
const MAXIMO_ABERTO = 8_000_000;
const VERSAO = '1.';
/** Largura e qualidade dos quadros, da melhor para a menor. A primeira que couber no link é usada. */
const TAMANHOS: [number, number][] = [[640, 0.6], [560, 0.55], [480, 0.55], [420, 0.5], [360, 0.5], [260, 0.45], [200, 0.4], [150, 0.35]];

async function passar(dados: Uint8Array, fluxo: CompressionStream | DecompressionStream, maximo = Infinity): Promise<Uint8Array> {
  const leitor = new Blob([dados as BlobPart]).stream().pipeThrough(fluxo as ReadableWritablePair<Uint8Array, Uint8Array>).getReader(), partes: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.length;
    if (total > maximo) { void leitor.cancel().catch(() => undefined); throw new Error('grande demais'); }
    partes.push(value);
  }
  const tudo = new Uint8Array(total);
  let p = 0;
  for (const x of partes) { tudo.set(x, p); p += x.length; }
  return tudo;
}

function paraTexto(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const deTexto = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function menor(src: string, largura: number, qualidade: number): Promise<string> {
  const im = new Image();
  im.src = src;
  try { await im.decode(); } catch { return ''; }
  return miniatura(im, im.naturalWidth, im.naturalHeight, largura, qualidade);
}

/** Só o que a página de revisão mostra: os planos e o material mais novo de cada um, com imagens menores. */
async function resumir(p: Projeto, largura: number, qualidade: number): Promise<Projeto> {
  const r: Projeto = { formato: 'lumiere', versao: 1, titulo: p.titulo, criadoEm: p.criadoEm, atualizadoEm: p.atualizadoEm, planos: [], referencias: [], analises: [], looks: [], comparacoes: [], filmes: [] };
  for (const pl of p.planos) {
    const { comparacao, analise, look } = doPlano(p, pl.id), quadro = imagem(pl.quadro);
    const { id, nome, camera, lente, tipo, sujeito, notas, focal, proporcao, hfov } = pl;
    r.planos.push({ id, nome, camera, lente, tipo, sujeito, notas, focal, proporcao, hfov, quadro: quadro ? await menor(quadro, largura, qualidade) : undefined });
    if (comparacao) {
      r.comparacoes.push(comparacao);
      for (const id of [comparacao.takeA, comparacao.takeB]) {
        const ref = referencia(p, id), src = imagem(ref?.imagem);
        if (ref && src && !r.referencias.some((x) => x.id === id)) r.referencias.push({ id, plano: pl.id, nome: '', origem: ref.origem, imagem: await menor(src, largura * 0.5, qualidade) });
      }
    }
    if (analise) r.analises.push({ id: analise.id, plano: pl.id, nome: '', paleta: analise.paleta, luz: analise.luz, exposicao: analise.exposicao });
    const s = situacaoDe(p, pl.id);
    if (s.aprovado || s.etapa !== 'planejado') r.extras = { producao: { ...(r.extras?.producao as object), [pl.id]: { etapa: s.etapa, aprovado: s.aprovado } } };
    if (look) r.looks.push({ id: look.id, plano: pl.id, nome: look.nome, espacoEntrada: '', espacoSaida: '', cdl: look.cdl, intensidade: look.intensidade });
  }
  return r;
}

/** O projeto vai dentro do próprio endereço, depois do `#`, que o navegador não manda para nenhum servidor. */
export async function linkDeRevisao(p: Projeto, pagina: string): Promise<string | null> {
  for (const [largura, qualidade] of TAMANHOS) {
    const dados = new TextEncoder().encode(JSON.stringify(await resumir(p, largura, qualidade)));
    const link = `${pagina}#${VERSAO}${paraTexto(await passar(dados, new CompressionStream('deflate')))}`;
    if (link.length <= MAXIMO) return link;
  }
  return null;
}

export async function lerLink(ancora: string): Promise<Projeto | null> {
  const s = ancora.replace(/^#/, '');
  if (!s.startsWith(VERSAO)) return null;
  try { return lerProjeto(new TextDecoder().decode(await passar(deTexto(s.slice(VERSAO.length)), new DecompressionStream('deflate'), MAXIMO_ABERTO))).projeto; } catch { return null; }
}

const RESPOSTA = 'r1.';
export async function linkDeResposta(r: Resposta, pagina: string) {
  return `${pagina}#${RESPOSTA}${paraTexto(await passar(new TextEncoder().encode(JSON.stringify(r)), new CompressionStream('deflate')))}`;
}
export async function lerLinkDeResposta(ancora: string): Promise<Resposta | null> {
  const s = ancora.replace(/^#/, '');
  if (!s.startsWith(RESPOSTA)) return null;
  try { return lerResposta(JSON.parse(new TextDecoder().decode(await passar(deTexto(s.slice(RESPOSTA.length)), new DecompressionStream('deflate'), 400_000)))); } catch { return null; }
}
