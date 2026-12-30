# Rufname

Alexa-Smart-Home-Geräte im Browser umbenennen, Räumen zuordnen und im Typ ändern: alle in einer Tabelle, gebündelt gespeichert, auch per CSV aus Excel. Läuft komplett auf dem eigenen Computer.

## Starten

Voraussetzung: [Node.js](https://nodejs.org) ab Version 18.

- **Mac:** `start.command` doppelklicken
- **Windows:** `start.bat` doppelklicken
- **Terminal:** `npm ci && npm start`, dann http://localhost:3000 öffnen

Ausprobieren ohne Amazon-Konto, mit 70 erfundenen Geräten: `npm run demo`

## Verbinden

**Bei Amazon anmelden** öffnet die Amazon-Seite über einen lokalen Proxy ([alexa-cookie2](https://github.com/Apollon77/alexa-cookie)). Danach erneuert sich die Anmeldung selbst. Amazon führt die App als Gerät „Rufname“ im Konto.

Blockiert Amazon das mit Captchas, lässt sich stattdessen ein **Cookie einfügen**: als kopierter Cookie-Header oder als JSON-Export einer Cookie-Erweiterung. Er läuft nach einiger Zeit ab.

## Bedienung

- Name, Typ oder Raum direkt in der Zeile ändern. Enter springt zum nächsten Gerät, Esc stellt den alten Namen her.
- Zeilen anhaken, um Typ, Raum, Textersetzung oder Vorsatz auf alle anzuwenden.
- Gesendet wird erst mit **Alle Änderungen speichern**.
- Wechselt ein Gerät den Raum, verlässt es den alten. Steckt es in mehreren Gruppen, bleibt es dort, bis du bei „Verlässt“ etwas anderes wählst.
- Nach dem Speichern liest die App den Stand neu ein und meldet, was nicht angekommen ist.

### Typ ändern

Zur Wahl stehen die Typen, die Amazon zulässt, zum Beispiel Licht, Steckdose, Schalter, Ventilator oder Kaffeemaschine. Sensoren, Heizkörperthermostate, Rollos und Echos behalten ihren Typ. „Sonstiges“ vergibt nur der Hersteller: Wer ein solches Gerät umstellt, kann es hier nicht wieder auf „Sonstiges“ setzen.

### CSV

Semikolon-getrennt mit UTF-8, also passend für deutsches Excel. Beim Import zählen nur diese Spalten:

| Spalte | Bedeutung |
|---|---|
| `ID` | Ordnet die Zeile dem Gerät zu. Fehlt sie, zählt `Aktueller Name`. |
| `Neuer Name` | Leer = unverändert |
| `Neuer Typ` | Einer der wählbaren Typen, z. B. `Licht` oder `Steckdose`; leer = unverändert |
| `Neuer Raum` | Leer = unverändert, `(kein Raum)` = aus allen Räumen entfernen, unbekannter Name = neuer Raum |
| `Verlässt` | Optional: `alle`, `keinen` oder der Name eines bisherigen Raums |

Vor jedem Speichern legt die App den alten Stand als CSV in `data/backups/` ab. Diese Datei importieren und speichern stellt alte Namen und Typen wieder her (außer „Sonstiges“), ebenso den Raum bei Geräten, die in genau einem waren.

## Einstellungen

Als Umgebungsvariablen:

| Variable | Standard | Zweck |
|---|---|---|
| `PORT` / `LOGIN_PORT` | `3000` / `3001` | Ports für App und Amazon-Anmeldung |
| `AMAZON_PAGE` | `amazon.de` | Amazon-Land |
| `REQUEST_DELAY_MS` | `900` | Pause zwischen zwei Änderungen (mindestens 300) |
| `HOST`, `APP_PASSWORD`, `ALLOWED_HOSTS`, `LOGIN_HOST` | nur lokal | Für den Betrieb auf einem Heimserver |

Beispiel Heimserver: `HOST=0.0.0.0 APP_PASSWORD=… ALLOWED_HOSTS=192.168.1.20 LOGIN_HOST=192.168.1.20 npm start`. Das läuft ohne Verschlüsselung und gehört deshalb nur ins eigene Netz oder hinter einen HTTPS-Proxy.

## Sicherheit

- `data/session.json` gewährt Zugriff auf dein Amazon-Konto. Der Ordner `data/` steht in `.gitignore` und darf nie geteilt werden.
- Jede Installation ist für **ein** Amazon-Konto gedacht. Als öffentlicher Dienst für mehrere Personen ist die App nicht gebaut: Der Betreiber hätte Zugriff auf die Amazon-Konten aller Nutzer. Öffentlich zeigen lässt sich der Demo-Modus.

## Grenzen

Amazon bietet für diese Funktionen keine offizielle Schnittstelle. Die App nutzt die internen Aufrufe der Alexa-App. Die können sich jederzeit ändern, und die Nutzung geschieht auf eigene Verantwortung. Bindestriche und Unterstriche in Namen lehnt Amazon ab.

Kein Produkt von Amazon. Alexa und Echo sind Marken von Amazon.

## Entwicklung

`npm test` prüft den Ablauf gegen ein nachgebautes Amazon (`lib/demo.js`). Die Logik für Änderungen und CSV steht in `public/model.js`, die Alexa-Aufrufe in `lib/alexa.js`.

Dank an [alexapy](https://gitlab.com/keatontaylor/alexapy), [alexa-remote2](https://github.com/Apollon77/alexa-remote) und [cli-anything-alexa](https://github.com/jonwilliams84/cli-anything-alexa), deren Vorarbeit die GraphQL-Aufrufe dokumentiert. MIT-Lizenz.
