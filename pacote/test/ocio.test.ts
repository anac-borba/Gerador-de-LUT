import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseOcioConfig, createProcessor, NaoSuportado, ArquivoAusente, referencedFiles, supportedColorSpaces, transformToFunction, type Rgb } from '../src/index.js';

const textoConfig = readFileSync(new URL('../validacao/studio-config.ocio', import.meta.url), 'utf8'), config = parseOcioConfig(textoConfig);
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
  assert.ok(cobertura > 0.9);
});

test('curvas puras da Canon e da Apple funcionam nos dois sentidos', () => {
  for (const [style, cinza] of [['CURVE - CANON_CLOG3_to_LINEAR', 0.34338937], ['CURVE - APPLE_LOG_to_LINEAR', 0.48827246]] as const) {
    const t = { tipo: 'BuiltinTransform', style };
    transformToFunction(t)([cinza, cinza, cinza]).forEach((v) => assert.ok(Math.abs(v - 0.18) < 1e-6));
    transformToFunction(t, true)([0.18, 0.18, 0.18]).forEach((v) => assert.ok(Math.abs(v - cinza) < 1e-6));
  }
});

test('a transformação da Canon corta o código fora de 0 a 1, como o OpenColorIO', () => {
  const t = { tipo: 'BuiltinTransform', style: 'CURVE - CANON_CLOG3_to_LINEAR' };
  assert.deepEqual(transformToFunction(t)([-0.2, 1.2, 0]), transformToFunction(t)([0, 1, 0]));
  assert.deepEqual(transformToFunction(t, true)([-0.2, 20, -0.2]), [0, 1, 0]);
});

test('avisa com clareza o que não suporta', () => {
  assert.throws(() => createProcessor(parseOcioConfig(textoConfig.replaceAll('CANON_CLOG2-CGAMUT_to_ACES2065-1', 'CAMERA_NOVA_to_ACES2065-1')), 'CanonLog2 CinemaGamut D55', 'ACES2065-1')([0.18, 0.18, 0.18]), NaoSuportado);
  const suportados = supportedColorSpaces(config);
  for (const nome of ['ARRI LogC4', 'CanonLog2 CinemaGamut D55', 'CanonLog3 CinemaGamut D55', 'Apple Log', 'Apple Log 2']) assert.ok(suportados.includes(nome), nome);
});

const PASTA = new URL('../validacao/config-luts/', import.meta.url);
const textoLuts = readFileSync(new URL('config.ocio', PASTA), 'utf8');
const NOMES = ['luts/curva.cube', 'luts/dificil.cube', 'luts/visual.cube', 'luts/filme.spi1d', 'luts/filme3.spi1d', 'luts/copia.spi3d', 'extras/resolve.cube', 'extras/planos/cena01.cube'];
const arquivos = Object.fromEntries(NOMES.map((n) => [n, readFileSync(new URL(n, PASTA), 'utf8')]));
const refLuts = JSON.parse(readFileSync(new URL('../validacao/referencia-luts.json', import.meta.url), 'utf8'));

test('FileTransform bate com o OpenColorIO: .cube, .spi1d, .spi3d, 1D, 3D, Resolve, inversa e caminhos', () => {
  const comLuts = parseOcioConfig(textoLuts, arquivos);
  assert.equal(refLuts.casos.length, 18);
  for (const c of refLuts.casos) {
    const f = createProcessor(comLuts, c.de, c.para);
    refLuts.pontos.forEach((p: Rgb, i: number) => f(p).forEach((v, k) =>
      assert.ok(Math.abs(v - c.saida[i][k]) < 1e-5, `${c.de} → ${c.para} em ${p}, canal ${k}: ${v} x ${c.saida[i][k]}`)));
  }
});

test('FileTransform: arquivo que falta, formato não lido e conteúdo errado têm erro claro', () => {
  const semLuts = parseOcioConfig(textoLuts);
  assert.throws(() => createProcessor(semLuts, 'curva 1D', 'referencia'), (e) => e instanceof ArquivoAusente && e instanceof NaoSuportado && e.arquivo === 'curva.cube');
  assert.equal(referencedFiles(semLuts).filter((r) => r.chave === undefined).length, 9);
  const comLuts = parseOcioConfig(textoLuts, arquivos);
  assert.deepEqual(new Set(referencedFiles(comLuts).map((r) => r.chave)), new Set(NOMES));
  assert.throws(() => createProcessor(parseOcioConfig(textoLuts.replaceAll('curva.cube', 'curva.csp'), arquivos), 'curva 1D', 'referencia'), /só \.cube/);
  const trocar = (nome: string, conteudo: string, espaco: string) => () => createProcessor(parseOcioConfig(textoLuts, { ...arquivos, [nome]: conteudo }), espaco, 'referencia');
  assert.throws(trocar('luts/filme.spi1d', 'Version 1\nFrom 0 1\nLength 3\nComponents 1\n{\n0\n1\n}\n', 'filme spi'), /esperava 3 linhas e encontrou 2/);
  assert.throws(trocar('luts/copia.spi3d', arquivos['luts/copia.spi3d'].replace('0 0 1 ', '0 0 0 '), 'copia spi'), /aparece duas vezes/);
  assert.throws(trocar('luts/copia.spi3d', 'LUT 3D', 'copia spi'), /falta SPILUT/);
  assert.throws(() => createProcessor(parseOcioConfig(textoLuts, { ...arquivos, 'luts/curva.cube': 'LUT_1D_SIZE 4\n0 0 0' }), 'curva 1D', 'referencia'), /luts\/curva\.cube.*esperava 4/);
});

test('a inversa de uma LUT 3D bate com a do OpenColorIO nas cores que a LUT produz', () => {
  const comLuts = parseOcioConfig(textoLuts, arquivos);
  for (const caso of refLuts.inversa_3d) {
    const f = createProcessor(comLuts, 'referencia', caso.para), ida = createProcessor(comLuts, caso.para, 'referencia');
    caso.entrada.forEach((cor: Rgb, i: number) => {
      const r = f(cor);
      ida(r).forEach((v, k) => assert.ok(Math.abs(v - cor[k]) < 2e-5, `${caso.para}: ida e volta de ${cor}`));
      r.forEach((v, k) => assert.ok(Math.abs(v - caso.saida[i][k]) < 1e-3, `${caso.para} em ${cor}, canal ${k}: ${v} x ${caso.saida[i][k]}`));
    });
  }
});

test('uma cor que a LUT 3D nunca produz volta para dentro dela', () => {
  const f = createProcessor(parseOcioConfig(textoLuts, arquivos), 'referencia', 'copia spi');
  for (const cor of [[2, 2, 2], [-1, 0.5, 0.5], [0, 1.4, 0]] as Rgb[]) for (const v of f(cor)) assert.ok(v >= 0 && v <= 1);
});

test('uma LUT 3D serve de entrada e de saída', () => {
  const comLuts = parseOcioConfig(textoLuts, arquivos);
  for (const n of ['visual linear', 'copia spi', 'curva 1D', 'filme spi']) assert.ok(supportedColorSpaces(comLuts).includes(n));
});

test('caminhos com barra invertida ou ./ encontram o arquivo', () => {
  const windows = Object.fromEntries(Object.entries(arquivos).map(([k, v]) => [`.\\${k.replaceAll('/', '\\')}`, v]));
  assert.ok(referencedFiles(parseOcioConfig(textoLuts, windows)).every((r) => r.chave));
});
