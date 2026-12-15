"""Export archived source into an isolated test fixture; working source stays unchanged."""
from pathlib import Path
import json, zipfile
audit=Path(__file__).resolve().parents[2]/'docs/_audit/remediation'
with zipfile.ZipFile(audit/'source-before.zip') as archive:
    sources={n:archive.read(n).decode('utf-8-sig') for n in archive.namelist() if n.startswith('js/') and n.endswith('.js')}
(audit/'baseline-sources.json').write_text(json.dumps(sources,ensure_ascii=True),encoding='utf-8')
print('Archived JavaScript exported to isolated fixture.')
