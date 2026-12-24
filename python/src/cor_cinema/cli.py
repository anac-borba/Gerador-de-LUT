"""Linha de comando ``lumiere``."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np

from . import __version__
from .espacos import ESPACOS, espaco, criar_conversao
from .lut import gerar_lut, para_cube, para_3dl
from .exposicao import estatisticas
from .intercambio import para_otio, para_edl
from .video import analisar_video, paleta


def _ler_imagem(caminho: str) -> tuple[np.ndarray, bool]:
    if caminho.lower().endswith('.exr'):
        try:
            import OpenEXR
        except ImportError as e:
            raise SystemExit('Para ler EXR instale: pip install "cor-cinema[exr]"') from e
        with OpenEXR.File(caminho, separate_channels=True) as f:
            canais = f.channels()
            if not {'R', 'G', 'B'} <= canais.keys():
                raise SystemExit(f'O EXR precisa ter os canais R, G e B. Canais do arquivo: {", ".join(canais)}.')
            return np.stack([np.asarray(canais[c].pixels, dtype=np.float64) for c in 'RGB'], axis=-1), True
    try:
        from PIL import Image
    except ImportError as e:
        raise SystemExit('Para ler imagens instale: pip install "cor-cinema[imagem]"') from e
    return np.asarray(Image.open(caminho).convert('RGB'), dtype=np.float64) / 255.0, False


def _salvar_imagem(caminho: str, rgb: np.ndarray) -> None:
    from PIL import Image
    Image.fromarray(np.clip(np.round(rgb * 255), 0, 255).astype(np.uint8)).save(caminho)


def cmd_espacos(a):
    for e in ESPACOS.values():
        print(f'{e.id:<24} {e.tipo:<7} {e.nome}')


def cmd_lut(a):
    f = criar_conversao(a.de, a.para, altas_luzes=a.altas)
    lut = gerar_lut(f, a.tamanho)
    titulo = f'{espaco(a.de).nome} para {espaco(a.para).nome}'
    saida = Path(a.saida or f'{espaco(a.de).id}_para_{espaco(a.para).id}.cube')
    saida.write_text(para_3dl(lut) if saida.suffix == '.3dl' else para_cube(lut, titulo))
    print(f'{saida} ({a.tamanho}³, {titulo})')


def cmd_converter(a):
    rgb, _ = _ler_imagem(a.imagem)
    out = np.clip(criar_conversao(a.de, a.para, altas_luzes=a.altas)(rgb), 0, 1)
    saida = a.saida or str(Path(a.imagem).with_suffix('')) + f'_{espaco(a.para).id}.png'
    _salvar_imagem(saida, out)
    print(saida)


def cmd_exposicao(a):
    rgb, linear = _ler_imagem(a.imagem)
    if linear:
        rgb = np.clip(criar_conversao(a.espaco or 'linear-rec709', 'srgb', altas_luzes='suave')(rgb), 0, 1)
    e = estatisticas(rgb)
    if a.json:
        print(json.dumps(e, indent=2))
        return
    romanos = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
    print(f'Luma média {e["media"]:.3f} · contraste {e["contraste"] * 100:.0f}% · pretos cortados {e["cortado_baixo"] * 100:.1f}% · brancos estourados {e["cortado_alto"] * 100:.1f}%')
    for i, z in enumerate(e['zonas']):
        print(f'  zona {romanos[i]:>4} {"█" * round(z * 60):<60} {z * 100:5.1f}%')


def cmd_cortes(a):
    r = analisar_video(a.video, a.amostras, a.limiar)
    nome = Path(a.video).stem
    if a.saida:
        s = Path(a.saida)
        if s.suffix == '.otio':
            s.write_text(para_otio(r['planos'], nome, a.fps, Path(a.video).resolve().as_uri()))
        elif s.suffix == '.edl':
            s.write_text(para_edl(r['planos'], nome, a.fps))
        else:
            s.write_text(json.dumps(r, indent=2, ensure_ascii=False))
        print(f'{s} ({len(r["planos"])} planos)')
    rt = r['ritmo']
    print(f'{rt["planos"]} planos · duração média {rt["duracao_media"]:.2f} s · mediana {rt["mediana"]:.2f} s · mais longo {rt["mais_longo"]:.2f} s')
    if not a.saida:
        for p in r['planos']:
            print(f'  {p["nome"]:<10} {p["inicio"]:8.2f} – {p["fim"]:8.2f} s  {p["metadados"]["cor"]}')


def cmd_paleta(a):
    rgb, _ = _ler_imagem(a.imagem)
    for cor, peso in paleta(np.round(np.clip(rgb, 0, 1) * 255).astype(np.uint8), a.k):
        print(f'{cor}  {peso * 100:5.1f}%')


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog='lumiere', description='Ferramentas do Projeto Lumière na linha de comando.')
    p.add_argument('--versao', action='version', version=f'cor-cinema {__version__}')
    sub = p.add_subparsers(dest='comando', required=True)

    s = sub.add_parser('espacos', help='lista os espaços de cor')
    s.set_defaults(f=cmd_espacos)

    s = sub.add_parser('lut', help='gera uma LUT de conversão técnica (.cube ou .3dl)')
    s.add_argument('--de', required=True); s.add_argument('--para', required=True)
    s.add_argument('--tamanho', type=int, default=33); s.add_argument('--altas', choices=['cortar', 'suave'], default='suave')
    s.add_argument('-o', '--saida'); s.set_defaults(f=cmd_lut)

    s = sub.add_parser('converter', help='converte uma imagem entre espaços de cor')
    s.add_argument('imagem'); s.add_argument('--de', required=True); s.add_argument('--para', default='srgb')
    s.add_argument('--altas', choices=['cortar', 'suave'], default='suave'); s.add_argument('-o', '--saida'); s.set_defaults(f=cmd_converter)

    s = sub.add_parser('exposicao', help='zonas de Ansel Adams, contraste e cortes de uma imagem')
    s.add_argument('imagem'); s.add_argument('--espaco', help='espaço de um EXR linear (padrão linear-rec709)')
    s.add_argument('--json', action='store_true'); s.set_defaults(f=cmd_exposicao)

    s = sub.add_parser('cortes', help='encontra os cortes de um vídeo e exporta .otio, .edl ou .json')
    s.add_argument('video'); s.add_argument('-o', '--saida'); s.add_argument('--fps', type=int, default=24)
    s.add_argument('--amostras', type=float, default=6.0, help='quadros lidos por segundo')
    s.add_argument('--limiar', type=float, default=0.35); s.set_defaults(f=cmd_cortes)

    s = sub.add_parser('paleta', help='cores dominantes de uma imagem')
    s.add_argument('imagem'); s.add_argument('-k', type=int, default=5); s.set_defaults(f=cmd_paleta)

    a = p.parse_args(argv)
    try:
        a.f(a)
    except ValueError as e:
        print(f'erro: {e}', file=sys.stderr)
        return 2
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
