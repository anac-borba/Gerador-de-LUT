import shutil, subprocess
from pathlib import Path
import numpy as np
import pytest
from cor_cinema import gerar_lut, criar_conversao, para_cube, ler_cube, aplicar_lut, Cdl, aplicar_cdl

PACOTE = Path(__file__).parents[2] / 'pacote'


def cube_do_typescript(de, para, altas):
    if not shutil.which('node') or not (PACOTE / 'node_modules').exists():
        pytest.skip('node ou dependências do pacote em TypeScript não instalados')
    codigo = (f"import {{ criarConversao, generateLut, toCube }} from './src/index.ts';"
              f"const f = criarConversao('{de}', '{para}', {{ altasLuzes: '{altas}' }});"
              f"process.stdout.write(toCube(generateLut((r, g, b) => f([r, g, b]).map((v) => Math.min(1, Math.max(0, v))), 17), 'x'));")
    r = subprocess.run(['node', '--import', 'tsx', '--input-type=module', '-e', codigo], cwd=PACOTE, capture_output=True, text=True, check=True)
    return r.stdout


@pytest.mark.parametrize('de,para,altas', [('arri-logc4-awg4', 'srgb', 'suave'), ('sony-slog3-sgamut3', 'rec709-g24', 'cortar'), ('acescct', 'display-p3', 'suave')])
def test_lut_igual_a_do_typescript(de, para, altas):
    ts = ler_cube(cube_do_typescript(de, para, altas))
    py = ler_cube(para_cube(gerar_lut(criar_conversao(de, para, altas_luzes=altas), 17), 'x'))
    assert np.max(np.abs(ts - py)) <= 1.5e-6


def test_cube_ida_e_volta_e_aplicacao():
    lut = gerar_lut(criar_conversao('arri-logc4-awg4', 'srgb', altas_luzes='suave'), 33)
    assert np.allclose(ler_cube(para_cube(lut)), lut, atol=1e-6)
    p = np.array([[0.3, 0.32, 0.35], [0.2, 0.2, 0.2], [0.38, 0.36, 0.34]])
    direto = np.clip(criar_conversao('arri-logc4-awg4', 'srgb', altas_luzes='suave')(p), 0, 1)
    assert np.max(np.abs(aplicar_lut(lut, p) - direto)) < 0.03


def test_cdl_neutro():
    p = np.random.default_rng(1).random((50, 3))
    assert np.allclose(aplicar_cdl(Cdl(), p), p)
