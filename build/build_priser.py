#!/usr/bin/env python3
"""Bygger datafilen til pristidslinjen fra prisregistreringen (Excel).

Brug: python3 build/build_priser.py <prisregistrering.xlsx> docs/priser/data

Regler (beslutninger, se README):
- Alle udfyldte rækker i arket 'Registrering' indgår. Intet frasorteres, rettes eller slås sammen.
- Enhedsprisen er kolonnen 'Gennemsnitspris' som udregnet i regnearket (Pris / Mængde).
  Scriptet genberegner den ikke; det stopper, hvis en udfyldt række mangler en værdi.
- Median pr. stof pr. kalendermåned (efter 'Dato'), beregnet over alle rækker (n = antal rækker).
  Ved lige n er medianen gennemsnittet af de to midterste værdier (statistics.median).
- Stoffernes rækkefølge følger arket 'Lister' (din rangering); stoffer uden registreringer udelades.
- Kun aggregater skrives: ingen ID'er, datoer, bemærkninger eller enkeltpriser.

Deterministisk (ingen tilfældighed, intet seed nødvendigt).
Testet med Python 3.13.18 og openpyxl 3.1.5.
"""
import sys, os, json, statistics, datetime
import openpyxl

XLSX, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

# data_only=True læser de værdier, Excel har gemt for formlerne (dvs. din udregnede enhedspris)
wb = openpyxl.load_workbook(XLSX, data_only=True)
ws = wb['Registrering']
rows = list(ws.iter_rows(values_only=True))
hdr = [str(h).strip() if h is not None else None for h in rows[0]]
KOL = {'ID', 'Dato', 'Stof', 'Mængde', 'Enhed', 'Pris', 'Gennemsnitspris'}
mangler = KOL - set(hdr)
if mangler:
    sys.exit(f'Kolonner mangler i Registrering: {sorted(mangler)}')
ix = {h: i for i, h in enumerate(hdr) if h}

obs, fejl = [], []
for nr, r in enumerate(rows[1:], start=2):
    felter = {k: r[ix[k]] for k in KOL}
    # Tomme tabelrækker (alle datafelter tomme) er ikke registreringer; Ugenummer er en formel og ignoreres
    if all(felter[k] in (None, '') for k in ('ID', 'Dato', 'Stof', 'Mængde', 'Enhed', 'Pris')):
        continue
    tomme = [k for k, v in felter.items() if v in (None, '')]
    if tomme:
        fejl.append(f'række {nr}: tomme felter {tomme}')
        continue
    if not isinstance(felter['Dato'], (datetime.date, datetime.datetime)):
        fejl.append(f'række {nr}: Dato er ikke en dato ({felter["Dato"]!r})')
        continue
    # Tal skal være gemt som tal; tekst (fx '2.5' med punktum) eller Excel-fejl (fx '#VALUE!') stopper scriptet
    ikke_tal = [f'{k}={felter[k]!r}' for k in ('Mængde', 'Pris', 'Gennemsnitspris')
                if isinstance(felter[k], bool) or not isinstance(felter[k], (int, float))]
    if ikke_tal:
        fejl.append(f'række {nr} (ID {felter["ID"]}, {felter["Stof"]}): ikke tal: {", ".join(ikke_tal)}')
        continue
    obs.append(felter)
if fejl:
    sys.exit('Stoppet – rækker med manglende værdier:\n' + '\n'.join(fejl))

# Rækkefølge fra arket 'Lister' (første kolonne fra række 2)
liste = [r[0] for r in wb['Lister'].iter_rows(min_row=2, values_only=True) if r[0]]
stoffer = sorted({o['Stof'] for o in obs}, key=lambda s: (liste.index(s) if s in liste else len(liste), s))

maaned = lambda d: f'{d.year:04d}-{d.month:02d}'
alle_md = sorted({maaned(o['Dato']) for o in obs})
# Alle kalendermåneder fra første til sidste registrering (også måneder helt uden data), så x-aksen er fælles
y0, m0 = map(int, alle_md[0].split('-')); y1, m1 = map(int, alle_md[-1].split('-'))
akse = []
while (y0, m0) <= (y1, m1):
    akse.append(f'{y0:04d}-{m0:02d}'); m0 += 1
    if m0 == 13: y0, m0 = y0 + 1, 1

ud = []
for s in stoffer:
    g = [o for o in obs if o['Stof'] == s]
    enheder = sorted({o['Enhed'] for o in g})
    if len(enheder) != 1:
        sys.exit(f'{s}: mere end én enhed {enheder} – medianen ville blande enheder')
    punkter = []
    for md in akse:
        v = [float(o['Gennemsnitspris']) for o in g if maaned(o['Dato']) == md]
        if v:
            punkter.append({'maaned': md, 'median': round(statistics.median(v), 2), 'n': len(v)})
    ud.append({'stof': s, 'enhed': enheder[0], 'punkter': punkter})

data = {
    'maaneder': akse,
    'antal_registreringer': len(obs),
    'antal_menuer': len({o['ID'] for o in obs}),
    'stoffer': ud,
}
with open(os.path.join(OUT, 'priser.json'), 'w', encoding='utf-8') as fh:
    json.dump(data, fh, ensure_ascii=False, indent=1)
print(f'{len(obs)} registreringer, {data["antal_menuer"]} menuer, {len(ud)} stoffer, måneder {akse[0]}–{akse[-1]}')
