import { rgbToLab } from 'cor-cinema';

type Lab = [number, number, number];
type Cor = (r: number, g: number, b: number) => ArrayLike<number>;
export type Motivo = 'claro' | 'escuro' | 'quente' | 'frio' | 'magenta' | 'verde';
export interface Situacao { distancia: number; destoa: boolean; motivos: Motivo[] }

/** Cor média do quadro em Lab, sem contar as tarjas pretas. */
export function corMedia(dados: ArrayLike<number>, fn: Cor = (r, g, b) => [r, g, b]): Lab {
  const soma = [0, 0, 0], tudo = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < dados.length; i += 4) {
    const c = fn(dados[i] / 255, dados[i + 1] / 255, dados[i + 2] / 255), lab = rgbToLab(c[0], c[1], c[2]), preto = Math.max(dados[i], dados[i + 1], dados[i + 2]) <= 4;
    for (let k = 0; k < 3; k++) { tudo[k] += lab[k]; if (!preto) soma[k] += lab[k]; }
    if (!preto) n++;
  }
  const total = dados.length / 4, usar = n > total * 0.05 ? soma : tudo, d = n > total * 0.05 ? n : Math.max(1, total);
  return usar.map((v) => v / d) as Lab;
}

const mediana = (v: number[]) => { const o = [...v].sort((a, b) => a - b), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };

/** Compara cada quadro com a cor mediana do conjunto. Com menos de três não há conjunto para destoar. */
export function comparar(cores: Lab[]): Situacao[] {
  const centro = [0, 1, 2].map((k) => (cores.length ? mediana(cores.map((c) => c[k])) : 0));
  const difs = cores.map((c) => c.map((v, k) => v - centro[k])), dist = difs.map((d) => Math.hypot(...d));
  return difs.map(([l, a, b], i) => {
    const limite = Math.max(8, 2 * mediana(dist.filter((_, j) => j !== i).concat(0))), destoa = cores.length > 2 && dist[i] > limite;
    const pesos: [number, Motivo][] = [[l, l > 0 ? 'claro' : 'escuro'], [b, b > 0 ? 'quente' : 'frio'], [a, a > 0 ? 'magenta' : 'verde']];
    const fortes = pesos.map(([v, m]): [number, Motivo] => [Math.abs(v), m]).sort((x, y) => y[0] - x[0]).filter(([v], k, t) => k === 0 || (v > 5 && v > t[0][0] * 0.4));
    return { distancia: dist[i], destoa, motivos: destoa ? fortes.slice(0, 2).map(([, m]) => m) : [] };
  });
}
