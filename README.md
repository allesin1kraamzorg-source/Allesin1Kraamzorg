# Alles in 1 Kraamzorg

Website van Sabrina Kleijnendorst, zelfstandig kraamverzorgende in Dordrecht. Volledig statisch (HTML/CSS/JS), zonder externe afhankelijkheden, gehost op GitHub Pages.

## Structuur
```
index.html          Home: over mij, werkwijze, werkgebied, kosten, kwaliteit, vragen, aanmelden/contact
uitzetlijst.html    Afvinkbare uitzetlijst + vluchtkoffer (vinkjes bewaard per browser)
404.html
assets/css/style.css
assets/js/main.js   menu, animaties, werkgebied-kaart, uitzetlijst
assets/js/reistijd.js  reistijdmodel (kortste route per datum)
assets/js/contact.js   aanmeldformulier → opent WhatsApp/mail met ingevuld bericht (niets opgeslagen)
assets/js/gastenboek.js  toont gastenboek.json
assets/data/netwerk.json        plaatsen + wegen met reistijden
assets/data/werkzaamheden.json  afsluitingen bruggen/tunnels
tests/              unit tests (node --test)
assets/img/         foto's (webp) + favicon
assets/fonts/       Fraunces + DM Sans (OFL), lokaal gehost
```

## Online zetten (GitHub Pages)
Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)` → Save.
Na ±1 minuut staat de site op `https://allesin1kraamzorg-source.github.io/Allesin1Kraamzorg/`.

## Tekst aanpassen
Open `index.html` of `uitzetlijst.html` op GitHub → potloodje → wijzigen → *Commit changes*.

## Werkgebied: werkzaamheden bijhouden
Open `assets/data/werkzaamheden.json` op GitHub → potloodje. Kopieer een blok en pas aan:
- `van` / `tot`: eerste en laatste dag (JJJJ-MM-DD). Onbekend? `null` + `periode` (tekst).
- `dicht`: welke wegen (id's uit `netwerk.json`, bijv. `noordtunnel`, `papendrechtsebrug`).
- `extra`: extra minuten drukte op omleidingen, bijv. `{ "brugnoord": 20 }`.
- Grens aanpassen: `maxMinuten` (nu 30) en `krapVanaf` (nu 26).
- Korte afsluitingen (weekend/nacht) niet invoeren: alles korter dan `minDagen` (nu 7) wordt genegeerd.
Reistijden per weg staan in `assets/data/netwerk.json` (`min`). De tests controleren na elke wijziging of alles klopt.

## Controle
Bij elke push draait `.github/workflows/check.yml`: kapotte links/ankers, externe bronnen, JS-syntax en unit tests.
Lokaal: `python .github/scripts/check_site.py .` en `node --test`

## Nog te doen
- Gastenboek
- Eigen bijdrage kraamzorg elk jaar bijwerken in index.html (#kosten)
- Reistijdplanner staat verborgen in index.html (section id="reistijd" hidden); kaart werkgebied: tools/werkgebied_kaart.py
- og:image + canonical toevoegen zodra het eigen domein actief is
- Eigen domein (allesin1kraamzorg.nl)
