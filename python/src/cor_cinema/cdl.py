"""ASC CDL: aplicação e arquivos .cc e .ccc."""
from __future__ import annotations

from dataclasses import dataclass, field
from xml.sax.saxutils import escape

import numpy as np

_LUMA = np.array([0.2126, 0.7152, 0.0722])


@dataclass
class Cdl:
    slope: tuple = (1.0, 1.0, 1.0)
    offset: tuple = (0.0, 0.0, 0.0)
    power: tuple = (1.0, 1.0, 1.0)
    saturacao: float = 1.0


def aplicar_cdl(cdl: Cdl, rgb) -> np.ndarray:
    v = np.asarray(rgb, dtype=np.float64) * np.array(cdl.slope) + np.array(cdl.offset)
    v = np.where(v <= 0, 0.0, np.power(np.maximum(v, 0), np.array(cdl.power)))
    y = (v @ _LUMA)[..., None]
    return y + (v - y) * cdl.saturacao


def _num(x):
    return f'{x:.6f}'.rstrip('0').rstrip('.') if x != int(x) else f'{int(x)}'


def _correcao(cdl: Cdl, id: str, recuo: str = '') -> list[str]:
    t = lambda v: ' '.join(_num(float(x)) for x in v)
    return [f'{recuo}<ColorCorrection id="{escape(id, {chr(34): "&quot;"})}">', f'{recuo}  <SOPNode>', f'{recuo}    <Slope>{t(cdl.slope)}</Slope>',
            f'{recuo}    <Offset>{t(cdl.offset)}</Offset>', f'{recuo}    <Power>{t(cdl.power)}</Power>', f'{recuo}  </SOPNode>',
            f'{recuo}  <SatNode>', f'{recuo}    <Saturation>{_num(float(cdl.saturacao))}</Saturation>', f'{recuo}  </SatNode>', f'{recuo}</ColorCorrection>']


def para_cc(cdl: Cdl, id: str = 'lumiere') -> str:
    linhas = _correcao(cdl, id)
    linhas[0] = linhas[0].replace('<ColorCorrection ', '<ColorCorrection xmlns="urn:ASC:CDL:v1.01" ')
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + '\n'.join(linhas) + '\n'


def para_ccc(itens: list[tuple[str, Cdl]]) -> str:
    corpo = [l for id, cdl in itens for l in _correcao(cdl, id, '  ')]
    return '\n'.join(['<?xml version="1.0" encoding="UTF-8"?>', '<ColorCorrectionCollection xmlns="urn:ASC:CDL:v1.01">', *corpo, '</ColorCorrectionCollection>']) + '\n'
