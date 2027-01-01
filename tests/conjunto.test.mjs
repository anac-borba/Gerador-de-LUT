import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const { outputFiles } = await build({ entryPoints: ['src/conjunto.ts'], bundle: true, write: false, format: 'esm', alias: { 'cor-cinema': './pacote/src/index.ts' } });
const C = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

test('aponta só o quadro que foge do conjunto, e diz por quê', () => {
  const s = C.comparar([[40, 2, 5], [42, 1, 6], [38, 2, 4], [41, 3, 30], [39, 2, 5]]);
  assert.deepEqual(s.map((x) => x.destoa), [false, false, false, true, false]);
  assert.deepEqual(s[3].motivos, ['quente']);
  assert.deepEqual(C.comparar([[40, 0, 0], [41, 0, 0], [12, 0, -14]])[2].motivos, ['escuro', 'frio']);
});

test('um conjunto parecido não tem destaque, e dois quadros não formam conjunto', () => {
  assert.ok(C.comparar([[40, 2, 5], [44, 1, 8], [37, 2, 3]]).every((x) => !x.destoa));
  assert.ok(C.comparar([[10, 0, 0], [90, 0, 0]]).every((x) => !x.destoa));
  assert.deepEqual(C.comparar([]), []);
});

test('as tarjas pretas não escurecem a média', () => {
  const px = (n, v) => Array.from({ length: n }, () => [v, v, v, 255]).flat();
  const limpo = C.corMedia(px(100, 128)), comTarja = C.corMedia([...px(60, 0), ...px(100, 128)]);
  assert.ok(Math.abs(limpo[0] - comTarja[0]) < 1e-9);
  assert.ok(C.corMedia(px(10, 0))[0] < 1);
});
