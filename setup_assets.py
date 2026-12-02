"""Cache untouched upstream Atelier assets and pinned Three.js locally."""
from pathlib import Path
from urllib.request import urlopen, Request
import argparse, shutil
root=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--prism', type=Path, help='Path to an existing prism_template checkout')
args=parser.parse_args()
base='https://raw.githubusercontent.com/DEViANCEVxXXxM/prism_template/main/assets/'
files={'atelier-ui.css':base+'atelier-ui.css','atelier-ui.js':base+'atelier-ui.js','three.module.js':'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'}
for name,url in files.items():
 target=root/'assets'/name
 if args.prism and name.startswith('atelier-'):
  shutil.copyfile(args.prism/'assets'/name,target)
 else:
  with urlopen(Request(url,headers={'User-Agent':'Fibonacci-Atelier-Setup'}),timeout=30) as response:
   data=response.read()
  if len(data)<100 or data.lstrip().startswith(b'<!DOCTYPE'):
   raise RuntimeError(f'Unexpected response for {name}')
  target.write_bytes(data)
 print(f'{name}: {target.stat().st_size:,} bytes')
