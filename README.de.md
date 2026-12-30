# Rufname

**Alexa-Smart-Home-Geräte im Browser umbenennen, Räumen zuordnen und im Typ ändern, alle auf einmal.** Eine Tabelle für alle Geräte, gebündelt gespeichert, auch per CSV aus Excel. Läuft komplett auf dem eigenen Computer.

[English](README.md)

![Rufname mit sechs offenen Änderungen: neue Namen, Typen und Räume](docs/screenshot-de.png)

Wer Home Assistant, ioBroker, Hue oder Homematic an Alexa anbindet, hat danach oft Namen wie `switch.nspanel_bad_relay_1` und fünfzig Geräte ohne Raum. In der Alexa-App korrigiert man die einzeln, Tipp für Tipp. Rufname zeigt alle in einer Tabelle.

## Starten

Voraussetzung: [Node.js](https://nodejs.org) ab Version 18.

- **Mac:** `start.command` doppelklicken
- **Windows:** `start.bat` doppelklicken
- **Terminal:** `npm ci && npm start`, dann http://localhost:3000 öffnen

Ausprobieren ohne Amazon-Konto, mit 70 erfundenen Geräten: `npm run demo`

Die Oberfläche richtet sich nach der Sprache des Browsers (Deutsch oder Englisch). Der Knopf oben rechts schaltet um.

## Verbinden

**Bei Amazon anmelden** öffnet die echte Amazon-Anmeldung über einen lokalen Proxy ([alexa-cookie2](https://github.com/Apollon77/alexa-cookie)), auch mit Zwei-Faktor-Code. Danach erneuert sich die Anmeldung selbst. Amazon führt die App als Gerät „Rufname“ im Konto.

Blockiert Amazon das mit Captchas, lässt sich stattdessen ein **Cookie einfügen**: als kopierter Cookie-Header aus den Entwicklertools oder als JSON-Export einer Cookie-Erweiterung. Ein Cookie läuft nach einiger Zeit ab.

## Bedienung

- Name, Typ oder Raum direkt in der Zeile ändern. Enter springt zum nächsten Gerät, Esc stellt den alten Namen her.
- Zeilen anhaken, um für alle den Typ oder Raum zu ändern, Text in den Namen zu ersetzen oder etwas voranzustellen.
- Gesendet wird erst mit **Alle Änderungen speichern**. Die Anfragen gehen einzeln mit kurzer Pause raus, damit Amazon nicht blockiert.
- Wechselt ein Gerät den Raum, verlässt es den alten. Steckt es in mehreren Gruppen, bleibt es dort, bis du bei „Verlässt“ etwas anderes wählst.
- Nach dem Speichern liest Rufname den Stand neu ein und meldet in jeder Zeile, was nicht angekommen ist und warum.
- Nicht gespeicherte Änderungen überstehen das Neuladen der Seite.

### Typ ändern

Zur Wahl stehen die Typen, die Amazon zulässt: Licht, Steckdose, Schalter, Ventilator, Heizgerät, Klimaanlage, Fernseher, Lautsprecher, Computer, Kaffeemaschine, Ladegerät, Kamin, Brunnen und Weihnachtsbaum. Sensoren, Heizkörperthermostate, Rollos und Echos behalten ihren Typ. „Sonstiges“ vergibt nur der Hersteller: Wer ein solches Gerät umstellt, kann es hier nicht wieder auf „Sonstiges“ setzen.

### CSV

Exportieren, in Excel bearbeiten, importieren. Die Datei ist Semikolon-getrennt mit UTF-8, also passend für deutsches Excel. Spaltennamen dürfen deutsch oder englisch sein, je nachdem, in welcher Sprache exportiert wurde. Beim Import zählen nur diese Spalten:

| Spalte | Bedeutung |
|---|---|
| `ID` | Ordnet die Zeile dem Gerät zu. Fehlt sie, zählt `Aktueller Name`. |
| `Neuer Name` | Leer = unverändert |
| `Neuer Typ` | Einer der Typen oben, z. B. `Licht` oder `Steckdose`. Leer = unverändert |
| `Neuer Raum` | Leer = unverändert, `(kein Raum)` = aus allen Räumen entfernen, unbekannter Name = neuer Raum |
| `Verlässt` | Optional: `alle`, `keinen` oder der Name eines bisherigen Raums |

Der Import füllt nur die Tabelle. Prüfen und speichern musst du selbst.

Vor jedem Speichern legt Rufname den alten Stand als CSV in `data/backups/` ab. Diese Datei importieren und speichern stellt alte Namen und Typen wieder her (außer „Sonstiges“), ebenso den Raum bei Geräten, die in genau einem waren.

## Einstellungen

Als Umgebungsvariablen:

| Variable | Standard | Zweck |
|---|---|---|
| `PORT` / `LOGIN_PORT` | `3000` / `3001` | Ports für App und Amazon-Anmeldung |
| `AMAZON_PAGE` | `amazon.de` | Amazon-Land |
| `REQUEST_DELAY_MS` | `900` | Pause zwischen zwei Änderungen (mindestens 300) |
| `RUFNAME_LANG` | Systemsprache | Sprache von Terminal-Meldungen, Sicherungen und Demo-Geräten (`de` oder `en`) |
| `HOST`, `APP_PASSWORD`, `ALLOWED_HOSTS`, `LOGIN_HOST` | nur lokal | Für den Betrieb auf einem Heimserver |

Beispiel Heimserver: `HOST=0.0.0.0 APP_PASSWORD=… ALLOWED_HOSTS=192.168.1.20 LOGIN_HOST=192.168.1.20 npm start`. Das läuft ohne Verschlüsselung und gehört deshalb nur ins eigene Netz oder hinter einen HTTPS-Proxy.

## Sicherheit

- `data/session.json` gewährt Zugriff auf dein Amazon-Konto. Der Ordner `data/` steht in `.gitignore` und darf nie geteilt werden.
- Jede Installation ist für **ein** Amazon-Konto gedacht. Als öffentlicher Dienst für mehrere Personen ist Rufname nicht gebaut: Der Betreiber hätte Zugriff auf die Amazon-Konten aller Nutzer. Öffentlich zeigen lässt sich der Demo-Modus.
- Die App nimmt nur Anfragen ihrer eigenen Seite an, weist fremde Hostnamen ab und schickt den Cookie nur an Amazon-Server.

## Grenzen

Amazon bietet für diese Funktionen keine offizielle Schnittstelle. Rufname nutzt die internen Aufrufe der Alexa-App, die sich jederzeit ändern können. Die Nutzung geschieht auf eigene Verantwortung. Bindestriche und Unterstriche in Namen lehnt Amazon ab. Rufname warnt davor und schlägt eine Alternative vor.

Kein Produkt von Amazon. Alexa und Echo sind Marken von Amazon.

## Entwicklung

`npm test` prüft den ganzen Ablauf gegen ein nachgebautes Amazon (`lib/demo.js`). Die Logik für Änderungen und CSV steht in `public/model.js`, die Alexa-Aufrufe in `lib/alexa.js`, alle Texte in beiden Sprachen in `public/i18n.js`.

Dank an [alexapy](https://gitlab.com/keatontaylor/alexapy), [alexa-remote2](https://github.com/Apollon77/alexa-remote) und [cli-anything-alexa](https://github.com/jonwilliams84/cli-anything-alexa), deren Vorarbeit die GraphQL-Aufrufe dokumentiert.

MIT-Lizenz.
