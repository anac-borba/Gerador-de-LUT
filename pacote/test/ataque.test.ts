import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALVOS, atacar } from './fuzz.ts';

for (const alvo of Object.keys(ALVOS)) test(`entradas aleatórias não derrubam: ${alvo}`, async () => {
  const r = await atacar(alvo, 800);
  assert.deepEqual(r.falhas, []);
  assert.ok(r.aceitos > 0, 'alguma entrada precisa passar, senão o teste só confere a primeira linha do leitor');
});

for (const [alvo, sinal] of [['_tropeço', /TypeError/], ['_laço', /prendeu a thread/]] as const) test(`o ataque percebe a falha plantada: ${alvo.slice(1)}`, async () => {
  assert.match((await atacar(alvo, 50)).falhas.join('\n'), sinal);
});
