"""Validate v1 without building in either source directory."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib, shutil, subprocess, sys

root = Path(__file__).resolve().parents[1]
ref = root / 'reference' / 'v1'
manifest = ref / 'SHA256SUMS'
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

if digest(manifest) != '6224abcef2c885494d4b4f2dbac75716f772768b40a088a8a9da3e4a1dd2c8aa':
    sys.exit('Reference manifest changed')
with TemporaryDirectory() as work:
    for row in manifest.read_text().splitlines():
        expected, name = row.split()
        for folder in (ref, root):
            if digest(folder / name) != expected:
                sys.exit(f'Unexpected change in {folder / name}')
        shutil.copyfile(ref / name, Path(work) / name)
    for command in ([sys.executable,'build.py'], [sys.executable,'qa.py'], ['node','test.cjs']):
        subprocess.run(command, cwd=work, check=True)
    for name in ('index.html','check.html'):
        if digest(Path(work) / name) != digest(ref / name):
            sys.exit(f'Different build output: {name}')
print('PASS: 11 original and reference hashes, both generated pages')
