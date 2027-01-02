import type { Quadro } from 'cor-cinema';
import { seguir, type Ponto } from './perspectiva';

/** Mudança de posição, giro e tamanho: x' = a·x − b·y + tx, y' = b·x + a·y + ty. */
export interface Semelhanca { a: number; b: number; tx: number; ty: number }
export const PARADA: Semelhanca = { a: 1, b: 0, tx: 0, ty: 0 };
export const mover = (s: Semelhanca, p: Ponto): Ponto => ({ x: s.a * p.x - s.b * p.y + s.tx, y: s.b * p.x + s.a * p.y + s.ty });
/** Aplica `p` e depois `s`. */
export const juntar = (s: Semelhanca, p: Semelhanca): Semelhanca => ({ a: s.a * p.a - s.b * p.b, b: s.a * p.b + s.b * p.a, tx: s.a * p.tx - s.b * p.ty + s.tx, ty: s.b * p.tx + s.a * p.ty + s.ty });
export const inverter = ({ a, b, tx, ty }: Semelhanca): Semelhanca => { const d = a * a + b * b, ia = a / d, ib = -b / d; return { a: ia, b: ib, tx: -(ia * tx - ib * ty), ty: -(ib * tx + ia * ty) }; };

/** Os cantos mais fortes da região, espalhados para não ficarem todos no mesmo lugar. */
export function pontosFortes({ cinza, largura: W, altura: H }: Quadro, vale: (x: number, y: number) => boolean, max = 36, passo = 4): Ponto[] {
  const o: (Ponto & { f: number })[] = [], M = 14;
  for (let y = M; y < H - M; y += passo) for (let x = M; x < W - M; x += passo) {
    if (!vale(x, y)) continue;
    let xx = 0, yy = 0, xy = 0;
    for (let j = -3; j <= 3; j += 1) for (let i = -3; i <= 3; i += 1) { const k = (y + j) * W + x + i, gx = cinza[k + 1] - cinza[k - 1], gy = cinza[k + W] - cinza[k - W]; xx += gx * gx; yy += gy * gy; xy += gx * gy; }
    o.push({ x, y, f: (xx + yy) / 2 - Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy) });
  }
  o.sort((p, q) => q.f - p.f);
  const corte = (o[0]?.f ?? 0) * 0.004, bons: Ponto[] = [];
  for (let longe = Math.sqrt((W * H) / max) * 0.7; longe > 5 && bons.length < Math.min(max, 12); longe *= 0.6) {
    bons.length = 0;
    for (const p of o) { if (p.f <= corte || bons.length >= max) break; if (bons.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= longe)) bons.push({ x: p.x, y: p.y }); }
  }
  return bons;
}

function ajustar(de: Ponto[], para: Ponto[]): Semelhanca {
  const n = de.length, m = (v: Ponto[], k: 'x' | 'y') => v.reduce((s, p) => s + p[k], 0) / n, [x, y, u, v] = [m(de, 'x'), m(de, 'y'), m(para, 'x'), m(para, 'y')];
  let c = 0, s = 0, d = 0;
  de.forEach((p, i) => { const px = p.x - x, py = p.y - y, qx = para[i].x - u, qy = para[i].y - v; c += px * qx + py * qy; s += px * qy - py * qx; d += px * px + py * py; });
  const a = d > 1 ? c / d : 1, b = d > 1 ? s / d : 0;
  return { a, b, tx: u - a * x + b * y, ty: v - b * x - a * y };
}

/** A mudança que a maioria dos pontos confirma. Quem se move sozinho, como um ator, fica de fora. */
export function estimar(de: Ponto[], para: Ponto[], tolerancia = 1.5): { s: Semelhanca; acordo: number } | null {
  const n = de.length;
  if (n < 2) return n ? { s: { a: 1, b: 0, tx: para[0].x - de[0].x, ty: para[0].y - de[0].y }, acordo: 1 } : null;
  const dentro = (s: Semelhanca) => de.flatMap((p, i) => { const q = mover(s, p); return Math.hypot(q.x - para[i].x, q.y - para[i].y) < tolerancia ? [i] : []; });
  let melhor: number[] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (Math.hypot(de[i].x - de[j].x, de[i].y - de[j].y) < 12) continue;
    const d = dentro(ajustar([de[i], de[j]], [para[i], para[j]]));
    if (d.length > melhor.length) melhor = d;
  }
  if (melhor.length < 2) { const mx = [...de.keys()].map((i) => para[i].x - de[i].x).sort((a, b) => a - b)[n >> 1], my = [...de.keys()].map((i) => para[i].y - de[i].y).sort((a, b) => a - b)[n >> 1]; return { s: { a: 1, b: 0, tx: mx, ty: my }, acordo: 1 / n }; }
  const s = ajustar(melhor.map((i) => de[i]), melhor.map((i) => para[i]));
  return { s, acordo: melhor.length / n };
}

export function medirMudanca(antes: Quadro, agora: Quadro, pontos: Ponto[]): { s: Semelhanca; acordo: number } | null {
  const de: Ponto[] = [], para: Ponto[] = [];
  for (const p of pontos) { const r = seguir(antes, agora, p); if (r.confianca > 0.6) { de.push(p); para.push({ x: r.x, y: r.y }); } }
  return de.length < Math.max(2, pontos.length * 0.25) ? null : estimar(de, para);
}

/** Tira o tremor do caminho da câmera e guarda o movimento de propósito. Devolve a correção de cada quadro e o aumento que esconde as bordas. */
export function estabilizar(mudancas: Semelhanca[], W: number, H: number, suavidade = 18, limite = 1.15): { correcoes: Semelhanca[]; aumento: number } {
  const cx = W / 2, cy = H / 2, caminho = [[0, 0, 0, 0]];
  for (const m of mudancas) { const c = mover(m, { x: cx, y: cy }), u = caminho[caminho.length - 1]; caminho.push([u[0] + c.x - cx, u[1] + c.y - cy, u[2] + Math.atan2(m.b, m.a), u[3] + Math.log(Math.hypot(m.a, m.b))]); }
  const n = caminho.length, raio = Math.round(suavidade * 2.5), suave = caminho.map((_, i) => {
    const s = [0, 0, 0, 0];
    let t = 0;
    for (let d = -raio; d <= raio; d++) {
      const j = i + d, w = Math.exp((-d * d) / (2 * suavidade * suavidade));
      const v = j < 0 ? caminho[0].map((a, k) => 2 * a - caminho[Math.min(n - 1, -j)][k]) : j >= n ? caminho[n - 1].map((a, k) => 2 * a - caminho[Math.max(0, 2 * (n - 1) - j)][k]) : caminho[j];
      for (let k = 0; k < 4; k++) s[k] += v[k] * w;
      t += w;
    }
    return s.map((v) => v / t);
  });
  const desvios = suave.map((v, i) => v.map((x, k) => x - caminho[i][k]));
  const corrigir = (d: number[], f: number): Semelhanca => { const e = Math.exp(d[3] * f), a = e * Math.cos(d[2] * f), b = e * Math.sin(d[2] * f); return { a, b, tx: cx + d[0] * f - a * cx + b * cy, ty: cy + d[1] * f - b * cx - a * cy }; };
  const cabe = (c: Semelhanca, z: number) => { const v = inverter(c); return [[0, 0], [W, 0], [W, H], [0, H]].every(([x, y]) => { const p = mover(v, { x: cx + (x - cx) / z, y: cy + (y - cy) / z }); return p.x >= -0.5 && p.y >= -0.5 && p.x <= W + 0.5 && p.y <= H + 0.5; }); };
  /** Onde a câmera andou de propósito e depressa, corrigir tudo pediria um corte enorme. Ali a correção diminui aos poucos. */
  const forca = desvios.map((d) => { if (cabe(corrigir(d, 1), limite)) return 1; let a = 0, b = 1; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (cabe(corrigir(d, m), limite)) a = m; else b = m; } return a; });
  const R = Math.max(3, Math.round(suavidade / 2)), menor = forca.map((_, i) => Math.min(...forca.slice(Math.max(0, i - R), i + R + 1))), firme = menor.map((_, i) => { const l = menor.slice(Math.max(0, i - R), i + R + 1); return l.reduce((x, y) => x + y, 0) / l.length; });
  const correcoes = desvios.map((d, i) => corrigir(d, Math.min(firme[i], forca[i])));
  let aumento = 1;
  for (const c of correcoes) while (aumento < limite && !cabe(c, aumento)) aumento = Math.min(limite, aumento + 0.005);
  return { correcoes: correcoes.map((c) => juntar({ a: aumento, b: 0, tx: cx * (1 - aumento), ty: cy * (1 - aumento) }, c)), aumento };
}
