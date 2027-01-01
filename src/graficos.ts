export type Grafico = 'onda' | 'parada' | 'vetor';
interface Imagem { width: number; height: number; data: ArrayLike<number> }

/** Cb e Cr de Rec.709, de -0.5 a 0.5. */
export const croma = (r: number, g: number, b: number): [number, number] => { const y = 0.2126 * r + 0.7152 * g + 0.0722 * b; return [(b - y) / 1.8556, (r - y) / 1.5748]; };
export const ALVOS = ([['R', 1, 0, 0], ['Mg', 1, 0, 1], ['B', 0, 0, 1], ['Cy', 0, 1, 1], ['G', 0, 1, 0], ['Yl', 1, 1, 0]] as [string, number, number, number][]).map(([nome, r, g, b]) => { const [cb, cr] = croma(r * 0.75, g * 0.75, b * 0.75); return { nome, cb, cr }; });
/** A pele humana, de qualquer tom, cai perto desta direção. */
export const LINHA_DA_PELE = (123 * Math.PI) / 180;

/** Conta quantos pixels caem em cada ponto do gráfico e devolve a imagem pronta, em RGBA. */
export function desenharGrafico(im: Imagem, tipo: Grafico, W: number, H: number): Uint8ClampedArray<ArrayBuffer> {
  const n = new Float32Array(W * H * 3), d = im.data, terco = Math.floor(W / 3);
  const passo = Math.max(1, Math.ceil(W / im.width));
  const marcar = (x: number, y: number, c: number, v = 1) => { if (x >= 0 && y >= 0 && x < W && y < H) n[(y * W + x) * 3 + c] += v; };
  for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) {
    const i = (y * im.width + x) * 4, r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
    if (tipo === 'vetor') {
      const [cb, cr] = croma(r, g, b), R = H * 0.94, px = Math.round(W / 2 + cb * R), py = Math.round(H / 2 - cr * R), m = Math.max(r, g, b) || 1;
      marcar(px, py, 0, 0.35 + (0.65 * r) / m); marcar(px, py, 1, 0.35 + (0.65 * g) / m); marcar(px, py, 2, 0.35 + (0.65 * b) / m);
    } else if (tipo === 'onda') {
      const v = Math.round((1 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * (H - 1)), px = Math.floor((x / im.width) * W);
      for (let c = 0; c < 3; c++) for (let k = 0; k < passo; k++) { marcar(px + k, v, c); marcar(px + k, v - 1, c, 0.5); }
    } else [r, g, b].forEach((v, c) => { const px = c * terco + Math.floor((x / im.width) * (terco - 6)), py = Math.round((1 - v) * (H - 1)); marcar(px, py, c); for (let k = 0; k < 3; k++) if (k !== c) marcar(px, py, k, 0.28); });
  }
  const cheio = tipo === 'vetor' ? (im.width * im.height) / 900 : (im.height * im.width) / (tipo === 'onda' ? W : terco) / 14 * (tipo === 'onda' ? passo : 1), o = new Uint8ClampedArray(W * H * 4);
  for (let k = 0; k < W * H; k++) { for (let c = 0; c < 3; c++) o[k * 4 + c] = 255 * (1 - Math.exp((-2.2 * n[k * 3 + c]) / cheio)); o[k * 4 + 3] = 255; }
  return o;
}
