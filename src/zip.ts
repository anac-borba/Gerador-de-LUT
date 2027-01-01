const TABELA = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = TABELA[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** Um .zip sem compressão, com os nomes em UTF-8. */
export function fazerZip(arquivos: { nome: string; texto: string }[]): Blob {
  const partes: Uint8Array<ArrayBuffer>[] = [], centro: Uint8Array<ArrayBuffer>[] = [], cod = new TextEncoder();
  let pos = 0;
  for (const a of arquivos) {
    const nome = cod.encode(a.nome), dados = cod.encode(a.texto), c = crc(dados), cab = (central: boolean) => {
      const o = new Uint8Array((central ? 46 : 30) + nome.length), v = new DataView(o.buffer), k = central ? 2 : 0;
      v.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
      if (central) v.setUint16(4, 20, true);
      v.setUint16(4 + k, 20, true); v.setUint16(6 + k, 0x0800, true); v.setUint16(12 + k, 0x21, true);
      v.setUint32(14 + k, c, true); v.setUint32(18 + k, dados.length, true); v.setUint32(22 + k, dados.length, true); v.setUint16(26 + k, nome.length, true);
      if (central) v.setUint32(42, pos, true);
      o.set(nome, central ? 46 : 30);
      return o;
    };
    centro.push(cab(true));
    const l = cab(false);
    partes.push(l, dados);
    pos += l.length + dados.length;
  }
  const fim = new Uint8Array(22), v = new DataView(fim.buffer);
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, arquivos.length, true); v.setUint16(10, arquivos.length, true);
  v.setUint32(12, centro.reduce((s, x) => s + x.length, 0), true); v.setUint32(16, pos, true);
  return new Blob([...partes, ...centro, fim], { type: 'application/zip' });
}
