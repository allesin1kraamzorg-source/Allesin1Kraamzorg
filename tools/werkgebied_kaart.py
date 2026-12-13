"""Genereert assets/img/werkgebied.svg (schematische kaart). Draai: python3 tools/werkgebied_kaart.py
Pas PLAATSEN / GEBIED aan en draai opnieuw."""
import math, pathlib
K, LON0, LAT0, C = 1400, 4.30, 51.97, math.cos(math.radians(51.75))
def xy(lat, lon): return ((lon - LON0) * C * K, (LAT0 - lat) * K)

# naam, lat, lon, label-positie (r/l/t/b)
PLAATSEN = [
  ('Dordrecht', 51.813, 4.690, 'r'), ('Zwijndrecht', 51.815, 4.640, 'bl'), ('Papendrecht', 51.832, 4.700, 'tr'),
  ('Sliedrecht', 51.822, 4.775, 'r'), ('Alblasserdam', 51.865, 4.660, 'r'), ('Hendrik-Ido-Ambacht', 51.845, 4.640, 'bl'),
  ('Ridderkerk', 51.872, 4.603, 'tl'), ('Barendrecht', 51.856, 4.535, 'l'), ('Gorinchem', 51.836, 4.974, 'tl'),
  ('Hoeksche Waard', 51.775, 4.460, 'b'), ('Moerdijk', 51.701, 4.626, 'r'), ('Zevenbergen', 51.645, 4.606, 'l'),
  ('Drimmelen', 51.707, 4.805, 'r'), ('Etten-Leur', 51.570, 4.637, 'l'), ('Breda', 51.589, 4.776, 'r'),
]
BUITEN = [('Rotterdam', 51.922, 4.479)]
GEBIED = [(51.886, 4.600), (51.884, 4.680), (51.868, 4.800), (51.862, 4.960), (51.835, 5.020), (51.790, 4.990),
          (51.720, 4.900), (51.620, 4.880), (51.555, 4.820), (51.540, 4.700), (51.548, 4.585), (51.640, 4.535),
          (51.720, 4.400), (51.790, 4.360), (51.840, 4.400), (51.868, 4.495)]
WATER = [  # schematisch
  [(51.900, 4.30), (51.905, 4.45), (51.910, 4.52), (51.893, 4.58), (51.885, 4.62)],
  [(51.885, 4.62), (51.860, 4.665), (51.818, 4.680)],
  [(51.885, 4.62), (51.905, 4.70), (51.930, 4.80), (51.950, 4.90)],
  [(51.815, 4.660), (51.832, 4.570), (51.820, 4.500), (51.842, 4.400), (51.850, 4.30)],
  [(51.815, 4.690), (51.822, 4.780), (51.832, 4.880), (51.832, 4.980), (51.822, 5.05)],
  [(51.805, 4.655), (51.760, 4.640), (51.712, 4.630)],
  [(51.735, 4.30), (51.705, 4.45), (51.700, 4.62), (51.708, 4.72), (51.718, 4.82), (51.722, 4.95)],
]
def smooth(pts, closed):
    p = [xy(*a) for a in pts]; n = len(p)
    get = (lambda i: p[i % n]) if closed else (lambda i: p[max(0, min(n - 1, i))])
    d = 'M%.1f %.1f' % p[0]
    for i in range(n if closed else n - 1):
        p0, p1, p2, p3 = get(i - 1), get(i), get(i + 1), get(i + 2)
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += ' C%.1f %.1f %.1f %.1f %.1f %.1f' % (*c1, *c2, *p2)
    return d + (' Z' if closed else '')
W, H = xy(51.52, 5.05)
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" role="img" aria-labelledby="t">',
     '<title id="t">Schematische kaart van het werkgebied rond Dordrecht, richting Breda en Gorinchem</title>',
     '<style>text{font:600 15px DM Sans,system-ui,sans-serif;fill:#2f2a36}.o text{fill:#9a8f99;font-weight:500}</style>',
     f'<rect width="{W:.0f}" height="{H:.0f}" rx="24" fill="#f6efe6"/>',
     f'<ellipse cx="{xy(51.755,4.80)[0]:.0f}" cy="{xy(51.755,4.80)[1]:.0f}" rx="58" ry="34" fill="#dfe8dc"/>',
     f'<text x="{xy(51.762,4.80)[0]:.0f}" y="{xy(51.762,4.80)[1]:.0f}" text-anchor="middle" style="font:italic 500 13px Georgia,serif;fill:#6f8a72">Biesbosch</text>']
for w in WATER: o.append(f'<path d="{smooth(w, False)}" fill="none" stroke="#cfe0e6" stroke-width="9" stroke-linecap="round"/>')
o.append(f'<path d="{smooth(GEBIED, True)}" fill="#c96f53" fill-opacity=".16" stroke="#c96f53" stroke-width="2.5" stroke-dasharray="7 6"/>')
for n, la, lo in BUITEN:
    x, y = xy(la, lo); o.append(f'<g class="o"><circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="#c9bfc6"/><text x="{x+10:.1f}" y="{y+5:.1f}">{n}</text></g>')
for n, la, lo, pos in PLAATSEN:
    x, y = xy(la, lo); big = n == 'Dordrecht'
    o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{8 if big else 5}" fill="{"#a5533b" if big else "#c96f53"}" stroke="#fff" stroke-width="2"/>')
    tx, ty, a = {'r': (x + 11, y + 5, 'start'), 'l': (x - 11, y + 5, 'end'), 't': (x, y - 11, 'middle'), 'b': (x, y + 22, 'middle'),
                 'tr': (x + 6, y - 9, 'start'), 'tl': (x - 6, y - 9, 'end'), 'bl': (x - 6, y + 19, 'end')}[pos]
    o.append(f'<text x="{tx:.1f}" y="{ty:.1f}" text-anchor="{a}"{" style=\"font-size:18px\"" if big else ""}>{n}</text>')
o.append('</svg>')
pathlib.Path(__file__).resolve().parent.parent.joinpath('assets/img/werkgebied.svg').write_text('\n'.join(o))
print('ok')
