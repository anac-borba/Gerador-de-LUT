import test from 'node:test';
import assert from 'node:assert/strict';
import { frameHistogram, detectCuts, palette, averageColor } from '../src/index.ts';

function quadro(r: number, g: number, b: number, ruido = 0, semente = 1) {
  const w = 32, h = 18, data = new Uint8ClampedArray(w * h * 4);
  let s = semente;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * ruido;
  for (let i = 0; i < w * h; i++) { data[i * 4] = r + rnd(); data[i * 4 + 1] = g + rnd(); data[i * 4 + 2] = b + rnd(); data[i * 4 + 3] = 255; }
  return { width: w, height: h, data };
}

test('acha os cortes de um filme sintético e ignora o ruído e um fade', () => {
  const quadros = [];
  for (let i = 0; i < 30; i++) quadros.push(quadro(200, 120, 60, 18, i + 1));
  for (let i = 0; i < 30; i++) quadros.push(quadro(30, 60, 160, 18, i + 100));
  for (let i = 0; i < 20; i++) quadros.push(quadro(30 + i * 3, 60 + i * 2, 160 - i * 2, 6, i + 200));
  for (let i = 0; i < 25; i++) quadros.push(quadro(20, 200, 40, 18, i + 300));
  assert.deepEqual(detectCuts(quadros.map((q) => frameHistogram(q, 1))), [30, 80]);
});

test('paleta: duas cores dominantes saem na ordem do peso', () => {
  const a = quadro(220, 40, 40), b = quadro(30, 30, 200);
  const data = new Uint8ClampedArray(a.data.length * 2);
  data.set(a.data); data.set(b.data.slice(0, b.data.length / 2), a.data.length);
  data.set(a.data.slice(0, a.data.length / 2), a.data.length + b.data.length / 2);
  const p = palette({ width: 32, height: 36, data }, 2);
  assert.equal(p.length, 2);
  assert.ok(p[0].peso > p[1].peso);
  assert.equal(p[0].cor, '#dc2828');
  assert.equal(averageColor(quadro(128, 128, 128)), '#808080');
});
