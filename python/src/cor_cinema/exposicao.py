"""Falsa cor, zonas de Ansel Adams e estatísticas de exposição."""
from __future__ import annotations

import numpy as np

LUMA_709 = np.array([0.2126, 0.7152, 0.0722])
FAIXAS = [(0.025, 'preto-cortado'), (0.08, 'sombra-profunda'), (0.18, 'sombra'), (0.38, 'meio-baixo'), (0.42, 'cinza-medio'),
          (0.52, 'meio'), (0.56, 'pele'), (0.78, 'meio-alto'), (0.97, 'alta-luz'), (np.inf, 'estourado')]


def luma(rgb) -> np.ndarray:
    return np.asarray(rgb, dtype=np.float64) @ LUMA_709


def falsa_cor(v: float) -> str:
    return next(nome for limite, nome in FAIXAS if v < limite)


def zona(luma_codificada) -> np.ndarray:
    y = np.asarray(luma_codificada, dtype=np.float64)
    lin = np.where(y <= 0.04045, y / 12.92, np.power(np.maximum((y + 0.055) / 1.055, 0), 2.4))
    z = 5 + np.log2(np.maximum(lin, 1e-12) / 0.18)
    return np.where(lin <= 0, 0, np.clip(np.round(z), 0, 10)).astype(int)


def estatisticas(rgb) -> dict:
    """Média, contraste (desvio padrão da luma), fração de cada zona e de pretos e brancos cortados de uma imagem sRGB em [0, 1]."""
    y = luma(rgb).ravel()
    zonas = np.bincount(zona(y), minlength=11) / y.size
    return {'media': float(y.mean()), 'contraste': float(y.std()), 'zonas': zonas.tolist(),
            'cortado_baixo': float((y < 0.025).mean()), 'cortado_alto': float((y > 0.97).mean())}
