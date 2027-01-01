import { trackPoint, type Rastro } from 'cor-cinema';

export interface Ponto { x: number; y: number }
/** Em cima à esquerda, em cima à direita, embaixo à direita, embaixo à esquerda. */
export type Cantos = [Ponto, Ponto, Ponto, Ponto];
type Quadro = Parameters<typeof trackPoint>[0];
export interface Pixels { dados: Uint8ClampedArray; largura: number; altura: number }

const vira = (a: Ponto, b: Ponto, c: Ponto) => (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);

/** Um quadrilátero só serve se nenhum lado cruza o outro e todos os cantos viram para o mesmo lado. */
export const convexo = (q: Cantos) => q.every((_, i) => vira(q[i], q[(i + 1) % 4], q[(i + 2) % 4]) > 4);

/** Matriz que leva a posição de 0 a 1 dentro da tela para o lugar dela no quadro. */
export function paraFora([a, b, c, d]: Cantos): number[] {
  const dx1 = b.x - c.x, dx2 = d.x - c.x, dx3 = a.x - b.x + c.x - d.x, dy1 = b.y - c.y, dy2 = d.y - c.y, dy3 = a.y - b.y + c.y - d.y;
  const det = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / det, h = (dx1 * dy3 - dx3 * dy1) / det;
  return [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y, g, h, 1];
}

/** A matriz contrária: de um ponto do quadro para a posição de 0 a 1 dentro da tela. */
export function paraDentro(cantos: Cantos): number[] {
  const m = paraFora(cantos);
  return [
    m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
    m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
    m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
  ];
}

export function aplicar(m: number[], x: number, y: number): Ponto {
  const w = m[6] * x + m[7] * y + m[8];
  return { x: (m[0] * x + m[1] * y + m[2]) / w, y: (m[3] * x + m[4] * y + m[5]) / w };
}

const lado = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.y - b.y);
export const tamanho = ([a, b, c, d]: Cantos) => ({ largura: Math.max(lado(a, b), lado(d, c)), altura: Math.max(lado(a, d), lado(b, c)) });

/** Põe a imagem dentro dos quatro cantos, em perspectiva. Com `reflexos`, soma a luz que já estava na tela. */
export function inserir(destino: Pixels, imagem: Pixels, cantos: Cantos, { brilho = 1, reflexos = false } = {}) {
  const { dados: d, largura: W, altura: H } = destino, { dados: s, largura: w, altura: h } = imagem;
  if (!convexo(cantos)) return;
  const m = paraDentro(cantos), xs = cantos.map((p) => p.x), ys = cantos.map((p) => p.y);
  const lados = cantos.map((a, i) => { const b = cantos[(i + 1) % 4], n = lado(a, b); return [-(b.y - a.y) / n, (b.x - a.x) / n, ((b.y - a.y) * a.x - (b.x - a.x) * a.y) / n]; });
  const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 1), x1 = Math.min(W - 1, Math.ceil(Math.max(...xs)) + 1), y0 = Math.max(0, Math.floor(Math.min(...ys)) - 1), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)) + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    let dentro = 1;
    for (const [nx, ny, c] of lados) dentro = Math.min(dentro, nx * x + ny * y + c + 0.5);
    if (dentro <= 0) continue;
    const k = m[6] * x + m[7] * y + m[8];
    const u = Math.max(0, Math.min(w - 1, ((m[0] * x + m[1] * y + m[2]) / k) * w - 0.5)), v = Math.max(0, Math.min(h - 1, ((m[3] * x + m[4] * y + m[5]) / k) * h - 0.5));
    const u0 = Math.floor(u), v0 = Math.floor(v), fu = u - u0, fv = v - v0, u1 = Math.min(w - 1, u0 + 1), v1 = Math.min(h - 1, v0 + 1), o = (y * W + x) * 4;
    for (let c = 0; c < 3; c++) {
      const cima = s[(v0 * w + u0) * 4 + c] * (1 - fu) + s[(v0 * w + u1) * 4 + c] * fu, baixo = s[(v1 * w + u0) * 4 + c] * (1 - fu) + s[(v1 * w + u1) * 4 + c] * fu;
      const novo = Math.min(255, (cima * (1 - fv) + baixo * fv) * brilho), antes = d[o + c];
      d[o + c] = antes * (1 - dentro) + (reflexos ? 255 - ((255 - novo) * (255 - antes)) / 255 : novo) * dentro;
    }
  }
}

/** Rastreia um ponto sem perder a fração de pixel que o modelo arredonda. */
export function seguir(a: Quadro, b: Quadro, p: Ponto): Rastro {
  const r = trackPoint(a, b, p.x, p.y, { janela: 9, busca: 28 });
  return r.confianca ? { ...r, x: r.x + p.x - Math.round(p.x), y: r.y + p.y - Math.round(p.y) } : r;
}

/** Onde o canto `i` deve estar, se ele andou junto com os outros três. */
function deduzir(antes: Cantos, agora: Cantos, i: number): Ponto {
  const [p, q, s] = [1, 2, 3].map((k) => (i + k) % 4), o = antes[i], A = antes[p], B = antes[q], C = antes[s];
  const det = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y), u = ((o.x - A.x) * (C.y - A.y) - (C.x - A.x) * (o.y - A.y)) / det, v = ((B.x - A.x) * (o.y - A.y) - (o.x - A.x) * (B.y - A.y)) / det;
  return { x: agora[p].x + u * (agora[q].x - agora[p].x) + v * (agora[s].x - agora[p].x), y: agora[p].y + u * (agora[q].y - agora[p].y) + v * (agora[s].y - agora[p].y) };
}

const RAIO = 14, LADO = 2 * RAIO + 1;
/** Redesenha o entorno do canto do primeiro quadro na perspectiva de agora e acerta a posição por ele, para o erro não se somar. */
function conferir(base: Base, atual: Quadro, cantos: Cantos, i: number): Rastro {
  const p = cantos[i], px = Math.round(p.x), py = Math.round(p.y), { cinza, largura: W, altura: H } = base.quadro;
  const nada = { x: p.x, y: p.y, confianca: 0 }, dentro = paraDentro(cantos), fora = paraFora(base.cantos);
  if (px < RAIO || py < RAIO || px + RAIO >= W || py + RAIO >= H) return nada;
  const modelo = new Float32Array(LADO * LADO), perto = new Float32Array(LADO * LADO);
  for (let y = -RAIO; y <= RAIO; y++) for (let x = -RAIO; x <= RAIO; x++) {
    const k = (y + RAIO) * LADO + x + RAIO, t = aplicar(dentro, px + x, py + y), o = aplicar(fora, t.x, t.y);
    perto[k] = atual.cinza[(py + y) * W + px + x];
    if (!(o.x >= 0 && o.y >= 0 && o.x < W - 1 && o.y < H - 1)) return nada;
    const x0 = Math.floor(o.x), y0 = Math.floor(o.y), fx = o.x - x0, fy = o.y - y0, b = y0 * W + x0;
    modelo[k] = (cinza[b] * (1 - fx) + cinza[b + 1] * fx) * (1 - fy) + (cinza[b + W] * (1 - fx) + cinza[b + W + 1] * fx) * fy;
  }
  const r = trackPoint({ cinza: modelo, largura: LADO, altura: LADO }, { cinza: perto, largura: LADO, altura: LADO }, RAIO, RAIO, { janela: 9, busca: 5 });
  return { x: p.x + r.x - RAIO, y: p.y + r.y - RAIO, confianca: r.confianca };
}

export interface Base { quadro: Quadro; cantos: Cantos }

/** Um canto coberto ou fora do quadro é deduzido dos outros três. Com dois perdidos, devolve null. */
export function seguirCantos(anterior: Quadro, atual: Quadro, cantos: Cantos, base: Base = { quadro: anterior, cantos }, minimo = 0.6): { cantos: Cantos; confianca: number } | null {
  const r = cantos.map((p) => seguir(anterior, atual, p)), novos = r.map(({ x, y }) => ({ x, y })) as Cantos;
  const ruins = new Set(r.flatMap((x, i) => (x.confianca < minimo ? [i] : [])));
  const conf = r.map((x) => x.confianca);
  if (!ruins.size && lado(deduzir(cantos, novos, 0), novos[0]) > 3) ruins.add(conf.indexOf(Math.min(...conf)));
  if (ruins.size > 1) return null;
  for (const i of ruins) novos[i] = deduzir(cantos, novos, i);
  if (!convexo(novos)) return null;
  const certos = novos.map((_, i) => conferir(base, atual, novos, i));
  certos.forEach((c, i) => { if (c.confianca >= (ruins.has(i) ? 0.85 : minimo)) { novos[i] = { x: c.x, y: c.y }; conf[i] = c.confianca; ruins.delete(i); } });
  if (!convexo(novos)) return null;
  const bons = conf.filter((_, i) => !ruins.has(i));
  return { cantos: novos, confianca: bons.reduce((a, c) => a + c, 0) / bons.length };
}
