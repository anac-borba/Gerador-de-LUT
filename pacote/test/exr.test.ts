import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readExr, ExrNaoSuportado } from '../src/index.js';

const ref = JSON.parse(readFileSync(new URL('./fixtures/exr-esperado.json', import.meta.url), 'utf8'));
const abrir = (n: string) => { const b = readFileSync(new URL(`./fixtures/${n}.exr`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

for (const comp of ['none', 'rle', 'zips', 'zip', 'piz']) for (const tipo of ['half', 'float']) {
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

for (const [nome, canais] of [['misto', ['A', 'B', 'G', 'R', 'Z', 'id']], ['16bits', ['Y']]] as const) {
  test(`lê blocos comprimidos em PIZ com os mesmos valores do ZIP (${nome})`, async () => {
    const piz = await readExr(abrir(`piz-${nome}`)), zip = await readExr(abrir(`zip-${nome}`));
    assert.equal(piz.compressao, 'PIZ');
    assert.deepEqual([piz.largura, piz.altura], [zip.largura, zip.altura]);
    assert.deepEqual(Object.keys(piz.canais), [...canais]);
    for (const c of canais) assert.deepEqual(piz.canais[c], zip.canais[c]);
  });
}

test('recusa um bloco PIZ corrompido', async () => {
  const b = abrir('piz-misto');
  new Uint8Array(b, b.byteLength - 500).fill(0xff);
  await assert.rejects(readExr(b), /corrompido/);
});

test('avisa quando a compressão não é suportada', async () => {
  const b = abrir('none-half'), bytes = new Uint8Array(b);
  const nome = 'compression\0compression\0';
  const DWAA = 8;
  bytes[Buffer.from(b).indexOf(nome, 0, 'latin1') + nome.length + 4] = DWAA;
  await assert.rejects(readExr(b), ExrNaoSuportado);
});
