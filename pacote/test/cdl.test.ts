import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCdl, toCc, toCdlXml, parseCdl, fitCdl, cdlToFunction, CDL_NEUTRA, type Cdl } from '../src/index.ts';

const look: Cdl = { slope: [1.1, 1, 0.9], offset: [0.02, 0, -0.01], power: [0.95, 1, 1.05], saturacao: 0.85 };

test('CDL neutra não muda nada', () => {
  assert.deepEqual(applyCdl(CDL_NEUTRA, [0.2, 0.5, 0.8]).map((v) => +v.toFixed(9)), [0.2, 0.5, 0.8]);
});

test('fórmula ASC: (entrada × slope + offset)^power e saturação pela luma Rec.709', () => {
  const [r] = applyCdl({ ...look, saturacao: 1 }, [0.5, 0.5, 0.5]);
  assert.ok(Math.abs(r - Math.pow(0.5 * 1.1 + 0.02, 0.95)) < 1e-9);
  const cinza = applyCdl({ ...CDL_NEUTRA, saturacao: 0 }, [0.9, 0.2, 0.1]);
  assert.ok(Math.abs(cinza[0] - cinza[1]) < 1e-12 && Math.abs(cinza[1] - cinza[2]) < 1e-12);
});

test('.cc e .cdl em XML: escrever e ler de volta', () => {
  const cc = toCc(look, 'plano-12', 'Noite azul');
  assert.match(cc, /xmlns="urn:ASC:CDL:v1.01"/);
  assert.deepEqual(parseCdl(cc)[0], { id: 'plano-12', cdl: look });
  const lista = parseCdl(toCdlXml([{ id: 'a', cdl: look }, { id: 'b', cdl: CDL_NEUTRA }]));
  assert.deepEqual(lista.map((x) => x.id), ['a', 'b']);
});

test('ajustar uma CDL a um look recupera os valores', () => {
  const { cdl, erroMedio } = fitCdl(cdlToFunction(look));
  assert.ok(erroMedio < 0.005, `erro ${erroMedio}`);
  cdl.slope.forEach((v, c) => assert.ok(Math.abs(v - look.slope[c]) < 0.03));
  assert.ok(Math.abs(cdl.saturacao - look.saturacao) < 0.03);
});

test('XML sem correção dá erro', () => {
  assert.throws(() => parseCdl('<x/>'), /Nenhum/);
});
