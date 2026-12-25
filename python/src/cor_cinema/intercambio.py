"""Linha do tempo do OpenTimelineIO e EDL CMX 3600, no mesmo formato da versão em TypeScript."""
from __future__ import annotations

import json


def timecode(segundos: float, fps: float) -> str:
    """Em taxas quebradas (23,976, 29,97), conta quadros inteiros sem pular (non-drop), como nas ilhas de edição."""
    total, base = round(segundos * fps), max(1, round(fps))
    f, s = total % base, total // base
    return f'{s // 3600:02d}:{s // 60 % 60:02d}:{s % 60:02d}:{f:02d}'


def _tempo(s, fps):
    return {'OTIO_SCHEMA': 'RationalTime.1', 'rate': fps, 'value': round(s * fps)}


def _faixa(ini, dur, fps):
    return {'OTIO_SCHEMA': 'TimeRange.1', 'start_time': _tempo(ini, fps), 'duration': _tempo(dur, fps)}


def para_otio(trechos: list[dict], nome: str = 'Lumière', fps: int = 24, midia: str | None = None) -> str:
    """``trechos`` é uma lista de dicionários com ``inicio``, ``fim`` e, opcionalmente, ``nome``, ``notas`` e ``metadados``."""
    ref = ({'OTIO_SCHEMA': 'ExternalReference.1', 'name': '', 'metadata': {}, 'target_url': midia, 'available_range': None, 'available_image_bounds': None}
           if midia else {'OTIO_SCHEMA': 'MissingReference.1', 'name': '', 'metadata': {}, 'available_range': None, 'available_image_bounds': None})
    clips = [{
        'OTIO_SCHEMA': 'Clip.2', 'name': t.get('nome', f'Plano {i + 1}'), 'metadata': {'lumiere': t['metadados']} if t.get('metadados') else {},
        'source_range': _faixa(t['inicio'], t['fim'] - t['inicio'], fps), 'effects': [],
        'markers': [{'OTIO_SCHEMA': 'Marker.2', 'name': t['notas'], 'metadata': {}, 'color': 'YELLOW', 'comment': '', 'marked_range': _faixa(t['inicio'], 0, fps)}] if t.get('notas') else [],
        'enabled': True, 'media_references': {'DEFAULT_MEDIA': ref}, 'active_media_reference_key': 'DEFAULT_MEDIA',
    } for i, t in enumerate(trechos)]
    trilha = {'OTIO_SCHEMA': 'Track.1', 'metadata': {}, 'name': 'V1', 'source_range': None, 'effects': [], 'markers': [], 'enabled': True, 'kind': 'Video', 'children': clips}
    return json.dumps({'OTIO_SCHEMA': 'Timeline.1', 'metadata': {'lumiere': {'gerado_por': 'cor-cinema'}}, 'name': nome, 'global_start_time': None,
                       'tracks': {'OTIO_SCHEMA': 'Stack.1', 'metadata': {}, 'name': 'tracks', 'source_range': None, 'effects': [], 'markers': [], 'enabled': True, 'children': [trilha]}},
                      indent=2, ensure_ascii=False)


def para_edl(trechos: list[dict], nome: str = 'Lumiere', fps: int = 24, inicio_gravacao: float = 3600, fita: str = 'AX') -> str:
    ascii_ = lambda s: s.encode('ascii', 'ignore').decode()
    linhas, grav = [f'TITLE: {ascii_(nome)}', 'FCM: NON-DROP FRAME', ''], inicio_gravacao
    for i, t in enumerate(trechos):
        d = t['fim'] - t['inicio']
        linhas.append(f'{i + 1:03d}  {fita[:8]:<8} V     C        {timecode(t["inicio"], fps)} {timecode(t["fim"], fps)} {timecode(grav, fps)} {timecode(grav + d, fps)}')
        linhas += [f'* FROM CLIP NAME: {ascii_(t.get("nome", f"Plano {i + 1}"))}', '']
        grav += d
    return '\n'.join(linhas)
