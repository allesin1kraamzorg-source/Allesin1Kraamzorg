"""Fails if any local link/asset in the static site points to a missing file."""
import re, sys
from pathlib import Path
from urllib.parse import urlsplit, unquote
R = Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
missing = set()
def chk(src, u, base):
    u = u.strip()
    if not u or u.startswith(('http:', 'https:', '//', 'mailto:', 'tel:', '#', 'data:', 'javascript:', '{')): return
    path = unquote(urlsplit(u).path)
    if not path: return
    f = (R / path.lstrip('/')) if path.startswith('/') else (base / path)
    f = f.resolve()
    if f.is_dir(): f = f / 'index.html'
    if not f.exists(): missing.add(f'{src.relative_to(R)} -> {u}')
for p in R.rglob('*'):
    if '.git' in p.parts or p.suffix not in ('.html', '.css'): continue
    s = p.read_text(errors='ignore')
    urls = re.findall(r'url\(\s*[\'"]?([^\'")]+)', s)
    if p.suffix == '.html':
        s2 = re.sub(r'<script\b.*?</script>', '', s, flags=re.S)
        urls += re.findall(r'(?:src|href)=["\']([^"\']+)', s2)
        for ss in re.findall(r'srcset=["\']([^"\']+)', s2):
            urls += [x.strip().split(' ')[0] for x in ss.split(',')]
    for u in urls: chk(p, u, p.parent)
for m in sorted(missing): print('MISSING', m)
print(f'{len(missing)} missing')
sys.exit(1 if missing else 0)
