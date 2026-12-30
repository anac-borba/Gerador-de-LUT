import { readFileSync, readdirSync } from 'node:fs';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import {
  applyLut, applyCdl, createProject, exrRgb, fromOtio, generateLut, parse3dl, parseCdl, parseCube, parseCubeFile, parseSpi1d, parseSpi3d, parseOcioConfig, parseProject, readExr,
  serializeProject, supportedColorSpaces, to3dl, toCdlXml, toCube, toOtio, type Rgb,
} from '../src/index.ts';

type Sorte = () => number;
/** Gerador com semente: a mesma semente repete a mesma entrada. */
const sorte = (a: number): Sorte => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const ate = (s: Sorte, n: number) => Math.floor(s() * n);

const FEIOS = ['NaN', '-1', '1e999', '99999999999', '0', '-0', '1e-320', '', '\0', '__proto__', '[]', '{}', 'null', '"', '<', ']]>', '&#x0;', '\ud800', '\n\n', '%s', '../..', 'Infinity', '0x10', '1,5'];
function mexerTexto(t: string, s: Sorte): string {
  for (let n = 1 + ate(s, 6); n > 0; n--) {
    const i = ate(s, t.length + 1), j = Math.min(t.length, i + ate(s, 40));
    const f = FEIOS[ate(s, FEIOS.length)];
    switch (ate(s, 6)) {
      case 0: t = t.slice(0, i) + t.slice(j); break;
      case 1: t = t.slice(0, i) + f + t.slice(i); break;
      case 2: t = t.slice(0, j) + t.slice(i, j).repeat(1 + ate(s, 20)) + t.slice(j); break;
      case 3: { const nums = [...t.matchAll(/-?\d+(\.\d+)?/g)]; if (nums.length) { const m = nums[ate(s, nums.length)]; t = t.slice(0, m.index) + f + t.slice(m.index + m[0].length); } break; }
      case 4: { const l = t.split('\n'), a = ate(s, l.length), b = ate(s, l.length); [l[a], l[b]] = [l[b], l[a]]; t = l.join('\n'); break; }
      default: t = t.slice(0, i) + String.fromCharCode(ate(s, 0x300)) + t.slice(i + 1);
    }
  }
  return t.slice(0, 400_000);
}
function mexerBytes(b: Uint8Array, s: Sorte): Uint8Array {
  let r = b.slice();
  for (let n = 1 + ate(s, 4); n > 0; n--) {
    const i = s() < 0.4 ? ate(s, Math.min(r.length, 420)) : ate(s, r.length);
    switch (ate(s, 5)) {
      case 0: r[i] = ate(s, 256); break;
      case 1: r[i] ^= 1 << ate(s, 8); break;
      case 2: r = r.slice(0, Math.max(1, i)); break;
      case 3: if (i + 4 <= r.length) new DataView(r.buffer).setInt32(i, [0, -1, 1, 0x7fffffff, -0x80000000, 65536][ate(s, 6)], true); break;
      default: r = Uint8Array.from([...r.slice(0, i), ...r.slice(i, i + ate(s, 16)), ...r.slice(i)]);
    }
  }
  return r;
}

const finito = (v: Rgb, o: string) => { if (v.length !== 3 || v.some((x) => typeof x !== 'number' || Number.isNaN(x))) throw new Falha(`${o} devolveu ${v}`); };
class Falha extends Error {}

const lut = generateLut((r, g, b) => [r * 0.9, g, b * 0.8 + 0.1], 3);
const pasta = new URL('./fixtures/', import.meta.url);
const exrs = readdirSync(pasta).filter((f) => f.endsWith('.exr')).map((f) => new Uint8Array(readFileSync(new URL(f, pasta))));
const OCIO = `ocio_profile_version: 2
roles:
  default: linear
  scene_linear: linear
file_rules:
  - !<Rule> {name: Default, colorspace: default}
displays:
  sRGB:
    - !<View> {name: Film, colorspace: srgb}
colorspaces:
  - !<ColorSpace>
    name: linear
    isdata: false
  - !<ColorSpace>
    name: srgb
    from_scene_reference: !<GroupTransform>
      children:
        - !<MatrixTransform> {matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]}
        - !<ExponentWithLinearTransform> {gamma: [2.4, 2.4, 2.4, 1], offset: [0.055, 0.055, 0.055, 0], direction: inverse}
        - !<CDLTransform> {slope: [1, 1, 1], offset: [0, 0, 0], power: [1, 1, 1], sat: 1}
`;
const projeto = { ...createProject('Teste'), planos: [{ id: 'p1', nome: 'Plano 1', focal: 35 }], filmes: [{ id: 'f1', titulo: 'Filme' }], looks: [{ id: 'l1', nome: 'Look', plano: 'p1' }] };

export const ALVOS: Record<string, (s: Sorte) => void | Promise<void>> = {
  cube: (s) => { const l = parseCube(mexerTexto(toCube(lut), s)); finito(applyLut(l, 0.3, 0.6, 0.9), 'applyLut'); },
  'cube avulso': (s) => { parseCubeFile(mexerTexto(s() < 0.5 ? toCube(lut) : 'LUT_1D_SIZE 4\nDOMAIN_MIN 0 0 0\nDOMAIN_MAX 1 1 1\n0 0 0\n0.3 0.3 0.3\n0.6 0.6 0.6\n1 1 1\n', s)); },
  spi1d: (s) => { parseSpi1d(mexerTexto('Version 1\nFrom -0.1 1.2\nLength 3\nComponents 1\n{\n0\n0.4\n1\n}\n', s)); },
  spi3d: (s) => { parseSpi3d(mexerTexto(`SPILUT 1.0\n3 3\n2 2 2\n${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `${i & 1} ${(i >> 1) & 1} ${i >> 2} ${i & 1} 0.5 ${i >> 2}`).join('\n')}\n`, s)); },
  '3dl': (s) => { finito(applyLut(parse3dl(mexerTexto(to3dl(lut), s)), 0.3, 0.6, 0.9), 'applyLut'); },
  cdl: (s) => { for (const { cdl } of parseCdl(mexerTexto(toCdlXml([{ id: 'a', cdl: { slope: [1.1, 1, 0.9], offset: [0.01, 0, 0], power: [1, 1.2, 1], saturacao: 0.9 } }, { id: 'b', cdl: { slope: [1, 1, 1], offset: [0, 0, 0], power: [1, 1, 1], saturacao: 1 } }]), s))) finito(applyCdl(cdl, [0.3, 0.6, 0.9]), 'applyCdl'); },
  lumiere: (s) => { serializeProject(parseProject(mexerTexto(JSON.stringify(projeto, null, 1), s))); },
  otio: (s) => { fromOtio(mexerTexto(toOtio([{ inicio: 0, fim: 2, nome: 'A' }, { inicio: 2, fim: 5, nome: 'B', notas: 'x' }], { fps: 24 }), s)); },
  ocio: (s) => { supportedColorSpaces(parseOcioConfig(mexerTexto(OCIO, s))); },
  exr: async (s) => {
    const b = mexerBytes(exrs[ate(s, exrs.length)], s);
    const img = await readExr(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), canais = exrRgb(img);
    if (canais.some((c) => c.length !== canais[0].length)) throw new Falha('canais de tamanhos diferentes');
  },
};

/** Falhas plantadas, para provar que o ataque enxerga cada tipo. */
const PLANTADOS: typeof ALVOS = {
  '_tropeço': (s) => { if (s() < 0.1) (null as unknown as string).trim(); },
  '_laço': (s) => { while (s() >= 0) if (s() > 2) break; },
};

/** Um erro nosso explica o que houve. TypeError, RangeError e afins são o JavaScript tropeçando num dado que ninguém conferiu. */
const esperado = (e: unknown) => e instanceof Error && !(e instanceof Falha) && !['TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'InternalError'].includes(e.name) && e.message.length > 0;

if (!isMainThread && workerData?.fuzz) {
  const { alvo, inicio, vezes } = workerData as { alvo: string; inicio: number; vezes: number };
  let aceitos = 0;
  for (let i = 0; i < vezes; i++) {
    const semente = inicio + i;
    parentPort!.postMessage({ semente });
    try { await (ALVOS[alvo] ?? PLANTADOS[alvo])(sorte(semente)); aceitos++; } catch (e) {
      if (!esperado(e)) parentPort!.postMessage({ falha: `semente ${semente}: ${e instanceof Error ? (e.stack ?? e.message).split('\n').slice(0, 4).join('\n    ') : e}` });
    }
  }
  parentPort!.postMessage({ fim: true, aceitos });
}

export interface Relatorio { alvo: string; vezes: number; aceitos: number; falhas: string[] }
/** Roda um alvo numa thread com pouca memória. Uma entrada que prende a thread por 5 s conta como falha. */
export function atacar(alvo: string, vezes: number, inicio = 1): Promise<Relatorio> {
  return new Promise((ok) => {
    const falhas: string[] = [];
    let ultima = inicio, visto = Date.now(), pronto = false;
    const w = new Worker(new URL(import.meta.url), { workerData: { fuzz: true, alvo, inicio, vezes }, execArgv: ['--import', 'tsx'], resourceLimits: { maxOldGenerationSizeMb: 400 } });
    const fim = (aceitos = 0) => { if (pronto) return; pronto = true; clearInterval(vigia); void w.terminate(); ok({ alvo, vezes, aceitos, falhas }); };
    const vigia = setInterval(() => { if (Date.now() - visto > 5000) { falhas.push(`semente ${ultima}: prendeu a thread por mais de 5 s`); fim(); } }, 500);
    visto += 15_000;
    w.on('message', (m) => { if (m.semente !== undefined) { ultima = m.semente; visto = Date.now(); } if (m.falha) falhas.push(m.falha); if (m.fim) fim(m.aceitos); });
    w.on('error', (e: Error) => { falhas.push(`semente ${ultima}: derrubou a thread (${e.message})`); fim(); });
  });
}

if (isMainThread && process.argv[1]?.endsWith('fuzz.ts')) {
  const vezes = Number(process.argv[2]) || 20_000, inicio = Number(process.argv[3]) || Math.floor(Date.now() / 1000) % 1e9;
  console.log(`${vezes} entradas por alvo, a partir da semente ${inicio}`);
  for (const alvo of Object.keys(ALVOS)) {
    const r = await atacar(alvo, vezes, inicio);
    console.log(`${r.falhas.length ? 'FALHA' : 'ok   '} ${alvo}: ${r.aceitos} aceitas, ${r.falhas.length} falhas`);
    for (const f of r.falhas.slice(0, 5)) console.log('  ' + f);
    if (r.falhas.length) process.exitCode = 1;
  }
}
