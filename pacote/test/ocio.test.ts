import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseOcioConfig, createProcessor, NaoSuportado, supportedColorSpaces } from '../src/index.js';

const config = parseOcioConfig(readFileSync(new URL('../validacao/studio-config.ocio', import.meta.url), 'utf8'));
const ref = JSON.parse(readFileSync(new URL('../validacao/referencia-config.json', import.meta.url), 'utf8'));

test('lê a configuração de estúdio do ACES', () => {
  assert.equal(config.vistaPadrao, 'Un-tone-mapped');
  assert.ok(config.espacos.length > 50);
  assert.equal(config.papeis.scene_linear, 'ACEScg');
});

test('bate com o OpenColorIO em todas as conversões que suporta', () => {
  let suportados = 0, naoSuportados = 0, pior = 0, piorCaso = '';
  const motivos = new Map<string, number>();
  for (const c of ref.casos) {
    if (c.erro) continue;
    let f;
    try { f = createProcessor(config, c.de, c.para); f([0.18, 0.18, 0.18]); } catch (e) {
      if (e instanceof NaoSuportado) { naoSuportados++; motivos.set(e.motivo, (motivos.get(e.motivo) ?? 0) + 1); continue; }
      throw e;
    }
    suportados++;
    ref.pontos.forEach((p: number[], i: number) => {
      const o = f(p as [number, number, number]), e = c.saida[i];
      for (let k = 0; k < 3; k++) {
        if (!isFinite(e[k])) continue;
        const abs = Math.abs(o[k] - e[k]), erro = Math.min(abs, abs / Math.max(1e-3, Math.abs(e[k])));
        if (erro > pior) { pior = erro; piorCaso = `${c.de} → ${c.para} em ${p}: ${o[k]} x ${e[k]}`; }
      }
    });
  }
  const cobertura = suportados / (suportados + naoSuportados);
  console.log(piorCaso); console.log(`cobertura ${(cobertura * 100).toFixed(1)}% (${suportados}/${suportados + naoSuportados}), pior erro relativo ${(pior * 100).toFixed(4)}%`);
  console.log([...motivos].map(([m, n]) => `${n}× ${m}`).join('\n'));
  assert.ok(pior < 2e-3, piorCaso);
  assert.ok(cobertura > 0.7);
});

test('avisa com clareza o que não suporta', () => {
  assert.throws(() => createProcessor(config, 'ACES2065-1', 'ST2084-P3-D65 - Display')([0.18, 0.18, 0.18]), NaoSuportado);
  assert.ok(supportedColorSpaces(config).includes('ARRI LogC4'));
});
