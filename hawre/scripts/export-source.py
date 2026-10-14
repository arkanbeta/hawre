#!/usr/bin/env python3
"""Export tracked source for a separate GitHub repository, without live Site identity."""
import json
from pathlib import Path
import subprocess
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
if len(sys.argv) != 2:
    raise SystemExit('Usage: python scripts/export-source.py /absolute/path/Hawre-Source.zip')
output = Path(sys.argv[1]).expanduser()
if not output.is_absolute() or output.suffix.lower() != '.zip':
    raise SystemExit('Choose an absolute output path ending in .zip')
if subprocess.check_output(['git', 'status', '--porcelain'], cwd=root):
    raise SystemExit('Export a committed source state; save and synchronize changes first')
names = subprocess.check_output(['git', 'ls-files', '-z'], cwd=root).decode().split('\0')
sha = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root).decode().strip()
blocked = {'.git', 'node_modules', 'dist', '.wrangler', '.sites-runtime', '.agents', '.codex', 'private-data', 'backups', 'outputs'}
output.parent.mkdir(parents=True, exist_ok=True)
count = 0
with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED) as archive:
    for name in names:
        if not name:
            continue
        relative = Path(name)
        if blocked.intersection(relative.parts) or relative.name.startswith('.env') or relative.suffix in {'.sqlite', '.db', '.log', '.pem', '.zip'}:
            continue
        source = root / relative
        if source.is_symlink() or not source.is_file():
            raise SystemExit(f'Unexpected source entry: {name}')
        if name == '.openai/hosting.json':
            config = json.loads(source.read_text())
            config.pop('project_id', None)
            archive.writestr('hawre/' + name, json.dumps(config, indent=2) + '\n')
        else:
            archive.write(source, 'hawre/' + name)
        count += 1
    archive.writestr('hawre/SOURCE-SNAPSHOT.json', json.dumps({
        'source_commit': sha,
        'source_files': count,
        'contains_live_database': False,
        'contains_git_history': False,
        'site_project_identity_removed': True,
        'start_here': 'OWNER-GUIDE.md',
    }, indent=2) + '\n')
print(json.dumps({'archive': str(output), 'source_files': count, 'commit': sha}))
