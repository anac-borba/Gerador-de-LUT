import {
  ESPACOS, EXTENSOES_DE_LUT, criarConversao, parseOcioConfig, createProcessor, supportedColorSpaces, referencedFiles, NaoSuportado, readExr, exrRgb, toCcc, type ConfigOcio, blackAndWhite, PRESETS_PB, filmLook, PELICULAS, falseColor, zone, luma, imageStats, createTransfer, generateLut, toDctl, toCube, to3dl, parseCube, parse3dl, applyLut,
  labToRgb, fitCdl, toCc, parseCdl, cdlToFunction, addToProject, novoId,
  type Lut, type ImageStats, type ColorFn, type Rgb, type Cdl, type Projeto,
} from 'cor-cinema';
import { criarFilme } from './filme';
import { aplicarFino, DALTONISMOS, parecePele, simularDaltonismo } from './ajustefino';
import { coresPrincipais, pares } from './confusao';
import { criarMedidores } from './medidores';
import { criarRodas } from './rodas';
import { criarVarias } from './varias';
import { esc, imagem, iniciar, t, avisar, baixar, obterProjeto, atualizarProjeto, aoMudarProjeto, idiomaAtual, miniatura, planoDoEndereco } from '../lumiere-ui/ui';
import { criarTour } from '../lumiere-ui/tour';
import { TEXTOS } from './textos';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const LARGURA_ANALISE = 640;

type Midia = HTMLImageElement | HTMLVideoElement;
let estRef: ImageStats | null = null;
let estAlvo: ImageStats | null = null;
let midia: Midia | null = null;
let quadroAlvo: ImageData | null = null;
let lut: Lut | null = null;
let externa: { nome: string; fn: ColorFn } | null = null;
let nomeRef = 'referencia';
let refDataUrl = '';
let cortina = 0.5;
let cdlAtual: { cdl: Cdl; erroMedio: number } | null = null;

const ehVideo = () => midia instanceof HTMLVideoElement;
const dimensoes = (m: Midia) => (m instanceof HTMLVideoElement ? [m.videoWidth, m.videoHeight] : [m.naturalWidth, m.naturalHeight]);

iniciar({ ferramenta: 'lut', titulo: { pt: 'Gerador de LUT', en: 'LUT Generator' }, textos: TEXTOS, aoTrocarIdioma: () => { if (document.documentElement.dataset.pronto) preencherEspacos(); }, offline: './sw.js' });
criarTour('lut', [
  { alvo: '#zRef', pt: 'Escolha a imagem com a cor que você quer copiar.', en: 'Pick the image whose color you want to copy.' },
  { alvo: '#zAlvo', pt: 'Depois, a foto ou o vídeo que vai receber essa cor.', en: 'Then the photo or video that gets that color.' },
  { alvo: '#exemplo', pt: 'Ou veja pronto com um quadro de filme.', en: 'Or see it done with a film frame.' },
  { alvo: '.barra', pt: 'No fim, exporte o .cube e abra no seu programa de edição.', en: 'When you’re done, export the .cube and open it in your editor.' },
]);

const tela = $<HTMLCanvasElement>('tela');
const gl = tela.getContext('webgl2', { preserveDrawingBuffer: true });
let prog: WebGLProgram | null = null, texMidia: WebGLTexture | null = null, texLut: WebGLTexture | null = null;
if (gl) {
  const vs = `#version 300 es
    in vec2 p; out vec2 uv;
    void main(){ uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
  const fs = `#version 300 es
    precision highp float; precision highp sampler3D;
    in vec2 uv; out vec4 cor;
    uniform sampler2D midia; uniform sampler3D lut; uniform float n, corte;
    void main(){
      vec3 c = texture(midia, uv).rgb;
      vec3 g = texture(lut, c * ((n - 1.) / n) + .5 / n).rgb;
      cor = vec4(uv.x < corte ? c : g, 1.);
    }`;
  const sh = (tipo: number, src: string) => { const o = gl.createShader(tipo)!; gl.shaderSource(o, src); gl.compileShader(o); return o; };
  prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  texMidia = gl.createTexture(); texLut = gl.createTexture();
  gl.uniform1i(gl.getUniformLocation(prog, 'midia'), 0);
  gl.uniform1i(gl.getUniformLocation(prog, 'lut'), 1);
}

function enviarLut(l: Lut) {
  if (!gl || !prog) return;
  const N = l.tamanho, px = new Float32Array(N * N * N * 4);
  for (let i = 0, j = 0; i < l.dados.length; i += 3, j += 4) { px[j] = l.dados[i]; px[j + 1] = l.dados[i + 1]; px[j + 2] = l.dados[i + 2]; px[j + 3] = 1; }
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, texLut);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, N, N, N, 0, gl.RGBA, gl.FLOAT, px);
  [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((p) => gl.texParameteri(gl.TEXTURE_3D, p, gl.LINEAR));
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R].forEach((p) => gl.texParameteri(gl.TEXTURE_3D, p, gl.CLAMP_TO_EDGE));
  gl.uniform1f(gl.getUniformLocation(prog, 'n'), N);
}

function desenhar() {
  if (!midia || !lut) return;
  const [w, h] = dimensoes(midia);
  if (!w) return;
  if (gl && prog) {
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texMidia);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, midia);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1f(gl.getUniformLocation(prog, 'corte'), cortina);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  } else {
    const g = tela.getContext('2d')!;
    tela.width = w; tela.height = h; g.drawImage(midia, 0, 0);
    const id = g.getImageData(0, 0, w, h), corte = Math.round(w * cortina);
    for (let y = 0; y < h; y++) for (let x = corte; x < w; x++) {
      const i = (y * w + x) * 4, c = applyLut(lut, id.data[i] / 255, id.data[i + 1] / 255, id.data[i + 2] / 255, 'tetraedrica');
      id.data[i] = c[0] * 255; id.data[i + 1] = c[1] * 255; id.data[i + 2] = c[2] * 255;
    }
    g.putImageData(id, 0, 0);
  }
  $('cortina').style.left = cortina * 100 + '%';
  atualizarEfeitos();
  medir();
}

function comoImageData(el: CanvasImageSource, w: number, h: number) {
  const e = Math.min(1, LARGURA_ANALISE / w), cv = document.createElement('canvas');
  cv.width = Math.round(w * e); cv.height = Math.round(h * e);
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(el, 0, 0, cv.width, cv.height);
  return g.getImageData(0, 0, cv.width, cv.height);
}

const carregarImg = (src: string) => new Promise<HTMLImageElement>((ok, erro) => { const im = new Image(); im.onload = () => ok(im); im.onerror = erro; im.src = src; });

const nomeDoEspaco = (nome: string) => (idiomaAtual() === 'en' ? nome.replace('gama', 'gamma') : nome);
const lim = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const entrada = () => $<HTMLSelectElement>('entrada').value;
const saida = () => $<HTMLSelectElement>('saida').value;

let configOcio: ConfigOcio | null = null;

function conversaoOcio(de: string, para: string) {
  const ocio = (id: string) => id.startsWith('ocio:');
  if (!configOcio) throw new Error(t('ocioSemConfig'));
  const ponte = configOcio.papeis.aces_interchange ?? 'ACES2065-1';
  if (!(ocio(de) && ocio(para)) && !configOcio.espacos.some((e) => [e.nome, ...e.aliases].some((n) => n.toLowerCase() === ponte.toLowerCase()))) throw new Error(t('ocioSemAces'));
  const lado = (id: string, ida: boolean) => ocio(id) ? id.slice(5) : null;
  const a = lado(de, true), b = lado(para, false);
  const vista = $<HTMLSelectElement>('vistaOcio').value || undefined;
  const pA = a ? createProcessor(configOcio, a, b ?? ponte, {}, vista) : null;
  const pB = b ? createProcessor(configOcio, a ?? ponte, b, {}, vista) : null;
  if (a && b) return pA!;
  if (a) { const f = criarConversao('aces2065-1', para); return (v: Rgb) => f(pA!(v)); }
  const f = criarConversao(de, 'aces2065-1'); return (v: Rgb) => pB!(f(v));
}

function conversaoTecnica(): ColorFn {
  const f = entrada().startsWith('ocio:') || saida().startsWith('ocio:')
    ? conversaoOcio(entrada(), saida())
    : criarConversao(entrada(), saida(), { altasLuzes: $<HTMLSelectElement>('altas').value as 'suave' | 'cortar' });
  return (r, g, b) => f([r, g, b]).map(lim) as Rgb;
}

function erroDaConversao(): string | null {
  try { conversaoTecnica()(0.18, 0.18, 0.18); return null; }
  catch (e) { return (e as Error).message; }
}

function reescolherEspacos(escolhas: { entrada: string; saida: string }) {
  for (const id of ['entrada', 'saida'] as const) {
    const sel = $<HTMLSelectElement>(id);
    sel.value = [...sel.options].some((o) => o.value === escolhas[id]) ? escolhas[id] : 'srgb';
  }
}

function usarConfigOcio(config: ConfigOcio) {
  const antes = { entrada: entrada(), saida: saida() };
  configOcio = config;
  preencherOcio();
  reescolherEspacos(antes);
  if (Object.values(antes).some((v) => v.startsWith('ocio:'))) analisarAlvo();
}

function preencherOcio() {
  document.querySelectorAll('optgroup[data-ocio]').forEach((g) => g.remove());
  if (!configOcio) return;
  const listas = { entrada: supportedColorSpaces(configOcio, 'entrada'), saida: supportedColorSpaces(configOcio, 'saida') }, esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  for (const id of ['entrada', 'saida'] as const) {
    const g = document.createElement('optgroup');
    g.dataset.ocio = '1'; g.label = configOcio.nome ?? 'OCIO';
    g.innerHTML = listas[id].map((n) => `<option value="ocio:${esc(n)}">${esc(n)}</option>`).join('');
    $(id).appendChild(g);
  }
  const vistas = configOcio.transformacoesDeVista.map((v) => v.nome);
  const sel = $<HTMLSelectElement>('vistaOcio'), antes = sel.value;
  sel.innerHTML = vistas.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
  sel.value = vistas.find((n) => n === antes) ?? vistas.find((n) => n.startsWith('ACES 2.0 - SDR')) ?? configOcio.vistaPadrao ?? vistas[0] ?? '';
  sel.hidden = !vistas.length;
  const faltam = referencedFiles(configOcio).filter((r) => r.chave === undefined).map((r) => r.src);
  $('ocioInfo').textContent = t('ocioInfo', { n: configOcio.espacos.length, s: new Set([...listas.entrada, ...listas.saida]).size, c: configOcio.nome ?? '' })
    + (faltam.length ? ` ${t('ocioFaltam', { n: faltam.length, l: faltam.slice(0, 3).join(', ') + (faltam.length > 3 ? '…' : '') })}` : '');
}

async function abrirOcio(f: File) {
  try { usarConfigOcio(parseOcioConfig(await f.text())); }
  catch (e) { $('ocioInfo').textContent = (e as Error).message; }
}

function caminhoRelativo(de: string[], para: string[]) {
  let i = 0;
  while (i < de.length && de[i] === para[i]) i++;
  return [...de.slice(i).map(() => '..'), ...para.slice(i)].join('/');
}

async function abrirPastaOcio(lista: File[]) {
  const partes = (f: File) => f.webkitRelativePath.split('/');
  const [ocio] = lista.filter((f) => /\.ocio$/i.test(f.name))
    .sort((a, b) => partes(a).length - partes(b).length || Number(b.name === 'config.ocio') - Number(a.name === 'config.ocio') || a.name.localeCompare(b.name));
  if (!ocio) { $('ocioInfo').textContent = t('ocioPastaSemConfig'); return; }
  try {
    const texto = await ocio.text(), base = partes(ocio).slice(0, -1);
    const cubos = new Map(lista.filter((f) => EXTENSOES_DE_LUT.test(f.name)).map((f) => [caminhoRelativo(base, partes(f)), f]));
    const citados = referencedFiles(parseOcioConfig(texto, Object.fromEntries([...cubos.keys()].map((k) => [k, '']))));
    const chaves = [...new Set(citados.flatMap((r) => r.chave ?? []))];
    const conteudo = await Promise.all(chaves.map(async (k) => [k, await cubos.get(k)!.text()] as const));
    usarConfigOcio(parseOcioConfig(texto, Object.fromEntries(conteudo)));
  } catch (e) { $('ocioInfo').textContent = (e as Error).message; }
}

async function abrirExrComoAlvo(f: File) {
  try {
    const img = await readExr(await f.arrayBuffer());
    const c = img.atributos.chromaticities as number[] | undefined;
    const espaco = c && Math.abs(c[0] - 0.7347) < 0.01 ? 'aces2065-1' : c && Math.abs(c[0] - 0.713) < 0.01 ? 'acescg' : 'linear-rec709';
    const conv = criarConversao(espaco, 'acescct');
    const s = Math.min(1, 1920 / img.largura), W = Math.round(img.largura * s), H = Math.round(img.altura * s);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d')!, d = g.createImageData(W, H);
    const [R, G, B] = exrRgb(img);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = Math.min(img.altura - 1, Math.floor(y / s)) * img.largura + Math.min(img.largura - 1, Math.floor(x / s));
      const [r, gg, b] = conv([R[i], G[i], B[i]]).map(lim), o = (y * W + x) * 4;
      d.data[o] = r * 255; d.data[o + 1] = gg * 255; d.data[o + 2] = b * 255; d.data[o + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    $<HTMLSelectElement>('entrada').value = 'acescct';
    await definirAlvo(cv.toDataURL('image/png'), false);
    $('ocioInfo').textContent = t('exrComoAcescct', { e: espaco });
  } catch (e) { $('ocioInfo').textContent = (e as Error).message; }
}

function convertida(img: ImageData): ImageData {
  if (entrada() === saida()) return img;
  const f = conversaoTecnica(), out = new ImageData(img.width, img.height);
  for (let i = 0; i < img.data.length; i += 4) {
    const [r, g, b] = f(img.data[i] / 255, img.data[i + 1] / 255, img.data[i + 2] / 255);
    out.data[i] = r * 255; out.data[i + 1] = g * 255; out.data[i + 2] = b * 255; out.data[i + 3] = 255;
  }
  return out;
}

const marcarExemplo = (id = '') => ['exemplo', 'exemploLog'].forEach((b) => $(b).setAttribute('aria-pressed', String(b === id)));

async function definirRef(src: string, nome: string) {
  marcarExemplo();
  const im = await carregarImg(src);
  estRef = imageStats(comoImageData(im, im.naturalWidth, im.naturalHeight));
  nomeRef = nome.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_') || 'referencia';
  refDataUrl = src.startsWith('data:') ? src : miniatura(im, im.naturalWidth, im.naturalHeight, 320);
  $('mRef').style.backgroundImage = `url("${src}")`;
  $<HTMLImageElement>('refImg').src = src;
  $('ref').hidden = false;
  externa = null;
  desenharPaleta();
  recalcular();
}

async function definirAlvo(src: string, video: boolean) {
  marcarExemplo();
  if (midia instanceof HTMLVideoElement) midia.pause();
  if (video) {
    const v = document.createElement('video');
    Object.assign(v, { src, muted: true, loop: true, playsInline: true, crossOrigin: 'anonymous' });
    await new Promise((ok) => { v.onloadeddata = ok; });
    v.play();
    midia = v;
    quadroAlvo = comoImageData(v, v.videoWidth, v.videoHeight);
    $('mAlvo').style.backgroundImage = 'none';
    const laco = () => { if (midia === v) { desenhar(); requestAnimationFrame(laco); } };
    laco();
  } else {
    const im = await carregarImg(src);
    midia = im;
    quadroAlvo = comoImageData(im, im.naturalWidth, im.naturalHeight);
    $('mAlvo').style.backgroundImage = `url("${src}")`;
  }
  ($('visor').querySelector('.vazio') as HTMLElement).hidden = true;
  tela.hidden = false;
  $('visor').classList.add('com-midia');
  analisarAlvo();
}

function analisarAlvo() {
  if (quadroAlvo && !erroDaConversao()) estAlvo = imageStats(convertida(quadroAlvo));
  recalcular();
}

const efeitos = $<HTMLCanvasElement>('efeitos');
let ruido: HTMLCanvasElement | null = null;

function opcoesPb() {
  const modo = $<HTMLSelectElement>('pbModo').value;
  if (!modo) return null;
  const v = (id: string) => +$<HTMLInputElement>(id).value;
  return {
    filtro: $<HTMLSelectElement>('pbFiltro').value as 'nenhum',
    exposicao: v('pbExp') / 10, contraste: v('pbCon') / 100,
    pretos: PRESETS_PB[modo].pretos, brancos: PRESETS_PB[modo].brancos,
    halacao: v('pbHal') / 100, grao: v('pbGrao') / 100, brilho: modo === 'sonho' ? PRESETS_PB.sonho.brilho : 0,
  };
}

function aplicarPreset() {
  const modo = $<HTMLSelectElement>('pbModo').value;
  $('pbAjustes').hidden = !modo;
  if (modo) {
    const p = PRESETS_PB[modo];
    $<HTMLSelectElement>('pbFiltro').value = p.filtro!;
    ([['pbExp', p.exposicao! * 10, 'oExp'], ['pbCon', p.contraste! * 100, 'oPbCon'], ['pbHal', p.halacao * 100, 'oHal'], ['pbGrao', p.grao * 100, 'oGrao']] as [string, number, string][])
      .forEach(([id, v, out]) => { $<HTMLInputElement>(id).value = String(Math.round(v)); $(out).textContent = String(Math.round(v)); });
  }
  recalcular();
}

function opcoesPelicula() {
  const id = $<HTMLSelectElement>('pelicula').value;
  if (!id) return null;
  return { p: PELICULAS[id], intensidade: +$<HTMLInputElement>('peInt').value / 100, halacao: +$<HTMLInputElement>('peHal').value / 100, grao: +$<HTMLInputElement>('peGrao').value / 100 };
}

function aplicarPelicula() {
  const pe = opcoesPelicula();
  $('peAjustes').hidden = !pe;
  if (pe) {
    $<HTMLInputElement>('peHal').value = String(Math.round(pe.p.halacao * 100)); $('oPeHal').textContent = $<HTMLInputElement>('peHal').value;
    $<HTMLInputElement>('peGrao').value = String(Math.round(pe.p.grao * 100)); $('oPeGrao').textContent = $<HTMLInputElement>('peGrao').value;
  }
  $('visor').classList.toggle('tremor', !!pe && $<HTMLInputElement>('peTremor').checked);
  recalcular();
}

function comPb(fn: ColorFn): ColorFn {
  const pe = opcoesPelicula(), op = opcoesPb();
  let f = fn;
  if (pe) { const look = filmLook(pe.p, pe.intensidade), base = f; f = (r, g, b) => look(...base(r, g, b)); }
  if (op) { const pb = blackAndWhite(op), base = f; f = (r, g, b) => pb(...base(r, g, b)); }
  return f;
}

function opcoesEfeitos() {
  const pb = opcoesPb(), pe = opcoesPelicula();
  if (!pb && !pe) return null;
  return { halacao: Math.max(pb?.halacao ?? 0, pe?.halacao ?? 0), grao: Math.max(pb?.grao ?? 0, pe?.grao ?? 0), brilho: pb?.brilho ?? 0, vermelho: !pb };
}

function pintarEfeitos(g: CanvasRenderingContext2D, fonte: CanvasImageSource, w: number, h: number, x0: number) {
  const op = opcoesEfeitos();
  if (!op) return;
  g.save();
  g.beginPath(); g.rect(x0, 0, w - x0, h); g.clip();
  const brilho = Math.min(1, op.halacao + op.brilho);
  if (brilho > 0) {
    const raio = Math.max(2, Math.round(Math.max(w, h) * (0.008 + 0.025 * brilho)));
    const filtro = `blur(${raio}px) brightness(${0.55 + op.brilho * 0.5}) contrast(${2.2 - op.brilho})`;
    if (op.vermelho) {
      const aux = document.createElement('canvas'); aux.width = w; aux.height = h;
      const ag = aux.getContext('2d')!;
      ag.filter = `blur(${raio}px) brightness(0.42) contrast(3.4)`; ag.drawImage(fonte, 0, 0, w, h); ag.filter = 'none';
      ag.globalCompositeOperation = 'multiply'; ag.fillStyle = '#ff4a2a'; ag.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.15 + 0.5 * brilho;
      g.drawImage(aux, 0, 0);
    } else {
      g.globalCompositeOperation = 'screen';
      g.globalAlpha = 0.25 + 0.55 * brilho;
      g.filter = filtro;
      g.drawImage(fonte, 0, 0, w, h);
      g.filter = 'none';
    }
  }
  if (op.grao > 0) {
    if (!ruido) {
      ruido = document.createElement('canvas'); ruido.width = ruido.height = 256;
      const rg = ruido.getContext('2d')!, id = rg.createImageData(256, 256);
      for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (Math.random() + Math.random() + Math.random() - 1.5) * 90; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      rg.putImageData(id, 0, 0);
    }
    g.globalCompositeOperation = 'overlay';
    g.globalAlpha = op.grao * 0.55;
    g.fillStyle = g.createPattern(ruido, 'repeat')!;
    const e = Math.max(1, Math.round(w / 1400));
    g.setTransform(e, 0, 0, e, 0, 0);
    g.fillRect(0, 0, w / e, h / e);
  }
  g.restore();
}

let versaoVisual = 0, cacheVisual: { chave: string; canvas: HTMLCanvasElement } | null = null;

function imagemDeExposicao(modo: string): HTMLCanvasElement {
  const chave = `${modo}-${versaoVisual}-${tela.width}x${tela.height}-${$<HTMLSelectElement>('pbModo').value}-${$<HTMLSelectElement>('pelicula').value}`;
  if (cacheVisual?.chave === chave) return cacheVisual.canvas;
  const c = document.createElement('canvas'); c.width = tela.width; c.height = tela.height;
  const g = c.getContext('2d')!;
  g.drawImage(tela, 0, 0);
  pintarEfeitos(g, tela, c.width, c.height, 0);
  const img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  if (DALTONISMOS.includes(modo)) simularDaltonismo(d, modo);
  else for (let i = 0; i < d.length; i += 4) {
    if (modo === 'pele') { const k = parecePele(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255), v = luma(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255) * 150; for (let c = 0; c < 3; c++) d[i + c] = d[i + c] * k + v * (1 - k); continue; }
    const y = luma(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
    if (modo === 'zonas') { const v = (zone(y) / 10) * 255; d[i] = d[i + 1] = d[i + 2] = v; continue; }
    const f = falseColor(y);
    if (f.cor[0] + f.cor[1] + f.cor[2] === 0) { const v = y * 255 * 0.9; d[i] = d[i + 1] = d[i + 2] = v; } else { d[i] = f.cor[0]; d[i + 1] = f.cor[1]; d[i + 2] = f.cor[2]; }
  }
  g.putImageData(img, 0, 0);
  cacheVisual = { chave, canvas: c };
  return c;
}

function atualizarEfeitos() {
  const op = opcoesEfeitos(), modo = $<HTMLSelectElement>('visualizar').value;
  $('legendaExposicao').hidden = modo !== 'falsaCor' && modo !== 'zonas';
  efeitos.hidden = (!op && !modo) || tela.hidden;
  if (efeitos.hidden) return;
  if (efeitos.width !== tela.width || efeitos.height !== tela.height) { efeitos.width = tela.width; efeitos.height = tela.height; }
  const g = efeitos.getContext('2d')!;
  g.clearRect(0, 0, efeitos.width, efeitos.height);
  const x0 = Math.round(tela.width * cortina);
  if (modo) {
    g.save(); g.beginPath(); g.rect(x0, 0, tela.width - x0, tela.height); g.clip();
    g.drawImage(imagemDeExposicao(modo), 0, 0); g.restore();
    return;
  }
  pintarEfeitos(g, tela, tela.width, tela.height, x0);
}

function funcaoCompleta(semConversao = false): ColorFn | null {
  const f = funcaoBase(semConversao);
  return f ? comPb(f) : f;
}

function funcaoBase(semConversao = false): ColorFn | null {
  if (externa) { const fora = externa.fn, fino = aplicarFino(rodas.ajuste); return fino ? (r, g, b) => fino(...fora(r, g, b)) : fora; }
  const tec: ColorFn = semConversao ? (r, g, b) => [r, g, b] : conversaoTecnica(), look = lookNoDisplay();
  return look ? (r, g, b) => look(...tec(r, g, b)) : tec;
}

function copiaDaReferencia(): ColorFn | null {
  if (!estRef || !estAlvo) return null;
  const look = createTransfer(estRef, estAlvo, { contraste: +$<HTMLInputElement>('contraste').value / 100 });
  const k = +$<HTMLInputElement>('intensidade').value / 100;
  return (r, g, b) => { const l = look(r, g, b); return [r + (l[0] - r) * k, g + (l[1] - g) * k, b + (l[2] - b) * k]; };
}

/** O visual inteiro, já no espaço da tela: cópia da referência, curva e rodas, com a pele devolvida no fim. */
function lookNoDisplay(): ColorFn | null {
  const copia = copiaDaReferencia(), fino = aplicarFino(rodas.ajuste), pele = rodas.ajuste.pele;
  if (!copia && !fino) return null;
  const f: ColorFn = copia && fino ? (r, g, b) => fino(...copia(r, g, b)) : (copia ?? fino)!;
  if (!pele) return f;
  return (r, g, b) => { const l = f(r, g, b), k = pele * parecePele(r, g, b); return [l[0] + (r - l[0]) * k, l[1] + (g - l[1]) * k, l[2] + (b - l[2]) * k]; };
}

function dctlPossivel() {
  return !entrada().startsWith('ocio:') && !saida().startsWith('ocio:') && !externa && !opcoesPb() && !opcoesPelicula() && (!!lookNoDisplay() || entrada() !== saida());
}

function baixarDctl() {
  if (!dctlPossivel()) return;
  const look = lookNoDisplay();
  const texto = toDctl(entrada(), saida(), {
    altasLuzes: $<HTMLSelectElement>('altas').value as 'suave' | 'cortar',
    lut: look ? generateLut(look, 33, 1) : undefined,
    titulo: resumo(),
  });
  baixar(new Blob([texto], { type: 'text/plain' }), `${nomeBase().replace(/[^\w-]+/g, '_')}.dctl`);
}

const filme = criarFilme({
  luts: () => {
    const fn = externa || entrada() === saida() ? null : funcaoCompleta(true);
    return { camera: lut, tela: fn ? generateLut(fn, 33, 1) : lut };
  },
  abrir: async (f) => {
    if (!f.avulso) { $<HTMLSelectElement>('entrada').value = 'srgb'; $<HTMLSelectElement>('saida').value = 'srgb'; $<HTMLSelectElement>('plano').value = f.id; }
    await definirAlvo(f.src, false);
    $('visor').scrollIntoView({ block: 'nearest' });
  },
});
const rodas = criarRodas(() => recalcular());
const quadroPequeno = document.createElement('canvas');
function quadroComCor(): ImageData | null {
  if (!midia || !lut) return null;
  const [w, h] = dimensoes(midia);
  if (!w) return null;
  quadroPequeno.width = Math.min(320, w); quadroPequeno.height = Math.max(1, Math.round((quadroPequeno.width * h) / w));
  const g = quadroPequeno.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(midia, 0, 0, quadroPequeno.width, quadroPequeno.height);
  const im = g.getImageData(0, 0, quadroPequeno.width, quadroPequeno.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const c = applyLut(lut, d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, 'tetraedrica'); d[i] = c[0] * 255; d[i + 1] = c[1] * 255; d[i + 2] = c[2] * 255; }
  return im;
}
const medir = criarMedidores(quadroComCor);
const compararLuts = criarVarias({
  atual: () => ({ imagem: quadroAlvo, lut }),
  base: () => (!externa && erroDaConversao() ? null : funcaoBase()),
  usar: (nome, fn) => { externa = { nome, fn }; avisar(t('lutExterna', { n: nome })); recalcular(); },
  escolher: (campo, valor) => {
    $<HTMLSelectElement>('pelicula').value = ''; $<HTMLSelectElement>('pbModo').value = '';
    $<HTMLSelectElement>(campo).value = valor;
    aplicarPreset(); aplicarPelicula();
  },
});

function conferirCores() {
  const tipo = $<HTMLSelectElement>('visualizar').value, caixa = $('confusao');
  caixa.hidden = !DALTONISMOS.includes(tipo);
  const im = caixa.hidden ? null : quadroComCor();
  if (!im) return;
  const achados = pares(coresPrincipais(im.data), tipo).slice(0, 4);
  caixa.replaceChildren(document.createTextNode(t(achados.length ? 'confundem' : 'naoConfundem')), ...achados.map((par) => { const s = document.createElement('span'); s.append(...par.map((c) => { const i = document.createElement('i'); i.style.background = `rgb(${c.map(Math.round).join(',')})`; return i; })); return s; }));
}

let agendado = 0;
function recalcular() {
  versaoVisual++;
  cancelAnimationFrame(agendado);
  agendado = requestAnimationFrame(() => {
    const erro = externa ? null : erroDaConversao(), fn = erro ? null : funcaoCompleta();
    lut = fn ? generateLut(fn, +$<HTMLSelectElement>('tamanho').value, 1) : null;
    if (lut) enviarLut(lut);
    filme.atualizar();
    const look = erro ? null : lookNoDisplay();
    cdlAtual = look && !externa ? fitCdl(look) : null;
    const erroCdl = cdlAtual ? cdlAtual.erroMedio * 255 : 0;
    $('cdlInfo').textContent = cdlAtual ? t(erroCdl > 10 ? 'cdlAviso' : 'cdlErro', { e: erroCdl.toFixed(1) }) : '';
    $('cdlInfo').classList.toggle('aviso', erroCdl > 10);
    const pronto = !!lut && (!!look || !!aplicarFino(rodas.ajuste) || entrada() !== saida() || !!externa || !!opcoesPb() || !!opcoesPelicula());
    ['baixarCube', 'baixar3dl'].forEach((id) => { ($(id) as HTMLButtonElement).disabled = !pronto; });
    ($('baixarCdl') as HTMLButtonElement).disabled = !cdlAtual;
    ($('baixarCcc') as HTMLButtonElement).disabled = !cdlAtual;
    ($('baixarDctl') as HTMLButtonElement).disabled = !dctlPossivel();
    ($('salvarLook') as HTMLButtonElement).disabled = !estRef || !!externa || !!erro;
    ($('baixarPng') as HTMLButtonElement).disabled = !lut || !midia || ehVideo();
    $('resumo').textContent = erro ?? resumo();
    desenhar();
    compararLuts();
    conferirCores();
  });
}

function resumo() {
  const nome = (id: string) => (id.startsWith('ocio:') ? id.slice(5) : nomeDoEspaco(ESPACOS[id]?.nome ?? id));
  const e = { nome: nome(entrada()) }, s = { nome: nome(saida()) };
  const pe = opcoesPelicula();
  const pb = ($<HTMLSelectElement>('pbModo').value ? ` · ${t('pb').toLowerCase()}` : '') + (pe ? ` · ${t('pe-' + $<HTMLSelectElement>('pelicula').value)}` : '');
  return externa ? t('lutExterna', { n: externa.nome }) : `${e.nome} → ${s.nome}${estRef ? ` · ${t('visualDe', { n: nomeRef })}` : ''}${pb}`;
}

function desenharPaleta() {
  if (!estRef) return;
  $('paleta').innerHTML = estRef.faixas.map((fx, i) => {
    const [r, g, b] = labToRgb([22, 55, 82][i], fx.a * 1.6, fx.b * 1.6);
    return `<i style="background:rgb(${r * 255},${g * 255},${b * 255})"></i>`;
  }).join('');
}

/** A LogC3 em EI diferente de 800 fica num grupo à parte, para a lista das câmeras continuar curta. */
const deOutroEi = (e: { curva: string }) => e.curva.startsWith('logc3-ei');
function preencherEspacos() {
  const grupos: Record<string, string> = { camera: t('grupoCamera'), aces: 'ACES', tela: t('grupoTela') };
  const opcoes = (filtro: (tipo: string) => boolean) => Object.entries(grupos).filter(([g]) => filtro(g))
    .map(([g, rotulo]) => `<optgroup label="${rotulo}">${Object.values(ESPACOS).filter((e) => e.tipo === g && !deOutroEi(e)).map((e) => `<option value="${e.id}">${nomeDoEspaco(e.nome)}</option>`).join('')}</optgroup>`).join('');
  const antes = { entrada: entrada(), saida: saida() };
  $('entrada').innerHTML = opcoes(() => true) + `<optgroup label="${t('grupoEi')}">${Object.values(ESPACOS).filter(deOutroEi).map((e) => `<option value="${e.id}">${nomeDoEspaco(e.nome)}</option>`).join('')}</optgroup>`;
  $('saida').innerHTML = opcoes((g) => g === 'tela');
  preencherOcio();
  reescolherEspacos(antes);
  document.querySelector<HTMLOptGroupElement>('#visualizar optgroup')!.label = t('daltonismo');
  rodas.mostrar(); compararLuts(); conferirCores();
  $('resumo').textContent = (externa ? null : erroDaConversao()) ?? resumo();
  listarReferencias(obterProjeto());
}

function listarReferencias(p: Projeto) {
  const itens = [
    ...p.referencias.map((r) => ({ id: r.id, nome: r.nome, imagem: r.imagem, origem: r.origem })),
    ...p.planos.filter((x) => x.quadro).map((x) => ({ id: x.id, nome: x.nome, imagem: x.quadro!, origem: 'previs' })),
  ];
  $('projRefs').innerHTML = itens.length
    ? itens.map((r) => `<button class="mini-ref" data-id="${esc(r.id)}" title="${esc(r.nome)} · ${esc(t('origem-' + r.origem))}" style="background-image:url('${imagem(r.imagem)}')"><span>${esc(r.nome)}</span></button>`).join('')
    : `<p class="dica">${t('semRefs')}</p>`;
  $('projRefs').querySelectorAll<HTMLButtonElement>('.mini-ref').forEach((b) => b.addEventListener('click', () => {
    const r = itens.find((x) => x.id === b.dataset.id)!;
    definirRef(r.imagem, r.nome);
  }));
  filme.planos(p.planos.flatMap((x) => { const src = imagem(p.referencias.find((r) => r.plano === x.id && r.origem === 'continuidade')?.imagem ?? x.quadro); return src ? [{ id: x.id, nome: x.nome, src, avulso: false }] : []; }));
  const sel = $<HTMLSelectElement>('plano');
  const atual = sel.value || planoDoEndereco();
  sel.innerHTML = `<option value="">${t('semPlano')}</option>` + p.planos.map((x) => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('');
  sel.value = p.planos.some((x) => x.id === atual) ? atual : '';
}

function zona(idZona: string, idArquivo: string, aoEscolher: (f: File) => void) {
  $<HTMLInputElement>(idArquivo).addEventListener('change', (e) => {
    const alvo = e.target as HTMLInputElement, f = alvo.files?.[0];
    if (f) aoEscolher(f);
    alvo.value = '';
  });
  const z = $(idZona);
  z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('sobre'); });
  z.addEventListener('dragleave', () => z.classList.remove('sobre'));
  z.addEventListener('drop', (e) => { e.preventDefault(); z.classList.remove('sobre'); const f = e.dataTransfer?.files[0]; if (f) aoEscolher(f); });
}

zona('zRef', 'fRef', (f) => { if (f.type.startsWith('image/')) definirRef(URL.createObjectURL(f), f.name); });
zona('zAlvo', 'fAlvo', (f) => (/\.exr$/i.test(f.name) ? abrirExrComoAlvo(f) : definirAlvo(URL.createObjectURL(f), f.type.startsWith('video/'))));
$('abrirOcio').addEventListener('click', () => $('fOcio').click());
$('fOcio').addEventListener('change', (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) abrirOcio(f); });
$('abrirPastaOcio').hidden = !('webkitdirectory' in HTMLInputElement.prototype);
$('abrirPastaOcio').addEventListener('click', () => $('fPastaOcio').click());
$('fPastaOcio').addEventListener('change', (e) => {
  const alvo = e.target as HTMLInputElement, lista = [...(alvo.files ?? [])];
  alvo.value = '';
  if (lista.length) abrirPastaOcio(lista);
});
$('baixarCcc').addEventListener('click', () => cdlAtual && baixar(new Blob([toCcc([{ id: nomeRef, cdl: cdlAtual.cdl, descricao: `${t('visualDe', { n: nomeRef })} (Projeto Lumière)` }])], { type: 'application/xml' }), `${nomeRef}.ccc`));
$('exemplo').addEventListener('click', async () => {
  $<HTMLSelectElement>('entrada').value = 'srgb';
  await definirRef('exemplos/carruagem-tingida.jpg', t('visualFilme'));
  await definirAlvo('exemplos/carruagem.jpg', false);
  marcarExemplo('exemplo');
});
$('exemploLog').addEventListener('click', async () => {
  $<HTMLSelectElement>('entrada').value = 'arri-logc4-awg4';
  $<HTMLSelectElement>('saida').value = 'rec709-g24';
  await definirRef('exemplos/referencia.jpg', t('visualExemplo'));
  await definirAlvo('exemplos/original-logc4.jpg', false);
  marcarExemplo('exemploLog');
});

$('pbModo').addEventListener('change', aplicarPreset);
$('pelicula').addEventListener('change', aplicarPelicula);
$('peTremor').addEventListener('change', aplicarPelicula);
[['peInt', 'oPeInt'], ['peHal', 'oPeHal'], ['peGrao', 'oPeGrao']].forEach(([id, out]) => $(id).addEventListener('input', (e) => { $(out).textContent = (e.target as HTMLInputElement).value; recalcular(); }));
$('visualizar').addEventListener('change', () => { desenhar(); conferirCores(); });
$('pbFiltro').addEventListener('change', () => recalcular());
[['pbExp', 'oExp'], ['pbCon', 'oPbCon'], ['pbHal', 'oHal'], ['pbGrao', 'oGrao']].forEach(([id, out]) => $(id).addEventListener('input', (e) => { $(out).textContent = (e.target as HTMLInputElement).value; recalcular(); }));
[['intensidade', 'oInt'], ['contraste', 'oCon']].forEach(([id, out]) => $(id).addEventListener('input', (e) => { $(out).textContent = (e.target as HTMLInputElement).value + '%'; recalcular(); }));
$('tamanho').addEventListener('change', recalcular);
['entrada', 'saida', 'altas', 'vistaOcio'].forEach((id) => $(id).addEventListener('change', () => { externa = null; analisarAlvo(); }));

const nomeBase = () => `${nomeRef}_${entrada()}_para_${saida()}`;
$('baixarCube').addEventListener('click', () => lut && baixar(new Blob([toCube(lut, `${resumo()}`)], { type: 'text/plain' }), `${nomeBase()}.cube`));
$('baixarDctl').addEventListener('click', baixarDctl);
$('baixar3dl').addEventListener('click', () => lut && baixar(new Blob([to3dl(lut)], { type: 'text/plain' }), `${nomeBase()}.3dl`));
$('baixarCdl').addEventListener('click', () => cdlAtual && baixar(new Blob([toCc(cdlAtual.cdl, nomeRef, `${t('visualDe', { n: nomeRef })} (Projeto Lumière)`)], { type: 'application/xml' }), `${nomeRef}.cc`));
$('baixarPng').addEventListener('click', () => {
  const c = cortina; cortina = 0; desenhar();
  const cv = document.createElement('canvas'); cv.width = tela.width; cv.height = tela.height;
  const g = cv.getContext('2d')!; g.drawImage(tela, 0, 0);
  pintarEfeitos(g, tela, cv.width, cv.height, 0);
  baixar(cv.toDataURL('image/png'), 'imagem_gradada.png');
  cortina = c; desenhar();
});
$('abrirLut').addEventListener('click', () => $('fLut').click());
$('fLut').addEventListener('change', async (e) => {
  const alvo = e.target as HTMLInputElement, f = alvo.files?.[0];
  alvo.value = '';
  if (!f) return;
  try {
    const texto = await f.text(), ext = f.name.toLowerCase().split('.').pop();
    if (ext === 'cc' || ext === 'cdl' || ext === 'ccc') {
      const { cdl } = parseCdl(texto)[0];
      const tec = conversaoTecnica(), fn = cdlToFunction(cdl);
      externa = { nome: f.name, fn: (r, g, b) => fn(...tec(r, g, b)).map(lim) as Rgb };
    } else {
      const l = ext === '3dl' ? parse3dl(texto) : parseCube(texto);
      externa = { nome: f.name, fn: (r, g, b) => applyLut(l, r, g, b, 'tetraedrica') };
    }
    avisar(t('lutExterna', { n: f.name }));
  } catch (err) { avisar((err as Error).message, 6000); }
  recalcular();
});

$('salvarLook').addEventListener('click', () => {
  if (!estRef) return;
  const plano = $<HTMLSelectElement>('plano').value || undefined;
  let p = obterProjeto();
  const refId = novoId('ref');
  p = addToProject(p, 'referencias', { id: refId, plano, nome: nomeRef, imagem: refDataUrl, origem: 'lut' });
  p = addToProject(p, 'looks', {
    id: novoId('look'), plano, nome: t('visualDe', { n: nomeRef }), espacoEntrada: entrada(), espacoSaida: saida(),
    cdl: cdlAtual?.cdl, referencia: refId, intensidade: +$<HTMLInputElement>('intensidade').value / 100,
  });
  atualizarProjeto(p);
  avisar(t('lookSalvo'));
});

aoMudarProjeto(listarReferencias);
preencherEspacos();

let arrastando = false;
const mover = (e: PointerEvent) => { const r = $('visor').getBoundingClientRect(); cortina = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); if (!ehVideo()) desenhar(); };
$('visor').addEventListener('pointerdown', (e) => { if (!midia) return; arrastando = true; $('visor').setPointerCapture(e.pointerId); mover(e); });
$('visor').addEventListener('pointermove', (e) => { if (arrastando) mover(e); });
$('visor').addEventListener('pointerup', () => { arrastando = false; });
document.documentElement.dataset.pronto = idiomaAtual();
