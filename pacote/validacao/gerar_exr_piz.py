"""Grava os EXR de teste em que a compressão PIZ é usada de fato, com um par ZIP de mesmos valores.

Em imagens pequenas a biblioteca OpenEXR guarda o bloco sem comprimir quando o PIZ não reduz o tamanho.
O script confere que isso não aconteceu e que a biblioteca lê os dois arquivos com os mesmos valores.

    pip install OpenEXR numpy
    python validacao/gerar_exr_piz.py test/fixtures
"""
import struct
import sys
from pathlib import Path

import numpy as np
import OpenEXR


def misto():
    """Canais half, float e uint, mais de dois blocos, dimensões ímpares e janela de dados fora da origem."""
    larg, alt = 53, 90
    y, x = np.mgrid[0:alt, 0:larg]
    ruido = np.random.default_rng(8)
    canais = {
        'R': (x / 26 + y / 90 - 0.5).astype(np.float16),
        'G': (np.exp2(y / 8 - 5) + ruido.normal(0, 0.02, x.shape)).astype(np.float16),
        'B': np.where((x // 8 + y // 8) % 2, 0.18, 4.0).astype(np.float16),
        'A': np.ones(x.shape, np.float16),
        'Z': (100 + np.hypot(x - 20, y - 30)).astype(np.float32),
        'id': (x // 10 + 1000 * (y // 10)).astype(np.uint32),
    }
    janela = (np.array([-4, 11], np.int32), np.array([-4 + larg - 1, 11 + alt - 1], np.int32))
    return canais, janela


def dezesseis_bits():
    """O limite entre as wavelets: 16384 valores não nulos no primeiro bloco (16 bits) e 15872 no segundo (14 bits)."""
    larg, alt = 512, 63
    bits = (np.arange(larg * alt) % 30000 + 1024).astype(np.uint16).reshape(alt, larg)
    return {'Y': bits.view(np.float16)}, (np.zeros(2, np.int32), np.array([larg - 1, alt - 1], np.int32))


def tamanhos_dos_blocos(caminho, linhas_por_bloco, altura):
    b = caminho.read_bytes()
    p = 8
    while b[p]:
        p = b.index(0, b.index(0, p) + 1) + 1
        p += 4 + struct.unpack_from('<i', b, p)[0]
    n = -(-altura // linhas_por_bloco)
    return [struct.unpack_from('<i', b, o + 4)[0] for o in struct.unpack_from(f'<{n}Q', b, p + 1)]


def main(pasta):
    for nome, (canais, janela) in {'misto': misto(), '16bits': dezesseis_bits()}.items():
        altura, largura = next(iter(canais.values())).shape
        for sufixo, compressao in (('piz', OpenEXR.PIZ_COMPRESSION), ('zip', OpenEXR.ZIP_COMPRESSION)):
            caminho = pasta / f'{sufixo}-{nome}.exr'
            cabecalho = {'compression': compressao, 'type': OpenEXR.scanlineimage, 'dataWindow': janela, 'displayWindow': janela}
            OpenEXR.File(cabecalho, dict(canais)).write(str(caminho))
            with OpenEXR.File(str(caminho), separate_channels=True) as f:
                for c, v in canais.items():
                    np.testing.assert_array_equal(f.channels()[c].pixels, v)
        linha = sum(c.dtype.itemsize for c in canais.values()) * largura
        for i, t in enumerate(tamanhos_dos_blocos(pasta / f'piz-{nome}.exr', 32, altura)):
            assert t < linha * min(32, altura - i * 32), f'piz-{nome}: bloco {i} guardado sem compressão'


if __name__ == '__main__':
    main(Path(sys.argv[1]))
