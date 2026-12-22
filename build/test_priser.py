#!/usr/bin/env python3
"""Accepttest for pristidslinjen.
Brug: python3 build/test_priser.py docs/priser/data/priser.json [prisregistrering.xlsx]
Med Excel-filen genberegnes alle medianer uafhængigt af build_priser.py (med pandas)."""
import sys, json, re, os
F = sys.argv[1]; d = json.load(open(F, encoding='utf-8')); fejl = []

# 1) Kun aggregater: tilladte felter
if set(d) != {'maaneder', 'antal_registreringer', 'antal_menuer', 'stoffer'}: fejl.append(f'topfelter: {set(d)}')
for s in d['stoffer']:
    if set(s) != {'stof', 'enhed', 'punkter'}: fejl.append(f'{s.get("stof")}: felter {set(s)}')
    for p in s['punkter']:
        if set(p) != {'maaned', 'median', 'n'}: fejl.append(f'{s["stof"]}: punktfelter {set(p)}')
        if p['maaned'] not in d['maaneder']: fejl.append(f'{s["stof"]}: måned uden for aksen {p["maaned"]}')
# 2) Ingen datoer på dagsniveau, ID'er eller fritekst i den offentlige fil
t = open(F, encoding='utf-8').read()
if re.search(r'\d{4}-\d{2}-\d{2}', t): fejl.append('dato på dagsniveau i data')
if re.search(r'"(ID|Bemærkning|Dato|Pris|Mængde)"', t): fejl.append('rå kolonne i data')
# 3) Summen af n = antal registreringer
if sum(p['n'] for s in d['stoffer'] for p in s['punkter']) != d['antal_registreringer']: fejl.append('sum af n ≠ antal registreringer')
# 4) Ingen eksterne kald i prissiden og forsiden
site = os.path.dirname(os.path.dirname(os.path.abspath(F)))
for f in (os.path.join(site, 'index.html'), os.path.join(site, 'priser.js'), os.path.join(site, 'priser.css'),
          os.path.join(site, '..', 'index.html'), os.path.join(site, '..', 'forside.css')):
    if re.search(r'https?://(?!www\.w3\.org)', open(f, encoding='utf-8').read()): fejl.append(f'{f}: ekstern adresse')
# 5) Uafhængig genberegning fra Excel
if len(sys.argv) > 2:
    import warnings; warnings.filterwarnings('ignore')
    import pandas as pd
    x = pd.read_excel(sys.argv[2], sheet_name='Registrering').dropna(how='all', subset=['ID', 'Dato', 'Stof', 'Mængde', 'Enhed', 'Pris'])
    x['md'] = x['Dato'].dt.strftime('%Y-%m')
    ref = x.groupby(['Stof', 'md'])['Gennemsnitspris'].agg(['median', 'size'])
    got = {(s['stof'], p['maaned']): (p['median'], p['n']) for s in d['stoffer'] for p in s['punkter']}
    if len(ref) != len(got): fejl.append(f'antal punkter {len(got)} ≠ {len(ref)}')
    for (s, m), r in ref.iterrows():
        g = got.get((s, m))
        if not g or abs(g[0] - r['median']) > 0.006 or g[1] != r['size']: fejl.append(f'{s} {m}: {g} ≠ ({r["median"]:.2f}, {r["size"]})')
    if len(x) != d['antal_registreringer']: fejl.append('antal registreringer afviger')
    if x['ID'].nunique() != d['antal_menuer']: fejl.append('antal menuer afviger')
print('FEJL:' if fejl else 'OK: alle tests bestået'); [print(' -', f) for f in fejl]; sys.exit(1 if fejl else 0)
