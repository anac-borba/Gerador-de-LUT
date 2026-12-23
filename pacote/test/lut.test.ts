import test from 'node:test';
import assert from 'node:assert/strict';
import { rgbToLab, labToRgb, identityLut, toCube, parseCube, to3dl, parse3dl, applyLut, generateLut, rgbParaLab } from '../src/index.ts';

test('branco puro vira L = 100 e volta igual; nomes em português continuam', () => {
  const [L, a, b] = rgbToLab(1, 1, 1);
  assert.ok(Math.abs(L - 100) < 0.01 && Math.abs(a) < 0.01 && Math.abs(b) < 0.01);
  labToRgb(L, a, b).forEach((v) => assert.ok(Math.abs(v - 1) < 1e-3));
  assert.equal(rgbParaLab, rgbToLab);
});

const quente = generateLut((r, g, b) => [Math.min(1, r * 1.1), g, b * 0.9], 17);

test('.cube: escrever, ler e aplicar', () => {
  const lida = parseCube(toCube(quente, 'quente'));
  assert.equal(lida.tamanho, 17);
  const [r, , b] = applyLut(lida, 0.5, 0.5, 0.5);
  assert.ok(Math.abs(r - 0.55) < 1e-3 && Math.abs(b - 0.45) < 1e-3);
});

test('.3dl: escrever e ler preserva a LUT (12 bits)', () => {
  const lida = parse3dl(to3dl(quente));
  assert.equal(lida.tamanho, 17);
  for (let i = 0; i < lida.dados.length; i++) assert.ok(Math.abs(lida.dados[i] - Math.min(1, quente.dados[i])) < 1 / 4095 + 1e-6);
});

test('tetraédrica e trilinear são exatas numa LUT identidade e parecidas numa LUT curva', () => {
  for (const modo of ['trilinear', 'tetraedrica'] as const) {
    const [r, g, b] = applyLut(identityLut(9), 0.3, 0.6, 0.9, modo);
    assert.ok(Math.abs(r - 0.3) < 1e-6 && Math.abs(g - 0.6) < 1e-6 && Math.abs(b - 0.9) < 1e-6);
  }
  const curva = generateLut((r, g, b) => [r * r, Math.sqrt(g), (r + g + b) / 3], 9);
  const a = applyLut(curva, 0.37, 0.52, 0.81, 'trilinear'), t = applyLut(curva, 0.37, 0.52, 0.81, 'tetraedrica');
  a.forEach((v, c) => assert.ok(Math.abs(v - t[c]) < 0.02));
});

test('tetraédrica preserva os neutros (o cinza não ganha cor)', () => {
  const lut = generateLut((r, g, b) => [r ** 1.2, g ** 1.2, b ** 1.2], 17);
  const [r, g, b] = applyLut(lut, 0.437, 0.437, 0.437, 'tetraedrica');
  assert.ok(Math.abs(r - g) < 1e-7 && Math.abs(g - b) < 1e-7);
});

test('arquivos inválidos dão erro', () => {
  assert.throws(() => parseCube('LUT_1D_SIZE 4\n0 0 0'), /1D/);
  assert.throws(() => parseCube('LUT_3D_SIZE 2\n0 0 0'), /inválido/);
  assert.throws(() => parse3dl('0 512 1023\n0 0 0'), /inválido/);
});
