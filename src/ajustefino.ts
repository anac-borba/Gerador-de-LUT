import { rgbToLab, type ColorFn, type Rgb } from 'cor-cinema';

export interface Roda { x: number; y: number; luz: number }
export interface AjusteFino { curva: [number, number, number, number, number]; sombras: Roda; meios: Roda; altas: Roda; pele: number }
const NEUTRA = (): Roda => ({ x: 0, y: 0, luz: 0 });
export const neutro = (): AjusteFino => ({ curva: [0, 0.25, 0.5, 0.75, 1], sombras: NEUTRA(), meios: NEUTRA(), altas: NEUTRA(), pele: 0 });

const roda = (r: Roda) => r.x === 0 && r.y === 0 && r.luz === 0;
const reta = (c: number[]) => c.every((v, i) => Math.abs(v - i / 4) < 1e-6);
export const ehNeutro = (a: AjusteFino) => reta(a.curva) && roda(a.sombras) && roda(a.meios) && roda(a.altas);

/** Curva que passa pelos cinco pontos sem subir e descer entre eles. */
export function curvaMonotona(p: number[]): (v: number) => number {
  const n = p.length - 1, d = Array.from({ length: n }, (_, i) => (p[i + 1] - p[i]) * n), m = p.map((_, i) => (i === 0 ? d[0] : i === n ? d[n - 1] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (v) => {
    const x = Math.max(0, Math.min(1, v)), i = Math.min(n - 1, Math.floor(x * n)), t = x * n - i, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i] + ((t3 - 2 * t2 + t) * m[i]) / n + (-2 * t3 + 3 * t2) * p[i + 1] + ((t3 - t2) * m[i + 1]) / n;
  };
}

/** A direção na roda vira um desvio de cor com soma zero, para mexer na cor sem mexer na luz. */
function desvio({ x, y }: Roda): Rgb {
  const a = Math.atan2(y, x), f = Math.min(1, Math.hypot(x, y)), v = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((c) => Math.cos(a - c) * f), l = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  return v.map((c) => c - l) as Rgb;
}

export function aplicarFino(a: AjusteFino): ColorFn | null {
  if (ehNeutro(a)) return null;
  const c = curvaMonotona(a.curva), s = desvio(a.sombras), m = desvio(a.meios), g = desvio(a.altas), lim = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  return (...rgb) => rgb.map((v, k) => {
    const ganho = 1 + g[k] * 0.35 + a.altas.luz * 0.5, sobe = s[k] * 0.12 + a.sombras.luz * 0.2, gama = 2 ** -(m[k] * 0.6 + a.meios.luz);
    return lim(c(lim(lim(v * ganho + sobe * (1 - v)) ** gama)));
  }) as Rgb;
}

/** De 0 a 1, quanto a cor parece pele. Tons claros e escuros têm o mesmo matiz e mudam só na luz. */
export function parecePele(r: number, g: number, b: number): number {
  const [L, A, B] = rgbToLab(r, g, b), c = Math.hypot(A, B), h = (Math.atan2(B, A) * 180) / Math.PI;
  const faixa = (v: number, a: number, a1: number, b1: number, b0: number) => (v <= a || v >= b0 ? 0 : v < a1 ? (v - a) / (a1 - a) : v > b1 ? (b0 - v) / (b0 - b1) : 1);
  return faixa(h, 18, 34, 68, 84) * faixa(c, 6, 13, 42, 60) * faixa(L, 10, 22, 90, 98);
}

const MACHADO: Record<string, number[]> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};
export const DALTONISMOS = Object.keys(MACHADO);
const abrir = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), fechar = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/** Como quem tem este daltonismo vê a imagem, segundo Machado, Oliveira e Fernandes (2009). */
export function simularDaltonismo(d: Uint8ClampedArray, tipo: string) {
  const m = MACHADO[tipo];
  for (let i = 0; i < d.length; i += 4) {
    const r = abrir[d[i]], g = abrir[d[i + 1]], b = abrir[d[i + 2]];
    for (let k = 0; k < 3; k++) d[i + k] = fechar(Math.max(0, Math.min(1, m[k * 3] * r + m[k * 3 + 1] * g + m[k * 3 + 2] * b))) * 255;
  }
}
