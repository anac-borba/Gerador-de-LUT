import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';

const { outputFiles } = await build({ entryPoints: ['lumiere-ui/sanear.ts'], bundle: true, format: 'esm', write: false, platform: 'node' });
const { lerProjeto } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const modelo = JSON.parse(await readFile('exemplos/projeto.lumiere', 'utf8'));
const ler = (mudar) => { const p = structuredClone(modelo); mudar(p); return lerProjeto(JSON.stringify(p)); };

test('projeto certo passa sem nenhuma mudança', () => {
  const r = lerProjeto(JSON.stringify(modelo));
  assert.equal(r.consertado, false);
  const semNulos = (x) => JSON.parse(JSON.stringify(x), (_, v) => v ?? undefined);
  assert.deepEqual(semNulos(r.projeto), semNulos({ filmes: [], ...modelo }));
});

test('id repetido ganha outro id, e item vazio sai', () => {
  const { projeto, consertado } = ler((p) => { p.planos.push(structuredClone(p.planos[0]), null); });
  assert.equal(consertado, true);
  assert.equal(projeto.planos.length, modelo.planos.length + 1);
  assert.equal(new Set(projeto.planos.map((x) => x.id)).size, projeto.planos.length);
});

test('ligação para um plano apagado não impede o projeto de abrir', () => {
  const { projeto } = ler((p) => { p.analises[0].plano = 'nao-existe'; });
  assert.equal(projeto.analises[0].plano, undefined);
  assert.equal(projeto.analises.length, modelo.analises.length);
});

test('campo nulo, ausente ou de tipo errado sai sozinho, sem levar o item junto', () => {
  for (const secao of ['planos', 'referencias', 'analises', 'looks', 'comparacoes'])
    for (const campo of Object.keys(modelo[secao][0]).filter((c) => c !== 'id'))
      for (const valor of [null, undefined, {}, 'abc', 5, [null]]) {
        const { projeto } = ler((p) => { for (const x of p[secao]) x[campo] = valor; });
        assert.equal(projeto[secao].length, modelo[secao].length, `${secao}.${campo}`);
        assert.ok(projeto[secao].every((x) => x[campo] !== null), `${secao}.${campo}`);
        assert.equal(lerProjeto(JSON.stringify(projeto)).consertado, false, `${secao}.${campo} se estabiliza`);
      }
});

test('sem título, sem datas ou sem uma seção, ainda abre', () => {
  for (const campo of ['titulo', 'criadoEm', 'atualizadoEm', 'extras', 'looks', 'comparacoes']) {
    const { projeto } = ler((p) => { p[campo] = null; });
    assert.equal(typeof projeto.titulo, 'string');
    assert.ok(!Number.isNaN(Date.parse(projeto.atualizadoEm)));
    assert.equal(projeto.planos.length, modelo.planos.length);
  }
});

test('o que não é um projeto continua recusado', () => {
  for (const t of ['', 'null', '[]', '{}', '"oi"', '{"formato":"outro","versao":1}', '{"formato":"lumiere","versao":2}']) assert.throws(() => lerProjeto(t));
});
