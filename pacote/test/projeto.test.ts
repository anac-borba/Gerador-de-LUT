import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, addToProject, removeFromProject, serializeProject, parseProject, validateProject, saveToBrowser, loadFromBrowser } from '../src/index.ts';

test('um projeto atravessa as quatro ferramentas e volta do arquivo igual', () => {
  let p = createProject('Curta da faculdade');
  p = addToProject(p, 'planos', { id: 'p1', nome: 'Plano 1', focal: 35, proporcao: 2.39 });
  p = addToProject(p, 'referencias', { id: 'r1', plano: 'p1', nome: 'Take 3', imagem: 'data:image/jpeg;base64,AA', origem: 'previs' });
  p = addToProject(p, 'analises', { id: 'a1', plano: 'p1', nome: 'Take 3', paleta: ['#112233'] });
  p = addToProject(p, 'looks', { id: 'l1', plano: 'p1', nome: 'Noite', espacoEntrada: 'arri-logc4-awg4', espacoSaida: 'rec709-g24' });
  const lido = parseProject(serializeProject(p));
  assert.deepEqual(lido, p);
  assert.equal(removeFromProject(lido, 'looks', 'l1').looks.length, 0);
});

test('adicionar com o mesmo id substitui em vez de duplicar', () => {
  let p = createProject();
  p = addToProject(p, 'planos', { id: 'p1', nome: 'A' });
  p = addToProject(p, 'planos', { id: 'p1', nome: 'B' });
  assert.deepEqual(p.planos.map((x) => x.nome), ['B']);
});

test('arquivos errados são recusados com o motivo', () => {
  assert.throws(() => parseProject('{'), /JSON/);
  assert.throws(() => parseProject('{"formato":"outro","versao":1,"titulo":"x"}'), /formato/);
  const r = validateProject({ formato: 'lumiere', versao: 1, titulo: 'x', planos: [{ id: 'a' }, { id: 'a' }], looks: [{ id: 'l', plano: 'zz' }] });
  assert.equal(r.ok, false);
  assert.ok(r.erros.some((e) => /repetido/.test(e)) && r.erros.some((e) => /não existe/.test(e)));
});

test('guarda no navegador (localStorage compartilhado entre as ferramentas)', () => {
  const mem = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
  const p = createProject('X');
  assert.ok(saveToBrowser(p));
  assert.equal(loadFromBrowser()?.titulo, 'X');
  delete (globalThis as any).localStorage;
});
