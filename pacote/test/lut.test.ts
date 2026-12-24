import test from 'node:test';
import assert from 'node:assert/strict';
import { rgbToLab, labToRgb, identityLut, toCube, parseCube, to3dl, parse3dl, applyLut, generateLut, rgbParaLab, toDctl, withoutDomain } from '../src/index.ts';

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

test('.cube com domínio: DOMAIN_MIN, DOMAIN_MAX e LUT_3D_INPUT_RANGE valem para a entrada', () => {
  const eixo = [0, 0.5, 1], cores = eixo.flatMap((b) => eixo.flatMap((g) => eixo.map((r) => `${r} ${g} ${b}`))).join('\n');
  const lut = parseCube(`LUT_3D_SIZE 3\nDOMAIN_MIN -0.5 0 0\nDOMAIN_MAX 1.5 2 4\n${cores}`);
  const perto = (a: number[], b: number[]) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `${a} x ${b}`));
  for (const modo of ['trilinear', 'tetraedrica'] as const) {
    perto(applyLut(lut, 0.5, 0.5, 1, modo), [0.5, 0.25, 0.25]);
    perto(applyLut(lut, -1, 2, 8, modo), [0, 1, 1]);
  }
  perto(applyLut(parseCube(toCube(lut)), 0.3, 0.7, 0.9), applyLut(lut, 0.3, 0.7, 0.9));
  const em3dl = applyLut(parse3dl(to3dl(lut)), 0.5, 0.5, 1);
  [0.5, 0.25, 0.25].forEach((v, i) => assert.ok(Math.abs(em3dl[i] - v) < 1 / 4095));
  perto(applyLut(parseCube(`LUT_3D_SIZE 3\nLUT_3D_INPUT_RANGE 0 2\n${cores}`), 1, 0.5, 2), [0.5, 0.25, 1]);
  assert.equal(parseCube(toCube(identityLut(3))).dominio, undefined);
  perto(applyLut(parseCube(`lut_3d_size 3\ndomain_max 2 2 2\n${cores}`), 1, 0.5, 2), [0.5, 0.25, 1]);
  assert.equal(toDctl('srgb', 'srgb', { lut }), toDctl('srgb', 'srgb', { lut: withoutDomain(lut) }));
  perto(applyLut(withoutDomain(lut), 0.5, 0.5, 1), [0.5, 0.25, 0.25]);
  assert.throws(() => parseCube(`LUT_3D_SIZE 3\nDOMAIN_MAX 0 1 1\n${cores}`), /inválido/);
});
