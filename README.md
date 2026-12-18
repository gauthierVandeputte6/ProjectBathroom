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

### Het dealerportaal testen

Alleen de React-versie heeft een dealerportaal (**Dealer log in**). Test met verzonnen klanten en bestellingen:

```bash
cd react
npm run demo
npm run dev
```

`npm run demo` toont een link. Open die terwijl `npm run dev` draait, kies een wachtwoord (minstens 10 tekens) voor testklant `90001` en log daarna in. Gebruikt `npm run dev` een andere poort dan 5173, pas dan de poort in de link aan.

| Opdracht (in `react/`) | Wat ze doet |
| --- | --- |
| `npm run support -- add <naam>` | Account voor een medewerker van Alke, die het portaal als een klant kan bekijken. Het wachtwoord verschijnt maar één keer. |
| `npm run link -- <klantnummer>` | Nieuwe wachtwoordlink voor een klant (7 dagen geldig) |
| `npm run import` | Verwerkt de CSV-bestanden in `portaal-data/import/` en wist ze daarna |
| `npm run import -- <map>` | Verwerkt de CSV-bestanden uit een andere map en laat ze staan |
| `npm test` | Automatische tests |

**Dealer zonder account:** via **Registreren** (`registreren.html`) vraagt een Alke-dealer een account aan met bedrijfsnaam, naam, voornaam, stad, e-mail en eventueel telefoon. Er wordt bewust geen wachtwoord gevraagd en er ontstaat nog geen toegang: een medewerker van Alke controleert de aanvraag en koppelt ze aan een bestaand klantnummer. Daarna gaat een wachtwoordlink naar het e-mailadres van de aanvrager. Testen:

1. `cd react`, `npm run demo`, `npm run support -- add <naam>` en `npm run dev`.
2. Open `registreren.html`, dien een aanvraag in en bekijk de mails in `portaal-data/outbox/`.
3. Log op `portaal.html` in als medewerker. Onder **Aanvragen voor een account** kiest u een klantnummer (bijvoorbeeld `90002`) en klikt u op **Goedkeuren en link mailen**, of op **Afwijzen**.
4. Open de link uit de mail in `portaal-data/outbox/`, kies een wachtwoord en log in.

Tegen misbruik zijn er een verborgen veld, een limiet per IP-adres en per dag, en krijgt iedereen hetzelfde antwoord, ook bij een bestaand e-mailadres. Elke beslissing komt in het auditlog.

E-mails worden nog niet echt verstuurd: elk bericht komt als tekstbestand in `portaal-data/outbox/`.

**Met echte bestanden:** zet `klantenAlke.csv`, `klaweb.csv` of `ordweb.csv` in `portaal-data/import/`. Terwijl de server draait, wordt die map elke vijf minuten nagekeken. De map `portaal-data/` bevat persoonsgegevens en staat daarom niet op GitHub.

### Online zetten

Door het portaal volstaat een gewone webhost voor losse bestanden niet meer: de server moet Node.js kunnen draaien.

```bash
cd react
npm run build
npm start
```

`npm start` luistert standaard op <http://localhost:8080>. Instellen kan met omgevingsvariabelen:

| Variabele | Betekenis |
| --- | --- |
| `PORT`, `HOST` | Poort en netwerkadres (standaard `8080` en `127.0.0.1`) |
| `PORTAAL_URL` | Het webadres van de site, voor de links in e-mails |
| `PORTAAL_DATA` | Map voor de gegevens van het portaal (standaard `portaal-data/`) |
| `PORTAAL_IMPORT` | Map waarin Alke de CSV-bestanden zet (standaard `portaal-data/import/`) |
| `PORTAAL_IT_MAIL` | E-mailadres van IT: krijgt een bericht als een CSV-import wordt geweigerd (de vorige geldige gegevens blijven dan staan). |
| `PORTAAL_SUPPORT_MAIL` | E-mailadres dat een bericht krijgt bij elke nieuwe accountaanvraag van een dealer (zonder deze variabele wordt `PORTAAL_IT_MAIL` gebruikt). |
| `TRUST_PROXY` | `1` als er een reverse proxy voor de server staat |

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
| `react/` | Dezelfde website in React (broncode in `src/`), met het dealerportaal (`server/`) |

Grote bronbestanden (brochures, fotomateriaal) en lokale reservekopieën staan niet op GitHub. Ze zijn niet nodig om te testen.
