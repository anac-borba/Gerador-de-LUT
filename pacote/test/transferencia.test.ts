import test from 'node:test';
import assert from 'node:assert/strict';
import { createTransfer, imageStats, labToRgb, mongeKantorovitch, rgbToLab } from '../src/index.js';

type M = [number, number, number];
const perto = (x: M, y: M, tol = 1e-6) => x.forEach((v, i) => assert.ok(Math.abs(v - y[i]) < tol, `${x} x ${y}`));
const aplicar = ([a, b, c]: M, [d, e, f]: M): M => [a * (a * d + b * e) + b * (a * e + b * f), b * (a * d + b * e) + c * (a * e + b * f), b * (b * d + c * e) + c * (b * e + c * f)];

test('Monge-Kantorovitch leva uma covariância exatamente à outra, e à própria com a identidade', () => {
  const u: M = [90, 40, 60], v: M = [30, -12, 80];
  perto(aplicar(mongeKantorovitch(u, v), u), v);
  perto(mongeKantorovitch(u, u), [1, 0, 1]);
});

function imagem(angulo: number, semente: number) {
  let s = semente;
  const sorte = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const normal = () => Math.sqrt(-2 * Math.log(sorte())) * Math.cos(2 * Math.PI * sorte());
  const data = new Uint8ClampedArray(100 * 100 * 4);
  for (let i = 0; i < data.length; i += 4) {
    const x = normal() * 9, y = normal() * 3, c = Math.cos(angulo), z = Math.sin(angulo);
    const [r, g, b] = labToRgb(55 + normal() * 6, x * c - y * z, x * z + y * c);
    data.set([r * 255, g * 255, b * 255, 255], i);
  }
  return { width: 100, height: 100, data };
}

test('a relação entre a e b da referência passa para o quadro', () => {
  const alvo = imagem(-0.7, 7), ref = imagem(0.7, 11), cor = createTransfer(imageStats(ref), imageStats(alvo));
  const data = new Uint8ClampedArray(alvo.data.length);
  for (let i = 0; i < data.length; i += 4) data.set([...cor(alvo.data[i] / 255, alvo.data[i + 1] / 255, alvo.data[i + 2] / 255).map((v) => v * 255), 255], i);
  const antes = imageStats(alvo).covariancia!, depois = imageStats({ ...alvo, data }).covariancia!, meta = imageStats(ref).covariancia!;
  assert.ok(antes[1] < 0 && meta[1] > 0);
  assert.ok(Math.abs(depois[1] - meta[1]) < 0.15 * meta[1], `${depois} x ${meta}`);
});

test('estatísticas antigas, sem covariância, continuam funcionando', () => {
  const { covariancia: _a, ...ref } = imageStats(imagem(0.7, 3)), { covariancia: _b, ...alvo } = imageStats(imagem(0, 5));
  assert.ok(createTransfer(ref, alvo)(0.5, 0.5, 0.5).every(Number.isFinite));
  assert.ok(rgbToLab(0.5, 0.5, 0.5)[0] > 50);
});

test('material quase cinza não tem os degraus dos 8 bits ampliados', () => {
  const data = new Uint8ClampedArray(100 * 100 * 4);
  for (let i = 0; i < data.length; i += 4) { const v = 80 + ((i / 4) % 100); data.set([v, v + ((i / 400) | 0) % 2, v, 255], i); }
  const alvo = { width: 100, height: 100, data }, cor = createTransfer(imageStats(imagem(0.7, 11)), imageStats(alvo));
  const degrau = (f: (r: number, g: number, b: number) => number[]) => {
    const [, a, b] = rgbToLab(...f(0.5, 0.5, 0.5) as M), [, c, d] = rgbToLab(...f(0.5, 0.5 + 1 / 255, 0.5) as M);
    return Math.hypot(a - c, b - d);
  };
  assert.ok(degrau(cor) < 1.6 * degrau((r, g, b) => [r, g, b]), `${degrau(cor)}`);
});
