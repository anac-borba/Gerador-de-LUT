import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import * as pw from 'playwright-core';

const NAVEGADOR = process.env.NAVEGADOR;
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json' };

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
    assert.deepEqual(erros, []);
  } finally {
    await b.close(); s.close();
  }
});
