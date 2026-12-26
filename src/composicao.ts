import { toGray, trackPoint, chromaKey, type Rastro } from 'cor-cinema';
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
  chave: { pt: 'Fundo verde', en: 'Green screen' },
  chaveAtiva: { pt: 'Trocar o fundo', en: 'Replace it' },
  tolerancia: { pt: 'Tolerância', en: 'Tolerance' },
  suavidade: { pt: 'Borda', en: 'Edge' },
  derramamento: { pt: 'Tirar o verde', en: 'Despill' },
  verMatte: { pt: 'Ver a máscara', en: 'Show matte' },
  fundoSegue: { pt: 'Fundo segue o rastro', en: 'Background follows track' },
  chaveDica: { pt: 'Com o rastreamento, o fundo novo se move junto com a câmera, como se estivesse mesmo atrás da janela.', en: 'With tracking, the new background moves with the camera, as if it really were behind the window.' },
  exportar: { pt: 'Exportar', en: 'Export' },
  renderizar: { pt: 'Gravar vídeo (.webm)', en: 'Record video (.webm)' },
  baixarRastro: { pt: 'Rastro (.csv)', en: 'Track (.csv)' },
  gravando: { pt: 'Gravando o vídeo composto…', en: 'Recording the composite…' },
  voltarLut: { pt: '← Voltar ao Gerador de LUT', en: '← Back to the LUT Generator' },
  vazio: { pt: 'Abra um vídeo ou use o exemplo.', en: 'Open a video or use the example.' },
};

iniciar({ ferramenta: 'lut', titulo: { pt: 'Composição', en: 'Compositing' }, textos: TEXTOS, offline: './sw.js' });

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const video = $<HTMLVideoElement>('video'), tela = $<HTMLCanvasElement>('tela');
const g = tela.getContext('2d', { willReadFrequently: true })!;
const FPS = 25;
let fundo: HTMLImageElement | null = null, ponto: { x: number; y: number } | null = null, rastro: (Rastro & { t: number })[] = [];
let ocupado = false;

const esperar = (alvo: EventTarget, ev: string) => new Promise<void>((ok) => alvo.addEventListener(ev, () => ok(), { once: true }));
async function buscar(tempo: number) { video.currentTime = tempo; await esperar(video, 'seeked'); }
const tc = (s: number) => { const f = Math.floor((s % 1) * FPS); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}:${String(f).padStart(2, '0')}`; };

async function abrirVideo(url: string) {
  video.src = url;
  await esperar(video, 'loadeddata');
  const e = Math.min(1, 960 / video.videoWidth);
  tela.width = Math.round(video.videoWidth * e); tela.height = Math.round(video.videoHeight * e);
  $('caminho').setAttribute('viewBox', `0 0 ${tela.width} ${tela.height}`);
  ponto = null; rastro = [];
  $('vazio').hidden = true;
  ['rastrear', 'tocar', 'tempo', 'renderizar'].forEach((id) => (($(id) as HTMLButtonElement).disabled = false));
  $('estadoRastro').textContent = t('semPonto');
  await buscar(0); desenhar();
  const mini = document.createElement('canvas'); mini.width = 168; mini.height = 92;
  mini.getContext('2d')!.drawImage(video, 0, 0, 168, 92);
  $('mVideo').style.backgroundImage = `url(${mini.toDataURL()})`;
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

function desenhar() {
  if (!video.videoWidth) return;
  const W = tela.width, H = tela.height;
  g.drawImage(video, 0, 0, W, H);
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
    for (let i = 0; i < d.length; i += 4) {
      const k = chromaKey(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, op);
      if (matte) { d[i] = d[i + 1] = d[i + 2] = k.alfa * 255; continue; }
      const a = k.alfa;
      const br = fd ? fd[i] : 0, bg = fd ? fd[i + 1] : 0, bb = fd ? fd[i + 2] : 0;
      d[i] = k.rgb[0] * 255 * a + br * (1 - a); d[i + 1] = k.rgb[1] * 255 * a + bg * (1 - a); d[i + 2] = k.rgb[2] * 255 * a + bb * (1 - a);
    }
    g.putImageData(img, 0, 0);
  }
  desenharCaminho();
  $('tc').textContent = tc(video.currentTime);
  $<HTMLInputElement>('tempo').value = String(Math.round((video.currentTime / (video.duration || 1)) * 1000));
}

function desenharCaminho() {
  const svg = $('caminho'), atual = posicaoNoTempo(video.currentTime) ?? ponto;
  svg.innerHTML = (rastro.length > 1 ? `<polyline points="${rastro.map((r) => `${r.x.toFixed(1)},${r.y.toFixed(1)}`).join(' ')}"/>` : '') + (atual ? `<circle cx="${atual.x}" cy="${atual.y}" r="9"/>` : '');
}

$('visor').addEventListener('click', async (e) => {
  if (!video.videoWidth || ocupado) return;
  const r = tela.getBoundingClientRect();
  ponto = { x: ((e.clientX - r.left) / r.width) * tela.width, y: ((e.clientY - r.top) / r.height) * tela.height };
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
    const r = trackPoint(anterior, atual, pos.x, pos.y, { janela: 9, busca: 28 });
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
  ocupado = true;
  avisar(t('gravando'));
  const fluxo = tela.captureStream(FPS), gravador = new MediaRecorder(fluxo, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
  const partes: Blob[] = [];
  gravador.ondataavailable = (e) => e.data.size && partes.push(e.data);
  const fim = new Promise<void>((ok) => (gravador.onstop = () => ok()));
  await buscar(0); desenhar();
  gravador.start();
  await video.play();
  await new Promise<void>((ok) => { const passo = () => { desenhar(); if (video.ended || video.paused) ok(); else requestAnimationFrame(passo); }; passo(); });
  gravador.stop(); await fim;
  ocupado = false;
  baixar(new Blob(partes, { type: 'video/webm' }), 'composicao.webm');
});

for (const [zona, input, fn] of [['zVideo', 'fVideo', (f: File) => abrirVideo(URL.createObjectURL(f))], ['zFundo', 'fFundo', (f: File) => abrirFundo(URL.createObjectURL(f))]] as const) {
  $(input).addEventListener('change', (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) fn(f); });
  $(zona).addEventListener('dragover', (e) => { e.preventDefault(); $(zona).classList.add('sobre'); });
  $(zona).addEventListener('dragleave', () => $(zona).classList.remove('sobre'));
  $(zona).addEventListener('drop', (e) => { e.preventDefault(); $(zona).classList.remove('sobre'); const f = e.dataTransfer?.files[0]; if (f) fn(f); });
}

$('exemplo').addEventListener('click', async () => {
  await abrirVideo(URL.createObjectURL(await (await fetch('exemplos/composicao.webm')).blob()));
  abrirFundo('exemplos/fundo.jpg');
  ponto = { x: (340.4 / 640) * tela.width, y: (101.2 / 360) * tela.height };
  $('estadoRastro').textContent = t('pontoEm', { x: Math.round(ponto.x), y: Math.round(ponto.y) });
  desenhar();
});

document.documentElement.dataset.pronto = '1';
