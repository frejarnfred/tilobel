# Narko-bandekort og stofpriser (side til Obel Fonden)

Statisk side fra Det Kriminologiske Observatorium, Københavns Universitet. Mappen `docs/` udgives med GitHub Pages.
Der er ingen eksterne kald: skrifttyper og Leaflet ligger lokalt. Tekster og tal skal godkendes, før siden publiceres.

| Adresse | Indhold |
|---|---|
| `/` | Forside, hvor man vælger visning (`docs/index.html`, `docs/forside.css`) |
| `/priser/` | Én tidslinje med medianpriser pr. måned; stoffer vælges i en dropdown (`docs/priser/`) |
| `/kort/` | Narko-bandekortet (`docs/kort/`) |

## Pristidslinjen

Byg data (prisregistreringen må ikke ligge i repoet, `*.xlsx` er udelukket i `.gitignore`):

```
python3 build/build_priser.py <PrisregistreringTilObel.xlsx> docs/priser/data
python3 build/test_priser.py docs/priser/data/priser.json <PrisregistreringTilObel.xlsx>
python3 build/stamp.py
```

Testet med Python 3.13.18 og openpyxl 3.1.5; testen bruger desuden pandas 3.0.5. Beregningen er deterministisk.

Beslutninger (22-12-2026):
- Alle udfyldte rækker i arket `Registrering` indgår. Intet frasorteres, rettes eller slås sammen (også rækker med ens værdier).
- Enhedsprisen er kolonnen `Gennemsnitspris`, som den er udregnet i regnearket (Pris / Mængde). Den genberegnes ikke.
- Mangler en udfyldt række en værdi, er et tal gemt som tekst, eller giver en formel en fejl (fx `#VALUE!`), stopper build-scriptet og nævner rækken. Den slags rettes i regnearket, ikke i scriptet.
- Medianen er beregnet pr. stof pr. kalendermåned efter `Dato` over alle rækker. Analyseenheden er den registrerede pris (n = antal rækker). Ved lige n er medianen gennemsnittet af de to midterste værdier.
- Der er ingen mindstegrænse for n. n vises under hver måned og i tabellen.
- Alle mængdetrin indgår.
- Måneder uden registreringer har intet punkt.
- Ændret 22-12-2026: Siden har én samlet graf, hvor stofferne vælges i en dropdown (op til 6 ad gangen, Kokain ved start). Valget kan også angives i adressen med `?stof=Kokain,Ketamin`. y-aksen er fælles i kr. pr. enhed, starter ved 0 og følger de valgte stoffer. Enheden står ved hvert stof, fordi den varierer (gram, ark, pille, stk.).
- Ændret 22-12-2026: Hvert punkt forbindes med næste punkt, også hen over måneder uden registreringer, med samme fuldt optrukne streg (ikke stiplet).
- Farver: fast kategorisk palet (valideret til linjer). Et stof får første ledige farve, når det vælges, og beholder den, så længe det er valgt.
- På siden vises medianer afrundet til hele kroner; `priser.json` har to decimaler.
- Stoffernes rækkefølge følger arket `Lister`. Stofnavne og enheder bruges, som de står i regnearket.
- Tidslinjen er adskilt fra kortet: den viser ingen geografi og har ingen kobling til regioner eller grupperinger.
- `priser.json` indeholder kun aggregater: måned, median og n pr. stof samt det samlede antal registreringer og menuer. Den indeholder ingen ID'er, datoer, bemærkninger eller enkeltpriser. Det kontrollerer `test_priser.py`.

## Kortet

`docs/kort/` og `build/kort/` er kopier af `frejarnfred/narko-bandekort-ekstern` (commit `24e3436`, kun den eksterne udgave, uden `intern/`).
Den eneste ændring er linket "← Forside" i toppen (`index.html` og `style.css`).

```
python3 build/kort/build.py <excel.xlsx> build/kort/regioner_geo.json docs/kort/data
python3 build/kort/test_ekstern.py docs/kort/data
python3 build/stamp.py
```

Kortet kan stadig indlejres alene som iframe med adressen `…/kort/`, fx `…/kort/?stof=Amfetamin`.

## Efter ændringer

Kør `python3 build/stamp.py`, så browsere henter de nye filer i stedet for gamle fra cachen.
