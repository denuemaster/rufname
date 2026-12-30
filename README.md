# Rufname

**Rename your Alexa smart home devices, sort them into rooms and change their type, all at once in your browser.** One table for every device, changes saved in one batch, CSV round-trip with Excel. Runs entirely on your own computer.

[Deutsche Anleitung](README.de.md)

![Rufname with six pending changes: new names, types and rooms](docs/screenshot.png)

Bridging Home Assistant, ioBroker, Hue or Homematic to Alexa tends to leave you with names like `switch.nspanel_bathroom_relay_1` and fifty devices without a room. The Alexa app makes you fix them one tap at a time. Rufname shows them all in one table.

## Getting started

You need [Node.js](https://nodejs.org) 18 or newer.

- **Mac:** double-click `start.command`
- **Windows:** double-click `start.bat`
- **Terminal:** `npm ci && npm start`, then open http://localhost:3000

Try it without an Amazon account, with 70 made-up devices: `npm run demo`

The interface follows your browser language (English or German). The button at the top right switches it.

## Connecting

**Sign in to Amazon** opens the real Amazon sign-in page through a local proxy ([alexa-cookie2](https://github.com/Apollon77/alexa-cookie)), two-factor code included. The sign-in then renews itself. Amazon lists the app as a device called “Rufname” in your account.

If Amazon blocks that with captchas, you can **paste a cookie** instead: either the cookie header copied from your browser's developer tools or the JSON export of a cookie extension. A cookie expires after a while.

Set `AMAZON_PAGE` if your account isn't on amazon.de, for example `AMAZON_PAGE=amazon.com npm start`.

## Using it

- Change a name, type or room right in its row. Enter jumps to the next device, Esc restores the old name.
- Tick rows to change type or room for all of them, find and replace text in their names, or add a prefix.
- Nothing is sent until you click **Save all changes**. Requests go out one at a time with a short pause, so Amazon doesn't block you.
- A device that moves to a new room leaves its old one. If it's in several groups, it stays in them unless you pick otherwise under “Leaves”.
- After saving, Rufname reads everything back from Alexa and flags what didn't stick, with the reason in each row.
- Unsaved edits survive a page reload.

### Changing the type

You can choose from the types Amazon allows: light, plug, switch, fan, heater, air conditioner, TV, speaker, computer, coffee maker, charger, fireplace, fountain and Christmas tree. Sensors, thermostats, blinds and Echo devices keep their type. Only the manufacturer can assign “Other”, so a device you change away from “Other” can't be set back to it here.

### CSV

Export, edit in Excel, import. The file uses semicolons and UTF-8. Column names can be English or German, whichever the export used. On import only these columns count:

| Column | Meaning |
|---|---|
| `ID` | Matches the row to the device. Without it, `Current name` is used. |
| `New name` | Empty = unchanged |
| `New type` | One of the types above, e.g. `Light` or `Plug`. Empty = unchanged |
| `New room` | Empty = unchanged, `(no room)` = remove from all rooms, unknown name = new room |
| `Leaves` | Optional: `all`, `none` or the name of a current room |

Importing only fills in the table. You still review and save.

Before every save, Rufname writes the previous state to `data/backups/` as a CSV. Importing and saving that file restores old names and types (except “Other”), and the room of devices that were in exactly one.

## Settings

Set these as environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `PORT` / `LOGIN_PORT` | `3000` / `3001` | Ports for the app and the Amazon sign-in |
| `AMAZON_PAGE` | `amazon.de` | Your Amazon country |
| `REQUEST_DELAY_MS` | `900` | Pause between two changes (at least 300) |
| `RUFNAME_LANG` | system language | Language of terminal messages, backups and demo devices (`en` or `de`) |
| `HOST`, `APP_PASSWORD`, `ALLOWED_HOSTS`, `LOGIN_HOST` | local only | For running it on a home server |

Home server example: `HOST=0.0.0.0 APP_PASSWORD=… ALLOWED_HOSTS=192.168.1.20 LOGIN_HOST=192.168.1.20 npm start`. This runs without encryption, so keep it on your own network or behind an HTTPS proxy.

## Security

- `data/session.json` grants access to your Amazon account. The `data/` folder is in `.gitignore`. Never share it.
- Each installation is meant for **one** Amazon account. Rufname isn't built to be a public service: whoever runs it would have access to every user's Amazon account. The demo mode is safe to show publicly.
- The app only accepts requests from its own page, refuses other host names, and only sends your cookie to Amazon hosts.

## Limits

Amazon offers no official API for any of this. Rufname uses the same internal calls as the Alexa app, which can change at any time. Use it at your own risk. Amazon rejects names containing hyphens or underscores. Rufname warns you and suggests an alternative.

Not affiliated with Amazon. Alexa and Echo are trademarks of Amazon.

## Development

`npm test` runs the whole flow against a simulated Amazon (`lib/demo.js`). Change and CSV logic lives in `public/model.js`, the Alexa calls in `lib/alexa.js`, all texts in both languages in `public/i18n.js`.

Thanks to [alexapy](https://gitlab.com/keatontaylor/alexapy), [alexa-remote2](https://github.com/Apollon77/alexa-remote) and [cli-anything-alexa](https://github.com/jonwilliams84/cli-anything-alexa), whose work documents the GraphQL calls.

MIT license.
