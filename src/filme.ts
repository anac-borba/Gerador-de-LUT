import { applyLut, type Lut } from 'cor-cinema';
import { t, avisar } from '../lumiere-ui/ui';
import { comparar, corMedia, type Situacao } from './conjunto';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const LARGURA = 320, LIMITE = 60;
export interface Fonte { id: string; nome: string; src: string; avulso: boolean }
interface Quadro extends Fonte { imagem: ImageData }

/** Todos os planos lado a lado com o mesmo visual, para ver a cor do filme inteiro de uma vez. */
export function criarFilme({ luts, abrir }: { luts: () => { camera: Lut | null; tela: Lut | null }; abrir: (f: Fonte) => void }) {
  let doProjeto: Fonte[] = [], avulsos: Fonte[] = [], original = false, espera = 0, vez = 0;
  const lidos = new Map<string, ImageData | null>();

  const ler = (src: string) => new Promise<ImageData | null>((ok) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = Math.min(LARGURA, im.naturalWidth); c.height = Math.max(1, Math.round((c.width * im.naturalHeight) / im.naturalWidth));
      const g = c.getContext('2d', { willReadFrequently: true })!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(im, 0, 0, c.width, c.height);
      ok(g.getImageData(0, 0, c.width, c.height));
    };
    im.onerror = () => ok(null);
    im.src = src;
  });

  const frase = (s: Situacao) => s.motivos.map((m) => t('filme-' + m)).join(t('filmeE'));

  async function montar() {
    const minha = ++vez, fontes = [...doProjeto, ...avulsos], quadros: Quadro[] = [];
    for (const f of fontes) {
      if (!lidos.has(f.src)) lidos.set(f.src, await ler(f.src));
      if (minha !== vez) return;
      const imagem = lidos.get(f.src);
      if (imagem) quadros.push({ ...f, imagem });
    }
    const { camera, tela } = luts(), grade = $('filmeGrade');
    const cores = quadros.map(({ imagem, avulso }) => {
      const lut = original ? null : avulso ? camera : tela, saida = new ImageData(imagem.width, imagem.height), d = imagem.data, o = saida.data;
      for (let i = 0; i < d.length; i += 4) {
        const c = lut ? applyLut(lut, d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, 'tetraedrica') : null;
        for (let k = 0; k < 3; k++) o[i + k] = c ? c[k] * 255 : d[i + k];
        o[i + 3] = 255;
      }
      return saida;
    });
    const situacoes = comparar(cores.map((c) => corMedia(c.data)));
    const foco = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('#filmeGrade button')?.dataset.id;
    grade.replaceChildren(...quadros.map((q, i) => {
      const b = document.createElement('button'), c = document.createElement('canvas'), nome = document.createElement('b'), nota = document.createElement('small');
      b.type = 'button'; b.dataset.id = q.id; b.title = t('filmeAbrir');
      c.width = cores[i].width; c.height = cores[i].height;
      c.getContext('2d')!.putImageData(cores[i], 0, 0);
      nome.textContent = q.nome;
      nota.textContent = situacoes[i].destoa ? t('filmeDestoa', { m: frase(situacoes[i]) }) : '';
      b.classList.toggle('destoa', situacoes[i].destoa);
      b.append(c, nome, nota);
      b.addEventListener('click', () => abrir(q));
      return b;
    }));
    if (foco) grade.querySelector<HTMLElement>(`[data-id="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
    const fora = quadros.filter((_, i) => situacoes[i].destoa);
    $('filmeResumo').textContent = !quadros.length ? t('filmeVazio') : quadros.length < 3 ? t('filmePoucos') : fora.length ? t(fora.length > 1 ? 'filmeForas' : 'filmeFora', { n: fora.map((q) => q.nome).join(', ') }) : t('filmeUnido', { n: quadros.length });
    ($('filmeOriginal') as HTMLButtonElement).disabled = !quadros.length;
    $('filmeLimpar').hidden = !avulsos.length;
  }
  const atualizar = () => { clearTimeout(espera); espera = window.setTimeout(montar, 120); };

  $('filmeOriginal').addEventListener('click', () => { original = !original; $('filmeOriginal').setAttribute('aria-pressed', String(original)); atualizar(); });
  $('filmeAdicionar').addEventListener('click', () => $('fFilme').click());
  $('filmeLimpar').addEventListener('click', () => { avulsos.forEach((f) => { URL.revokeObjectURL(f.src); lidos.delete(f.src); }); avulsos = []; atualizar(); });
  $('fFilme').addEventListener('change', (e) => {
    const campo = e.target as HTMLInputElement, arquivos = [...(campo.files ?? [])].filter((f) => f.type.startsWith('image/')), cabem = Math.max(0, LIMITE - avulsos.length);
    if (arquivos.length > cabem) avisar(t('filmeLimite', { n: LIMITE }));
    avulsos.push(...arquivos.slice(0, cabem).map((f) => { const src = URL.createObjectURL(f); return { id: src, nome: f.name.replace(/\.[^.]+$/, ''), src, avulso: true }; }));
    campo.value = '';
    atualizar();
  });
  return { atualizar, planos(f: Fonte[]) { const vivos = new Set([...f, ...avulsos].map((x) => x.src)); for (const k of lidos.keys()) if (!vivos.has(k)) lidos.delete(k); doProjeto = f; atualizar(); } };
}
