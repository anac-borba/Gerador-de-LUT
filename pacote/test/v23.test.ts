import { test } from 'node:test';
import assert from 'node:assert/strict';
import { falseColor, zone, exposureStats, filmLook, PELICULAS, toGray, trackPoint, chromaKey, shootingOrder, kelvinToRgb, validateProject, createProject } from '../src/index.js';

test('falsa cor: preto cortado, cinza médio, pele e estourado', () => {
  assert.equal(falseColor(0.01).nome, 'preto-cortado');
  assert.equal(falseColor(0.4).nome, 'cinza-medio');
  assert.equal(falseColor(0.54).nome, 'pele');
  assert.equal(falseColor(0.99).nome, 'estourado');
});

test('zonas: cinza 18% é a zona V, um stop acima é a VI', () => {
  const enc = (lin: number) => (lin <= 0.0031308 ? lin * 12.92 : 1.055 * Math.pow(lin, 1 / 2.4) - 0.055);
  assert.equal(zone(enc(0.18)), 5);
  assert.equal(zone(enc(0.36)), 6);
  assert.equal(zone(enc(0.045)), 3);
  assert.equal(zone(0), 0);
  assert.equal(zone(1), 7);
});

test('estatística de exposição', () => {
  const px = new Uint8ClampedArray(400 * 4);
  for (let i = 0; i < 400; i++) { const v = i < 200 ? 0 : 255; px.set([v, v, v, 255], i * 4); }
  const e = exposureStats(px, 1);
  assert.ok(Math.abs(e.media - 0.5) < 0.01 && Math.abs(e.contraste - 0.5) < 0.01);
  assert.ok(Math.abs(e.cortadoBaixo - 0.5) < 0.01 && Math.abs(e.cortadoAlto - 0.5) < 0.01);
  assert.ok(Math.abs(e.zonas.reduce((a, b) => a + b, 0) - 1) < 1e-9);
});

test('película: pretos levantados, monótona, intensidade 0 não muda nada', () => {
  for (const p of Object.values(PELICULAS)) {
    const f = filmLook(p);
    assert.ok(f(0, 0, 0)[2] >= 0);
    let ant = -1;
    for (let x = 0; x <= 1; x += 0.1) { const y = f(x, x, x)[1]; assert.ok(y >= ant - 0.02); ant = y; }
    assert.deepEqual(filmLook(p, 0)(0.3, 0.5, 0.7), [0.3, 0.5, 0.7]);
  }
  assert.ok(filmLook(PELICULAS.negativo500t)(0, 0, 0)[0] > 0.015);
});

function cena(w: number, h: number, cx: number, cy: number) {
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = 40 + 30 * Math.sin(x * 0.21) * Math.cos(y * 0.17) + (Math.hypot(x - cx, y - cy) < 6 ? 150 : 0) + ((x - cx) * (y - cy) > 0 && Math.abs(x - cx) < 10 && Math.abs(y - cy) < 10 ? 40 : 0);
    rgba.set([v, v, v, 255], (y * w + x) * 4);
  }
  return toGray(rgba, w, h);
}

test('rastreamento acompanha um ponto que se move', () => {
  const a = cena(160, 120, 60, 50), b = cena(160, 120, 71, 43);
  const r = trackPoint(a, b, 60, 50);
  assert.ok(Math.abs(r.x - 71) <= 1 && Math.abs(r.y - 43) <= 1, `${r.x},${r.y}`);
  assert.ok(r.confianca > 0.7);
});

test('fundo verde: verde some, pele e cinza ficam, derramamento reduzido', () => {
  assert.equal(chromaKey(0.1, 0.8, 0.15).alfa, 0);
  assert.equal(chromaKey(0.85, 0.6, 0.5).alfa, 1);
  assert.equal(chromaKey(0.5, 0.5, 0.5).alfa, 1);
  const borda = chromaKey(0.5, 0.65, 0.45);
  assert.ok(borda.rgb[1] < 0.6);
  assert.equal(chromaKey(0.1, 0.2, 0.9, { cor: [0, 0, 1] }).alfa, 0);
});

test('ordem de filmagem junta planos com a mesma posição de câmera e luz', () => {
  const s = shootingOrder([
    { id: 'a', posicao: [0, 1.6, 4], alvo: [0, 1.6, 0] },
    { id: 'b', posicao: [3, 1.6, 0], alvo: [0, 1.6, 0] },
    { id: 'c', posicao: [0.5, 1.5, 3.5], alvo: [0, 1.6, 0] },
    { id: 'd', posicao: [0, 1.6, 4], alvo: [0, 1.6, 0], luzes: [{ tipo: 'janela' }] },
  ]);
  assert.deepEqual(s.map((x) => x.planos), [['a', 'c'], ['b'], ['d']]);
});

test('temperatura de cor', () => {
  const t = kelvinToRgb(3200), d = kelvinToRgb(5600), c = kelvinToRgb(6500);
  assert.ok(t[0] === 1 && t[2] < 0.75);
  assert.ok(d[2] > t[2] && c[2] > 0.95);
});

test('projeto com luzes no plano continua válido', () => {
  const p = createProject('Luz');
  p.planos.push({ id: 'p1', nome: 'Plano 1', luzes: [{ id: 'l1', tipo: 'principal', angulo: 45, altura: 2, distancia: 2.5, intensidade: 1, kelvin: 3200 }] });
  assert.equal(validateProject(p).ok, true);
});
