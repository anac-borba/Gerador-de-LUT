"""cor-cinema: ciência de cor para cinema, a mesma biblioteca do Projeto Lumière, em Python.

Exemplo::

    import numpy as np
    from cor_cinema import converter, gerar_lut, criar_conversao, para_cube

    converter(np.array([0.5, 0.5, 0.5]), 'logc4', 'srgb')
    lut = gerar_lut(criar_conversao('logc4', 'rec709', altas_luzes='suave'))
    open('logc4-rec709.cube', 'w').write(para_cube(lut, 'LogC4 para Rec.709'))
"""
from .espacos import ESPACOS, GAMUTS, CURVAS, espaco, criar_conversao, converter, matriz_entre_gamuts, comprimir_altas_luzes
from .lut import gerar_lut, para_cube, ler_cube, para_3dl, aplicar_lut
from .cdl import Cdl, aplicar_cdl, para_cc, para_ccc
from .exposicao import falsa_cor, zona, estatisticas, luma
from .intercambio import para_otio, para_edl, timecode
from .video import histograma, detectar_cortes, analisar_video, ritmo, paleta

__version__ = '2.6.0'
__all__ = [n for n in dir() if not n.startswith('_')]
