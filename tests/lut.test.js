const test = require('node:test');
const assert = require('node:assert/strict');
const Lut = require('../lut.js');
const perto = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

function imagem(fn, w = 64, h = 64) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, g, b] = fn(x / (w - 1), y / (h - 1)); const i = (y * w + x) * 4;
    data[i] = r * 255; data[i + 1] = g * 255; data[i + 2] = b * 255; data[i + 3] = 255;
  }
  return { data, width: w, height: h };
}
const neutra = imagem((x, y) => [x * 0.8 + 0.1, x * 0.8 + 0.1 * y, x * 0.7 + 0.15]);

test('sRGB → Lab → sRGB volta ao mesmo valor', () => {
  for (const c of [[0, 0, 0], [1, 1, 1], [0.2, 0.5, 0.8], [0.9, 0.3, 0.1]]) {
    const [r, g, b] = Lut.labParaRgb(...Lut.rgbParaLab(...c));
    perto(r, c[0], 1e-3); perto(g, c[1], 1e-3); perto(b, c[2], 1e-3);
  }
});

test('transferir uma imagem para ela mesma quase não muda nada', () => {
  const e = Lut.estatisticas(neutra);
  const fn = Lut.criarTransferencia(e, e);
  for (const c of [[0.3, 0.3, 0.3], [0.6, 0.55, 0.5], [0.15, 0.2, 0.25]]) fn(...c).forEach((v, i) => perto(v, c[i], 0.02));
});

test('referência fria deixa o resultado mais frio', () => {
  const fria = imagem((x, y) => [x * 0.5, x * 0.7 + 0.1, x * 0.8 + 0.2]);
  const fn = Lut.criarTransferencia(Lut.estatisticas(fria), Lut.estatisticas(neutra));
  const [, , bAntes] = Lut.rgbParaLab(0.5, 0.5, 0.48);
  const [, , bDepois] = Lut.rgbParaLab(...fn(0.5, 0.5, 0.48));
  assert.ok(bDepois < bAntes - 5, `${bDepois} deveria ser bem menor que ${bAntes}`);
});

test('LUT identidade devolve a entrada, também entre os pontos da grade', () => {
  const id = Lut.identidade(17);
  for (const c of [[0, 0, 0], [1, 1, 1], [0.123, 0.456, 0.789]]) Lut.aplicar(id, ...c).forEach((v, i) => perto(v, c[i], 1e-6));
});

test('intensidade zero gera a identidade', () => {
  const lut = Lut.gerarLUT(() => [1, 0, 0], 9, 0);
  Lut.aplicar(lut, 0.4, 0.5, 0.6).forEach((v, i) => perto(v, [0.4, 0.5, 0.6][i], 1e-6));
});

test('.cube sai no formato padrão e volta igual ao ler', () => {
  const lut = Lut.gerarLUT((r, g, b) => [r * 0.9, g, Math.min(1, b * 1.1)], 5, 1);
  const texto = Lut.paraCube(lut, 'Teste');
  assert.match(texto, /^TITLE "Teste"\nLUT_3D_SIZE 5\n/);
  assert.equal(texto.trim().split('\n').filter((l) => /^\d/.test(l)).length, 125);
  const lida = Lut.lerCube(texto);
  assert.equal(lida.tamanho, 5);
  lida.dados.forEach((v, i) => perto(v, lut.dados[i], 1e-6));
});

test('.cube com domínio diferente é normalizado e erros são recusados', () => {
  const t = 'LUT_3D_SIZE 2\nDOMAIN_MIN 0 0 0\nDOMAIN_MAX 2 2 2\n' + '0 0 0\n2 0 0\n0 2 0\n2 2 0\n0 0 2\n2 0 2\n0 2 2\n2 2 2\n';
  const l = Lut.lerCube(t);
  assert.deepEqual(Array.from(l.dados.slice(3, 6)), [1, 0, 0]);
  assert.throws(() => Lut.lerCube('LUT_3D_SIZE 3\n0 0 0\n'), /inválido/);
});
