"""Espaços de cor de câmera, ACES e telas, com as mesmas curvas e matrizes da versão em TypeScript."""
from __future__ import annotations

from dataclasses import dataclass
import math
import numpy as np

D65 = (0.3127, 0.329)
ACES_BRANCO = (0.32168, 0.33767)


@dataclass(frozen=True)
class Gamut:
    id: str
    nome: str
    primarias: tuple
    branco: tuple


GAMUTS = {g.id: g for g in [
    Gamut('ap0', 'ACES AP0', ((0.7347, 0.2653), (0, 1), (0.0001, -0.077)), ACES_BRANCO),
    Gamut('ap1', 'ACES AP1', ((0.713, 0.293), (0.165, 0.83), (0.128, 0.044)), ACES_BRANCO),
    Gamut('rec709', 'Rec.709 / sRGB', ((0.64, 0.33), (0.3, 0.6), (0.15, 0.06)), D65),
    Gamut('p3d65', 'P3-D65', ((0.68, 0.32), (0.265, 0.69), (0.15, 0.06)), D65),
    Gamut('rec2020', 'Rec.2020', ((0.708, 0.292), (0.17, 0.797), (0.131, 0.046)), D65),
    Gamut('awg3', 'ARRI Wide Gamut 3', ((0.684, 0.313), (0.221, 0.848), (0.0861, -0.102)), D65),
    Gamut('awg4', 'ARRI Wide Gamut 4', ((0.7347, 0.2653), (0.1424, 0.8576), (0.0991, -0.0308)), D65),
    Gamut('sgamut3', 'Sony S-Gamut3', ((0.73, 0.28), (0.14, 0.855), (0.1, -0.05)), D65),
    Gamut('sgamut3cine', 'Sony S-Gamut3.Cine', ((0.766, 0.275), (0.225, 0.8), (0.089, -0.087)), D65),
    Gamut('vgamut', 'Panasonic V-Gamut', ((0.73, 0.28), (0.165, 0.84), (0.1, -0.03)), D65),
    Gamut('cgamut', 'Canon Cinema Gamut', ((0.74, 0.27), (0.17, 1.14), (0.08, -0.1)), D65),
    Gamut('applewg', 'Apple Wide Gamut', ((0.725, 0.301), (0.221, 0.814), (0.068, -0.076)), D65),
    Gamut('rwg', 'RED Wide Gamut RGB', ((0.780308, 0.304253), (0.121595, 1.493994), (0.095612, -0.084589)), D65),
]}

# A curva LogC3 muda com o índice de exposição (EI) da câmera. Constantes publicadas pela ARRI para SUP 3.x.
_LOGC3 = {
    160: dict(cut=0.005561, a=5.555556, b=0.080216, c=0.269036, d=0.381991, e=5.842037, f=0.092778),
    200: dict(cut=0.006208, a=5.555556, b=0.076621, c=0.266007, d=0.382478, e=5.776265, f=0.092782),
    250: dict(cut=0.006871, a=5.555556, b=0.072941, c=0.262978, d=0.382966, e=5.710494, f=0.092786),
    320: dict(cut=0.007622, a=5.555556, b=0.068768, c=0.259627, d=0.383508, e=5.637732, f=0.092791),
    400: dict(cut=0.008318, a=5.555556, b=0.064901, c=0.256598, d=0.383999, e=5.57196, f=0.092795),
    500: dict(cut=0.009031, a=5.555556, b=0.060939, c=0.253569, d=0.384493, e=5.506188, f=0.0928),
    640: dict(cut=0.00984, a=5.555556, b=0.056443, c=0.250219, d=0.38504, e=5.433426, f=0.092805),
    800: dict(cut=0.010591, a=5.555556, b=0.052272, c=0.24719, d=0.385537, e=5.367655, f=0.092809),
    1000: dict(cut=0.011361, a=5.555556, b=0.047996, c=0.244161, d=0.386036, e=5.301883, f=0.092814),
    1280: dict(cut=0.012235, a=5.555556, b=0.043137, c=0.24081, d=0.38659, e=5.229121, f=0.092819),
    1600: dict(cut=0.013047, a=5.555556, b=0.038625, c=0.237781, d=0.387093, e=5.16335, f=0.092824),
}
_A4 = (2 ** 18 - 16) / 117.45
_B4 = (1023 - 95) / 1023
_C4 = 95 / 1023
_S4 = (7 * math.log(2) * 2 ** (7 - (14 * _C4) / _B4)) / (_A4 * _B4)
_T4 = (2 ** (14 * (-_C4 / _B4) + 6) - 64) / _A4
# A entrada das curvas da Canon é a reflexão dividida por 0,9: o branco de 90% entra como 1.
_CLOG2 = dict(a=87.09937546, b=0.24136077, meio=0.092864125, branco=0.9)
_CLOG3 = dict(a=14.98325, b=0.36726845, baixo=0.12783901, alto=0.12240537, incl=1.9754798, meio=0.12512219, corte=0.014, corte_baixo=0.097465473, corte_alto=0.15277891, branco=0.9)
_APPLE = dict(r0=-0.05641088, rt=0.01, c=47.28711236, beta=0.00964052, gama=0.08550479, delta=0.69336945)
_APPLE_PT = _APPLE['c'] * (_APPLE['rt'] - _APPLE['r0']) ** 2
_MEIO_MAX = 65504.0
_LIMITE_LOG = (math.log2(_MEIO_MAX) + 9.72) / 17.52
_CCT_XB, _CCT_YB, _CCT_A, _CCT_B = 0.0078125, 0.155251141552511, 10.5402377416545, 0.0729055341958355


def _srgb_lin(v):
    return np.where(v <= 0.04045, v / 12.92, np.power(np.maximum((v + 0.055) / 1.055, 0), 2.4))


def _srgb_cod(v):
    return np.where(v <= 0.0031308, 12.92 * v, 1.055 * np.power(np.maximum(v, 0), 1 / 2.4) - 0.055)


def _espelho(f):
    return lambda v: np.sign(v) * f(np.abs(v))


def _gama(g):
    return (lambda v: np.where(v > 0, np.power(np.maximum(v, 0), g), 0.0),
            lambda v: np.where(v > 0, np.power(np.maximum(v, 0), 1 / g), 0.0))


def _log(x, base=10):
    return np.log(np.maximum(x, 1e-38)) / math.log(base)


def _logc3(k):
    return (lambda t: np.where(t > k['e'] * k['cut'] + k['f'], (10 ** ((t - k['d']) / k['c']) - k['b']) / k['a'], (t - k['f']) / k['e']),
            lambda x: np.where(x > k['cut'], k['c'] * _log(k['a'] * x + k['b']) + k['d'], k['e'] * x + k['f']))


def _logc4_lin(E):
    return np.where(E >= 0, (2 ** ((14 * (E - _C4)) / _B4 + 6) - 64) / _A4, E * _S4 + _T4)


def _logc4_cod(x):
    return np.where(x >= _T4, ((_log(_A4 * x + 64, 2) - 6) / 14) * _B4 + _C4, (x - _T4) / _S4)


def _slog3_lin(y):
    return np.where(y >= 171.2102946929 / 1023, 10 ** ((y * 1023 - 420) / 261.5) * 0.19 - 0.01, ((y * 1023 - 95) * 0.01125) / (171.2102946929 - 95))


def _slog3_cod(x):
    return np.where(x >= 0.01125, (420 + _log((x + 0.01) / 0.19) * 261.5) / 1023, ((x * (171.2102946929 - 95)) / 0.01125 + 95) / 1023)


def _vlog_lin(v):
    return np.where(v < 0.181, (v - 0.125) / 5.6, 10 ** ((v - 0.598206) / 0.241514) - 0.00873)


def _vlog_cod(x):
    return np.where(x < 0.01, 5.6 * x + 0.125, 0.241514 * _log(x + 0.00873) + 0.598206)


def _red_lin(y):
    return np.where(y < 0, y / 15.1927 - 0.01, (10 ** (y / 0.224282) - 1) / 155.975327 - 0.01)


def _red_cod(x):
    v = x + 0.01
    return np.where(v < 0, v * 15.1927, 0.224282 * _log(v * 155.975327 + 1))


def _clog2_lin(v):
    k = _CLOG2
    d = v - k['meio']
    return np.sign(d) * (10 ** (np.abs(d) / k['b']) - 1) / k['a'] * k['branco']


def _clog2_cod(x):
    k = _CLOG2
    return k['meio'] + np.sign(x) * k['b'] * _log(k['a'] * np.abs(x) / k['branco'] + 1)


def _clog3_lin(v):
    k = _CLOG3
    baixo = -(10 ** ((k['baixo'] - v) / k['b']) - 1) / k['a']
    alto = (10 ** ((v - k['alto']) / k['b']) - 1) / k['a']
    return np.where(v < k['corte_baixo'], baixo, np.where(v <= k['corte_alto'], (v - k['meio']) / k['incl'], alto)) * k['branco']


def _clog3_cod(x):
    k = _CLOG3
    r = x / k['branco']
    baixo = k['baixo'] - k['b'] * _log(1 - k['a'] * r)
    alto = k['b'] * _log(k['a'] * r + 1) + k['alto']
    return np.where(r < -k['corte'], baixo, np.where(r <= k['corte'], k['incl'] * r + k['meio'], alto))


def _apple_lin(p):
    k = _APPLE
    return np.where(p >= _APPLE_PT, 2 ** ((p - k['delta']) / k['gama']) - k['beta'], np.sqrt(np.maximum(p, 0) / k['c']) + k['r0'])


def _apple_cod(x):
    k = _APPLE
    return np.where(x >= k['rt'], k['gama'] * _log(x + k['beta'], 2) + k['delta'], k['c'] * np.maximum(x - k['r0'], 0) ** 2)


def _cct_lin(y):
    return np.where(y <= _CCT_YB, (y - _CCT_B) / _CCT_A, np.where(y >= _LIMITE_LOG, _MEIO_MAX, 2 ** (y * 17.52 - 9.72)))


def _cct_cod(x):
    return np.where(x <= _CCT_XB, _CCT_A * x + _CCT_B, (_log(x, 2) + 9.72) / 17.52)


def _cc_lin(y):
    return np.where(y < (9.72 - 15) / 17.52, (2 ** (y * 17.52 - 9.72) - 2 ** -16) * 2, np.where(y < _LIMITE_LOG, 2 ** (y * 17.52 - 9.72), _MEIO_MAX))


def _cc_cod(x):
    return np.where(x <= 0, (-16 + 9.72) / 17.52, np.where(x < 2 ** -15, (_log(2 ** -16 + x * 0.5, 2) + 9.72) / 17.52, (_log(x, 2) + 9.72) / 17.52))


CURVAS = {
    'linear': (lambda v: v, lambda v: v),
    'srgb': (_srgb_lin, _srgb_cod),
    'srgb-espelho': (_espelho(_srgb_lin), _espelho(_srgb_cod)),
    'g24': _gama(2.4), 'g22': _gama(2.2), 'g26': _gama(2.6),
    **{'logc3' if ei == 800 else f'logc3-ei{ei}': _logc3(k) for ei, k in _LOGC3.items()},
    'logc4': (_logc4_lin, _logc4_cod),
    'slog3': (_slog3_lin, _slog3_cod), 'vlog': (_vlog_lin, _vlog_cod), 'log3g10': (_red_lin, _red_cod),
    'clog2': (_clog2_lin, _clog2_cod), 'clog3': (_clog3_lin, _clog3_cod), 'applelog': (_apple_lin, _apple_cod),
    'acescct': (_cct_lin, _cct_cod), 'acescc': (_cc_lin, _cc_cod),
}


@dataclass(frozen=True)
class EspacoDeCor:
    id: str
    nome: str
    tipo: str
    gamut: str
    curva: str


ESPACOS = {e.id: e for e in [
    EspacoDeCor('arri-logc3-awg3', 'ARRI LogC3 / AWG3', 'camera', 'awg3', 'logc3'),
    EspacoDeCor('arri-logc4-awg4', 'ARRI LogC4 / AWG4', 'camera', 'awg4', 'logc4'),
    EspacoDeCor('sony-slog3-sgamut3', 'Sony S-Log3 / S-Gamut3', 'camera', 'sgamut3', 'slog3'),
    EspacoDeCor('sony-slog3-sgamut3cine', 'Sony S-Log3 / S-Gamut3.Cine', 'camera', 'sgamut3cine', 'slog3'),
    EspacoDeCor('panasonic-vlog-vgamut', 'Panasonic V-Log / V-Gamut', 'camera', 'vgamut', 'vlog'),
    EspacoDeCor('red-log3g10-rwg', 'RED Log3G10 / RWG', 'camera', 'rwg', 'log3g10'),
    EspacoDeCor('canon-clog2-cgamut', 'Canon Log 2 / Cinema Gamut', 'camera', 'cgamut', 'clog2'),
    EspacoDeCor('canon-clog3-cgamut', 'Canon Log 3 / Cinema Gamut', 'camera', 'cgamut', 'clog3'),
    EspacoDeCor('apple-log-rec2020', 'Apple Log / Rec.2020', 'camera', 'rec2020', 'applelog'),
    EspacoDeCor('apple-log2-applewg', 'Apple Log 2 / Apple Wide Gamut', 'camera', 'applewg', 'applelog'),
    *(EspacoDeCor(f'arri-logc3-ei{ei}-awg3', f'ARRI LogC3 (EI {ei}) / AWG3', 'camera', 'awg3', f'logc3-ei{ei}') for ei in _LOGC3 if ei != 800),
    EspacoDeCor('aces2065-1', 'ACES2065-1', 'aces', 'ap0', 'linear'),
    EspacoDeCor('acescg', 'ACEScg', 'aces', 'ap1', 'linear'),
    EspacoDeCor('acescct', 'ACEScct', 'aces', 'ap1', 'acescct'),
    EspacoDeCor('acescc', 'ACEScc', 'aces', 'ap1', 'acescc'),
    EspacoDeCor('srgb', 'sRGB', 'tela', 'rec709', 'srgb'),
    EspacoDeCor('rec709-g24', 'Rec.709 (gama 2.4)', 'tela', 'rec709', 'g24'),
    EspacoDeCor('display-p3', 'Display P3', 'tela', 'p3d65', 'srgb-espelho'),
    EspacoDeCor('p3d65-g26', 'P3-D65 (gama 2.6)', 'tela', 'p3d65', 'g26'),
    EspacoDeCor('rec2020-g24', 'Rec.2020 (gama 2.4)', 'tela', 'rec2020', 'g24'),
    EspacoDeCor('linear-rec709', 'Linear Rec.709', 'tela', 'rec709', 'linear'),
]}

APELIDOS = {
    'logc3': 'arri-logc3-awg3', 'logc4': 'arri-logc4-awg4', 'slog3': 'sony-slog3-sgamut3', 'slog3cine': 'sony-slog3-sgamut3cine',
    'vlog': 'panasonic-vlog-vgamut', 'log3g10': 'red-log3g10-rwg',
    'clog2': 'canon-clog2-cgamut', 'clog3': 'canon-clog3-cgamut', 'applelog': 'apple-log-rec2020', 'applelog2': 'apple-log2-applewg', 'aces': 'aces2065-1', 'rec709': 'rec709-g24', 'p3': 'display-p3',
}

_BRADFORD = np.array([[0.8951, 0.2664, -0.1614], [-0.7502, 1.7135, 0.0367], [0.0389, -0.0685, 1.0296]])
_CAT02 = np.array([[0.7328, 0.4296, -0.1624], [-0.7036, 1.6975, 0.0061], [0.003, 0.0136, 0.9834]])
_ADAPTACAO_DA_CAMERA = {'awg3': 'cat02', 'awg4': 'cat02', 'sgamut3': 'cat02', 'sgamut3cine': 'cat02', 'vgamut': 'bradford', 'rwg': 'bradford', 'cgamut': 'cat02', 'applewg': 'bradford'}


def espaco(id: str) -> EspacoDeCor:
    """Busca um espaço pelo id ou por um apelido curto (``logc4``, ``slog3``, ``aces``...)."""
    chave = APELIDOS.get(id.lower(), id.lower())
    if chave not in ESPACOS:
        raise ValueError(f'Espaço de cor desconhecido: {id}. Use um destes: {", ".join(ESPACOS)}')
    return ESPACOS[chave]


def _xyz(p):
    x, y = p
    return np.array([x / y, 1.0, (1 - x - y) / y])


def matriz_rgb_para_xyz(g: Gamut) -> np.ndarray:
    P = np.stack([_xyz(p) for p in g.primarias], axis=1)
    S = np.linalg.solve(P, _xyz(g.branco))
    return P * S


def matriz_adaptacao(de, para, metodo='bradford') -> np.ndarray:
    if tuple(de) == tuple(para):
        return np.eye(3)
    M = _CAT02 if metodo == 'cat02' else _BRADFORD
    a, b = M @ _xyz(de), M @ _xyz(para)
    return np.linalg.inv(M) @ np.diag(b / a) @ M


def matriz_entre_gamuts(de: str, para: str, metodo='bradford') -> np.ndarray:
    A, B = GAMUTS[de], GAMUTS[para]
    return np.linalg.inv(matriz_rgb_para_xyz(B)) @ matriz_adaptacao(A.branco, B.branco, metodo) @ matriz_rgb_para_xyz(A)


def _adaptacao_entre(de, para):
    return _ADAPTACAO_DA_CAMERA.get(de) or _ADAPTACAO_DA_CAMERA.get(para) or 'bradford'


def comprimir_altas_luzes(v, joelho=0.8):
    r = 1 - joelho
    x = (v - joelho) / r
    return np.where(v <= joelho, v, joelho + (r * x) / (1 + x))


def criar_conversao(de: str, para: str, altas_luzes: str = 'cortar', joelho: float = 0.8):
    """Devolve uma função que converte um array ``(..., 3)`` do espaço ``de`` para o espaço ``para``."""
    A, B = espaco(de), espaco(para)
    lin, cod = CURVAS[A.curva][0], CURVAS[B.curva][1]
    via_aces = A.gamut != B.gamut and 'ap0' not in (A.gamut, B.gamut) and (A.gamut in _ADAPTACAO_DA_CAMERA or B.gamut in _ADAPTACAO_DA_CAMERA)
    if A.gamut == B.gamut:
        M = None
    elif via_aces:
        M = matriz_entre_gamuts('ap0', B.gamut, _adaptacao_entre('ap0', B.gamut)) @ matriz_entre_gamuts(A.gamut, 'ap0', _adaptacao_entre(A.gamut, 'ap0'))
    else:
        M = matriz_entre_gamuts(A.gamut, B.gamut, _adaptacao_entre(A.gamut, B.gamut))
    suave = altas_luzes == 'suave' and B.tipo == 'tela' and A.tipo != 'tela'

    def f(rgb):
        v = lin(np.asarray(rgb, dtype=np.float64))
        if M is not None:
            v = v @ M.T
        if A.curva == 'acescc' and B.gamut == 'ap0':
            v = np.maximum(v, 0)
        if suave:
            m = v.max(axis=-1, keepdims=True)
            k = np.where(m > joelho, comprimir_altas_luzes(m, joelho) / np.where(m > 0, m, 1), 1)
            v = v * k
        return cod(v)
    return f


def converter(rgb, de: str, para: str, **opcoes) -> np.ndarray:
    return criar_conversao(de, para, **opcoes)(rgb)
