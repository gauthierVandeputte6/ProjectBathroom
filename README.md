# Website Alke badkamermeubelen

Een statische website (HTML, CSS en JavaScript) met een eenvoudig beheerpaneel in Python. Dezelfde website bestaat ook als [React-versie](#de-react-versie-testen).

## De website testen

### 1. Download het project

Met Git:

```bash
git clone https://github.com/gauthierVandeputte6/ProjectBathroom.git
cd ProjectBathroom
```

Zonder Git: klik op GitHub op **Code → Download ZIP** en pak het bestand uit.

### 2. Start de website

U hebt [Python 3](https://www.python.org/downloads/) nodig (getest met 3.13). Extra pakketten zijn niet nodig. Vink bij de installatie op Windows **Add Python to PATH** aan.

Voer dit uit in de projectmap:

```bash
python -m http.server 8000 --bind 127.0.0.1 --directory site
```

Open daarna <http://127.0.0.1:8000> in uw browser. Stoppen doet u met `Ctrl+C`.

Werkt `python` niet? Gebruik dan `py` (Windows) of `python3` (macOS en Linux).

**Snel kijken zonder Python:** dubbelklik op `site/index.html`. De dealerkaart werkt dan mogelijk niet volledig.

### Goed om te weten bij het testen

- **Contactformulieren** versturen zelf niets. Ze openen uw e-mailprogramma met een ingevuld bericht. Verstuur dat niet tijdens het testen: het adres is echt.
- **Dealerkaart** (pagina Dealers) heeft een internetverbinding nodig.
- **Sommige PDF's**, zoals de Play-it-brochure en de montagehandleiding, komen van een externe server en vragen ook internet.

## De React-versie testen

De map `react/` bevat dezelfde website, gebouwd met React en Vite. U hebt [Node.js](https://nodejs.org/) 22.12 of nieuwer nodig (getest met 22.15) en bij de eerste installatie internet.

```bash
cd react
npm install
npm run dev
```

`npm install` hoeft maar één keer en kan enkele minuten duren. Open daarna het adres dat in het venster verschijnt (standaard <http://localhost:5173>). Stoppen doet u met `Ctrl+C`.

De versie testen zoals ze online komt:

```bash
npm run build
npm run preview
```

`npm run build` zet de kant-en-klare website in `react/dist/`, en `npm run preview` toont die (standaard op <http://localhost:4173>). Die map werkt alleen via een webserver, niet door op een bestand te dubbelklikken.

De React-versie heeft geen eigen kopie van de teksten en foto's: ze leest `src/content/`, `src/images.json` en `site/assets/`. Laat die mappen dus staan. Wijzigingen via het beheerpaneel ziet u bij `npm run dev` meteen. Voor `react/dist/` voert u opnieuw `npm run build` uit.

## Het beheerpaneel testen

Hiermee past u teksten, foto's, dealers en PDF's aan.

- **Windows:** dubbelklik op `Beheer starten.bat`.
- **macOS en Linux:** voer `python3 -X utf8 admin/server.py` uit.

De browser opent vanzelf op <http://127.0.0.1:8765> (is die poort bezet, kijk dan welk adres in het venster staat). Het paneel draait alleen op uw eigen computer.

Let op: wat u bewaart, wijzigt echt de bestanden in `src/` en `site/`. Na het testen zet u alles terug met:

```bash
git restore src site
git clean -fd src site
```

**Opgelet:** deze opdrachten wissen alle niet-gecommitte wijzigingen en nieuwe bestanden in die twee mappen. Gebruik ze alleen op een testkopie. Hebt u de ZIP gebruikt, pak die dan gewoon opnieuw uit.

## De website opnieuw opbouwen

De HTML-pagina's in `site/` worden gemaakt uit de bestanden in `src/`. Pas de pagina's daarom niet rechtstreeks aan. Na een wijziging in `src/`:

```bash
python -X utf8 src/build.py
```

Het beheerpaneel doet dit automatisch.

## Mappen

| Map | Inhoud |
| --- | --- |
| `site/` | De kant-en-klare website |
| `src/` | Teksten (`content/`) en scripts die de website opbouwen |
| `admin/` | Het beheerpaneel |
| `react/` | Dezelfde website in React (broncode in `src/`) |

Grote bronbestanden (brochures, fotomateriaal) en lokale reservekopieën staan niet op GitHub. Ze zijn niet nodig om te testen.
