"""Preview restoration of the source backup; --apply writes only archived project files.
Browser learning data is deliberately untouched. Export it from Settings before rollback.
"""
from pathlib import Path
import argparse,zipfile
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--apply',action='store_true')
args=parser.parse_args()
archive=ROOT/'docs/_audit/remediation/source-before.zip'
with zipfile.ZipFile(archive) as z:
    for info in z.infolist():
        target=(ROOT/info.filename).resolve()
        if not target.is_relative_to(ROOT) or info.is_dir():
            raise ValueError('Unexpected archive path: '+info.filename)
        if args.apply:
            target.parent.mkdir(parents=True,exist_ok=True)
            target.write_bytes(z.read(info))
        print(('RESTORE ' if args.apply else 'PREVIEW ')+info.filename)
print('Browser data and API configuration were not accessed.')
