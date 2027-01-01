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
    const p = await b.newPage({ bypassCSP: true, locale: 'pt-BR' });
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
    await p.setInputFiles('#fOcio', 'pacote/validacao/studio-config.ocio');
    await p.waitForFunction(() => document.querySelectorAll('#entrada optgroup[data-ocio] option').length > 40);
    await p.selectOption('#entrada', 'ocio:ARRI LogC4');
    await p.selectOption('#saida', 'ocio:sRGB - Display');
    await p.waitForFunction(() => document.querySelector('#resumo').textContent.includes('ARRI LogC4 → sRGB - Display'));
    assert.ok(!(await p.isDisabled('#baixarCube')));
    assert.ok(await p.isDisabled('#baixarDctl'));
    assert.ok(await p.isVisible('#vistaOcio'));
    assert.match(await p.inputValue('#vistaOcio'), /^ACES 2\.0 - SDR/);
    await p.setInputFiles('#fOcio', 'pacote/validacao/config-luts/config.ocio');
    await p.waitForFunction(() => /Faltam 9 LUTs/.test(document.querySelector('#ocioInfo').textContent));
    await p.setInputFiles('#fPastaOcio', 'pacote/validacao/config-luts');
    await p.waitForFunction(() => /14 de 14/.test(document.querySelector('#ocioInfo').textContent));
    assert.doesNotMatch(await p.textContent('#ocioInfo'), /Faltam/);
    assert.equal(await p.locator('#entrada option[value="ocio:visual linear"]').count(), 1);
    assert.equal(await p.locator('#saida option[value="ocio:visual linear"]').count(), 1);
    await p.selectOption('#entrada', 'ocio:visual linear');
    await p.waitForFunction(() => /não tem o espaço ACES2065-1/.test(document.querySelector('#resumo').textContent));
    assert.ok(await p.isDisabled('#baixarCube'));
    await p.selectOption('#saida', 'ocio:referencia');
    await p.waitForFunction(() => document.querySelector('#resumo').textContent.includes('visual linear → referencia'));
    await p.click('#lm-idioma');
    assert.equal(await p.inputValue('#entrada'), 'ocio:visual linear');
    assert.equal(await p.inputValue('#saida'), 'ocio:referencia');
    await p.click('#lm-idioma');
    assert.ok(!(await p.isDisabled('#baixarCube')));
    await p.selectOption('#entrada', 'arri-logc4-awg4');
    await p.selectOption('#saida', 'srgb');
    await p.selectOption('#pelicula', 'negativo500t');
    await p.waitForFunction(() => document.querySelector('#resumo').textContent.includes('500T'));
    await p.selectOption('#visualizar', 'falsaCor');
    assert.equal(await p.isVisible('#legendaExposicao'), true);
    const cores = await p.evaluate(() => { const c = document.querySelector('#efeitos'), d = c.getContext('2d').getImageData(Math.floor(c.width * 0.55), 0, Math.floor(c.width * 0.4), c.height).data; const s = new Set(); for (let i = 0; i < d.length; i += 400) if (!(d[i] === d[i + 1] && d[i + 1] === d[i + 2])) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return s.size; });
    assert.ok(cores >= 2, `falsa cor com ${cores} faixas`);
    await p.selectOption('#visualizar', '');
    await p.selectOption('#pelicula', '');
    const download = p.waitForEvent('download');
    await p.click('#baixarCube');
    const cube = await (await download).createReadStream();
    let texto = ''; for await (const c of cube) texto += c;
    assert.match(texto, /LUT_3D_SIZE 33/);
    const dctl = p.waitForEvent('download');
    await p.click('#baixarDctl');
    let codigo = ''; for await (const c of await (await dctl).createReadStream()) codigo += c;
    assert.match(codigo, /__DEVICE__ float3 transform\(/);
    assert.match(codigo, /DEFINE_CUBE_LUT\(visual\)/);
    await p.selectOption('#plano', '');
    await p.click('#salvarLook');
    const projeto = JSON.parse(await p.evaluate(() => localStorage.getItem('lumiere:projeto')));
    assert.equal(projeto.looks.length, 1);
    assert.equal(projeto.looks[0].espacoEntrada, 'arri-logc4-awg4');
    assert.equal(projeto.referencias.length, 1);
    await p.click('#lm-idioma');
    assert.equal(await p.textContent('[data-t="exportar"]'), 'Export');
    await p.setInputFiles('#fAlvo', 'tests/fixture.exr');
    await p.waitForFunction(() => /EXR (lido|read)/.test(document.querySelector('#ocioInfo').textContent));
    assert.equal(await p.inputValue('#entrada'), 'acescct');
    assert.deepEqual(erros, []);
  } finally {
    await b.close();
    servidor.close();
  }
});

test('composição: rastreia o marcador do exemplo e troca o fundo verde', async () => {
  const servidor = await servir('site');
  const b = await chromium.launch({ executablePath: navegador });
  try {
    const p = await b.newPage({ bypassCSP: true, locale: 'pt-BR' });
    const erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(`http://localhost:${servidor.address().port}/composicao.html`);
    await p.waitForSelector('html[data-pronto]');
    await p.click('#exemplo');
    await p.waitForFunction(() => /Ponto em/.test(document.querySelector('#estadoRastro').textContent));
    await p.click('#rastrear');
    await p.waitForSelector('html[data-rastreado]', { timeout: 120000 });
    assert.match(await p.textContent('#estadoRastro'), /^100 quadros rastreados/);
    const ultimo = await p.evaluate(() => { const pts = document.querySelector('#caminho polyline').getAttribute('points').trim().split(' '); return pts.at(-1).split(',').map(Number); });
    assert.ok(Math.abs(ultimo[0] - 330) < 5 && Math.abs(ultimo[1] - 149) < 5, `último ponto ${ultimo}`);
    await p.waitForTimeout(300);
    const pixel = await p.evaluate(() => { const c = document.querySelector('#tela'); return [...c.getContext('2d').getImageData(Math.round(c.width * 0.36 * 0 + 500 * c.width / 640), Math.round(150 * c.height / 360), 1, 1).data]; });
    assert.ok(!(pixel[1] > 150 && pixel[0] < 80), `ainda verde: ${pixel}`);
    const csv = p.waitForEvent('download');
    await p.click('#baixarRastro');
    assert.equal((await csv).suggestedFilename(), 'rastreamento.csv');
    assert.deepEqual(erros, []);
  } finally {
    await b.close(); servidor.close();
  }
});

test('composição: põe uma imagem na tela em perspectiva e ela acompanha a câmera', async () => {
  const servidor = await servir('site');
  const b = await chromium.launch({ executablePath: navegador });
  try {
    const p = await b.newPage({ bypassCSP: true, locale: 'pt-BR', viewport: { width: 1360, height: 900 } }), erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(`http://localhost:${servidor.address().port}/composicao.html`);
    await p.waitForSelector('html[data-pronto]');
    await p.click('#exemploTela');
    await p.waitForSelector('#cantos:visible');
    const verdes = () => p.evaluate(() => { const c = document.querySelector('#tela'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] - Math.max(d[i], d[i + 2]) > 60) n++; return n / (d.length / 4); });
    assert.ok(await verdes() < 0.004, 'a imagem cobre a tela verde');
    await p.click('#rastrearCantos');
    await p.waitForSelector('html[data-cantos]', { timeout: 120000 });
    assert.match(await p.textContent('#estadoCantos'), /^100 quadros rastreados/);
    await p.fill('#tempo', '985'); await p.dispatchEvent('#tempo', 'input');
    await p.waitForFunction(() => document.querySelector('#tc').textContent > '00:00:03:20');
    assert.ok(!(await p.isVisible('#cantos')), 'os cantos só se ajustam no começo');
    assert.ok(await verdes() < 0.01, `no fim ainda cobre: ${await verdes()}`);
    await p.click('#tirarTela');
    assert.ok(await verdes() > 0.1);
    assert.deepEqual(erros, []);
  } finally { await b.close(); servidor.close(); }
});

test('cor do filme inteiro: mostra os planos com o visual, aponta o que destoa e abre o escolhido', async () => {
  const servidor = await servir('site');
  const b = await chromium.launch({ executablePath: navegador });
  try {
    const p = await b.newPage({ bypassCSP: true, locale: 'pt-BR', viewport: { width: 1360, height: 900 } }), erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(`http://localhost:${servidor.address().port}/`);
    await p.waitForSelector('html[data-pronto]');
    assert.match(await p.textContent('#filmeResumo'), /^$|aparecem aqui/);
    const fotos = await p.evaluate(() => ['#7a6a58', '#806f5c', '#75664f', '#20304a'].map((cor) => { const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, 64, 36); return c.toDataURL('image/png').split(',')[1]; }));
    await p.setInputFiles('#fFilme', fotos.map((f, i) => ({ name: `cena ${i + 1}.png`, mimeType: 'image/png', buffer: Buffer.from(f, 'base64') })));
    await p.waitForFunction(() => document.querySelectorAll('#filmeGrade button').length === 4);
    assert.equal(await p.textContent('#filmeResumo'), 'cena 4 destoa dos outros.');
    assert.match(await p.textContent('#filmeGrade .destoa small'), /Mais (escuro e frio|frio e escuro)/);
    await p.selectOption('#saida', 'rec709-g24');
    await p.click('#filmeOriginal');
    assert.equal(await p.getAttribute('#filmeOriginal', 'aria-pressed'), 'true');
    await p.waitForTimeout(400);
    const pixel = await p.evaluate(() => [...document.querySelector('#filmeGrade canvas').getContext('2d').getImageData(5, 5, 1, 1).data.slice(0, 3)]);
    assert.deepEqual(pixel, [0x7a, 0x6a, 0x58]);
    await p.click('#filmeGrade .destoa');
    await p.waitForFunction(() => !document.querySelector('#tela').hidden);
    await p.click('#filmeLimpar');
    await p.waitForFunction(() => !document.querySelector('#filmeGrade button'));
    assert.deepEqual(erros, []);
  } finally { await b.close(); servidor.close(); }
});

test('cor: medidores, curva, rodas, pele, daltonismo, comparação de LUTs e planos igualados', async () => {
  const servidor = await servir('site');
  const b = await chromium.launch({ executablePath: navegador, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ bypassCSP: true, locale: 'pt-BR', viewport: { width: 1360, height: 900 } }), erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(`http://localhost:${servidor.address().port}/`);
    await p.waitForSelector('html[data-pronto]');
    await p.click('#exemplo');
    await p.waitForSelector('#medidores:visible');
    const claro = (id) => p.evaluate((x) => { const c = document.getElementById(x), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] > 120; return n; }, id);
    await p.waitForTimeout(400);
    assert.ok(await claro('grafOnda') > 500 && await claro('grafVetor') > 50);
    await p.click('[data-grafico=parada]');
    assert.equal(await p.getAttribute('[data-grafico=parada]', 'aria-pressed'), 'true');
    assert.ok(await p.isDisabled('#finoNeutro'));
    await p.focus('#curvaPontos button:nth-child(3)');
    for (let i = 0; i < 5; i++) await p.keyboard.press('ArrowUp');
    assert.match(await p.getAttribute('#curvaPontos button:nth-child(3)', 'aria-label'), /: 60$/);
    const roda = p.locator('.roda button').first();
    await roda.scrollIntoViewIfNeeded();
    const q = await roda.boundingBox();
    await p.mouse.click(q.x + q.width * 0.8, q.y + q.height * 0.5);
    assert.ok(parseFloat(await roda.locator('i').evaluate((e) => e.style.left)) > 70);
    await p.click('#finoNeutro');
    assert.ok(await p.isDisabled('#finoNeutro'));
    for (const v of ['pele', 'protanopia', 'tritanopia', 'deuteranopia']) await p.selectOption('#visualizar', v);
    assert.match(await p.textContent('#confusao'), /cores/i);
    await p.click('#variasFilmes');
    await p.waitForFunction(() => document.querySelectorAll('#variasGrade button').length === 10);
    await p.locator('#variasGrade button').nth(5).click();
    assert.notEqual(await p.inputValue('#pelicula'), '');
    await p.setInputFiles('#fFilme', ['carruagem.jpg', 'fundo.jpg', 'referencia.jpg'].map((f) => `exemplos/${f}`));
    await p.waitForFunction(() => document.querySelectorAll('#filmeGrade button').length === 3);
    await p.click('#filmeIgualar');
    await p.waitForSelector('#filmeZip:visible');
    const zip = p.waitForEvent('download');
    await p.click('#filmeZip');
    assert.equal((await zip).suggestedFilename(), 'luts_por_plano.zip');
    assert.equal((await p.request.get(`http://localhost:${servidor.address().port}/resolve/Lumiere.lua`)).status(), 200);
    assert.deepEqual(erros, []);
  } finally { await b.close(); servidor.close(); }
});

test('composição: apaga a marca da parede em todos os quadros e estabiliza', { timeout: 180000 }, async () => {
  const servidor = await servir('site');
  const b = await chromium.launch({ executablePath: navegador });
  try {
    const p = await b.newPage({ bypassCSP: true, locale: 'pt-BR', viewport: { width: 1360, height: 900 } }), erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(`http://localhost:${servidor.address().port}/composicao.html`);
    await p.waitForSelector('html[data-pronto]');
    await p.click('#exemploApagar');
    await p.waitForSelector('html[data-mascara]', { timeout: 120000 });
    assert.match(await p.textContent('#mEstado'), /^A máscara acompanha os 100 quadros/);
    const faixa = (x, y) => p.evaluate(([X, Y]) => { const d = document.querySelector('#tela').getContext('2d').getImageData(X - 20, Y - 20, 40, 40).data, v = []; for (let i = 0; i < d.length; i += 4) v.push(d[i]); return Math.max(...v) - Math.min(...v); }, [x, y]);
    assert.ok(await faixa(510, 152) < 40, 'a marca some no começo');
    await p.locator('#tempo').fill('950');
    await p.waitForTimeout(500);
    assert.ok(await faixa(331, 149) < 40, 'e continua fora no fim, com a câmera em outro lugar');
    await p.check('#estAtivo');
    await p.waitForSelector('html[data-estavel]', { timeout: 120000 });
    assert.match(await p.textContent('#estInfo'), /^Estável/);
    await p.evaluate(() => scrollTo(0, 0));
    await p.click('#mDesenhar');
    const q = await p.locator('#tela').boundingBox();
    for (const [x, y] of [[0.3, 0.38], [0.4, 0.38], [0.43, 0.9]]) await p.mouse.click(q.x + q.width * x, q.y + q.height * y);
    await p.click('#mDesenhar');
    await p.waitForSelector('#caminho polygon');
    await p.selectOption('#mUso', 'desfocar');
    assert.ok(await p.isVisible('#mBlur') && !(await p.isVisible('#mLuz')));
    assert.deepEqual(erros, []);
  } finally { await b.close(); servidor.close(); }
});

test('tour: passa pelos passos, fecha com Esc e não volta sozinho', async () => {
  const servidor = await servir('site');
  const b = await chromium.launch({ executablePath: navegador });
  try {
    const p = await b.newPage({ locale: 'pt-BR', viewport: { width: 1280, height: 800 } }), erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(`http://localhost:${servidor.address().port}/`);
    await p.waitForSelector('html[data-pronto]');
    await p.click('#lm-ajuda');
    await p.waitForSelector('.lm-tour');
    const passos = Number((await p.textContent('.lm-tour small')).split('/')[1]), textos = new Set();
    for (let i = 0; i < passos; i++) {
      textos.add(await p.textContent('.lm-tour p'));
      assert.equal(await p.locator('.lm-alvo').count(), 1);
      const q = await p.locator('.lm-tour').boundingBox();
      assert.ok(q.x >= 0 && q.y >= 0 && q.x + q.width <= 1280 && q.y + q.height <= 800, `passo ${i + 1} fora da tela`);
      await p.click('[data-tour=proximo]');
    }
    assert.ok(passos >= 3 && textos.size === passos);
    assert.equal(await p.locator('.lm-tour, .lm-alvo').count(), 0);
    await p.click('#lm-ajuda');
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('.lm-tour').count(), 0);
    assert.ok(await p.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('lumiere:tour:'))));
    assert.deepEqual(erros, []);
  } finally { await b.close(); servidor.close(); }
});
