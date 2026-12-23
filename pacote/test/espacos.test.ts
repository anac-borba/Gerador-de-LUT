import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURVAS, ESPACOS, criarConversao, converter, type Rgb } from '../src/index.ts';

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
