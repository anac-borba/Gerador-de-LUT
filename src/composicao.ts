import { toGray, chromaKey, type Rastro } from 'cor-cinema';
import { convexo, inserir, seguir, seguirCantos, tamanho, type Cantos, type Pixels } from './perspectiva';
import { areaDe, criarMascara, type Uso } from './mascara';
import { estabilizar, inverter, medirMudanca, mover as moverPonto, pontosFortes, type Semelhanca } from './semelhanca';
import { iniciar, t, avisar, baixar, type Dicionario } from '../lumiere-ui/ui';

const TEXTOS: Dicionario = {
  video: { pt: 'Material', en: 'Footage' },
  plano: { pt: 'Plano', en: 'Shot' },
  planoDica: { pt: 'Um vídeo curto, de preferência com menos de 20 s.', en: 'A short video, ideally under 20 s.' },
  fundo: { pt: 'Fundo novo', en: 'New background' },
  fundoDica: { pt: 'A imagem que entra no lugar do verde.', en: 'The image that replaces the green.' },
  exemplo: { pt: 'Usar o exemplo', en: 'Use the example' },
  rastreamento: { pt: 'Rastreamento', en: 'Tracking' },
  tocar: { pt: 'Tocar ou pausar', en: 'Play or pause' },
  tempo: { pt: 'Posição no vídeo', en: 'Position in the video' },
  rastreamentoDica: { pt: 'Clique num ponto de alto contraste no primeiro quadro (um canto, uma marca) e rastreie. O ponto é procurado quadro a quadro.', en: 'Click a high-contrast point on the first frame (a corner, a marker) and track. The point is searched frame by frame.' },
  rastrear: { pt: 'Rastrear', en: 'Track' },
  limpar: { pt: 'Limpar', en: 'Clear' },
  semPonto: { pt: 'Clique no vídeo para escolher o ponto.', en: 'Click on the video to pick the point.' },
  pontoEm: { pt: 'Ponto em {x}, {y}. Agora rastreie.', en: 'Point at {x}, {y}. Now track.' },
  rastreando: { pt: 'Rastreando… quadro {i} de {n}', en: 'Tracking… frame {i} of {n}' },
  rastreado: { pt: '{n} quadros rastreados, confiança média {c}%.', en: '{n} frames tracked, average confidence {c}%.' },
  perdido: { pt: 'O ponto se perdeu no quadro {i}. Escolha um ponto com mais contraste.', en: 'The point was lost at frame {i}. Pick a point with more contrast.' },
  telaTitulo: { pt: 'Imagem numa tela', en: 'Screen replacement' },
  telaImagem: { pt: 'Imagem da tela', en: 'Screen image' },
  telaImagemDica: { pt: 'Entra numa TV, placa ou janela, em perspectiva.', en: 'Goes on a TV, sign or window, in perspective.' },
  rastrearCantos: { pt: 'Rastrear cantos', en: 'Track corners' },
  tirar: { pt: 'Tirar', en: 'Remove' },
  cantosPosicione: { pt: 'Arraste os quatro cantos até os da tela e rastreie.', en: 'Drag the four corners onto the screen’s and track.' },
  cantosCruzados: { pt: 'Os cantos estão cruzados. Cada um precisa ficar no seu lado da tela.', en: 'The corners are crossed. Each one has to stay on its own side of the screen.' },
  cantosRastreados: { pt: '{n} quadros rastreados, confiança média {c}%. Para ajustar, volte ao começo do vídeo.', en: '{n} frames tracked, average confidence {c}%. To adjust, go back to the start of the video.' },
  cantosPerdidos: { pt: 'Dois cantos se perderam no quadro {i}, e a imagem para ali. Ajuste os cantos sobre pontos com mais contraste.', en: 'Two corners were lost at frame {i}, and the image stops there. Move the corners onto points with more contrast.' },
  telaImagemRuim: { pt: 'Não deu para abrir essa imagem.', en: 'That image could not be opened.' },
  canto: { pt: 'Canto {n} da tela', en: 'Screen corner {n}' },
  brilho: { pt: 'Brilho', en: 'Brightness' },
  reflexos: { pt: 'Manter reflexos', en: 'Keep reflections' },
  exemploTela: { pt: 'Ver com o exemplo', en: 'See it on the example' },
  chave: { pt: 'Fundo verde', en: 'Green screen' },
  chaveAtiva: { pt: 'Trocar o fundo', en: 'Replace it' },
  tolerancia: { pt: 'Tolerância', en: 'Tolerance' },
  suavidade: { pt: 'Borda', en: 'Edge' },
  derramamento: { pt: 'Tirar o verde', en: 'Despill' },
  verMatte: { pt: 'Ver a máscara', en: 'Show matte' },
  fundoSegue: { pt: 'Fundo segue o rastro', en: 'Background follows track' },
  chaveDica: { pt: 'Com o rastreamento, o fundo novo se move junto com a câmera, como se estivesse mesmo atrás da janela.', en: 'With tracking, the new background moves with the camera, as if it really were behind the window.' },
  mascara: { pt: 'Máscara', en: 'Mask' },
  mascaraDica: { pt: 'Contorne uma parte do primeiro quadro. Ela acompanha a câmera e recebe o que você escolher.', en: 'Outline part of the first frame. It follows the camera and gets whatever you choose.' },
  mascaraDesenhar: { pt: 'Desenhar', en: 'Draw' }, mascaraFechar: { pt: 'Fechar', en: 'Close' },
  mascaraSeguir: { pt: 'Acompanhar o vídeo', en: 'Follow the video' },
  mascaraUso: { pt: 'Usar para', en: 'Use it to' }, usoCor: { pt: 'Mudar a cor', en: 'Change the color' }, usoDesfocar: { pt: 'Desfocar', en: 'Blur' }, usoApagar: { pt: 'Apagar o objeto', en: 'Erase the object' },
  mLuz: { pt: 'Luz', en: 'Brightness' }, mSat: { pt: 'Saturação', en: 'Saturation' }, mTemp: { pt: 'Temperatura', en: 'Temperature' }, mBlur: { pt: 'Desfoque', en: 'Blur' }, mBorda: { pt: 'Borda', en: 'Edge' }, mInverter: { pt: 'Do lado de fora', en: 'Outside instead' },
  apagarDica: { pt: 'Serve para o que está preso à cena: uma marca, uma tomada, um fio na parede. Deixe uma folga em volta.', en: 'For things attached to the scene: a marker, an outlet, a wire on the wall. Leave some room around it.' },
  mascaraClique: { pt: 'Clique em volta. Volte ao primeiro ponto para fechar.', en: 'Click around it. Return to the first point to close.' },
  mascaraPronta: { pt: 'Máscara pronta. Acompanhe o vídeo se a câmera se move.', en: 'Mask ready. Follow the video if the camera moves.' },
  mascaraSeguida: { pt: 'A máscara acompanha os {n} quadros.', en: 'The mask follows all {n} frames.' },
  mascaraPerdida: { pt: 'A máscara se perdeu no quadro {i} e some dali em diante. Contorne uma área com mais detalhe.', en: 'The mask was lost at frame {i} and disappears from there. Outline an area with more detail.' },
  mascaraGrande: { pt: 'A área é grande demais para apagar bem. Contorne só o objeto.', en: 'The area is too large to erase well. Outline only the object.' },
  exemploApagar: { pt: 'Ver com o exemplo', en: 'See it on the example' },
  estabilizacao: { pt: 'Câmera tremida', en: 'Shaky camera' }, estabilizar: { pt: 'Estabilizar', en: 'Stabilize' }, estSuave: { pt: 'Suavidade', en: 'Smoothness' },
  estMedindo: { pt: 'Medindo o tremor… quadro {i} de {n}', en: 'Measuring the shake… frame {i} of {n}' },
  estPronto: { pt: 'Estável. A imagem foi ampliada em {z}% para esconder as bordas.', en: 'Stable. The image was enlarged by {z}% to hide the edges.' },
  exportar: { pt: 'Exportar', en: 'Export' },
  renderizar: { pt: 'Gravar vídeo', en: 'Record video' },
  baixarRastro: { pt: 'Rastro (.csv)', en: 'Track (.csv)' },
  semGravacao: { pt: 'Este navegador não grava vídeo. Abra a página em outro para exportar.', en: 'This browser cannot record video. Open the page in another one to export.' },
  videoRuim: { pt: 'Este navegador não conseguiu abrir o vídeo. Tente em MP4 ou WebM.', en: 'This browser could not open the video. Try MP4 or WebM.' },
  gravando: { pt: 'Gravando o vídeo composto…', en: 'Recording the composite…' },
  voltarLut: { pt: '← Voltar ao Gerador de LUT', en: '← Back to the LUT Generator' },
  vazio: { pt: 'Abra um vídeo ou use o exemplo.', en: 'Open a video or use the example.' },
};

iniciar({ ferramenta: 'lut', titulo: { pt: 'Composição', en: 'Compositing' }, textos: TEXTOS, aoTrocarIdioma: () => { if (document.documentElement.dataset.pronto) estadoMascara(); }, offline: './sw.js' });

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const video = $<HTMLVideoElement>('video'), tela = $<HTMLCanvasElement>('tela');
const g = tela.getContext('2d', { willReadFrequently: true })!;
const FPS = 25;
let fundo: HTMLImageElement | null = null, ponto: { x: number; y: number } | null = null, rastro: (Rastro & { t: number })[] = [];
let ocupado = false;

const esperar = (alvo: EventTarget, ev: string) => new Promise<void>((ok) => alvo.addEventListener(ev, () => ok(), { once: true }));
const pausa = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
/** O Safari avisa que achou o instante antes de o quadro dele estar pronto para desenhar. */
async function buscar(tempo: number) {
  const mostrado = 'requestVideoFrameCallback' in video ? new Promise<void>((ok) => video.requestVideoFrameCallback(() => ok())) : pausa(60);
  const achado = esperar(video, 'seeked');
  video.currentTime = tempo;
  await achado;
  await Promise.race([mostrado, pausa(120)]);
}
const tc = (s: number) => { const f = Math.floor((s % 1) * FPS); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}:${String(f).padStart(2, '0')}`; };

async function abrirVideo(url: string) {
  const abriu = Promise.race([esperar(video, 'loadeddata').then(() => true), esperar(video, 'error').then(() => false)]);
  video.src = url;
  if (!(await abriu)) { avisar(t('videoRuim')); return false; }
  const e = Math.min(1, 960 / video.videoWidth);
  tela.width = Math.round(video.videoWidth * e); tela.height = Math.round(video.videoHeight * e);
  $('caminho').setAttribute('viewBox', `0 0 ${tela.width} ${tela.height}`);
  ponto = null; rastro = []; mudancas = []; correcoes = []; mascara.limpar(); desenhando = false; $<HTMLInputElement>('estAtivo').checked = false; $('estInfo').textContent = '';
  $('vazio').hidden = true;
  ['rastrear', 'tocar', 'tempo', 'renderizar', 'mDesenhar', 'estAtivo'].forEach((id) => (($(id) as HTMLButtonElement).disabled = false));
  $('estadoRastro').textContent = t('semPonto');
  reposicionar(); estadoMascara();
  await buscar(0); desenhar();
  const mini = document.createElement('canvas'); mini.width = 168; mini.height = 92;
  mini.getContext('2d')!.drawImage(video, 0, 0, 168, 92);
  $('mVideo').style.backgroundImage = `url(${mini.toDataURL()})`;
  return true;
}

function abrirFundo(url: string) {
  const im = new Image();
  im.onload = () => { fundo = im; $('mFundo').style.backgroundImage = `url(${url})`; $<HTMLInputElement>('chaveAtiva').checked = true; desenhar(); };
  im.src = url;
}

function posicaoNoTempo(tempo: number): { x: number; y: number } | null {
  if (!rastro.length) return null;
  const i = Math.min(rastro.length - 1, Math.max(0, Math.round(tempo * FPS)));
  return rastro[i];
}

const mascara = criarMascara();
let desenhando = false, mudancas: Semelhanca[] = [], correcoes: Semelhanca[] = [];
const quadroAgora = () => Math.round(video.currentTime * FPS);
const correcao = () => ($<HTMLInputElement>('estAtivo').checked && correcoes.length ? correcoes[Math.min(correcoes.length - 1, quadroAgora())] : null);
const usoDaMascara = () => $<HTMLSelectElement>('mUso').value as Uso;
const aux = document.createElement('canvas');

let telaImagem: HTMLImageElement | null = null, telaPixels: Pixels | null = null, cantos: Cantos | null = null, trilha: { cantos: Cantos; confianca: number }[] = [];
const cantosAgora = () => (trilha.length ? trilha[Math.round(video.currentTime * FPS)]?.cantos ?? null : cantos);
const noComeco = () => video.currentTime < 0.5 / FPS;

function abrirTela(url: string) {
  return new Promise<void>((ok) => {
    const im = new Image();
    im.onload = async () => {
      telaImagem = im;
      $('mTela').style.backgroundImage = `url(${url})`;
      $('telaCampos').hidden = false;
      if (video.videoWidth) { if (!cantos) reposicionar(); video.pause(); await buscar(0); }
      prepararTela(); desenhar(); ok();
    };
    im.onerror = () => { avisar(t('telaImagemRuim')); ok(); };
    im.src = url;
  });
}

function reposicionar(novos?: Cantos) {
  const W = tela.width, H = tela.height;
  trilha = [];
  cantos = novos ?? (telaImagem ? [{ x: W * 0.35, y: H * 0.3 }, { x: W * 0.65, y: H * 0.3 }, { x: W * 0.65, y: H * 0.65 }, { x: W * 0.35, y: H * 0.65 }] : null);
  $('estadoCantos').textContent = t('cantosPosicione');
  prepararTela();
}

/** Corta a imagem na proporção da tela e a reduz ao tamanho em que aparece, para não serrilhar. */
function prepararTela() {
  if (!telaImagem || !cantos) return;
  const { largura, altura } = tamanho(cantos), im = telaImagem, w = Math.max(2, Math.min(im.width, Math.round(largura * 1.25))), h = Math.max(2, Math.round((w * altura) / Math.max(1, largura)));
  const e = Math.max(w / im.width, h / im.height), c = document.createElement('canvas');
  c.width = w; c.height = h;
  const q = c.getContext('2d')!;
  q.imageSmoothingQuality = 'high';
  q.drawImage(im, (w - im.width * e) / 2, (h - im.height * e) / 2, im.width * e, im.height * e);
  telaPixels = { dados: q.getImageData(0, 0, w, h).data, largura: w, altura: h };
}

function porNaTela(dados: Uint8ClampedArray) {
  const q = cantosAgora();
  if (q && telaPixels) inserir({ dados, largura: tela.width, altura: tela.height }, telaPixels, q, { brilho: +$<HTMLInputElement>('brilho').value / 100, reflexos: $<HTMLInputElement>('reflexos').checked });
}

const pegas = [0, 1, 2, 3].map((i) => {
  const b = document.createElement('button');
  b.type = 'button';
  const mover = (x: number, y: number) => {
    if (!cantos || ocupado) return;
    const novos = cantos.map((p) => ({ ...p })) as Cantos;
    novos[i] = { x: Math.max(0, Math.min(tela.width, x)), y: Math.max(0, Math.min(tela.height, y)) };
    reposicionar(novos);
    if (!convexo(novos)) $('estadoCantos').textContent = t('cantosCruzados');
    desenhar();
  };
  b.addEventListener('click', (e) => e.stopPropagation());
  b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); e.preventDefault(); b.focus(); });
  b.addEventListener('pointermove', (e) => {
    if (!b.hasPointerCapture(e.pointerId)) return;
    const r = tela.getBoundingClientRect();
    mover(((e.clientX - r.left) / r.width) * tela.width, ((e.clientY - r.top) / r.height) * tela.height);
  });
  b.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d || !cantos) return;
    e.preventDefault();
    const k = e.shiftKey ? 10 : 1;
    mover(cantos[i].x + d[0] * k, cantos[i].y + d[1] * k);
  });
  $('cantos').append(b);
  return b;
});

function desenharPegas() {
  $('cantos').hidden = !cantos || !telaImagem || ocupado || !noComeco() || !video.paused || !!correcao() || desenhando;
  if (cantos) pegas.forEach((b, i) => { b.style.left = `${(cantos![i].x / tela.width) * 100}%`; b.style.top = `${(cantos![i].y / tela.height) * 100}%`; b.setAttribute('aria-label', t('canto', { n: i + 1 })); });
}

function desenhar() {
  if (!video.videoWidth) return;
  const W = tela.width, H = tela.height;
  g.drawImage(video, 0, 0, W, H);
  if (mascara.fechada && usoDaMascara() === 'apagar') { const img = g.getImageData(0, 0, W, H); if (!mascara.temRemendo && noComeco() && areaDe(mascara.pontos) < W * H * 0.05) mascara.prepararRemendo(img); if (mascara.temRemendo) { mascara.apagar(img, quadroAgora()); g.putImageData(img, 0, 0); } }
  if ($<HTMLInputElement>('chaveAtiva').checked) {
    const img = g.getImageData(0, 0, W, H), d = img.data;
    const op = { tolerancia: +$<HTMLInputElement>('tol').value / 100, suavidade: +$<HTMLInputElement>('suave').value / 100, derramamento: +$<HTMLInputElement>('spill').value / 100 };
    const matte = $<HTMLInputElement>('verMatte').checked;
    let fd: Uint8ClampedArray | null = null;
    if (fundo && !matte) {
      const aux = document.createElement('canvas'); aux.width = W; aux.height = H;
      const ag = aux.getContext('2d')!;
      const p = posicaoNoTempo(video.currentTime), p0 = rastro[0];
      const dx = $<HTMLInputElement>('fundoSegue').checked && p && p0 ? p.x - p0.x : 0, dy = $<HTMLInputElement>('fundoSegue').checked && p && p0 ? p.y - p0.y : 0;
      const e = Math.max(W / fundo.width, H / fundo.height) * 1.35;
      ag.drawImage(fundo, (W - fundo.width * e) / 2 + dx, (H - fundo.height * e) / 2 + dy, fundo.width * e, fundo.height * e);
      fd = ag.getImageData(0, 0, W, H).data;
    }
    if (telaPixels && !matte) porNaTela((fd ??= new Uint8ClampedArray(W * H * 4)));
    for (let i = 0; i < d.length; i += 4) {
      const k = chromaKey(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, op);
      if (matte) { d[i] = d[i + 1] = d[i + 2] = k.alfa * 255; continue; }
      const a = k.alfa;
      const br = fd ? fd[i] : 0, bg = fd ? fd[i + 1] : 0, bb = fd ? fd[i + 2] : 0;
      d[i] = k.rgb[0] * 255 * a + br * (1 - a); d[i + 1] = k.rgb[1] * 255 * a + bg * (1 - a); d[i + 2] = k.rgb[2] * 255 * a + bb * (1 - a);
    }
    g.putImageData(img, 0, 0);
  } else if (telaPixels && cantosAgora()) {
    const img = g.getImageData(0, 0, W, H);
    porNaTela(img.data);
    g.putImageData(img, 0, 0);
  }
  if (mascara.fechada && usoDaMascara() !== 'apagar') {
    const img = g.getImageData(0, 0, W, H), v = (id: string) => +$<HTMLInputElement>(id).value;
    mascara.ajustar(img, quadroAgora(), { uso: usoDaMascara(), borda: v('mBorda'), inverter: $<HTMLInputElement>('mInverter').checked, luz: v('mLuz') / 50, saturacao: v('mSat') / 100, temperatura: v('mTemp') / 100, desfoque: v('mBlur') });
    g.putImageData(img, 0, 0);
  }
  const c = correcao();
  if (c) { aux.width = W; aux.height = H; aux.getContext('2d')!.drawImage(tela, 0, 0); g.save(); g.setTransform(c.a, c.b, -c.b, c.a, c.tx, c.ty); g.imageSmoothingQuality = 'high'; g.drawImage(aux, 0, 0); g.restore(); }
  desenharPegas();
  desenharCaminho();
  $('tc').textContent = tc(video.currentTime);
  $<HTMLInputElement>('tempo').value = String(Math.round((video.currentTime / (video.duration || 1)) * 1000));
}

function desenharCaminho() {
  const svg = $('caminho'), atual = posicaoNoTempo(video.currentTime) ?? ponto;
  const c = correcao(), m = mascara.contorno(quadroAgora()), linha = m?.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') ?? '', editando = desenhando || (noComeco() && video.paused);
  const contorno = m && linha && editando && !ocupado ? `<${mascara.fechada ? 'polygon' : 'polyline'} class="mascara" points="${linha}"/>${mascara.fechada ? '' : m.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4"/>`).join('')}` : '';
  svg.innerHTML = `<g${c ? ` transform="matrix(${c.a} ${c.b} ${-c.b} ${c.a} ${c.tx} ${c.ty})"` : ''}>` + contorno + (rastro.length > 1 ? `<polyline points="${rastro.map((r) => `${r.x.toFixed(1)},${r.y.toFixed(1)}`).join(' ')}"/>` : '') + (atual ? `<circle cx="${atual.x}" cy="${atual.y}" r="9"/>` : '') + '</g>';
}

$('visor').addEventListener('click', async (e) => {
  if (!video.videoWidth || ocupado) return;
  const r = tela.getBoundingClientRect(), c = correcao(), naTela = { x: ((e.clientX - r.left) / r.width) * tela.width, y: ((e.clientY - r.top) / r.height) * tela.height }, p = c ? moverPonto(inverter(c), naTela) : naTela;
  if (desenhando) { mascara.tocar(p, (14 * tela.width) / r.width); if (mascara.fechada) desenhando = false; estadoMascara(); desenhar(); return; }
  ponto = p;
  rastro = [];
  await buscar(0); desenhar();
  $('estadoRastro').textContent = t('pontoEm', { x: Math.round(ponto.x), y: Math.round(ponto.y) });
});

function quadroCinza() {
  const W = tela.width, H = tela.height;
  g.drawImage(video, 0, 0, W, H);
  return toGray(g.getImageData(0, 0, W, H).data, W, H);
}

async function rastrear() {
  if (!ponto) { avisar(t('semPonto')); return; }
  ocupado = true;
  const n = Math.floor(video.duration * FPS);
  await buscar(0);
  let anterior = quadroCinza(), pos = { ...ponto };
  rastro = [{ ...pos, confianca: 1, t: 0 }];
  let perdeu = false;
  for (let i = 1; i < n; i++) {
    await buscar(i / FPS);
    const atual = quadroCinza();
    const r = seguir(anterior, atual, pos);
    if (r.confianca < 0.5) { $('estadoRastro').textContent = t('perdido', { i }); perdeu = true; break; }
    rastro.push({ ...r, t: i / FPS });
    pos = r; anterior = atual;
    if (i % 5 === 0) { $('estadoRastro').textContent = t('rastreando', { i, n }); desenharCaminho(); }
  }
  ocupado = false;
  if (!perdeu) {
    const c = Math.round((rastro.reduce((a, r) => a + r.confianca, 0) / rastro.length) * 100);
    $('estadoRastro').textContent = t('rastreado', { n: rastro.length, c });
  }
  ($('baixarRastro') as HTMLButtonElement).disabled = rastro.length < 2;
  ($('limparRastro') as HTMLButtonElement).disabled = false;
  await buscar(0); desenhar();
  document.documentElement.dataset.rastreado = String(rastro.length);
}

$('rastrear').addEventListener('click', rastrear);
$('limparRastro').addEventListener('click', () => { rastro = []; ponto = null; $('estadoRastro').textContent = t('semPonto'); desenhar(); });
$('baixarRastro').addEventListener('click', () => {
  const linhas = ['frame,x,y,confianca', ...rastro.map((r, i) => `${i},${r.x.toFixed(2)},${r.y.toFixed(2)},${r.confianca.toFixed(3)}`)];
  baixar(new Blob([linhas.join('\n')], { type: 'text/csv' }), 'rastreamento.csv');
});

$('rastrearCantos').addEventListener('click', async () => {
  if (ocupado) return;
  if (!video.videoWidth || !cantos) { avisar(t('vazio')); return; }
  if (!convexo(cantos)) { avisar(t('cantosCruzados')); return; }
  ocupado = true;
  video.pause();
  const n = Math.floor(video.duration * FPS);
  await buscar(0);
  let anterior = quadroCinza(), perdeu = 0;
  const base = { quadro: anterior, cantos };
  trilha = [{ cantos, confianca: 1 }];
  for (let i = 1; i < n; i++) {
    await buscar(i / FPS);
    const atual = quadroCinza(), r = seguirCantos(anterior, atual, trilha[i - 1].cantos, base);
    if (!r) { perdeu = i; break; }
    trilha.push(r);
    anterior = atual;
    if (i % 5 === 0) $('estadoCantos').textContent = t('rastreando', { i, n });
  }
  ocupado = false;
  $('estadoCantos').textContent = perdeu ? t('cantosPerdidos', { i: perdeu }) : t('cantosRastreados', { n: trilha.length, c: Math.round((trilha.reduce((a, r) => a + r.confianca, 0) / trilha.length) * 100) });
  await buscar(0); desenhar();
  document.documentElement.dataset.cantos = String(trilha.length);
});
$('tirarTela').addEventListener('click', () => {
  if (ocupado) return;
  telaImagem = telaPixels = cantos = null; trilha = [];
  $('telaCampos').hidden = true; $('mTela').style.backgroundImage = '';
  desenhar();
});
$('brilho').addEventListener('input', () => { $('oBrilho').textContent = $<HTMLInputElement>('brilho').value; desenhar(); });
$('reflexos').addEventListener('change', desenhar);

function estadoMascara(texto?: string) {
  const uso = usoDaMascara(), pronta = mascara.fechada;
  $('mDesenhar').textContent = t(desenhando ? 'mascaraFechar' : 'mascaraDesenhar');
  ($('mDesenhar') as HTMLButtonElement).disabled = !video.videoWidth || (desenhando && mascara.pontos.length < 3);
  ($('mLimpar') as HTMLButtonElement).disabled = !mascara.pontos.length && !desenhando;
  ($('mSeguir') as HTMLButtonElement).disabled = !pronta;
  $('mCampos').hidden = !pronta && !desenhando;
  document.querySelectorAll<HTMLElement>('[data-uso]').forEach((x) => { x.hidden = !x.dataset.uso!.split(' ').includes(uso); });
  $('mEstado').textContent = texto ?? (desenhando ? t('mascaraClique') : !pronta ? '' : uso === 'apagar' && areaDe(mascara.pontos) >= tela.width * tela.height * 0.05 ? t('mascaraGrande') : mascara.quadros ? t('mascaraSeguida', { n: mascara.quadros }) : t('mascaraPronta'));
}
$('mDesenhar').addEventListener('click', async () => {
  if (ocupado) return;
  if (desenhando) { desenhando = !mascara.fechar(); estadoMascara(); desenhar(); return; }
  video.pause(); mascara.limpar(); desenhando = true;
  await buscar(0); estadoMascara(); desenhar();
});
$('mLimpar').addEventListener('click', () => { if (ocupado) return; mascara.limpar(); desenhando = false; estadoMascara(); desenhar(); });
async function seguirMascara() {
  if (ocupado || !mascara.fechada) return;
  ocupado = true; video.pause();
  const n = Math.floor(video.duration * FPS);
  await buscar(0);
  const perdeu = await mascara.acompanhar(quadroCinza(), async (i) => { await buscar(i / FPS); return quadroCinza(); }, n, usoDaMascara(), (i) => { $('mEstado').textContent = t('rastreando', { i, n }); });
  ocupado = false;
  estadoMascara(perdeu ? t('mascaraPerdida', { i: perdeu }) : undefined);
  await buscar(0); desenhar();
  document.documentElement.dataset.mascara = String(mascara.quadros);
}
$('mSeguir').addEventListener('click', seguirMascara);
$('mUso').addEventListener('change', () => { estadoMascara(); desenhar(); });
$('mInverter').addEventListener('change', desenhar);
['mLuz', 'mSat', 'mTemp', 'mBlur', 'mBorda'].forEach((id) => $(id).addEventListener('input', () => { $('o' + id).textContent = $<HTMLInputElement>(id).value; desenhar(); }));
$('exemploApagar').addEventListener('click', async () => {
  if (ocupado) return;
  if (!(await abrirVideo(URL.createObjectURL(await (await fetch('exemplos/composicao.webm')).blob())))) return;
  $<HTMLInputElement>('chaveAtiva').checked = false;
  $<HTMLSelectElement>('mUso').value = 'apagar';
  const e = tela.width / 960;
  for (const [x, y] of [[495, 136], [526, 136], [526, 167], [495, 167]]) mascara.tocar({ x: x * e, y: y * e }, 0);
  mascara.fechar(); estadoMascara(); desenhar();
  await seguirMascara();
});

function recalcularEstavel() {
  const e = estabilizar(mudancas, tela.width, tela.height, +$<HTMLInputElement>('estSuave').value);
  correcoes = e.correcoes;
  $('estInfo').textContent = t('estPronto', { z: Math.round((e.aumento - 1) * 100) });
  desenhar();
}
$('estAtivo').addEventListener('change', async () => {
  const caixa = $<HTMLInputElement>('estAtivo');
  if (ocupado) { caixa.checked = false; return; }
  if (!caixa.checked) { $('estInfo').textContent = ''; desenhar(); return; }
  if (!mudancas.length) {
    ocupado = true; video.pause();
    const n = Math.floor(video.duration * FPS);
    await buscar(0);
    let antes = quadroCinza();
    for (let i = 1; i < n; i++) {
      await buscar(i / FPS);
      const agora = quadroCinza(), m = medirMudanca(antes, agora, pontosFortes(antes, () => true, 24));
      mudancas.push(m?.s ?? { a: 1, b: 0, tx: 0, ty: 0 });
      antes = agora;
      if (i % 5 === 0) $('estInfo').textContent = t('estMedindo', { i, n });
    }
    ocupado = false;
    await buscar(0);
  }
  recalcularEstavel();
  document.documentElement.dataset.estavel = String(correcoes.length);
});
$('estSuave').addEventListener('input', () => { $('oestSuave').textContent = $<HTMLInputElement>('estSuave').value; if (mudancas.length && $<HTMLInputElement>('estAtivo').checked) recalcularEstavel(); });
estadoMascara();

let animando = 0;
function loop() { desenhar(); if (!video.paused && !video.ended) animando = requestAnimationFrame(loop); else $('tocar').textContent = '▶'; }
$('tocar').addEventListener('click', () => {
  if (video.paused) { video.play(); $('tocar').textContent = '❚❚'; cancelAnimationFrame(animando); loop(); } else video.pause();
});
$('tempo').addEventListener('input', async (e) => { video.pause(); await buscar((+(e.target as HTMLInputElement).value / 1000) * video.duration); desenhar(); });
['tol', 'suave', 'spill'].forEach((id) => $(id).addEventListener('input', (e) => { $('o' + id[0].toUpperCase() + id.slice(1)).textContent = (e.target as HTMLInputElement).value; desenhar(); }));
['chaveAtiva', 'verMatte', 'fundoSegue'].forEach((id) => $(id).addEventListener('change', desenhar));

$('renderizar').addEventListener('click', async () => {
  if (ocupado) return;
  const tipo = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find((m) => globalThis.MediaRecorder?.isTypeSupported(m));
  if (!tipo) { avisar(t('semGravacao')); return; }
  ocupado = true;
  avisar(t('gravando'));
  const fluxo = tela.captureStream(FPS), gravador = new MediaRecorder(fluxo, { mimeType: tipo });
  const partes: Blob[] = [];
  gravador.ondataavailable = (e) => e.data.size && partes.push(e.data);
  const fim = new Promise<void>((ok) => (gravador.onstop = () => ok()));
  await buscar(0); desenhar();
  gravador.start();
  await video.play();
  await new Promise<void>((ok) => { const passo = () => { desenhar(); if (video.ended || video.paused) ok(); else requestAnimationFrame(passo); }; passo(); });
  gravador.stop(); await fim;
  ocupado = false;
  const formato = tipo.split(';')[0];
  baixar(new Blob(partes, { type: formato }), `composicao.${formato === 'video/mp4' ? 'mp4' : 'webm'}`);
});

for (const [zona, input, fn] of [['zVideo', 'fVideo', (f: File) => abrirVideo(URL.createObjectURL(f))], ['zFundo', 'fFundo', (f: File) => abrirFundo(URL.createObjectURL(f))], ['zTela', 'fTela', (f: File) => abrirTela(URL.createObjectURL(f))]] as const) {
  $(input).addEventListener('change', (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) fn(f); });
  $(zona).addEventListener('dragover', (e) => { e.preventDefault(); $(zona).classList.add('sobre'); });
  $(zona).addEventListener('dragleave', () => $(zona).classList.remove('sobre'));
  $(zona).addEventListener('drop', (e) => { e.preventDefault(); $(zona).classList.remove('sobre'); const f = e.dataTransfer?.files[0]; if (f) fn(f); });
}

$('exemplo').addEventListener('click', async () => {
  if (!(await abrirVideo(URL.createObjectURL(await (await fetch('exemplos/composicao.webm')).blob())))) return;
  abrirFundo('exemplos/fundo.jpg');
  ponto = { x: (340.4 / 640) * tela.width, y: (101.2 / 360) * tela.height };
  $('estadoRastro').textContent = t('pontoEm', { x: Math.round(ponto.x), y: Math.round(ponto.y) });
  desenhar();
});

$('exemploTela').addEventListener('click', async () => {
  if (ocupado) return;
  if (!(await abrirVideo(URL.createObjectURL(await (await fetch('exemplos/composicao.webm')).blob())))) return;
  $<HTMLInputElement>('chaveAtiva').checked = false;
  const e = tela.width / 1280;
  await abrirTela('exemplos/carruagem.jpg');
  reposicionar([[767, 146], [1187, 147], [1187, 450], [766, 451]].map(([x, y]) => ({ x: x * e, y: y * e })) as Cantos);
  desenhar();
});

document.documentElement.dataset.pronto = '1';
