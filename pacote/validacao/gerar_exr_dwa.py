"""Grava os EXR de teste com as compressões DWAA e DWAB e o que a biblioteca OpenEXR lê de volta de cada um.

A compressão tem perda, então a referência é a leitura da biblioteca oficial, guardada sem perda em um par ZIP.

    pip install OpenEXR numpy
    python validacao/gerar_exr_dwa.py test/fixtures
"""
import sys
from pathlib import Path

import numpy as np
import OpenEXR


def cena(larg, alt):
    y, x = np.mgrid[0:alt, 0:larg]
    ruido = np.random.default_rng(3)
    cor = np.stack([np.exp2(x / larg * 9 - 6), np.exp2(y / alt * 7 - 4), 0.4 + 0.4 * np.sin((x + y) / 9)], -1) + ruido.normal(0, 0.01, (alt, larg, 3))
    cor[alt // 3: alt // 2, larg // 4: larg // 2] = [6.0, 0.18, 0.02]
    return cor, x, y


def completa():
    """RGB em conjunto, alfa em corridas, profundidade e código sem perda, e uma camada com o próprio RGB."""
    cor, x, y = cena(75, 101)
    alfa = np.where((x - 37) ** 2 + (y - 50) ** 2 < 900, 1.0, 0.0)
    canais = {c: cor[..., i].astype(np.float16) for i, c in enumerate('RGB')}
    canais |= {f'luz.{c}': (cor[..., 2 - i] * 0.5).astype(np.float16) for i, c in enumerate('RGB')}
    canais |= {'A': alfa.astype(np.float16), 'Z': (100 + np.hypot(x, y)).astype(np.float32), 'id': (x // 10 + 1000 * (y // 10)).astype(np.uint32)}
    return canais


def flutuante():
    cor, _, _ = cena(64, 300)
    return {c: cor[..., i].astype(np.float32) for i, c in enumerate('RGB')}


def cinza():
    cor, _, _ = cena(41, 33)
    return {'Y': cor[..., 0].astype(np.float16)}


def gravar(canais, compressao, destino):
    with OpenEXR.File({'compression': compressao, 'type': OpenEXR.scanlineimage}, canais) as f:
        f.write(str(destino))


pasta = Path(sys.argv[1])
for nome, originais in {'completa': completa(), 'flutuante': flutuante(), 'cinza': cinza()}.items():
    for tipo, compressao in {'dwaa': OpenEXR.DWAA_COMPRESSION, 'dwab': OpenEXR.DWAB_COMPRESSION}.items():
        gravar(dict(originais), compressao, pasta / f'{tipo}-{nome}.exr')
        with OpenEXR.File(str(pasta / f'{tipo}-{nome}.exr'), separate_channels=True) as f:
            lidos = {c: f.channels()[c].pixels.copy() for c in originais}
        gravar(dict(lidos), OpenEXR.ZIP_COMPRESSION, pasta / f'{tipo}-{nome}-lido.exr')
        print(tipo, nome, (pasta / f'{tipo}-{nome}.exr').stat().st_size, {c: float(np.abs(lidos[c].astype(float) - originais[c]).max()) for c in lidos})
