import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURVAS, ESPACOS, idLogC3, criarConversao, converter, comprimirAltasLuzes, type Rgb } from '../src/index.ts';

const ref = JSON.parse(readFileSync(new URL('../validacao/referencia-ocio.json', import.meta.url), 'utf8'));

function erroRelativo(de: string, para: string, entrada: Rgb[], saida: Rgb[]) {
  const f = criarConversao(de, para);
  let max = 0;
  entrada.forEach((p, i) => f(p).forEach((v, c) => { max = Math.max(max, Math.abs(v - saida[i][c]) / Math.max(1e-2, Math.abs(saida[i][c]))); }));
  return max;
}

for (const [espaco, { entrada, saida }] of Object.entries(ref.camera_para_aces) as [string, { entrada: Rgb[]; saida: Rgb[] }][]) {
  test(`${espaco} → ACES2065-1 bate com o OpenColorIO (erro < 0,2%)`, () => {
    assert.ok(erroRelativo(espaco, 'aces2065-1', entrada, saida) < 2e-3);
  });
}

for (const [espaco, { entrada, saida }] of Object.entries(ref.aces_para_tela) as [string, { entrada: Rgb[]; saida: Rgb[] }][]) {
  test(`ACES2065-1 → ${espaco} bate com o OpenColorIO (erro < 0,1%)`, () => {
    assert.ok(erroRelativo('aces2065-1', espaco, entrada, saida) < 1e-3);
  });
}

for (const [curva, { entrada, saida }] of Object.entries(ref.curvas) as [string, { entrada: number[]; saida: number[] }][]) {
  test(`curva ${curva} bate com o OpenColorIO em toda a rampa (erro < 0,001%)`, () => {
    entrada.forEach((v, i) => {
      const o = CURVAS[curva].paraLinear(v);
      assert.ok(Math.abs(o - saida[i]) / Math.max(1e-2, Math.abs(saida[i])) < 1e-5, `${v}: ${o} x ${saida[i]}`);
    });
  });
}

test('Canon Log 3 e Apple Log: valores de referência, emendas contínuas e negativos', () => {
  const perto = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, `${a} x ${b}`);
  const { clog3, applelog } = CURVAS;
  for (const [x, v] of [[-0.05, 0.03123972], [0, 0.12512219], [0.18, 0.34338937], [0.9, 0.56447358]]) perto(clog3.deLinear(x), v);
  for (const [x, v] of [[0, 0.15047645], [0.18, 0.48827246], [0.9, 0.6816868]]) perto(applelog.deLinear(x), v);
  for (const x of [-0.0126, 0.0126]) perto(clog3.deLinear(x - 1e-9), clog3.deLinear(x + 1e-9));
  perto(applelog.deLinear(0.01 - 1e-9), applelog.deLinear(0.01 + 1e-9));
  for (const x of [-0.05, -0.01, -0.001]) for (const c of [clog3, applelog]) perto(c.paraLinear(c.deLinear(x)), x);
  assert.equal(applelog.deLinear(-0.1), 0);
  assert.equal(applelog.paraLinear(-0.1), applelog.paraLinear(0));
});

test('toda curva log volta ao mesmo valor (ida e volta)', () => {
  for (const c of Object.values(CURVAS))
    for (const x of [0.001, 0.01, 0.18, 0.5, 1, 4]) {
      const y = c.paraLinear(c.deLinear(x));
      assert.ok(Math.abs(y - x) / x < 1e-5, `${c.id} em ${x}: ${y}`);
    }
});

test('cinza médio: 18% em linear vira os valores publicados de cada câmera', () => {
  assert.ok(Math.abs(CURVAS.logc3.deLinear(0.18) - 0.391) < 1e-3);
  assert.ok(Math.abs(CURVAS.logc4.deLinear(0.18) - 0.2784) < 1e-3);
  assert.ok(Math.abs(CURVAS.slog3.deLinear(0.18) - 420 / 1023) < 1e-6);
  assert.ok(Math.abs(CURVAS.acescct.deLinear(0.18) - 0.4135) < 1e-3);
});

test('todo espaço converte para qualquer outro e volta', () => {
  const ids = Object.keys(ESPACOS);
  for (const a of ids) for (const b of ['aces2065-1', 'rec709-g24', 'acescct']) {
    const ida = converter([0.42, 0.38, 0.3], a, b), volta = converter(ida, b, a);
    if (ESPACOS[b].tipo === 'tela' && ida.some((v) => v <= 0 || v >= 1)) continue;
    volta.forEach((v, c) => assert.ok(Math.abs(v - [0.42, 0.38, 0.3][c]) < 1e-4, `${a} → ${b}`));
  }
});

test('espaço desconhecido dá erro claro', () => {
  assert.throws(() => converter([0, 0, 0], 'filme-x', 'srgb'), /desconhecido/);
});

test('altas luzes suaves: igual abaixo do joelho, nunca passa do branco e mantém a ordem', () => {
  assert.equal(comprimirAltasLuzes(0.5), 0.5);
  let anterior = 0;
  for (let v = 0; v < 20; v += 0.05) { const c = comprimirAltasLuzes(v); assert.ok(c < 1 && c >= anterior); anterior = c; }
  const cortado = converter([0.9, 0.85, 0.8], 'arri-logc4-awg4', 'rec709-g24');
  const suave = converter([0.9, 0.85, 0.8], 'arri-logc4-awg4', 'rec709-g24', { altasLuzes: 'suave' });
  assert.ok(cortado.some((v) => v >= 1) && suave.every((v) => v < 1));
  assert.ok(suave[0] > suave[1] && suave[1] > suave[2]);
});

test('LogC3 em cada EI bate com a biblioteca colour-science, e o cinza médio fica perto de 0,391 em todos', () => {
  const ref = JSON.parse(readFileSync(new URL('../validacao/referencia-logc3-ei.json', import.meta.url), 'utf8')) as { entrada: number[]; saida: Record<string, number[]> };
  assert.equal(Object.keys(ref.saida).length, 11);
  for (const [ei, saida] of Object.entries(ref.saida)) {
    const c = CURVAS[idLogC3(+ei)];
    ref.entrada.forEach((x, i) => assert.ok(Math.abs(c.deLinear(x) - saida[i]) < 1e-9, `EI ${ei} em ${x}`));
    for (const v of [0.05, 0.12, 0.3, 0.6, 0.95]) assert.ok(Math.abs(c.deLinear(c.paraLinear(v)) - v) < 1e-9);
    assert.ok(Math.abs(c.deLinear(0.18) - 0.391) < 1e-3);
  }
});
