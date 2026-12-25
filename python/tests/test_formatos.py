import numpy as np
import pytest
from cor_cinema import para_otio, para_edl, para_cc, para_ccc, Cdl, aplicar_cdl, timecode, ler_cube, aplicar_lut, gerar_lut

TRECHOS = [{'inicio': 0, 'fim': 2.5, 'nome': 'Plano 1', 'notas': 'abertura'}, {'inicio': 2.5, 'fim': 6, 'nome': 'Plano 2'}]


def test_timecode():
    assert timecode(3661.5, 24) == '01:01:01:12'


def test_opentimelineio_le_o_otio(tmp_path):
    otio = pytest.importorskip('opentimelineio')
    (tmp_path / 'a.otio').write_text(para_otio(TRECHOS, 'Teste', 24, 'file:///x.mp4'))
    t = otio.adapters.read_from_file(str(tmp_path / 'a.otio'))
    assert [(c.name, c.source_range.duration.to_seconds()) for c in t.find_clips()] == [('Plano 1', 2.5), ('Plano 2', 3.5)]


def test_opentimelineio_le_a_edl(tmp_path):
    otio = pytest.importorskip('opentimelineio')
    pytest.importorskip('otio_cmx3600_adapter')
    (tmp_path / 'a.edl').write_text(para_edl(TRECHOS, 'Teste', 24))
    t = otio.adapters.read_from_file(str(tmp_path / 'a.edl'), rate=24)
    assert [c.source_range.start_time.to_seconds() for c in t.find_clips()] == [0, 2.5]


def test_opencolorio_aplica_cc_e_ccc_igual(tmp_path):
    OCIO = pytest.importorskip('PyOpenColorIO')
    a = Cdl((1.1, 1, 0.9), (0.01, 0, -0.02), (1, 1.05, 1.1), 0.8)
    b = Cdl((0.9, 1.05, 1.2), (-0.01, 0.02, 0), (1.2, 1, 0.9), 1.1)
    (tmp_path / 'a.cc').write_text(para_cc(a, 'a'))
    (tmp_path / 'b.ccc').write_text(para_ccc([('a', a), ('b', b)]))
    cfg = OCIO.Config.CreateRaw()
    p = [[0.1, 0.4, 0.7], [0.5, 0.5, 0.5], [0.9, 0.2, 0.3]]
    for arq, ccc, cdl in [('a.cc', '', a), ('b.ccc', 'b', b)]:
        ft = OCIO.FileTransform(); ft.setSrc(str(tmp_path / arq))
        if ccc: ft.setCCCId(ccc)
        cpu = cfg.getProcessor(ft).getDefaultCPUProcessor()
        esperado = np.array([cpu.applyRGB(x) for x in p])
        assert np.allclose(aplicar_cdl(cdl, np.array(p)), esperado, atol=1e-4)


@pytest.mark.parametrize('cabecalho', ['DOMAIN_MIN -0.1 0 0\nDOMAIN_MAX 1.5 2 1.2', 'LUT_3D_INPUT_RANGE -0.2 1.5'])
def test_opencolorio_aplica_cube_com_dominio_igual(tmp_path, cabecalho):
    OCIO = pytest.importorskip('PyOpenColorIO')
    lut = gerar_lut(lambda p: np.stack([p[..., 0] ** 2, (p[..., 0] + p[..., 1]) / 2, p[..., 2] ** 0.5], axis=-1), 5)
    cores = '\n'.join(' '.join(f'{v:.6f}' for v in c) for c in lut.reshape(-1, 3))
    texto = f'LUT_3D_SIZE 5\n{cabecalho}\n{cores}\n'
    (tmp_path / 'a.cube').write_text(texto)
    cpu = OCIO.Config.CreateRaw().getProcessor(OCIO.FileTransform(str(tmp_path / 'a.cube'), interpolation=OCIO.INTERP_LINEAR)).getDefaultCPUProcessor()
    p = np.random.default_rng(1).uniform(-0.5, 2.5, (200, 3))
    lida, dominio = ler_cube(texto, com_dominio=True)
    assert np.allclose(aplicar_lut(lida, p, dominio), [cpu.applyRGB(list(x)) for x in p], atol=1e-5)
    with pytest.raises(ValueError, match='com_dominio'):
        ler_cube(texto)


def test_timecode_em_taxas_quebradas():
    assert timecode(10, 23.976) == '00:00:10:00'
    assert timecode(3600, 29.97) == '00:59:56:12'
    assert '00:00:02:12' in para_edl([{'inicio': 0, 'fim': 2.5}], fps=23.976)


def test_cube_com_linhas_erradas_e_recusado():
    for linha in ('0 0', '0 0 1e999', '0 0 nan'):
        with pytest.raises(ValueError):
            ler_cube('LUT_3D_SIZE 2\n' + f'{linha}\n' * 8)


def test_id_do_cdl_com_caracteres_especiais():
    from xml.etree import ElementTree
    assert ElementTree.fromstring(para_cc(Cdl(), 'cena "1" & <2>')).get('id') == 'cena "1" & <2>'
