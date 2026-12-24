import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseOcioConfig, createProcessor } from '../src/index.js';

const config = parseOcioConfig(readFileSync(new URL('../validacao/studio-config.ocio', import.meta.url), 'utf8'));
const ref = JSON.parse(readFileSync(new URL('../validacao/referencia-aces2.json', import.meta.url), 'utf8'));

test('as transformações de saída do ACES 2.0 batem com o OpenColorIO em todas as telas', () => {
  let pior = 0, piorCaso = '';
  for (const c of ref.casos) {
    const espaco = c.espaco === '<USE_DISPLAY_NAME>' ? c.tela : c.espaco;
    const f = createProcessor(config, 'ACES2065-1', espaco, {}, c.vista);
    ref.pontos.forEach((p: number[], i: number) => {
      const o = f(p as [number, number, number]), e = c.saida[i];
      for (let k = 0; k < 3; k++) {
        const abs = Math.abs(o[k] - e[k]), erro = Math.min(abs, abs / Math.max(1e-3, Math.abs(e[k])));
        if (erro > pior) { pior = erro; piorCaso = `${c.tela} / ${c.vista} em ${p}: ${o[k]} x ${e[k]}`; }
      }
    });
  }
  console.log(`${ref.casos.length} vistas, pior erro ${(pior * 100).toFixed(4)}% (${piorCaso})`);
  assert.ok(pior < 2e-3, piorCaso);
});

test('a volta desfaz a ida dentro do que a tela mostra', () => {
  const ida = createProcessor(config, 'ACES2065-1', 'sRGB - Display', {}, 'ACES 2.0 - SDR 100 nits (Rec.709)');
  const volta = createProcessor(config, 'sRGB - Display', 'ACES2065-1', {}, 'ACES 2.0 - SDR 100 nits (Rec.709)');
  for (const p of [[0.18, 0.18, 0.18], [0.4, 0.2, 0.1], [0.05, 0.1, 0.3]] as [number, number, number][]) {
    const r = ida(volta(ida(p))), o = ida(p);
    for (let k = 0; k < 3; k++) assert.ok(Math.abs(r[k] - o[k]) < 2e-3, `${p}: ${r} x ${o}`);
  }
});
