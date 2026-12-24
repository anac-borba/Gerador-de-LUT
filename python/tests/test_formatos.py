import numpy as np
import pytest
from cor_cinema import para_otio, para_edl, para_cc, para_ccc, Cdl, aplicar_cdl, timecode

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
