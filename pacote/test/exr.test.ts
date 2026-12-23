import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readExr, ExrNaoSuportado } from '../src/index.js';

const ref = JSON.parse(readFileSync(new URL('./fixtures/exr-esperado.json', import.meta.url), 'utf8'));
const abrir = (n: string) => { const b = readFileSync(new URL(`./fixtures/${n}.exr`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

for (const comp of ['none', 'rle', 'zips', 'zip']) for (const tipo of ['half', 'float']) {
  test(`lê EXR ${tipo} com compressão ${comp} igual à biblioteca OpenEXR`, async () => {
    const img = await readExr(abrir(`${comp}-${tipo}`));
    assert.equal(img.largura, ref.largura); assert.equal(img.altura, ref.altura);
    for (const c of ['R', 'G', 'B']) {
      const esperado = ref.esperado[tipo][c], lido = Array.from(img.canais[c]).filter((_, i) => i % ref.passo === 0);
      assert.deepEqual(lido.map((x) => Math.fround(x)), esperado.map((x: number) => Math.fround(x)));
    }
    if (tipo === 'half') assert.equal(img.canais.A[5], 1);
  });
}

test('avisa quando a compressão não é suportada', async () => {
  await assert.rejects(readExr(abrir('piz-half')), ExrNaoSuportado);
});
