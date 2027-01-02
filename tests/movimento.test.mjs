import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const ler = async (f) => { const { outputFiles } = await build({ entryPoints: [f], bundle: true, write: false, format: 'esm', alias: { 'cor-cinema': './pacote/src/index.ts' } }); return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`); };
const S = await ler('src/semelhanca.ts'), A = await ler('src/apagar.ts');
const giro = (g, e, tx, ty) => ({ a: e * Math.cos(g), b: e * Math.sin(g), tx, ty });

test('inverter desfaz, e juntar aplica uma depois da outra', () => {
  const s = giro(0.2, 1.1, 5, -3), q = giro(-0.1, 0.9, 2, 8), p = { x: 40, y: 70 }, v = S.mover(S.inverter(s), S.mover(s, p)), j = S.mover(S.juntar(s, q), p), k = S.mover(s, S.mover(q, p));
  assert.ok(Math.hypot(v.x - p.x, v.y - p.y) < 1e-9); assert.ok(Math.hypot(j.x - k.x, j.y - k.y) < 1e-9);
});

test('acha o movimento da câmera mesmo com um terço dos pontos num ator que anda', () => {
  const s = giro(0.02, 1.01, 3, -2), de = Array.from({ length: 30 }, (_, i) => ({ x: (i * 97) % 600, y: (i * 53) % 340 })), para = de.map((p, i) => (i % 3 ? S.mover(s, p) : { x: p.x + 14, y: p.y + 1 })), r = S.estimar(de, para);
  assert.ok(Math.abs(r.s.a - s.a) < 1e-3 && Math.abs(r.s.b - s.b) < 1e-3 && Math.abs(r.s.tx - 3) < 0.3); assert.ok(r.acordo > 0.6 && r.acordo < 0.75);
});

const cena = (W, H, dx, dy) => { const cinza = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x - dx, Y = y - dy; cinza[y * W + x] = 120 + 50 * Math.sin(X / 7) * Math.cos(Y / 9) + 40 * Math.sin((X + Y * 0.6) / 13) + 20 * Math.cos(X / 3.1 - Y / 4.3); } return { cinza, largura: W, altura: H }; };
test('mede o deslocamento entre dois quadros', () => {
  const a = cena(240, 160, 0, 0), pontos = S.pontosFortes(a, () => true);
  assert.ok(pontos.length >= 10, `${pontos.length} pontos`);
  const r = S.medirMudanca(a, cena(240, 160, 4, -3), pontos), c = S.mover(r.s, { x: 120, y: 80 });
  assert.ok(Math.hypot(c.x - 124, c.y - 77) < 0.5, JSON.stringify(c));
});

test('estabilizar tira o tremor e mantém a panorâmica', () => {
  const tremor = (i) => 3 * Math.sin(i * 2.1) + 2 * Math.cos(i * 1.3), onde = Array.from({ length: 90 }, (_, i) => i * 1.5 + tremor(i)), m = onde.slice(1).map((v, i) => ({ a: 1, b: 0, tx: v - onde[i], ty: 0 }));
  const { correcoes, aumento } = S.estabilizar(m, 640, 360), c = onde.map((v, i) => S.mover(correcoes[i], { x: 320 + v, y: 180 }).x), passos = c.slice(1).map((v, i) => v - c[i]), media = passos.reduce((a, b) => a + b, 0) / passos.length, antes = onde.slice(1).map((v, i) => v - onde[i]);
  const aspero = (v) => Math.sqrt(v.reduce((s, x) => s + (x - v.reduce((a, b) => a + b, 0) / v.length) ** 2, 0) / v.length);
  assert.ok(aspero(passos) < aspero(antes) * 0.1, `${aspero(antes)} → ${aspero(passos)}`); assert.ok(Math.abs(media / aumento - 1.5) < 0.15); assert.ok(aumento > 1 && aumento < 1.06, String(aumento));
});

test('apagar continua as listras por baixo do objeto, e a costura acompanha a luz', () => {
  const W = 90, H = 70, limpo = new Uint8ClampedArray(W * H * 4), sujo = new Uint8ClampedArray(W * H * 4), buraco = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x, v = Math.floor(x / 6) % 2 ? 190 : 60; limpo.set([v, v * 0.9, v * 0.7, 255], k * 4); const ruim = Math.hypot(x - 45, y - 35) < 9; sujo.set(ruim ? [255, 0, 0, 255] : [v, v * 0.9, v * 0.7, 255], k * 4); buraco[k] = ruim ? 1 : 0; }
  const o = A.preencher(sujo, W, H, buraco);
  let erro = 0, n = 0;
  for (let k = 0; k < W * H; k++) if (buraco[k]) { erro += Math.abs(o[k * 4] - limpo[k * 4]); n++; }
  assert.ok(erro / n < 8, `erro médio ${erro / n}`);
  const r = new Float32Array(W * H * 3).map((_, i) => limpo[Math.floor(i / 3) * 4 + (i % 3)] ), claro = limpo.map((v, i) => (i % 4 === 3 ? 255 : v + 30)), c = A.costurar(r, claro, buraco, W, H), k = 35 * W + 45;
  assert.ok(Math.abs(c[k * 3] - claro[k * 4]) < 3);
});

test('num giro rápido de propósito, a imagem não é ampliada além do limite nem mostra borda', () => {
  const m = Array.from({ length: 140 }, (_, i) => ({ a: 1, b: 0, tx: (i > 50 && i < 80 ? 22 : 0) + 3 * Math.sin(i * 2.1), ty: 2 * Math.cos(i * 1.7) })), { correcoes, aumento } = S.estabilizar(m, 640, 360);
  assert.ok(aumento <= 1.1501, String(aumento));
  for (const c of correcoes) { const v = S.inverter(c); for (const [x, y] of [[0, 0], [640, 0], [640, 360], [0, 360]]) { const p = S.mover(v, { x, y }); assert.ok(p.x >= -1.5 && p.y >= -1.5 && p.x <= 641.5 && p.y <= 361.5, JSON.stringify(p)); } }
});
