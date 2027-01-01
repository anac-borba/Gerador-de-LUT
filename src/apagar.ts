export interface Recorte { x: number; y: number; w: number; h: number }

/** Preenche o buraco copiando pedaços parecidos do entorno, do contorno para dentro, começando onde há linhas para continuar. */
export function preencher(rgb: Uint8ClampedArray, W: number, H: number, buraco: Uint8Array, raio = 4, alcance = 60): Uint8ClampedArray {
  const o = new Uint8ClampedArray(rgb), falta = new Uint8Array(buraco), original = new Uint8Array(buraco), certeza = Float32Array.from(buraco, (v) => 1 - v);
  let x0 = W, y0 = H, x1 = 0, y1 = 0, resta = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (falta[y * W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); resta++; }
  if (!resta) return o;
  const sx0 = Math.max(raio, x0 - alcance), sx1 = Math.min(W - 1 - raio, x1 + alcance), sy0 = Math.max(raio, y0 - alcance), sy1 = Math.min(H - 1 - raio, y1 + alcance), fontes: number[] = [];
  for (let y = sy0; y <= sy1; y++) for (let x = sx0; x <= sx1; x++) { let ok = true; for (let j = -raio; j <= raio && ok; j++) for (let i = -raio; i <= raio; i++) if (original[(y + j) * W + x + i]) { ok = false; break; } if (ok) fontes.push(y * W + x); }
  if (!fontes.length) return o;
  const luz = (k: number) => o[k * 4] * 0.3 + o[k * 4 + 1] * 0.6 + o[k * 4 + 2] * 0.1;
  while (resta > 0) {
    let melhor = -1, nota = -1, quem = -1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = y * W + x;
      if (!falta[k] || !((x > 0 && !falta[k - 1]) || (x < W - 1 && !falta[k + 1]) || (y > 0 && !falta[k - W]) || (y < H - 1 && !falta[k + W]))) continue;
      let c = 0, forca = 0, n = 0;
      const nx = (falta[k + 1] ?? 0) - (falta[k - 1] ?? 0), ny = (falta[k + W] ?? 0) - (falta[k - W] ?? 0), nn = Math.hypot(nx, ny) || 1;
      for (let j = -raio; j <= raio; j++) for (let i = -raio; i <= raio; i++) {
        const X = x + i, Y = y + j;
        n++;
        if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) continue;
        const q = Y * W + X;
        if (falta[q]) continue;
        c += certeza[q];
        if (!falta[q + 1] && !falta[q - 1] && !falta[q + W] && !falta[q - W]) forca = Math.max(forca, Math.abs(((luz(q + 1) - luz(q - 1)) * -ny + (luz(q + W) - luz(q - W)) * nx) / nn));
      }
      const v = (c / n) * (forca / 255 + 0.02);
      if (v > nota) { nota = v; melhor = k; quem = c / n; }
    }
    if (melhor < 0) break;
    const mx = melhor % W, my = (melhor - mx) / W, usar: number[] = [];
    for (let j = -raio; j <= raio; j++) for (let i = -raio; i <= raio; i++) { const X = mx + i, Y = my + j; if (X >= 0 && Y >= 0 && X < W && Y < H && !falta[Y * W + X]) usar.push(j * W + i); }
    let menor = Infinity, fonte = fontes[0];
    for (const f of fontes) {
      let d = Math.hypot((f % W) - mx, Math.floor(f / W) - my) * 2;
      for (const q of usar) { const a = (melhor + q) * 4, b = (f + q) * 4, r = o[a] - o[b], g = o[a + 1] - o[b + 1], z = o[a + 2] - o[b + 2]; d += r * r + g * g + z * z; if (d >= menor) break; }
      if (d < menor) { menor = d; fonte = f; }
    }
    for (let j = -raio; j <= raio; j++) for (let i = -raio; i <= raio; i++) {
      const X = mx + i, Y = my + j, k = Y * W + X;
      if (X < 0 || Y < 0 || X >= W || Y >= H || !falta[k]) continue;
      const f = (fonte + j * W + i) * 4;
      o[k * 4] = o[f]; o[k * 4 + 1] = o[f + 1]; o[k * 4 + 2] = o[f + 2]; o[k * 4 + 3] = 255; falta[k] = 0; certeza[k] = quem; resta--;
    }
  }
  return o;
}

/** Soma ao remendo a diferença de luz da borda, para ele acompanhar a cena quando a luz muda. */
export function costurar(remendo: Float32Array, atual: Uint8ClampedArray, mascara: Uint8Array, W: number, H: number, passadas = 60): Float32Array {
  const d = new Float32Array(W * H * 3), dentro: number[] = [];
  let soma = [0, 0, 0], n = 0;
  for (let k = 0; k < W * H; k++) { if (mascara[k]) { dentro.push(k); continue; } const x = k % W, perto = (x > 0 && mascara[k - 1]) || (x < W - 1 && mascara[k + 1]) || mascara[k - W] || mascara[k + W]; for (let c = 0; c < 3; c++) { d[k * 3 + c] = atual[k * 4 + c] - remendo[k * 3 + c]; if (perto) soma[c] += d[k * 3 + c]; } if (perto) n++; }
  if (n) soma = soma.map((v) => v / n);
  for (const k of dentro) for (let c = 0; c < 3; c++) d[k * 3 + c] = soma[c];
  for (let p = 0; p < passadas; p++) { const lista = p % 2 ? dentro : [...dentro].reverse(); for (const k of lista) { const x = k % W; if (!x || x === W - 1 || k < W || k >= W * (H - 1)) continue; for (let c = 0; c < 3; c++) { const i = k * 3 + c; d[i] += 1.6 * ((d[i - 3] + d[i + 3] + d[i - W * 3] + d[i + W * 3]) / 4 - d[i]); } } }
  const o = new Float32Array(remendo);
  for (const k of dentro) for (let c = 0; c < 3; c++) o[k * 3 + c] += d[k * 3 + c];
  return o;
}
