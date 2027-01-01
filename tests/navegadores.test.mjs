import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import * as pw from 'playwright-core';

const NAVEGADOR = process.env.NAVEGADOR;
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.webm': 'video/webm', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json' };

test(`Gerador de LUT funciona no ${NAVEGADOR ?? '(defina NAVEGADOR)'}`, { skip: !NAVEGADOR }, async () => {
  const s = createServer(async (q, r) => {
    const c = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html');
    try { const b = await readFile(join('site', c)); r.writeHead(200, { 'content-type': TIPOS[extname(c)] ?? 'application/octet-stream' }); r.end(b); }
    catch { r.writeHead(404); r.end(); }
  }).listen(0);
  await new Promise((ok) => s.on('listening', ok));
  const b = await pw[NAVEGADOR].launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  try {
    const p = await b.newPage({ bypassCSP: true, locale: 'pt-BR' });
    const erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(`http://localhost:${s.address().port}/`);
    await p.waitForSelector('html[data-pronto]');
    await p.click('#exemploLog');
    await p.waitForFunction(() => !document.querySelector('#baixarCube').disabled, null, { timeout: 30000 });
    await p.setInputFiles('#fOcio', 'pacote/validacao/studio-config.ocio');
    await p.waitForFunction(() => document.querySelectorAll('#entrada optgroup[data-ocio] option').length > 40, null, { timeout: 30000 });
    await p.setInputFiles('#fAlvo', 'tests/fixture.exr');
    await p.waitForFunction(() => /EXR lido/.test(document.querySelector('#ocioInfo').textContent), null, { timeout: 30000 });
    await p.evaluate(() => { for (const [id, v] of [['entrada', 'srgb'], ['saida', 'srgb']]) { document.getElementById(id).value = v; document.getElementById(id).dispatchEvent(new Event('change')); } });
    const quadros = await p.evaluate(() => ['#7a6a58', '#806f5c', '#20304a'].map((cor) => { const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, 64, 36); return c.toDataURL('image/png').split(',')[1]; }));
    await p.setInputFiles('#fFilme', quadros.map((f, i) => ({ name: `cena ${i + 1}.png`, mimeType: 'image/png', buffer: Buffer.from(f, 'base64') })));
    await p.waitForFunction(() => document.querySelectorAll('#filmeGrade canvas').length === 3);

    await p.click('#filmeIgualar');
    await p.waitForSelector('#filmeZip:visible');
    await p.click('#variasFilmes');
    await p.waitForFunction(() => document.querySelectorAll('#variasGrade canvas').length === 10);
    assert.ok(await p.isVisible('#medidores'));

    const c = await b.newPage({ bypassCSP: true, locale: 'pt-BR' });
    c.on('pageerror', (e) => erros.push(e.message));
    await c.goto(`http://localhost:${s.address().port}/composicao.html`);
    await c.waitForSelector('html[data-pronto]');
    await c.click('#exemploTela');
    await c.waitForSelector('#cantos:visible');
    await c.click('#rastrearCantos');
    await c.waitForSelector('html[data-cantos]', { timeout: 120000 });
    assert.match(await c.textContent('#estadoCantos'), /^(9\d|100) quadros rastreados/);
    const video = c.waitForEvent('download', { timeout: 60000 });
    await c.click('#renderizar');
    assert.match((await video).suggestedFilename(), /^composicao\.(webm|mp4)$/);
    await c.click('#exemploApagar');
    await c.waitForSelector('html[data-mascara]', { timeout: 120000 });
    assert.match(await c.textContent('#mEstado'), /acompanha os 100 quadros/);
    assert.deepEqual(erros, []);
  } finally {
    await b.close(); s.close();
  }
});
