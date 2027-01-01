import { curvaMonotona, neutro, ehNeutro, type AjusteFino, type Roda } from './ajustefino';
import { t } from '../lumiere-ui/ui';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const FAIXAS = ['sombras', 'meios', 'altas'] as const, L = 240, H = 150;
const rotulo = (f: string) => (f === 'altas' ? 'altasRoda' : f);
const lim = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const DIRECAO: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

/** Os controles da curva e das três rodas de cor. Funcionam com o dedo, o mouse e as setas do teclado. */
export function criarRodas(mudou: () => void) {
  const a = neutro();

  const rodas = FAIXAS.map((f) => {
    const caixa = document.createElement('div'), roda = document.createElement('button'), ponto = document.createElement('i'), nome = document.createElement('span'), luz = document.createElement('input');
    caixa.className = 'roda'; roda.type = 'button'; roda.append(ponto);
    Object.assign(luz, { type: 'range', min: '-50', max: '50', value: '0' });
    caixa.append(nome, roda, luz);
    $('rodas').append(caixa);
    const mostrar = () => { const r = a[f]; ponto.style.left = `${50 + r.x * 42}%`; ponto.style.top = `${50 - r.y * 42}%`; luz.value = String(Math.round(r.luz * 100)); };
    const por = (x: number, y: number) => { const n = Math.max(1, Math.hypot(x, y)); a[f] = { ...a[f], x: x / n, y: y / n }; mostrar(); avisar(); };
    const mover = (e: PointerEvent) => { const q = roda.getBoundingClientRect(); por((e.clientX - q.left - q.width / 2) / (q.width * 0.42), -(e.clientY - q.top - q.height / 2) / (q.height * 0.42)); };
    roda.addEventListener('pointerdown', (e) => { roda.setPointerCapture(e.pointerId); e.preventDefault(); roda.focus(); mover(e); });
    roda.addEventListener('pointermove', (e) => { if (roda.hasPointerCapture(e.pointerId)) mover(e); });
    roda.addEventListener('dblclick', () => por(0, 0));
    roda.addEventListener('keydown', (e) => { const d = DIRECAO[e.key]; if (d) { e.preventDefault(); por(a[f].x + d[0] * 0.05, a[f].y + d[1] * 0.05); } });
    luz.addEventListener('input', () => { a[f] = { ...a[f], luz: +luz.value / 100 }; avisar(); });
    return { mostrar, rotular: () => { nome.textContent = t(rotulo(f)); roda.setAttribute('aria-label', t('rodaDe', { f: t(rotulo(f)) })); luz.setAttribute('aria-label', t('luzDe', { f: t(rotulo(f)) })); } };
  });

  const svg = $('curva'), pegas = [0, 1, 2, 3, 4].map((i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.style.left = `${i * 25}%`;
    const por = (v: number) => { a.curva[i] = lim(v); mostrarCurva(); avisar(); };
    b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); e.preventDefault(); b.focus(); });
    b.addEventListener('pointermove', (e) => { if (b.hasPointerCapture(e.pointerId)) { const q = svg.getBoundingClientRect(); por(1 - (e.clientY - q.top) / q.height); } });
    b.addEventListener('dblclick', () => por(i / 4));
    b.addEventListener('keydown', (e) => { const d = DIRECAO[e.key]; if (d?.[1]) { e.preventDefault(); por(a.curva[i] + d[1] * 0.02); } });
    $('curvaPontos').append(b);
    return b;
  });
  function mostrarCurva() {
    const c = curvaMonotona(a.curva), d = Array.from({ length: 49 }, (_, i) => `${((i / 48) * L).toFixed(1)},${((1 - lim(c(i / 48))) * H).toFixed(1)}`).join(' ');
    svg.innerHTML = `<path d="M0 ${H}L${L} 0" class="reta"/><polyline points="${d}"/>`;
    pegas.forEach((b, i) => { b.style.top = `${(1 - a.curva[i]) * 100}%`; b.setAttribute('aria-label', t('pontoDaCurva', { n: i + 1, v: Math.round(a.curva[i] * 100) })); });
  }
  function avisar() { ($('finoNeutro') as HTMLButtonElement).disabled = ehNeutro(a); mudou(); }
  function mostrar() { rodas.forEach((r) => { r.rotular(); r.mostrar(); }); mostrarCurva(); ($('finoNeutro') as HTMLButtonElement).disabled = ehNeutro(a); }

  $('finoNeutro').addEventListener('click', () => { const n = neutro(); a.curva = n.curva; FAIXAS.forEach((f) => { a[f] = n[f] as Roda; }); mostrar(); mudou(); });
  $('pele').addEventListener('input', () => { a.pele = +$<HTMLInputElement>('pele').value / 100; $('oPele').textContent = $<HTMLInputElement>('pele').value; mudou(); });
  mostrar();
  return { ajuste: a as AjusteFino, mostrar };
}
