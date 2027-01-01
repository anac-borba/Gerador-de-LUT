import type { Quadro } from 'cor-cinema';
import { costurar, preencher } from './apagar';
import type { Ponto } from './perspectiva';
import { estimar, inverter, mover, PARADA, pontosFortes, type Semelhanca } from './semelhanca';
import { seguir } from './perspectiva';

export type Uso = 'cor' | 'desfocar' | 'apagar';
export interface Opcoes { uso: Uso; borda: number; inverter: boolean; luz: number; saturacao: number; temperatura: number; desfoque: number }
interface Caixa { x: number; y: number; w: number; h: number }

export function dentroDe(pol: Ponto[], x: number, y: number) {
  let d = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) if (pol[i].y > y !== pol[j].y > y && x < ((pol[j].x - pol[i].x) * (y - pol[i].y)) / (pol[j].y - pol[i].y) + pol[i].x) d = !d;
  return d;
}
const caixaDe = (pol: Ponto[], folga: number, W: number, H: number): Caixa => {
  const xs = pol.map((p) => p.x), ys = pol.map((p) => p.y), x = Math.max(0, Math.floor(Math.min(...xs) - folga)), y = Math.max(0, Math.floor(Math.min(...ys) - folga));
  return { x, y, w: Math.max(0, Math.min(W, Math.ceil(Math.max(...xs) + folga)) - x), h: Math.max(0, Math.min(H, Math.ceil(Math.max(...ys) + folga)) - y) };
};
export const areaDe = (pol: Ponto[]) => Math.abs(pol.reduce((s, p, i) => { const q = pol[(i + 1) % pol.length]; return s + p.x * q.y - q.x * p.y; }, 0)) / 2;

/** Desfoque de caixa em três passadas, que chega perto do gaussiano e roda igual em todo navegador. */
export function borrar(v: Float32Array, w: number, h: number, canais: number, raio: number) {
  const r = Math.max(0, Math.round(raio));
  if (!r || !w || !h) return v;
  let a: Float32Array = v, b: Float32Array = new Float32Array(v.length);
  const passar = (n: number, m: number, passo: number, salto: number) => {
    for (let j = 0; j < m; j++) for (let c = 0; c < canais; c++) {
      const o = j * salto + c, em = (i: number) => a[o + Math.max(0, Math.min(n - 1, i)) * passo];
      let s = 0;
      for (let i = -r; i <= r; i++) s += em(i);
      for (let i = 0; i < n; i++) { b[o + i * passo] = s / (2 * r + 1); s += em(i + r + 1) - em(i - r); }
    }
    [a, b] = [b, a];
  };
  for (let k = 0; k < 3; k++) { passar(w, h, canais, w * canais); passar(h, w, w * canais, canais); }
  return a;
}

/** Quanto cada ponto da caixa pertence à máscara, de 0 a 1, com a borda suave. */
function alfaDe(pol: Ponto[], c: Caixa, borda: number) {
  const a = new Float32Array(c.w * c.h);
  for (let y = 0; y < c.h; y++) for (const meia of [0.25, 0.75]) {
    const Y = c.y + y + meia - 0.5, xs: number[] = [];
    for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) if (pol[i].y > Y !== pol[j].y > Y) xs.push(((pol[j].x - pol[i].x) * (Y - pol[i].y)) / (pol[j].y - pol[i].y) + pol[i].x);
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) { const e = xs[k] - c.x, d = xs[k + 1] - c.x; for (let x = Math.max(0, Math.floor(e)); x <= Math.min(c.w - 1, Math.ceil(d)); x++) a[y * c.w + x] += 0.5 * Math.max(0, Math.min(1, x + 0.5 - e, d - x + 0.5)); }
  }
  return borrar(a, c.w, c.h, 1, borda / 3);
}

export function criarMascara() {
  let pol: Ponto[] = [], fechada = false, trilha: Semelhanca[] = [], limpo: { caixa: Caixa; rgb: Float32Array } | null = null;
  const em = (quadro: number) => (trilha.length ? trilha[quadro] ?? null : PARADA);

  return {
    get pontos() { return pol; }, get fechada() { return fechada; }, get quadros() { return trilha.length; },
    limpar() { pol = []; fechada = false; trilha = []; limpo = null; },
    /** Acrescenta um canto, ou fecha o contorno quando o toque cai perto do primeiro. */
    tocar(p: Ponto, perto: number) { if (fechada) { pol = []; fechada = false; } trilha = []; limpo = null; if (pol.length > 2 && Math.hypot(p.x - pol[0].x, p.y - pol[0].y) < perto) fechada = true; else pol.push(p); },
    fechar() { if (pol.length > 2) fechada = true; return fechada; },
    contorno(quadro: number) { const s = em(quadro); return s && pol.map((p) => mover(s, p)); },

    /** Segue a máscara do primeiro quadro em diante. A posição sai sempre do desenho original, para o erro não se somar. */
    async acompanhar(primeiro: Quadro, proximo: (i: number) => Promise<Quadro>, n: number, uso: Uso, aviso: (i: number) => void): Promise<number> {
      const c = caixaDe(pol, 26, primeiro.largura, primeiro.altura), perto = (x: number, y: number) => x >= c.x && y >= c.y && x < c.x + c.w && y < c.y + c.h;
      let base = pontosFortes(primeiro, uso === 'apagar' ? perto : (x, y) => dentroDe(pol, x, y), 28, 3);
      if (base.length < 5) base = pontosFortes(primeiro, perto, 28, 3);
      trilha = [PARADA];
      if (!base.length) return 0;
      let antes = primeiro, vivos = base;
      for (let i = 1; i < n; i++) {
        const agora = await proximo(i), s = trilha[i - 1], de: Ponto[] = [], para: Ponto[] = [];
        for (const p of vivos) { const o = mover(s, p); if (o.x < 2 || o.y < 2 || o.x > agora.largura - 3 || o.y > agora.altura - 3) continue; const r = seguir(antes, agora, o); if (r.confianca > 0.6) { de.push(p); para.push({ x: r.x, y: r.y }); } }
        const e = de.length >= Math.max(1, Math.min(3, base.length)) ? estimar(de, para, 2) : null;
        if (!e || (base.length > 3 && e.acordo < 0.35)) return i;
        trilha.push(e.s);
        antes = agora;
        vivos = base;
        if (i % 5 === 0) aviso(i);
      }
      return 0;
    },

    /** Guarda o remendo feito no primeiro quadro, que depois acompanha a máscara. */
    prepararRemendo(quadro: ImageData) {
      const W = quadro.width, H = quadro.height, c = caixaDe(pol, 74, W, H), d = new Uint8ClampedArray(c.w * c.h * 4), b = new Uint8Array(c.w * c.h);
      const a = alfaDe(pol, c, 0);
      for (let y = 0; y < c.h; y++) d.set(quadro.data.subarray(((c.y + y) * W + c.x) * 4, ((c.y + y) * W + c.x + c.w) * 4), y * c.w * 4);
      const F = 4;
      for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (a[y * c.w + x] > 0.05) for (let j = -F; j <= F; j++) for (let i = -F; i <= F; i++) { const X = x + i, Y = y + j; if (i * i + j * j <= F * F && X >= 0 && Y >= 0 && X < c.w && Y < c.h) b[Y * c.w + X] = 1; }
      const cheio = preencher(d, c.w, c.h, b), rgb = new Float32Array(c.w * c.h * 3);
      for (let k = 0; k < c.w * c.h; k++) for (let q = 0; q < 3; q++) rgb[k * 3 + q] = cheio[k * 4 + q];
      limpo = { caixa: c, rgb };
    },
    get temRemendo() { return !!limpo; },

    apagar(img: ImageData, quadro: number) {
      const s = em(quadro);
      if (!s || !limpo || !fechada) return;
      const W = img.width, H = img.height, agora = pol.map((p) => mover(s, p)), c = caixaDe(agora, 14, W, H);
      if (!c.w || !c.h) return;
      const alfa = alfaDe(agora, c, 0), volta = inverter(s), r = new Float32Array(c.w * c.h * 3), atual = new Uint8ClampedArray(c.w * c.h * 4), m = new Uint8Array(c.w * c.h), o = limpo.caixa;
      for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
        const p = mover(volta, { x: c.x + x, y: c.y + y }), k = y * c.w + x, i = ((c.y + y) * W + c.x + x) * 4, u = Math.max(0, Math.min(o.w - 1.001, p.x - o.x)), v = Math.max(0, Math.min(o.h - 1.001, p.y - o.y)), u0 = Math.floor(u), v0 = Math.floor(v), fu = u - u0, fv = v - v0, b = (v0 * o.w + u0) * 3;
        for (let q = 0; q < 3; q++) { r[k * 3 + q] = (limpo.rgb[b + q] * (1 - fu) + limpo.rgb[b + 3 + q] * fu) * (1 - fv) + (limpo.rgb[b + o.w * 3 + q] * (1 - fu) + limpo.rgb[b + o.w * 3 + 3 + q] * fu) * fv; atual[k * 4 + q] = img.data[i + q]; }
      }
      const F = 3;
      for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (alfa[y * c.w + x] > 0.05) for (let j = -F; j <= F; j++) for (let i = -F; i <= F; i++) { const X = x + i, Y = y + j; if (X > 0 && Y > 0 && X < c.w - 1 && Y < c.h - 1) m[Y * c.w + X] = 1; }
      const pronto = costurar(r, atual, m, c.w, c.h);
      for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const k = y * c.w + x; if (m[k]) { const i = ((c.y + y) * W + c.x + x) * 4; for (let q = 0; q < 3; q++) img.data[i + q] = pronto[k * 3 + q]; } }
    },

    ajustar(img: ImageData, quadro: number, op: Opcoes) {
      const s = em(quadro);
      if (!s || !fechada || op.uso === 'apagar') return;
      const W = img.width, H = img.height, agora = pol.map((p) => mover(s, p)), c = op.inverter ? { x: 0, y: 0, w: W, h: H } : caixaDe(agora, op.borda + 2, W, H), d = img.data;
      if (!c.w || !c.h) return;
      const alfa = alfaDe(agora, c, op.borda);
      let borrado: Float32Array | null = null;
      if (op.uso === 'desfocar') {
        const f = new Float32Array(c.w * c.h * 3);
        for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) for (let q = 0; q < 3; q++) f[(y * c.w + x) * 3 + q] = d[((c.y + y) * W + c.x + x) * 4 + q];
        borrado = borrar(f, c.w, c.h, 3, op.desfoque);
      }
      const ganho = 2 ** op.luz, q = op.temperatura * 0.16;
      for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
        const k = y * c.w + x, a = op.inverter ? 1 - alfa[k] : alfa[k];
        if (a <= 0.002) continue;
        const i = ((c.y + y) * W + c.x + x) * 4;
        let n: number[];
        if (borrado) n = [borrado[k * 3], borrado[k * 3 + 1], borrado[k * 3 + 2]];
        else { const v = [d[i] * ganho * (1 + q), d[i + 1] * ganho, d[i + 2] * ganho * (1 - q)], l = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; n = v.map((z) => l + (z - l) * op.saturacao); }
        for (let z = 0; z < 3; z++) d[i + z] += (n[z] - d[i + z]) * a;
      }
    },
  };
}
