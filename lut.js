// Transferência de cor de uma imagem de referência para outra, gerando uma LUT 3D (.cube).
// Funciona no navegador (window.Lut) e no Node (require).
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.Lut = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  // ---------- sRGB <-> Lab (D65) ----------
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const gama = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fi = (t) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);
  const lim = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  function rgbParaLab(r, g, b) { // r, g, b em 0..1
    r = lin(r); g = lin(g); b = lin(b);
    const X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
    const Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
  }
  function labParaRgb(L, a, b) {
    const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
    const X = fi(fx) * 0.95047, Y = fi(fy), Z = fi(fz) * 1.08883;
    const r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z;
    const g = -0.9689 * X + 1.8758 * Y + 0.0415 * Z;
    const bb = 0.0557 * X - 0.204 * Y + 1.057 * Z;
    return [lim(gama(lim(r))), lim(gama(lim(g))), lim(gama(lim(bb)))];
  }

  // ---------- Estatísticas de uma imagem ----------
  // Três faixas de luminância com pesos suaves: sombras, meios-tons e altas luzes.
  const CENTROS = [15, 50, 85], SIGMA = 20;
  const pesos = (L) => CENTROS.map((c) => Math.exp(-((L - c) ** 2) / (2 * SIGMA * SIGMA)));

  function estatisticas(img, maxAmostras) {
    const n = img.width * img.height;
    const passo = Math.max(1, Math.floor(n / (maxAmostras || 120000)));
    const Ls = [];
    const soma = CENTROS.map(() => ({ w: 0, a: 0, b: 0 }));
    let sa = 0, sb = 0, sa2 = 0, sb2 = 0, k = 0;
    for (let i = 0; i < n; i += passo) {
      const p = i * 4;
      const [L, a, b] = rgbParaLab(img.data[p] / 255, img.data[p + 1] / 255, img.data[p + 2] / 255);
      Ls.push(L);
      pesos(L).forEach((w, j) => { soma[j].w += w; soma[j].a += w * a; soma[j].b += w * b; });
      sa += a; sb += b; sa2 += a * a; sb2 += b * b; k++;
    }
    Ls.sort((x, y) => x - y);
    const quantis = [];
    for (let q = 0; q <= 100; q++) quantis.push(Ls[Math.min(Ls.length - 1, Math.round((q / 100) * (Ls.length - 1)))]);
    const ma = sa / k, mb = sb / k;
    return {
      quantis,
      faixas: soma.map((s) => (s.w > 1e-6 ? { a: s.a / s.w, b: s.b / s.w, peso: s.w / k } : { a: ma, b: mb, peso: 0 })),
      desvio: { a: Math.sqrt(Math.max(1e-6, sa2 / k - ma * ma)), b: Math.sqrt(Math.max(1e-6, sb2 / k - mb * mb)) },
    };
  }

  // Posição (0..1) de L na distribuição e o valor de L numa posição.
  function cdf(quantis, L) {
    if (L <= quantis[0]) return 0;
    if (L >= quantis[100]) return 1;
    let lo = 0, hi = 100;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (quantis[m] <= L) lo = m; else hi = m; }
    const span = quantis[hi] - quantis[lo];
    return (lo + (span > 1e-6 ? (L - quantis[lo]) / span : 0)) / 100;
  }
  function quantil(quantis, p) {
    const x = Math.max(0, Math.min(100, p * 100)), i = Math.min(99, Math.floor(x));
    return quantis[i] + (quantis[i + 1] - quantis[i]) * (x - i);
  }
  function corDaFaixa(est, L) {
    const w = pesos(L);
    let sw = 0, a = 0, b = 0;
    w.forEach((v, j) => { sw += v; a += v * est.faixas[j].a; b += v * est.faixas[j].b; });
    return [a / sw, b / sw];
  }

  // Cria a função de cor: contraste pela curva de luminância e cor por faixa de luminância.
  function criarTransferencia(ref, alvo, opcoes) {
    const op = Object.assign({ contraste: 1 }, opcoes || {});
    const razao = (r, t) => Math.max(0.5, Math.min(2, r / t));
    const ka = razao(ref.desvio.a, alvo.desvio.a), kb = razao(ref.desvio.b, alvo.desvio.b);
    return function (r, g, b) {
      const [L, a, bb] = rgbParaLab(r, g, b);
      const Lm = quantil(ref.quantis, cdf(alvo.quantis, L));
      const L2 = L + (Lm - L) * op.contraste;
      const [ta, tb] = corDaFaixa(alvo, L);
      const [ra, rb] = corDaFaixa(ref, L2);
      return labParaRgb(L2, (a - ta) * ka + ra, (bb - tb) * kb + rb);
    };
  }

  // ---------- LUT ----------
  // Ordem do formato .cube: vermelho varia mais rápido, depois verde, depois azul.
  function gerarLUT(fn, tamanho, intensidade) {
    const N = tamanho || 33, t = intensidade == null ? 1 : intensidade;
    const dados = new Float32Array(N * N * N * 3);
    let k = 0;
    for (let b = 0; b < N; b++)
      for (let g = 0; g < N; g++)
        for (let r = 0; r < N; r++) {
          const R = r / (N - 1), G = g / (N - 1), B = b / (N - 1);
          const [r2, g2, b2] = fn(R, G, B);
          dados[k++] = R + (r2 - R) * t; dados[k++] = G + (g2 - G) * t; dados[k++] = B + (b2 - B) * t;
        }
    return { tamanho: N, dados };
  }
  const identidade = (N) => gerarLUT((r, g, b) => [r, g, b], N, 1);

  function paraCube(lut, titulo) {
    const linhas = [`TITLE "${(titulo || 'LUT').replace(/"/g, '')}"`, `LUT_3D_SIZE ${lut.tamanho}`, 'DOMAIN_MIN 0.0 0.0 0.0', 'DOMAIN_MAX 1.0 1.0 1.0', ''];
    for (let i = 0; i < lut.dados.length; i += 3)
      linhas.push(`${lut.dados[i].toFixed(6)} ${lut.dados[i + 1].toFixed(6)} ${lut.dados[i + 2].toFixed(6)}`);
    return linhas.join('\n') + '\n';
  }

  function lerCube(texto) {
    let N = 0, min = [0, 0, 0], max = [1, 1, 1];
    const valores = [];
    for (const bruta of texto.split(/\r?\n/)) {
      const l = bruta.trim();
      if (!l || l[0] === '#') continue;
      const partes = l.split(/\s+/);
      if (partes[0] === 'LUT_3D_SIZE') N = parseInt(partes[1], 10);
      else if (partes[0] === 'LUT_1D_SIZE') throw new Error('LUTs 1D não são suportadas.');
      else if (partes[0] === 'DOMAIN_MIN') min = partes.slice(1, 4).map(Number);
      else if (partes[0] === 'DOMAIN_MAX') max = partes.slice(1, 4).map(Number);
      else if (/^[-+\d.eE]+$/.test(partes[0]) && partes.length >= 3) valores.push(+partes[0], +partes[1], +partes[2]);
    }
    if (!(N >= 2) || valores.length !== N * N * N * 3) throw new Error('Arquivo .cube inválido.');
    // Normaliza o domínio para 0..1.
    for (let i = 0; i < valores.length; i++) valores[i] = (valores[i] - min[i % 3]) / (max[i % 3] - min[i % 3]);
    return { tamanho: N, dados: Float32Array.from(valores) };
  }

  // Aplicação com interpolação trilinear (usada no PNG exportado e nos testes; a prévia usa WebGL).
  function aplicar(lut, r, g, b) {
    const N = lut.tamanho, d = lut.dados, m = N - 1;
    const x = lim(r) * m, y = lim(g) * m, z = lim(b) * m;
    const x0 = Math.min(m - 1, Math.floor(x)), y0 = Math.min(m - 1, Math.floor(y)), z0 = Math.min(m - 1, Math.floor(z));
    const fx = x - x0, fy = y - y0, fz = z - z0;
    const idx = (i, j, k) => ((k * N + j) * N + i) * 3;
    const out = [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      const v = (i, j, k) => d[idx(i, j, k) + c];
      const c00 = v(x0, y0, z0) * (1 - fx) + v(x0 + 1, y0, z0) * fx;
      const c10 = v(x0, y0 + 1, z0) * (1 - fx) + v(x0 + 1, y0 + 1, z0) * fx;
      const c01 = v(x0, y0, z0 + 1) * (1 - fx) + v(x0 + 1, y0, z0 + 1) * fx;
      const c11 = v(x0, y0 + 1, z0 + 1) * (1 - fx) + v(x0 + 1, y0 + 1, z0 + 1) * fx;
      out[c] = (c00 * (1 - fy) + c10 * fy) * (1 - fz) + (c01 * (1 - fy) + c11 * fy) * fz;
    }
    return out;
  }

  return { rgbParaLab, labParaRgb, estatisticas, criarTransferencia, gerarLUT, identidade, paraCube, lerCube, aplicar };
});
