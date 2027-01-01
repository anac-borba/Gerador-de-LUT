import { applyLut, blackAndWhite, filmLook, generateLut, parse3dl, parseCube, PELICULAS, PRESETS_PB, type ColorFn, type Lut } from 'cor-cinema';
import { avisar, t } from '../lumiere-ui/ui';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
interface Opcao { nome: string; lut: Lut; usar: () => void }
const maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);

/** A mesma imagem com várias LUTs lado a lado. Tocar numa delas a aplica. */
export function criarVarias({ atual, base, usar, escolher }: {
  atual: () => { imagem: ImageData | null; lut: Lut | null }; base: () => ColorFn | null;
  usar: (nome: string, fn: ColorFn) => void; escolher: (campo: 'pelicula' | 'pbModo', valor: string) => void;
}) {
  let abertas: Opcao[] = [], deFilme = false, espera = 0;
  const peliculas = (): Opcao[] => {
    const f = base();
    if (!f) return [];
    return [...Object.keys(PELICULAS).map((id): Opcao => { const look = filmLook(PELICULAS[id], 1); return { nome: t('pe-' + id), lut: generateLut((r, g, b) => look(...f(r, g, b)), 17, 1), usar: () => escolher('pelicula', id) }; }),
      ...Object.keys(PRESETS_PB).map((id): Opcao => { const pb = blackAndWhite(PRESETS_PB[id]); return { nome: t('variasPb', { n: t('pb' + maiuscula(id)) }), lut: generateLut((r, g, b) => pb(...f(r, g, b)), 17, 1), usar: () => escolher('pbModo', id) }; })];
  };
  function montar() {
    const { imagem, lut } = atual(), grade = $('variasGrade');
    $('varias').hidden = !imagem;
    if (!imagem) return;
    const todas = [...(lut ? [{ nome: t('variasAtual'), lut, usar: null }] : []), ...abertas, ...(deFilme ? peliculas() : [])], mostra = todas.length > 1 ? todas : [];
    $('variasDica').hidden = !!mostra.length; $('variasLimpar').hidden = !abertas.length && !deFilme;
    grade.replaceChildren(...mostra.map((o) => {
      const b = document.createElement('button'), c = document.createElement('canvas'), nome = document.createElement('b');
      c.width = Math.min(320, imagem.width); const e = imagem.width / c.width; c.height = Math.round(imagem.height / e);
      const s = new ImageData(c.width, c.height);
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = (Math.min(imagem.height - 1, Math.round(y * e)) * imagem.width + Math.min(imagem.width - 1, Math.round(x * e))) * 4, k = (y * c.width + x) * 4, v = applyLut(o.lut, imagem.data[i] / 255, imagem.data[i + 1] / 255, imagem.data[i + 2] / 255, 'tetraedrica'); s.data[k] = v[0] * 255; s.data[k + 1] = v[1] * 255; s.data[k + 2] = v[2] * 255; s.data[k + 3] = 255; }
      c.getContext('2d')!.putImageData(s, 0, 0);
      nome.textContent = o.nome; b.type = 'button'; b.append(c, nome);
      if (o.usar) b.addEventListener('click', () => { o.usar!(); $('visor').scrollIntoView({ block: 'nearest' }); }); else { b.classList.add('atual'); b.setAttribute('aria-disabled', 'true'); }
      return b;
    }));
  }
  const atualizar = () => { clearTimeout(espera); espera = window.setTimeout(montar, 160); };
  $('variasAbrir').addEventListener('click', () => $('fVarias').click());
  $('fVarias').addEventListener('change', async (e) => {
    const campo = e.target as HTMLInputElement, arquivos = [...(campo.files ?? [])].slice(0, 24);
    for (const f of arquivos) try {
      const texto = await f.text(), lut = /\.3dl$/i.test(f.name) ? parse3dl(texto) : parseCube(texto);
      abertas.push({ nome: f.name.replace(/\.[^.]+$/, ''), lut, usar: () => usar(f.name, (r, g, b) => applyLut(lut, r, g, b, 'tetraedrica')) });
    } catch (erro) { avisar(`${f.name}: ${(erro as Error).message}`, 6000); }
    campo.value = ''; montar();
  });
  $('variasFilmes').addEventListener('click', () => { deFilme = true; montar(); });
  $('variasLimpar').addEventListener('click', () => { abertas = []; deFilme = false; montar(); });
  return atualizar;
}
