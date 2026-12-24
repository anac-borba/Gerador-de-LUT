from pathlib import Path
import json
import numpy as np
import pytest
from cor_cinema.cli import _ler_imagem, main
from cor_cinema import ler_cube

FIX = Path(__file__).parent / 'fixtures'


def test_lut(tmp_path, capsys):
    s = tmp_path / 'x.cube'
    assert main(['lut', '--de', 'logc4', '--para', 'rec709', '--tamanho', '17', '-o', str(s)]) == 0
    assert ler_cube(s.read_text()).shape == (17, 17, 17, 3)
    assert 'ARRI LogC4' in capsys.readouterr().out


def test_lut_3dl(tmp_path):
    s = tmp_path / 'x.3dl'
    main(['lut', '--de', 'slog3', '--para', 'srgb', '--tamanho', '17', '-o', str(s)])
    assert len(s.read_text().splitlines()) == 1 + 17 ** 3


def test_espaco_errado(capsys):
    assert main(['lut', '--de', 'nada', '--para', 'srgb']) == 2
    assert 'desconhecido' in capsys.readouterr().err


def test_cortes_otio_e_edl(tmp_path, capsys):
    pytest.importorskip('av')
    main(['cortes', str(FIX / 'tres-planos.webm')])
    out = capsys.readouterr().out
    assert out.startswith('3 planos · duração média 2.00 s')
    main(['cortes', str(FIX / 'tres-planos.webm'), '-o', str(tmp_path / 'c.otio')])
    t = json.loads((tmp_path / 'c.otio').read_text())
    assert len(t['tracks']['children'][0]['children']) == 3
    main(['cortes', str(FIX / 'tres-planos.webm'), '-o', str(tmp_path / 'c.edl')])
    assert (tmp_path / 'c.edl').read_text().count('FROM CLIP NAME') == 3


def test_converter_exposicao_e_paleta(tmp_path, capsys):
    Image = pytest.importorskip('PIL.Image')
    img = np.zeros((40, 80, 3), np.uint8); img[:, :40] = (200, 60, 30); img[:, 40:] = (20, 40, 120)
    Image.fromarray(img).save(tmp_path / 'a.png')
    main(['exposicao', str(tmp_path / 'a.png'), '--json'])
    e = json.loads(capsys.readouterr().out)
    assert abs(sum(e['zonas']) - 1) < 1e-9
    main(['paleta', str(tmp_path / 'a.png'), '-k', '2'])
    linhas = capsys.readouterr().out.splitlines()
    assert {l.split()[0] for l in linhas} == {'#c83c1e', '#142878'}
    main(['converter', str(tmp_path / 'a.png'), '--de', 'logc4', '-o', str(tmp_path / 'b.png')])
    assert (tmp_path / 'b.png').exists()


def test_exposicao_exr(capsys):
    pytest.importorskip('OpenEXR')
    exr = Path(__file__).parents[2] / 'pacote' / 'test' / 'fixtures' / 'zip-float.exr'
    main(['exposicao', str(exr)])
    assert 'zona    V' in capsys.readouterr().out


@pytest.mark.parametrize('nome,tipo', [('zip-half', 'half'), ('zip-float', 'float')])
def test_ler_exr_com_e_sem_alfa(nome, tipo):
    pytest.importorskip('OpenEXR')
    fixtures = Path(__file__).parents[2] / 'pacote' / 'test' / 'fixtures'
    ref = json.loads((fixtures / 'exr-esperado.json').read_text())
    rgb, linear = _ler_imagem(str(fixtures / f'{nome}.exr'))
    assert linear and rgb.shape == (ref['altura'], ref['largura'], 3)
    for i, c in enumerate('RGB'):
        np.testing.assert_array_equal(rgb[..., i].ravel()[::ref['passo']].astype(np.float32), np.float32(ref['esperado'][tipo][c]))


def test_exr_sem_rgb_explica_o_erro(tmp_path):
    OpenEXR = pytest.importorskip('OpenEXR')
    exr = tmp_path / 'y.exr'
    OpenEXR.File({'type': OpenEXR.scanlineimage}, {'Y': np.ones((4, 4), np.float32)}).write(str(exr))
    with pytest.raises(SystemExit, match='R, G e B'):
        main(['exposicao', str(exr)])
