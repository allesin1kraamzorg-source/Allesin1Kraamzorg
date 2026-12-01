"""Static site checks for GitHub Pages (project site): fails CI on problems.
- every local href/src/srcset/url() resolves to a file
- #anchors exist on the target page
- no root-absolute paths ("/...") – they break under /<repo>/ on github.io
- no external scripts/styles/fonts (site must be self-contained)
"""
import re, sys
from pathlib import Path
from urllib.parse import urlsplit, unquote
R = Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
errs = []
ids = {}
def page_ids(f):
    if f not in ids:
        ids[f] = set(re.findall(r'\sid="([^"]+)"', f.read_text(errors='ignore')))
    return ids[f]
for p in sorted(R.rglob('*')):
    if '.git' in p.parts or p.suffix not in ('.html', '.css'): continue
    s = p.read_text(errors='ignore')
    rel = p.relative_to(R)
    urls = re.findall(r'url\(\s*[\'"]?([^\'")]+)', s)
    if p.suffix == '.html':
        urls += re.findall(r'(?:src|href)="([^"]+)"', s)
        for ss in re.findall(r'srcset="([^"]+)"', s):
            urls += [x.strip().split(' ')[0] for x in ss.split(',')]
        for tag in re.findall(r'<(?:script|link)\b[^>]*>', s):
            if re.search(r'(?:src|href)="(?:https?:)?//', tag):
                errs.append(f'{rel}: external resource {tag}')
    for u in urls:
        if u.startswith(('http:', 'https:', 'mailto:', 'tel:', 'data:', 'javascript:')): continue
        if u.startswith('/'):
            errs.append(f'{rel}: root-absolute path {u}'); continue
        parts = urlsplit(u)
        target = p if not parts.path else (p.parent / unquote(parts.path)).resolve()
        if target.is_dir(): target = target / 'index.html'
        if not target.exists():
            errs.append(f'{rel}: missing {u}'); continue
        if parts.fragment and target.suffix == '.html' and parts.fragment not in page_ids(target):
            errs.append(f'{rel}: missing anchor {u}')
for e in errs: print('ERROR', e)
print(f'{len(errs)} problem(s)')
sys.exit(1 if errs else 0)
