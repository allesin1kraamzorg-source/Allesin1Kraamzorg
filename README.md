# Alles in 1 Kraamzorg – website

Statische versie van www.allesin1kraamzorg.nl (voorheen WordPress), gehost op GitHub Pages.

## Pagina aanpassen
Open `<pagina>/index.html` (bijv. `diensten/index.html`) op GitHub → potloodje → tekst wijzigen → *Commit changes*. Binnen ~1 minuut live.

## Formulieren
Contact en gastenboek versturen via [FormSubmit](https://formsubmit.co) naar allesin1.kraamzorg@gmail.com.
Eerste inzending: bevestigingsmail van FormSubmit éénmalig activeren.
Gastenboekberichten komen per mail binnen; plaats ze handmatig in `nieuw-gastenboek/index.html`.

## Hosting instellen (eenmalig)
1. Repo → Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`.
2. Custom domain: `www.allesin1kraamzorg.nl` (staat al in `CNAME`) → *Enforce HTTPS* aanzetten.
3. DNS bij de domeinprovider:
   - `www` CNAME → `allesin1kraamzorg-source.github.io`
   - `@` A → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
4. Pas daarna het WordPress-hostingpakket opzeggen (domein zelf aanhouden!).

`check.yml` controleert bij elke push dat er geen kapotte interne links zijn.
