import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const navegador = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';

async function comPagina(corpo) {
  const servidor = await new Promise((ok) => {
    const s = createServer(async (req, res) => {
      const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
      try { const dados = await readFile(join('site', caminho)); res.writeHead(200, { 'content-type': TIPOS[extname(caminho)] ?? 'application/octet-stream' }); res.end(dados); }
      catch { res.writeHead(404); res.end(); }
    }).listen(0, () => ok(s));
  });
  const b = await chromium.launch({ executablePath: navegador });
  try {
    const contexto = await b.newContext({ locale: 'pt-BR' }), p = await contexto.newPage(), erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('dialog', (d) => d.accept());
    await p.goto(`http://localhost:${servidor.address().port}/projetos.html`);
    await p.waitForSelector('html[data-pronto]');
    await corpo(p);
    assert.deepEqual(erros, []);
  } finally { await b.close(); servidor.close(); }
}
const abrirExemplo = async (p) => { await p.click('#verExemplo'); await p.waitForFunction(() => document.querySelectorAll('.linha').length === 4 && document.querySelectorAll('#lista li').length === 1); };
const noNavegador = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('lumiere:projeto')));

test('o exemplo abre com as quatro etapas e o quadro edita os planos', () => comPagina(async (p) => {
  await abrirExemplo(p);
  assert.deepEqual((await p.locator('#resumo dd').allTextContents()).slice(0, 4), ['4', '1', '4', '3']);
  await p.waitForFunction(() => document.querySelectorAll('img[data-previa][src^="data:image/jpeg"]').length === 3);
  await p.locator('.linha .nome').first().fill('Abertura');
  await p.locator('.linha .nome').first().press('Tab');
  await p.locator('.linha [data-acao=descer]').first().click();
  let salvo = await noNavegador(p);
  assert.equal(salvo.planos[1].nome, 'Abertura');
  await p.locator('.linha').nth(1).locator('[data-acao=tirar]').click();
  await p.waitForSelector('#soltos select');
  salvo = await noNavegador(p);
  assert.equal(salvo.planos.length, 3);
  assert.equal(salvo.comparacoes[0].plano, undefined);
  await p.locator('#soltos select[data-secao=comparacoes]').selectOption(salvo.planos[0].id);
  assert.equal((await noNavegador(p)).comparacoes[0].plano, salvo.planos[0].id);
}));

test('projetos diferentes ficam guardados, trocam e são excluídos', () => comPagina(async (p) => {
  await abrirExemplo(p);
  await p.click('#novoProjeto');
  await p.waitForSelector('#abertura:not([hidden])');
  await p.fill('#lm-titulo', 'Curta');
  await p.press('#lm-titulo', 'Enter');
  await p.waitForFunction(() => document.querySelectorAll('#lista li').length === 2);
  await p.locator('#lista li', { hasText: 'Metrópolis' }).locator('.folha').click();
  await p.waitForFunction(() => document.querySelectorAll('.linha').length === 4);
  await p.locator('#lista li', { hasText: 'Metrópolis' }).locator('[data-acao=duplicar]').click();
  await p.waitForFunction(() => document.querySelectorAll('#lista li').length === 3);
  await p.locator('#lista li', { hasText: 'Curta' }).locator('[data-acao=excluir]').click();
  await p.waitForFunction(() => document.querySelectorAll('#lista li').length === 2);
  await p.reload();
  await p.waitForFunction(() => document.querySelectorAll('.linha').length === 4 && document.querySelectorAll('#lista li').length === 2);
}));

test('com o armazenamento rápido cheio, o projeto continua salvo e abre inteiro', () => comPagina(async (p) => {
  await abrirExemplo(p);
  const projeto = await noNavegador(p);
  projeto.titulo = 'Projeto grande';
  projeto.extras = {};
  projeto.referencias.push({ id: 'pesada', nome: 'pesada', origem: 'lut', imagem: `data:image/jpeg;base64,${'A'.repeat(7e6)}` });
  await p.setInputFiles('#lm-arquivo', { name: 'grande.lumiere', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(projeto)) });
  await p.waitForFunction(() => document.querySelector('#nome').textContent === 'Projeto grande' && localStorage.getItem('lumiere:projeto') === null);
  await p.goto(p.url().replace('projetos.html', ''));
  await p.waitForFunction(() => document.querySelector('#lm-titulo').value === 'Projeto grande');
  assert.equal(await p.locator('#plano option').count(), 5);
}));

test('um arquivo com HTML nos campos não executa nada', () => comPagina(async (p) => {
  await abrirExemplo(p);
  const projeto = await noNavegador(p), ataque = '"><img src=x onerror="window.invadido=1">';
  projeto.titulo = ataque;
  projeto.extras = {};
  Object.assign(projeto.planos[0], { nome: ataque, notas: ataque, lente: ataque, sujeito: ataque, camera: ataque, quadro: `x${ataque}` });
  projeto.analises[0].luz = ataque;
  projeto.analises[0].paleta = [ataque];
  projeto.looks[0].nome = ataque;
  projeto.comparacoes[0].diferencas[0].tipo = ataque;
  await p.setInputFiles('#lm-arquivo', { name: 'a.lumiere', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(projeto)) });
  await p.waitForFunction(() => document.querySelector('#nome').textContent.includes('onerror'));
  await p.evaluate(() => { window.print = () => { window.imprimiu = 1; }; });
  await p.click('#gerarDossie');
  await p.waitForFunction(() => window.imprimiu);
  assert.equal(await p.locator('.folha-plano').count(), 4);
  assert.equal(await p.evaluate(() => window.invadido), undefined);
  assert.equal(await p.locator('img[src="x"]').count(), 0);
}));

test('outra aba acompanha a troca de projeto', () => comPagina(async (p) => {
  await abrirExemplo(p);
  const outra = await p.context().newPage();
  await outra.goto(p.url().replace('projetos.html', ''));
  await outra.waitForFunction(() => document.querySelector('#lm-titulo').value === 'Metrópolis');
  await p.click('#novoProjeto');
  await outra.waitForFunction(() => document.querySelector('#lm-titulo').value === '' && document.querySelectorAll('#plano option').length === 1);
  await p.locator('#lista li').locator('.folha').click();
  await outra.waitForFunction(() => document.querySelector('#lm-titulo').value === 'Metrópolis');
}));

test('etapa, aprovação e take escolhido ficam no projeto, e a resposta da revisão entra só quando aceita', () => comPagina(async (p) => {
  await abrirExemplo(p);
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  assert.equal(await p.textContent('#andamento p'), 'Gravados: 3 de 4. Finalizados: 1. Aprovados: 2.');
  const linha = (i) => p.locator('.linha').nth(i);
  await linha(3).locator('[data-etapa]').selectOption('gravado');
  await linha(0).locator('[data-take]').nth(1).click();
  assert.equal(await linha(0).locator('[data-take]').nth(1).textContent(), 'Take 2 escolhido');
  await p.locator('#andamento p', { hasText: '4 de 4' }).waitFor();
  await p.reload();
  await p.waitForSelector('html[data-pronto]');
  await p.locator('#andamento p', { hasText: '4 de 4' }).waitFor();
  await p.click('#linkRevisao');
  await p.locator('.lm-aviso', { hasText: 'Link copiado' }).waitFor();
  const outro = await p.context().newPage();
  await outro.goto(await p.evaluate(() => navigator.clipboard.readText()));
  await outro.waitForSelector('html[data-pronto]');
  assert.ok(await outro.isDisabled('#copiarResposta'));
  await outro.locator('.parecer').nth(1).locator('[data-v=refazer]').click();
  await outro.locator('.parecer').nth(1).locator('input').fill('<b>foco</b>');
  await outro.fill('#quem', 'Bia');
  await outro.click('#copiarResposta');
  await outro.locator('.lm-aviso', { hasText: 'Resposta copiada' }).waitFor();
  const resposta = await outro.evaluate(() => navigator.clipboard.readText());
  await outro.close();
  await p.goto(resposta);
  await p.waitForSelector('#resposta:visible');
  assert.match(await p.textContent('#resposta p'), /^Bia respondeu a revisão\. Aprovados: 0\. Para refazer: 1\.$/);
  assert.equal(await linha(1).locator('[data-parecer=sim]').getAttribute('aria-pressed'), 'true');
  await p.click('[data-r=sim]');
  await linha(1).locator('.recado').waitFor();
  assert.equal(await linha(1).locator('.recado').textContent(), '<b>foco</b> (Bia)');
  assert.equal(await linha(1).locator('[data-parecer=refazer]').getAttribute('aria-pressed'), 'true');
  assert.equal(await p.evaluate(() => location.hash), '');
}));

test('o link de revisão mostra os planos e não mexe no navegador de quem abre', () => comPagina(async (p) => {
  await abrirExemplo(p);
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await p.locator('.linha .notas').first().fill('Mais fumaça no fundo');
  await p.locator('.linha .notas').first().press('Tab');
  await p.click('#linkRevisao');
  await p.locator('.lm-aviso', { hasText: 'Link copiado' }).waitFor();
  const link = await p.evaluate(() => navigator.clipboard.readText());
  assert.ok(link.length <= 60000 && link.includes('revisao.html#1.'));
  const outro = await (await p.context().browser().newContext({ locale: 'pt-BR' })).newPage(), pedidos = [];
  outro.on('request', (r) => pedidos.push(r.url() + (r.postData() ?? '')));
  await outro.goto(link);
  await outro.waitForSelector('html[data-pronto]');
  assert.equal(await outro.locator('#revisao li').count(), 4);
  assert.match(await outro.textContent('#revisao'), /Metrópolis.*Mais fumaça no fundo/s);
  await outro.waitForFunction(() => document.querySelectorAll('img[data-previa][src^="data:image/jpeg"]').length === 3);
  assert.equal(await outro.evaluate(() => localStorage.getItem('lumiere:projeto')), null);
  assert.ok(pedidos.every((x) => !x.includes(link.slice(-40))), 'o conteúdo do link não vai para servidor nenhum');
  await outro.goto('about:blank');
  await outro.goto(link.slice(0, 900));
  await outro.waitForSelector('html[data-pronto]');
  assert.match(await outro.textContent('#revisao'), /incompleto/);
  await outro.context().close();
}));
