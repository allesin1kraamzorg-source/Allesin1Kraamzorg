# Alles in 1 Kraamzorg

Website van Sabrina Kleijnendorst, zelfstandig kraamverzorgende in Dordrecht. Volledig statisch (HTML/CSS/JS), zonder externe afhankelijkheden, gehost op GitHub Pages.

## Structuur
```
index.html          Home: over mij, werkwijze, werkgebied, kosten, kwaliteit
uitzetlijst.html    Afvinkbare uitzetlijst + vluchtkoffer (vinkjes bewaard per browser)
404.html
assets/css/style.css
assets/js/main.js   menu, animaties, werkgebied-check, uitzetlijst
assets/img/         foto's (webp) + favicon
assets/fonts/       Fraunces + DM Sans (OFL), lokaal gehost
```

## Online zetten (GitHub Pages)
Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)` → Save.
Na ±1 minuut staat de site op `https://allesin1kraamzorg-source.github.io/Allesin1Kraamzorg/`.

## Tekst aanpassen
Open `index.html` of `uitzetlijst.html` op GitHub → potloodje → wijzigen → *Commit changes*.

## Controle
Bij elke push draait `.github/workflows/check.yml`: kapotte links/ankers, externe bronnen en JS-syntax.
Lokaal: `python .github/scripts/check_site.py .`

## Nog te doen
- Contactpagina / formulier
- Gastenboek
- Links naar Facebook e.d.
- Eigen domein (allesin1kraamzorg.nl)
