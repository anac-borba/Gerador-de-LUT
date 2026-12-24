import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ESPACOS, criarConversao, generateLut, toDctl } from '../src/index.js';

const SHIM = `#include <math.h>
#include <stdio.h>
#define __DEVICE__ static
typedef struct { float x, y, z; } float3;
static float3 make_float3(float x, float y, float z) { float3 r = { x, y, z }; return r; }
#define _powf powf
#define _log10f log10f
#define _log2f log2f
#define _fabs fabsf
#define _sqrtf sqrtf
#define _fmaxf fmaxf
#define _fminf fminf
`;

const PONTOS = [[0.1, 0.2, 0.3], [0.391, 0.391, 0.391], [0.6, 0.45, 0.3], [0.95, 0.9, 0.85], [0.02, 0.5, 0.7], [-0.05, 0.005, 0.12]];

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

test('o DCTL calcula igual à Cor Cinema (compilado como C)', { skip: !gcc && 'sem gcc' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'dctl-'));
  const telas = Object.values(ESPACOS).filter((e) => e.tipo === 'tela').map((e) => e.id);
  const origens = Object.values(ESPACOS).filter((e) => e.tipo !== 'tela').map((e) => e.id);
  let pior = 0, caso = '';
  const casos = origens.flatMap((de) => telas.flatMap((para) => [[de, para, 'cortar'], [de, para, 'suave']] as const));
  const paraCamera = ['canon-clog3-cgamut', 'apple-log-rec2020', 'apple-log2-applewg'].map((para) => ['aces2065-1', para, 'cortar'] as const);
  for (const [de, para, altasLuzes] of [...casos, ...paraCamera]) {
    const codigo = toDctl(de, para, { altasLuzes });
    const main = `int main(void) { float p[][3] = {${PONTOS.map((p) => `{${p.join('f,')}f}`).join(',')}}; for (int i = 0; i < ${PONTOS.length}; i++) { float3 o = transform(0, 0, 0, 0, p[i][0], p[i][1], p[i][2]); printf("%.9g %.9g %.9g\\n", o.x, o.y, o.z); } return 0; }`;
    const c = join(dir, 'x.c'), bin = join(dir, 'x');
    writeFileSync(c, SHIM + codigo + main);
    execFileSync('gcc', ['-O1', '-o', bin, c, '-lm']);
    const saida = execFileSync(bin, { encoding: 'utf8' }).trim().split('\n').map((l) => l.split(' ').map(Number));
    const ref = criarConversao(de, para, { altasLuzes });
    PONTOS.forEach((p, i) => {
      const e = ref(p as [number, number, number]);
      for (let k = 0; k < 3; k++) { const d = Math.abs(saida[i][k] - e[k]) / Math.max(1, Math.abs(e[k])); if (d > pior) { pior = d; caso = `${de} → ${para} (${altasLuzes}) em ${p}`; } }
    });
  }
  assert.ok(pior < 1e-4, `${pior} em ${caso}`);
});

test('o DCTL embute a LUT do visual no formato do Resolve', () => {
  const lut = generateLut((r, g, b) => [r * 0.9, g, b * 1.1], 5);
  const t = toDctl('arri-logc4-awg4', 'rec709-g24', { altasLuzes: 'suave', lut, titulo: 'Teste' });
  assert.match(t, /^\/\/ Teste/);
  assert.match(t, /DEFINE_CUBE_LUT\(visual\)\n\{\nLUT_3D_SIZE 5\n/);
  assert.equal(t.split('\n').filter((l) => /^-?\d+\.\d{6} -?\d+\.\d{6} -?\d+\.\d{6}$/.test(l)).length, 125);
  assert.match(t, /APPLY_LUT\(_saturatef\(saida\.x\), _saturatef\(saida\.y\), _saturatef\(saida\.z\), visual\)/);
});
