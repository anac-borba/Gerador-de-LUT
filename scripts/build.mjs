import { build } from 'esbuild';
import { mkdirSync, rmSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const SAIDA = 'site';
rmSync(SAIDA, { recursive: true, force: true });
mkdirSync(SAIDA);
await build({
  entryPoints: ['src/app.ts'], bundle: true, format: 'esm', target: 'es2020', minify: true, sourcemap: true,
  alias: { 'cor-cinema': './pacote/src/index.ts' }, outfile: `${SAIDA}/app.js`,
});
await build({ entryPoints: ['src/composicao.ts'], bundle: true, format: 'esm', target: 'es2020', minify: true, sourcemap: true, alias: { 'cor-cinema': './pacote/src/index.ts' }, outfile: `${SAIDA}/composicao.js` });
await build({ entryPoints: ['src/projetos.ts'], bundle: true, format: 'esm', target: 'es2020', minify: true, sourcemap: true, alias: { 'cor-cinema': './pacote/src/index.ts' }, outfile: `${SAIDA}/projetos.js` });
await build({ entryPoints: ['src/revisao.ts'], bundle: true, format: 'esm', target: 'es2020', minify: true, sourcemap: true, alias: { 'cor-cinema': './pacote/src/index.ts' }, outfile: `${SAIDA}/revisao.js` });
writeFileSync(`${SAIDA}/revisao.css`, readFileSync('lumiere-ui/ui.css', 'utf8') + readFileSync('src/revisao.css', 'utf8'));
writeFileSync(`${SAIDA}/projetos.css`, readFileSync('lumiere-ui/ui.css', 'utf8') + readFileSync('src/projetos.css', 'utf8'));
writeFileSync(`${SAIDA}/composicao.css`, readFileSync('lumiere-ui/ui.css', 'utf8') + readFileSync('src/app.css', 'utf8') + readFileSync('src/composicao.css', 'utf8'));
writeFileSync(`${SAIDA}/app.css`, readFileSync('lumiere-ui/ui.css', 'utf8') + readFileSync('src/app.css', 'utf8'));
for (const f of ['index.html', 'composicao.html', 'projetos.html', 'revisao.html', 'monitor.js', 'manifest.webmanifest', 'icone.svg', 'capa.jpg', 'capa-central.jpg', 'exemplos']) cpSync(f, `${SAIDA}/${f}`, { recursive: true });
cpSync('lumiere-ui/archivo.woff2', `${SAIDA}/archivo.woff2`);
const versao = createHash('sha1').update(readFileSync(`${SAIDA}/app.js`)).update(readFileSync(`${SAIDA}/app.css`)).update(readFileSync(`${SAIDA}/projetos.js`)).update(readFileSync(`${SAIDA}/projetos.css`)).update(readFileSync(`${SAIDA}/revisao.js`)).update(readFileSync(`${SAIDA}/revisao.css`)).digest('hex').slice(0, 10);
const arquivos = ['./', './index.html', './app.js', './app.css', './composicao.html', './composicao.js', './composicao.css', './projetos.html', './projetos.js', './projetos.css', './revisao.html', './revisao.js', './revisao.css', './exemplos/projeto.lumiere', './monitor.js', './archivo.woff2', './manifest.webmanifest', './icone.svg', './exemplos/carruagem.jpg', './exemplos/carruagem-tingida.jpg', './exemplos/referencia.jpg', './exemplos/fundo.jpg', './exemplos/original-logc4.jpg'];
writeFileSync(`${SAIDA}/sw.js`, readFileSync('lumiere-ui/sw-modelo.js', 'utf8').replace('NOME-VERSAO', `lut-${versao}`).replace("['./', './index.html', './app.js', './app.css']", JSON.stringify(arquivos)));
console.log(`site pronto (${versao})`);
