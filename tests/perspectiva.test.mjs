import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const { outputFiles } = await build({ entryPoints: ['src/perspectiva.ts'], bundle: true, write: false, format: 'esm', alias: { 'cor-cinema': './pacote/src/index.ts' } });
const P = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
const torto = [{ x: 40, y: 30 }, { x: 150, y: 45 }, { x: 140, y: 120 }, { x: 30, y: 100 }];

test('a matriz leva cada canto para o canto certo da imagem', () => {
  const m = P.paraDentro(torto);
  [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => {
    const p = P.aplicar(m, torto[i].x, torto[i].y);
    assert.ok(Math.hypot(p.x - u, p.y - v) < 1e-9, `canto ${i}: ${p.x}, ${p.y}`);
  });
  const meio = P.aplicar(P.paraDentro([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 4 }, { x: 0, y: 4 }]), 5, 1);
  assert.ok(Math.abs(meio.x - 0.5) < 1e-9 && Math.abs(meio.y - 0.25) < 1e-9);
});

test('a imagem entra só dentro dos cantos, do lado certo', () => {
  const W = 200, H = 150, dados = new Uint8ClampedArray(W * H * 4).fill(100), img = new Uint8ClampedArray(20 * 10 * 4);
  for (let i = 0; i < 200; i++) img.set(i % 20 < 10 ? [255, 0, 0, 255] : [0, 0, 255, 255], i * 4);
  P.inserir({ dados, largura: W, altura: H }, { dados: img, largura: 20, altura: 10 }, torto);
  const em = (x, y) => [...dados.slice((y * W + x) * 4, (y * W + x) * 4 + 3)];
  assert.deepEqual(em(50, 70), [255, 0, 0]);
  assert.deepEqual(em(130, 80), [0, 0, 255]);
  assert.deepEqual(em(10, 10), [100, 100, 100]);
  assert.deepEqual(em(180, 75), [100, 100, 100]);
});

test('cantos cruzados não servem', () => {
  assert.ok(P.convexo(torto));
  assert.ok(!P.convexo([torto[1], torto[0], torto[2], torto[3]]));
});

const cena = (desloca, esconder = false) => {
  const W = 320, H = 200, cinza = new Float32Array(W * H).fill(0.6);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const cx = Math.max(0, Math.min(1, x - (90 + desloca) + 0.5)) * Math.max(0, Math.min(1, 210 + desloca - x + 0.5)), cy = Math.max(0, Math.min(1, y - 50 + 0.5)) * Math.max(0, Math.min(1, 130 - y + 0.5));
    cinza[y * W + x] = 0.6 - 0.5 * cx * cy;
    if (esconder && x > 190 + desloca && y > 110) cinza[y * W + x] = 0.3;
  }
  return { cinza, largura: W, altura: H };
};
const inicio = [{ x: 90, y: 50 }, { x: 210, y: 50 }, { x: 210, y: 130 }, { x: 90, y: 130 }];

test('os quatro cantos seguem a tela sem acumular erro de arredondamento', () => {
  let c = inicio;
  for (let i = 1; i <= 60; i++) c = P.seguirCantos(cena((i - 1) * 0.4), cena(i * 0.4), c, { quadro: cena(0), cantos: inicio }).cantos;
  c.forEach((p, i) => assert.ok(Math.abs(p.x - inicio[i].x - 24) < 0.6 && Math.abs(p.y - inicio[i].y) < 0.6, `canto ${i}: ${p.x}, ${p.y}`));
});

test('um canto coberto é deduzido dos outros três', () => {
  const r = P.seguirCantos(cena(0), cena(6, true), inicio);
  assert.ok(Math.abs(r.cantos[2].x - 216) < 1.5 && Math.abs(r.cantos[2].y - 130) < 1.5, JSON.stringify(r.cantos[2]));
});
