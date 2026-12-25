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
writeFileSync(`${SAIDA}/composicao.css`, readFileSync('lumiere-ui/ui.css', 'utf8') + readFileSync('src/app.css', 'utf8') + readFileSync('src/composicao.css', 'utf8'));
writeFileSync(`${SAIDA}/app.css`, readFileSync('lumiere-ui/ui.css', 'utf8') + readFileSync('src/app.css', 'utf8'));
for (const f of ['index.html', 'composicao.html', 'monitor.js', 'manifest.webmanifest', 'icone.svg', 'exemplos']) cpSync(f, `${SAIDA}/${f}`, { recursive: true });
const versao = createHash('sha1').update(readFileSync(`${SAIDA}/app.js`)).update(readFileSync(`${SAIDA}/app.css`)).digest('hex').slice(0, 10);
const arquivos = ['./', './index.html', './app.js', './app.css', './composicao.html', './composicao.js', './composicao.css', './monitor.js', './manifest.webmanifest', './icone.svg', './exemplos/original.jpg', './exemplos/referencia.jpg', './exemplos/original-logc4.jpg'];
writeFileSync(`${SAIDA}/sw.js`, readFileSync('lumiere-ui/sw-modelo.js', 'utf8').replace('NOME-VERSAO', `lut-${versao}`).replace("['./', './index.html', './app.js', './app.css']", JSON.stringify(arquivos)));
console.log(`site pronto (${versao})`);
