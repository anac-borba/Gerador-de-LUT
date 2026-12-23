import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.map': 'application/json' };

function servir(pasta) {
  return new Promise((ok) => {
    const s = createServer(async (req, res) => {
      const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
      try { const corpo = await readFile(join(pasta, caminho)); res.writeHead(200, { 'content-type': TIPOS[extname(caminho)] ?? 'application/octet-stream' }); res.end(corpo); }
      catch { res.writeHead(404); res.end(); }
    }).listen(0, () => ok(s));
  });
}

const navegador = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';

test('fluxo completo no navegador: exemplo em LogC4, exportações, idioma e projeto', async () => {
  const servidor = await servir('site');
  const b = await chromium.launch({ executablePath: navegador, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ locale: 'pt-BR' });
    const erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(`http://localhost:${servidor.address().port}/`);
    await p.waitForSelector('html[data-pronto]');
    await p.click('#exemploLog');
    await p.waitForFunction(() => !document.querySelector('#baixarCube').disabled);
    assert.equal(await p.inputValue('#entrada'), 'arri-logc4-awg4');
    assert.match(await p.textContent('#resumo'), /LogC4.*Rec\.709/);
    assert.ok(!(await p.isDisabled('#baixar3dl')) && !(await p.isDisabled('#baixarCdl')));
    await p.selectOption('#pbModo', 'duro');
    await p.waitForFunction(() => document.querySelector('#resumo').textContent.includes('preto e branco'));
    assert.equal(await p.inputValue('#pbFiltro'), 'vermelho');
    assert.equal(await p.isVisible('#efeitos'), true);
    const cinza = await p.evaluate(() => { const c = document.querySelector('#tela'), g = c.getContext('webgl2'), px = new Uint8Array(4); g.readPixels(Math.floor(c.width * 0.8), Math.floor(c.height / 2), 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return Math.max(px[0], px[1], px[2]) - Math.min(px[0], px[1], px[2]); });
    assert.ok(cinza <= 2, `pixel com cor: ${cinza}`);
    await p.selectOption('#pbModo', '');
    const download = p.waitForEvent('download');
    await p.click('#baixarCube');
    const cube = await (await download).createReadStream();
    let texto = ''; for await (const c of cube) texto += c;
    assert.match(texto, /LUT_3D_SIZE 33/);
    await p.selectOption('#plano', '');
    await p.click('#salvarLook');
    const projeto = JSON.parse(await p.evaluate(() => localStorage.getItem('lumiere:projeto')));
    assert.equal(projeto.looks.length, 1);
    assert.equal(projeto.looks[0].espacoEntrada, 'arri-logc4-awg4');
    assert.equal(projeto.referencias.length, 1);
    await p.click('#lm-idioma');
    assert.equal(await p.textContent('[data-t="exportar"]'), 'Export');
    assert.deepEqual(erros, []);
  } finally {
    await b.close();
    servidor.close();
  }
});
