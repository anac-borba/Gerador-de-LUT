import json
import re
from pathlib import Path

import cor_cinema

RAIZ = Path(__file__).resolve().parents[2]


def test_mesma_versao_em_todos_os_lugares():
    projeto = re.search(r'^version = "(.+)"', (RAIZ / 'python' / 'pyproject.toml').read_text(encoding='utf-8'), re.M)[1]
    pacote = json.loads((RAIZ / 'pacote' / 'package.json').read_text(encoding='utf-8'))['version']
    indice = (RAIZ / 'pacote' / 'src' / 'index.ts').read_text(encoding='utf-8')
    assert cor_cinema.__version__ == projeto == pacote
    assert f"VERSAO = '{pacote}'" in indice
