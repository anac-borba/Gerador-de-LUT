import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { toOtio, fromOtio, toEdl, toCc, toCcc, timecode, applyCdl, type Cdl } from '../src/index.js';

const trechos = [
  { inicio: 0, fim: 2.5, nome: 'Plano 1', notas: 'O relógio sem ponteiros', metadados: { escala: 'geral' } },
  { inicio: 2.5, fim: 6, nome: 'Plano 2' },
  { inicio: 6, fim: 7.25, nome: 'Plano 3' },
];
const cdl1: Cdl = { slope: [1.1, 1, 0.9], offset: [0.01, 0, -0.02], power: [1, 1.05, 1.1], saturacao: 0.8 };
const cdl2: Cdl = { slope: [0.9, 1.05, 1.2], offset: [-0.01, 0.02, 0], power: [1.2, 1, 0.9], saturacao: 1.1 };

test('timecode', () => {
  assert.equal(timecode(3661.5, 24), '01:01:01:12');
  assert.equal(timecode(0, 25), '00:00:00:00');
});

test('OpenTimelineIO de ida e volta', () => {
  const t = fromOtio(toOtio(trechos, { nome: 'Abertura', fps: 24, midia: { url: 'file:///filme.mp4', duracao: 7.25 } }));
  assert.equal(t.nome, 'Abertura'); assert.equal(t.fps, 24);
  assert.deepEqual(t.trechos.map((x) => [x.inicio, x.fim]), [[0, 2.5], [2.5, 6], [6, 7.25]]);
  assert.deepEqual(t.trechos[0].metadados, { escala: 'geral' });
});

test('as bibliotecas oficiais leem o .otio, o .edl e os CDLs iguais', (t) => {
  const py = spawnSync('python3', ['-c', 'import opentimelineio, PyOpenColorIO']);
  if (py.status !== 0) { t.skip('opentimelineio ou PyOpenColorIO não instalados'); return; }
  const pasta = mkdtempSync(join(tmpdir(), 'formatos-'));
  writeFileSync(join(pasta, 'cortes.otio'), toOtio(trechos, { nome: 'Abertura', fps: 24, midia: { url: 'file:///filme.mp4' } }));
  writeFileSync(join(pasta, 'cortes.edl'), toEdl(trechos, { nome: 'Abertura', fps: 24 }));
  writeFileSync(join(pasta, 'grade.cc'), toCc(cdl1, 'plano1'));
  writeFileSync(join(pasta, 'grades.ccc'), toCcc([{ id: 'plano1', cdl: cdl1 }, { id: 'plano2', cdl: cdl2 }]));
  const r = spawnSync('python3', [new URL('../validacao/conferir_formatos.py', import.meta.url).pathname, pasta], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const res = JSON.parse(r.stdout);
  assert.equal(res.otio.nome, 'Abertura');
  assert.deepEqual(res.otio.clips, [['Plano 1', 0, 2.5], ['Plano 2', 2.5, 3.5], ['Plano 3', 6, 1.25]]);
  assert.equal(res.otio.marcadores, 1);
  assert.deepEqual(res.edl.map((c: unknown[]) => [c[1], c[2]]), [[0, 2.5], [2.5, 3.5], [6, 1.25]]);
  const pontos: [number, number, number][] = [[0.1, 0.4, 0.7], [0.5, 0.5, 0.5], [0.9, 0.2, 0.3]];
  for (const [arq, cdl] of [['grade.cc', cdl1], ['grades.ccc', cdl2]] as const)
    pontos.forEach((p, i) => applyCdl(cdl, p).forEach((v, k) => assert.ok(Math.abs(v - res.cdl[arq][i][k]) < 1e-4, `${arq} ${p} ${v} x ${res.cdl[arq][i][k]}`)));
});
