import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blackAndWhite, pesosDoFiltro, curvaDeContraste, rhythmStats, compareRhythm, analyzeAudio, silenceIn, validateProject, createProject } from '../src/index.js';

test('pesos de cada filtro somam 1', () => {
  for (const f of ['nenhum', 'amarelo', 'laranja', 'vermelho', 'verde', 'azul'] as const) {
    const p = pesosDoFiltro(f);
    assert.ok(Math.abs(p[0] + p[1] + p[2] - 1) < 1e-9);
  }
});

test('preto e branco devolve cinza e preserva branco e preto', () => {
  const pb = blackAndWhite({ contraste: 0.5 });
  const [r, g, b] = pb(0.8, 0.2, 0.4);
  assert.equal(r, g); assert.equal(g, b);
  assert.ok(pb(1, 1, 1)[0] > 0.999);
  assert.ok(pb(0, 0, 0)[0] < 0.001);
});

test('filtro vermelho escurece o céu azul e o azul clareia', () => {
  const ceu: [number, number, number] = [0.35, 0.55, 0.9];
  const neutro = blackAndWhite({ contraste: 0 })(...ceu)[0];
  assert.ok(blackAndWhite({ filtro: 'vermelho', contraste: 0 })(...ceu)[0] < neutro - 0.1);
  assert.ok(blackAndWhite({ filtro: 'azul', contraste: 0 })(...ceu)[0] > neutro);
});

test('curva de contraste é monótona e fixa as pontas', () => {
  for (const c of [-0.5, 0, 0.5, 1]) {
    let ant = -1;
    for (let x = 0; x <= 1.0001; x += 0.05) { const y = curvaDeContraste(x, c); assert.ok(y >= ant - 1e-9); ant = y; }
    assert.ok(Math.abs(curvaDeContraste(0, c)) < 1e-9 && Math.abs(curvaDeContraste(1, c) - 1) < 1e-9);
  }
});

test('ritmo: média, mediana e comparação', () => {
  const lento = rhythmStats([12, 8, 10, 14, 6]);
  assert.equal(lento.duracaoMedia, 10); assert.equal(lento.mediana, 10); assert.equal(lento.planos, 5);
  const rapido = rhythmStats([2, 3, 2.5]);
  const c = compareRhythm(lento, rapido);
  assert.equal(c.maisLento, 'a'); assert.ok(c.razao > 3.9);
  assert.equal(rhythmStats([]).planos, 0);
});

test('áudio: encontra o silêncio entre dois trechos de som', () => {
  const taxa = 8000, s = new Float32Array(taxa * 3);
  for (let i = 0; i < s.length; i++) { const t = i / taxa; if (t < 1 || t >= 2) s[i] = 0.3 * Math.sin(2 * Math.PI * 220 * t); else s[i] = (Math.random() - 0.5) * 1e-4; }
  const a = analyzeAudio(s, taxa);
  assert.equal(a.silencios.length, 1);
  assert.ok(Math.abs(a.silencios[0].inicio - 1) < 0.15 && Math.abs(a.silencios[0].fim - 2) < 0.15);
  assert.ok(silenceIn(a, { inicio: 1.2, fim: 1.8 }) > 0.95);
  assert.ok(silenceIn(a, { inicio: 0, fim: 0.9 }) < 0.05);
});

test('projeto com filmes valida a ligação de análises', () => {
  const p = createProject('Teste');
  p.filmes.push({ id: 'f1', titulo: 'Morangos Silvestres', diretor: 'Ingmar Bergman', ano: 1957 });
  p.analises.push({ id: 'a1', filme: 'f1', nome: 'Abertura' } as never);
  assert.equal(validateProject(p).ok, true);
  p.analises.push({ id: 'a2', filme: 'x', nome: 'Outro' } as never);
  assert.equal(validateProject(p).erros.length, 1);
});
