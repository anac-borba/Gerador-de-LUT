"""LUTs 3D: geração, leitura e escrita de .cube e .3dl, e aplicação com interpolação trilinear."""
from __future__ import annotations

import numpy as np


def gerar_lut(funcao, tamanho: int = 33, intensidade: float = 1.0) -> np.ndarray:
    """Amostra ``funcao`` numa grade ``tamanho³``. O índice é ``[b, g, r]``, como no .cube (vermelho varia mais rápido)."""
    eixo = np.linspace(0.0, 1.0, tamanho)
    b, g, r = np.meshgrid(eixo, eixo, eixo, indexing='ij')
    entrada = np.stack([r, g, b], axis=-1)
    saida = np.asarray(funcao(entrada), dtype=np.float64)
    return np.clip(entrada + (saida - entrada) * intensidade, 0, 1)


def para_cube(lut: np.ndarray, titulo: str = 'LUT') -> str:
    n = lut.shape[0]
    linhas = [f'TITLE "{titulo.replace(chr(34), "")}"', f'LUT_3D_SIZE {n}', 'DOMAIN_MIN 0.0 0.0 0.0', 'DOMAIN_MAX 1.0 1.0 1.0', '']
    linhas += [f'{r:.6f} {g:.6f} {b:.6f}' for r, g, b in lut.reshape(-1, 3)]
    return '\n'.join(linhas) + '\n'


def ler_cube(texto: str) -> np.ndarray:
    n, valores = 0, []
    for linha in texto.splitlines():
        linha = linha.strip()
        if not linha or linha.startswith('#'):
            continue
        if linha.upper().startswith('LUT_3D_SIZE'):
            n = int(linha.split()[1])
        elif linha[0] in '-.0123456789':
            valores.append([float(x) for x in linha.split()[:3]])
    if not n or len(valores) != n ** 3:
        raise ValueError('Arquivo .cube inválido ou sem LUT 3D.')
    return np.array(valores).reshape(n, n, n, 3)


def para_3dl(lut: np.ndarray) -> str:
    n = lut.shape[0]
    eixo = ' '.join(str(round(i * 1023 / (n - 1))) for i in range(n))
    linhas = [eixo]
    for r in range(n):
        for g in range(n):
            for b in range(n):
                v = np.round(lut[b, g, r] * 4095).astype(int)
                linhas.append(f'{v[0]} {v[1]} {v[2]}')
    return '\n'.join(linhas) + '\n'


def aplicar_lut(lut: np.ndarray, rgb) -> np.ndarray:
    """Aplica a LUT a um array ``(..., 3)`` em [0, 1] com interpolação trilinear."""
    n = lut.shape[0]
    p = np.clip(np.asarray(rgb, dtype=np.float64), 0, 1) * (n - 1)
    i0 = np.minimum(np.floor(p).astype(int), n - 2)
    f = p - i0
    r0, g0, b0 = i0[..., 0], i0[..., 1], i0[..., 2]
    fr, fg, fb = f[..., 0:1], f[..., 1:2], f[..., 2:3]
    c = lambda db, dg, dr: lut[b0 + db, g0 + dg, r0 + dr]
    c00 = c(0, 0, 0) * (1 - fr) + c(0, 0, 1) * fr
    c01 = c(0, 1, 0) * (1 - fr) + c(0, 1, 1) * fr
    c10 = c(1, 0, 0) * (1 - fr) + c(1, 0, 1) * fr
    c11 = c(1, 1, 0) * (1 - fr) + c(1, 1, 1) * fr
    return (c00 * (1 - fg) + c01 * fg) * (1 - fb) + (c10 * (1 - fg) + c11 * fg) * fb
