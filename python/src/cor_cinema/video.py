"""Leitura de vídeo, detecção de cortes, ritmo e paleta."""
from __future__ import annotations

import numpy as np


def histograma(rgb8: np.ndarray, caixas: int = 8) -> np.ndarray:
    q = (rgb8[..., :3].astype(np.int32) * caixas) // 256
    idx = (q[..., 0] * caixas + q[..., 1]) * caixas + q[..., 2]
    h = np.bincount(idx.ravel(), minlength=caixas ** 3).astype(np.float64)
    return h / h.sum()


def distancia(a: np.ndarray, b: np.ndarray) -> float:
    return float(0.5 * np.abs(a - b).sum())


def detectar_cortes(histogramas: list[np.ndarray], limiar: float = 0.35, minimo: int = 4) -> list[int]:
    """Índices dos quadros onde começa um plano novo."""
    cortes, ultimo = [], -minimo
    for i in range(1, len(histogramas)):
        if distancia(histogramas[i - 1], histogramas[i]) > limiar and i - ultimo >= minimo:
            cortes.append(i)
            ultimo = i
    return cortes


def ler_quadros(caminho: str, amostras_por_segundo: float = 6.0, largura: int = 160):
    """Gera ``(tempo, quadro_rgb8)`` lendo o vídeo com PyAV (``pip install cor-cinema[video]``)."""
    try:
        import av
    except ImportError as e:
        raise RuntimeError('Para ler vídeo instale o PyAV: pip install "cor-cinema[video]"') from e
    with av.open(caminho) as c:
        s = c.streams.video[0]
        proximo = 0.0
        for q in c.decode(s):
            t = float(q.time or 0)
            if t + 1e-6 < proximo:
                continue
            proximo = t + 1 / amostras_por_segundo
            alt = max(1, round(q.height * largura / q.width))
            yield t, q.to_ndarray(format='rgb24', width=largura, height=alt)


def duracao_do_video(caminho: str) -> float | None:
    import av
    with av.open(caminho) as c:
        if c.duration:
            return c.duration / 1_000_000
        s = c.streams.video[0]
        return float(s.duration * s.time_base) if s.duration else None


def analisar_video(caminho: str, amostras_por_segundo: float = 6.0, limiar: float = 0.35) -> dict:
    tempos, hs, cores = [], [], []
    for t, q in ler_quadros(caminho, amostras_por_segundo):
        tempos.append(t)
        hs.append(histograma(q))
        cores.append(q.reshape(-1, 3).mean(axis=0))
    if not tempos:
        raise ValueError('Nenhum quadro lido do vídeo.')
    duracao = duracao_do_video(caminho) or tempos[-1] + 1 / amostras_por_segundo
    inicios = [0] + detectar_cortes(hs, limiar)
    planos = []
    for i, ini in enumerate(inicios):
        fim = inicios[i + 1] if i + 1 < len(inicios) else len(tempos)
        cor = np.mean(cores[ini:fim], axis=0)
        planos.append({'inicio': round(tempos[ini], 3), 'fim': round(tempos[fim] if fim < len(tempos) else duracao, 3),
                       'nome': f'Plano {i + 1}', 'metadados': {'cor': '#%02x%02x%02x' % tuple(int(x) for x in cor)}})
    return {'duracao': duracao, 'planos': planos, 'ritmo': ritmo([p['fim'] - p['inicio'] for p in planos])}


def ritmo(duracoes) -> dict:
    d = np.array([x for x in duracoes if x > 0], dtype=np.float64)
    if not d.size:
        return {'planos': 0, 'duracao_media': 0.0, 'mediana': 0.0, 'mais_longo': 0.0}
    return {'planos': int(d.size), 'duracao_media': float(d.mean()), 'mediana': float(np.median(d)), 'mais_longo': float(d.max())}


def paleta(rgb8: np.ndarray, k: int = 5, amostras: int = 6000, semente: int = 0) -> list[tuple[str, float]]:
    """Cores dominantes por k-means em RGB. Devolve ``[(hex, peso)]`` do maior para o menor."""
    px = rgb8.reshape(-1, 3).astype(np.float64)
    rng = np.random.default_rng(semente)
    if len(px) > amostras:
        px = px[rng.choice(len(px), amostras, replace=False)]
    centros = px[rng.choice(len(px), min(k, len(px)), replace=False)]
    for _ in range(20):
        rot = np.argmin(((px[:, None] - centros[None]) ** 2).sum(-1), axis=1)
        novos = np.array([px[rot == i].mean(0) if np.any(rot == i) else centros[i] for i in range(len(centros))])
        if np.allclose(novos, centros):
            break
        centros = novos
    pesos = np.bincount(rot, minlength=len(centros)) / len(px)
    ordem = np.argsort(-pesos)
    return [('#%02x%02x%02x' % tuple(int(round(x)) for x in centros[i]), float(pesos[i])) for i in ordem]
