import json
from pathlib import Path
import numpy as np
import pytest
from cor_cinema import converter, criar_conversao, CURVAS, espaco

REF = json.loads((Path(__file__).parents[2] / 'pacote' / 'validacao' / 'referencia-ocio.json').read_text())


def erro_relativo(de, para, entrada, saida):
    o = converter(np.array(entrada), de, para)
    e = np.array(saida)
    return float(np.max(np.abs(o - e) / np.maximum(1e-3, np.abs(e))))


@pytest.mark.parametrize('nome', list(REF['camera_para_aces']))
def test_camera_para_aces_bate_com_opencolorio(nome):
    c = REF['camera_para_aces'][nome]
    assert erro_relativo(nome, 'aces2065-1', c['entrada'], c['saida']) < 2e-3


@pytest.mark.parametrize('nome', list(REF['aces_para_tela']))
def test_aces_para_tela_bate_com_opencolorio(nome):
    c = REF['aces_para_tela'][nome]
    assert erro_relativo('aces2065-1', nome, c['entrada'], c['saida']) < 1e-3


@pytest.mark.parametrize('curva', ['logc3', 'logc4', 'slog3', 'vlog', 'log3g10', 'acescct', 'acescc', 'srgb'])
def test_curvas_vao_e_voltam(curva):
    lin, cod = CURVAS[curva]
    x = np.linspace(0.001, 8 if curva != 'srgb' else 1, 200)
    assert np.allclose(lin(cod(x)), x, rtol=1e-6)


def test_apelidos_e_erro_claro():
    assert espaco('LogC4').id == 'arri-logc4-awg4'
    with pytest.raises(ValueError, match='desconhecido'):
        espaco('nada')


def test_altas_luzes_suaves_nao_estouram():
    f = criar_conversao('aces2065-1', 'srgb', altas_luzes='suave')
    assert f(np.array([4.0, 4.0, 4.0]))[0] < 1.0
    assert np.allclose(f(np.array([0.18, 0.18, 0.18])), converter(np.array([0.18] * 3), 'aces2065-1', 'srgb'))
