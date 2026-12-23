import sys, json, os
import opentimelineio as otio
import PyOpenColorIO as OCIO

pasta = sys.argv[1]
res = {}
t = otio.adapters.read_from_file(os.path.join(pasta, 'cortes.otio'))
clips = list(t.find_clips())
res['otio'] = {'nome': t.name, 'clips': [[c.name, c.source_range.start_time.to_seconds(), c.source_range.duration.to_seconds()] for c in clips], 'marcadores': sum(len(c.markers) for c in clips)}
e = otio.adapters.read_from_file(os.path.join(pasta, 'cortes.edl'), rate=24)
res['edl'] = [[c.name, c.source_range.start_time.to_seconds(), c.source_range.duration.to_seconds()] for c in e.find_clips()]
cfg = OCIO.Config.CreateRaw()
cfg.setSearchPath(pasta)
saidas = {}
for nome, ccc in [('grade.cc', ''), ('grades.ccc', 'plano2')]:
    ft = OCIO.FileTransform()
    ft.setSrc(os.path.join(pasta, nome))
    if ccc: ft.setCCCId(ccc)
    cpu = cfg.getProcessor(ft).getDefaultCPUProcessor()
    saidas[nome] = [list(cpu.applyRGB(p)) for p in [[0.1, 0.4, 0.7], [0.5, 0.5, 0.5], [0.9, 0.2, 0.3]]]
res['cdl'] = saidas
print(json.dumps(res))
