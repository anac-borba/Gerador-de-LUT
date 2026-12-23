import json, itertools, sys
import PyOpenColorIO as OCIO

cfg = OCIO.Config.CreateFromBuiltinConfig('studio-config-latest')
open(__import__('os').path.join(__import__('os').path.dirname(__file__), 'studio-config.ocio'), 'w').write(cfg.serialize())

niveis = [0.0, 0.05, 0.18, 0.5, 1.0]
pontos = [list(p) for p in itertools.product(niveis, repeat=3)]
casos = []
nomes = [c.getName() for c in cfg.getColorSpaces()]
for nome in nomes:
    for de, para in [(nome, 'ACES2065-1'), ('ACES2065-1', nome)]:
        try:
            cpu = cfg.getProcessor(de, para).getDefaultCPUProcessor()
        except Exception as e:
            casos.append({'de': de, 'para': para, 'erro': str(e)[:120]})
            continue
        casos.append({'de': de, 'para': para, 'saida': [list(cpu.applyRGB(list(p))) for p in pontos]})
json.dump({'versao_ocio': OCIO.__version__, 'config': cfg.getName(), 'pontos': pontos, 'casos': casos}, open(sys.argv[1] if len(sys.argv) > 1 else 'referencia-config.json', 'w'))
print(cfg.getName(), len(nomes), 'espaços', len(casos), 'casos')
