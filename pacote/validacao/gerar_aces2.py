import json, os, sys
import PyOpenColorIO as OCIO

cfg = OCIO.Config.CreateFromBuiltinConfig('studio-config-latest')
pontos = [[0, 0, 0], [0.005, 0.005, 0.005], [0.18, 0.18, 0.18], [1, 1, 1], [8, 8, 8], [40, 40, 40],
          [0.3, 0.05, 0.02], [0.02, 0.25, 0.04], [0.03, 0.04, 0.4], [1.2, 0.9, 0.1], [0.1, 0.8, 1.5],
          [2, 0.01, 0.6], [0.6, 0.6, 0.02], [0.5, 0.3, 0.2], [5, 1, 0.3], [0.001, 0.02, 0.001]]
casos = []
for display in cfg.getDisplays():
    for view in cfg.getViews(display):
        if not view.startswith('ACES 2.0'):
            continue
        t = OCIO.DisplayViewTransform(src='ACES2065-1', display=display, view=view)
        cpu = cfg.getProcessor(t).getDefaultCPUProcessor()
        saida = [list(cpu.applyRGB(p)) for p in pontos]
        vt = cfg.getDisplayViewColorSpaceName(display, view)
        casos.append({'tela': display, 'vista': view, 'espaco': vt or display, 'saida': saida})
destino = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'referencia-aces2.json')
json.dump({'versao_ocio': OCIO.__version__, 'pontos': pontos, 'casos': casos}, open(destino, 'w'))
print(len(casos), 'casos')
