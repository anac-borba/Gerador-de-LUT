import { rgbToLab, type Rgb } from 'cor-cinema';
import { simularDaltonismo } from './ajustefino';

const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lab = (c: Rgb) => rgbToLab(c[0] / 255, c[1] / 255, c[2] / 255);

/** As cores que ocupam ao menos 3% da imagem, da maior para a menor. */
export function coresPrincipais(d: ArrayLike<number>, max = 8): Rgb[] {
  const caixas = new Map<number, number[]>();
  let n = 0;
  for (let i = 0; i < d.length; i += 16) { const k = ((d[i] >> 5) << 6) | ((d[i + 1] >> 5) << 3) | (d[i + 2] >> 5), c = caixas.get(k) ?? [0, 0, 0, 0]; c[0] += d[i]; c[1] += d[i + 1]; c[2] += d[i + 2]; c[3]++; caixas.set(k, c); n++; }
  const grupos: number[][] = [];
  for (const c of [...caixas.values()].sort((a, b) => b[3] - a[3])) {
    const m = (x: number[]) => [x[0] / x[3], x[1] / x[3], x[2] / x[3]] as Rgb, perto = grupos.find((g) => dist(lab(m(g)), lab(m(c))) < 14);
    if (perto) c.forEach((v, k) => { perto[k] += v; }); else grupos.push([...c]);
  }
  return grupos.filter((g) => g[3] >= n * 0.03).sort((a, b) => b[3] - a[3]).slice(0, max).map((g) => [g[0] / g[3], g[1] / g[3], g[2] / g[3]] as Rgb);
}

/** Pares de cores bem diferentes para a maioria e quase iguais para quem tem este daltonismo. */
export function pares(cores: Rgb[], tipo: string): [Rgb, Rgb][] {
  const vistas = Uint8ClampedArray.from(cores.flatMap((c) => [...c, 255]));
  simularDaltonismo(vistas, tipo);
  const visto = (i: number) => lab([vistas[i * 4], vistas[i * 4 + 1], vistas[i * 4 + 2]]), o: [Rgb, Rgb][] = [];
  for (let i = 0; i < cores.length; i++) for (let j = i + 1; j < cores.length; j++) { const antes = dist(lab(cores[i]), lab(cores[j])), depois = dist(visto(i), visto(j)); if (antes > 22 && depois < 11) o.push([cores[i], cores[j]]); }
  return o;
}
