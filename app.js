(() => {
  const $ = (id) => document.getElementById(id);
  const LARGURA_ANALISE = 640;
  let estRef = null, estAlvo = null, lut = null, externa = null, nomeRef = 'referencia';
  let midia = null, ehVideo = false, cortina = 0.5;

  // ---------- WebGL2: a mídia passa pela LUT 3D no shader ----------
  const tela = $('tela');
  const gl = tela.getContext('webgl2', { preserveDrawingBuffer: true });
  let prog, texMidia, texLut;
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
        // Amostrar no centro das células: a borda da LUT corresponde a 0 e 1 exatos.
        vec3 g = texture(lut, c * ((n - 1.) / n) + .5 / n).rgb;
        cor = vec4(uv.x < corte ? c : g, 1.);
      }`;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog); gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    texMidia = gl.createTexture(); texLut = gl.createTexture();
    gl.uniform1i(gl.getUniformLocation(prog, 'midia'), 0);
    gl.uniform1i(gl.getUniformLocation(prog, 'lut'), 1);
  }

  function enviarLut(l) {
    const N = l.tamanho, px = new Uint8Array(N * N * N * 4);
    for (let i = 0, j = 0; i < l.dados.length; i += 3, j += 4) {
      px[j] = Math.round(l.dados[i] * 255); px[j + 1] = Math.round(l.dados[i + 1] * 255); px[j + 2] = Math.round(l.dados[i + 2] * 255); px[j + 3] = 255;
    }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, texLut);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, N, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((p) => gl.texParameteri(gl.TEXTURE_3D, p, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R].forEach((p) => gl.texParameteri(gl.TEXTURE_3D, p, gl.CLAMP_TO_EDGE));
    gl.uniform1f(gl.getUniformLocation(prog, 'n'), N);
  }

  function desenhar() {
    const l = lutAtual();
    if (!midia || !l) return;
    const w = ehVideo ? midia.videoWidth : midia.naturalWidth, h = ehVideo ? midia.videoHeight : midia.naturalHeight;
    if (!w) return;
    if (gl) {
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
      // Sem WebGL2: aplica no processador, só para imagens.
      const g = tela.getContext('2d');
      tela.width = w; tela.height = h; g.drawImage(midia, 0, 0);
      const id = g.getImageData(0, 0, w, h), corte = Math.round(w * cortina);
      for (let y = 0; y < h; y++) for (let x = corte; x < w; x++) {
        const i = (y * w + x) * 4, c = Lut.aplicar(l, id.data[i] / 255, id.data[i + 1] / 255, id.data[i + 2] / 255);
        id.data[i] = c[0] * 255; id.data[i + 1] = c[1] * 255; id.data[i + 2] = c[2] * 255;
      }
      g.putImageData(id, 0, 0);
    }
    $('cortina').style.left = cortina * 100 + '%';
  }

  // ---------- Carregar mídia ----------
  function quadroComoImageData(el, w, h) {
    const e = Math.min(1, LARGURA_ANALISE / w), cv = document.createElement('canvas');
    cv.width = Math.round(w * e); cv.height = Math.round(h * e);
    const g = cv.getContext('2d'); g.drawImage(el, 0, 0, cv.width, cv.height);
    return g.getImageData(0, 0, cv.width, cv.height);
  }
  const carregarImg = (src) => new Promise((ok, erro) => { const im = new Image(); im.onload = () => ok(im); im.onerror = erro; im.src = src; });

  async function definirRef(src, nome) {
    const im = await carregarImg(src);
    estRef = Lut.estatisticas(quadroComoImageData(im, im.naturalWidth, im.naturalHeight));
    nomeRef = (nome || 'referencia').replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_');
    $('mRef').style.backgroundImage = `url("${src}")`;
    $('refImg').src = src; $('ref').style.display = 'block';
    externa = null;
    desenharPaleta(); recalcular();
  }

  async function definirAlvo(src, video) {
    if (midia && ehVideo) midia.pause();
    ehVideo = !!video;
    if (ehVideo) {
      const v = document.createElement('video');
      Object.assign(v, { src, muted: true, loop: true, playsInline: true, crossOrigin: 'anonymous' });
      await new Promise((ok) => { v.onloadeddata = ok; });
      v.play();
      midia = v;
      estAlvo = Lut.estatisticas(quadroComoImageData(v, v.videoWidth, v.videoHeight));
      $('mAlvo').style.backgroundImage = 'none'; $('mAlvo').textContent = '';
      (function laco() { if (midia === v) { desenhar(); requestAnimationFrame(laco); } })();
    } else {
      midia = await carregarImg(src);
      estAlvo = Lut.estatisticas(quadroComoImageData(midia, midia.naturalWidth, midia.naturalHeight));
      $('mAlvo').style.backgroundImage = `url("${src}")`;
    }
    $('visor').querySelector('.vazio').hidden = true;
    tela.hidden = false; $('cortina').style.display = 'block';
    $('rAntes').style.display = $('rDepois').style.display = 'block';
    recalcular();
  }

  function lutAtual() { return externa || lut; }

  function recalcular() {
    if (estRef && estAlvo && !externa) {
      const fn = Lut.criarTransferencia(estRef, estAlvo, { contraste: $('contraste').value / 100 });
      lut = Lut.gerarLUT(fn, +$('tamanho').value, $('intensidade').value / 100);
    }
    const l = lutAtual();
    if (l && gl) enviarLut(l);
    $('baixarCube').disabled = !lut || !!externa;
    $('baixarPng').disabled = !l || !midia || ehVideo;
    desenhar();
  }

  function desenharPaleta() {
    $('paleta').innerHTML = estRef.faixas.map((fx, i) => {
      const L = [22, 55, 82][i];
      const [r, g, b] = Lut.labParaRgb(L, fx.a * 1.6, fx.b * 1.6);
      return `<i style="background:rgb(${r * 255},${g * 255},${b * 255})"></i>`;
    }).join('');
  }

  // ---------- Eventos ----------
  function zona(idZona, idFile, aoEscolher) {
    $(idFile).addEventListener('change', (e) => { const f = e.target.files[0]; if (f) aoEscolher(f); e.target.value = ''; });
    const z = $(idZona);
    z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('sobre'); });
    z.addEventListener('dragleave', () => z.classList.remove('sobre'));
    z.addEventListener('drop', (e) => { e.preventDefault(); z.classList.remove('sobre'); const f = e.dataTransfer.files[0]; if (f) aoEscolher(f); });
  }
  zona('zRef', 'fRef', (f) => f.type.startsWith('image/') && definirRef(URL.createObjectURL(f), f.name));
  zona('zAlvo', 'fAlvo', (f) => definirAlvo(URL.createObjectURL(f), f.type.startsWith('video/')));
  $('exemplo').addEventListener('click', async () => { await definirRef('exemplos/referencia.jpg', 'teal_orange'); await definirAlvo('exemplos/original.jpg', false); });

  [['intensidade', 'oInt'], ['contraste', 'oCon']].forEach(([id, out]) => $(id).addEventListener('input', (e) => { $(out).textContent = e.target.value + '%'; recalcular(); }));
  $('tamanho').addEventListener('change', recalcular);

  const baixar = (url, nome) => { const a = document.createElement('a'); a.href = url; a.download = nome; a.click(); };
  $('baixarCube').addEventListener('click', () => {
    const blob = new Blob([Lut.paraCube(lut, `Visual de ${nomeRef}`)], { type: 'text/plain' });
    baixar(URL.createObjectURL(blob), `${nomeRef}.cube`);
  });
  $('baixarPng').addEventListener('click', () => {
    const c = cortina; cortina = 0; desenhar();
    baixar(tela.toDataURL('image/png'), 'imagem_gradada.png');
    cortina = c; desenhar();
  });
  $('abrirCube').addEventListener('click', () => $('fCube').click());
  $('fCube').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { externa = Lut.lerCube(await f.text()); $('info').textContent = `LUT aplicada: ${f.name} (${externa.tamanho}³). Escolha uma nova referência para voltar a gerar.`; }
    catch (err) { $('info').textContent = err.message; }
    e.target.value = '';
    recalcular();
  });

  let arrastando = false;
  const mover = (e) => { const r = $('visor').getBoundingClientRect(); cortina = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); if (!ehVideo) desenhar(); };
  $('visor').addEventListener('pointerdown', (e) => { if (!midia) return; arrastando = true; $('visor').setPointerCapture(e.pointerId); mover(e); });
  $('visor').addEventListener('pointermove', (e) => { if (arrastando) mover(e); });
  $('visor').addEventListener('pointerup', () => { arrastando = false; });
})();
