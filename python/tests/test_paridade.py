import json, shutil, subprocess
from pathlib import Path
import numpy as np
import pytest
from cor_cinema import gerar_lut, criar_conversao, CURVAS, para_cube, ler_cube, aplicar_lut, Cdl, aplicar_cdl

PACOTE = Path(__file__).parents[2] / 'pacote'


def rodar_typescript(codigo):
    if not shutil.which('node') or not (PACOTE / 'node_modules').exists():
        pytest.skip('node ou dependências do pacote em TypeScript não instalados')
    r = subprocess.run(['node', '--import', 'tsx', '--input-type=module', '-e', codigo], cwd=PACOTE, capture_output=True, text=True, check=True)
    return r.stdout


def cube_do_typescript(de, para, altas):
    codigo = (f"import {{ criarConversao, generateLut, toCube }} from './src/index.ts';"
              f"const f = criarConversao('{de}', '{para}', {{ altasLuzes: '{altas}' }});"
              f"process.stdout.write(toCube(generateLut((r, g, b) => f([r, g, b]).map((v) => Math.min(1, Math.max(0, v))), 17), 'x'));")
    return rodar_typescript(codigo)


@pytest.mark.parametrize('de,para,altas', [('arri-logc4-awg4', 'srgb', 'suave'), ('sony-slog3-sgamut3', 'rec709-g24', 'cortar'), ('acescct', 'display-p3', 'suave'),
                                           ('canon-clog3-cgamut', 'rec709-g24', 'suave'), ('canon-clog2-cgamut', 'rec709-g24', 'suave'), ('arri-logc3-ei1600-awg3', 'srgb', 'suave'), ('apple-log-rec2020', 'srgb', 'suave'), ('apple-log2-applewg', 'rec709-g24', 'cortar'), ('acescg', 'canon-clog3-cgamut', 'cortar')])
def test_lut_igual_a_do_typescript(de, para, altas):
    ts = ler_cube(cube_do_typescript(de, para, altas))
    py = ler_cube(para_cube(gerar_lut(criar_conversao(de, para, altas_luzes=altas), 17), 'x'))
    assert np.max(np.abs(ts - py)) <= 1.5e-6


@pytest.mark.parametrize('curva', ['clog2', 'clog3', 'applelog', 'logc3', 'logc3-ei160', 'logc3-ei1600'])
def test_curva_igual_a_do_typescript(curva):
    x = np.linspace(-0.2, 1.2, 281)
    ts = json.loads(rodar_typescript(f"import {{ CURVAS }} from './src/index.ts'; const c = CURVAS['{curva}'], x = {json.dumps(x.tolist())};"
                                     "process.stdout.write(JSON.stringify([x.map(c.paraLinear), x.map(c.deLinear)]));"))
    for f, esperado in zip(CURVAS[curva], ts):
        assert np.allclose(f(x), esperado, rtol=1e-12, atol=1e-12)


def test_cube_ida_e_volta_e_aplicacao():
    lut = gerar_lut(criar_conversao('arri-logc4-awg4', 'srgb', altas_luzes='suave'), 33)
    assert np.allclose(ler_cube(para_cube(lut)), lut, atol=1e-6)
    p = np.array([[0.3, 0.32, 0.35], [0.2, 0.2, 0.2], [0.38, 0.36, 0.34]])
    direto = np.clip(criar_conversao('arri-logc4-awg4', 'srgb', altas_luzes='suave')(p), 0, 1)
    assert np.max(np.abs(aplicar_lut(lut, p) - direto)) < 0.03


def test_cdl_neutro():
    p = np.random.default_rng(1).random((50, 3))
    assert np.allclose(aplicar_cdl(Cdl(), p), p)
