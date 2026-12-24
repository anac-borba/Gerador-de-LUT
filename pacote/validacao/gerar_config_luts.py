"""Gera uma configuração .ocio com LUTs .cube em várias pastas e a referência calculada pelo OpenColorIO."""
import itertools, json, os, sys
import PyOpenColorIO as OCIO

AQUI = os.path.dirname(os.path.abspath(__file__))
PASTA = os.path.join(AQUI, 'config-luts')
SAIDA = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, 'referencia-luts.json')


def escrever(caminho, cabecalho, cores):
    destino = os.path.join(PASTA, caminho)
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    with open(destino, 'w', newline='\n') as f:
        f.write('\n'.join(cabecalho + [' '.join(f'{v:.6f}' for v in c) for c in cores]) + '\n')


def grade(n, cor):
    eixo = [i / (n - 1) for i in range(n)]
    return [cor(r, g, b) for b in eixo for g in eixo for r in eixo]


curva = [(x ** 2.2, x ** 1.8, 1.2 * x ** 2 - 0.1) for x in (i / 16 for i in range(17))]
escrever('luts/curva.cube', ['TITLE "Curva"', 'LUT_1D_SIZE 17', 'DOMAIN_MIN -0.1 0.0 -0.2', 'DOMAIN_MAX 1.5 1.0 1.2'], curva)
# Vermelho decrescente, verde com pontas planas, azul que volta atrás no meio.
escrever('luts/dificil.cube', ['LUT_1D_SIZE 9'], list(zip(
    [1, 0.9, 0.75, 0.6, 0.5, 0.35, 0.2, 0.1, 0],
    [0.1, 0.1, 0.1, 0.3, 0.5, 0.7, 0.9, 0.9, 0.9],
    [0, 0.2, 0.4, 0.3, 0.35, 0.6, 0.7, 0.9, 1])))
escrever('luts/visual.cube', ['TITLE "Visual"', 'LUT_3D_SIZE 7', 'DOMAIN_MIN 0.0 -0.1 0.0', 'DOMAIN_MAX 1.0 1.1 2.0'],
         grade(7, lambda r, g, b: (r ** 1.4 * 0.9 + 0.1 * g, g ** 0.8 - 0.05 * b, b * (0.7 + 0.3 * r))))
escrever('extras/resolve.cube', ['LUT_1D_SIZE 9', 'LUT_1D_INPUT_RANGE -0.1 1.2', 'LUT_3D_SIZE 5', 'LUT_3D_INPUT_RANGE 0.0 1.5'],
         [((i / 8) ** 0.5, i / 8, 1.3 * (i / 8) ** 0.7) for i in range(9)] + grade(5, lambda r, g, b: (1 - b * r, (r + g) / 2, b * b)))
escrever('extras/planos/cena01.cube', ['LUT_3D_SIZE 3'], grade(3, lambda r, g, b: (b, r, g)))

cfg = OCIO.Config()
cfg.setVersion(2, 0)
cfg.setName('config-com-luts')
cfg.addSearchPath('luts')
cfg.addSearchPath('${EXTRAS}')
cfg.addEnvironmentVar('EXTRAS', './extras')
cfg.addEnvironmentVar('PLANO', 'cena01')
cfg.addColorSpace(OCIO.ColorSpace(name='referencia'))
cfg.setRole('scene_linear', 'referencia')

L, T, B = OCIO.INTERP_LINEAR, OCIO.INTERP_TETRAHEDRAL, OCIO.INTERP_BEST
INV = OCIO.TRANSFORM_DIR_INVERSE
arquivo = lambda src, interp=OCIO.INTERP_DEFAULT, direcao=OCIO.TRANSFORM_DIR_FORWARD: OCIO.FileTransform(src, interpolation=interp, direction=direcao)
espacos = {
    'curva 1D': arquivo('curva.cube', L),
    'curva dificil': arquivo('dificil.cube'),
    'curva invertida': arquivo('dificil.cube', L, INV),
    'visual linear': arquivo('visual.cube', L),
    'visual tetraedrica': arquivo('visual.cube', T),
    'visual best': arquivo('visual.cube', B),
    'resolve com shaper': arquivo('resolve.cube', T),
    'variavel de contexto': arquivo('planos/$PLANO.cube'),
    'fora do search_path': arquivo('../extras/planos/%PLANO%.cube', T),
    'grupo': OCIO.GroupTransform([
        arquivo('curva.cube', L, INV),
        OCIO.MatrixTransform([0.8, 0.1, 0.1, 0, 0, 1, 0, 0, 0.2, 0, 0.8, 0, 0, 0, 0, 1]),
        arquivo('visual.cube', T)]),
}
for nome, t in espacos.items():
    cs = OCIO.ColorSpace(name=nome)
    cs.setTransform(t, OCIO.COLORSPACE_DIR_TO_REFERENCE)
    cfg.addColorSpace(cs)
with open(os.path.join(PASTA, 'config.ocio'), 'w', newline='\n') as f:
    f.write(cfg.serialize())

cfg = OCIO.Config.CreateFromFile(os.path.join(PASTA, 'config.ocio'))
pontos = [list(p) for p in itertools.product([-0.2, 0.0, 0.13, 0.5, 0.77, 1.0, 1.6], repeat=3)]
casos = []
com_volta = ['curva 1D', 'curva dificil', 'curva invertida']
for de, para in [(n, 'referencia') for n in espacos] + [('referencia', n) for n in com_volta]:
    cpu = cfg.getProcessor(de, para).getOptimizedCPUProcessor(OCIO.OPTIMIZATION_LOSSLESS)
    casos.append({'de': de, 'para': para, 'saida': [[round(v, 7) for v in cpu.applyRGB(p)] for p in pontos]})
with open(SAIDA, 'w', newline='\n') as f:
    json.dump({'versao_ocio': OCIO.__version__, 'pontos': pontos, 'casos': casos}, f)
print(len(espacos), 'espaços', len(casos), 'casos')
