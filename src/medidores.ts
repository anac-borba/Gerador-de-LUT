import { ALVOS, LINHA_DA_PELE, desenharGrafico, type Grafico } from './graficos';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Onda ou parada RGB de um lado, vetorscópio do outro, sempre da imagem já com a cor. */
export function criarMedidores(ler: () => ImageData | null) {
  let tipo: Grafico = 'onda', ultimo = 0, espera = 0;
  const onda = $<HTMLCanvasElement>('grafOnda'), vetor = $<HTMLCanvasElement>('grafVetor');

  function pintar() {
    const im = ler();
    $('medidores').hidden = !im;
    if (!im) return;
    const g = onda.getContext('2d')!, W = onda.width, H = onda.height;
    g.putImageData(new ImageData(desenharGrafico(im, tipo, W, H), W, H), 0, 0);
    g.strokeStyle = 'rgba(255,255,255,.2)'; g.fillStyle = 'rgba(255,255,255,.65)'; g.font = '11px ui-monospace, monospace'; g.lineWidth = 1;
    for (const v of [0, 25, 50, 75, 100]) { const y = Math.round((1 - v / 100) * (H - 1)) + (v === 100 ? 0.5 : -0.5); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillText(String(v), 4, v === 100 ? 12 : y - 3); }
    const q = vetor.getContext('2d')!, L = vetor.width, R = L * 0.94, c = L / 2;
    q.putImageData(new ImageData(desenharGrafico(im, 'vetor', L, L), L, L), 0, 0);
    q.strokeStyle = 'rgba(255,255,255,.2)'; q.lineWidth = 1;
    q.beginPath(); q.arc(c, c, L * 0.47, 0, 2 * Math.PI); q.moveTo(0, c); q.lineTo(L, c); q.moveTo(c, 0); q.lineTo(c, L); q.stroke();
    q.strokeStyle = 'rgba(255,190,150,.85)'; q.beginPath(); q.moveTo(c, c); q.lineTo(c + Math.cos(LINHA_DA_PELE) * L * 0.47, c - Math.sin(LINHA_DA_PELE) * L * 0.47); q.stroke();
    q.strokeStyle = q.fillStyle = 'rgba(255,255,255,.65)'; q.font = '11px ui-monospace, monospace';
    for (const a of ALVOS) { const x = c + a.cb * R, y = c - a.cr * R; q.strokeRect(x - 6, y - 6, 12, 12); q.fillText(a.nome, x + 9, y + 4); }
  }
  document.querySelectorAll<HTMLButtonElement>('[data-grafico]').forEach((b) => b.addEventListener('click', () => {
    tipo = b.dataset.grafico as Grafico;
    document.querySelectorAll('[data-grafico]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    pintar();
  }));
  return () => { clearTimeout(espera); const falta = 140 - (performance.now() - ultimo); if (falta > 0) { espera = window.setTimeout(() => { ultimo = performance.now(); pintar(); }, falta); return; } ultimo = performance.now(); pintar(); };
}
