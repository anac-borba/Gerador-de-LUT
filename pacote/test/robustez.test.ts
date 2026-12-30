import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import {
  ExrCorrompido, ExrNaoSuportado, exrRgb, fromOtio, generateLut, loadFromBrowser, parse3dl, parseCdl, parseCube, parseProject, readExr, saveToBrowser, createProject,
  CDL_NEUTRA, CHAVE_NAVEGADOR, CHAVE_RECUPERAR, timecode, to3dl, toCc, toCube, toEdl,
} from '../src/index.js';

const PASTA = new URL('./fixtures/', import.meta.url);
const amostras = readdirSync(PASTA).filter((n) => n.endsWith('.exr'));
const ler = (n: string) => new Uint8Array(readFileSync(new URL(n, PASTA)));
const abrir = (b: Uint8Array) => readExr(b.slice().buffer as ArrayBuffer);
const conhecido = (e: unknown) => e instanceof ExrCorrompido || e instanceof ExrNaoSuportado || (e instanceof Error && /OpenEXR|(PIZ|DWA) corrompido|compressão DWA/.test(e.message));

test('EXR cortado em qualquer ponto é recusado sem travar', async () => {
  for (const n of ['zip-half.exr', 'piz-half.exr', 'none-half.exr'])
    for (const f of [0, 0.0003, 0.001, 0.005, 0.01, 0.02, 0.05, 0.3, 0.6, 0.95, 0.999]) {
      const b = ler(n);
      await assert.rejects(abrir(b.slice(0, Math.floor(b.length * f))), conhecido, `${n} em ${f}`);
    }
});

test('EXR com bytes trocados ao acaso abre ou dá um erro conhecido', async () => {
  let x = 11;
  const sorteio = (n: number) => { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; return x % n; };
  for (const n of amostras) {
    const b = ler(n);
    for (let k = 0; k < 60; k++) {
      const c = b.slice();
      for (let i = 0; i <= sorteio(4); i++) c[sorteio(k % 2 ? Math.min(400, c.length) : c.length)] = sorteio(256);
      await abrir(c).catch((e) => assert.ok(conhecido(e), `${n}: ${e}`));
    }
  }
});

test('EXR só com luminância ou com camadas também tem cor', () => {
  const v = (n: number) => new Float32Array([n]), img = (canais: Record<string, Float32Array>) => ({ largura: 1, altura: 1, canais, compressao: 'NONE', atributos: {} });
  assert.deepEqual(exrRgb(img({ Y: v(5) })).map((c) => c[0]), [5, 5, 5]);
  assert.deepEqual(exrRgb(img({ 'beauty.B': v(3), 'beauty.G': v(2), 'beauty.R': v(1), Z: v(9) })).map((c) => c[0]), [1, 2, 3]);
  assert.throws(() => exrRgb(img({ Z: v(1) })), /canais de cor \(só Z\)/);
});

test('.3dl de 65 pontos abre; arquivo vazio é recusado', () => {
  const lut = parse3dl(to3dl(generateLut((r, g, b) => [r, g, b], 65)));
  assert.equal(lut.tamanho, 65);
  assert.ok(Math.abs(lut.dados.at(-1)! - 1) < 1e-6);
  for (const t of ['', '# nada', '0 1023\n' + '- . 0\n'.repeat(8)]) assert.throws(() => parse3dl(t), /inválido/);
});

test('.cube com valor que não é número é recusado, e o título fica numa linha só', () => {
  for (const l of ['e e e', '0 0 x', '1e999 0 0']) assert.throws(() => parseCube(`LUT_3D_SIZE 2\n${`${l}\n`.repeat(8)}`), /inválido/, l);
  const lut = generateLut((r, g, b) => [r, g, b], 2);
  assert.deepEqual(parseCube(toCube(lut, 'a"\nLUT_3D_SIZE 9')), lut);
});

test('CDL: arquivo malformado não prende a página e o id volta como foi escrito', async () => {
  const codigo = `import { workerData, parentPort } from 'node:worker_threads'; const { parseCdl } = await import(workerData); try { parseCdl('<ColorCorrection>'.repeat(200000)); } catch (e) { parentPort.postMessage(e.message); }`;
  const w = new Worker(codigo, { eval: true, workerData: new URL('../src/index.ts', import.meta.url).href, execArgv: ['--import', 'tsx', '--input-type=module'] });
  const r = await new Promise((ok) => { const t = setTimeout(() => ok('travou'), 15_000); w.on('message', (m) => { clearTimeout(t); ok(m); }); w.on('error', (e) => { clearTimeout(t); ok(String(e)); }); });
  await w.terminate();
  assert.match(String(r), /Nenhum ColorCorrection/);
  assert.equal(parseCdl(toCc(CDL_NEUTRA, 'cena "1" & <2>'))[0].id, 'cena "1" & <2>');
  assert.equal(parseCdl("<ColorCorrection id='a'></ColorCorrection>")[0].id, 'a');
});

test('projeto e linha do tempo com listas erradas dão um erro em português', () => {
  const p = (extra: object) => JSON.stringify({ formato: 'lumiere', versao: 1, titulo: 'x', ...extra });
  assert.throws(() => parseProject(p({ planos: {} })), /"planos" precisa ser uma lista/);
  assert.throws(() => parseProject(p({ planos: [null] })), /planos\[0\] não tem id/);
  assert.throws(() => parseProject(p({ looks: [null, 3] })), /looks\[1\] não tem id/);
  for (const t of ['', 'null', '3', '{}']) assert.throws(() => fromOtio(t), /OpenTimelineIO/);
  assert.deepEqual(fromOtio('{"OTIO_SCHEMA":"Timeline.1","tracks":{"children":[{"kind":"Video","children":[null,{"OTIO_SCHEMA":"Clip.2","source_range":{"duration":{"rate":0,"value":1}}}]}]}}').trechos, []);
});

test('projeto ilegível no navegador é guardado antes de ser substituído, e falta de espaço é avisada', () => {
  const m = new Map<string, string>([[CHAVE_NAVEGADOR, '{"versao": 2, "importante": true}']]);
  const g = globalThis as { localStorage?: unknown };
  g.localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { if (v.length > 1000) throw new Error('cheio'); m.set(k, v); } };
  assert.equal(loadFromBrowser(), null);
  assert.equal(m.get(CHAVE_RECUPERAR), '{"versao": 2, "importante": true}');
  assert.equal(saveToBrowser(createProject('a')), true);
  assert.equal(saveToBrowser(createProject('a'.repeat(2000))), false);
  delete g.localStorage;
  assert.equal(saveToBrowser(createProject('a')), false);
});

test('timecode em taxas quebradas usa quadros inteiros', () => {
  assert.equal(timecode(10, 23.976), '00:00:10:00');
  assert.equal(timecode(3600, 29.97), '00:59:56:12');
  assert.match(toEdl([{ inicio: 0, fim: 2.5 }], { fps: 23.976 }), /V     C        00:00:00:00 00:00:02:12 /);
});
