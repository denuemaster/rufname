/**
 * Alle Texte von Rufname auf Deutsch und Englisch. Oberfläche, Server und Tests nutzen denselben Katalog.
 *
 * Ein Eintrag ist ein Text mit Platzhaltern wie {name} oder ein Objekt { one, other } für Einzahl und
 * Mehrzahl, gewählt nach dem Platzhalter {n}. Meldungen, die der Server erst später in einer Sprache
 * ausgibt, reisen als { key, params } und werden mit localize() übersetzt.
 */
export const LANGS = ['de', 'en'];

const de = {
  'ui.title': 'Rufname: Alexa-Geräte verwalten',
  'ui.otherLang': 'English',
  'ui.otherLangAria': 'Switch to English',

  'conn.connecting': 'Verbindung wird geprüft',
  'conn.login': 'Warte auf deine Anmeldung bei Amazon',
  'conn.disconnected': 'Nicht verbunden',
  'conn.demo': 'Demo mit erfundenen Geräten',
  'conn.connected': 'Verbunden mit {page}',
  'conn.loading': 'Geräte werden geladen',

  'btn.reload': 'Neu laden',
  'btn.export': 'CSV exportieren',
  'btn.import': 'CSV importieren',
  'btn.logout': 'Abmelden',
  'btn.close': 'Schließen',
  'btn.cancel': 'Abbrechen',
  'btn.back': 'Zurück',

  'setup.title': 'Mit Amazon verbinden',
  'setup.intro': 'Du meldest dich auf der echten Amazon-Seite an, auch mit Zwei-Faktor-Code. Dein Passwort läuft dabei nur über diesen Computer zu Amazon und wird nicht gespeichert, die fertige Anmeldung schon.',
  'setup.start': 'Bei Amazon anmelden',
  'setup.wait': 'Die Anmeldung ist in einem neuen Tab offen. Sobald Amazon dich durchlässt, geht es hier von allein weiter.',
  'setup.reopen': 'Tab noch einmal öffnen',
  'setup.device': 'Amazon führt die App danach als Gerät „Rufname“ in deinem Konto. Dort kannst du sie jederzeit abmelden.',
  'cookie.summary': 'Stattdessen einen Cookie einfügen',
  'cookie.why': 'Für den Fall, dass Amazon die Anmeldung mit Captchas blockiert.',
  'cookie.step1': 'Melde dich im Browser bei {link} an.',
  'cookie.step2': 'Öffne die Entwicklertools (F12 oder ⌥⌘I), dann den Tab „Netzwerk“, und lade die Seite neu.',
  'cookie.step3': 'Klicke die oberste Anfrage an und kopiere unter „Anfrage-Header“ den ganzen Wert von {cookie}.',
  'cookie.label': 'Cookie',
  'cookie.csrf': 'CSRF-Token (nur nötig, wenn er nicht automatisch gefunden wird)',
  'cookie.submit': 'Mit Cookie verbinden',
  'cookie.warn': 'Ein Cookie ist so viel wert wie dein Passwort. Er bleibt auf diesem Computer und geht nur an Amazon. Anders als die Anmeldung oben läuft er nach einiger Zeit ab.',

  'filter.search': 'Suchen',
  'filter.searchPh': 'Name, Hersteller oder Raum',
  'filter.type': 'Typ',
  'filter.room': 'Raum',
  'filter.show': 'Anzeigen',
  'filter.all': 'Alle Geräte',
  'filter.changed': 'Nur geänderte',
  'filter.problem': 'Nur mit Fehler oder Hinweis',
  'filter.allTypes': 'Alle Typen',
  'filter.allRooms': 'Alle Räume',
  'filter.noRoom': 'Ohne Raum',
  'count.all': { one: '{n} Gerät', other: '{n} Geräte' },
  'count.some': '{n} von {total} Geräten',
  'empty.filter': 'Kein Gerät passt zu diesen Filtern.',
  'empty.none': 'In diesem Alexa-Konto gibt es noch keine Smart-Home-Geräte.',

  'bulk.selected': '{n} ausgewählt',
  'bulk.chooseType': 'Typ wählen',
  'bulk.chooseRoom': 'Raum wählen',
  'bulk.find': 'Im Namen ersetzen',
  'bulk.findPh': 'Suchen',
  'bulk.with': 'durch',
  'bulk.withPh': 'leer = entfernen',
  'bulk.replace': 'Ersetzen',
  'bulk.prefix': 'Vor den Namen setzen',
  'bulk.prefixPh': 'z. B. Küche',
  'bulk.prefixBtn': 'Voranstellen',
  'bulk.reset': 'Auswahl zurücksetzen',
  'bulk.skipped': { one: '1 Gerät übersprungen: Sensoren, Heizungen, Rollos und Ähnliches lassen sich bei Alexa nicht umstellen.', other: '{n} Geräte übersprungen: Sensoren, Heizungen, Rollos und Ähnliches lassen sich bei Alexa nicht umstellen.' },
  'bulk.noHit': '„{find}“ kommt in keinem der ausgewählten Namen vor.',

  'th.selectAll': 'Alle angezeigten Geräte auswählen',
  'th.old': 'Aktueller Name',
  'th.new': 'Neuer Name',
  'th.type': 'Typ, Hersteller',
  'th.room': 'Aktueller Raum',
  'th.newRoom': 'Neuer Raum',
  'th.status': 'Status',
  'row.select': '{name} auswählen',
  'row.newName': 'Neuer Name für {name}',
  'row.type': 'Typ von {name}',
  'row.newRoom': 'Neuer Raum für {name}',
  'row.leaveAria': 'Welchen Raum {name} verlässt',
  'row.leave': 'Verlässt',
  'row.noRoom': 'Kein Raum',
  'room.unchanged': 'Unverändert',
  'room.new': 'Neuer Raum …',
  'room.removeAll': 'Aus allen Räumen entfernen',
  'room.remove': 'Aus Raum entfernen',
  'room.newSuffix': '{name} (neu)',
  'leave.all': 'alle bisherigen',
  'leave.none': 'keinen Raum',

  'status.waiting': 'Wartet',
  'status.running': 'Wird gespeichert',
  'status.ok': 'Gespeichert',
  'status.failed': 'Fehler',
  'status.partial': 'Teilweise gespeichert',
  'status.skipped': 'Nicht gesendet',
  'status.unconfirmed': 'Noch nicht bestätigt',
  'status.changed': 'Geändert',
  'status.disabled': 'In Alexa deaktiviert',
  'hint.special': 'Sonderzeichen lehnt Amazon meist ab. ',
  'hint.take': '„{name}“ nehmen',
  'hint.duplicate': 'Name kommt mehrfach vor. Alexa fragt dann nach.',

  'save.progressAria': 'Fortschritt beim Speichern',
  'save.discard': 'Alle verwerfen',
  'save.save': 'Alle Änderungen speichern',
  'save.progress': '{done} von {total} aktualisiert',
  'save.checking': 'Ergebnis wird bei Alexa geprüft',
  'save.current': 'Gerade: {name}',
  'save.done': '{good} von {total} gespeichert',
  'save.open': { one: '1 Gerät noch offen, Grund steht in der Zeile', other: '{n} Geräte noch offen, Grund steht in der Zeile' },
  'save.changed': { one: '1 Gerät geändert', other: '{n} Geräte geändert' },
  'save.names': { one: '1 Name', other: '{n} Namen' },
  'save.types': { one: '1 Typ', other: '{n} Typen' },
  'save.rooms': { one: '1 Raum', other: '{n} Räume' },

  'confirm.title': 'Änderungen an Alexa senden?',
  'confirm.names': { one: '1 Gerät bekommt einen neuen Namen.', other: '{n} Geräte bekommen einen neuen Namen.' },
  'confirm.types': { one: '1 Gerät bekommt einen anderen Typ.', other: '{n} Geräte bekommen einen anderen Typ.' },
  'confirm.moves': { one: '1 Gerät wechselt den Raum.', other: '{n} Geräte wechseln den Raum.' },
  'confirm.fresh': 'Neu angelegt: {list}.',
  'confirm.risky': { one: '1 Name enthält Sonderzeichen, die Amazon meist ablehnt.', other: '{n} Namen enthalten Sonderzeichen, die Amazon meist ablehnt.' },
  'confirm.seconds': 'Das dauert etwa {n} Sekunden.',
  'confirm.minutes': 'Das dauert etwa {n} Minuten.',
  'confirm.routines': 'Routinen, die ein Gerät beim alten Namen rufen, musst du selbst anpassen.',

  'roomDialog.title': 'Neuer Raum',
  'roomDialog.name': 'Name',
  'roomDialog.hint': 'Alexa legt den Raum beim Speichern an.',
  'roomDialog.use': 'Raum verwenden',

  'import.excel': 'Das ist eine Excel-Arbeitsmappe. Speichere sie in Excel als „CSV UTF-8“ und importiere diese Datei.',
  'import.changes': { one: '1 Änderung', other: '{n} Änderungen' },
  'import.rows': { one: '1 Zeile', other: '{n} Zeilen' },
  'import.done': '{changes} aus {rows} übernommen. Noch ist nichts an Alexa gesendet.',
  'import.nothing': 'In der Datei steht nichts, was vom aktuellen Stand abweicht.',
  'csv.file': 'alexa-geraete',

  'net.down': 'Rufname läuft nicht mehr. Starte das Programm neu und lade diese Seite.',
  'net.status': 'Fehler {status}',
  'devices.incomplete': 'Amazon hat nicht alle Räume geliefert. Lade die Liste neu, bevor du Räume änderst.',

  // CSV
  'csv.columns': ['ID', 'Aktueller Name', 'Neuer Name', 'Typ', 'Neuer Typ', 'Hersteller', 'Aktueller Raum', 'Neuer Raum', 'Verlässt'],
  'csv.noRoom': '(kein Raum)',
  'csv.all': 'alle',
  'csv.none': 'keinen',
  'csv.missingId': 'In der ersten Zeile fehlt die Spalte „ID“ oder „Aktueller Name“. Nimm am besten einen Export als Vorlage.',
  'csv.missingChange': 'In der ersten Zeile fehlt eine Spalte mit Änderungen: „Neuer Name“, „Neuer Typ“ oder „Neuer Raum“.',
  'csv.ambiguous': 'Zeile {line}: „{name}“ gibt es mehrfach, ohne ID nicht eindeutig.',
  'csv.notFound': 'Zeile {line}: Gerät „{name}“ nicht gefunden.',
  'csv.duplicate': 'Zeile {line}: „{name}“ steht doppelt in der Datei, die erste Zeile gilt.',
  'csv.tooLong': 'Zeile {line}: Der neue Name ist länger als 100 Zeichen.',
  'csv.badType': 'Zeile {line}: „{name}“ kann nicht zum Typ „{type}“ werden.',
  'csv.notInRoom': 'Zeile {line}: „{name}“ ist nicht im Raum „{room}“, die Spalte „Verlässt“ wird ignoriert.',

  // Amazon
  'e.timeout': 'Amazon hat nicht rechtzeitig geantwortet.',
  'e.offline': 'Amazon ist nicht erreichbar. Prüfe deine Internetverbindung.',
  'e.unauthorized': 'Amazon akzeptiert die Anmeldung nicht mehr. Verbinde dich neu.',
  'e.throttled': 'Amazon bremst: zu viele Anfragen. Versuche es in ein paar Minuten noch einmal.',
  'e.rejectedHttp': 'Amazon hat die Anfrage abgelehnt (HTTP {status}).',
  'e.loginPage': 'Amazon hat statt Daten eine Webseite geschickt, meist die Login-Seite. Verbinde dich neu.',
  'e.unexpected': 'Amazon hat unerwartet geantwortet. Vermutlich hat sich die Schnittstelle geändert.',
  'e.noList': 'Amazon hat keine Liste geliefert. Vermutlich hat sich die Schnittstelle geändert.',
  'e.noCsrf': 'Amazon hat keinen CSRF-Token herausgegeben. Der Cookie ist wahrscheinlich abgelaufen oder unvollständig.',
  'e.nameRejected': 'Amazon lehnt den Namen „{name}“ ab. Meist liegt es an Sonderzeichen: Bindestrich, Unterstrich oder Symbole weglassen.',
  'e.roomNotCreated': 'Raum „{name}“ wurde nicht angelegt.',

  // Speichern
  'e.nothingToSave': 'Es gibt keine Änderungen zum Speichern.',
  'e.tooMany': 'Zu viele Änderungen auf einmal (höchstens 1000).',
  'e.nameEmpty': 'Der neue Name darf nicht leer sein.',
  'e.roomEmpty': 'Der Raumname darf nicht leer sein.',
  'e.nameLong': 'Der neue Name „{text}…“ ist zu lang (höchstens 100 Zeichen).',
  'e.roomLong': 'Der Raumname „{text}…“ ist zu lang (höchstens 100 Zeichen).',
  'e.deviceGone': 'Ein Gerät gibt es bei Alexa nicht mehr. Lade die Geräteliste neu.',
  'e.duplicate': '„{name}“ kommt doppelt vor.',
  'e.badType': 'Der Typ von „{name}“ lässt sich nicht so ändern.',
  'e.roomGone': 'Ein Raum existiert bei Alexa nicht mehr. Lade die Geräteliste neu.',
  'e.nothingFor': 'Für „{name}“ ist nichts zu ändern.',
  'step.name': 'Name',
  'step.type': 'Typ',
  'step.newRoom': 'Raum „{name}“',
  'step.room': 'Raum',
  'step.oldRoom': 'Alter Raum',
  'job.cancelling': 'Wird nach dem aktuellen Gerät abgebrochen …',
  'job.throttleWait': 'Amazon bremst gerade. Es geht in {n} Sekunden weiter.',
  'job.skipCancel': 'Nicht gesendet, weil du abgebrochen hast.',
  'job.skipAuth': 'Nicht gesendet, weil die Amazon-Anmeldung abgelaufen ist.',
  'job.skipThrottle': 'Nicht gesendet, weil Amazon gerade zu viele Anfragen meldet.',
  'job.unexpected': 'Unerwarteter Fehler: {msg}',
  'job.unconfirmed': 'Amazon hat die Änderung angenommen, zeigt sie aber noch nicht an. Lade die Liste in einer Minute neu.',
  'job.verifyFailed': 'Die Kontrolle nach dem Speichern ging nicht: {msg}',

  // Cookie und Anmeldung
  'cookie.empty': 'Das Cookie-Feld ist leer.',
  'cookie.badJson': 'Das sieht nach JSON aus, ist aber unvollständig. Kopiere den Export noch einmal komplett.',
  'cookie.noCookies': 'In diesem JSON stehen keine Cookies.',
  'cookie.invalid': 'Das ist kein gültiger Cookie. Erwartet wird „name=wert; name2=wert2“.',
  'cookie.noAuth': 'Im Cookie fehlt der Anmelde-Teil (at-acbde bei amazon.de). Melde dich erst bei Amazon an und kopiere dann den ganzen Cookie-Header.',
  'cookie.badCsrf': 'Der CSRF-Token enthält ungültige Zeichen.',
  'login.port': 'Port {port} für die Amazon-Anmeldung ließ sich nicht öffnen. Starte mit einem anderen, z. B. LOGIN_PORT=3050.',
  'login.noSession': 'Amazon hat keine Sitzung zurückgegeben.',
  'login.timeout': 'Die Anmeldung wurde nach 15 Minuten abgebrochen. Starte sie einfach neu.',

  // Server
  'srv.host': 'Dieser Hostname ist nicht freigegeben. Trage ihn in ALLOWED_HOSTS ein.',
  'srv.password': 'Passwort nötig.',
  'srv.foreign': 'Anfrage von einer fremden Seite abgelehnt.',
  'srv.notConnected': 'Noch nicht mit Amazon verbunden.',
  'srv.busy': 'Es wird gerade gespeichert. Warte, bis das fertig ist.',
  'srv.demoLogin': 'Im Demo-Modus gibt es keine Anmeldung.',
  'srv.starting': 'Das Speichern startet bereits.',
  'srv.diskFull': 'Die Festplatte ist voll, die Sicherung vor dem Speichern ging nicht. Es wurde nichts an Alexa gesendet.',
  'srv.backupFailed': 'Die Sicherung vor dem Speichern ging nicht ({code}). Es wurde nichts an Alexa gesendet.',
  'srv.unknown': 'Unbekannte Adresse.',
  'srv.unreadable': 'Die Anfrage war nicht lesbar.',
  'con.running': 'Rufname läuft: {url}',
  'con.demo': '(Demo mit erfundenen Geräten)',
  'con.quit': 'Beenden mit Strg+C',
  'con.already': 'Rufname läuft schon: {url}',
  'con.portBusy': 'Port {port} ist belegt. Starte mit einem anderen, z. B.: PORT=3050 npm start',
  'con.restoreFailed': 'Gespeicherte Anmeldung nicht nutzbar: {msg}',
  'con.saveFailed': 'Anmeldung konnte nicht gespeichert werden ({code}). Sie gilt, bis Rufname beendet wird.',
  'con.needPassword': 'HOST macht die App im Netzwerk erreichbar. Setze dafür auch APP_PASSWORD, sonst könnte jeder dein Amazon-Konto steuern.',

  types: {
    LIGHT: 'Licht', SMARTPLUG: 'Steckdose', SWITCH: 'Schalter', THERMOSTAT: 'Heizung', SMARTLOCK: 'Schloss',
    INTERIOR_BLIND: 'Rollo', EXTERIOR_BLIND: 'Rollladen', CURTAIN: 'Vorhang', SCENE_TRIGGER: 'Szene', ACTIVITY_TRIGGER: 'Szene',
    CONTACT_SENSOR: 'Kontaktsensor', MOTION_SENSOR: 'Bewegungsmelder', TEMPERATURE_SENSOR: 'Temperatursensor',
    CAMERA: 'Kamera', DOORBELL: 'Türklingel', FAN: 'Ventilator', TV: 'Fernseher', SPEAKER: 'Lautsprecher',
    GARAGE_DOOR: 'Garagentor', DOOR: 'Tür', VACUUM_CLEANER: 'Saugroboter', AIR_PURIFIER: 'Luftreiniger',
    AIR_CONDITIONER: 'Klimaanlage', AIR_QUALITY_MONITOR: 'Luftsensor', HEATER: 'Heizgerät', COMPUTER: 'Computer',
    COFFEE_MAKER: 'Kaffeemaschine', CHARGER: 'Ladegerät', FIREPLACE: 'Kamin', FOUNTAIN: 'Brunnen', CHRISTMAS_TREE: 'Weihnachtsbaum',
    HUB: 'Bridge', SMOKE_SENSOR: 'Rauchmelder', SMOKE_DETECTOR: 'Rauchmelder', PRINTER: 'Drucker', SECURITY_PANEL: 'Alarmanlage',
    ALEXA_VOICE_ENABLED: 'Echo', STREAMING_DEVICE: 'Streaming', GAME_CONSOLE: 'Spielkonsole', OTHER: 'Sonstiges',
  },
};

const en = {
  'ui.title': 'Rufname: manage Alexa devices',
  'ui.otherLang': 'Deutsch',
  'ui.otherLangAria': 'Auf Deutsch umschalten',

  'conn.connecting': 'Checking connection',
  'conn.login': 'Waiting for you to sign in to Amazon',
  'conn.disconnected': 'Not connected',
  'conn.demo': 'Demo with made-up devices',
  'conn.connected': 'Connected to {page}',
  'conn.loading': 'Loading devices',

  'btn.reload': 'Reload',
  'btn.export': 'Export CSV',
  'btn.import': 'Import CSV',
  'btn.logout': 'Sign out',
  'btn.close': 'Close',
  'btn.cancel': 'Cancel',
  'btn.back': 'Back',

  'setup.title': 'Connect to Amazon',
  'setup.intro': 'You sign in on the real Amazon page, two-factor code included. Your password only passes through this computer on its way to Amazon and is never stored. The resulting sign-in is.',
  'setup.start': 'Sign in to Amazon',
  'setup.wait': 'The sign-in page is open in a new tab. As soon as Amazon lets you in, this page continues by itself.',
  'setup.reopen': 'Open the tab again',
  'setup.device': 'Amazon then lists the app as a device called “Rufname” in your account. You can remove it there at any time.',
  'cookie.summary': 'Paste a cookie instead',
  'cookie.why': 'For when Amazon blocks the sign-in with captchas.',
  'cookie.step1': 'Sign in to {link} in your browser.',
  'cookie.step2': 'Open the developer tools (F12 or ⌥⌘I), go to the “Network” tab and reload the page.',
  'cookie.step3': 'Click the top request and copy the whole value of {cookie} under “Request headers”.',
  'cookie.label': 'Cookie',
  'cookie.csrf': 'CSRF token (only needed if it isn’t found automatically)',
  'cookie.submit': 'Connect with cookie',
  'cookie.warn': 'A cookie is worth as much as your password. It stays on this computer and is only sent to Amazon. Unlike the sign-in above, it expires after a while.',

  'filter.search': 'Search',
  'filter.searchPh': 'Name, manufacturer or room',
  'filter.type': 'Type',
  'filter.room': 'Room',
  'filter.show': 'Show',
  'filter.all': 'All devices',
  'filter.changed': 'Changed only',
  'filter.problem': 'Errors and warnings only',
  'filter.allTypes': 'All types',
  'filter.allRooms': 'All rooms',
  'filter.noRoom': 'No room',
  'count.all': { one: '1 device', other: '{n} devices' },
  'count.some': '{n} of {total} devices',
  'empty.filter': 'No device matches these filters.',
  'empty.none': 'This Alexa account has no smart home devices yet.',

  'bulk.selected': '{n} selected',
  'bulk.chooseType': 'Choose type',
  'bulk.chooseRoom': 'Choose room',
  'bulk.find': 'Replace in name',
  'bulk.findPh': 'Find',
  'bulk.with': 'with',
  'bulk.withPh': 'empty = remove',
  'bulk.replace': 'Replace',
  'bulk.prefix': 'Add before name',
  'bulk.prefixPh': 'e.g. Kitchen',
  'bulk.prefixBtn': 'Add',
  'bulk.reset': 'Undo changes to selection',
  'bulk.skipped': { one: '1 device skipped: Alexa doesn’t let you change the type of sensors, thermostats, blinds and similar devices.', other: '{n} devices skipped: Alexa doesn’t let you change the type of sensors, thermostats, blinds and similar devices.' },
  'bulk.noHit': '“{find}” doesn’t appear in any of the selected names.',

  'th.selectAll': 'Select all devices shown',
  'th.old': 'Current name',
  'th.new': 'New name',
  'th.type': 'Type, manufacturer',
  'th.room': 'Current room',
  'th.newRoom': 'New room',
  'th.status': 'Status',
  'row.select': 'Select {name}',
  'row.newName': 'New name for {name}',
  'row.type': 'Type of {name}',
  'row.newRoom': 'New room for {name}',
  'row.leaveAria': 'Room that {name} leaves',
  'row.leave': 'Leaves',
  'row.noRoom': 'No room',
  'room.unchanged': 'Unchanged',
  'room.new': 'New room…',
  'room.removeAll': 'Remove from all rooms',
  'room.remove': 'Remove from room',
  'room.newSuffix': '{name} (new)',
  'leave.all': 'all current rooms',
  'leave.none': 'no room',

  'status.waiting': 'Waiting',
  'status.running': 'Saving',
  'status.ok': 'Saved',
  'status.failed': 'Error',
  'status.partial': 'Partly saved',
  'status.skipped': 'Not sent',
  'status.unconfirmed': 'Not confirmed yet',
  'status.changed': 'Changed',
  'status.disabled': 'Disabled in Alexa',
  'hint.special': 'Amazon usually rejects special characters. ',
  'hint.take': 'Use “{name}”',
  'hint.duplicate': 'This name is used more than once. Alexa will ask which one you mean.',

  'save.progressAria': 'Saving progress',
  'save.discard': 'Discard all',
  'save.save': 'Save all changes',
  'save.progress': '{done} of {total} updated',
  'save.checking': 'Checking the result with Alexa',
  'save.current': 'Now: {name}',
  'save.done': '{good} of {total} saved',
  'save.open': { one: '1 device still open, the row says why', other: '{n} devices still open, each row says why' },
  'save.changed': { one: '1 device changed', other: '{n} devices changed' },
  'save.names': { one: '1 name', other: '{n} names' },
  'save.types': { one: '1 type', other: '{n} types' },
  'save.rooms': { one: '1 room', other: '{n} rooms' },

  'confirm.title': 'Send changes to Alexa?',
  'confirm.names': { one: '1 device gets a new name.', other: '{n} devices get a new name.' },
  'confirm.types': { one: '1 device gets a different type.', other: '{n} devices get a different type.' },
  'confirm.moves': { one: '1 device moves to another room.', other: '{n} devices move to another room.' },
  'confirm.fresh': 'New rooms: {list}.',
  'confirm.risky': { one: '1 name has special characters that Amazon usually rejects.', other: '{n} names have special characters that Amazon usually rejects.' },
  'confirm.seconds': 'This takes about {n} seconds.',
  'confirm.minutes': 'This takes about {n} minutes.',
  'confirm.routines': 'Routines that call a device by its old name need updating by hand.',

  'roomDialog.title': 'New room',
  'roomDialog.name': 'Name',
  'roomDialog.hint': 'Alexa creates the room when you save.',
  'roomDialog.use': 'Use room',

  'import.excel': 'That’s an Excel workbook. Save it in Excel as “CSV UTF-8” and import that file.',
  'import.changes': { one: '1 change', other: '{n} changes' },
  'import.rows': { one: '1 row', other: '{n} rows' },
  'import.done': 'Took {changes} from {rows}. Nothing has been sent to Alexa yet.',
  'import.nothing': 'Nothing in the file differs from the current state.',
  'csv.file': 'alexa-devices',

  'net.down': 'Rufname is no longer running. Start it again and reload this page.',
  'net.status': 'Error {status}',
  'devices.incomplete': 'Amazon didn’t return all rooms. Reload the list before you change rooms.',

  'csv.columns': ['ID', 'Current name', 'New name', 'Type', 'New type', 'Manufacturer', 'Current room', 'New room', 'Leaves'],
  'csv.noRoom': '(no room)',
  'csv.all': 'all',
  'csv.none': 'none',
  'csv.missingId': 'The first row needs an “ID” or “Current name” column. It’s easiest to start from an export.',
  'csv.missingChange': 'The first row needs a column with changes: “New name”, “New type” or “New room”.',
  'csv.ambiguous': 'Row {line}: there is more than one “{name}”, so it can’t be matched without an ID.',
  'csv.notFound': 'Row {line}: device “{name}” not found.',
  'csv.duplicate': 'Row {line}: “{name}” appears twice in the file. The first row counts.',
  'csv.tooLong': 'Row {line}: the new name is longer than 100 characters.',
  'csv.badType': 'Row {line}: “{name}” can’t become type “{type}”.',
  'csv.notInRoom': 'Row {line}: “{name}” isn’t in room “{room}”, so the “Leaves” column is ignored.',

  'e.timeout': 'Amazon didn’t answer in time.',
  'e.offline': 'Can’t reach Amazon. Check your internet connection.',
  'e.unauthorized': 'Amazon no longer accepts the sign-in. Connect again.',
  'e.throttled': 'Amazon is throttling: too many requests. Try again in a few minutes.',
  'e.rejectedHttp': 'Amazon rejected the request (HTTP {status}).',
  'e.loginPage': 'Amazon sent a web page instead of data, usually the sign-in page. Connect again.',
  'e.unexpected': 'Amazon answered unexpectedly. Its interface has probably changed.',
  'e.noList': 'Amazon returned no list. Its interface has probably changed.',
  'e.noCsrf': 'Amazon didn’t hand out a CSRF token. The cookie has probably expired or is incomplete.',
  'e.nameRejected': 'Amazon rejects the name “{name}”. It’s usually special characters: leave out hyphens, underscores and symbols.',
  'e.roomNotCreated': 'Room “{name}” wasn’t created.',

  'e.nothingToSave': 'There are no changes to save.',
  'e.tooMany': 'Too many changes at once (1,000 at most).',
  'e.nameEmpty': 'The new name can’t be empty.',
  'e.roomEmpty': 'The room name can’t be empty.',
  'e.nameLong': 'The new name “{text}…” is too long (100 characters at most).',
  'e.roomLong': 'The room name “{text}…” is too long (100 characters at most).',
  'e.deviceGone': 'A device no longer exists in Alexa. Reload the device list.',
  'e.duplicate': '“{name}” appears twice.',
  'e.badType': 'The type of “{name}” can’t be changed like that.',
  'e.roomGone': 'A room no longer exists in Alexa. Reload the device list.',
  'e.nothingFor': 'Nothing to change for “{name}”.',
  'step.name': 'Name',
  'step.type': 'Type',
  'step.newRoom': 'Room “{name}”',
  'step.room': 'Room',
  'step.oldRoom': 'Previous room',
  'job.cancelling': 'Stopping after the current device…',
  'job.throttleWait': 'Amazon is throttling. Continuing in {n} seconds.',
  'job.skipCancel': 'Not sent because you cancelled.',
  'job.skipAuth': 'Not sent because the Amazon sign-in expired.',
  'job.skipThrottle': 'Not sent because Amazon reports too many requests.',
  'job.unexpected': 'Unexpected error: {msg}',
  'job.unconfirmed': 'Amazon accepted the change but doesn’t show it yet. Reload the list in a minute.',
  'job.verifyFailed': 'Checking after saving didn’t work: {msg}',

  'cookie.empty': 'The cookie field is empty.',
  'cookie.badJson': 'That looks like JSON but is incomplete. Copy the whole export again.',
  'cookie.noCookies': 'This JSON contains no cookies.',
  'cookie.invalid': 'That isn’t a valid cookie. Expected “name=value; name2=value2”.',
  'cookie.noAuth': 'The cookie lacks the sign-in part (at-main on amazon.com, at-acbde on amazon.de). Sign in to Amazon first, then copy the whole cookie header.',
  'cookie.badCsrf': 'The CSRF token contains invalid characters.',
  'login.port': 'Port {port} for the Amazon sign-in couldn’t be opened. Start with another one, e.g. LOGIN_PORT=3050.',
  'login.noSession': 'Amazon returned no session.',
  'login.timeout': 'The sign-in was cancelled after 15 minutes. Just start it again.',

  'srv.host': 'This host name isn’t allowed. Add it to ALLOWED_HOSTS.',
  'srv.password': 'Password required.',
  'srv.foreign': 'Request from another site refused.',
  'srv.notConnected': 'Not connected to Amazon yet.',
  'srv.busy': 'Saving is in progress. Wait until it’s done.',
  'srv.demoLogin': 'There’s no sign-in in demo mode.',
  'srv.starting': 'Saving is already starting.',
  'srv.diskFull': 'The disk is full, so the backup before saving failed. Nothing was sent to Alexa.',
  'srv.backupFailed': 'The backup before saving failed ({code}). Nothing was sent to Alexa.',
  'srv.unknown': 'Unknown address.',
  'srv.unreadable': 'The request couldn’t be read.',
  'con.running': 'Rufname is running: {url}',
  'con.demo': '(demo with made-up devices)',
  'con.quit': 'Press Ctrl+C to quit',
  'con.already': 'Rufname is already running: {url}',
  'con.portBusy': 'Port {port} is taken. Start with another one, e.g.: PORT=3050 npm start',
  'con.restoreFailed': 'Saved sign-in can’t be used: {msg}',
  'con.saveFailed': 'The sign-in couldn’t be saved ({code}). It works until Rufname quits.',
  'con.needPassword': 'HOST makes the app reachable on your network. Set APP_PASSWORD as well, or anyone there could control your Amazon account.',

  types: {
    LIGHT: 'Light', SMARTPLUG: 'Plug', SWITCH: 'Switch', THERMOSTAT: 'Thermostat', SMARTLOCK: 'Lock',
    INTERIOR_BLIND: 'Blind', EXTERIOR_BLIND: 'Shutter', CURTAIN: 'Curtain', SCENE_TRIGGER: 'Scene', ACTIVITY_TRIGGER: 'Scene',
    CONTACT_SENSOR: 'Contact sensor', MOTION_SENSOR: 'Motion sensor', TEMPERATURE_SENSOR: 'Temperature sensor',
    CAMERA: 'Camera', DOORBELL: 'Doorbell', FAN: 'Fan', TV: 'TV', SPEAKER: 'Speaker',
    GARAGE_DOOR: 'Garage door', DOOR: 'Door', VACUUM_CLEANER: 'Robot vacuum', AIR_PURIFIER: 'Air purifier',
    AIR_CONDITIONER: 'Air conditioner', AIR_QUALITY_MONITOR: 'Air quality sensor', HEATER: 'Heater', COMPUTER: 'Computer',
    COFFEE_MAKER: 'Coffee maker', CHARGER: 'Charger', FIREPLACE: 'Fireplace', FOUNTAIN: 'Fountain', CHRISTMAS_TREE: 'Christmas tree',
    HUB: 'Hub', SMOKE_SENSOR: 'Smoke alarm', SMOKE_DETECTOR: 'Smoke alarm', PRINTER: 'Printer', SECURITY_PANEL: 'Alarm system',
    ALEXA_VOICE_ENABLED: 'Echo', STREAMING_DEVICE: 'Streaming', GAME_CONSOLE: 'Game console', OTHER: 'Other',
  },
};

export const MESSAGES = { de, en };

/** Wählt aus einer Sprachangabe wie „de-DE,de;q=0.9“ oder „en_US.UTF-8“ eine unterstützte Sprache. */
export function pickLang(...hints) {
  for (const hint of hints) {
    for (const part of String(hint || '').toLowerCase().split(/[,;:\s]+/)) {
      const code = part.slice(0, 2);
      if (LANGS.includes(code)) return code;
    }
  }
  return 'en';
}

export function t(lang, key, params = {}) {
  const table = MESSAGES[lang] || MESSAGES.en;
  let entry = table[key] ?? MESSAGES.de[key];
  if (entry === undefined) return key;
  if (entry && typeof entry === 'object' && !Array.isArray(entry) && 'other' in entry) entry = params.n === 1 ? entry.one : entry.other;
  if (typeof entry !== 'string') return entry;
  return entry.replace(/\{(\w+)\}/g, (all, name) => (name in params ? localize(lang, params[name]) : all));
}

/** Text zum späteren Übersetzen. */
export const text = (key, params = {}) => ({ key, params });

/** Übersetzt Texte, Fehler und Listen davon. Fertige Zeichenketten (etwa von Amazon) bleiben, wie sie sind. */
export function localize(lang, value) {
  if (value == null) return '';
  if (Array.isArray(value)) return value.map((v) => localize(lang, v)).join('');
  if (typeof value === 'object' && value.key) return t(lang, value.key, value.params);
  return String(value);
}

/** Fehler mit übersetzbarer Meldung. message ist Deutsch, damit Protokolle lesbar bleiben. */
export class TextError extends Error {
  constructor(key, params = {}, code = undefined) {
    super(t('de', key, params));
    this.key = key;
    this.params = params;
    if (code) this.code = code;
  }
}

/** Was von einem Fehler übersetzt beim Benutzer ankommen soll. */
export const errorText = (err) => (err?.key ? text(err.key, err.params) : String(err?.message ?? err));

export function typeLabel(device, lang = 'de') {
  if (device.isEcho) return 'Echo';
  const category = device.category || 'OTHER';
  const types = (MESSAGES[lang] || MESSAGES.en).types;
  return types[category] || category.charAt(0) + category.slice(1).toLowerCase().replace(/_/g, ' ');
}
