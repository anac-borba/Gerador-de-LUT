import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';

const ler = async (f) => { const { outputFiles } = await build({ entryPoints: [f], bundle: true, write: false, format: 'esm', alias: { 'cor-cinema': './pacote/src/index.ts' } }); return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`); };
const A = await ler('src/ajustefino.ts'), G = await ler('src/graficos.ts'), Z = await ler('src/zip.ts'), C = await ler('src/conjunto.ts'), K = await ler('src/confusao.ts');

test('ajuste fino neutro não muda nada, e a curva passa pelos pontos sem voltar', () => {
  assert.equal(A.aplicarFino(A.neutro()), null);
  const p = [0.05, 0.1, 0.55, 0.9, 1], c = A.curvaMonotona(p);
  p.forEach((v, i) => assert.ok(Math.abs(c(i / 4) - v) < 1e-9));
  for (let i = 1; i <= 200; i++) assert.ok(c(i / 200) >= c((i - 1) / 200) - 1e-9);
});

test('as rodas puxam a cor na faixa certa e guardam a luz', () => {
  const quente = { ...A.neutro(), sombras: { x: 1, y: 0, luz: 0 } }, f = A.aplicarFino(quente), e = f(0.1, 0.1, 0.1), a = f(0.95, 0.95, 0.95);
  assert.ok(e[0] - e[2] > 0.08, 'sombras ficam vermelhas'); assert.ok(a[0] - a[2] < 0.02, 'altas quase não mudam');
  const luz = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  assert.ok(Math.abs(luz(f(0.3, 0.3, 0.3)) - 0.3) < 0.01);
  const g = A.aplicarFino({ ...A.neutro(), meios: { x: 0, y: 0, luz: 0.5 } });
  assert.ok(g(0.5, 0.5, 0.5)[0] > 0.6); assert.ok(g(0, 0, 0)[0] < 1e-6); assert.ok(g(1, 1, 1)[0] > 0.999);
});

test('a proteção reconhece pele clara, média e escura, e não céu, folha ou cinza', () => {
  for (const [r, g, b] of [[233, 196, 172], [198, 145, 112], [141, 92, 64], [84, 53, 38]]) assert.ok(A.parecePele(r / 255, g / 255, b / 255) > 0.5, `${r},${g},${b}`);
  for (const [r, g, b] of [[110, 150, 200], [70, 120, 50], [128, 128, 128], [200, 30, 30]]) assert.ok(A.parecePele(r / 255, g / 255, b / 255) < 0.1, `${r},${g},${b}`);
});

test('daltonismo: cinza continua cinza, e vermelho e verde se aproximam', () => {
  const d = Uint8ClampedArray.from([120, 120, 120, 255, 200, 60, 40, 255, 90, 130, 40, 255]), antes = Math.hypot(200 - 90, 60 - 130);
  A.simularDaltonismo(d, 'deuteranopia');
  assert.ok(Math.abs(d[0] - 120) <= 2 && Math.abs(d[1] - 120) <= 2 && Math.abs(d[2] - 120) <= 2);
  assert.ok(Math.hypot(d[4] - d[8], d[5] - d[9]) < antes * 0.65);
});

test('gráficos: o cinza fica no meio do vetorscópio e na altura certa da onda', () => {
  const im = { width: 40, height: 20, data: new Uint8ClampedArray(3200).fill(0).map((_, i) => (i % 4 === 3 ? 255 : 128)) }, W = 120, H = 100;
  const v = G.desenharGrafico(im, 'vetor', W, H), o = G.desenharGrafico(im, 'onda', W, H);
  assert.ok(v[(50 * W + 60) * 4] > 200); assert.equal(v[(20 * W + 20) * 4], 0);
  const linha = [...Array(H).keys()].filter((y) => o[(y * W + 30) * 4] > 100);
  assert.equal(Math.max(...linha), Math.round((1 - 128 / 255) * 99)); assert.ok(linha.length <= 2);
  const [cb, cr] = G.croma(0.8, 0.57, 0.44), ang = Math.atan2(cr, cb);
  assert.ok(Math.abs(ang - G.LINHA_DA_PELE) < 0.2, 'a pele cai na linha da pele');
});

test('o zip abre em outro programa', async () => {
  const b = Z.fazerZip([{ nome: '1 Geral.cube', texto: 'LUT' }, { nome: '2 Ação.cube', texto: 'x'.repeat(5000) }]), f = `${mkdtempSync(tmpdir() + '/z')}/a.zip`;
  writeFileSync(f, Buffer.from(await b.arrayBuffer()));
  const s = execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', `import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print([len(z.read(n)) for n in z.namelist()], z.namelist()[1].encode('utf8'))`, f]).toString();
  assert.match(s, /\[3, 5000\]/); assert.match(s, /A\\xc3\\xa7\\xc3\\xa3o/);
});

test('igualar leva a média do plano até a do guia e deixa preto e branco no lugar', () => {
  const quadro = (f) => { const d = new Uint8ClampedArray(64 * 4); for (let i = 0; i < 64; i++) { const v = 30 + i * 3; d.set([...f(v), 255], i * 4); } return d; };
  const guia = C.corMedia(quadro((v) => [v, v * 0.9, v * 0.75])), frio = quadro((v) => [v * 0.5, v * 0.58, v * 0.7]), de = C.corMedia(frio), f = C.igualarA(guia, de), depois = C.corMedia(frio, f);
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  assert.ok(d(depois, guia) < d(de, guia) * 0.35, `${d(de, guia)} → ${d(depois, guia)}`);
  assert.ok(f(0, 0, 0).every((v) => v < 0.01)); assert.ok(f(1, 1, 1).every((v) => v > 0.98));
});

test('aponta vermelho e verde que se confundem, e não azul e amarelo', () => {
  const pintar = (...cores) => Uint8ClampedArray.from({ length: 1600 }, (_, i) => (i % 4 === 3 ? 255 : cores[Math.floor(i / (1600 / cores.length))][i % 4]));
  assert.equal(K.pares(K.coresPrincipais(pintar([170, 90, 50], [110, 120, 50])), 'deuteranopia').length, 1);
  assert.equal(K.pares(K.coresPrincipais(pintar([40, 70, 180], [220, 190, 40])), 'deuteranopia').length, 0);
});
