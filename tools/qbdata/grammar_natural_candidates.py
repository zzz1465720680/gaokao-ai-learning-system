"""Two AI-reviewed candidates; not human-reviewed and never owner-waived.

Append this module after all historical sources so existing kid#positions keep
their locked IDs. The reviewed source text is stored in the versioned document.
"""
from pathlib import Path
from copy import deepcopy
import json
_D=json.loads((Path(__file__).resolve().parents[1]/'content/natural_tense_candidates.json').read_text())
QUESTIONS={row['knowledge_id']:[deepcopy(row['source'])] for row in _D['rows']}
