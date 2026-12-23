import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import cor, { rgbToLab, labToRgb, identityLut, toCube, parseCube, applyLut, generateLut } from './index.mjs';

const require = createRequire(import.meta.url);

test('o pacote funciona com require e com import', () => {
  const cjs = require('./index.js');
  assert.equal(typeof cjs.rgbToLab, 'function');
  assert.equal(typeof cjs.rgbParaLab, 'function');
  assert.equal(cor.parseCube, parseCube);
});

test("branco puro vira L = 100 (a e b perto de 0: a matriz usa 4 casas) e volta igual", () => {
  const [L, a, b] = rgbToLab(1, 1, 1);
  assert.ok(Math.abs(L - 100) < 0.01 && Math.abs(a) < 0.05 && Math.abs(b) < 0.05);
  const rgb = labToRgb(L, a, b);
  rgb.forEach((v) => assert.ok(Math.abs(v - 1) < 1e-3));
});

test('.cube: escrever, ler e aplicar uma LUT', () => {
  const quente = generateLut((r, g, b) => [Math.min(1, r * 1.1), g, b * 0.9], 17);
  const lida = parseCube(toCube(quente, 'quente'));
  assert.equal(lida.tamanho, 17);
  const [r, , b] = applyLut(lida, 0.5, 0.5, 0.5);
  assert.ok(Math.abs(r - 0.55) < 1e-3 && Math.abs(b - 0.45) < 1e-3);
  const [ir, ig, ib] = applyLut(identityLut(9), 0.3, 0.6, 0.9);
  assert.ok(Math.abs(ir - 0.3) < 1e-6 && Math.abs(ig - 0.6) < 1e-6 && Math.abs(ib - 0.9) < 1e-6);
});
