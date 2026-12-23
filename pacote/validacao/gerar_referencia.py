import json, itertools, sys
import PyOpenColorIO as OCIO

CASOS = {
    'arri-logc3-awg3': ['ARRI_ALEXA-LOGC-EI800-AWG_to_ACES2065-1'],
    'arri-logc4-awg4': ['ARRI_LOGC4_to_ACES2065-1'],
    'sony-slog3-sgamut3': ['SONY_SLOG3-SGAMUT3_to_ACES2065-1'],
    'sony-slog3-sgamut3cine': ['SONY_SLOG3-SGAMUT3.CINE_to_ACES2065-1'],
    'panasonic-vlog-vgamut': ['PANASONIC_VLOG-VGAMUT_to_ACES2065-1'],
    'red-log3g10-rwg': ['RED_LOG3G10-RWG_to_ACES2065-1'],
    'acescct': ['ACEScct_to_ACES2065-1'],
    'acescc': ['ACEScc_to_ACES2065-1'],
    'acescg': ['ACEScg_to_ACES2065-1'],
}
TELAS = {
    'rec709-g24': 'DISPLAY - CIE-XYZ-D65_to_REC.1886-REC.709',
    'srgb': 'DISPLAY - CIE-XYZ-D65_to_sRGB',
    'display-p3': 'DISPLAY - CIE-XYZ-D65_to_DisplayP3',
    'rec2020-g24': 'DISPLAY - CIE-XYZ-D65_to_REC.1886-REC.2020',
}

cfg = OCIO.Config.CreateRaw()
def processar(transformes, pontos):
    g = OCIO.GroupTransform()
    for t in transformes:
        g.appendTransform(OCIO.BuiltinTransform(t))
    cpu = cfg.getProcessor(g).getDefaultCPUProcessor()
    return [list(cpu.applyRGB(list(p))) for p in pontos]

niveis = [0.0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1.0]
codigos = [list(p) for p in itertools.product(niveis, repeat=3)]
lineares = [list(p) for p in itertools.product([0.0, 0.01, 0.05, 0.18, 0.4, 0.7, 1.0], repeat=3)]

saida = {'versao_ocio': OCIO.__version__, 'camera_para_aces': {}, 'aces_para_tela': {}}
for espaco, t in CASOS.items():
    entradas = lineares if espaco == 'acescg' else codigos
    saida['camera_para_aces'][espaco] = {'entrada': entradas, 'saida': processar(t, entradas)}
for espaco, t in TELAS.items():
    saida['aces_para_tela'][espaco] = {'entrada': lineares, 'saida': processar(['UTILITY - ACES-AP0_to_CIE-XYZ-D65_BFD', t], lineares)}

json.dump(saida, open(sys.argv[1], 'w'))
print('OCIO', OCIO.__version__, 'ok')
